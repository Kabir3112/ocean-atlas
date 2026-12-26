// Both original sources are dead. submarinecablemap.com serves the file with no
// Access-Control-Allow-Origin header, so a browser can never read it, and
// TeleGeography's own GitHub repo now 404s entirely — which meant this layer was
// silently falling through to the slow Overpass path on every visit.
//
// This is a community mirror of the same TeleGeography data, in the identical
// GeoJSON shape, served CORS-open. Data is CC BY-NC-SA 3.0: non-commercial use
// with attribution, which the credit line in the cables panel carries.
const TELEGEOGRAPHY_URLS = [
  'https://raw.githubusercontent.com/JesseCallahanBryant/undersea-cables/main/data/cable-geo.json',
];

const OVERPASS_URL = 'https://overpass-api.de/api/interpreter';
const CACHE_KEY = 'ocean_atlas_cables_v1';
const TIMEOUT_MS = 30000;

// Fallback: named submarine cables from OpenStreetMap
const OSM_QUERY = `[out:json][timeout:25];
way["man_made"="submarine_cable"]["name"];
out geom;`;

export async function fetchCables() {
  const cached = sessionStorage.getItem(CACHE_KEY);
  if (cached) return JSON.parse(cached);

  // 1. Try TeleGeography (works in real browsers with CORS)
  for (const url of TELEGEOGRAPHY_URLS) {
    try {
      const res = await withTimeout(fetch(url), TIMEOUT_MS);
      if (!res.ok) continue;
      const data = await res.json();
      const paths = telegeographyToPaths(data);
      if (paths.length) {
        sessionStorage.setItem(CACHE_KEY, JSON.stringify(paths));
        return paths;
      }
    } catch {
      // try next
    }
  }

  // 2. Fallback: OSM Overpass
  try {
    const res = await withTimeout(
      fetch(OVERPASS_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'data=' + encodeURIComponent(OSM_QUERY),
      }),
      TIMEOUT_MS
    );
    if (!res.ok) throw new Error();
    const data = await res.json();
    const paths = osmCablesToPaths(data.elements || []);
    sessionStorage.setItem(CACHE_KEY, JSON.stringify(paths));
    return paths;
  } catch {
    return [];
  }
}

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms)),
  ]);
}

function telegeographyToPaths(data) {
  const paths = [];
  (data.features || []).forEach((feat) => {
    const geoms =
      feat.geometry?.type === 'MultiLineString'
        ? feat.geometry.coordinates
        : feat.geometry?.type === 'LineString'
        ? [feat.geometry.coordinates]
        : [];
    geoms.forEach((line) =>
      paths.push({
        coords:   line.map(([lng, lat]) => ({ lat, lng })),
        color:    feat.properties?.color || '#f72585',
        name:     feat.properties?.name || 'Submarine Cable',
        cableId:  feat.properties?.id   || null,
        type:     'cable',
        dash:     true,
        source:   'telegeography',
      })
    );
  });
  return paths;
}

function osmCablesToPaths(elements) {
  return elements
    .filter((el) => el.type === 'way' && el.geometry?.length > 1)
    .map((el) => ({
      type:   'cable',
      dash:   true,
      coords: el.geometry.map((p) => ({ lat: p.lat, lng: p.lon })),
      color: '#f72585',
      name: el.tags?.name || 'Submarine Cable',
      source: 'osm',
    }));
}
