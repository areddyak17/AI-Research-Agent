import { useEffect, useState } from "react";
import { api, hostOf } from "../api.js";
import { timeAgo } from "../history.js";
import { TrashIcon, ExternalIcon, AlertIcon } from "./Icons.jsx";

export default function LibraryPanel({ onCleared }) {
  const [docs, setDocs] = useState(null);
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);

  async function load() {
    setError("");
    try {
      const data = await api.documents();
      setDocs(data.documents || []);
    } catch (e) {
      setError(e.message);
      setDocs([]);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function clearAll() {
    try {
      await api.clearDocuments();
      setConfirming(false);
      setDocs([]);
      onCleared();
    } catch (e) {
      setError(e.message);
    }
  }

  // Group sources by the topic they were researched for, newest first.
  const groups = {};
  (docs || []).forEach((d) => {
    const key = d.topic || "Other";
    (groups[key] ||= []).push(d);
  });
  const ordered = Object.entries(groups).sort(
    ([, a], [, b]) => new Date(b[0].indexed_at) - new Date(a[0].indexed_at)
  );

  return (
    <section className="library">
      <div className="chat-head">
        <div>
          <div className="eyebrow">Library</div>
          <p className="chat-context">
            {docs === null
              ? "Loading..."
              : `${docs.length} source${docs.length === 1 ? "" : "s"} across ${ordered.length} topic${ordered.length === 1 ? "" : "s"}`}
          </p>
        </div>
        {docs?.length > 0 &&
          (confirming ? (
            <div className="confirm">
              <span>Delete all sources and chat history?</span>
              <button className="btn-danger" onClick={clearAll}>
                Yes, clear
              </button>
              <button className="btn-ghost" onClick={() => setConfirming(false)}>
                Cancel
              </button>
            </div>
          ) : (
            <button className="btn-ghost" onClick={() => setConfirming(true)}>
              <TrashIcon /> Clear library
            </button>
          ))}
      </div>

      {error && (
        <div className="panel error" role="alert">
          <AlertIcon />
          <span>{error}</span>
        </div>
      )}

      {docs?.length === 0 && !error && (
        <div className="panel empty">
          <p className="empty-title">Your library is empty</p>
          <p className="empty-text">Every source the agent reads is saved here, grouped by topic.</p>
        </div>
      )}

      <div className="groups">
        {ordered.map(([topic, items]) => (
          <div key={topic} className="panel group">
            <div className="group-head">
              <h3>{topic}</h3>
              <span className="meta">
                {items.length} source{items.length === 1 ? "" : "s"} · {timeAgo(items[0].indexed_at)}
              </span>
            </div>
            <ul className="doc-list">
              {items.map((d) => (
                <li key={d.url}>
                  <a href={d.url} target="_blank" rel="noopener noreferrer" className="doc">
                    <span className="doc-title">{d.title || d.url}</span>
                    <span className="source-host">
                      {hostOf(d.url)} <ExternalIcon width={11} height={11} />
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
