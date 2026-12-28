// Session cache for fetched layers.
//
// sessionStorage gives roughly 5 MB, and the pipeline set alone can exceed it:
// writing it threw QuotaExceededError, which — inside an async service nobody
// had wrapped — surfaced as an uncaught rejection on every visit.
//
// A cache that cannot store something should degrade to simply not caching it,
// never to breaking the thing it was meant to speed up. Reads are guarded too:
// a half-written or stale-shaped entry should miss, not throw.

export function readCache(key) {
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function writeCache(key, value) {
  let payload;
  try {
    payload = JSON.stringify(value);
  } catch {
    return false;
  }

  try {
    sessionStorage.setItem(key, payload);
    return true;
  } catch {
    // Out of room, or storage refused (private mode, blocked cookies). Drop
    // this key's old entry so the next, possibly smaller, result can land.
    try { sessionStorage.removeItem(key); } catch { /* nothing more to try */ }
    return false;
  }
}

// Small yes/no choices that outlive the visit.
export function readFlag(key) {
  try { return localStorage.getItem(key) === '1'; } catch { return false; }
}

export function writeFlag(key) {
  try { localStorage.setItem(key, '1'); } catch { /* it will just be asked again */ }
}
