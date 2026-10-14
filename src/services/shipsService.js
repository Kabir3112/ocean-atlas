const API_KEY = import.meta.env.VITE_AISSTREAM_KEY || '';
const WS_URL = 'wss://stream.aisstream.io/v0/stream';
const RECONNECT_DELAY = 5000;
const MAX_SHIPS = 2000;

let ws = null;
let reconnectTimer = null;
let currentBbox = null;
const listeners = new Set();
const shipMap = new Map();

export function subscribeShips(bbox, onUpdate) {
  listeners.add(onUpdate);
  currentBbox = bbox;

  if (API_KEY) {
    connect(bbox, onUpdate);
  } else {
    // No key — show labelled sample ships so the layer still renders
    onUpdate(buildSampleShips(bbox));
  }

  return () => listeners.delete(onUpdate);
}

export function unsubscribeShips(cb) {
  listeners.delete(cb);
}

function connect(bbox) {
  if (ws && ws.readyState <= WebSocket.OPEN) return;

  ws = new WebSocket(WS_URL);

  ws.onopen = () => {
    clearTimeout(reconnectTimer);
    ws.send(JSON.stringify({
      APIKey: API_KEY,
      BoundingBoxes: [[
        [bbox.minLat, bbox.minLng],
        [bbox.maxLat, bbox.maxLng],
      ]],
      FilterMessageTypes: ['PositionReport', 'StandardClassBPositionReport'],
    }));
  };

  ws.onmessage = (evt) => {
    try {
      const msg = JSON.parse(evt.data);
      const meta = msg.MetaData || {};
      const pos =
        msg.Message?.PositionReport ||
        msg.Message?.StandardClassBPositionReport;

      if (!pos) return;

      const lat = meta.latitude ?? pos.Latitude;
      const lng = meta.longitude ?? pos.Longitude;
      if (!lat || !lng) return;

      shipMap.set(meta.MMSI, {
        mmsi: meta.MMSI,
        name: (meta.ShipName || 'Unknown').trim(),
        lat,
        lng,
        speed: pos.Sog ?? 0,
        heading: pos.TrueHeading ?? pos.Cog ?? 0,
        shipType: meta.ShipType ?? 0,
      });

      // Cap memory usage
      if (shipMap.size > MAX_SHIPS) {
        shipMap.delete(shipMap.keys().next().value);
      }

      const ships = Array.from(shipMap.values());
      listeners.forEach((cb) => cb(ships));
    } catch {
      // malformed message — ignore
    }
  };

  ws.onerror = () => {
    ws.close();
  };

  ws.onclose = () => {
    reconnectTimer = setTimeout(() => {
      if (listeners.size > 0 && API_KEY) connect(currentBbox);
    }, RECONNECT_DELAY);
  };
}

function buildSampleShips(bbox) {
  const TYPES = ['Cargo', 'Tanker', 'Fishing', 'Passenger', 'Tug', 'Container'];
  return Array.from({ length: 40 }, (_, i) => ({
    mmsi: 300000000 + i,
    name: `${TYPES[i % TYPES.length]} ${i + 1}`,
    lat: bbox.minLat + Math.random() * (bbox.maxLat - bbox.minLat),
    lng: bbox.minLng + Math.random() * (bbox.maxLng - bbox.minLng),
    speed: Math.round(Math.random() * 22),
    heading: Math.round(Math.random() * 360),
    shipType: [70, 80, 30, 60, 52][i % 5],
    sample: true,
  }));
}
