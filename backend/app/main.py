from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.config import settings
from app.routers import auth as auth_router
from app.routers import comments as comments_router
from app.routers import feed as feed_router
from app.routers import notifications as notifications_router
from app.routers import posts as posts_router
from app.routers import tags as tags_router
from app.routers import uploads as uploads_router
from app.routers import users as users_router

app = FastAPI(title="Inkwell API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

Path(settings.UPLOAD_DIR).mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=settings.UPLOAD_DIR), name="uploads")

app.include_router(auth_router.router, prefix="/api")
app.include_router(users_router.router, prefix="/api")
app.include_router(tags_router.router, prefix="/api")
app.include_router(posts_router.router, prefix="/api")
app.include_router(comments_router.router, prefix="/api")
app.include_router(notifications_router.router, prefix="/api")
app.include_router(uploads_router.router, prefix="/api")
app.include_router(feed_router.router, prefix="/api")
