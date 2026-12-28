import { readCache, writeCache } from './cache';

// ~105 ocean sample points across all major basins. `coastal` marks the ones
// within a degree of land.
export const OCEAN_GRID = [
  // North Atlantic
  { lat: 55, lng: -35 }, { lat: 50, lng: -30 }, { lat: 50, lng: -45 },
  { lat: 45, lng: -40 }, { lat: 40, lng: -50 }, { lat: 40, lng: -35 },
  { lat: 35, lng: -45 }, { lat: 30, lng: -40 }, { lat: 25, lng: -35 },
  { lat: 20, lng: -35 }, { lat: 15, lng: -35 }, { lat: 10, lng: -30 },
  // Caribbean & Gulf of Mexico
  { lat: 18, lng: -75 }, { lat: 15, lng: -65 }, { lat: 25, lng: -90 }, { lat: 22, lng: -85 },
  // South Atlantic
  { lat: 5, lng: -30 }, { lat: 0, lng: -25 }, { lat: -5, lng: -25 },
  { lat: -10, lng: -25 }, { lat: -15, lng: -25 }, { lat: -20, lng: -30 },
  { lat: -25, lng: -35 }, { lat: -30, lng: -35 }, { lat: -35, lng: -35 },
  { lat: -40, lng: -20 }, { lat: -45, lng: -20 }, { lat: -50, lng: -30 },
  // North Pacific
  { lat: 55, lng: -160, coastal: true }, { lat: 55, lng: -175 }, { lat: 50, lng: -155 },
  { lat: 50, lng: -170 }, { lat: 45, lng: -145 }, { lat: 45, lng: -160 },
  { lat: 40, lng: -140 }, { lat: 40, lng: -155 }, { lat: 35, lng: -140 },
  { lat: 30, lng: -145 }, { lat: 25, lng: -145 }, { lat: 20, lng: -145 },
  { lat: 15, lng: -140 }, { lat: 10, lng: -140 },
  // Central & South Pacific
  { lat: 5, lng: -155 }, { lat: 0, lng: -165 }, { lat: -5, lng: -160 },
  { lat: -10, lng: -160 }, { lat: -15, lng: -165 },
  { lat: -20, lng: -155 }, { lat: -25, lng: -150 }, { lat: -30, lng: -145 },
  { lat: -35, lng: -140 }, { lat: -40, lng: -130 }, { lat: -45, lng: -120 },
  { lat: -50, lng: -115 }, { lat: -55, lng: -110 },
  // West Pacific
  { lat: 40, lng: 150 }, { lat: 35, lng: 145 }, { lat: 30, lng: 140 },
  { lat: 25, lng: 130 }, { lat: 20, lng: 125 }, { lat: 15, lng: 120, coastal: true },
  { lat: 10, lng: 118 }, { lat: 5, lng: 115, coastal: true }, { lat: 0, lng: 130, coastal: true },
  { lat: -5, lng: 120, coastal: true }, { lat: -10, lng: 125, coastal: true }, { lat: -15, lng: 130, coastal: true },
  { lat: -20, lng: 165, coastal: true },
  // Indian Ocean — Arabian Sea
  { lat: 20, lng: 60 }, { lat: 15, lng: 60 }, { lat: 10, lng: 65 },
  { lat: 5, lng: 70 }, { lat: 0, lng: 70 },
  // Indian Ocean — Bay of Bengal
  { lat: 15, lng: 85 }, { lat: 10, lng: 85 }, { lat: 5, lng: 90 },
  // Central & South Indian Ocean
  { lat: -5, lng: 70 }, { lat: -10, lng: 75 }, { lat: -15, lng: 75 },
  { lat: -20, lng: 80 }, { lat: -25, lng: 85 }, { lat: -30, lng: 80 },
  { lat: -35, lng: 75 }, { lat: -40, lng: 70 }, { lat: -45, lng: 65 },
  { lat: -50, lng: 60 },
  // Southern Ocean
  { lat: -60, lng: -150 }, { lat: -60, lng: -120 }, { lat: -60, lng: -90 },
  { lat: -60, lng: -60 },  { lat: -60, lng: -30 },  { lat: -60, lng: 0 },
  { lat: -60, lng: 30 },   { lat: -60, lng: 60 },   { lat: -60, lng: 90 },
  { lat: -60, lng: 120 },  { lat: -60, lng: 150 },
  // Mediterranean
  { lat: 38, lng: 10, coastal: true }, { lat: 37, lng: 20 }, { lat: 36, lng: 30, coastal: true },
  // Arctic Ocean
  { lat: 75, lng: 0 }, { lat: 75, lng: 30 }, { lat: 72, lng: -20 }, { lat: 75, lng: 60, coastal: true },
  // Norwegian / Barents seas
  { lat: 68, lng: 5 }, { lat: 70, lng: 20, coastal: true },
];

const CACHE_KEY = 'oa_weather_v2';
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour
const BATCH = 25;

export async function fetchMarineWeather() {
  const cached = readCache(CACHE_KEY);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) return cached.data;

  const batches = [];
  for (let i = 0; i < OCEAN_GRID.length; i += BATCH) {
    batches.push(OCEAN_GRID.slice(i, i + BATCH));
  }

  const batchResults = await Promise.all(
    batches.map(async (batch) => {
      const lats = batch.map((p) => p.lat).join(',');
      const lngs = batch.map((p) => p.lng).join(',');
      const res = await fetch(
        `https://marine-api.open-meteo.com/v1/marine?latitude=${lats}&longitude=${lngs}` +
          `&current=wave_height,wave_direction,wave_period,wind_wave_height,wind_wave_direction,swell_wave_height`
      );
      if (!res.ok) throw new Error(`Open-Meteo ${res.status}`);
      const json = await res.json();
      return Array.isArray(json) ? json : [json];
    })
  );

  const flat = batchResults.flat();
  const data = OCEAN_GRID.map((pt, i) => {
    const cur = flat[i]?.current ?? {};
    return {
      lat: pt.lat,
      lng: pt.lng,
      waveHeight:     cur.wave_height        ?? null,
      waveDir:        cur.wave_direction     ?? null,
      wavePeriod:     cur.wave_period        ?? null,
      windWaveHeight: cur.wind_wave_height   ?? null,
      windWaveDir:    cur.wind_wave_direction ?? null,
      swellHeight:    cur.swell_wave_height  ?? null,
    };
  });

  writeCache(CACHE_KEY, { data, ts: Date.now() });
  return data;
}
