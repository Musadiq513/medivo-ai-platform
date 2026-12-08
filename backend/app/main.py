from pathlib import Path
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from app.core.config import settings
from app.database.session import Base, engine
from app.api.routes import router

Path(settings.upload_dir).mkdir(parents=True, exist_ok=True)
Base.metadata.create_all(bind=engine)

app = FastAPI(title=settings.app_name, version="1.0.0", description="Clinical Diagnostic Intelligence & Health Platform API")
origins = [x.strip() for x in settings.cors_origins.split(",") if x.strip()]
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

# Lightweight per-IP request throttle for local starter use; use Redis/API gateway in production.
from collections import defaultdict, deque
from time import time
_buckets = defaultdict(deque)
@app.middleware("http")
async def basic_rate_limit(request: Request, call_next):
    ip = request.client.host if request.client else "unknown"
    now = time()
    bucket = _buckets[ip]
    while bucket and now - bucket[0] > 60: bucket.popleft()
    if len(bucket) >= 180:
        return JSONResponse(status_code=429, content={"detail": "Too many requests; please try again shortly."})
    bucket.append(now)
    return await call_next(request)

app.include_router(router)

@app.get("/health")
def health():
    return {"status": "ok", "app": settings.app_name, "ai_configured": bool(settings.gemini_api_key)}
