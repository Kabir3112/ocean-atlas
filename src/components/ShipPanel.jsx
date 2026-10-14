import { useStore } from '../store/useStore';

const SHIP_TYPES = {
  0:  'Unknown',
  30: 'Fishing',
  31: 'Towing',
  32: 'Towing (large)',
  36: 'Sailing',
  37: 'Pleasure Craft',
  52: 'Tug',
};
function shipTypeLabel(t) {
  if (SHIP_TYPES[t]) return SHIP_TYPES[t];
  if (t >= 60 && t <= 69) return 'Passenger';
  if (t >= 70 && t <= 79) return 'Cargo';
  if (t >= 80 && t <= 89) return 'Tanker';
  if (t >= 20 && t <= 28) return 'Wing in Ground';
  if (t >= 40 && t <= 49) return 'High Speed Craft';
  return 'Vessel';
}

function flagFromMMSI(mmsi) {
  const mid = String(mmsi).slice(0, 3);
  const flags = {
    '211': '🇩🇪', '219': '🇩🇰', '232': '🇬🇧', '235': '🇬🇧',
    '244': '🇳🇱', '248': '🇲🇹', '255': '🇵🇹', '257': '🇳🇴',
    '265': '🇸🇪', '269': '🇨🇭', '271': '🇹🇷', '303': '🇺🇸',
    '316': '🇨🇦', '338': '🇺🇸', '351': '🇵🇦', '352': '🇵🇦',
    '354': '🇵🇦', '370': '🇵🇦', '378': '🇧🇸', '412': '🇨🇳',
    '413': '🇨🇳', '414': '🇨🇳', '416': '🇹🇼', '431': '🇯🇵',
    '432': '🇯🇵', '440': '🇰🇷', '441': '🇰🇷', '477': '🇭🇰',
    '503': '🇦🇺', '511': '🇧🇳', '525': '🇮🇩', '533': '🇲🇾',
    '548': '🇵🇭', '566': '🇸🇬', '574': '🇻🇳', '636': '🇱🇷',
    '657': '🇲🇿', '710': '🇧🇷', '725': '🇨🇱', '730': '🇨🇴',
  };
  return flags[mid] || '🏴';
}

export default function ShipPanel() {
  const { selectedShip, shipPanelOpen, closeShipPanel } = useStore();

  if (!shipPanelOpen || !selectedShip) return null;

  const { mmsi, name, speed, heading, shipType, lat, lng, sample } = selectedShip;
  const typeLabel = shipTypeLabel(shipType ?? 0);
  const flag = flagFromMMSI(mmsi);

  return (
    <div className="path-panel">
      <button className="sidebar-close" onClick={closeShipPanel}>✕</button>

      <div className="path-panel-header">
        <span className="body-type-badge badge-ship">
          🚢 {typeLabel}
        </span>
        <h2>{flag} {name || 'Unknown Vessel'}</h2>

        <div className="body-stats">
          <Stat label="Speed"   value={`${speed ?? 0} kn`} />
          <Stat label="Heading" value={`${heading ?? 0}°`} />
          <Stat label="MMSI"    value={mmsi} />
        </div>

        {sample && (
          <p className="ship-sample-note">Sample vessel — add VITE_AISSTREAM_KEY for live tracking</p>
        )}
      </div>

      <div className="tabs">
        <button className="tab active">Details</button>
      </div>

      <div className="tab-content">
        <div className="ship-coords">
          <span className="ship-coord-label">Position</span>
          <span className="ship-coord-value">
            {lat?.toFixed(4)}°, {lng?.toFixed(4)}°
          </span>
        </div>

        <div className="links-section" style={{ marginTop: 16 }}>
          <h4>Track this vessel</h4>
          <a
            href={`https://www.marinetraffic.com/en/ais/details/ships/mmsi:${mmsi}`}
            target="_blank" rel="noreferrer"
          >
            MarineTraffic — Full vessel history →
          </a>
          <a
            href={`https://www.vesselfinder.com/vessels/details/${mmsi}`}
            target="_blank" rel="noreferrer"
          >
            VesselFinder — Live position →
          </a>
          <a
            href={`https://www.fleetmon.com/vessels/?search=${encodeURIComponent(name || mmsi)}`}
            target="_blank" rel="noreferrer"
          >
            FleetMon — Vessel database →
          </a>
          {!sample && (
            <a
              href={`https://www.marinetraffic.com/en/ais/home/centerx:${lng}/centery:${lat}/zoom:10`}
              target="_blank" rel="noreferrer"
            >
              View on MarineTraffic map →
            </a>
          )}
        </div>

        <div className="links-section" style={{ marginTop: 12 }}>
          <h4>About AIS</h4>
          <p className="wiki-extract" style={{ marginBottom: 0 }}>
            AIS (Automatic Identification System) is a maritime tracking standard.
            Vessels over 300 GT broadcast their position, speed, and identity automatically.
          </p>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }) {
  if (!value && value !== 0) return null;
  return (
    <div className="stat">
      <span className="stat-label">{label}</span>
      <span className="stat-value">{value}</span>
    </div>
  );
}
