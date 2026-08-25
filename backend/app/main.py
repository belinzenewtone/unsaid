from __future__ import annotations

from contextlib import asynccontextmanager

import orjson
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, ORJSONResponse

from app.config import get_settings
from app.db import Base, SessionLocal, engine
from app.logging_config import configure_logging, get_logger
from app.redis_client import close_redis
from app.seed import seed_rooms
from app.routers import admin, auth, billing, community, journal, misc, safety
# matching router intentionally disabled — private 1-to-1 chat removed for
# safety reasons (solicitation risk).  The router module is kept for reference.

configure_logging()
log = get_logger(__name__)

@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()
    log.info('startup', env=settings.environment)
    if not settings.is_test:
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        async with SessionLocal() as session:
            await seed_rooms(session)
    yield
    await close_redis()
    await engine.dispose()
    log.info('shutdown')


app = FastAPI(
    title='Unsaid API',
    version='0.1.0',
    default_response_class=ORJSONResponse,
    lifespan=lifespan,
)


@app.middleware('http')
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers.setdefault('X-Content-Type-Options', 'nosniff')
    response.headers.setdefault('Referrer-Policy', 'no-referrer')
    response.headers.setdefault('X-Frame-Options', 'DENY')
    response.headers.setdefault('Permissions-Policy', 'interest-cohort=()')
    return response


settings = get_settings()
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allow_headers=['Authorization', 'Content-Type', 'Accept', 'X-Requested-With'],
    max_age=600,
)


@app.exception_handler(ValueError)
async def value_error_handler(request: Request, exc: ValueError):
    return JSONResponse(status_code=400, content={'code': 'invalid_value', 'message': str(exc)})


@app.get('/health')
async def health() -> dict:
    return {'status': 'ok'}


app.include_router(auth.router)
app.include_router(community.router)
app.include_router(safety.router)
# matching.router not included — private chat disabled for safety
app.include_router(journal.router)
app.include_router(misc.router)
app.include_router(admin.router)
app.include_router(billing.router)
