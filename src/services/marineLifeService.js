import { latLngToCell, cellToLatLng } from 'h3-js';
import { loadWaterMask, isLand } from './waterMask';

// OBIS API - free, no key needed
const OBIS_BASE = 'https://api.obis.org/v3';

// H3 resolution 2: hexagons about 300 km across.
const HEX_RES = 2;

// Worldwide record counts (27,000 small squares, 630 KB compressed), summed into
// hexagons for the globe layer. OBIS also holds inland records (gulls, eels), so
// squares wholly on land are left out. Returns a Map of H3 cell id to { lat, lng, n }.
// Throws on failure so the caller can allow another try.
export async function fetchMarineGrid() {
  const [res] = await Promise.all([fetch(`${OBIS_BASE}/occurrence/grid/3`), loadWaterMask()]);
  if (!res.ok) throw new Error(`OBIS grid ${res.status}`);
  const data = await res.json();
  const cells = new Map();
  for (const f of data.features || []) {
    const [[west, south], , [east, north]] = f.geometry.coordinates[0];
    const corners = [[south, west], [south, east], [north, west], [north, east], [(south + north) / 2, (west + east) / 2]];
    if (corners.every(([lat, lng]) => isLand(lat, lng))) continue;
    const id = marineCellId((south + north) / 2, (west + east) / 2);
    const cell = cells.get(id);
    if (cell) cell.n += f.properties.n;
    else {
      const [lat, lng] = cellToLatLng(id);
      cells.set(id, { lat, lng, n: f.properties.n });
    }
  }
  return cells;
}

export function marineCellId(lat, lng) {
  return latLngToCell(lat, lng, HEX_RES);
}

// The most-recorded species inside a body's bounding box. Returns null when
// OBIS could not answer, and [] when it holds nothing there.
export async function fetchMarineLife({ minLng, minLat, maxLng, maxLat }) {
  const box = (w, e) => `((${w} ${minLat},${e} ${minLat},${e} ${maxLat},${w} ${maxLat},${w} ${minLat}))`;
  // Split at the date line, or the box wraps the wrong way round the world.
  const geometry = minLng > maxLng
    ? `MULTIPOLYGON(${box(minLng, 180)},${box(-180, maxLng)})`
    : `POLYGON${box(minLng, maxLng)}`;
  try {
    const res = await fetch(`${OBIS_BASE}/checklist?geometry=${encodeURIComponent(geometry)}&size=60`);
    if (!res.ok) throw new Error(`OBIS checklist ${res.status}`);
    const data = await res.json();
    return (data.results || [])
      .filter((r) => r.taxonRank === 'Species' && r.species)
      .slice(0, 15)
      .map((r) => ({
        species: r.species,
        kingdom: r.kingdom,
        phylum: r.phylum,
        class: r.class,
        records: r.records,
      }));
  } catch {
    return null;
  }
}
