import { useStore } from '../store/useStore';

function waveDesc(h) {
  if (h === null || h === undefined) return { label: 'Unknown', icon: '❓' };
  if (h < 0.1)  return { label: 'Calm — Glassy',    icon: '🪟' };
  if (h < 0.5)  return { label: 'Calm — Rippled',   icon: '💧' };
  if (h < 1.25) return { label: 'Slight Swell',      icon: '🌊' };
  if (h < 2.5)  return { label: 'Moderate Swell',    icon: '🌊' };
  if (h < 4)    return { label: 'Rough Seas',         icon: '⚠️' };
  if (h < 6)    return { label: 'Very Rough',         icon: '⚠️' };
  if (h < 9)    return { label: 'High Waves',         icon: '🚨' };
  return         { label: 'Phenomenal Seas',          icon: '🚨' };
}

function compassDir(deg) {
  if (deg === null || deg === undefined) return '?';
  const dirs = ['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'];
  return dirs[Math.round(deg / 22.5) % 16];
}

function fmt(v, unit, decimals = 1) {
  return v != null ? `${v.toFixed(decimals)}${unit}` : '—';
}

export default function WeatherPanel() {
  const { selectedWeather, weatherPanelOpen, closeWeatherPanel } = useStore();

  if (!weatherPanelOpen || !selectedWeather) return null;

  const { lat, lng, waveHeight, waveDir, wavePeriod, windWaveHeight, windWaveDir, swellHeight } = selectedWeather;
  const { label: waveLabel, icon: waveIcon } = waveDesc(waveHeight);
  const latStr = `${Math.abs(lat).toFixed(1)}°${lat >= 0 ? 'N' : 'S'}`;
  const lngStr = `${Math.abs(lng).toFixed(1)}°${lng >= 0 ? 'E' : 'W'}`;

  const windyUrl = `https://www.windy.com/-Waves-waves?waves,${lat.toFixed(1)},${lng.toFixed(1)},6`;
  const earthUrl = `https://earth.nullschool.net/#current/ocean/primary/waves/overlay=primary_waves/orthographic=${lng.toFixed(0)},${lat.toFixed(0)},1000`;

  return (
    <div className="path-panel">
      <button className="sidebar-close" onClick={closeWeatherPanel} aria-label="Close">✕</button>

      <div className="path-panel-header">
        <span className="body-type-badge badge-weather">
          🌊 Marine Weather
        </span>
        <h2>{waveIcon} {waveLabel}</h2>
        <p className="weather-location">{latStr}, {lngStr}</p>

        <div className="body-stats">
          <Stat label="Wave Ht"  value={fmt(waveHeight, 'm')} />
          <Stat label="Period"   value={fmt(wavePeriod, 's', 0)} />
          <Stat label="Swell"    value={fmt(swellHeight, 'm')} />
        </div>
      </div>

      <div className="tabs">
        <button className="tab active">Conditions</button>
      </div>

      <div className="tab-content">
        <div className="weather-detail-grid">
          <WeatherRow label="Waves From"          value={compassDir(waveDir)}    sub={waveDir != null ? `${waveDir.toFixed(0)}°` : null} />
          <WeatherRow label="Wind Wave Height"    value={fmt(windWaveHeight, 'm')} />
          <WeatherRow label="Wind Waves From"     value={compassDir(windWaveDir)} sub={windWaveDir != null ? `${windWaveDir.toFixed(0)}°` : null} />
          <WeatherRow label="Swell Height"        value={fmt(swellHeight, 'm')} />
        </div>

        <div className="cable-note" style={{ marginTop: 16 }}>
          <p>
            Source: <strong style={{ color: '#48cae4' }}>Open-Meteo Marine API</strong>
            {' '}· Refreshed hourly · Lines on the globe point the way waves travel
          </p>
        </div>

        <div className="links-section" style={{ marginTop: 16 }}>
          <h4>Forecast Tools</h4>
          <a href={windyUrl} target="_blank" rel="noreferrer">
            Windy — Animated wave forecast →
          </a>
          <a href={earthUrl} target="_blank" rel="noreferrer">
            earth.nullschool — Ocean surface waves →
          </a>
          <a href="https://www.ndbc.noaa.gov/" target="_blank" rel="noreferrer">
            NOAA — Buoy network data →
          </a>
          <a href="https://marine.copernicus.eu/" target="_blank" rel="noreferrer">
            Copernicus — Global ocean monitoring →
          </a>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="stat">
      <span className="stat-label">{label}</span>
      <span className="stat-value">{value}</span>
    </div>
  );
}

function WeatherRow({ label, value, sub }) {
  return (
    <div className="weather-row">
      <span className="weather-row-label">{label}</span>
      <span className="weather-row-value">
        {value}
        {sub && <span className="weather-row-sub"> ({sub})</span>}
      </span>
    </div>
  );
}
