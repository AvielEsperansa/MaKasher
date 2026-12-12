# KosherLens (כשר-לנס) 🍽️
### AI Menu Scanner PWA for Kosher Travelers

> **KosherLens** enables Hebrew-speaking travelers abroad to scan foreign restaurant menus with their smartphone camera, analyzes each dish with **Google Gemini 2.5 Flash (Structured Outputs)**, detects hidden culinary/halachic risks (meat broths in risottos, pork in pastas, non-kosher fish, gelatin in desserts), translates everything into natural Hebrew, and presents a **Traffic Light System** (🟢 בטוח / 🟡 מותנה בשינוי / 🔴 לא מתאים) with an interactive **"Show to Waiter" card** + SpeechSynthesis audio in the restaurant's local language.

---

## 🏗️ Architecture & Monorepo Structure

```text
kosher-lens/
├── supabase/
│   └── schema.sql               # PostgreSQL tables (profiles, menu_scans), RLS policies & triggers
├── backend/                     # Python FastAPI server
│   ├── main.py                  # API endpoints, Supabase auth dependency, Gemini integration
│   ├── schemas.py               # Pydantic models for Structured Outputs & API contracts
│   ├── prompts.py               # Halachic & international culinary system prompt engine
│   ├── requirements.txt         # FastAPI, google-genai, supabase, pillow dependencies
│   └── .env.example             # Backend environment template
├── frontend/                    # Next.js 16 (App Router) + TypeScript + Tailwind CSS PWA
│   ├── public/
│   │   ├── manifest.json        # PWA Web App Manifest (standalone, portrait)
│   │   └── icon.svg             # Application logo and icons
│   ├── src/
│   │   ├── types/
│   │   │   └── menu.ts          # TypeScript interfaces matching backend models
│   │   ├── lib/
│   │   │   ├── supabase.ts      # Supabase browser client & OAuth auth helper
│   │   │   └── imageUtils.ts    # Client-side HTML5 Canvas compression to WebP (<200KB)
│   │   ├── components/
│   │   │   ├── Navbar.tsx       # Header with scans remaining badge & Google Auth
│   │   │   ├── DietarySelector.tsx # Interactive selector for 3 Kosher levels
│   │   │   ├── CameraScanner.tsx   # Mobile camera capture + WebP compression + multi-step loading
│   │   │   ├── SmartMenuView.tsx   # Traffic light tabs (🟢/🟡/🔴), summary counts & categories
│   │   │   ├── DishCard.tsx        # Dish details, hidden risk warning chips, modifications
│   │   │   └── WaiterModal.tsx     # High-contrast waiter card in local language + TTS audio
│   │   └── app/
│   │       ├── layout.tsx       # RTL Hebrew layout (dir="rtl" lang="he") & PWA viewport
│   │       ├── page.tsx         # Main flow: Scan -> Multi-step Loading -> Smart Menu
│   │       └── history/
│   │           └── page.tsx     # Past scanned menus fetched from Supabase
│   ├── package.json
│   └── .env.local.example       # Frontend environment template
└── README.md                    # Project documentation & runbook
```

---

## 🚦 Halachic Dietary Observance Levels

1. **🥩 מפריד בשר וחלב (KOSHER_STYLE)**:
   - **מותר**: בקר, עוף, כבש (ללא ערבוב עם מוצרי חלב), דגים כשרים עם סנפיר וקשקשת, ביצים, מוצרי חלב בנפרד.
   - **אסור**: חזיר ומוצריו (בייקון, פרושוטו, גוואנצ'אלה, פנצ'טה, שומן חזיר/לארד), פירות ים ושרצים (שרימפס, קלמרי, צדפות, תמנון, סרטנים), דגים טרפים (כריש, שפמנון, צלופח, דג חרב), וערבוב בשר וחלב במנה אחת.

2. **🐟 דגים כשרים וצמחוני (PESCATARIAN_KOSHER_FISH - ברירת מחדל למטיילים)**:
   - **מותר**: דגים בעלי סנפיר וקשקשת (סלמון, טונה, לברק/ברנזינו, דניס/אוראטה, בקלה/קוד, הליבוט, פורל/טרוטה, סרדינים, מקרל), חלב, גבינות, ביצים, ירקות, קטניות, פסטות.
   - **אסור**: כל סוגי הבשר והעוף, שומן מן החי (שומן בקר, שומן אווז, לארד), ציר בקר/עוף, פירות ים ודגים טרפים.

