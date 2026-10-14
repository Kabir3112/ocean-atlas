// Uses GDELT GKG API - completely free, no key needed
const GDELT_BASE = 'https://api.gdeltproject.org/api/v2/doc/doc';

export async function fetchNews(bodyName) {
  try {
    const query = encodeURIComponent(`"${bodyName}" ocean OR sea OR marine`);
    const url = `${GDELT_BASE}?query=${query}&mode=artlist&maxrecords=10&format=json&timespan=7d`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('GDELT error');
    const data = await res.json();
    return (data.articles || []).slice(0, 8).map((a) => ({
      title: a.title,
      url: a.url,
      source: a.domain,
      date: a.seendate,
    }));
  } catch {
    return [];
  }
}
