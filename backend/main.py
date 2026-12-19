import asyncio
import logging
import os
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.security import OAuth2PasswordRequestForm
from jwt import InvalidTokenError
from sqlalchemy import select
from sqlalchemy.exc import DBAPIError, TimeoutError as PoolTimeout
from sqlalchemy.orm import Session

from database import SessionLocal, get_db
from routers import review
from deps import authenticated
from models import User
from realtime import manager
from routers import workspace, admin, ai, claims, impact, listings, ratings, transfers
from routers.admin import run_expiry_sweep
from schemas import Token, UserCreate, UserOut
from security import create_access_token, decode_access_token, hash_password, verify_password


async def auto_expiry_worker():
    """Background task that runs every 60 seconds to expire listings past safe_until."""
    while True:
        try:
            with SessionLocal() as db:
                run_expiry_sweep(db)
        except Exception as e:
            logging.getLogger(__name__).error("Background expiry failed (%s)", type(e).__name__)
        await asyncio.sleep(60)


@asynccontextmanager
async def lifespan(app: FastAPI):
    manager.loop = asyncio.get_running_loop()
    expiry_task = asyncio.create_task(auto_expiry_worker())
    yield
    expiry_task.cancel()


app = FastAPI(openapi_url=None,
    title="Plate2Plate API",
    description="Real-time surplus food redistribution platform connecting hospitality donors and verified NGOs.",
    version="2.0.0",
    lifespan=lifespan,
)

app.include_router(review.router)

# Dynamic CORS setup for production (Vercel, Render) and local dev
allowed_env = os.getenv("ALLOWED_ORIGINS", "")
origins = [o.strip() for o in allowed_env.split(",") if o.strip()]
origins.extend([
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
])

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Handle database failures inside CORS so clients can read the error response.
@app.exception_handler(DBAPIError)
@app.exception_handler(PoolTimeout)
async def database_error(request, exc):
    # SQLAlchemy exception strings can include submitted values and document data.
    logging.getLogger(__name__).error(
        "Database request failed (%s, SQLSTATE %s). Check connectivity and Alembic revision.",
        type(exc).__name__, getattr(getattr(exc, "orig", None), "sqlstate", None),
    )
    return JSONResponse(
        status_code=503,
        content={"detail": "The database is temporarily unavailable. Please try again later."},
        headers={"Cache-Control": "no-store"},
    )


# Route registration
app.include_router(workspace.router)
app.include_router(admin.router)
app.include_router(listings.router)
app.include_router(claims.router)
app.include_router(transfers.router)
app.include_router(ai.router)
app.include_router(ratings.router)
app.include_router(impact.router)


@app.get("/")
def home():
    return {
        "app": "Plate2Plate API",
        "status": "operational",
        "version": "2.0.0",
        "features": [
            "Live GPS tracking",
            "Secure OTP handover",
            "NGO-to-NGO transfers",
            "AI Smart Matching",
            "AI Surplus Predictor (scikit-learn)",
            "Automated Expiry Scheduler",
        ],
    }


@app.post("/auth/register", response_model=UserOut, status_code=201)
def register(data: UserCreate, db: Session = Depends(get_db)):
    if not review.registration_open(db):
        raise HTTPException(403, "New registrations are paused")
    email = data.email.lower()
    if db.scalar(select(User).where(User.email == email)):
        raise HTTPException(status_code=400, detail="Email already registered")
    user = User(
        name=data.name,
        email=email,
        password_hash=hash_password(data.password),
        role=data.role,
        phone=data.phone,
        org_name=data.org_name,
        address=data.address,
        latitude=data.latitude,
        longitude=data.longitude,
        is_verified=False,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@app.post("/auth/login", response_model=Token)
def login(form: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == form.username.lower()))
    if not user or user.disabled or not verify_password(form.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Incorrect email or password")
    return Token(access_token=create_access_token(user.id, user.role, user.session_version))


@app.get("/auth/me", response_model=UserOut)
def me(user: User = Depends(authenticated)):
    return user


@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    try:
        token = await asyncio.wait_for(websocket.receive_text(), timeout=8)
    except (TimeoutError, WebSocketDisconnect):
        return
    user_id = None
    role = None
    db = SessionLocal()
    try:
        payload = decode_access_token(token)
        user = db.get(User, int(payload["sub"]))
        if user and not user.disabled and payload.get("v") == user.session_version and (user.role == "admin" or user.is_verified):
            user_id, role = user.id, user.role
    except (InvalidTokenError, KeyError, ValueError):
        pass
    finally:
        db.close()

    if user_id is None:
        await websocket.close(code=1008)
        return

    websocket.state.version = payload["v"]
    websocket.state.expires = payload["exp"]
    await manager.connect(websocket, user_id, role)
    try:
        while True:
            await websocket.receive_text()  # keeps the connection open
    except WebSocketDisconnect:
        manager.disconnect(websocket)
