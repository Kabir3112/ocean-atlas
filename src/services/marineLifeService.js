// OBIS API - free, no key needed
const OBIS_BASE = 'https://api.obis.org/v3';

// Worldwide record counts on a coarse grid (about 400 cells, 160 KB), for the
// globe layer. Throws on failure so the caller can allow another try.
export async function fetchMarineGrid() {
  const res = await fetch(`${OBIS_BASE}/occurrence/grid/2`);
  if (!res.ok) throw new Error(`OBIS grid ${res.status}`);
  const data = await res.json();
  return (data.features || []).map((f) => {
    const [[west, south], , [east, north]] = f.geometry.coordinates[0];
    return { lat: (south + north) / 2, lng: (west + east) / 2, n: f.properties.n };
  });
}

export async function fetchMarineLife(bbox) {
  // bbox: { minLng, minLat, maxLng, maxLat }
  try {
    const { minLng, minLat, maxLng, maxLat } = bbox;
    const url = `${OBIS_BASE}/occurrence?geometry=POLYGON((${minLng} ${minLat},${maxLng} ${minLat},${maxLng} ${maxLat},${minLng} ${maxLat},${minLng} ${minLat}))&size=20`;
    const res = await fetch(url);
    if (!res.ok) throw new Error();
    const data = await res.json();
    const seen = new Set();
    return (data.results || [])
      .filter((r) => {
        if (!r.species || seen.has(r.species)) return false;
        seen.add(r.species);
        return true;
      })
      .slice(0, 15)
      .map((r) => ({
        species: r.species,
        kingdom: r.kingdom,
        phylum: r.phylum,
        class: r.class,
        vernacularName: r.vernacularName || null,
      }));
  } catch {
    return [];
  }
}
