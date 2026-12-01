# EcoTrack — Smart Carbon Footprint Tracker

EcoTrack is a full-stack sustainability dashboard that helps users estimate and understand emissions from everyday transport, home energy, food, and shopping activities.

## Features
- Log daily activities with category-specific units and emission factors
- Instant estimated CO₂-equivalent calculation
- Dashboard with weekly/monthly/all-time totals
- Seven-day emissions trend and category breakdown charts
- Custom weekly footprint goal with progress indicator
- Contextual suggestions based on logged categories
- Recent activity list with delete functionality
- SQLite persistence
- Demo dataset loader

## Tech stack
- Frontend: React, Vite, Recharts, Lucide
- Backend: Python, FastAPI, Pydantic
- Database: SQLite

## Run on Windows (PowerShell)

### 1. Backend
Open PowerShell in the extracted project folder:

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

Backend health: http://127.0.0.1:8000/api/health  
API documentation: http://127.0.0.1:8000/docs

### 2. Frontend
Open a second PowerShell terminal:

```powershell
cd path\to\EcoTrack-AI\frontend
npm install
npm run dev
```

Open the Vite URL (usually http://localhost:5173).

## Try the app
Click **Load demo** to add example activity records. Or click **Log activity** to enter your own transport, energy, food, or shopping activity. Change your weekly target and delete entries from the recent activity list.

## Emission factor note
The factors in `backend/main.py` are illustrative average values for a student/demo project. Actual carbon intensity depends on geography, supplier, vehicle type, occupancy, production methods, and other assumptions. The app is an educational estimate, not a verified carbon audit. Update the factor table with locally sourced, documented values before making real-world claims.

## API
- `GET /api/health` — backend status
- `GET /api/options` — categories, supported activities, factors and units
- `POST /api/activities` — add an activity
- `GET /api/activities` — list activities
- `DELETE /api/activities/{id}` — delete one activity
- `DELETE /api/activities` — clear all activities
- `GET /api/dashboard` — dashboard aggregates and tips
- `PUT /api/goals` — update weekly goal
- `POST /api/demo` — load sample records if database is empty

## Project structure

```text
EcoTrack-AI/
├── backend/
│   ├── main.py
│   └── requirements.txt
├── frontend/
│   ├── index.html
│   ├── package.json
│   └── src/
│       ├── App.jsx
│       ├── main.jsx
│       └── style.css
├── .gitignore
└── README.md
```
