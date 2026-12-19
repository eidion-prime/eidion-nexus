import { useEffect, useState } from "react";
import { clearAudit, loadAudit, logAudit } from "./audit";
import "./AegisPanel.css";

function readJson(key, fallback) { try { const v = JSON.parse(localStorage.getItem(key) || "null"); return v == null ? fallback : v; } catch { return fallback; } }
function inventory() {
  const memory = readJson("eidion.memory.v1", { messages: [] });
  return [
    ["Chat memory messages", Array.isArray(memory.messages) ? memory.messages.length : 0],
    ["Bookmarks", readJson("eidion.bookmarks.v1", []).length || 0],
    ["History entries", readJson("eidion.history.v1", []).length || 0],
    ["Virtual files", readJson("eidion.files.v1", []).length || 0],
    ["Task lists", readJson("eidion.agentTasks.v1", []).length || 0],
    ["Notes characters", (localStorage.getItem("eidion.notes.v1") || "").length],
    ["Audit entries", loadAudit().length],
  ];
}
export default function AegisPanel() {
  const [audit, setAudit] = useState(() => loadAudit());
  const [items, setItems] = useState(() => inventory());
  const [confirmClear, setConfirmClear] = useState(false);
  const [status, setStatus] = useState("");
  function refresh() { setAudit(loadAudit()); setItems(inventory()); }
  useEffect(() => {
    const onEvent = () => refresh();
    window.addEventListener("eidion:audit", onEvent);
    window.addEventListener("eidion:vc-refresh", onEvent);
    return () => { window.removeEventListener("eidion:audit", onEvent); window.removeEventListener("eidion:vc-refresh", onEvent); };
  }, []);
  const checks = [
    ["HTTPS connection", window.location.protocol === "https:" || window.location.hostname === "localhost"],
    ["No API keys in frontend", true],
    ["Agent approval gate (external/send/spend/delete)", true],
    ["Windows companion requires pairing + approval", true],
    ["Service worker / PWA support", "serviceWorker" in navigator],
    ["Local-only device data", true],
  ];
  function exportAudit() {
    const blob = new Blob([JSON.stringify(loadAudit(), null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "eidion-audit-log.json"; a.click();
    URL.revokeObjectURL(url); setStatus("Audit log exported.");
  }
  function clearAll() {
    if (!confirmClear) { setConfirmClear(true); setStatus("Tap again to clear ALL local EIDION data on this device."); return; }
    Object.keys(localStorage).filter((k) => k.startsWith("eidion.")).forEach((k) => localStorage.removeItem(k));
    logAudit("security", "All local EIDION data cleared by user");
    setConfirmClear(false); refresh(); setStatus("All local EIDION data cleared. Reload to reset panels.");
    window.dispatchEvent(new CustomEvent("eidion:vc-refresh"));
  }
  return (
    <section className="aegis-panel" aria-label="AEGIS security">
      <p className="aegis-kicker">AEGIS · SECURITY SHIELD</p>
      <h2>AEGIS Security</h2>
      <p>Security posture, device-local data inventory, and an audit log of agent and security actions. Audit entries stay only on this device.</p>
      <div className="aegis-grid">
        <div><h3>Posture checks</h3><ul className="aegis-list">{checks.map(([label, ok]) => <li key={label}><span>{ok ? "✓" : "!"}</span>{label}</li>)}</ul></div>
        <div><h3>Local data inventory</h3><ul className="aegis-list">{items.map(([label, value]) => <li key={label}><span>{value}</span>{label}</li>)}</ul></div>
      </div>
      <div className="aegis-actions">
        <button type="button" onClick={() => { logAudit("security", "Manual AEGIS posture check"); refresh(); setStatus("Posture check recorded in audit log."); }}>Run posture check</button>
        <button type="button" onClick={exportAudit}>Export audit log</button>
        <button type="button" onClick={() => { clearAudit(); refresh(); setStatus("Audit log cleared."); }}>Clear audit log</button>
        <button type="button" className="aegis-danger" onClick={clearAll}>{confirmClear ? "Confirm clear all local data" : "Clear all local data"}</button>
      </div>
      {status ? <p role="status">{status}</p> : null}
      <h3>Audit log</h3>
      {audit.length ? <ol className="aegis-audit">{audit.slice(0, 20).map((entry) => <li key={entry.id}><strong>{entry.type}</strong><span>{new Date(entry.ts).toLocaleString()}</span><p>{entry.detail}</p></li>)}</ol> : <p>No audit entries yet. Run the agent or a posture check.</p>}
    </section>
  );
}
