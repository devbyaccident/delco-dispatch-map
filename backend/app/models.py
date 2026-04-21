from datetime import datetime
from sqlalchemy import (
    Integer, SmallInteger, Text, Double, DateTime, String, Index
)
from sqlalchemy.orm import Mapped, mapped_column
from .database import Base


class Event(Base):
    __tablename__ = "events"

    page_id: Mapped[int] = mapped_column(Integer, primary_key=True)
    station: Mapped[str | None] = mapped_column(Text)
    station_identifier: Mapped[str | None] = mapped_column(Text)
    station_type_id: Mapped[int | None] = mapped_column(SmallInteger)
    capcode: Mapped[str | None] = mapped_column(Text)
    location: Mapped[str | None] = mapped_column(Text)
    municipality_id: Mapped[int | None] = mapped_column(Integer)
    municipality: Mapped[str | None] = mapped_column(Text)
    incident_number: Mapped[str | None] = mapped_column(Text)
    nature: Mapped[str | None] = mapped_column(Text)
    cross_street1: Mapped[str | None] = mapped_column(Text)
    cross_street2: Mapped[str | None] = mapped_column(Text)
    notes: Mapped[str | None] = mapped_column(Text)
    event_time: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    apartment_suite: Mapped[str | None] = mapped_column(Text)
    location_info: Mapped[str | None] = mapped_column(Text)
    message: Mapped[str | None] = mapped_column(Text)
    lat: Mapped[float | None] = mapped_column(Double)
    lon: Mapped[float | None] = mapped_column(Double)
    geocode_source: Mapped[str | None] = mapped_column(String(20))
    geocoded_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=datetime.utcnow
    )

    __table_args__ = (
        Index("events_event_time_idx", "event_time"),
        Index("events_station_type_idx", "station_type_id"),
        Index("events_nature_idx", "nature"),
        Index("events_incident_number_idx", "incident_number"),
    )
