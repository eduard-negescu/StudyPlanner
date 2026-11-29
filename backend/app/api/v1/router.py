from fastapi import APIRouter

from app.api.v1.routes import auth, catalog, health, plans, tasks

api_router = APIRouter()
api_router.include_router(auth.router)
api_router.include_router(tasks.router)
api_router.include_router(catalog.router)
api_router.include_router(plans.router)

health_router = APIRouter()
health_router.include_router(health.router)
