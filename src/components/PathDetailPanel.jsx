import { useEffect, useState } from 'react';
import { useStore } from '../store/useStore';
import { fetchCableDetail, fetchPipelineDetail } from '../services/cableDetailService';

const OWNER_COLORS = {
  hyperscaler: '#38bdf8',
  telco:       '#a78bfa',
  consortium:  '#34d399',
};
const OWNER_LABELS = {
  hyperscaler: 'Tech / Hyperscaler',
  telco:       'Telecom',
  consortium:  'Consortium / Gov',
};

export default function PathDetailPanel() {
  const { selectedPath, pathPanelOpen, closePathPanel } = useStore();
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(false);
  const [tab, setTab]         = useState('overview');

  // Cleared during render rather than in an effect, so the panel never shows
  // the previous cable's detail under the new one's name for a frame.
  const [shownPath, setShownPath] = useState(selectedPath);
  if (selectedPath !== shownPath) {
    setShownPath(selectedPath);
    setData(null);
    setTab('overview');
    setLoading(Boolean(selectedPath));
  }

  useEffect(() => {
    if (!selectedPath) return undefined;
    // Clicking a second path before the first resolves must not show its data.
    let cancelled = false;

    const request = selectedPath.type === 'cable'
      ? fetchCableDetail(selectedPath)
      : fetchPipelineDetail(selectedPath);

    request.then((d) => {
      if (cancelled) return;
      setData(d);
      setLoading(false);
    });

    return () => { cancelled = true; };
  }, [selectedPath]);

  if (!pathPanelOpen || !selectedPath) return null;

  const isCable = selectedPath.type === 'cable';
  const detail  = data?.detail;
  const wiki    = data?.wiki;
  const substance = selectedPath.substance || 'oil';

  const TABS = isCable
    ? ['overview', 'owners', 'landing']
    : ['overview', 'ownership', 'links'];

  return (
    <div className="path-panel">
      <button className="sidebar-close" onClick={closePathPanel}>✕</button>

      <div className="path-panel-header">
        <span className={`body-type-badge ${isCable ? 'badge-cable' : 'badge-pipeline'}`}>
          {isCable ? '🔌 Submarine Cable' : `${substance === 'gas' ? '🔥 Gas' : '🛢️ Oil'} Pipeline`}
        </span>
        <h2>{selectedPath.name}</h2>

        {isCable && detail && (
          <div className="body-stats">
            {detail.length   && <Stat label="Length"     value={detail.length} />}
            {detail.rfs      && <Stat label="In Service" value={detail.rfs} />}
            {detail.capacity && <Stat label="Capacity"   value={detail.capacity} />}
          </div>
        )}

        {!isCable && (
          <div className="body-stats">
            <Stat label="Type"    value={substance === 'gas' ? 'Natural Gas' : 'Crude Oil / Products'} />
            <Stat label="Source"  value="OpenStreetMap" />
          </div>
        )}
      </div>

      <div className="tabs">
        {TABS.map((t) => (
          <button key={t} className={`tab ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>
            {t === 'landing'   ? 'Landing Pts'
           : t === 'ownership' ? 'Ownership'
           : t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      <div className="tab-content">
        {loading && <div className="loading-dots"><span /><span /><span /></div>}

        {/* ── Overview (cable + pipeline) ── */}
        {!loading && tab === 'overview' && (
          <div>
            {wiki?.thumbnail && (
              <img src={wiki.thumbnail} alt={selectedPath.name}
                style={{ width:'100%', borderRadius:8, marginBottom:12, objectFit:'cover', maxHeight:160 }} />
            )}
            {wiki?.extract
              ? <p className="wiki-extract">{wiki.extract}</p>
              : <p className="empty">No Wikipedia article found for this {isCable ? 'cable' : 'pipeline'}.</p>
            }
            {wiki?.url && (
              <a href={wiki.url} target="_blank" rel="noreferrer" className="wiki-link">
                Read more on Wikipedia →
              </a>
            )}

            {isCable && (
              <div className="cable-note" style={{ marginTop: 14 }}>
                <p>Submarine cables carry <b>&gt;99%</b> of international internet traffic between continents. Each cable is a bundle of optical fibre pairs operating at terabit speeds.</p>
              </div>
            )}

            {!isCable && (
              <div className="cable-note" style={{ marginTop: 14 }}>
                <p>
                  {substance === 'gas'
                    ? 'Natural gas pipelines transport methane from production fields to consumers, often crossing international borders. They are critical to national energy security.'
                    : 'Oil pipelines carry crude oil or refined petroleum products. Major pipelines can move millions of barrels per day across continents.'}
                </p>
              </div>
            )}

            <div className="links-section" style={{ marginTop: 16 }}>
              <h4>External Links</h4>
              {isCable ? (
                <>
                  {detail?.websites?.map((w, i) => (
                    <a key={i} href={w} target="_blank" rel="noreferrer">🌐 Official website</a>
                  ))}
                  <a href="https://www.submarinecablemap.com" target="_blank" rel="noreferrer">
                    🗺️ TeleGeography Submarine Cable Map
                  </a>
                  <a href="https://he.net/3d-map/" target="_blank" rel="noreferrer">
                    🌍 Hurricane Electric 3D Internet Map
                  </a>
                  <a href={`https://en.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(selectedPath.name + ' submarine cable')}`}
                     target="_blank" rel="noreferrer">
                    📖 Wikipedia search
                  </a>
                </>
              ) : (
                <>
                  <a href={wiki?.url || `https://en.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(selectedPath.name + ' pipeline')}`}
                     target="_blank" rel="noreferrer">
                    📖 Wikipedia article
                  </a>
                  <a href="https://globalenergymonitor.org/projects/global-oil-gas-extraction-tracker/" target="_blank" rel="noreferrer">
                    🔍 Global Energy Monitor Tracker
                  </a>
                  <a href={substance === 'gas'
                      ? 'https://globalenergymonitor.org/projects/global-gas-pipeline-tracker/'
                      : 'https://globalenergymonitor.org/projects/global-oil-gas-extraction-tracker/'}
                     target="_blank" rel="noreferrer">
                    {substance === 'gas' ? '🔥 Global Gas Pipeline Tracker' : '🛢️ Global Oil Pipeline Tracker'}
                  </a>
                  <a href="https://www.eia.gov/maps/layer_info-m.php" target="_blank" rel="noreferrer">
                    📡 US EIA Energy Infrastructure Map
                  </a>
                </>
              )}
            </div>
          </div>
        )}

        {/* ── Cable: Owners / Investors ── */}
        {!loading && tab === 'owners' && isCable && (
          <div>
            {(!detail?.owners || detail.owners.length === 0) ? (
              <div>
                <p className="wiki-extract">
                  Most submarine cables are owned via <b>consortium agreements</b> between
                  telecom operators and hyperscalers (Google, Meta, Amazon, Microsoft).
                  Hyperscalers now fund &gt;50% of new cable capacity globally.
                </p>
                <div className="links-section" style={{ marginTop: 16 }}>
                  <h4>Research Ownership</h4>
                  <a href={`https://www.submarinecablemap.com/#/submarine-cable/${selectedPath.cableId || ''}`}
                     target="_blank" rel="noreferrer">
                    🔌 {selectedPath.name} on TeleGeography →
                  </a>
                  <a href={`https://en.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(selectedPath.name + ' submarine cable owners')}`}
                     target="_blank" rel="noreferrer">
                    📖 Wikipedia ownership search →
                  </a>
                </div>
              </div>
            ) : (
              <div>
                <p className="section-note" style={{ marginBottom: 12 }}>
                  {detail.owners.length} owner{detail.owners.length !== 1 ? 's' : ''}
                </p>
                {detail.owners.map((owner, i) => (
                  <div key={i} className="owner-card">
                    <div className="owner-name">{owner.name}</div>
                    {owner.type && (
                      <span className="owner-badge"
                        style={{ background: OWNER_COLORS[owner.type] + '22', color: OWNER_COLORS[owner.type], borderColor: OWNER_COLORS[owner.type] + '44' }}>
                        {OWNER_LABELS[owner.type]}
                      </span>
                    )}
                  </div>
                ))}
                <div className="cable-note" style={{ marginTop: 14 }}>
                  <p>Hyperscalers (Google, Meta, Amazon, Microsoft) now fund the majority of new submarine cable capacity — shifting from shared consortium models to private ownership.</p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── Cable: Landing Points ── */}
        {!loading && tab === 'landing' && isCable && (
          <div>
            {(!detail?.landingPoints || detail.landingPoints.length === 0) ? (
              <p className="empty">No landing point data for this cable.</p>
            ) : (
              <div className="life-list">
                <p className="section-note">{detail.landingPoints.length} landing points</p>
                {detail.landingPoints.map((lp, i) => (
                  <div key={i} className="species-card">
                    <div className="species-main">
                      <span className="species-name">{lp.name}</span>
                      <span className="species-phylum">{lp.country}</span>
                    </div>
                    <div className="species-links">
                      <a href={`https://en.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(lp.name + ' ' + lp.country)}`}
                         target="_blank" rel="noreferrer" className="species-ext-link">
                        📖 Wiki
                      </a>
                      <a href={`https://maps.google.com/?q=${encodeURIComponent(lp.name + ', ' + lp.country)}`}
                         target="_blank" rel="noreferrer" className="species-ext-link">
                        🗺️ Map
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── Pipeline: Ownership ── */}
        {!loading && tab === 'ownership' && !isCable && (
          <div>
            <p className="wiki-extract">
              Pipeline ownership data is typically held by the operating company or a consortium of energy firms and national governments.
              {wiki?.extract ? ' Wikipedia extract below may name the operator:' : ''}
            </p>
            {wiki?.extract && (
              <p className="wiki-extract" style={{ marginTop: 8, fontStyle: 'italic', color: '#64748b' }}>
                "{wiki.extract.slice(0, 400)}{wiki.extract.length > 400 ? '…' : ''}"
              </p>
            )}
            <div className="links-section" style={{ marginTop: 16 }}>
              <h4>Research Ownership & Investors</h4>
              <a href={`https://en.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(selectedPath.name + ' pipeline owner operator')}`}
                 target="_blank" rel="noreferrer">
                📖 Wikipedia — operator & ownership
              </a>
              <a href={`https://globalenergymonitor.org/projects/global-${substance === 'gas' ? 'gas-pipeline' : 'oil-gas-extraction'}-tracker/`}
                 target="_blank" rel="noreferrer">
                🔍 Global Energy Monitor — ownership data
              </a>
              <a href={`https://www.gem.wiki/Main_Page`} target="_blank" rel="noreferrer">
                🏭 GEM Wiki — energy asset database
              </a>
              <a href={`https://www.iea.org`} target="_blank" rel="noreferrer">
                ⚡ IEA — International Energy Agency
              </a>
              <a href={`https://www.worldbank.org/en/topic/energy`} target="_blank" rel="noreferrer">
                🏦 World Bank — energy investment data
              </a>
            </div>
          </div>
        )}

        {/* ── Pipeline: Links ── */}
        {!loading && tab === 'links' && !isCable && (
          <div className="links-section">
            <h4>Pipeline Data Sources</h4>
            <a href={`https://www.openstreetmap.org/search?query=${encodeURIComponent(selectedPath.name)}`}
               target="_blank" rel="noreferrer">
              🗺️ OpenStreetMap — source data
            </a>
            <a href={wiki?.url || `https://en.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(selectedPath.name)}`}
               target="_blank" rel="noreferrer">
              📖 Wikipedia article
            </a>
            <a href={`https://globalenergymonitor.org/projects/global-${substance === 'gas' ? 'gas-pipeline' : 'oil-gas-extraction'}-tracker/`}
               target="_blank" rel="noreferrer">
              {substance === 'gas' ? '🔥 Global Gas Pipeline Tracker' : '🛢️ Global Oil Extraction Tracker'}
            </a>
            <a href="https://www.eia.gov/maps/layer_info-m.php" target="_blank" rel="noreferrer">
              📡 US EIA Energy Infrastructure Map
            </a>
            <a href="https://www.iea.org/data-and-statistics" target="_blank" rel="noreferrer">
              📊 IEA Energy Statistics
            </a>
            <a href="https://ourworldindata.org/energy" target="_blank" rel="noreferrer">
              📈 Our World in Data — Energy
            </a>
            <a href={`https://www.spglobal.com/commodityinsights/en/market-insights/latest-news/natural-gas/${substance === 'gas' ? 'natural-gas' : 'oil'}`}
               target="_blank" rel="noreferrer">
              💹 S&P Global Commodity Insights
            </a>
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
