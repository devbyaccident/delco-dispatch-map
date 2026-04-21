# Nominatim Setup

Nominatim is used as a self-hosted geocoding fallback when events do not embed coordinates in their `message` field.

## Requirements

- Docker 20.10+ and Docker Compose v2
- 4+ GB RAM during import, 2 GB for steady-state
- ~10 GB free disk (8 GB post-import + download buffer)
- Reliable internet for the ~1.5 GB PBF download

## How it starts

On first `docker compose up`, Nominatim automatically:
1. Downloads the Pennsylvania PBF extract from Geofabrik (~1.5 GB)
2. Imports it into its internal PostgreSQL instance (~15–30 minutes)
3. Begins serving geocode requests at `http://nominatim:8080`

The backend service waits for Nominatim's health check to pass before starting, so the initial import delay is handled automatically.

## Skipping Nominatim (optional)

If you don't need Nominatim geocoding (coordinate extraction from `message` fields still works without it), you can comment out the `nominatim` service and its `depends_on` reference in `docker-compose.yml`. Events without embedded coordinates will simply have no map pin.

## Manual test

Once running, confirm Nominatim is working:

```bash
curl "http://localhost:8080/search?q=Philadelphia,PA&format=json&limit=1"
```

The backend queries it at `http://nominatim:8080` (internal Docker network only — not exposed on the host).

## Data updates

The docker-compose configuration includes `REPLICATION_URL` so Nominatim can periodically update its data. This is optional for a dispatch monitoring use case where freshness of road data matters less than address coverage.