3. **🌱 צמחוני מוקפד (STRICT_VEGETARIAN)**:
   - **מותר**: ירקות, פירות, דגנים, קטניות, ביצים, גבינות ללא אנזים מן החי.
   - **אסור**: בשר, עוף, דגים (כולל אנשובי ברוטב קיסר ורוטב דגים אסייתי), ג'לטין מן החי (בפנאקוטה ומוסים), גבינות קשות מיושנות עם אנזים מן החי מסורתי (פרמז'נו רג'אנו, פקורינו רומאנו, גרנה פדנו).

---

## ⚡ Quickstart Guide

### 1. Database Setup (Supabase)
1. Open your [Supabase Dashboard](https://supabase.com).
2. Navigate to the **SQL Editor** on the left menu.
3. Paste the contents of `supabase/schema.sql` and click **Run**.
   - This creates `public.profiles`, `public.menu_scans`, sets up Row Level Security (RLS), and binds the `on_auth_user_created` trigger.

### 2. Environment Variables Configuration

#### Backend (`backend/.env`):
```env
GEMINI_API_KEY=your_gemini_api_key_from_ai_studio
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_secret_key
ALLOWED_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
PORT=8000
```

#### Frontend (`frontend/.env.local`):
```env
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_public_key
```

---

### 3. Running the Backend (FastAPI)

```bash
cd backend
python -m uvicorn main:app --reload --port 8000
```
- The backend server will start on: **`http://localhost:8000`**
- Interactive Swagger API docs: **`http://localhost:8000/docs`**
- Healthcheck: **`http://localhost:8000/api/health`**

---

### 4. Running the Frontend PWA (Next.js)

```bash
# In another terminal window:
cd frontend
npm run dev
# (or from the project root: npm run dev)
```
- Open **`http://localhost:3000`** in your mobile or desktop browser.

---

## 📱 Key Features & User Flow

1. **Client-Side WebP Compression**:
   - High-resolution camera photos (often 8MB - 15MB) are automatically downscaled and compressed in the browser using HTML5 `<canvas>` to ~150-250KB before transmission, ensuring blazing fast uploads even on spotty international roaming networks.
2. **Multi-Step Hebrew Loading Feedback**:
   - The user sees dynamic progress indicator stages while Gemini 2.5 Flash evaluates the menu:
     1. "קורא את התפריט ומפענח טקסט..."
     2. "מזהה מרכיבים סמויים, צירים ורטבים..."
     3. "מסווג מנות ברמזור כשרות הלכתי..."
     4. "מכין כרטיסי הסבר ותרגום למלצר..."
3. **Smart Traffic-Light Menu (רמזור כשרות)**:
   - 🟢 **בטוח להזמנה**: מנות נקיות לחלוטין ללא חשש מרכיבים מן החי (פעיל כברירת מחדל).
   - 🟡 **מותנה בשינוי או בירור**: מנות שניתן להכשיר (למשל לוודא שהריזוטו לא בושל בציר עוף, להשמיט אנשובי או בייקון).
   - 🔴 **לא מתאים**: מנות הכוללות חזיר, שרצים או עירוב מובהק.
4. **"Show to Waiter" Card & Text-to-Speech (מצב מלצר)**:
   - כל מנה מותנית (🟡) כוללת כפתור **"💬 הצג למלצר בשפת המקום"**.
   - לחיצה פותחת כרטיס נקי בניגודיות גבוהה המיועד להצגה ישירה למלצר בשפתו (איטלקית, צרפתית, ספרדית, אנגלית וכו').
   - כפתור **"🔊 השמע למלצר"** מקריא את המשפט בקול רם באמצעות `window.speechSynthesis`.
5. **Zero-Config Instant Demo**:
   - כפתור **"נסה תפריט דוגמה 🇮🇹"** מאפשר לחוות את כל יכולות המערכת מיד, גם ללא מצלמה או חיבור שרת פעיל.
