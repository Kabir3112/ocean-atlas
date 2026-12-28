import { useEffect, useState } from 'react';
import { useStore } from '../store/useStore';
import { fetchNews } from '../services/newsService';
import { fetchMarineLife } from '../services/marineLifeService';
import { fetchWikiSummary } from '../services/wikiService';

const TYPE_LABELS = { ocean: 'Ocean', sea: 'Sea', gulf: 'Gulf', bay: 'Bay', strait: 'Strait' };

export default function InfoSidebar() {
  const { selectedBody, sidebarOpen, closeSidebar } = useStore();
  const [wiki, setWiki] = useState(null);
  const [news, setNews] = useState(undefined); // undefined: loading, null: failed
  const [life, setLife] = useState([]);
  const [loading, setLoading] = useState(false);
  const [newsTry, setNewsTry] = useState(0);
  const [activeTab, setActiveTab] = useState('overview');

  // Clearing the previous body's content during render, not in an effect:
  // React applies it before anything paints, so the panel never shows the old
  // sea's text under the new sea's heading for a frame.
  const [shownBody, setShownBody] = useState(selectedBody);
  if (selectedBody !== shownBody) {
    setShownBody(selectedBody);
    setWiki(null);
    setNews(undefined);
    setLife([]);
    setActiveTab('overview');
    setLoading(Boolean(selectedBody));
  }

  useEffect(() => {
    if (!selectedBody) return undefined;
    // These calls take seconds. Clicking a
    // second body meanwhile must not let the first one's answer land in it.
    let cancelled = false;

    Promise.all([
      fetchWikiSummary(selectedBody.name),
      fetchMarineLife(selectedBody.bbox),
    ]).then(([w, l]) => {
      if (cancelled) return;
      setWiki(w);
      setLife(l);
      setLoading(false);
    });

    return () => { cancelled = true; };
  }, [selectedBody]);

  // News on its own: GDELT can take 15 seconds or refuse, and must not hold up
  // the overview or the species list.
  useEffect(() => {
    if (!selectedBody) return undefined;
    let cancelled = false;
    fetchNews(selectedBody.name).then((n) => { if (!cancelled) setNews(n); });
    return () => { cancelled = true; };
  }, [selectedBody, newsTry]);

  if (!sidebarOpen || !selectedBody) return null;

  const TABS = ['overview', 'news', 'life', 'ships'];

  return (
    <div className="sidebar">
      <button className="sidebar-close" onClick={closeSidebar}>✕</button>

      {selectedBody.thumbnail && (
        <div className="sidebar-hero" style={{ backgroundImage: `url(${selectedBody.thumbnail})` }} />
      )}

      <div className="sidebar-header">
        <span className="body-type-badge">{TYPE_LABELS[selectedBody.type] || selectedBody.type}</span>
        <h2>{selectedBody.name}</h2>
        <div className="body-stats">
          <Stat label="Area"      value={selectedBody.area} />
          <Stat label="Avg Depth" value={selectedBody.avgDepth} />
          <Stat label="Max Depth" value={selectedBody.maxDepth} />
        </div>
      </div>

      <div className="tabs">
        {TABS.map((t) => (
          <button key={t} className={`tab ${activeTab === t ? 'active' : ''}`} onClick={() => setActiveTab(t)}>
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      <div className="tab-content">
        {(activeTab === 'news' ? news === undefined : loading) && <div className="loading-dots"><span /><span /><span /></div>}

        {/* ── Overview ── */}
        {!loading && activeTab === 'overview' && (
          <div>
            {wiki?.extract && <p className="wiki-extract">{wiki.extract}</p>}
            {wiki?.url && (
              <a href={wiki.url} target="_blank" rel="noreferrer" className="wiki-link">
                Read more on Wikipedia →
              </a>
            )}
            <div className="links-section">
              <h4>Essential Links</h4>
              <a href={`https://www.marinetraffic.com/en/ais/home/centerx:${selectedBody.lng}/centery:${selectedBody.lat}/zoom:5`} target="_blank" rel="noreferrer">🚢 MarineTraffic Live Map</a>
              <a href={`https://www.gebco.net`} target="_blank" rel="noreferrer">🌊 GEBCO Bathymetry Charts</a>
              <a href={`https://obis.org/?area=${encodeURIComponent(selectedBody.name)}`} target="_blank" rel="noreferrer">🐠 OBIS Species Database</a>
              <a href={`https://www.noaa.gov`} target="_blank" rel="noreferrer">📡 NOAA Ocean Data</a>
              <a href={`https://oceancolor.gsfc.nasa.gov`} target="_blank" rel="noreferrer">🛰️ NASA Ocean Color</a>
            </div>
          </div>
        )}

        {/* ── News ── */}
        {news !== undefined && activeTab === 'news' && (
          <div className="news-list">
            {news === null && (
              <>
                <p className="empty">The news service is busy right now.</p>
                <button className="tab" onClick={() => { setNews(undefined); setNewsTry((t) => t + 1); }}>Try again</button>
                <div className="links-section">
                  <a href={`https://news.google.com/search?q=${encodeURIComponent(`"${selectedBody.name}"`)}`} target="_blank" rel="noreferrer">
                    📰 {selectedBody.name} on Google News
                  </a>
                </div>
              </>
            )}
            {news?.length === 0 && <p className="empty">No recent news found.</p>}
            {news?.map((n, i) => (
              <a key={i} href={n.url} target="_blank" rel="noreferrer" className="news-card">
                <span className="news-source">{n.source}</span>
                <p>{n.title}</p>
              </a>
            ))}
          </div>
        )}

        {/* ── Marine Life ── */}
        {!loading && activeTab === 'life' && (
          <div className="life-list">
            <p className="section-note">Species observed near {selectedBody.name} (via OBIS) — click any to learn more</p>
            {life.length === 0 && <p className="empty">No species data available.</p>}
            {life.map((s, i) => {
              const sciName = s.species || s.vernacularName || '';
              const commonName = s.vernacularName || s.species || 'Unknown';
              return (
                <div key={i} className="species-card">
                  <div className="species-main">
                    <span className="species-name">{commonName}</span>
                    {s.vernacularName && s.species && (
                      <span className="species-sci">{s.species}</span>
                    )}
                    <span className="species-phylum">{s.phylum || s.kingdom}</span>
                  </div>
                  <div className="species-links">
                    <a href={`https://www.inaturalist.org/search?q=${encodeURIComponent(sciName)}`}
                       target="_blank" rel="noreferrer" className="species-ext-link" title="iNaturalist">
                      🌿 iNat
                    </a>
                    <a href={`https://en.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(sciName)}`}
                       target="_blank" rel="noreferrer" className="species-ext-link" title="Wikipedia">
                      📖 Wiki
                    </a>
                    <a href={`https://www.gbif.org/species/search?q=${encodeURIComponent(sciName)}`}
                       target="_blank" rel="noreferrer" className="species-ext-link" title="GBIF">
                      🔬 GBIF
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ── Ships ── */}
        {!loading && activeTab === 'ships' && (
          <div className="ships-note">
            <p>Real-time vessel positions appear as <b style={{color:'#ff9f1c'}}>orange dots</b> on the globe when the Ships layer is active. <b>Click any dot</b> to see full vessel details.</p>
            <div className="links-section" style={{ marginTop: 12 }}>
              <h4>Track Vessels</h4>
              <a href={`https://www.marinetraffic.com/en/ais/home/centerx:${selectedBody.lng}/centery:${selectedBody.lat}/zoom:6`}
                 target="_blank" rel="noreferrer">🚢 MarineTraffic — {selectedBody.name}</a>
              <a href={`https://www.vesselfinder.com/?lat=${selectedBody.lat}&lng=${selectedBody.lng}&zoom=5`}
                 target="_blank" rel="noreferrer">⚓ VesselFinder — {selectedBody.name}</a>
              <a href={`https://www.fleetmon.com/`} target="_blank" rel="noreferrer">🗺️ FleetMon Global Tracking</a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value }) {
  if (!value) return null;
  return (
    <div className="stat">
      <span className="stat-label">{label}</span>
      <span className="stat-value">{value}</span>
    </div>
  );
}
