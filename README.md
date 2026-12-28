# Ocean Atlas

An interactive 3D globe for looking at the ocean: the cables and pipelines on
its floor, the ships on its surface, the weather above it and the species
recorded in it. Click any sea and it fills a panel with that water body's
description, recent news and observed marine life.

Everything is fetched live in the browser. There is no backend.

## Layers

| Layer | Source | Notes |
|---|---|---|
| Submarine cables | TeleGeography (community mirror) | 1,906 routes. CC BY-NC-SA 3.0 — credited in the UI. |
| Oil and gas pipelines | OpenStreetMap via Overpass | Slow by nature; 20–30s is normal, and Overpass rate-limits. |
| Ships | aisstream.io | Needs a free key. Without one the layer shows clearly-labelled sample vessels. |
| Marine life | OBIS | Record counts per hexagon on the globe; most-recorded species in the panel. |
| Ocean weather | Open-Meteo Marine | Wave height and direction. |
| Water body detail | Wikipedia, GDELT | GDELT is slow (9–15s) and sometimes returns nothing. |

## Running it

Needs Node 20.19+ or 22.12+ (Vite 8).

```bash
npm install
npm run dev      # http://localhost:5174
npm run build    # → dist/
npm run preview  # serve the production build
```

For live ship positions, create `.env.local`:

```
VITE_AISSTREAM_KEY=your_free_key_from_aisstream.io
```

The key is compiled into the client bundle, as any browser-side key is. Free
AIS keys are fine for that; do not put anything you would mind publishing here.

## Built with

React 19, Vite 8, globe.gl and three.js for the globe, Zustand for state,
vite-plugin-pwa for offline support and installability.

The globe and three.js are split into their own chunk, so a content change
does not make returning visitors re-download two megabytes. That chunk is
still large — the globe is the page, so there is nothing worth deferring.

## Deploying

Static. `npm run build` and serve `dist/`. `netlify.toml` and `vercel.json`
are included, both setting the SPA rewrite, the Node version and cache headers
that leave `index.html` and the service worker revalidating.

## Known limits

- The pipelines layer depends on Overpass, which is the most likely thing to
  fail or stall in front of someone.
- GDELT returns no articles for quieter seas, and is inconsistent run to run.
- The ships layer is sample data unless an AIS key is set.
- Cable routes are stylised by their source and do not trace real seabed paths.

## Data licensing

Cable data is TeleGeography's, CC BY-NC-SA 3.0: non-commercial use with
attribution, which the credit under the layer panel carries. The other sources
are open APIs used within their public terms.
