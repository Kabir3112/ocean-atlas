import { useStore } from '../store/useStore';
import { HAS_AIS_KEY } from '../services/shipsService';

const LAYERS = [
  { key: 'cables',     label: 'Submarine Cables', short: 'Cables',  icon: '🔌' },
  { key: 'pipelines',  label: 'Oil & Gas Pipelines', short: 'Pipes', icon: '🛢️' },
  { key: 'ships',      label: HAS_AIS_KEY ? 'Live Ships' : 'Sample Ships', short: HAS_AIS_KEY ? 'Ships' : 'Sample ships', icon: '🚢' },
  { key: 'marineLife', label: 'Marine Life',      short: 'Life',    icon: '🐬' },
  { key: 'weather',    label: 'Ocean Weather',    short: 'Weather', icon: '🌊' },
];

export default function LayerControls() {
  const { activeLayers, layersLoading, layerErrors, toggleLayer } = useStore();

  // Each source asks for its credit wherever its data is on screen. The cable
  // routes are TeleGeography's, CC BY-NC-SA 3.0.
  const credits = [
    activeLayers.cables && (
      <span key="cables">
        Cable routes{' '}
        <CreditLink href="https://github.com/JesseCallahanBryant/undersea-cables">TeleGeography</CreditLink>
        , CC&nbsp;BY-NC-SA&nbsp;3.0
      </span>
    ),
    activeLayers.pipelines && (
      <span key="pipelines">
        Pipelines ©&nbsp;<CreditLink href="https://www.openstreetmap.org/copyright">OpenStreetMap</CreditLink>
      </span>
    ),
    activeLayers.marineLife && (
      <span key="marineLife">Wildlife <CreditLink href="https://obis.org">OBIS</CreditLink></span>
    ),
    activeLayers.weather && (
      <span key="weather">
        Waves <CreditLink href="https://open-meteo.com">Open-Meteo</CreditLink>, CC&nbsp;BY&nbsp;4.0
      </span>
    ),
  ].filter(Boolean);

  return (
    <div className="layer-controls">
      <p className="layer-title">LAYERS</p>
      <div className="layer-buttons">
        {LAYERS.map(({ key, label, short, icon }) => {
          const active = activeLayers[key];
          const isLoading = layersLoading[key] && active;
          const failed = layerErrors[key] && active;
          return (
            <button
              key={key}
              className={`layer-btn ${active ? 'active' : ''}`}
              onClick={() => toggleLayer(key)}
              aria-pressed={active}
              aria-label={failed ? `${label}: failed to load, press to retry` : label}
              title={isLoading ? `Loading ${label}…` : failed ? `${label} did not load. Click to retry` : label}
            >
              <span className="layer-icon">{icon}</span>
              <span className="layer-label">{label}</span>
              <span className="layer-label-short">{short}</span>
              {isLoading
                ? <span className="layer-spinner" />
                : <span className={`dot ${failed ? 'failed' : active ? 'on' : 'off'}`} />
              }
            </button>
          );
        })}
      </div>

      {activeLayers.pipelines && (
        <div className="layer-legend pipe-legend">
          <span><i style={{ background: '#ef476f' }} />Oil</span>
          <span><i style={{ background: '#ffd166' }} />Gas</span>
        </div>
      )}
      {activeLayers.marineLife && (
        <div className="layer-legend">
          <div className="legend-scale">
            <span>1</span>
            <div className="life-gradient" />
            <span>1M+</span>
          </div>
          <p className="legend-tip">Each hexagon: wildlife records logged there. Brighter means more records, not always more animals.</p>
        </div>
      )}
      {activeLayers.weather && (
        <div className="layer-legend">
          <div className="legend-scale">
            <span>Calm</span>
            <div className="wave-gradient" />
            <span>Stormy</span>
          </div>
          <p className="legend-tip">Lines run from faint to solid the way waves travel</p>
        </div>
      )}
      {credits.length > 0 && <p className="layer-credit">{credits}</p>}
    </div>
  );
}

function CreditLink({ href, children }) {
  return <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>;
}
