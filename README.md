# DashDispatch – Nearest-Rider Delivery Assignment Engine

**Smart Delivery. Smarter Assignments.**  
An intelligent nearest-rider delivery assignment engine for **Food, Hospitality, and Event Logistics**.

## Technology Stack
- **Frontend:** React.js (Vite), Tailwind CSS, Leaflet + OpenStreetMap, Recharts, Lucide React
- **Backend:** Python FastAPI, SQLAlchemy, SQLite, Pydantic, PyJWT, WebSockets
- **Algorithm:** Haversine great-circle distance + weighted multi-criteria scoring:
  - Distance to Pickup: **40%**
  - Estimated Arrival Time (ETA): **30%**
  - Rider Availability & Workload: **20%**
  - Rider Performance Rating: **10%**

## Project Structure
```
cp/
├── backend/
│   ├── app/
│   │   ├── main.py                # FastAPI entrypoint, CORS, WebSocket route
│   │   ├── database.py            # SQLite engine & session
│   │   ├── models.py              # Admins, Riders, Orders, Assignments, History, Notifications
│   │   ├── schemas.py             # Pydantic validation schemas
│   │   ├── auth.py                # PBKDF2 password hashing & JWT auth
│   │   ├── assignment_engine.py   # Haversine distance & weighted scoring engine
│   │   ├── simulation.py          # Simulated rider movement over WebSockets
│   │   ├── seed.py                # Realistic sample data seeding
│   │   └── routers/               # Modular REST API routers
│   ├── requirements.txt
│   └── run.py
├── frontend/
│   ├── src/
│   │   ├── api/client.js          # REST API wrapper
│   │   ├── context/               # AuthContext & RealtimeContext (WebSockets)
│   │   ├── components/            # Layout, LiveMap, StatCard, StatusBadge, Modal, Toast
│   │   └── pages/                 # Landing, Login, Dashboard, Orders, Riders, Engine, Tracking, History, Analytics, Notifications, Settings
│   └── package.json
└── start.ps1
```

## Quick Start (Local)

### Option 1: One-click script (Windows PowerShell)
```powershell
.\start.ps1
```

### Option 2: Manual Start

**1. Start the Backend (FastAPI on port 8000):**
```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
python run.py
```
API docs available at: `http://127.0.0.1:8000/docs`

**2. Start the Frontend (Vite on port 5173):**
```powershell
cd frontend
npm install
npm run dev
```
Open: `http://localhost:5173`

## Demo Admin Login
- **Email:** `admin@dashdispatch.io`
- **Password:** `admin123`

## Key Features
- **Landing Page** with prominent **Get Started** navigation to the Admin Dashboard.
- **Admin Dashboard** with 8 live KPI cards, 7-day activity chart, and one-click batch auto-assignment.
- **Order Management** with create, edit, filter, complete, cancel, and delete actions plus automatic rider assignment option.
- **Rider Management** with fleet cards, status toggle (Available/Offline), workload tracking, edit, and removal.
- **Intelligent Assignment Engine** showing the top 3 recommended riders, score breakdown bars, Haversine distance, ETA, conflict filtering, plain-English explanations, and manual admin override.
- **Live Delivery Tracking** with Leaflet + OpenStreetMap and clearly labeled simulated GPS telemetry via WebSockets.
- **Assignment History** audit trail.
- **Analytics & Reports** with Recharts dashboards and one-click CSV download.
- **Notifications** center for real-time dispatch events.
- **Settings** to tune algorithm weights, default speed, max workload, simulation toggle, and admin profile.
