import { useEffect, useRef, useState } from "react";
import { loadBookmarks } from "./bookmarks";
import { loadHistory, recordVisit, resolveOmnibox, saveHistory } from "./history";
import { loadTasks } from "./agentTasks";
import "./VirtualComputer.css";
import { notifyStorageChange, subscribeStorage, writeStored } from "./storageSync.js";

const APPS = [
  { id: "files", label: "Files", icon: "▦" },
  { id: "notes", label: "Notes", icon: "✎" },
  { id: "terminal", label: "Terminal", icon: ">_" },
  { id: "browser", label: "Browser", icon: "◎" },
  { id: "tasks", label: "Tasks", icon: "✓" },
  { id: "memory", label: "Memory", icon: "◉" },
  { id: "control", label: "Control", icon: "⌘" },
];
function readJson(key, fallback) { try { const v = JSON.parse(localStorage.getItem(key) || "null"); return v == null ? fallback : v; } catch { return fallback; } }
function writeJson(key, value) { writeStored(key, value); }

export default function VirtualComputer() {
  const [open, setOpen] = useState({ browser: true, notes: true });
  const [minimized, setMinimized] = useState({});
  const [positions, setPositions] = useState({});
  const [zOrder, setZOrder] = useState(["notes", "browser"]);
  const [tick, setTick] = useState(0);
  const [pairCode, setPairCode] = useState("");
  const [pairStatus, setPairStatus] = useState("Not paired. The web app cannot control your PC.");
  const drag = useRef(null);
  function openApp(app) {
    if (!APPS.some((item) => item.id === app)) return;
    setOpen((previous) => ({ ...previous, [app]: true }));
    setMinimized((previous) => ({ ...previous, [app]: false }));
    setZOrder((previous) => [...previous.filter((item) => item !== app), app]);
    setTick((value) => value + 1);
  }
  useEffect(() => {
    const onOpen = (event) => openApp(event.detail && event.detail.app);
    const onRefresh = () => setTick((value) => value + 1);
    window.addEventListener("eidion:open-app", onOpen);
    window.addEventListener("eidion:vc-refresh", onRefresh);
    const unsubscribes = ["eidion.files.v1", "eidion.notes.v1", "eidion.terminal.v1", "eidion.memory.v1", "eidion.bookmarks.v1", "eidion.history.v1", "eidion.agentTasks.v1"].map((key) => subscribeStorage(key, onRefresh));
    return () => { window.removeEventListener("eidion:open-app", onOpen); window.removeEventListener("eidion:vc-refresh", onRefresh); unsubscribes.forEach((unsubscribe) => unsubscribe()); };
  }, []);
  function startDrag(event, app) {
    const rect = event.currentTarget.parentElement.getBoundingClientRect();
    drag.current = { app, dx: event.clientX - rect.left, dy: event.clientY - rect.top, parent: event.currentTarget.parentElement.parentElement.getBoundingClientRect() };
    openApp(app);
  }
  function onDrag(event) {
    if (!drag.current) return;
    const { app, dx, dy, parent } = drag.current;
    const x = Math.max(0, Math.min(event.clientX - parent.left - dx, parent.width - 220));
    const y = Math.max(0, Math.min(event.clientY - parent.top - dy, parent.height - 90));
    setPositions((previous) => ({ ...previous, [app]: { x, y } }));
  }
  return (
    <section className="vc-panel" aria-label="EIDION Virtual Computer">
      <div className="vc-heading">
        <div><p className="vc-kicker">EIDION OS · VIRTUAL COMPUTER</p><h2>Virtual Computer</h2><p>A desktop inside EIDION. The agent can open and use these apps. Everything stays on this device.</p></div>
        <span className="vc-status">● ONLINE</span>
      </div>
      <div className="vc-desktop" onPointerMove={onDrag} onPointerUp={() => { drag.current = null; }}>
        <div className="vc-icons">
          {APPS.map((app) => (
            <button key={app.id} type="button" onClick={() => openApp(app.id)}><span>{app.icon}</span>{app.label}</button>
          ))}
        </div>
        {APPS.filter((app) => open[app.id] && !minimized[app.id]).map((app, index) => {
          const pos = positions[app.id] || { x: 90 + index * 46, y: 34 + index * 42 };
          return (
            <article key={app.id} className="vc-window" style={{ left: pos.x, top: pos.y, zIndex: 10 + zOrder.indexOf(app.id) }} onPointerDown={() => openApp(app.id)}>
              <header onPointerDown={(event) => startDrag(event, app.id)}>
                <strong>{app.icon} {app.label}</strong>
                <span>
                  <button type="button" aria-label={"Minimize " + app.label} onClick={() => setMinimized((p) => ({ ...p, [app.id]: true }))}>—</button>
                  <button type="button" aria-label={"Close " + app.label} onClick={() => setOpen((p) => ({ ...p, [app.id]: false }))}>×</button>
                </span>
              </header>
              <div className="vc-body"><AppBody app={app.id} tick={tick} pairCode={pairCode} setPairCode={setPairCode} pairStatus={pairStatus} setPairStatus={setPairStatus} openApp={openApp} /></div>
            </article>
          );
        })}
        <nav className="vc-taskbar" aria-label="Virtual Computer taskbar">
          <strong>E</strong>
          {APPS.map((app) => (
            <button key={app.id} type="button" className={open[app.id] ? "active" : ""} onClick={() => openApp(app.id)}>{app.icon} {app.label}</button>
          ))}
        </nav>
      </div>
    </section>
  );
}

