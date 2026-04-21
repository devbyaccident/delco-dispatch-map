import asyncio
import logging
from contextlib import asynccontextmanager

from apscheduler.schedulers.asyncio import AsyncIOScheduler
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .database import init_db
from .poller import fetch_and_store
from .routers.events import router

logging.basicConfig(level=logging.INFO)
log = logging.getLogger(__name__)

scheduler = AsyncIOScheduler()


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    # Run an immediate poll on startup
    try:
        await fetch_and_store()
    except Exception as exc:
        log.warning("Initial poll failed: %s", exc)

    scheduler.add_job(fetch_and_store, "interval", seconds=60, id="poller")
    scheduler.start()
    log.info("Scheduler started — polling every 60 seconds")

    yield

    scheduler.shutdown()


app = FastAPI(title="Delco Dispatch API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router)


@app.post("/api/admin/poll", tags=["admin"])
async def manual_poll():
    inserted = await fetch_and_store()
    return {"inserted": inserted}


@app.get("/api/health")
async def health():
    return {"status": "ok"}
