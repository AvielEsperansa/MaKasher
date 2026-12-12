import io
import json
import logging
import os
from typing import Any, Dict, List, Optional
from uuid import uuid4

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, File, Form, HTTPException, Security, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from PIL import Image
from pydantic import ValidationError

from prompts import get_system_prompt
from schemas import (
    AnalyzedDish,
    DietaryLevel,
    DietaryLevelUpdateRequest,
    DietaryStatus,
    MenuAnalysisResponse,
    ScanHistoryItem,
    SummaryStats,
    UserProfileResponse,
)

# Load environment variables
load_dotenv()

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("KosherLensBackend")

# Initialize FastAPI App
app = FastAPI(
    title="KosherLens API",
    description="AI Menu Scanner for Kosher Travelers (Gemini 2.5 Flash + Supabase)",
    version="1.0.0",
)

# Configure CORS Middleware
allowed_origins_env = os.getenv("ALLOWED_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000")
allowed_origins = [origin.strip() for origin in allowed_origins_env.split(",") if origin.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"] if "*" in allowed_origins else allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Dynamic Supabase Client
supabase_client = None

def get_supabase_client():
    global supabase_client
    if supabase_client is not None:
        return supabase_client
    load_dotenv(override=True)
    url = os.getenv("SUPABASE_URL", "").strip()
    key = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "").strip()
    if url and key and "your-project-id" not in url:
        try:
            from supabase import create_client
            supabase_client = create_client(url, key)
            logger.info("Supabase client initialized successfully.")
            return supabase_client
        except Exception as e:
            logger.warning(f"Failed to initialize Supabase client: {e}")
    return None

supabase_client = get_supabase_client()

# Dynamic Google GenAI Client
genai_client = None
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash")

def get_genai_client():
    global genai_client
    if genai_client:
        return genai_client
    load_dotenv(override=True)
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if api_key and api_key != "your_gemini_api_key":
        try:
            from google import genai
            genai_client = genai.Client(api_key=api_key)
            logger.info(f"Google GenAI client initialized successfully with model {GEMINI_MODEL}.")
            return genai_client
        except Exception as e:
            logger.error(f"Failed to initialize Google GenAI client: {e}")
            return None
    return None

genai_client = get_genai_client()

# Security bearer scheme (auto_error=False to support Guest/Demo mode seamlessly)
security = HTTPBearer(auto_error=False)


async def get_current_user_profile(
    credentials: Optional[HTTPAuthorizationCredentials] = Security(security),
) -> Dict[str, Any]:
    """
    Authenticates user via Supabase JWT Bearer token.
    Falls back to a generous Guest mode if no token is provided.
    Enforces scan quota for free tier accounts.
    """
    # 1. Guest / Demo Mode Fallback
    if not credentials or not credentials.credentials or credentials.credentials == "guest":
        return {
            "id": None,
            "email": "guest@kosherlens.app",
            "dietary_level": DietaryLevel.PESCATARIAN_KOSHER_FISH.value,
            "role": "free",
            "scans_remaining": 3,
            "is_guest": True,
        }

    token = credentials.credentials

    # If Supabase client is not available, allow guest-level access with token
    if not supabase_client:
        return {
            "id": "local_dev_user",
            "email": "dev@kosherlens.local",
            "dietary_level": DietaryLevel.PESCATARIAN_KOSHER_FISH.value,
            "role": "free",
            "scans_remaining": 3,
            "is_guest": False,
        }

    try:
        user_response = supabase_client.auth.get_user(token)
        if not user_response or not user_response.user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="אסימון אימות לא תקף או פג תוקף.",
            )

        user_id = user_response.user.id
        email = user_response.user.email

        # Fetch profile from public.profiles
        profile_res = (
            supabase_client.table("profiles")
            .select("*")
            .eq("id", user_id)
            .limit(1)
            .execute()
        )

        if not profile_res.data:
            # If profile does not exist yet (e.g. trigger didn't run), auto-create it
            new_profile = {
                "id": user_id,
                "email": email,
                "dietary_level": DietaryLevel.PESCATARIAN_KOSHER_FISH.value,
                "role": "free",
                "scans_remaining": 3,
            }
            supabase_client.table("profiles").insert(new_profile).execute()
            profile = new_profile
        else:
            profile = profile_res.data[0]

        # Check quota for free tier
        role = profile.get("role", "free")
        scans_remaining = profile.get("scans_remaining", 0)

        if role == "free" and scans_remaining <= 0:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="נגמרה מכסת הסריקות החינמיות. אנא שדרג מנוי או פנה לתמיכה.",
            )

        profile["is_guest"] = False
        return profile

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error validating Supabase user: {e}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="שגיאה באימות המשתמש מול המערכת.",
        )


