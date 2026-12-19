// Instant same-tab refresh for EIDION device-local panels.
//
// Problem: the native `storage` event fires only in OTHER tabs, so when the
// agent (or any panel) writes eidion.bookmarks.v1 / eidion.history.v1 in
// this tab, sibling panels keep stale state until reload.
// Fix: every EIDION write goes through writeStored/removeStored, which
// dispatch `eidion:storage-changed`; panels subscribeStorage() and re-read
// through their existing sanitising loaders. Cross-tab native events are
// forwarded by the same subscription.

export const STORAGE_CHANGED_EVENT = "eidion:storage-changed";

export function isEidionKey(key) {
  return typeof key === "string" && /^eidion\.[A-Za-z0-9._-]{1,80}$/.test(key);
}

function defaultTarget() {
  return typeof globalThis !== "undefined" ? globalThis : null;
}

function defaultStorage() {
  try {
    return typeof localStorage !== "undefined" ? localStorage : null;
  } catch {
    return null;
  }
}

export function notifyStorageChange(key, target = defaultTarget()) {
  if (!isEidionKey(key) || !target || typeof target.dispatchEvent !== "function") {
    return false;
  }
  const EventCtor = target.CustomEvent || globalThis.CustomEvent;
  if (typeof EventCtor !== "function") return false;
  target.dispatchEvent(new EventCtor(STORAGE_CHANGED_EVENT, { detail: { key } }));
  return true;
}

// JSON write + notify. Returns false (no throw, no notify) on quota /
// private-mode / non-EIDION key / unserialisable value.
export function writeStored(key, value, storage = defaultStorage(), target = defaultTarget()) {
  if (!isEidionKey(key) || !storage) return false;
  let text;
  try {
    text = JSON.stringify(value);
  } catch {
    return false;
  }
  if (typeof text !== "string") return false;
  try {
    storage.setItem(key, text);
  } catch {
    return false;
  }
  notifyStorageChange(key, target);
  return true;
}

export function removeStored(key, storage = defaultStorage(), target = defaultTarget()) {
  if (!isEidionKey(key) || !storage) return false;
  try {
    storage.removeItem(key);
  } catch {
    return false;
  }
  notifyStorageChange(key, target);
  return true;
}

// handler(key) runs for same-tab writes to `key`, cross-tab native storage
// events for `key`, and cross-tab clear() (key === null). Returns an
// unsubscribe function; safe to call more than once.
export function subscribeStorage(key, handler, target = defaultTarget()) {
  if (!isEidionKey(key) || typeof handler !== "function" || !target ||
      typeof target.addEventListener !== "function") {
    return () => {};
  }
  const onCustom = (event) => {
    if (event && event.detail && event.detail.key === key) handler(key);
  };
  const onNative = (event) => {
    if (event && (event.key === key || event.key === null)) handler(key);
  };
  target.addEventListener(STORAGE_CHANGED_EVENT, onCustom);
  target.addEventListener("storage", onNative);
  let active = true;
  return () => {
    if (!active) return;
    active = false;
    target.removeEventListener(STORAGE_CHANGED_EVENT, onCustom);
    target.removeEventListener("storage", onNative);
  };
}
