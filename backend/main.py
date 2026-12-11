from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.api import (
    admin,
    auth,
    bookings,
    categories,
    customers,
    dashboard,
    diagnosis,
    notifications,
    payments,
    providers,
    reviews,
    services,
)
from app.core.config import get_settings
from app.database.init_db import init_database

settings = get_settings()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_database()
    yield


app = FastAPI(
    title="FixNear – Local Service Booking Platform API",
    description="REST API for FixNear connecting customers with verified local service professionals.",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Ensure upload directory exists and mount static serving
upload_dir = settings.upload_path
app.mount("/uploads", StaticFiles(directory=str(upload_dir)), name="uploads")

# Register routers
app.include_router(auth.router)
app.include_router(dashboard.users_router)
app.include_router(dashboard.dashboard_router)
app.include_router(customers.router)
app.include_router(categories.router)
app.include_router(providers.router)
app.include_router(services.router)
app.include_router(bookings.router)
app.include_router(payments.router)
app.include_router(reviews.router)
app.include_router(notifications.router)
app.include_router(admin.router)
app.include_router(diagnosis.router)


@app.get("/api/health", tags=["Health"])
def health_check():
    return {
        "status": "ok",
        "app": settings.APP_NAME,
        "env": settings.APP_ENV,
    }