@app.get("/api/health")
def health_check():
    return {
        "status": "ok",
        "service": "KosherLens API",
        "gemini_configured": bool(genai_client),
        "supabase_configured": bool(supabase_client),
    }


@app.get("/api/profile", response_model=UserProfileResponse)
async def get_profile(user_profile: Dict[str, Any] = Depends(get_current_user_profile)):
    return UserProfileResponse(
        id=user_profile.get("id"),
        email=user_profile.get("email"),
        dietary_level=DietaryLevel(user_profile.get("dietary_level", DietaryLevel.PESCATARIAN_KOSHER_FISH.value)),
        role=user_profile.get("role", "free"),
        scans_remaining=user_profile.get("scans_remaining", 3),
        is_guest=user_profile.get("is_guest", True),
    )


@app.patch("/api/profile/dietary-level", response_model=UserProfileResponse)
async def update_dietary_level(
    payload: DietaryLevelUpdateRequest,
    user_profile: Dict[str, Any] = Depends(get_current_user_profile),
):
    if user_profile.get("is_guest") or not user_profile.get("id"):
        user_profile["dietary_level"] = payload.dietary_level.value
        return UserProfileResponse(
            id=None,
            email=user_profile.get("email"),
            dietary_level=payload.dietary_level,
            role="free",
            scans_remaining=user_profile.get("scans_remaining", 3),
            is_guest=True,
        )

    if supabase_client:
        try:
            supabase_client.table("profiles").update(
                {"dietary_level": payload.dietary_level.value}
            ).eq("id", user_profile["id"]).execute()
        except Exception as e:
            logger.error(f"Failed to update dietary level in Supabase: {e}")
            raise HTTPException(status_code=500, detail="שגיאה בעדכון רמת הכשרות.")

    user_profile["dietary_level"] = payload.dietary_level.value
    return UserProfileResponse(
        id=user_profile["id"],
        email=user_profile.get("email"),
        dietary_level=payload.dietary_level,
        role=user_profile.get("role", "free"),
        scans_remaining=user_profile.get("scans_remaining", 3),
        is_guest=False,
    )


