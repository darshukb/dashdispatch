import asyncio
from contextlib import asynccontextmanager
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

from .config import APP_NAME, APP_VERSION
from .database import Base, engine, SessionLocal
from .seed import seed_database
from .websocket_manager import manager
from .simulation import simulate_rider_movement
from .routers import (
    auth,
    dashboard,
    orders,
    riders,
    assignments,
    analytics,
    notifications,
    settings,
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()

    sim_task = asyncio.create_task(simulate_rider_movement())
    yield
    sim_task.cancel()
    try:
        await sim_task
    except asyncio.CancelledError:
        pass


app = FastAPI(
    title=f"{APP_NAME} API",
    version=APP_VERSION,
    description="Intelligent Nearest-Rider Delivery Assignment Engine for Food, Hospitality, and Events.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(dashboard.router)
app.include_router(orders.router)
app.include_router(riders.router)
app.include_router(assignments.router)
app.include_router(analytics.router)
app.include_router(notifications.router)
app.include_router(settings.router)


@app.get("/api/health")
def health_check():
    return {"status": "healthy", "service": APP_NAME, "version": APP_VERSION}


@app.websocket("/ws/live")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)
    except Exception:
        manager.disconnect(websocket)
