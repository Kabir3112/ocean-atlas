// TeleGeography individual cable detail API
// e.g. https://www.submarinecablemap.com/api/v3/cable/2africa.json
const TG_BASE = 'https://www.submarinecablemap.com/api/v3/cable';
const WIKI_SUMMARY = 'https://en.wikipedia.org/api/rest_v1/page/summary';
const WIKI_SEARCH  = 'https://en.wikipedia.org/w/api.php';

export async function fetchCableDetail(path) {
  // path: { name, cableId, source }
  const { name, cableId, source } = path;

  let detail = null;

  // 1 — TeleGeography structured data (works in real browser with CORS)
  if (cableId) {
    try {
      const res = await fetch(`${TG_BASE}/${cableId}.json`);
      if (res.ok) {
        const raw = await res.json();
        detail = normaliseTG(raw);
      }
    } catch { /* fallthrough */ }
  }

  // 2 — Wikipedia summary (always works, fills gaps)
  let wiki = null;
  try {
    const slug = name.replace(/\s+/g, '_');
    const res  = await fetch(`${WIKI_SUMMARY}/${encodeURIComponent(slug)}`);
    if (res.ok) {
      const w = await res.json();
      wiki = {
        extract:   w.extract   || '',
        thumbnail: w.thumbnail?.source || null,
        url:       w.content_urls?.desktop?.page || null,
      };
    }
  } catch { /* no wiki */ }

  // 3 — Wikipedia search as last resort for obscure cable names
  if (!wiki?.extract && !detail) {
    try {
      const params = new URLSearchParams({
        action: 'query', list: 'search',
        srsearch: `${name} submarine cable`,
        srlimit: 1, format: 'json', origin: '*',
      });
      const res = await fetch(`${WIKI_SEARCH}?${params}`);
      if (res.ok) {
        const data = await res.json();
        const hit = data?.query?.search?.[0];
        if (hit) {
          const r2 = await fetch(`${WIKI_SUMMARY}/${encodeURIComponent(hit.title)}`);
          if (r2.ok) {
            const w2 = await r2.json();
            wiki = {
              extract:   w2.extract   || '',
              thumbnail: w2.thumbnail?.source || null,
              url:       w2.content_urls?.desktop?.page || null,
            };
          }
        }
      }
    } catch { /* ignore */ }
  }

  return { name, detail, wiki, source };
}

function normaliseTG(raw) {
  return {
    length:    raw.cable_length  || raw.length   || null,
    rfs:       raw.rfs           || null,
    capacity:  raw.capacity      || null,
    owners:    (raw.owners || []).map((o) => ({
      name:    o.name,
      type:    classifyOwner(o.name),
      website: o.website || null,
    })),
    landingPoints: (raw.landing_points || []).map((lp) => ({
      name:    lp.name,
      country: lp.country,
    })),
    websites: raw.websites || [],
    notes:    raw.notes    || null,
  };
}

const HYPERSCALERS = ['google', 'meta', 'facebook', 'amazon', 'aws', 'microsoft', 'apple'];
const TELECOMS     = ['telecom', 'telstra', 'telkom', 'tata', 'at&t', 'verizon', 'vodafone',
                      'orange', 'lumen', 'pccw', 'telia', 'singtel', 'ntt', 'kddi', 'softbank'];

function classifyOwner(name) {
  const n = name.toLowerCase();
  if (HYPERSCALERS.some((h) => n.includes(h))) return 'hyperscaler';
  if (TELECOMS.some((t) => n.includes(t)))     return 'telco';
  return 'consortium';
}

export async function fetchPipelineDetail(path) {
  const { name } = path;
  let wiki = null;
  try {
    const slug = name.replace(/\s+/g, '_');
    const res  = await fetch(`${WIKI_SUMMARY}/${encodeURIComponent(slug)}`);
    if (res.ok) {
      const w = await res.json();
      wiki = {
        extract:   w.extract   || '',
        thumbnail: w.thumbnail?.source || null,
        url:       w.content_urls?.desktop?.page || null,
      };
    }
  } catch { /* no wiki */ }

  // Fallback search
  if (!wiki?.extract) {
    try {
      const params = new URLSearchParams({
        action: 'query', list: 'search',
        srsearch: `${name} pipeline oil gas`,
        srlimit: 1, format: 'json', origin: '*',
      });
      const res = await fetch(`${WIKI_SEARCH}?${params}`);
      if (res.ok) {
        const data = await res.json();
        const hit  = data?.query?.search?.[0];
        if (hit) {
          const r2 = await fetch(`${WIKI_SUMMARY}/${encodeURIComponent(hit.title)}`);
          if (r2.ok) {
            const w2 = await r2.json();
            wiki = {
              extract:   w2.extract   || '',
              thumbnail: w2.thumbnail?.source || null,
              url:       w2.content_urls?.desktop?.page || null,
            };
          }
        }
      }
    } catch { /* ignore */ }
  }

  return { name, substance: path.substance, wiki };
}
