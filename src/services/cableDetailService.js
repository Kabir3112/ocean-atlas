const WIKI_SUMMARY = 'https://en.wikipedia.org/api/rest_v1/page/summary';
const WIKI_SEARCH  = 'https://en.wikipedia.org/w/api.php';

// Ownership, length, in-service date and landing points come from the same
// CORS-open mirror as the routes (TeleGeography data, CC BY-NC-SA 3.0).
// submarinecablemap.com itself cannot be read from a browser.
const MIRROR = 'https://raw.githubusercontent.com/JesseCallahanBryant/undersea-cables/main/data';

const HYPERSCALERS = /google|meta|facebook|amazon|microsoft/i;

// Minimal CSV reader: quoted fields, doubled quotes, commas and newlines inside.
function parseCsv(text) {
  const rows = [];
  let row = [], field = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch !== '"') field += ch;
      else if (text[i + 1] === '"') { field += '"'; i++; }
      else quoted = false;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(field); field = ''; }
    else if (ch === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
    else if (ch !== '\r') field += ch;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  const [head, ...body] = rows;
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
}

async function fetchCsv(file) {
  const res = await fetch(`${MIRROR}/${file}`);
  if (!res.ok) throw new Error(`${file} ${res.status}`);
  return parseCsv(await res.text());
}

// Both tables are fetched once, on the first cable click, then reused.
let tables = null;
function loadTables() {
  tables ??= Promise.all([fetchCsv('cables.csv'), fetchCsv('landing_points.csv')])
    .catch((err) => { tables = null; throw err; });
  return tables;
}

async function fetchCableRecord(cableId) {
  if (!cableId) return null;
  try {
    const [cables, landings] = await loadTables();
    const c = cables.find((r) => r.id === cableId);
    if (!c) return null;
    return {
      length: c.length_raw || null,
      rfs: c.rfs || null,
      websites: /^https?:\/\//i.test(c.url) ? [c.url] : [],
      owners: c.owners.split(/,\s*/).filter(Boolean).map((name) => ({
        name,
        type: HYPERSCALERS.test(name) ? 'hyperscaler' : null,
      })),
      landingPoints: landings.filter((l) => l.cable_id === cableId).map((l) => ({
        name: l.landing_point_name.replace(`, ${l.country}`, ''),
        country: l.country,
      })),
    };
  } catch {
    return null;
  }
}

// Search rather than guess the page from the cable's name: "Apollo" by name is
// the Greek god. A hit counts only if it is about a cable and shares the name.
async function fetchCableWiki(name) {
  try {
    const params = new URLSearchParams({
      action: 'query', list: 'search',
      srsearch: `${name} submarine cable`,
      srlimit: 5, format: 'json', origin: '*',
    });
    const res = await fetch(`${WIKI_SEARCH}?${params}`);
    if (!res.ok) return null;
    const key = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
    const want = key(name.replace(/\(.*?\)/g, ''));
    const hits = (await res.json())?.query?.search ?? [];
    const hit = hits.find((h) => {
      const title = key(h.title.replace(/\(.*?\)/g, ''));
      return title && (title.startsWith(want) || want.startsWith(title));
    });
    if (!hit) return null;
    const r2 = await fetch(`${WIKI_SUMMARY}/${encodeURIComponent(hit.title)}`);
    if (!r2.ok) return null;
    const w = await r2.json();
    if (!/\bcable\b/i.test(`${w.title} ${w.extract}`)) return null;
    return {
      extract:   w.extract || '',
      thumbnail: w.thumbnail?.source || null,
      url:       w.content_urls?.desktop?.page || null,
    };
  } catch {
    return null;
  }
}

export async function fetchCableDetail(path) {
  // path: { name, cableId, source }
  const { name, cableId, source } = path;
  const [detail, wiki] = await Promise.all([fetchCableRecord(cableId), fetchCableWiki(name)]);
  return { name, detail, wiki, source };
}

// The same guard as for cables: an article counts only if it is about a pipeline.
async function fetchPipelineArticle(title) {
  const res = await fetch(`${WIKI_SUMMARY}/${encodeURIComponent(title.replace(/\s+/g, '_'))}`);
  if (!res.ok) return null;
  const w = await res.json();
  if (!/pipeline/i.test(`${w.title} ${w.extract}`)) return null;
  return {
    extract:   w.extract || '',
    thumbnail: w.thumbnail?.source || null,
    url:       w.content_urls?.desktop?.page || null,
  };
}

export async function fetchPipelineDetail(path) {
  const { name, substance } = path;
  let wiki = null;
  try {
    wiki = await fetchPipelineArticle(name);
    if (!wiki) {
      const params = new URLSearchParams({
        action: 'query', list: 'search',
        srsearch: `${name} pipeline oil gas`,
        srlimit: 1, format: 'json', origin: '*',
      });
      const res = await fetch(`${WIKI_SEARCH}?${params}`);
      const hit = res.ok && (await res.json())?.query?.search?.[0];
      // The hit must share a distinctive word with the name, not just be a pipeline.
      const words = name.toLowerCase().match(/[\p{L}\d]{4,}/gu)?.filter((w) => !/^(pipeline|gas|line|project|system)$/.test(w)) ?? [];
      if (hit && words.some((w) => hit.title.toLowerCase().includes(w))) wiki = await fetchPipelineArticle(hit.title);
    }
  } catch { /* no wiki */ }

  return { name, substance, wiki };
}
