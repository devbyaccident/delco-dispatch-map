import { useState, useEffect, useCallback, useRef } from 'react';
import { subHours, format } from 'date-fns';
import MapView from './components/MapView';
import Filters from './components/Filters';
import EventList from './components/EventList';
import { fetchEvents, fetchFilters, triggerPoll } from './api';

const DEFAULT_FILTERS = () => ({
  since: subHours(new Date(), 24).toISOString(),
  until: null,
  stationTypeIds: [],
  natures: [],
  stationIdentifiers: [],
});

export default function App() {
  const [filterState, setFilterState] = useState(DEFAULT_FILTERS);
  const [events, setEvents] = useState([]);
  const [filters, setFilters] = useState(null);
  const [loading, setLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [error, setError] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const intervalRef = useRef(null);

  const loadEvents = useCallback(async (fs) => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchEvents({
        since: fs.since,
        until: fs.until,
        stationTypeIds: fs.stationTypeIds,
        natures: fs.natures,
        stationIdentifiers: fs.stationIdentifiers,
      });
      setEvents(data.events ?? []);
      setLastUpdated(new Date());
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFilters()
      .then(data => {
        setFilters(data);
        setFilterState(prev => ({
          ...prev,
          stationTypeIds: data.station_types?.map(t => t.id) ?? [],
        }));
      })
      .catch(e => setError(e.message));
  }, []);

  useEffect(() => {
    loadEvents(filterState);
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = setInterval(() => loadEvents(filterState), 60000);
    return () => clearInterval(intervalRef.current);
  }, [filterState, loadEvents]);

  async function handleRefresh() {
    try {
      await triggerPoll();
    } catch {}
    loadEvents(filterState);
  }

  const allMapped = events.filter(e => e.lat != null && e.lon != null);
  const unmappedEvents = events.filter(e => e.lat == null || e.lon == null);

  // One pin per (stationTypeId, location) — keep the most recent event at each spot
  const mappedEvents = (() => {
    const seen = new Set();
    return [...allMapped]
      .sort((a, b) => new Date(b.eventTime || 0) - new Date(a.eventTime || 0))
      .filter(e => {
        const key = `${e.stationTypeId}|${e.location ?? `${e.lat?.toFixed(4)},${e.lon?.toFixed(4)}`}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
  })();

  return (
    <div className="app">
      {sidebarOpen && (
        <div className="sidebar-backdrop" onClick={() => setSidebarOpen(false)} />
      )}
      <aside className={`sidebar ${sidebarOpen ? 'sidebar--open' : ''}`}>
        <div className="status-bar">
          <button className="sidebar-close-btn" onClick={() => setSidebarOpen(false)} aria-label="Close">✕</button>
          <span className="status-count">{mappedEvents.length} pin{mappedEvents.length !== 1 ? 's' : ''} · {events.length} event{events.length !== 1 ? 's' : ''}</span>
          {lastUpdated && (
            <span className="status-time">
              Updated {format(lastUpdated, 'HH:mm:ss')}
            </span>
          )}
          <button className="refresh-btn" onClick={handleRefresh} disabled={loading}>
            {loading ? '…' : 'Refresh'}
          </button>
        </div>
        {error && <div className="error-bar">{error}</div>}
        <div className="sidebar-scroll">
          <Filters
            filters={filters}
            value={filterState}
            onChange={setFilterState}
          />
          <EventList events={unmappedEvents} />
        </div>
      </aside>
      <main className="map-area">
        <button className="sidebar-toggle-btn" onClick={() => setSidebarOpen(o => !o)} aria-label="Toggle filters">
          ☰
        </button>
        <MapView events={mappedEvents} loading={loading} />
      </main>
    </div>
  );
}
