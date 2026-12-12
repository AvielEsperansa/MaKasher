# MaKasher (KosherLens / כשר-לנס) 🍽️

> **AI-Powered Menu Scanner PWA for Kosher Travelers Abroad**

[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![FastAPI](https://img.shields.io/badge/FastAPI-Python-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![Google Gemini](https://img.shields.io/badge/Google%20Gemini-Structured%20Outputs-4285F4?logo=google)](https://ai.google.dev/)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%26%20Auth-3ECF8E?logo=supabase&logoColor=white)](https://supabase.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-v4-38B2AC?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

**MaKasher (KosherLens)** helps Hebrew-speaking travelers abroad scan foreign restaurant menus straight from their smartphone camera. Powered by **Google Gemini** with Pydantic Structured Outputs, it translates dishes into natural Hebrew, detects hidden culinary/halachic risks (meat broths in risottos, pork derivatives, non-kosher fish, animal gelatin, traditional rennet cheeses), categorizes every dish using a **Traffic Light System**, and generates an interactive **"Show to Waiter" card** with Text-to-Speech in the restaurant's local language.

---

## ✨ Key Features

- **🚦 Kosher Traffic Light System (רמזור כשרות)**
  - 🟢 **Safe (`SAFE`)**: Clean dishes with no suspected non-kosher ingredients.
  - 🟡 **Modifiable (`MODIFIABLE`)**: Dishes that may be ordered after verifying or requesting specific changes (e.g., vegetable broth instead of chicken stock, omitting bacon/anchovies).
  - 🔴 **Not Suitable (`NOT_SUITABLE`)**: Dishes inherently containing pork, shellfish, non-kosher fish, or meat-and-dairy mixtures.
- **🔍 Hidden Culinary Risk Detection**: Flags non-obvious ingredients common in international cuisines (such as *guanciale*, *strutto/lard*, *brodo di carne*, *colla di pesce*, anchovies in sauces, and animal rennet).
- **💬 Waiter Card & Text-to-Speech (מצב מלצר)**: Every modifiable dish includes a high-contrast card written politely in the restaurant's local language (plus English) with built-in browser `SpeechSynthesis` audio playback.
- **📸 Client-Side WebP Compression**: Automatically downscales and compresses large mobile camera photos in the browser via HTML5 `<canvas>` before upload — fast and roaming-friendly.
- **🇮🇹 Zero-Config Instant Demo**: Try a complete Roman trattoria menu analysis immediately without camera access or API credentials.
- **☁️ Auth, Quotas & Scan History**: Optional Supabase authentication with Row Level Security (RLS), free-tier scan quotas, saved dietary preferences, and past scan history — with seamless Guest Mode fallback.
- **📱 Mobile-First Hebrew RTL PWA**: Designed from the ground up with `dir="rtl"` and `lang="he"`, installable on mobile devices.

---

## 🧭 Dietary Observance Levels

Users can select and save their preferred observance level before scanning:

| Level | Enum | Hebrew Label | Summary |
| :--- | :--- | :--- | :--- |
| **Kosher Style** | `KOSHER_STYLE` | 🥩 מפריד בשר וחלב | Allows beef, poultry, lamb, kosher fish (fins & scales), dairy, and eggs separately. Excludes pork, shellfish, non-kosher fish, and meat + dairy combinations. |
| **Kosher Fish & Vegetarian** *(Default)* | `PESCATARIAN_KOSHER_FISH` | 🐟 דגים כשרים וצמחוני | Allows kosher fish (salmon, tuna, sea bass, cod, etc.), dairy, eggs, and plant-based dishes. Excludes all meat, poultry, animal fats, meat broths, and shellfish. |
| **Strict Vegetarian** | `STRICT_VEGETARIAN` | 🌱 צמחוני מוקפד | Plant-based, eggs, and vegetarian-friendly dairy only. Excludes all meat, fish (including anchovies/fish sauce), animal gelatin, and hard cheeses made with traditional animal rennet. |

---

## 🏗️ Project Structure

```text
MaKasher/
└── kosher-menu-scanner/
    ├── backend/                     # Python FastAPI server
    │   ├── main.py                  # API endpoints, Supabase auth, Gemini multi-model fallback
    │   ├── schemas.py               # Pydantic v2 models for Gemini Structured Outputs
    │   ├── prompts.py               # Halachic & international culinary system prompt engine
    │   ├── requirements.txt         # Python dependencies
    │   └── .env.example             # Backend environment template
    ├── frontend/                    # Next.js 16 (App Router) + TypeScript + Tailwind v4 PWA
    │   ├── public/
    │   │   ├── manifest.json        # PWA Web App Manifest
    │   │   └── icon.svg             # App icon
    │   ├── src/
    │   │   ├── app/
    │   │   │   ├── layout.tsx       # Hebrew RTL layout & PWA metadata
    │   │   │   ├── page.tsx         # Main scan -> loading -> smart menu flow
    │   │   │   └── history/page.tsx # Past scan history view
    │   │   ├── components/          # CameraScanner, DietarySelector, SmartMenuView, DishCard, WaiterModal, Navbar
    │   │   ├── lib/                 # Supabase client & HTML5 Canvas WebP image compression
    │   │   └── types/menu.ts        # TypeScript contracts matching backend schemas
    │   ├── package.json
    │   └── .env.local.example       # Frontend environment template
    ├── supabase/
    │   └── schema.sql               # PostgreSQL tables (profiles, menu_scans), RLS policies & signup trigger
    └── package.json                 # Workspace helper scripts
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** 20+ and **npm**
- **Python** 3.10+
- **Google Gemini API Key** from [Google AI Studio](https://aistudio.google.com/)
- *(Optional)* **Supabase Project** from [supabase.com](https://supabase.com/) for user accounts and scan history

### 1. Clone the Repository

```bash
git clone https://github.com/AvielEsperansa/MaKasher.git
cd MaKasher/kosher-menu-scanner
```

### 2. Set Up Supabase (Optional)

1. Open your [Supabase Dashboard](https://supabase.com/) and navigate to **SQL Editor**.
2. Paste and run [`kosher-menu-scanner/supabase/schema.sql`](kosher-menu-scanner/supabase/schema.sql).
   - Creates `public.profiles` and `public.menu_scans`
   - Enables Row Level Security (RLS) policies
   - Adds the `on_auth_user_created` trigger to initialize new users automatically

### 3. Configure Environment Variables

#### Backend (`kosher-menu-scanner/backend/.env`)

Copy `backend/.env.example` to `backend/.env` and fill in your values:

```env
GEMINI_API_KEY=your_gemini_api_key_here
# Optional: override default Gemini model
# GEMINI_MODEL=gemini-2.5-flash

# Optional: Supabase credentials (omit to run in Guest/Local mode)
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_secret_key

ALLOWED_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
PORT=8000
```

#### Frontend (`kosher-menu-scanner/frontend/.env.local`)

Copy `frontend/.env.local.example` to `frontend/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_public_key
```

### 4. Run the Backend (FastAPI)

```bash
cd kosher-menu-scanner/backend
pip install -r requirements.txt
python -m uvicorn main:app --reload --port 8000
```

- API Base URL: `http://localhost:8000`
- Interactive Swagger Docs: `http://localhost:8000/docs`
- Health Check: `http://localhost:8000/api/health`

### 5. Run the Frontend (Next.js)

In a second terminal:

```bash
cd kosher-menu-scanner/frontend
npm install
npm run dev
```

Open `http://localhost:3000` in your browser (or mobile viewport in DevTools).

---

## 📡 API Reference

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Returns service health plus Gemini & Supabase configuration status |
| `GET` | `/api/profile` | Returns the authenticated user's profile (or Guest profile fallback) |
| `PATCH` | `/api/profile/dietary-level` | Updates the user's saved kosher observance level |
| `POST` | `/api/analyze-menu` | Accepts a menu image (`multipart/form-data`) + optional `dietary_level_override` and returns structured dish analysis |
| `GET` | `/api/scans` | Lists up to 30 of the user's past menu scans |
| `DELETE` | `/api/scans/{scan_id}` | Deletes a specific scan from the user's history |
| `GET` | `/api/demo-sample` | Returns a sample Roman trattoria analysis for instant demo/testing |

---

## ⚠️ Disclaimer

MaKasher (KosherLens) is an AI-assisted culinary and dietary helper intended to make reading foreign menus easier. It does **not** constitute formal Rabbinical kosher certification (*Hechsher*) and cannot verify restaurant kitchen equipment, supervision, or unlisted ingredients. Always confirm critical ingredients with the restaurant staff and consult your personal halachic guidance.