@app.post("/api/analyze-menu", response_model=MenuAnalysisResponse)
async def analyze_menu(
    file: UploadFile = File(..., description="Menu photo or screenshot"),
    dietary_level_override: Optional[DietaryLevel] = Form(None),
    user_profile: Dict[str, Any] = Depends(get_current_user_profile),
):
    """
    Main AI analysis endpoint:
    1. Reads and validates the menu image.
    2. Sends the image + structured prompt to Gemini 2.5 Flash.
    3. Receives validated structured JSON output.
    4. Saves scan record to Supabase and decrements quota for free users.
    """
    # Verify file is provided
    if not file:
        raise HTTPException(status_code=400, detail="לא התקבל קובץ תמונה.")

    image_bytes = await file.read()
    if not image_bytes or len(image_bytes) < 100:
        raise HTTPException(status_code=400, detail="קובץ התמונה ריק או פגום.")

    # Validate image using Pillow
    try:
        pil_image = Image.open(io.BytesIO(image_bytes))
        pil_image.verify()
        # Detect or default MIME type
        format_name = (pil_image.format or "JPEG").lower()
        if format_name in ("jpeg", "jpg"):
            mime_type = "image/jpeg"
        elif format_name == "png":
            mime_type = "image/png"
        elif format_name == "webp":
            mime_type = "image/webp"
        elif format_name == "heic":
            mime_type = "image/heic"
        else:
            mime_type = file.content_type or "image/jpeg"
    except Exception as e:
        logger.error(f"Image verification error: {e}")
        raise HTTPException(status_code=400, detail="הקובץ שהועלה אינו תמונה תקינה.")

    # Determine effective dietary level
    effective_level: str = (
        dietary_level_override.value
        if dietary_level_override
        else user_profile.get("dietary_level", DietaryLevel.PESCATARIAN_KOSHER_FISH.value)
    )

    # Check Gemini client readiness (dynamically checks if key was added)
    active_client = get_genai_client()
    if not active_client:
        logger.error("GEMINI_API_KEY is missing or invalid.")
        raise HTTPException(
            status_code=500,
            detail="מפתח ה-API של Google Gemini אינו מוגדר בשרת. אנא הגדר GEMINI_API_KEY בקובץ backend/.env.",
        )

    # Call Gemini 2.5 Flash with Structured Outputs
    system_prompt = get_system_prompt(effective_level)

    try:
        from google.genai import types

        # List of candidate models to try in order of priority (resilient to temporary 503/404 server spikes)
        primary_model = os.getenv("GEMINI_MODEL", "gemini-3.5-flash").strip()
        candidate_models = [primary_model]
        for m in ["gemini-3.5-flash", "gemini-3.8-flash", "gemini-3.5-flash-lite", "gemini-3.7-flash", "gemini-flash-latest"]:
            if m not in candidate_models:
                candidate_models.append(m)

        response = None
        last_error = None

        for model_to_try in candidate_models:
            try:
                logger.info(f"Analyzing menu with Gemini model '{model_to_try}' for dietary level: {effective_level}")
                response = active_client.models.generate_content(
                    model=model_to_try,
                    contents=[
                        types.Part.from_bytes(data=image_bytes, mime_type=mime_type),
                        "אנא נתח תפריט זה בקפדנות לפי רמת הכשרות שנבחרה והחזר תשובה במבנה ה-JSON המבוקש בדיוק.",
                    ],
                    config=types.GenerateContentConfig(
                        response_mime_type="application/json",
                        response_schema=MenuAnalysisResponse,
                        system_instruction=system_prompt,
                        temperature=0.1,
                    ),
                )
                if response and response.text:
                    logger.info(f"Gemini model '{model_to_try}' succeeded!")
                    break
            except Exception as candidate_err:
                last_error = candidate_err
                err_str = str(candidate_err)
                if any(k in err_str for k in ("503", "UNAVAILABLE", "404", "NOT_FOUND", "high demand", "429", "RESOURCE_EXHAUSTED")):
                    logger.warning(f"Model '{model_to_try}' temporarily unavailable ({err_str[:80]}), switching to next model...")
                    continue
                else:
                    raise candidate_err

        if not response or not response.text:
            if last_error:
                raise last_error
            raise ValueError("No response returned from Gemini.")

        raw_text = response.text.strip()
        analysis_data = json.loads(raw_text)

        # Enforce correct summary stats calculation
        dishes_list = analysis_data.get("dishes", [])
        safe_count = sum(1 for d in dishes_list if d.get("status") == "SAFE")
        modifiable_count = sum(1 for d in dishes_list if d.get("status") == "MODIFIABLE")
        not_suitable_count = sum(1 for d in dishes_list if d.get("status") == "NOT_SUITABLE")

        analysis_data["summaryStats"] = {
            "safeCount": safe_count,
            "modifiableCount": modifiable_count,
            "notSuitableCount": not_suitable_count,
        }

        # Validate with Pydantic
        analysis_response = MenuAnalysisResponse.model_validate(analysis_data)

    except ValidationError as ve:
        logger.error(f"Pydantic Validation Error from Gemini response: {ve}")
        raise HTTPException(
            status_code=502,
            detail="התקבלה תשובה במבנה לא תקין ממודל ה-AI. אנא נסה לסרוק שוב.",
        )
    except Exception as e:
        logger.error(f"Error during Gemini processing: {e}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"שגיאה בעיבוד התפריט באמצעות Gemini: {str(e)}",
        )

    # Save to Supabase and decrement scan quota
    user_id = user_profile.get("id")
    active_sb = get_supabase_client()
    if user_id and active_sb:
        try:
            # 1. Save scan record
            scan_record = {
                "user_id": user_id,
                "detected_language": analysis_response.detectedLanguage,
                "restaurant_type_hebrew": analysis_response.restaurantTypeHebrew,
                "dietary_level_used": effective_level,
                "analysis_result": analysis_response.model_dump(),
            }
            active_sb.table("menu_scans").insert(scan_record).execute()

            # 2. Decrement remaining scans for free tier
            if user_profile.get("role") == "free":
                new_scans = max(0, user_profile.get("scans_remaining", 3) - 1)
                active_sb.table("profiles").update(
                    {"scans_remaining": new_scans}
                ).eq("id", user_id).execute()
                logger.info(f"User {user_id} scans decremented to {new_scans}")

        except Exception as e:
            logger.error(f"Failed to record scan or update quota in Supabase: {e}")
            # Continue and return analysis even if database write fails

    return analysis_response


