import { useState, useMemo } from 'react';
import { subHours, subDays, format } from 'date-fns';

const TYPE_COLORS = { 1: '#3b82f6', 2: '#ef4444', 3: '#22c55e' };

const PRESETS = [
  { label: '1h', hours: 1 },
  { label: '6h', hours: 6 },
  { label: '24h', hours: 24 },
  { label: '7d', hours: 168 },
];

function countActiveFilters(value) {
  let count = 0;
  const defaultSince = subHours(new Date(), 24).toISOString();
  if (value.since && Math.abs(new Date(value.since) - new Date(defaultSince)) > 60000) count++;
  if (value.until) count++;
  if (value.natures?.length > 0) count++;
  if (value.stationIdentifiers?.length > 0) count++;
  return count;
}

function SearchableList({ items, selected, onChange, placeholder }) {
  const [search, setSearch] = useState('');
  const filtered = useMemo(
    () => items.filter(i => i.toLowerCase().includes(search.toLowerCase())),
    [items, search]
  );

  function toggle(item) {
    if (selected.includes(item)) {
      onChange(selected.filter(s => s !== item));
    } else {
      onChange([...selected, item]);
    }
  }

  return (
    <div className="searchable-list">
      <input
        className="search-input"
        placeholder={placeholder}
        value={search}
        onChange={e => setSearch(e.target.value)}
      />
      <div className="list-scroll">
        {filtered.length === 0 && (
          <div className="list-empty">No matches</div>
        )}
        {filtered.map(item => (
          <label key={item} className="list-item">
            <input
              type="checkbox"
              checked={selected.includes(item)}
              onChange={() => toggle(item)}
            />
            <span>{item}</span>
          </label>
        ))}
      </div>
    </div>
  );
}

export default function Filters({ filters, value, onChange }) {
  const [open, setOpen] = useState(true);
  const [customRange, setCustomRange] = useState(false);

  const activeCount = countActiveFilters(value);

  function applyPreset(hours) {
    setCustomRange(false);
    onChange({ ...value, since: subHours(new Date(), hours).toISOString(), until: null });
  }

  function getActivePreset() {
    if (customRange || value.until) return null;
    if (!value.since) return 24;
    const diffHours = (Date.now() - new Date(value.since)) / 3600000;
    const match = PRESETS.find(p => Math.abs(diffHours - p.hours) < 0.1);
    return match?.hours ?? null;
  }

  function handleCustomSince(e) {
    setCustomRange(true);
    onChange({ ...value, since: e.target.value ? new Date(e.target.value).toISOString() : null });
  }

  function handleCustomUntil(e) {
    setCustomRange(true);
    onChange({ ...value, until: e.target.value ? new Date(e.target.value).toISOString() : null });
  }

  function reset() {
    setCustomRange(false);
    onChange({
      since: subHours(new Date(), 24).toISOString(),
      until: null,
      stationTypeIds: filters?.station_types?.map(t => t.id) ?? [],
      natures: [],
      stationIdentifiers: [],
    });
  }

  const activePreset = getActivePreset();

  const toLocalInput = iso => {
    if (!iso) return '';
    const d = new Date(iso);
    return format(d, "yyyy-MM-dd'T'HH:mm");
  };

  return (
    <div className="filters-panel">
      <button className="filters-header" onClick={() => setOpen(o => !o)}>
        <span className="filters-title">Filters</span>
        {activeCount > 0 && <span className="filter-badge">{activeCount}</span>}
        <span className="filters-chevron">{open ? '▲' : '▼'}</span>
      </button>

      {open && (
        <div className="filters-body">
          <section className="filter-section">
            <div className="filter-label">Time Range</div>
            <div className="preset-row">
              {PRESETS.map(p => (
                <button
                  key={p.hours}
                  className={`preset-btn ${activePreset === p.hours ? 'active' : ''}`}
                  onClick={() => applyPreset(p.hours)}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div className="custom-range">
              <label className="range-label">From</label>
              <input
                type="datetime-local"
                className="dt-input"
                value={toLocalInput(value.since)}
                onChange={handleCustomSince}
              />
              <label className="range-label">To</label>
              <input
                type="datetime-local"
                className="dt-input"
                value={toLocalInput(value.until)}
                onChange={handleCustomUntil}
              />
            </div>
          </section>

          <section className="filter-section">
            <div className="filter-label">Station Type</div>
            <div className="checkbox-group">
              {(filters?.station_types ?? []).map(t => (
                <label key={t.id} className="checkbox-item">
                  <input
                    type="checkbox"
                    checked={value.stationTypeIds?.includes(t.id) ?? false}
                    onChange={e => {
                      const ids = value.stationTypeIds ?? [];
                      onChange({
                        ...value,
                        stationTypeIds: e.target.checked
                          ? [...ids, t.id]
                          : ids.filter(id => id !== t.id),
                      });
                    }}
                  />
                  <span
                    className="type-dot"
                    style={{ background: TYPE_COLORS[t.id] ?? '#94a3b8' }}
                  />
                  <span>{t.label}</span>
                </label>
              ))}
            </div>
          </section>

          <section className="filter-section">
            <div className="filter-label">
              Event Type
              {value.natures?.length > 0 && (
                <span className="sub-badge">{value.natures.length}</span>
              )}
            </div>
            <SearchableList
              items={filters?.natures ?? []}
              selected={value.natures ?? []}
              onChange={natures => onChange({ ...value, natures })}
              placeholder="Search event types…"
            />
          </section>

          <section className="filter-section">
            <div className="filter-label">
              Unit / Station
              {value.stationIdentifiers?.length > 0 && (
                <span className="sub-badge">{value.stationIdentifiers.length}</span>
              )}
            </div>
            <SearchableList
              items={filters?.stations ?? []}
              selected={value.stationIdentifiers ?? []}
              onChange={stationIdentifiers => onChange({ ...value, stationIdentifiers })}
              placeholder="Search stations…"
            />
          </section>

          <button className="reset-btn" onClick={reset}>
            Reset Filters
          </button>
        </div>
      )}
    </div>
  );
}
