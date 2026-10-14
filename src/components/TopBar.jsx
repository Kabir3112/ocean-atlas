import { useState, useEffect } from 'react';
import { WATER_BODIES, getZoomAltitude } from '../data/waterBodies';
import { useStore } from '../store/useStore';

const HAS_AIS_KEY = !!import.meta.env.VITE_AISSTREAM_KEY;

export default function TopBar() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const { setSelectedBody } = useStore();
  const globeRef = useStore((s) => s.globeRef);

  useEffect(() => {
    const on = () => setIsOnline(true);
    const off = () => setIsOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);

  const handleSearch = (e) => {
    const q = e.target.value;
    setQuery(q);
    if (q.length < 2) { setResults([]); return; }
    setResults(
      WATER_BODIES.filter((b) => b.name.toLowerCase().includes(q.toLowerCase())).slice(0, 6)
    );
  };

  const select = (body) => {
    setQuery('');
    setResults([]);
    setSelectedBody(body);
    if (globeRef) globeRef.pointOfView({ lat: body.lat, lng: body.lng, altitude: getZoomAltitude(body) }, 1000);
  };

  return (
    <div className="topbar">
      <div className="logo">
        <span className="logo-icon">🌊</span>
        <span className="logo-text">OceanAtlas</span>
      </div>

      <div className="search-wrap">
        <input
          className="search-input"
          placeholder="Search oceans, seas, gulfs…"
          value={query}
          onChange={handleSearch}
        />
        {results.length > 0 && (
          <ul className="search-dropdown">
            {results.map((b) => (
              <li key={b.id} onClick={() => select(b)}>
                <span className="result-name">{b.name}</span>
                <span className="result-type">{b.type}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {!isOnline && (
        <div className="offline-badge" title="You are offline — cached data is shown where available">
          <span className="offline-dot" />
          Offline
        </div>
      )}

      <div className="ais-badge" title={HAS_AIS_KEY ? 'Live AIS feed active' : 'Add VITE_AISSTREAM_KEY to .env.local for live ships'}>
        <span className={`ais-dot ${HAS_AIS_KEY ? 'live' : 'sample'}`} />
        {HAS_AIS_KEY ? 'AIS Live' : 'AIS Sample'}
      </div>

      <div className="topbar-hint">Click any ocean or sea to explore</div>
    </div>
  );
}
