// Phase 5 (NEXUS Browser) stage 2: omnibox quick-search + device-local history.
// Pure logic, no network calls from EIDION itself: navigation opens a new tab.
// Only http/https destinations are ever produced (AEGIS); anything else
// (javascript:, data:, credentials, plain words) becomes a web search.
import { normalizeUrl } from "./bookmarks.js";
import { notifyStorageChange } from "./storageSync.js";

export const HISTORY_KEY = "eidion.history.v1";
export const MAX_HISTORY = 200;
export const MAX_QUERY_CHARS = 500;
export const SEARCH_BASE = "https://duckduckgo.com/?q=";

export function resolveOmnibox(raw) {
  if (typeof raw !== "string") return null;
  const input = raw.trim().slice(0, MAX_QUERY_CHARS);
  if (!input) return null;
  // A single token that normalizes to a safe http/https URL navigates directly.
  if (!/\s/.test(input)) {
    const url = normalizeUrl(input);
    if (url) return { kind: "url", url, title: new URL(url).hostname };
  }
  return { kind: "search", url: SEARCH_BASE + encodeURIComponent(input), title: `Search: ${input}`.slice(0, 120) };
}

export function sanitizeHistory(list) {
  const seen = new Set(); const out = [];
  for (const item of Array.isArray(list) ? list : []) {
    if (!item || typeof item !== "object") continue;
    const url = normalizeUrl(item.url);
    if (!url || seen.has(url)) continue;
    seen.add(url);
    const title = (typeof item.title === "string" && item.title.trim()
      ? item.title.trim() : new URL(url).hostname).slice(0, 120);
    out.push({
      title, url,
      visitedAt: Number.isFinite(item.visitedAt) ? item.visitedAt : 0,
      visits: Number.isFinite(item.visits) && item.visits > 0 ? Math.floor(item.visits) : 1,
    });
    if (out.length >= MAX_HISTORY) break;
  }
  return out;
}

export function recordVisit(list, entry, now = Date.now()) {
  const url = entry && normalizeUrl(entry.url);
  if (!url) return sanitizeHistory(list);
  const current = sanitizeHistory(list);
  const existing = current.find((h) => h.url === url);
  const title = (typeof entry.title === "string" && entry.title.trim()
    ? entry.title.trim() : existing?.title || new URL(url).hostname).slice(0, 120);
  const next = [{ title, url, visitedAt: now, visits: (existing?.visits || 0) + 1 },
    ...current.filter((h) => h.url !== url)];
  return next.slice(0, MAX_HISTORY);
}

export function removeHistoryEntry(list, url) {
  return sanitizeHistory(list).filter((h) => h.url !== url);
}

export function searchHistory(list, query) {
  const q = typeof query === "string" ? query.trim().toLowerCase() : "";
  const all = sanitizeHistory(list);
  if (!q) return all;
  return all.filter((h) => h.title.toLowerCase().includes(q) || h.url.toLowerCase().includes(q));
}

export function loadHistory(storage) {
  try {
    const raw = (storage || localStorage).getItem(HISTORY_KEY);
    return raw ? sanitizeHistory(JSON.parse(raw)) : [];
  } catch { return []; }
}

export function saveHistory(list, storage) {
  try {
    (storage || localStorage).setItem(HISTORY_KEY, JSON.stringify(sanitizeHistory(list)));
    if (!storage) notifyStorageChange(HISTORY_KEY);
    return true;
  } catch { return false; }
}
