import { useEffect, useState } from 'react';
import { useStore } from '../store/useStore';
import { fetchNews } from '../services/newsService';
import { fetchMarineLife } from '../services/marineLifeService';
import { fetchWikiSummary } from '../services/wikiService';
import { HAS_AIS_KEY } from '../services/shipsService';

const TYPE_LABELS = { ocean: 'Ocean', sea: 'Sea', gulf: 'Gulf', bay: 'Bay', strait: 'Strait' };

// Plain names for the classes that turn up most in OBIS
const CLASS_LABELS = {
  Teleostei: 'Bony fish', Elasmobranchii: 'Sharks and rays', Aves: 'Birds', Mammalia: 'Mammals',
  Copepoda: 'Copepods', Malacostraca: 'Crabs, shrimps and krill', Gastropoda: 'Sea snails and slugs',
  Bivalvia: 'Clams and mussels', Cephalopoda: 'Squid and octopuses', Testudines: 'Turtles',
  Hexacorallia: 'Corals and anemones', Octocorallia: 'Soft corals', Polychaeta: 'Bristle worms',
  Bacillariophyceae: 'Diatoms', Dinophyceae: 'Dinoflagellates', Phaeophyceae: 'Brown seaweeds',
  Florideophyceae: 'Red seaweeds', Echinoidea: 'Sea urchins', Asteroidea: 'Starfish', Ophiuroidea: 'Brittle stars',
};

export default function InfoSidebar() {
  const { selectedBody, sidebarOpen, closeSidebar } = useStore();
  // For all three: undefined while loading, null if the service failed
  const [wiki, setWiki] = useState(undefined);
  const [news, setNews] = useState(undefined);
  const [life, setLife] = useState(undefined);
  const [newsTry, setNewsTry] = useState(0);
  const [activeTab, setActiveTab] = useState('overview');

  // Clearing the previous body's content during render, not in an effect:
  // React applies it before anything paints, so the panel never shows the old
  // sea's text under the new sea's heading for a frame.
  const [shownBody, setShownBody] = useState(selectedBody);
  if (selectedBody !== shownBody) {
    setShownBody(selectedBody);
    setWiki(undefined);
    setNews(undefined);
    setLife(undefined);
    setActiveTab('overview');
  }

  useEffect(() => {
    if (!selectedBody) return undefined;
    // These calls take seconds. Clicking a
    // second body meanwhile must not let the first one's answer land in it.
    let cancelled = false;

    fetchWikiSummary(selectedBody.name).then((w) => { if (!cancelled) setWiki(w); });
    fetchMarineLife(selectedBody.bbox).then((l) => { if (!cancelled) setLife(l); });

    return () => { cancelled = true; };
  }, [selectedBody]);

  // News only when its tab is opened: GDELT allows one request every five
  // seconds, so asking on every sea clicked got visitors refused.
  const newsWanted = activeTab === 'news';
  useEffect(() => {
    if (!selectedBody || !newsWanted) return undefined;
    let cancelled = false;
    fetchNews(selectedBody.name).then((n) => { if (!cancelled) setNews(n); });
    return () => { cancelled = true; };
  }, [selectedBody, newsWanted, newsTry]);

  if (!sidebarOpen || !selectedBody) return null;

  const TABS = ['overview', 'news', 'life', 'ships'];
  const waiting = { overview: wiki, news, life }[activeTab] === undefined && activeTab !== 'ships';

  return (
    <div className="sidebar">
      <button className="sidebar-close" onClick={closeSidebar} aria-label="Close">✕</button>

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
        {waiting && <div className="loading-dots"><span /><span /><span /></div>}
        {waiting && activeTab === 'news' && <p className="section-note" style={{ textAlign: 'center' }}>The news archive can take up to 30 seconds</p>}

        {/* ── Overview ── */}
        {wiki !== undefined && activeTab === 'overview' && (
          <div>
            {wiki?.thumbnail && <img src={wiki.thumbnail} alt={selectedBody.name} className="wiki-image" />}
            {wiki?.extract
              ? <p className="wiki-extract">{wiki.extract}</p>
              : <p className="empty">The description could not be loaded.</p>}
            {wiki?.url && (
              <a href={wiki.url} target="_blank" rel="noreferrer" className="wiki-link">
                Read more on Wikipedia →
              </a>
            )}
            <div className="links-section">
              <h4>Essential Links</h4>
              <a href={`https://www.marinetraffic.com/en/ais/home/centerx:${selectedBody.lng}/centery:${selectedBody.lat}/zoom:5`} target="_blank" rel="noreferrer">🚢 MarineTraffic Live Map</a>
              <a href={`https://www.gebco.net`} target="_blank" rel="noreferrer">🌊 GEBCO Bathymetry Charts</a>
              <a href="https://mapper.obis.org/" target="_blank" rel="noreferrer">🐠 OBIS Species Map</a>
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
                <button className="retry-btn" onClick={() => { setNews(undefined); setNewsTry((t) => t + 1); }}>Try again</button>
              </>
            )}
            {news?.length === 0 && <p className="empty">No maritime news about the {selectedBody.name} in the past week.</p>}
            {news?.map((n, i) => (
              <a key={i} href={n.url} target="_blank" rel="noreferrer" className="news-card">
                <span className="news-source">{n.source}{n.date && ` · ${n.date}`}</span>
                <p>{n.title}</p>
              </a>
            ))}
            <div className="links-section">
              <a href={`https://news.google.com/search?q=${encodeURIComponent(`"${selectedBody.name}"`)}`} target="_blank" rel="noreferrer">
                📰 {selectedBody.name} on Google News
              </a>
            </div>
          </div>
        )}

        {/* ── Marine Life ── */}
        {life !== undefined && activeTab === 'life' && (
          <div className="life-list">
            {life?.length > 0 && <p className="section-note">Most-recorded species in and around the {selectedBody.name} (via OBIS)</p>}
            {life === null && <p className="empty">The species database did not answer. Close and reopen the panel to try again.</p>}
            {life?.length === 0 && <p className="empty">No species data available.</p>}
            {life?.map((s) => {
              const sciName = s.species;
              return (
                <div key={sciName} className="species-card">
                  <div className="species-main">
                    <span className="species-name species-sci-name">{sciName}</span>
                    <span className="species-sci">{s.records.toLocaleString('en-GB')} records</span>
                    <span className="species-phylum">{CLASS_LABELS[s.class] || s.class || s.phylum || s.kingdom}</span>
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
        {activeTab === 'ships' && (
          <div className="ships-note">
            {HAS_AIS_KEY
              ? <p>Real-time vessel positions appear as <b style={{color:'#ff9f1c'}}>orange dots</b> on the globe when the Ships layer is active. <b>Click any dot</b> to see full vessel details.</p>
              : <p>The <b>grey dots</b> on the globe are <b>sample ships</b>, not real vessels: no live feed is connected. For real traffic, use the trackers below.</p>}
            <div className="links-section" style={{ marginTop: 12 }}>
              <h4>Track Vessels</h4>
              <a href={`https://www.marinetraffic.com/en/ais/home/centerx:${selectedBody.lng}/centery:${selectedBody.lat}/zoom:6`}
                 target="_blank" rel="noreferrer">🚢 MarineTraffic — {selectedBody.name}</a>
              <a href={`https://www.vesselfinder.com/?lat=${selectedBody.lat}&lng=${selectedBody.lng}&zoom=5`}
                 target="_blank" rel="noreferrer">⚓ VesselFinder — {selectedBody.name}</a>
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
