import logging
from datetime import datetime, timezone
from zoneinfo import ZoneInfo

import httpx
from sqlalchemy import select, update
from sqlalchemy.dialects.postgresql import insert

from .database import SessionLocal
from .models import Event
from .geocoder import extract_coords_from_message, geocode_address

log = logging.getLogger(__name__)

API_URL = "https://api.delcodispatch.com/pa/delco"
ET = ZoneInfo("America/New_York")


def _parse_event_time(date_str: str | None, time_str: str | None) -> datetime | None:
    if not date_str or not time_str:
        return None
    try:
        dt = datetime.strptime(f"{date_str} {time_str}", "%m/%d/%Y %H:%M:%S")
        return dt.replace(tzinfo=ET)
    except ValueError:
        return None


def _build_row(page: dict) -> dict:
    date_str = page.get("dateReceived")
    time_str = page.get("timeReceived") or page.get("time")
    event_time = _parse_event_time(date_str, time_str)

    incident_number = page.get("incidentNumber")
    if incident_number:
        incident_number = incident_number.split("Beat:")[0].strip()

    return {
        "page_id": page["pageId"],
        "station": page.get("station"),
        "station_identifier": page.get("stationIdentifier"),
        "station_type_id": page.get("stationTypeId"),
        "capcode": page.get("capcode"),
        "location": page.get("location"),
        "municipality_id": page.get("municipalityId"),
        "municipality": page.get("municipality"),
        "incident_number": incident_number,
        "nature": page.get("nature"),
        "cross_street1": page.get("crossStreet1"),
        "cross_street2": page.get("crossStreet2"),
        "notes": page.get("notes"),
        "event_time": event_time,
        "apartment_suite": page.get("apartmentSuite"),
        "location_info": page.get("locationInfo"),
        "message": page.get("message"),
        "created_at": datetime.now(timezone.utc),
    }


async def fetch_and_store() -> int:
    async with httpx.AsyncClient(timeout=15.0) as client:
        resp = await client.get(API_URL, params={"searchText": "", "page": 1})
        resp.raise_for_status()
        pages = resp.json().get("pages", [])

    if not pages:
        return 0

    rows = [_build_row(p) for p in pages]

    async with SessionLocal() as session:
        stmt = insert(Event).values(rows)
        stmt = stmt.on_conflict_do_nothing(index_elements=["page_id"])
        result = await session.execute(stmt)
        await session.commit()
        inserted = result.rowcount

    if inserted > 0:
        log.info("Inserted %d new events", inserted)
        await _geocode_pending()

    return inserted


async def _geocode_pending():
    async with SessionLocal() as session:
        result = await session.execute(
            select(Event).where(
                Event.lat.is_(None),
                Event.geocoded_at.is_(None),
            )
        )
        pending = result.scalars().all()

    for event in pending:
        lat, lon, source = None, None, None

        coords = extract_coords_from_message(event.message)
        if coords:
            lat, lon = coords
            source = "message"
        elif event.location:
            coords = await geocode_address(event.location, event.municipality)
            if coords:
                lat, lon = coords
                source = "nominatim"

        async with SessionLocal() as session:
            await session.execute(
                update(Event)
                .where(Event.page_id == event.page_id)
                .values(
                    lat=lat,
                    lon=lon,
                    geocode_source=source,
                    geocoded_at=datetime.now(timezone.utc),
                )
            )
            await session.commit()
