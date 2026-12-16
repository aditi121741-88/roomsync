from fastapi import APIRouter

from app.api.routes import flatmates, health, properties, users

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(users.router)
api_router.include_router(properties.router)
api_router.include_router(flatmates.router)
