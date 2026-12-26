const WIKI_SUMMARY = 'https://en.wikipedia.org/api/rest_v1/page/summary';
const WIKI_SEARCH  = 'https://en.wikipedia.org/w/api.php';

// There was a per-cable call to submarinecablemap.com/api/v3 here, for owners,
// length and landing points. That host sends no Access-Control-Allow-Origin
// header, so no browser can ever read it — the same reason the cable map file
// itself had to move to a mirror. It is removed rather than retried: every
// cable click threw a CORS error into the console and then fell through to
// exactly the path below, so it cost a failed request and bought nothing.
//
// The mirror carries geometry only, no ownership records, so there is no
// drop-in replacement. The panel therefore names what it knows and links out
// to TeleGeography and Wikipedia for ownership rather than inventing it.

export async function fetchCableDetail(path) {
  // path: { name, source }
  const { name, source } = path;

  const detail = null;

  // Wikipedia summary, with a search fallback for obscure names.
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
