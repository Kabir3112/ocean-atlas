import { useEffect, useRef, useCallback, useState } from 'react';
import GlobeGL from 'globe.gl';
import { useStore, selectPanelOpen } from '../store/useStore';
import { WATER_BODIES, getBodyByLatLng, flyToBody, panelInset } from '../data/waterBodies';
import { subscribeShips } from '../services/shipsService';
import { fetchPipelines } from '../services/pipelineService';
import { fetchCables } from '../services/cablesService';
import { fetchMarineWeather } from '../services/weatherService';
import { fetchMarineGrid, marineCellId } from '../services/marineLifeService';
import { loadWaterMask, isLand } from '../services/waterMask';

// Each is fetched the first time its layer is on, and again after a failure.
const LAYER_FETCHERS = {
  cables:     fetchCables,
  pipelines:  fetchPipelines,
  weather:    fetchMarineWeather,
  marineLife: fetchMarineGrid,
};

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
  const layerErrors    = useStore((s) => s.layerErrors);
  const panelOpen      = useStore(selectPanelOpen);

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
  const setLayerError      = useStore((s) => s.setLayerError);

  // Written in an effect, not during render: a render can be thrown away or
  // replayed, and mutating a ref then is what React warns about. The globe's
  // own handlers read this on user interaction, long after paint.
  const activeLayersRef    = useRef(activeLayers);
  useEffect(() => { activeLayersRef.current = activeLayers; }, [activeLayers]);
  const requestedRef       = useRef({});   // layers fetched or being fetched
  const hoveredRef         = useRef(null); // cable, ship or wave under the pointer
  const [lifeTip, setLifeTip] = useState(null);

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
        if (isLand(lat, lng)) return;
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
      })
      .onPathHover((d) => { hoveredRef.current = d; })
      .onPointHover((d) => { hoveredRef.current = d; })
      .onArcHover((d) => { hoveredRef.current = d; })
      .onZoom(({ altitude }) => {
        // Ships are sized in degrees; shrink them on the way in so they stay
        // dots. Stepped, so a zoom does not rebuild them on every frame.
        const radius = Math.min(0.6, Math.max(0.08, 0.6 * 2 ** (Math.round(2 * Math.log2(altitude / 2.5)) / 2)));
        if (radius !== globe.pointRadius()) globe.pointRadius(radius);
        fadeMarineLife(altitude);
      })
      .pointRadius(0.6);

    function handleBodyClick(body) {
      setSelectedBody(body);
      flyToBody(globe, body);
    }

    globeRef.current = globe;
    setGlobeRef(globe);
    loadWaterMask();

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

  // ── Fetch a layer's data when it is first on, or on again after failing ──
  useEffect(() => {
    const setters = {
      cables: setCablesData, pipelines: setPipelinesData, weather: setWeatherData, marineLife: setMarineLifeData,
    };
    Object.entries(LAYER_FETCHERS).forEach(([key, fetchLayer]) => {
      if (!activeLayers[key] || layerErrors[key] || requestedRef.current[key]) return;
      requestedRef.current[key] = true;
      setLayerLoading(key, true);
      fetchLayer()
        .then((data) => {
          if (!(data?.length ?? data?.size)) throw new Error(`${key}: no data`);
          setters[key](data);
        })
        .catch(() => {
          requestedRef.current[key] = false;
          setLayerError(key, true);
        })
        .finally(() => setLayerLoading(key, false));
    });
  }, [activeLayers, layerErrors]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Keep the point of interest clear of the open panel ───────
  useEffect(() => {
    const globe = globeRef.current;
    if (!globe) return undefined;
    let frame;
    const slide = () => {
      const { right, bottom } = panelOpen ? panelInset(globe.width(), globe.height()) : { right: 0, bottom: 0 };
      const [fromX, fromY] = globe.globeOffset();
      const start = performance.now();
      cancelAnimationFrame(frame);
      const step = (now) => {
        const t = Math.min(1, Math.max(0, (now - start) / 400));
        const ease = 1 - (1 - t) ** 3;
        globe.globeOffset([fromX + (-right / 2 - fromX) * ease, fromY + (-bottom / 2 - fromY) * ease]);
        if (t < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    };
    slide();
    window.addEventListener('resize', slide);
    return () => { cancelAnimationFrame(frame); window.removeEventListener('resize', slide); };
  }, [panelOpen]);

  // ── Re-render paths whenever cables, pipelines, or layer toggles change ──
  // This fires whenever: data first arrives, user toggles a layer
  useEffect(() => {
    const globe = globeRef.current;
    if (!globe) return;
    const cables = activeLayers.cables ? (cablesData ?? []) : [];
    const pipes  = activeLayers.pipelines ? (pipelinesData ?? []) : [];
    applyMergedPaths(globe, cables, pipes);
  }, [activeLayers.cables, activeLayers.pipelines, cablesData, pipelinesData]);

  // ── Re-render ships when layer toggled ──────────────────────
  useEffect(() => {
    const globe = globeRef.current;
    if (!globe) return;
    if (activeLayers.ships) applyShips(globe, shipsRef.current);
    else globe.pointsData([]);
  }, [activeLayers.ships]);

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

  // ── Render marine-life cells when data / toggle changes ──────
  useEffect(() => {
    const globe = globeRef.current;
    if (!globe) return;
    applyMarineLife(globe, activeLayers.marineLife && marineLifeData ? [...marineLifeData.values()] : []);
  }, [activeLayers.marineLife, marineLifeData]);

  // The cells are one merged mesh, which globe.gl cannot hover, so the label
  // finds the cell under the pointer itself.
  const showLifeTip = activeLayers.marineLife && Boolean(marineLifeData);
  const handlePointerMove = (e) => {
    if (!showLifeTip || e.pointerType !== 'mouse') return;
    const box = containerRef.current.getBoundingClientRect();
    const x = e.clientX - box.left;
    const y = e.clientY - box.top;
    const at = e.buttons || hoveredRef.current ? null : globeRef.current?.toGlobeCoords(x, y);
    const cell = at && marineLifeData.get(marineCellId(at.lat, at.lng));
    setLifeTip(cell ? { x, y, n: cell.n } : null);
  };

  return (
    <>
      <div
        ref={containerRef}
        className="globe-container"
        onPointerMove={handlePointerMove}
        onPointerLeave={() => setLifeTip(null)}
      />
      {showLifeTip && lifeTip && (
        <div className="life-tip" style={{ left: lifeTip.x, top: lifeTip.y }}>
          <b>{lifeTip.n.toLocaleString('en-GB')}</b> wildlife record{lifeTip.n === 1 ? '' : 's'} here
        </div>
      )}
    </>
  );
}

// ── Helpers ──────────────────────────────────────────────────────

function applyMergedPaths(globe, cablePaths, pipePaths) {
  // The same objects each time: globe.gl redraws any path it has not seen, and
  // copies made every toggle rebuild thousands of pipelines.
  const all = [...cablePaths, ...pipePaths];
  globe
    .pathsData(all)
    .pathPoints((d) => d.coords)
    .pathPointLat((p) => p.lat)
    .pathPointLng((p) => p.lng)
    .pathPointAlt(0.004) // above the marine-life cells, so cables stay clickable
    .pathColor((d) => d.color)
    .pathStroke(2.5)
    .pathDashLength((d) => (d.dash ? 0.4 : 1))
    .pathDashGap((d) => (d.dash ? 0.01 : 0)) // a moving glint; wider gaps look like broken cables
    .pathDashAnimateTime((d) => (d.dash ? 6000 : 0))
    .pathLabel((d) => d.name);
}

// Counts run from 1 to tens of millions, so colour follows the logarithm.
// Merged into one mesh: the same cells as separate polygons froze the page.
function applyMarineLife(globe, cells) {
  // Keep in step with .life-gradient, the legend for this scale.
  const color = ({ sumWeight }) =>
    `rgba(94, 234, 212, ${(0.05 + 0.45 * Math.min(1, Math.log10(sumWeight) / 6)).toFixed(2)})`;
  globe
    .hexBinMerge(true)
    .hexBinResolution(2)
    .hexMargin(0.2)
    .hexAltitude(0.002)
    .hexTopColor(color)
    .hexSideColor(() => 'rgba(0, 0, 0, 0)')
    .hexBinPointLat((d) => d.lat)
    .hexBinPointLng((d) => d.lng)
    .hexBinPointWeight((d) => d.n)
    .hexBinPointsData(cells);
  // globe.gl builds the mesh a moment later; look it up once, not on every zoom.
  setTimeout(() => {
    lifeMesh = null;
    globe.scene().traverse((obj) => { if (obj.__globeObjType === 'hexBinPoints') lifeMesh = obj; });
    fadeMarineLife(globe.pointOfView().altitude);
  }, 100);
}

// Close up the hexagons fill the screen, so they thin out to let the map through.
let lifeMesh = null;
function fadeMarineLife(altitude) {
  if (lifeMesh) lifeMesh.material.opacity = Math.min(1, Math.max(0.45, altitude / 1.5));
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
      // Open-Meteo reports where waves come from; the line points where they go.
      const from = d.waveDir ?? d.windWaveDir;
      const dir = (from + 180) % 360;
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
          `From: ${compassLabel(from)} (${from.toFixed(0)}°) &nbsp;|&nbsp; Period: ${d.wavePeriod?.toFixed(0) ?? '?'}s<br/>` +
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
    .pointAltitude(0.006)
    .pointLabel(
      (d) =>
        `<b>${d.name}</b>${d.sample ? ' <i>(sample)</i>' : ''}<br/>` +
        `Speed: ${d.speed} kn &nbsp;|&nbsp; MMSI: ${d.mmsi}<br/>` +
        `<span style="color:#48cae4;font-size:11px">Click for full details →</span>`
    );
}
