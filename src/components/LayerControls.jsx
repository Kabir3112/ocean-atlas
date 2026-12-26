import { useStore } from '../store/useStore';

const LAYERS = [
  { key: 'cables',     label: 'Submarine Cables', icon: '🔌' },
  { key: 'pipelines',  label: 'Oil Pipelines',    icon: '🛢️' },
  { key: 'ships',      label: 'Live Ships',        icon: '🚢' },
  { key: 'marineLife', label: 'Marine Life',       icon: '🐬' },
  { key: 'weather',    label: 'Ocean Weather',     icon: '🌊' },
];

export default function LayerControls() {
  const { activeLayers, layersLoading, toggleLayer } = useStore();

  return (
    <div className="layer-controls">
      <p className="layer-title">LAYERS</p>
      {LAYERS.map(({ key, label, icon }) => {
        const isLoading = layersLoading?.[key] && activeLayers[key];
        return (
          <button
            key={key}
            className={`layer-btn ${activeLayers[key] ? 'active' : ''}`}
            onClick={() => toggleLayer(key)}
            title={isLoading ? `Loading ${label}…` : label}
          >
            <span>{icon}</span>
            <span>{label}</span>
            {isLoading
              ? <span className="layer-spinner" />
              : <span className={`dot ${activeLayers[key] ? 'on' : 'off'}`} />
            }
          </button>
        );
      })}
      {activeLayers.cables && (
        /* The cable routes are TeleGeography's, CC BY-NC-SA 3.0, which requires
           the credit to be visible wherever the data is shown. */
        <p className="layer-credit">
          Cable routes{' '}
          <a
            href="https://github.com/JesseCallahanBryant/undersea-cables"
            target="_blank"
            rel="noopener noreferrer"
          >
            TeleGeography
          </a>
          , CC&nbsp;BY-NC-SA&nbsp;3.0
        </p>
      )}
      {activeLayers.weather && (
        <div className="weather-legend">
          <div className="wave-scale">
            <span>Calm</span>
            <div className="wave-gradient" />
            <span>Stormy</span>
          </div>
          <p className="wave-legend-tip">Arrow = wave direction</p>
        </div>
      )}
    </div>
  );
}
