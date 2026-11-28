# AvatarAI

AvatarAI turns a public LinkedIn profile into an animated, spoken portfolio. It uses a FastAPI/Python backend to gather public profile evidence and generate structured portfolio data, then renders it in a Next.js app with an animated SVG avatar and browser-native speech.

## Features

- Public LinkedIn lookup through slug-focused DuckDuckGo searches and Jina Reader.
- Paste-text fallback for private, new, or unindexed LinkedIn profiles.
- Structured portfolio output for profile details, experience, projects, education, skills, certifications, contacts, links, and UI theme.
- Strictly filtered social links to prevent scraped LinkedIn/auth-wall/image URLs from appearing in the UI.
- Animated Framer Motion portfolio sections and speaking SVG avatar.
- Browser-native Web Speech API narration—no paid text-to-speech service required.

## Technology

| Area                 | Stack                                                         |
| -------------------- | ------------------------------------------------------------- |
| Frontend             | Next.js 16, React 19, TypeScript, Tailwind CSS, Framer Motion |
| Backend              | FastAPI, Pydantic, Uvicorn, HTTPX                             |
| Profile discovery    | DuckDuckGo Search and Jina Reader                             |
| Portfolio generation | `langchain-google-genai` with Gemini 2.5 Flash              |
| Speech               | Browser-native Web Speech API                                 |

## Project layout

```text
AvatarAI/
├── backend/
│   ├── agent.py             # Profile lookup, evidence filtering, Gemini extraction
│   ├── main.py              # FastAPI endpoint and CORS configuration
│   ├── schemas.py           # Strict Pydantic response models
│   └── requirements.txt     # Python dependencies
├── frontend/
│   ├── app/                 # Next.js App Router pages and styles
│   ├── components/          # Portfolio sections, footer, and speaking avatar
│   └── types/portfolio.ts   # Frontend API types
├── package.json             # Root shortcuts for frontend commands
└── README.md
```

## Prerequisites

- Python 3.10 or newer
- Node.js 20 or newer and npm
- A Google AI Studio API key with access to Gemini 2.5 Flash

The framework packages used in this project are free and open-source. Gemini API usage depends on the Google AI Studio account and quota available to you.

## Setup

Clone the repository, then run the remaining commands from the repository root. Replace the placeholder with the repository's Git URL:

```bash
git clone https://github.com/Sancharisingh/AvatarAI.git
cd AvatarAI
```

### 1. Configure the backend

Create a virtual environment and install Python dependencies:

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r backend/requirements.txt
```

Create `backend/.env` from the example:

```bash
cp backend/.env.example backend/.env
```

Open `backend/.env` and add your key:

```env
GOOGLE_API_KEY=your_google_ai_studio_key
```

Never commit `.env`; it is already ignored by Git.

### 2. Configure the frontend

```bash
npm --prefix frontend install
```

## Run locally

Start the backend in one terminal:

```bash
source .venv/bin/activate
cd backend
uvicorn main:app --reload --port 8000
```

Start the frontend in a second terminal:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

The services run at:

| Service                  | URL                            |
| ------------------------ | ------------------------------ |
| Frontend                 | `http://localhost:3000`      |
| Backend API              | `http://localhost:8000`      |
| FastAPI interactive docs | `http://localhost:8000/docs` |

## Build the frontend

From the repository root:

```bash
npm run build
```

To serve the production build after building:

```bash
npm run start
```

## Application pipeline

```mermaid
flowchart TD
    A[Visitor enters LinkedIn URL] --> B[Next.js frontend]
    B --> C[POST /api/generate-portfolio]
    C --> D{Profile text supplied?}
    D -->|Yes| E[Use pasted text as evidence]
    D -->|No| F[Validate /in/profile-slug]
    F --> G[DuckDuckGo slug searches]
    F --> H[Jina Reader for target URL]
    G --> I[Filter auth-wall, redirects, and unrelated evidence]
    H --> I
    I --> J{Usable public evidence?}
    J -->|No| K[HTTP 422: reveal paste-text fallback]
    K --> B
    J -->|Yes| L[Gemini structured PortfolioData extraction]
    E --> L
    L --> M[Deterministic summary, contact, and clean-link safeguards]
    M --> N[PortfolioData JSON response]
    N --> O[Animated portfolio and speaking avatar]
    O --> P[Web Speech API narrates introduction or sections]
```

## API

### Generate a portfolio

`POST /api/generate-portfolio`

At least one of `linkedin_url` or `profile_text` must be supplied.

```json
{
  "linkedin_url": "https://www.linkedin.com/in/username/",
  "profile_text": null,
  "extra_links": {
    "github": "https://github.com/username",
    "website": "https://example.com",
    "twitter": "https://x.com/username"
  }
}
```

For a private or unindexed profile, submit the fallback directly:

```json
{
  "linkedin_url": "https://www.linkedin.com/in/username/",
  "profile_text": "Paste the LinkedIn About, experience, education, certifications, and skills here.",
  "extra_links": {}
}
```

Possible responses:

- `200 OK`: a structured `PortfolioData` portfolio.
- `422 Unprocessable Entity`: public lookup found no usable evidence; the frontend reveals the paste-text fallback.
- `503 Service Unavailable`: `GOOGLE_API_KEY` is missing or unavailable.

## How the fallback works

If LinkedIn is private, unindexed, or too new for public search, the API returns `422`. The frontend automatically reveals a text area. Paste the profile content, click **Generate from pasted text**, and the backend skips web search entirely. It extracts the supplied name, role, skills, education, certifications, experience, projects, and explicit contact details before generating the avatar introduction.

## Troubleshooting

### `GOOGLE_API_KEY is not configured`

Confirm `backend/.env` exists, contains a non-empty key, and restart Uvicorn after changing it.

### Frontend cannot reach the backend

Make sure Uvicorn is still running on port `8000`. The frontend defaults to `http://localhost:8000/api/generate-portfolio`. To use another backend address, set `NEXT_PUBLIC_API_URL` before starting Next.js.

```bash
NEXT_PUBLIC_API_URL=http://localhost:8000/api/generate-portfolio npm run dev
```

### The avatar does not speak automatically

Browsers may block autoplay until the visitor interacts with the page. Use the avatar's **Play intro** control. Speech relies on the browser's installed voices and the Web Speech API.

### LinkedIn search returns 422

That is expected for non-public profiles. Use the displayed profile-text fallback and paste the relevant LinkedIn sections.
