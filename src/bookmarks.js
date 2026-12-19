// Phase 5 (NEXUS Browser) stage 1: device-local bookmarks.
// Pure logic, no network. Only http/https URLs are accepted (AEGIS).
import { notifyStorageChange } from "./storageSync.js";

export const BOOKMARKS_KEY = "eidion.bookmarks.v1";
export const MAX_BOOKMARKS = 100;
export const MAX_TITLE_CHARS = 120;
export const MAX_URL_CHARS = 2048;

export function normalizeUrl(raw) {
  if (typeof raw !== "string") return null;
  let value = raw.trim();
  if (!value || value.length > MAX_URL_CHARS) return null;
  if (!/^[a-z][a-z0-9+.-]*:/i.test(value)) value = `https://${value}`;
  let url;
  try { url = new URL(value); } catch { return null; }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  if (!url.hostname || !url.hostname.includes(".")) return null;
  if (url.username || url.password) return null; // never store credentials in a bookmark
  return url.href;
}

export function sanitizeBookmarks(list) {
  const seen = new Set(); const out = [];
  for (const item of Array.isArray(list) ? list : []) {
    if (!item || typeof item !== "object") continue;
    const url = normalizeUrl(item.url);
    if (!url || seen.has(url)) continue;
    seen.add(url);
    const title = (typeof item.title === "string" && item.title.trim()
      ? item.title.trim() : new URL(url).hostname).slice(0, MAX_TITLE_CHARS);
    out.push({ title, url, addedAt: Number.isFinite(item.addedAt) ? item.addedAt : 0 });
    if (out.length >= MAX_BOOKMARKS) break;
  }
  return out;
}

export function addBookmark(list, title, rawUrl, now = Date.now()) {
  const url = normalizeUrl(rawUrl);
  if (!url) return { ok: false, error: "Enter a valid web address (https://…)." };
  const current = sanitizeBookmarks(list);
  if (current.some((b) => b.url === url)) return { ok: false, error: "That bookmark already exists." };
  if (current.length >= MAX_BOOKMARKS) return { ok: false, error: `Bookmark limit (${MAX_BOOKMARKS}) reached.` };
  const cleanTitle = (typeof title === "string" && title.trim()
    ? title.trim() : new URL(url).hostname).slice(0, MAX_TITLE_CHARS);
  return { ok: true, bookmarks: [{ title: cleanTitle, url, addedAt: now }, ...current] };
}

export function removeBookmark(list, url) {
  return sanitizeBookmarks(list).filter((b) => b.url !== url);
}

export function searchBookmarks(list, query) {
  const q = typeof query === "string" ? query.trim().toLowerCase() : "";
  const all = sanitizeBookmarks(list);
  if (!q) return all;
  return all.filter((b) => b.title.toLowerCase().includes(q) || b.url.toLowerCase().includes(q));
}

export function loadBookmarks(storage) {
  try {
    const raw = (storage || localStorage).getItem(BOOKMARKS_KEY);
    return raw ? sanitizeBookmarks(JSON.parse(raw)) : [];
  } catch { return []; }
}

export function saveBookmarks(list, storage) {
  try {
    (storage || localStorage).setItem(BOOKMARKS_KEY, JSON.stringify(sanitizeBookmarks(list)));
    if (!storage) notifyStorageChange(BOOKMARKS_KEY);
    return true;
  } catch { return false; }
}
