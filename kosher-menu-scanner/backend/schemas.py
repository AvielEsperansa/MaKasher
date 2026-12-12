from enum import Enum
from typing import List, Optional
from pydantic import BaseModel, Field


class DietaryLevel(str, Enum):
    KOSHER_STYLE = "KOSHER_STYLE"
    PESCATARIAN_KOSHER_FISH = "PESCATARIAN_KOSHER_FISH"
    STRICT_VEGETARIAN = "STRICT_VEGETARIAN"


class DietaryStatus(str, Enum):
    SAFE = "SAFE"
    MODIFIABLE = "MODIFIABLE"
    NOT_SUITABLE = "NOT_SUITABLE"


class AnalyzedDish(BaseModel):
    id: str = Field(
        ...,
        description="Unique identifier for the dish, e.g. dish_1, dish_2"
    )
    categoryHebrew: str = Field(
        ...,
        description="Hebrew category name (e.g. מנות ראשונות, פסטות, דגים, עיקריות, קינוחים, משקאות)"
    )
    originalName: str = Field(
        ...,
        description="Exact dish name as printed on the original menu"
    )
    hebrewName: str = Field(
        ...,
        description="Clear, natural culinary Hebrew translation of the dish name"
    )
    price: Optional[str] = Field(
        default=None,
        description="Dish price with currency symbol if visible, e.g. €14.50, $12, or null"
    )
    hebrewDescription: str = Field(
        ...,
        description="Clear Hebrew translation and explanation of the ingredients and preparation method"
    )
    status: DietaryStatus = Field(
        ...,
        description="Traffic light kosher dietary status: SAFE (🟢), MODIFIABLE (🟡), or NOT_SUITABLE (🔴)"
    )
    statusReasonHebrew: str = Field(
        ...,
        description="Short, precise explanation in Hebrew why this status was assigned"
    )
    hiddenRisksHebrew: List[str] = Field(
        default_factory=list,
        description="List of specific hidden risks detected in Hebrew (e.g. חשש לציר עוף, גבינה עם אנזים מן החי, טיגון בשומן חזיר)"
    )
    modificationsHebrew: Optional[str] = Field(
        default=None,
        description="Hebrew instructions for the diner on how to make the dish kosher-compliant or what to verify"
    )
    waiterMessageLocal: Optional[str] = Field(
        default=None,
        description="Polite, clear instruction written in the restaurant's local language (and English) to show the waiter"
    )


class SummaryStats(BaseModel):
    safeCount: int = Field(default=0, description="Total count of safe (🟢) dishes")
    modifiableCount: int = Field(default=0, description="Total count of modifiable (🟡) dishes")
    notSuitableCount: int = Field(default=0, description="Total count of not suitable (🔴) dishes")


class MenuAnalysisResponse(BaseModel):
    detectedLanguage: str = Field(
        ...,
        description="Primary language of the menu with flag emoji (e.g. איטלקית 🇮🇹, צרפתית 🇫🇷, ספרדית 🇪🇸, גרמנית 🇩🇪, אנגלית 🇬🇧, יפנית 🇯🇵)"
    )
    restaurantTypeHebrew: str = Field(
        ...,
        description="Hebrew description of the restaurant type and cuisine (e.g. טרטוריה איטלקית מסורתית, ביסטרו צרפתי, טאפאס בר ספרדי)"
    )
    summaryStats: SummaryStats = Field(
        ...,
        description="Aggregated count of dishes by traffic light status"
    )
    dishes: List[AnalyzedDish] = Field(
        default_factory=list,
        description="Full list of all analyzed dishes from the menu"
    )


class UserProfileResponse(BaseModel):
    id: Optional[str] = None
    email: Optional[str] = None
    dietary_level: DietaryLevel = DietaryLevel.PESCATARIAN_KOSHER_FISH
    role: str = "free"
    scans_remaining: int = 3
    is_guest: bool = False


class DietaryLevelUpdateRequest(BaseModel):
    dietary_level: DietaryLevel


class ScanHistoryItem(BaseModel):
    id: str
    detected_language: Optional[str] = None
    restaurant_type_hebrew: Optional[str] = None
    dietary_level_used: str
    created_at: str
    summary_stats: SummaryStats
    dishes_count: int
    analysis_result: MenuAnalysisResponse
