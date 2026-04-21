import re
import os
import logging
import httpx

log = logging.getLogger(__name__)

COORD_RE = re.compile(r'LL:\s*([-\d.]+)\s+([-\d.]+)')
NOMINATIM_URL = os.environ.get("NOMINATIM_URL", "http://nominatim:8080")


def extract_coords_from_message(message: str | None) -> tuple[float, float] | None:
    if not message:
        return None
    m = COORD_RE.search(message)
    if m:
        return float(m.group(1)), float(m.group(2))
    return None


async def geocode_address(location: str, municipality: str | None) -> tuple[float, float] | None:
    parts = [location]
    if municipality:
        parts.append(municipality)
    parts.append("PA")
    query = ", ".join(parts)

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(
                f"{NOMINATIM_URL}/search",
                params={"q": query, "format": "json", "limit": 1, "countrycodes": "us"},
                headers={"User-Agent": "delco-dispatch/1.0"},
            )
            resp.raise_for_status()
            results = resp.json()
            if results:
                return float(results[0]["lat"]), float(results[0]["lon"])
    except Exception as exc:
        log.warning("Nominatim geocode failed for %r: %s", query, exc)

    return None
