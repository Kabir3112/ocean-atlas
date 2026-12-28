import { useState, useEffect } from 'react';
import { WATER_BODIES, flyToBody } from '../data/waterBodies';
import { HAS_AIS_KEY } from '../services/shipsService';
import { useStore } from '../store/useStore';

export default function TopBar() {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(0);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const setSelectedBody = useStore((s) => s.setSelectedBody);
  const globeRef = useStore((s) => s.globeRef);

  useEffect(() => {
    const on = () => setIsOnline(true);
    const off = () => setIsOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);

  const q = query.trim().toLowerCase();
  const results = q.length < 2 ? [] : WATER_BODIES.filter((b) => b.name.toLowerCase().includes(q));
  const showDropdown = open && q.length >= 2;

  const handleSearch = (e) => {
    setQuery(e.target.value);
    setHighlighted(0);
    setOpen(true);
  };

  const select = (body) => {
    setQuery('');
    setOpen(false);
    document.activeElement?.blur(); // puts the phone keyboard away
    setSelectedBody(body);
    if (globeRef) flyToBody(globeRef, body);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.stopPropagation(); // closes the list, not the open panel
      setQuery('');
      setOpen(false);
    } else if (!showDropdown || !results.length) {
      return;
    } else if (e.key === 'Enter') {
      select(results[highlighted]);
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const step = e.key === 'ArrowDown' ? 1 : -1;
      const next = (highlighted + step + results.length) % results.length;
      setHighlighted(next);
      document.getElementById(`search-${results[next].id}`)?.scrollIntoView({ block: 'nearest' });
    }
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
          aria-label="Search oceans, seas and gulfs"
          role="combobox"
          aria-expanded={showDropdown}
          aria-controls="search-results"
          aria-activedescendant={showDropdown && results.length ? `search-${results[highlighted].id}` : undefined}
          autoComplete="off"
          value={query}
          onChange={handleSearch}
          onKeyDown={handleKeyDown}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
        />
        {showDropdown && (
          /* Holding the press keeps focus in the input, so blur cannot close the
             list before the click lands. */
          <ul className="search-dropdown" id="search-results" role="listbox" onMouseDown={(e) => e.preventDefault()}>
            {results.length === 0 && <li className="search-empty">No ocean or sea matches “{query.trim()}”</li>}
            {results.map((b, i) => (
              <li
                key={b.id}
                id={`search-${b.id}`}
                role="option"
                aria-selected={i === highlighted}
                onMouseEnter={() => setHighlighted(i)}
                onClick={() => select(b)}
              >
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

      <div className="ais-badge" title={HAS_AIS_KEY ? 'Live AIS feed active' : 'No live ship feed is connected: the ships shown are made-up samples'}>
        <span className={`ais-dot ${HAS_AIS_KEY ? 'live' : 'sample'}`} />
        {HAS_AIS_KEY ? 'AIS Live' : 'AIS Sample'}
      </div>

      <div className="topbar-hint">Click any ocean or sea to explore</div>
    </div>
  );
}