function AppBody({ app, tick, pairCode, setPairCode, pairStatus, setPairStatus, openApp }) {
  const [files, setFiles] = useState(() => readJson("eidion.files.v1", []));
  const [notes, setNotes] = useState(() => localStorage.getItem("eidion.notes.v1") || "");
  const [termInput, setTermInput] = useState("");
  const [termLog, setTermLog] = useState(() => readJson("eidion.terminal.v1", ["EIDION terminal — safe simulated commands. Type help."]));
  const [address, setAddress] = useState("");
  useEffect(() => {
    setFiles(readJson("eidion.files.v1", []));
    setNotes(localStorage.getItem("eidion.notes.v1") || "");
    setTermLog(readJson("eidion.terminal.v1", ["EIDION terminal — safe simulated commands. Type help."]));
  }, [tick]);
  if (app === "files") return (
    <div>
      <button type="button" onClick={() => { const next = [{ id: Date.now() + "-file", name: "untitled-" + (files.length + 1) + ".txt", content: "", ts: Date.now() }, ...files]; setFiles(next); writeJson("eidion.files.v1", next); }}>New file</button>
      {files.length ? <ul className="vc-list">{files.map((file) => <li key={file.id}><strong>{file.name}</strong><span>{String(file.content || "").slice(0, 90)}</span></li>)}</ul> : <p>No local files yet.</p>}
    </div>
  );
  if (app === "notes") return <textarea aria-label="Virtual Computer notes" value={notes} placeholder="Write notes… saved on this device" onChange={(event) => { setNotes(event.target.value); try { localStorage.setItem("eidion.notes.v1", event.target.value); notifyStorageChange("eidion.notes.v1"); } catch { /* best effort */ } }} />;
  if (app === "terminal") {
    function run(event) {
      event.preventDefault();
      const command = termInput.trim(); if (!command) return;
      const lower = command.toLowerCase(); let output = "Unknown safe command. Type help.";
      if (lower === "help") output = "Commands: help, echo <text>, date, whoami, ls, open <app>, status, clear";
      else if (lower.startsWith("echo ")) output = command.slice(5);
      else if (lower === "date") output = new Date().toLocaleString();
      else if (lower === "whoami") output = "eidion-user (virtual computer)";
      else if (lower === "ls") output = readJson("eidion.files.v1", []).map((f) => f.name).join("  ") || "(no files)";
      else if (lower === "status") output = "Virtual Computer online. Agent tools ready. Windows companion not paired.";
      else if (lower.startsWith("open ")) { const target = lower.slice(5).trim(); openApp(target); output = "Opening " + target; }
      else if (lower === "clear") { setTermLog([]); writeJson("eidion.terminal.v1", []); setTermInput(""); return; }
      const next = [...termLog, "$ " + command, output].slice(-80);
      setTermLog(next); writeJson("eidion.terminal.v1", next); setTermInput("");
    }
    return <div className="vc-terminal"><pre>{termLog.join("\n")}</pre><form onSubmit={run}><span>$</span><input aria-label="Terminal command" value={termInput} onChange={(event) => setTermInput(event.target.value)} placeholder="help" /></form></div>;
  }
  if (app === "browser") {
    const history = loadHistory(); const bookmarks = loadBookmarks();
    return (
      <div>
        <form className="vc-browser-form" onSubmit={(event) => { event.preventDefault(); const resolved = resolveOmnibox(address); if (!resolved) return; saveHistory(recordVisit(loadHistory(), resolved)); window.open(resolved.url, "_blank", "noopener,noreferrer"); setAddress(""); }}>
          <input aria-label="Virtual browser address" value={address} onChange={(event) => setAddress(event.target.value)} placeholder="Search or web address" />
          <button type="submit" disabled={!address.trim()}>Go</button>
        </form>
        <h4>History</h4>{history.length ? <ul className="vc-list">{history.slice(0, 6).map((item) => <li key={item.url}><a href={item.url} target="_blank" rel="noreferrer">{item.title}</a></li>)}</ul> : <p>No history yet.</p>}
        <h4>Bookmarks</h4>{bookmarks.length ? <ul className="vc-list">{bookmarks.slice(0, 6).map((item) => <li key={item.url}><a href={item.url} target="_blank" rel="noreferrer">{item.title}</a></li>)}</ul> : <p>No bookmarks yet.</p>}
      </div>
    );
  }
  if (app === "tasks") { const tasks = loadTasks(); return tasks.length ? <ul className="vc-list">{tasks.map((task) => <li key={task.id}><strong>{task.goal}</strong><span>{task.steps.filter((s) => s.status === "done").length}/{task.steps.length} steps done</span></li>)}</ul> : <p>No task lists yet. Ask the agent to create one.</p>; }
  if (app === "memory") { const memory = readJson("eidion.memory.v1", { messages: [] }); const messages = Array.isArray(memory.messages) ? memory.messages : []; return <div><p>{messages.length} chat memory messages on this device.</p><ul className="vc-list">{messages.slice(-6).map((message, i) => <li key={i}><strong>{message.role}</strong><span>{String(message.content).slice(0, 120)}</span></li>)}</ul></div>; }
  return (
    <div className="vc-control">
      <h4>Computer Control</h4>
      <p><strong>Virtual Computer:</strong> online — agent commands route to Files, Notes, Terminal, Browser, Tasks and Memory above.</p>
      <p><strong>Windows companion:</strong> design ready, not paired. A future Tauri companion app on your PC will pair with a one-time code, show every requested action, and require your approval before opening apps, typing, sending, spending or deleting. This web page cannot control your PC by itself.</p>
      <label>Pairing code<input aria-label="Windows companion pairing code" value={pairCode} onChange={(event) => setPairCode(event.target.value.toUpperCase().slice(0, 12))} placeholder="EIDION-XXXX" /></label>
      <button type="button" onClick={() => setPairStatus(pairCode.trim() ? "Pairing code saved as placeholder only. Install/open the Tauri companion to complete pairing; no PC control is active." : "Enter the code shown by the Tauri companion when it is available.")}>Pair Windows companion</button>
      <p role="status">{pairStatus}</p>
      <div className="vc-control-apps">{["files", "notes", "terminal", "browser", "tasks", "memory"].map((target) => <button key={target} type="button" onClick={() => openApp(target)}>Open {target}</button>)}</div>
    </div>
  );
}
