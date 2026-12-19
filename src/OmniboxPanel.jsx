import { useEffect, useState } from "react";
import {
  addHistoryEntry,
  clearStoredHistory,
  loadHistory,
  resolveOmnibox,
  saveHistory,
} from "./history";
import "./OmniboxPanel.css";

export default function OmniboxPanel() {
  const [input, setInput] = useState("");
  const [history, setHistory] = useState(loadHistory);
  const [error, setError] = useState("");

  useEffect(() => {
    if (history.length) saveHistory(history);
  }, [history]);

  function go(event) {
    event.preventDefault();
    const resolved = resolveOmnibox(input);
    if (!resolved) {
      setError("Enter a search or a valid URL.");
      return;
    }
    setError("");
    setHistory((previous) => addHistoryEntry(previous, resolved));
    setInput("");
    window.open(resolved.url, "_blank", "noopener,noreferrer");
  }

  function clearHistory() {
    clearStoredHistory();
    setHistory([]);
  }

  function removeEntry(id) {
    setHistory((previous) => {
      const next = previous.filter((entry) => entry.id !== id);
      if (!next.length) clearStoredHistory();
      return next;
    });
  }

  return (
    <section className="omnibox-panel" aria-label="NEXUS quick search and history">
      <div className="omnibox-heading">
        <div>
          <p className="omnibox-kicker">NEXUS BROWSER</p>
          <h2>Quick search</h2>
          <p>Search the web or enter a URL. History is saved only on this device.</p>
        </div>
        <span className="omnibox-count">{history.length}</span>
      </div>
      <form className="omnibox-form" onSubmit={go}>
        <input
          aria-label="Search or enter URL"
          placeholder="Search the web or enter a URL"
          value={input}
          maxLength={500}
          onChange={(event) => setInput(event.target.value)}
        />
        <button type="submit" disabled={!input.trim()}>
          Go
        </button>
      </form>
      {error ? <p className="omnibox-error">{error}</p> : null}
      <div className="omnibox-history-heading">
        <h3>History</h3>
        <button type="button" onClick={clearHistory} disabled={!history.length}>
          Clear history
        </button>
      </div>
      {history.length ? (
        <ul className="omnibox-list">
          {history.map((entry) => (
            <li key={entry.id}>
              <a href={entry.url} target="_blank" rel="noreferrer">
                <span className="omnibox-query">{entry.query}</span>
                <span className="omnibox-url">
                  {entry.type === "search" ? "Search · " : ""}
                  {entry.url}
                  {entry.ts ? ` · ${new Date(entry.ts).toLocaleString()}` : ""}
                </span>
              </a>
              <button
                type="button"
                aria-label={`Remove ${entry.query} from history`}
                onClick={() => removeEntry(entry.id)}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="omnibox-empty">No history yet. Run a search above.</p>
      )}
    </section>
  );
}
