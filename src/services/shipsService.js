import { OCEAN_GRID } from './weatherService';

const API_KEY = import.meta.env.VITE_AISSTREAM_KEY || '';
export const HAS_AIS_KEY = Boolean(API_KEY);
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
    onUpdate(buildSampleShips());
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

// Sample ships sit near the open-water weather points, so none lands ashore.
function buildSampleShips() {
  const TYPES = [
    ['Cargo', 70], ['Tanker', 80], ['Fishing', 30], ['Passenger', 60], ['Tug', 52], ['Container', 71],
  ];
  return OCEAN_GRID.filter((p) => !p.coastal).filter((_, i) => i % 2 === 0).slice(0, 40).map((p, i) => {
    const [type, shipType] = TYPES[i % TYPES.length];
    return {
      mmsi: 300000000 + i,
      name: `${type} ${i + 1}`,
      lat: p.lat + Math.random() * 2 - 1,
      lng: p.lng + Math.random() * 2 - 1,
      speed: Math.round(Math.random() * 22),
      heading: Math.round(Math.random() * 360),
      shipType,
      sample: true,
    };
  });
}
