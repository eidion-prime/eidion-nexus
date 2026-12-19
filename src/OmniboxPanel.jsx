import { useEffect, useState } from "react";
import "./OmniboxPanel.css";
import {
  HISTORY_KEY, loadHistory, recordVisit, removeHistoryEntry, resolveOmnibox, saveHistory, searchHistory,
} from "./history.js";
import { subscribeStorage } from "./storageSync.js";

export default function OmniboxPanel() {
  const [history, setHistory] = useState(() => loadHistory());
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");

  useEffect(() => { saveHistory(history); }, [history]);
  useEffect(() => {
    const refresh = () => {
      const next = loadHistory();
      setHistory((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
    };
    const unsubscribe = subscribeStorage(HISTORY_KEY, refresh);
    window.addEventListener("eidion:vc-refresh", refresh);
    return () => { unsubscribe(); window.removeEventListener("eidion:vc-refresh", refresh); };
  }, []);

  function open(entry) {
    setHistory((current) => recordVisit(current, entry));
    window.open(entry.url, "_blank", "noopener,noreferrer");
  }

  function onGo(event) {
    event.preventDefault();
    const resolved = resolveOmnibox(input);
    if (!resolved) return;
    setInput("");
    open(resolved);
  }

  const visible = searchHistory(history, query).slice(0, 20);

  return (
    <section className="omnibox-panel" aria-label="NEXUS quick search and history">
      <div className="omnibox-heading">
        <div>
          <span className="eyebrow">NEXUS BROWSER</span>
          <h2>Quick Search</h2>
          <p>Type a web address or words to search. History stays only on this device.</p>
        </div>
        {history.length > 0 && (
          <button type="button" className="omnibox-clear" onClick={() => setHistory([])}>
            Clear history
          </button>
        )}
      </div>

      <form className="omnibox-form" onSubmit={onGo}>
        <input value={input} onChange={(e) => setInput(e.target.value)}
          placeholder="Search the web or enter an address…" maxLength={500}
          aria-label="Search or web address" />
        <button type="submit" disabled={!input.trim()}>Go</button>
      </form>

      {history.length > 0 && (
        <input className="omnibox-search" value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search history…" aria-label="Search history" />
      )}

      {visible.length === 0 ? (
        <p className="omnibox-empty">
          {history.length ? "No history entry matches your search." : "No history yet. Your visits will appear here."}
        </p>
      ) : (
        <ul className="omnibox-list">
          {visible.map((h) => (
            <li key={h.url}>
              <button type="button" className="omnibox-entry" onClick={() => open(h)}>
                <span className="omnibox-title">{h.title}</span>
                <span className="omnibox-url">{h.url}{h.visits > 1 ? ` · ${h.visits} visits` : ""}</span>
              </button>
              <button type="button" aria-label={`Remove ${h.title} from history`}
                onClick={() => setHistory(removeHistoryEntry(history, h.url))}>✕</button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
