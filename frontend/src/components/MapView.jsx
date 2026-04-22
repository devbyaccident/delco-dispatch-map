import { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, ZoomControl, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet.markercluster';
import { format, parseISO } from 'date-fns';

const TYPE_COLORS = {
  1: { color: '#3b82f6', label: 'Ambulance' },
  2: { color: '#ef4444', label: 'Fire' },
  3: { color: '#22c55e', label: 'ALS/Medical' },
};

const DEFAULT_COLOR = '#94a3b8';
const CENTER = [39.917, -75.377];

function createIcon(color) {
  return L.divIcon({
    className: '',
    html: `<div style="
      width:14px;height:14px;
      border-radius:50%;
      background:${color};
      border:2px solid rgba(255,255,255,0.7);
      box-shadow:0 0 6px ${color}88;
    "></div>`,
    iconSize: [14, 14],
    iconAnchor: [7, 7],
    popupAnchor: [0, -10],
  });
}

function formatTime(ts) {
  if (!ts) return '—';
  try {
    return format(parseISO(ts), 'MM/dd/yyyy HH:mm:ss');
  } catch {
    return ts;
  }
}

function buildPopupContent(event) {
  const { nature, location, municipality, apartmentSuite, locationInfo,
          incidentNumber, stationIdentifier, notes, message, eventTime, geocodeSource } = event;

  const addr = [locationInfo, location, apartmentSuite, municipality]
    .filter(Boolean).join(', ');

  return `
    <div class="popup-inner">
      ${nature ? `<div class="popup-nature">${nature}</div>` : ''}
      ${addr ? `<div class="popup-row"><span class="popup-label">Location</span><span>${addr}</span></div>` : ''}
      ${incidentNumber ? `<div class="popup-row"><span class="popup-label">Incident</span><span>${incidentNumber}</span></div>` : ''}
      ${stationIdentifier ? `<div class="popup-row"><span class="popup-label">Unit</span><span>${stationIdentifier}</span></div>` : ''}
      ${notes ? `<div class="popup-row popup-notes"><span class="popup-label">Notes</span><span>${notes}</span></div>` : ''}
      ${message ? `<div class="popup-row popup-notes"><span class="popup-label">Message</span><span>${message}</span></div>` : ''}
      ${eventTime ? `<div class="popup-row"><span class="popup-label">Time</span><span class="popup-time">${formatTime(eventTime)}</span></div>` : ''}
      ${geocodeSource ? `<div class="popup-source">${geocodeSource}</div>` : ''}
    </div>
  `;
}

function MarkerLayer({ events }) {
  const map = useMap();
  const clusterRef = useRef(null);

  useEffect(() => {
    if (clusterRef.current) {
      map.removeLayer(clusterRef.current);
    }

    const group = L.markerClusterGroup({
      maxClusterRadius: 40,
      spiderfyOnMaxZoom: true,
      showCoverageOnHover: false,
      iconCreateFunction(cluster) {
        const count = cluster.getChildCount();
        return L.divIcon({
          html: `<div class="cluster-icon">${count}</div>`,
          className: '',
          iconSize: [36, 36],
          iconAnchor: [18, 18],
        });
      },
    });

    const validEvents = events.filter(e => e.lat != null && e.lon != null);

    validEvents.forEach(event => {
      const typeInfo = TYPE_COLORS[event.stationTypeId] || { color: DEFAULT_COLOR };
      const icon = createIcon(typeInfo.color);
      const marker = L.marker([event.lat, event.lon], { icon });
      marker.bindPopup(buildPopupContent(event), { maxWidth: 300, className: 'dark-popup' });
      group.addLayer(marker);
    });

    map.addLayer(group);
    clusterRef.current = group;

    if (validEvents.length > 0) {
      try {
        const bounds = group.getBounds();
        if (bounds.isValid()) {
          map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
        }
      } catch {}
    }

    return () => {
      if (clusterRef.current) map.removeLayer(clusterRef.current);
    };
  }, [events, map]);

  return null;
}

export default function MapView({ events, loading }) {
  return (
    <div className="map-wrapper">
      {loading && (
        <div className="map-loading">
          <div className="spinner" />
        </div>
      )}
      <MapContainer
        center={CENTER}
        zoom={12}
        style={{ height: '100%', width: '100%' }}
        zoomControl={false}
      >
        <ZoomControl position="topright" />
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
          subdomains="abcd"
          maxZoom={20}
        />
        <MarkerLayer events={events} />
      </MapContainer>

      <div className="map-legend">
        {Object.entries(TYPE_COLORS).map(([id, info]) => (
          <div key={id} className="legend-item">
            <span className="legend-dot" style={{ background: info.color }} />
            <span>{info.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
