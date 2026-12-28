import { readCache, writeCache } from './cache';

const OVERPASS_URL = 'https://overpass-api.de/api/interpreter';
const CACHE_KEY = 'ocean_atlas_pipelines_v5';
const FETCH_TIMEOUT_MS = 45000;

// Named oil/gas route-relations only
const QUERY = `[out:json][timeout:40];
(
  relation["route"="pipeline"]["name"]["substance"~"oil|gas|fuel|petroleum|lng|lpg|diesel",i];
  relation["route"="pipeline"]["name"]["pipeline"~"oil|gas|fuel|petroleum",i];
  relation["man_made"="pipeline"]["name"]["substance"~"oil|gas|fuel|petroleum|lng|lpg|diesel",i];
);
out geom;`;

export async function fetchPipelines() {
  const cached = readCache(CACHE_KEY);
  if (cached) return cached;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const res = await fetch(OVERPASS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'data=' + encodeURIComponent(QUERY),
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!res.ok) throw new Error(`Overpass ${res.status}`);
    const data = await res.json();
    const lines = osmToLines(data.elements || []);
    // Often too large for sessionStorage; not caching it is fine.
    writeCache(CACHE_KEY, lines);
    return lines;
  } catch (err) {
    clearTimeout(timer);
    if (err.name === 'AbortError') throw new Error('Overpass timeout', { cause: err });
    throw err;
  }
}

function osmToLines(elements) {
  const lines = [];
  for (const el of elements) {
    if (el.type !== 'relation' || !el.members) continue;
    const name = el.tags?.['name:en'] || el.tags?.name || 'Pipeline';
    const substance = el.tags?.substance || el.tags?.pipeline || el.tags?.['pipeline:type'] || 'oil';
    const isGas = /gas/i.test(substance);
    const color = isGas ? '#ffd166' : '#ef476f';

    for (const member of el.members) {
      if (member.geometry?.length > 1) {
        lines.push({
          type: 'pipeline',
          coords: member.geometry.map((p) => ({ lat: p.lat, lng: p.lon })),
          name,
          substance,
          color,
          operator:    el.tags?.operator    || el.tags?.owner       || null,
          website:     el.tags?.website     || el.tags?.url         || null,
          description: el.tags?.description || el.tags?.note        || null,
          osmId:       el.id                || null,
        });
      }
    }
  }
  return lines;
}
