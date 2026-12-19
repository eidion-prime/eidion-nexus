import { useEffect, useRef, useState } from "react";
import "./NavShell.css";

const SECTIONS = [
  { id: "chat", label: "Chat", icon: "💬", match: ["command centre", "chat"] },
  { id: "voice", label: "Voice", icon: "🎙", match: ["voice"] },
  { id: "search", label: "Search", icon: "◎", match: ["quick search", "omnibox"] },
  { id: "agent", label: "Agent", icon: "🤖", match: ["agent mode"] },
  { id: "computer", label: "Computer", icon: "🖥", match: ["virtual computer"] },
  { id: "aegis", label: "AEGIS", icon: "🛡", match: ["aegis"] },
  { id: "advanced", label: "Advanced", icon: "✦", match: ["advanced features"] },
  { id: "bookmarks", label: "Bookmarks", icon: "🔖", match: ["bookmarks"] },
];
const FEATURES = [
  ["Chat / Command Centre", "chat"], ["Voice speak", "voice"], ["Quick Search history", "search"],
  ["Agent mode goal", "agent"], ["Virtual Computer desktop", "computer"], ["Computer Control pairing", "computer"],
  ["AEGIS security audit log", "aegis"], ["Deep Research citations", "advanced"], ["Scheduled tasks morning brief", "advanced"],
  ["Document Studio", "advanced"], ["Parallel sub-agents", "advanced"], ["Live translation", "advanced"],
  ["Camera Ask vision", "advanced"], ["Personas agent builder", "advanced"], ["Finance mode", "advanced"],
  ["MCP Connectors", "advanced"], ["Privacy Tor-safe safety", "advanced"], ["Bookmarks", "bookmarks"],
];

export default function NavShell() {
  const [active, setActive] = useState("chat");
  const [query, setQuery] = useState("");
  const [help, setHelp] = useState(false);
  const searchRef = useRef(null);
  function applyTab(id) {
    setActive(id);
    const section = SECTIONS.find((s) => s.id === id);
    document.querySelectorAll("section[aria-label]").forEach((el) => {
      const label = (el.getAttribute("aria-label") || "").toLowerCase();
      const owner = SECTIONS.find((s) => s.match.some((m) => label.includes(m)));
      if (owner) el.style.display = owner.id === id ? "" : "none";
    });
    if (section) window.scrollTo({ top: 0, behavior: "smooth" });
  }
  useEffect(() => {
    document.documentElement.dataset.theme = localStorage.getItem("eidion.theme.v1") || "gold"; const timer = setTimeout(() => applyTab("chat"), 300);
    const onOpenApp = () => applyTab("computer");
    window.addEventListener("eidion:open-app", onOpenApp);
    const onKey = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") { event.preventDefault(); searchRef.current && searchRef.current.focus(); }
      if (event.altKey && /^[1-8]$/.test(event.key)) { event.preventDefault(); applyTab(SECTIONS[Number(event.key) - 1].id); }
      if (event.key === "?" && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) setHelp((v) => !v);
    };
    window.addEventListener("keydown", onKey);
    return () => { clearTimeout(timer); window.removeEventListener("eidion:open-app", onOpenApp); window.removeEventListener("keydown", onKey); };
  }, []);
  const results = query.trim() ? FEATURES.filter(([name]) => name.toLowerCase().includes(query.toLowerCase())) : [];
  return (
    <>
      <nav className="navshell-top" aria-label="EIDION command centre navigation">
        <strong>EIDION</strong>
        <div className="navshell-tabs">
          {SECTIONS.map((s, i) => <button key={s.id} type="button" title={"Alt+" + (i + 1)} className={active === s.id ? "active" : ""} onClick={() => applyTab(s.id)}>{s.icon} {s.label}</button>)}
        </div>
        <div className="navshell-search">
          <input ref={searchRef} aria-label="Search all features" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search features… (Ctrl+K)" />
          {results.length ? <ul>{results.map(([name, id]) => <li key={name}><button type="button" onClick={() => { applyTab(id); setQuery(""); }}>{name}</button></li>)}</ul> : null}
        </div>
        <button type="button" aria-label="Keyboard shortcuts" onClick={() => setHelp((v) => !v)}>⌨</button>
      </nav>
      {help ? <div className="navshell-help" role="dialog" aria-label="Keyboard shortcuts"><strong>Keyboard shortcuts</strong><p>Ctrl+K — search features · Alt+1…8 — switch tab · ? — toggle this help</p><button type="button" onClick={() => setHelp(false)}>Close</button></div> : null}
      <nav className="navshell-bottom" aria-label="Mobile navigation">
        {SECTIONS.slice(0, 5).map((s) => <button key={s.id} type="button" className={active === s.id ? "active" : ""} onClick={() => applyTab(s.id)}><span>{s.icon}</span>{s.label}</button>)}
        <button type="button" className={active === "advanced" ? "active" : ""} onClick={() => applyTab("advanced")}><span>✦</span>More</button>
      </nav>
    </>
  );
}
