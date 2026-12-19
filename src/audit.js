export const AUDIT_KEY = "eidion.audit.v1";
export const MAX_AUDIT = 100;
export function loadAudit() {
  try { const v = JSON.parse(localStorage.getItem(AUDIT_KEY) || "[]"); return Array.isArray(v) ? v : []; } catch { return []; }
}
export function logAudit(type, detail) {
  try {
    const entry = { id: Date.now() + "-" + Math.random().toString(36).slice(2, 7), ts: Date.now(), type: String(type).slice(0, 40), detail: String(detail || "").slice(0, 240) };
    const next = [entry, ...loadAudit()].slice(0, MAX_AUDIT);
    localStorage.setItem(AUDIT_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent("eidion:audit", { detail: entry }));
    return entry;
  } catch { return null; }
}
export function clearAudit() { try { localStorage.removeItem(AUDIT_KEY); } catch { /* best effort */ } }