@app.get("/api/scans", response_model=List[ScanHistoryItem])
async def get_scan_history(
    user_profile: Dict[str, Any] = Depends(get_current_user_profile),
):
    """
    Returns user's past scanned menus.
    """
    user_id = user_profile.get("id")
    active_sb = get_supabase_client()
    if not user_id or not active_sb:
        return []

    try:
        res = (
            active_sb.table("menu_scans")
            .select("*")
            .eq("user_id", user_id)
            .order("created_at", desc=True)
            .limit(30)
            .execute()
        )

        history_items: List[ScanHistoryItem] = []
        for row in res.data or []:
            try:
                result_data = row.get("analysis_result", {})
                validated_result = MenuAnalysisResponse.model_validate(result_data)
                history_items.append(
                    ScanHistoryItem(
                        id=str(row["id"]),
                        detected_language=row.get("detected_language"),
                        restaurant_type_hebrew=row.get("restaurant_type_hebrew"),
                        dietary_level_used=row.get("dietary_level_used", "PESCATARIAN_KOSHER_FISH"),
                        created_at=str(row.get("created_at", "")),
                        summary_stats=validated_result.summaryStats,
                        dishes_count=len(validated_result.dishes),
                        analysis_result=validated_result,
                    )
                )
            except Exception as parse_err:
                logger.warning(f"Skipping malformed history scan row {row.get('id')}: {parse_err}")

        return history_items
    except Exception as e:
        logger.error(f"Failed to fetch scan history: {e}")
        return []


@app.delete("/api/scans/{scan_id}")
async def delete_scan(
    scan_id: str,
    user_profile: Dict[str, Any] = Depends(get_current_user_profile),
):
    """
    Deletes a scan record from history.
    """
    user_id = user_profile.get("id")
    active_sb = get_supabase_client()
    if not user_id or not active_sb:
        return {"success": True, "message": "Deleted in local session"}

    try:
        active_sb.table("menu_scans").delete().eq("id", scan_id).eq("user_id", user_id).execute()
        return {"success": True, "message": "Scan record deleted successfully"}
    except Exception as e:
        logger.error(f"Failed to delete scan: {e}")
        raise HTTPException(status_code=500, detail="שגיאה במחיקת הסריקה.")


