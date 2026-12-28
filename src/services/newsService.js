// Uses GDELT GKG API - completely free, no key needed
const GDELT_BASE = 'https://api.gdeltproject.org/api/v2/doc/doc';

// The phrase alone matches any article that mentions the sea once, in any
// language: resort reviews, recipes, football. So the query also asks for English
// and a maritime word. The brackets matter: without them GDELT reads the ORs
// loosely and returns nothing.
//
// Widening the window does NOT help, counter-intuitive as that is: the same
// phrase over 1 month returned zero. 7 days is both the fastest and the richest
// window, so there is one request, not a cascade.
const TOPICS =
  '(shipping OR maritime OR vessel OR marine OR naval OR fishing OR offshore OR coastguard)';

// GDELT matches the whole article, so the headline gets its own check.
const MARITIME_TITLE =
  /\b(seas?|oceans?|gulf|bay|strait|canal|maritime|marine|naval|navy|ships?|shipping|vessels?|boats?|tankers?|ferry|cargo|freight|bulk|ports?|harbou?r|coast\w*|offshore|fish\w*|coral|reefs?|whales?|dolphins?|sharks?|turtles?|plankton|submarine|subsea|undersea|underwater|cables?|pipelines?|migrants?|cyclones?|hurricanes?|typhoons?|storms?|waves?|tsunami|islands?|sail\w*|cruise|drill\w*|oil|gas|wind farms?)\b/i;

// GDELT is slow — 9 to 15 seconds is normal — so the request is given a hard
// ceiling rather than leaving the tab spinning on a service having a bad day.
// Sits just above the service worker's own 25s ceiling for this host, so the
// worker is what gives up first and this is only a backstop.
const TIMEOUT_MS = 30000;

// Answers from this visit, so going back to a sea does not ask again.
const answered = new Map();

// Returns null when GDELT could not answer (busy, rate limited, offline) and []
// when it answered with nothing, so the panel can tell the two apart.
export async function fetchNews(bodyName) {
  if (answered.has(bodyName)) return answered.get(bodyName);

  const query = encodeURIComponent(`"${bodyName}" ${TOPICS} sourcelang:english`);
  const url =
    `${GDELT_BASE}?query=${query}&mode=artlist&maxrecords=50` +
    `&format=json&sort=hybridrel&timespan=7d`;

  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: ac.signal });
    if (!res.ok) throw new Error('GDELT error');
    const data = await res.json();
    const seen = new Set();
    const articles = (data.articles || [])
      .filter((a) => {
        // Syndicated stories arrive once per outlet under the same headline.
        const key = a.title?.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 60);
        if (!key || seen.has(key)) return false;
        seen.add(key);
        return (!a.language || a.language === 'English') && MARITIME_TITLE.test(a.title);
      })
      .slice(0, 8)
      .map((a) => ({
        title: a.title.replace(/\s+([,.:;!?%])/g, '$1'), // GDELT spaces out punctuation
        url: a.url,
        source: a.domain,
        date: formatDate(a.seendate),
      }));
    answered.set(bodyName, articles);
    return articles;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// "20261228T174500Z" → "28 Dec"
function formatDate(seen) {
  const m = /^(\d{4})(\d{2})(\d{2})/.exec(seen ?? '');
  if (!m) return null;
  return new Date(Date.UTC(+m[1], m[2] - 1, +m[3]))
    .toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
}
