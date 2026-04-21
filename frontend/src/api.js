const BASE = '';

function buildParams(params) {
  const qs = new URLSearchParams();
  if (params.since) qs.append('since', new Date(params.since).toISOString());
  if (params.until) qs.append('until', new Date(params.until).toISOString());
  if (params.stationTypeIds?.length) {
    params.stationTypeIds.forEach(id => qs.append('station_type_id', id));
  }
  if (params.natures?.length) {
    params.natures.forEach(n => qs.append('nature', n));
  }
  if (params.stationIdentifiers?.length) {
    params.stationIdentifiers.forEach(s => qs.append('station_identifier', s));
  }
  return qs;
}

export async function fetchEvents(params = {}) {
  const qs = buildParams(params);
  const resp = await fetch(`${BASE}/api/events?${qs}`);
  if (!resp.ok) throw new Error(`Events fetch failed: ${resp.status}`);
  return resp.json();
}

export async function fetchFilters() {
  const resp = await fetch(`${BASE}/api/filters`);
  if (!resp.ok) throw new Error(`Filters fetch failed: ${resp.status}`);
  return resp.json();
}

export async function triggerPoll() {
  const resp = await fetch(`${BASE}/api/admin/poll`, { method: 'POST' });
  if (!resp.ok) throw new Error(`Poll failed: ${resp.status}`);
  return resp.json();
}
