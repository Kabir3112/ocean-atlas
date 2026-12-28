// Uses GDELT GKG API - completely free, no key needed
const GDELT_BASE = 'https://api.gdeltproject.org/api/v2/doc/doc';

// The old query was `"<name>" ocean OR sea OR marine`, which GDELT reads as the
// phrase AND a loose OR-group. That is what emptied the tab: measured against
// the live API, `"Gulf of Mexico"` alone over 7 days returns 20 articles where
// the old form returned none.
//
// Widening the window does NOT help, counter-intuitive as that is: the same
// phrase over 1 month returns zero. 7 days is both the fastest and the richest
// window, so there is one request, not a cascade.
//
// GDELT is slow — 9 to 15 seconds is normal — so the request is given a hard
// ceiling rather than leaving the tab spinning on a service having a bad day.
// Sits just above the service worker's own 25s ceiling for this host, so the
// worker is what gives up first and this is only a backstop.
const TIMEOUT_MS = 30000;

// Returns null when GDELT could not answer (busy, rate limited, offline) and []
// when it answered with nothing, so the panel can tell the two apart.
export async function fetchNews(bodyName) {
  const query = encodeURIComponent(`"${bodyName}"`);
  const url =
    `${GDELT_BASE}?query=${query}&mode=artlist&maxrecords=20` +
    `&format=json&sort=datedesc&timespan=7d`;

  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: ac.signal });
    if (!res.ok) throw new Error('GDELT error');
    const data = await res.json();
    return (data.articles || []).slice(0, 8).map((a) => ({
      title: a.title,
      url: a.url,
      source: a.domain,
      date: a.seendate,
    }));
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
