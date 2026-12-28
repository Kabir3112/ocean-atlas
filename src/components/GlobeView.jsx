import { useEffect, useRef, useCallback } from 'react';
import GlobeGL from 'globe.gl';
import { useStore } from '../store/useStore';
import { WATER_BODIES, getBodyByLatLng, getZoomAltitude } from '../data/waterBodies';
import { subscribeShips } from '../services/shipsService';
import { fetchPipelines } from '../services/pipelineService';
import { fetchCables } from '../services/cablesService';
import { fetchMarineWeather } from '../services/weatherService';
import { fetchMarineGrid } from '../services/marineLifeService';

export default function GlobeView() {
  const containerRef = useRef(null);
  const globeRef     = useRef(null);
  const shipsRef     = useRef([]);

  // ── Subscribe with selectors to avoid unnecessary re-renders ──
  const activeLayers   = useStore((s) => s.activeLayers);
  const cablesData     = useStore((s) => s.cablesData);
  const pipelinesData  = useStore((s) => s.pipelinesData);
  const weatherData    = useStore((s) => s.weatherData);
  const marineLifeData = useStore((s) => s.marineLifeData);

  const setSelectedBody    = useStore((s) => s.setSelectedBody);
  const setSelectedPath    = useStore((s) => s.setSelectedPath);
  const setSelectedShip    = useStore((s) => s.setSelectedShip);
  const setSelectedWeather = useStore((s) => s.setSelectedWeather);
  const setGlobeRef        = useStore((s) => s.setGlobeRef);
  const setShipsData       = useStore((s) => s.setShipsData);
  const setCablesData      = useStore((s) => s.setCablesData);
  const setPipelinesData   = useStore((s) => s.setPipelinesData);
  const setWeatherData     = useStore((s) => s.setWeatherData);
  const setMarineLifeData  = useStore((s) => s.setMarineLifeData);
  const setLayerLoading    = useStore((s) => s.setLayerLoading);

  // Written in an effect, not during render: a render can be thrown away or
  // replayed, and mutating a ref then is what React warns about. The globe's
  // own handlers read this on user interaction, long after paint.
  const activeLayersRef    = useRef(activeLayers);
  useEffect(() => { activeLayersRef.current = activeLayers; }, [activeLayers]);
  const weatherFetchedRef  = useRef(false);
  const lifeFetchedRef     = useRef(false);

  // ── Init globe once ──────────────────────────────────────────
  const initGlobe = useCallback(async () => {
    if (!containerRef.current || globeRef.current) return;

    const globe = GlobeGL()(containerRef.current)
      .globeImageUrl('//unpkg.com/three-globe/example/img/earth-blue-marble.jpg')
      .bumpImageUrl('//unpkg.com/three-globe/example/img/earth-topology.png')
      .backgroundImageUrl('//unpkg.com/three-globe/example/img/night-sky.png')
      .width(containerRef.current.clientWidth)
      .height(containerRef.current.clientHeight)
      .atmosphereColor('#1a7abf')
      .atmosphereAltitude(0.15)
      .htmlElementsData(WATER_BODIES)
      .htmlLat((d) => d.lat)
      .htmlLng((d) => d.lng)
      .htmlElement((d) => {
        const el = document.createElement('div');
        el.className = 'water-label';
        el.dataset.type = d.type;
        el.textContent = d.name;
        el.addEventListener('click', (e) => {
          e.stopPropagation();
          handleBodyClick(d);
        });
        return el;
      })
      .onGlobeClick(({ lat, lng }) => {
        const body = getBodyByLatLng(lat, lng);
        if (body) handleBodyClick(body);
      })
      // Marine-life cells sit on top of the sea, so pass their clicks through.
      .onHexClick((_hex, _event, { lat, lng }) => {
        const body = getBodyByLatLng(lat, lng);
        if (body) handleBodyClick(body);
      })
      .onPathClick((pathObj) => {
        if (pathObj?.name) setSelectedPath(pathObj);
      })
      .onPointClick((point) => {
        if (point?.mmsi) setSelectedShip(point);
      })
      .onArcClick((arc) => {
        if (arc?.weatherData) setSelectedWeather(arc.weatherData);
      });

    function handleBodyClick(body) {
      setSelectedBody(body);
      globe.pointOfView({ lat: body.lat, lng: body.lng, altitude: getZoomAltitude(body) }, 1000);
    }

    globeRef.current = globe;
    setGlobeRef(globe);

    // ── Fetch data — store it; reactive effects below will render it ──
    fetchCables()
      .then((paths) => { if (paths.length) setCablesData(paths); })
      .finally(() => setLayerLoading('cables', false));

    fetchPipelines()
      .then((paths) => { if (paths.length) setPipelinesData(paths); })
      .finally(() => setLayerLoading('pipelines', false));

    // ── Ships ────────────────────────────────────────────────────
    subscribeShips(
      { minLat: -80, maxLat: 80, minLng: -180, maxLng: 180 },
      (ships) => {
        shipsRef.current = ships;
        setShipsData(ships);
        setLayerLoading('ships', false);
        if (activeLayersRef.current.ships) applyShips(globe, ships);
      }
    );

    // Responsive resize
    const ro = new ResizeObserver(() => {
      if (containerRef.current)
        globe.width(containerRef.current.clientWidth).height(containerRef.current.clientHeight);
    });
    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { initGlobe(); }, [initGlobe]);

  // ── Re-render paths whenever cables, pipelines, or layer toggles change ──
  // This fires whenever: data first arrives, user toggles a layer
  useEffect(() => {
    const globe = globeRef.current;
    if (!globe) return;
    const cables = activeLayers.cables ? (cablesData ?? []) : [];
    const pipes  = activeLayers.pipelines ? (pipelinesData ?? []) : [];
    applyMergedPaths(globe, cables, pipes);
  }, [activeLayers, cablesData, pipelinesData]);

  // ── Re-render ships when layer toggled ──────────────────────
  useEffect(() => {
    const globe = globeRef.current;
    if (!globe) return;
    if (activeLayers.ships) applyShips(globe, shipsRef.current);
    else globe.pointsData([]);
  }, [activeLayers.ships]);

  // ── Lazy-fetch weather on first toggle ───────────────────────
  useEffect(() => {
    if (!activeLayers.weather) return;
    if (weatherFetchedRef.current) return;
    weatherFetchedRef.current = true;
    setLayerLoading('weather', true);
    fetchMarineWeather()
      .then((data) => { if (data?.length) setWeatherData(data); })
      .catch(() => {}) // silently degrade
      .finally(() => setLayerLoading('weather', false));
  }, [activeLayers.weather]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Render weather arcs when data / toggle changes ───────────
  useEffect(() => {
    const globe = globeRef.current;
    if (!globe) return;
    if (activeLayers.weather && weatherData?.length) {
      applyWeather(globe, weatherData);
    } else {
      globe.arcsData([]);
    }
  }, [activeLayers.weather, weatherData]);

  // ── Marine life: fetch on first toggle, then draw ────────────
  useEffect(() => {
    if (!activeLayers.marineLife || lifeFetchedRef.current) return;
    lifeFetchedRef.current = true;
    setLayerLoading('marineLife', true);
    fetchMarineGrid()
      .then(setMarineLifeData)
      .catch(() => { lifeFetchedRef.current = false; }) // next toggle retries
      .finally(() => setLayerLoading('marineLife', false));
  }, [activeLayers.marineLife]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const globe = globeRef.current;
    if (!globe) return;
    applyMarineLife(globe, activeLayers.marineLife ? (marineLifeData ?? []) : []);
  }, [activeLayers.marineLife, marineLifeData]);

  return <div ref={containerRef} className="globe-container" />;
}

// ── Helpers ──────────────────────────────────────────────────────

function applyMergedPaths(globe, cablePaths, pipePaths) {
  const all = [
    ...cablePaths,
    ...pipePaths.map((p) => ({ ...p, dash: false })),
  ];
  globe
    .pathsData(all)
    .pathPoints((d) => d.coords)
    .pathPointLat((p) => p.lat)
    .pathPointLng((p) => p.lng)
    .pathPointAlt(0.004) // above the marine-life cells, so cables stay clickable
    .pathColor((d) => d.color)
    .pathStroke(2.5)
    .pathDashLength((d) => (d.dash ? 0.4 : 1))
    .pathDashGap((d) => (d.dash ? 0.2 : 0))
    .pathDashAnimateTime((d) => (d.dash ? 6000 : 0))
    .pathLabel((d) => d.name);
}

// Counts run from 1 to tens of millions, so colour follows the logarithm.
// Merged into one mesh: the same cells as separate polygons froze the page.
function applyMarineLife(globe, cells) {
  const color = ({ sumWeight }) =>
    `rgba(45, 212, 191, ${(0.1 + 0.6 * Math.min(1, Math.log10(sumWeight + 1) / 7)).toFixed(2)})`;
  globe
    .hexBinMerge(true)
    .hexBinResolution(1)
    .hexMargin(0.15)
    .hexAltitude(0.002)
    .hexTopColor(color)
    .hexSideColor(color)
    .hexBinPointLat((d) => d.lat)
    .hexBinPointLng((d) => d.lng)
    .hexBinPointWeight((d) => d.n)
    .hexBinPointsData(cells);
}

// ── Weather helpers ──────────────────────────────────────────

function waveColor(h) {
  if (!h || h < 0.5) return '#00b4d8';
  if (h < 1.5)       return '#48cae4';
  if (h < 2.5)       return '#0077b6';
  if (h < 4)         return '#f4a261';
  if (h < 6)         return '#e76f51';
  return                    '#e63946';
}

function compassLabel(deg) {
  if (deg == null) return '';
  const d = ['N','NE','E','SE','S','SW','W','NW'];
  return d[Math.round(deg / 45) % 8];
}

function applyWeather(globe, weatherData) {
  const arcs = weatherData
    .filter((d) => d.windWaveDir !== null || d.waveDir !== null)
    .map((d) => {
      const dir = d.windWaveDir ?? d.waveDir ?? 0;
      const distDeg = 3;
      const rad = dir * Math.PI / 180;
      const dlat = distDeg * Math.cos(rad);
      const dlng = distDeg * Math.sin(rad) / Math.cos(d.lat * Math.PI / 180);
      const col = waveColor(d.waveHeight);
      return {
        startLat: d.lat,
        startLng: d.lng,
        endLat: Math.max(-88, Math.min(88, d.lat + dlat)),
        endLng: d.lng + dlng,
        // gradient: invisible at origin, solid at tip — gives arrow-like look
        color: [`${col}22`, col],
        stroke: Math.max(0.4, Math.min(2.2, (d.waveHeight ?? 0.5) * 0.45)),
        label:
          `<b>Wave: ${d.waveHeight?.toFixed(1) ?? '?'}m</b><br/>` +
          `Dir: ${compassLabel(dir)} (${dir.toFixed(0)}°) &nbsp;|&nbsp; Period: ${d.wavePeriod?.toFixed(0) ?? '?'}s<br/>` +
          `<span style="color:#48cae4;font-size:11px">Click for full conditions →</span>`,
        weatherData: d,
      };
    });

  globe
    .arcsData(arcs)
    .arcStartLat((d) => d.startLat)
    .arcStartLng((d) => d.startLng)
    .arcEndLat((d) => d.endLat)
    .arcEndLng((d) => d.endLng)
    .arcColor((d) => d.color)
    .arcStroke((d) => d.stroke)
    .arcAltitude(0.001)
    .arcAltitudeAutoScale(false)
    .arcLabel((d) => d.label);
}

function applyShips(globe, ships) {
  globe
    .pointsData(ships)
    .pointLat((d) => d.lat)
    .pointLng((d) => d.lng)
    .pointColor((d) => (d.sample ? '#94a3b8' : '#ff9f1c'))
    .pointAltitude(0.012)
    .pointRadius(0.6)
    .pointLabel(
      (d) =>
        `<b>${d.name}</b>${d.sample ? ' <i>(sample)</i>' : ''}<br/>` +
        `Speed: ${d.speed} kn &nbsp;|&nbsp; MMSI: ${d.mmsi}<br/>` +
        `<span style="color:#48cae4;font-size:11px">Click for full details →</span>`
    );
}
