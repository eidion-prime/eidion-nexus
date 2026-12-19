export const HISTORY_KEY = "eidion.history.v1";
export const MAX_HISTORY = 50;
export const MAX_QUERY_CHARS = 500;
const SEARCH_URL = "https://duckduckgo.com/?q=";

export function resolveOmnibox(raw) {
  const input = String(raw || "").trim().slice(0, MAX_QUERY_CHARS);
  if (!input) return null;
  if (/^https?:\/\//i.test(input)) {
    try {
      return { type: "url", query: input, url: new URL(input).href };
    } catch {
      return null;
    }
  }
  const domainLike =
    !/\s/.test(input) &&
    /^[a-z0-9-]+(\.[a-z0-9-]+)+(\/[^\s]*)?$/i.test(input);
  if (domainLike) {
    try {
      return { type: "url", query: input, url: new URL(`https://${input}`).href };
    } catch {
      return null;
    }
  }
  return { type: "search", query: input, url: SEARCH_URL + encodeURIComponent(input) };
}

function sanitize(list) {
  return (Array.isArray(list) ? list : [])
    .filter((e) => e && typeof e.query === "string" && typeof e.url === "string")
    .map((e) => ({
      id: typeof e.id === "string" ? e.id : `${e.url}-${e.ts || 0}`,
      type: e.type === "url" ? "url" : "search",
      query: e.query.slice(0, MAX_QUERY_CHARS),
      url: e.url.slice(0, 2048),
      ts: Number(e.ts) || 0,
    }))
    .slice(0, MAX_HISTORY);
}

export function loadHistory() {
  try {
    return sanitize(JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]"));
  } catch {
    return [];
  }
}

export function saveHistory(list) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(sanitize(list)));
    return true;
  } catch {
    return false;
  }
}

export function addHistoryEntry(list, resolved) {
  const entry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    type: resolved.type,
    query: resolved.query,
    url: resolved.url,
    ts: Date.now(),
  };
  return sanitize([entry, ...list.filter((e) => e.url !== resolved.url)]);
}

export function clearStoredHistory() {
  try {
    localStorage.removeItem(HISTORY_KEY);
  } catch {
    // History is best-effort; state still resets.
  }
}
