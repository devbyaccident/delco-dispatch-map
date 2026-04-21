from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select, func, distinct
from sqlalchemy.ext.asyncio import AsyncSession

from ..database import get_db
from ..models import Event
from ..schemas import EventOut, EventsResponse, FiltersResponse

router = APIRouter(prefix="/api")

STATION_TYPE_LABELS = {1: "Ambulance", 2: "Fire", 3: "ALS/Medical"}


@router.get("/events", response_model=EventsResponse)
async def get_events(
    since: Optional[datetime] = None,
    until: Optional[datetime] = None,
    station_type_id: Optional[list[int]] = Query(default=None),
    nature: Optional[list[str]] = Query(default=None),
    station_identifier: Optional[list[str]] = Query(default=None),
    has_coords: bool = False,
    limit: int = Query(default=500, le=2000),
    offset: int = 0,
    db: AsyncSession = Depends(get_db),
):
    if since is None:
        since = datetime.now(timezone.utc) - timedelta(hours=24)

    q = select(Event)

    if since:
        q = q.where(Event.event_time >= since)
    if until:
        q = q.where(Event.event_time <= until)
    if station_type_id:
        q = q.where(Event.station_type_id.in_(station_type_id))
    if nature:
        q = q.where(Event.nature.in_(nature))
    if station_identifier:
        q = q.where(Event.station_identifier.in_(station_identifier))
    if has_coords:
        q = q.where(Event.lat.is_not(None))

    count_result = await db.execute(select(func.count()).select_from(q.subquery()))
    total = count_result.scalar_one()

    q = q.order_by(Event.event_time.desc()).limit(limit).offset(offset)
    result = await db.execute(q)
    events = result.scalars().all()

    return EventsResponse(total=total, events=[EventOut.model_validate(e) for e in events])


@router.get("/filters", response_model=FiltersResponse)
async def get_filters(db: AsyncSession = Depends(get_db)):
    natures_result = await db.execute(
        select(distinct(Event.nature)).where(Event.nature.is_not(None)).order_by(Event.nature)
    )
    natures = [r for (r,) in natures_result.all()]

    stations_result = await db.execute(
        select(distinct(Event.station_identifier))
        .where(Event.station_identifier.is_not(None))
        .order_by(Event.station_identifier)
    )
    stations = [r for (r,) in stations_result.all()]

    types_result = await db.execute(
        select(distinct(Event.station_type_id)).where(Event.station_type_id.is_not(None))
    )
    station_types = [
        {"id": t, "label": STATION_TYPE_LABELS.get(t, f"Type {t}")}
        for (t,) in types_result.all()
        if t is not None
    ]

    return FiltersResponse(natures=natures, stations=stations, station_types=station_types)
