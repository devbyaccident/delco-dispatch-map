from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict
from pydantic.alias_generators import to_camel


class EventOut(BaseModel):
    model_config = ConfigDict(populate_by_name=True, alias_generator=to_camel, from_attributes=True)

    page_id: int
    station: Optional[str] = None
    station_identifier: Optional[str] = None
    station_type_id: Optional[int] = None
    location: Optional[str] = None
    municipality: Optional[str] = None
    incident_number: Optional[str] = None
    nature: Optional[str] = None
    cross_street1: Optional[str] = None
    cross_street2: Optional[str] = None
    notes: Optional[str] = None
    event_time: Optional[datetime] = None
    apartment_suite: Optional[str] = None
    location_info: Optional[str] = None
    message: Optional[str] = None
    lat: Optional[float] = None
    lon: Optional[float] = None
    geocode_source: Optional[str] = None


class EventsResponse(BaseModel):
    total: int
    events: list[EventOut]


class FiltersResponse(BaseModel):
    natures: list[str]
    stations: list[str]
    station_types: list[dict]