@app.get("/api/demo-sample", response_model=MenuAnalysisResponse)
def get_demo_sample():
    """
    Provides a rich, authentic Roman Italian Trattoria menu analysis sample.
    Allows instant demonstration and testing of all UI features (safe, modifiable, waiter TTS card)
    without requiring camera access or API key.
    """
    return MenuAnalysisResponse(
        detectedLanguage="איטלקית 🇮🇹",
        restaurantTypeHebrew="טרטוריה רומאית מסורתית (רומא, איטליה)",
        summaryStats=SummaryStats(
            safeCount=4,
            modifiableCount=3,
            notSuitableCount=3,
        ),
        dishes=[
            AnalyzedDish(
                id="dish_1",
                categoryHebrew="מנות ראשונות",
                originalName="Bruschetta al Pomodoro e Basilico",
                hebrewName="ברוסקטה עגבניות שרי ובזיליקום",
                price="€6.50",
                hebrewDescription="לחם איטלקי קלוי עם שמן זית כתית מעולה, עגבניות תמר קצוצות, שום ובזיליקום טרי.",
                status=DietaryStatus.SAFE,
                statusReasonHebrew="מנה צמחונית נקייה לחלוטין ללא מרכיבים מן החי וללא חשש טרפות.",
                hiddenRisksHebrew=[],
                modificationsHebrew=None,
                waiterMessageLocal=None,
            ),
            AnalyzedDish(
                id="dish_2",
                categoryHebrew="מנות ראשונות",
                originalName="Insalata Caprese di Bufala",
                hebrewName="סלט קפרזה מוצרלה די בופאלה",
                price="€11.00",
                hebrewDescription="עגבניות עסיסיות, גבינת מוצרלה מחלב בופאלו איטלקית, שמן זית, מלח ים ובלסמיקו ממודנה.",
                status=DietaryStatus.SAFE,
                statusReasonHebrew="מנה חלבית טהורה ונקייה, מתאימה לכל רמות הכשרות.",
                hiddenRisksHebrew=[],
                modificationsHebrew=None,
                waiterMessageLocal=None,
            ),
            AnalyzedDish(
                id="dish_3",
                categoryHebrew="פסטות וריזוטו",
                originalName="Risotto ai Funghi Porcini",
                hebrewName="ריזוטו פטריות פורצ'יני ושמן כמהין",
                price="€16.00",
                hebrewDescription="אורז קרנרולי בבישול איטי עם פטריות פורצ'יני יער, יין לבן וחמאה.",
                status=DietaryStatus.MODIFIABLE,
                statusReasonHebrew="במסעדות מסורתיות באיטליה, ריזוטו מבושל לעיתים קרובות בציר בקר או עוף. יש לבקש ציר ירקות בלבד.",
                hiddenRisksHebrew=[
                    "חשש ממשי לבישול בציר עוף או בקר (Brodo di carne)",
                    "סיום בחמאה ופרמזן עשיר",
                ],
                modificationsHebrew="חובה לוודא מול המלצר שהריזוטו מבושל עם ציר ירקות (Brodo vegetale) בלבד ולא עם ציר בשרי.",
                waiterMessageLocal="Scusi, il risotto ai funghi è preparato con brodo di pollo/carne o solo brodo vegetale? Per motivi religiosi / alimentari posso consumarlo solo se preparato al 100% con brodo vegetale e senza dado di carne. È possibile? Grazie! / (Excuse me, is this mushroom risotto cooked in meat broth or 100% vegetable broth? I can only eat it if made strictly with vegetable stock. Thank you!)",
            ),
            AnalyzedDish(
                id="dish_4",
                categoryHebrew="פסטות וריזוטו",
                originalName="Penne all'Arrabbiata",
                hebrewName="פנה אראביאטה עגבניות חריף",
                price="€11.50",
                hebrewDescription="פסטה קצרה ברוטב עגבניות סן מרזאנו, שום, צ'ילי חריף ושמן זית.",
                status=DietaryStatus.SAFE,
                statusReasonHebrew="רוטב עגבניות קלאסי צמחוני מובהק ללא בשר או שומן מן החי.",
                hiddenRisksHebrew=[],
                modificationsHebrew=None,
                waiterMessageLocal=None,
            ),
            AnalyzedDish(
                id="dish_5",
                categoryHebrew="פסטות וריזוטו",
                originalName="Spaghetti alla Carbonara",
                hebrewName="ספגטי קרבונרה מסורתית",
                price="€14.00",
                hebrewDescription="ספגטי עם חלמוני ביצה, גבינת פקורינו רומאנו, פלפל שחור וגוואנצ'אלה (לחי חזיר משומרת).",
                status=DietaryStatus.NOT_SUITABLE,
                statusReasonHebrew="מכיל חזיר מובהק (גוואנצ'אלה) מעורבב עם גבינה. מנה לא כשרה בבסיסה.",
                hiddenRisksHebrew=[
                    "גוואנצ'אלה (Guanciale) - בשר חזיר",
                    "עירוב מובהק של בשר חזיר עם גבינת פקורינו וביצים",
                ],
                modificationsHebrew=None,
                waiterMessageLocal=None,
            ),
            AnalyzedDish(
                id="dish_6",
                categoryHebrew="דגים ועיקריות",
                originalName="Filetto di Spigola alla Griglia con Verdure",
                hebrewName="פילה לברק (סיבאס) על הגריל עם ירקות קלויים",
                price="€21.00",
                hebrewDescription="דג לברק טרי עם סנפיר וקשקשת, צלוי בגריל עם עשבי תיבול, שמן זית, לימון וקישואים צלויים.",
                status=DietaryStatus.SAFE,
                statusReasonHebrew="דג כשר מובהק (סנפיר וקשקשת), צלוי בשמן זית עם ירקות נקיים.",
                hiddenRisksHebrew=[],
                modificationsHebrew=None,
                waiterMessageLocal=None,
            ),
            AnalyzedDish(
                id="dish_7",
                categoryHebrew="דגים ועיקריות",
                originalName="Fritto Misto di Pesce e Calamari",
                hebrewName="מיקס פירות ים וקלמרי מטוגנים",
                price="€19.50",
                hebrewDescription="מבחר קלמרי, שרימפס ודגיגונים מצופים ומטוגנים בשמן עמוק.",
                status=DietaryStatus.NOT_SUITABLE,
                statusReasonHebrew="מכיל פירות ים טרפים לחלוטין (שרימפס וקלמרי). אסור לצריכה.",
                hiddenRisksHebrew=[
                    "פירות ים ושרצים (שרמפס, קלמרי)",
                    "טיגון בשמן מעורב",
                ],
                modificationsHebrew=None,
                waiterMessageLocal=None,
            ),
            AnalyzedDish(
                id="dish_8",
                categoryHebrew="תוספות ומרקים",
                originalName="Minestrone di Verdure Casereccio",
                hebrewName="מרק מינסטרונה כפרי עשיר",
                price="€8.00",
                hebrewDescription="מרק ירקות עונתיים, קישואים, גזר, שעועית לבנה ופסטה קטנה.",
                status=DietaryStatus.MODIFIABLE,
                statusReasonHebrew="מרקי מינסטרונה באיטליה מועשרים לעיתים בקליפת פרמזן מיושנת או מבושלים בציר עוף/בקר.",
                hiddenRisksHebrew=[
                    "חשש לבישול בציר עוף/בקר",
                    "הוספת קליפת גבינת פרמזן (Crosta di parmigiano) או שומן חזיר להסמכה",
                ],
                modificationsHebrew="יש לבקש מהמלצר לאשר שהמרק בושל ללא שומן חזיר (Lardo/Strutto) וללא ציר בשר.",
                waiterMessageLocal="Buonasera! Il minestrone è 100% vegetale? È preparato senza brodo di carne/pollo e senza strutto o croste di formaggio durante la cottura? Grazie mille! / (Good evening! Is the minestrone soup 100% vegetarian? Cooked without any meat/chicken broth or pork fat? Thank you!)",
            ),
            AnalyzedDish(
                id="dish_9",
                categoryHebrew="עיקריות",
                originalName="Saltimbocca alla Romana",
                hebrewName="סלטימבוקה א-לה רומאנה (בשר עגל עם פרושוטו)",
                price="€18.00",
                hebrewDescription="פרוסות בשר עגל עטופות בפרושוטו חזיר ועלי מרווה, מבושלות ביין לבן וחמאה.",
                status=DietaryStatus.NOT_SUITABLE,
                statusReasonHebrew="מנה רומאית מסורתית המכילה פרושוטו חזיר מעורבב עם בשר עגל וחמאה חלבית.",
                hiddenRisksHebrew=[
                    "פרושוטו (בשר חזיר)",
                    "בישול בשר וחמאה יחד",
                ],
                modificationsHebrew=None,
                waiterMessageLocal=None,
            ),
            AnalyzedDish(
                id="dish_10",
                categoryHebrew="קינוחים",
                originalName="Panna Cotta ai Frutti di Bosco",
                hebrewName="פנאקוטה שמנת ופירות יער",
                price="€7.00",
                hebrewDescription="שמנת מתוקה מבושלת, וניל ממדגסקר, ורוטב פירות יער חמצמץ.",
                status=DietaryStatus.MODIFIABLE,
                statusReasonHebrew="פנאקוטה מיוצבת בדרך כלל באמצעות ג'לטין מן החי (חזיר או בקר).",
                hiddenRisksHebrew=[
                    "ג'לטין מן החי (Colla di pesce / Gelatina animale)",
                ],
                modificationsHebrew="יש לברר מול המלצר האם הקינוח מכיל ג'לטין מן החי או אגר-אגר צמחי.",
                waiterMessageLocal="Scusi, la panna cotta contiene gelatina animale / colla di pesce o è preparata con agar-agar vegetale? Non posso consumare gelatina animale. Grazie! / (Excuse me, does this panna cotta contain animal gelatin or plant-based agar-agar? I cannot consume animal gelatin. Thank you!)",
            ),
        ],
    )
