// Wikipedia REST API - free, no key needed
const WIKI_BASE = 'https://en.wikipedia.org/api/rest_v1/page/summary';

export async function fetchWikiSummary(name) {
  try {
    const slug = name.replace(/\s+/g, '_');
    const res = await fetch(`${WIKI_BASE}/${encodeURIComponent(slug)}`);
    if (!res.ok) throw new Error();
    const data = await res.json();
    return {
      extract: data.extract || '',
      thumbnail: data.thumbnail?.source || null,
      url: data.content_urls?.desktop?.page || null,
    };
  } catch {
    return { extract: '', thumbnail: null, url: null };
  }
}
