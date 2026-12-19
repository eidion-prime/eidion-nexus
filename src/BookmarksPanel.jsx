import { useEffect, useState } from "react";
import "./BookmarksPanel.css";
import { addBookmark, BOOKMARKS_KEY, loadBookmarks, removeBookmark, saveBookmarks, searchBookmarks } from "./bookmarks.js";
import { subscribeStorage } from "./storageSync.js";

export default function BookmarksPanel() {
  const [bookmarks, setBookmarks] = useState(() => loadBookmarks());
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");

  useEffect(() => { saveBookmarks(bookmarks); }, [bookmarks]);
  useEffect(() => {
    const refresh = () => {
      const next = loadBookmarks();
      setBookmarks((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
    };
    const unsubscribe = subscribeStorage(BOOKMARKS_KEY, refresh);
    window.addEventListener("eidion:vc-refresh", refresh);
    return () => { unsubscribe(); window.removeEventListener("eidion:vc-refresh", refresh); };
  }, []);

  function onAdd(event) {
    event.preventDefault();
    const result = addBookmark(bookmarks, title, url);
    if (!result.ok) { setError(result.error); return; }
    setBookmarks(result.bookmarks); setTitle(""); setUrl(""); setError("");
  }

  const visible = searchBookmarks(bookmarks, query);

  return (
    <section className="bookmarks-panel" aria-label="NEXUS bookmarks">
      <div className="bookmarks-heading">
        <div>
          <span className="eyebrow">NEXUS BROWSER</span>
          <h2>Bookmarks</h2>
          <p>Saved only on this device. Links open in a new tab.</p>
        </div>
        <span className="bookmarks-count">{bookmarks.length}</span>
      </div>

      <form className="bookmarks-form" onSubmit={onAdd}>
        <input value={title} onChange={(e) => setTitle(e.target.value)}
          placeholder="Title (optional)" maxLength={120} aria-label="Bookmark title" />
        <input value={url} onChange={(e) => setUrl(e.target.value)}
          placeholder="https://example.com" maxLength={2048} inputMode="url"
          aria-label="Bookmark address" />
        <button type="submit" disabled={!url.trim()}>Add</button>
      </form>
      {error && <p className="bookmarks-error" role="alert">{error}</p>}

      {bookmarks.length > 0 && (
        <input className="bookmarks-search" value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search bookmarks…" aria-label="Search bookmarks" />
      )}

      {visible.length === 0 ? (
        <p className="bookmarks-empty">
          {bookmarks.length ? "No bookmark matches your search." : "No bookmarks yet. Add your first site above."}
        </p>
      ) : (
        <ul className="bookmarks-list">
          {visible.map((b) => (
            <li key={b.url}>
              <a href={b.url} target="_blank" rel="noopener noreferrer">
                <span className="bookmark-title">{b.title}</span>
                <span className="bookmark-url">{b.url}</span>
              </a>
              <button type="button" aria-label={`Remove ${b.title}`}
                onClick={() => setBookmarks(removeBookmark(bookmarks, b.url))}>✕</button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
