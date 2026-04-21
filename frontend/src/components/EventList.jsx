import { useState } from 'react';
import { format, parseISO } from 'date-fns';

function formatTime(ts) {
  if (!ts) return '—';
  try {
    return format(parseISO(ts), 'MM/dd HH:mm');
  } catch {
    return ts;
  }
}

export default function EventList({ events }) {
  const [open, setOpen] = useState(true);

  if (!events?.length) return null;

  return (
    <div className="event-list-panel">
      <button className="filters-header" onClick={() => setOpen(o => !o)}>
        <span className="filters-title">Unmapped Events</span>
        <span className="filter-badge">{events.length}</span>
        <span className="filters-chevron">{open ? '▲' : '▼'}</span>
      </button>

      {open && (
        <div className="event-list-scroll">
          {events.map(ev => (
            <div key={ev.pageId} className="event-row">
              <div className="event-row-nature">{ev.nature || '—'}</div>
              <div className="event-row-detail">
                {[ev.location, ev.municipality].filter(Boolean).join(', ') || '—'}
              </div>
              <div className="event-row-meta">
                <span className="event-row-unit">{ev.stationIdentifier || ''}</span>
                <span className="event-row-time">{formatTime(ev.eventTime)}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
