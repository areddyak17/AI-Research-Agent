import { timeAgo } from "../history.js";
import { PlusIcon, XIcon } from "./Icons.jsx";

function subtitle(t) {
  const asked = t.messages.filter((m) => m.role === "user").length;
  const what = asked === 0 ? "summary only" : `${asked} question${asked === 1 ? "" : "s"}`;
  return `${what} · ${timeAgo(t.updatedAt)}`;
}

export default function HistorySidebar({ threads, activeId, onSelect, onNew, onDelete, open, onClose }) {
  const sorted = [...threads].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));

  return (
    <>
      <div className={`sidebar-scrim${open ? " is-open" : ""}`} onClick={onClose} aria-hidden />
      <aside className={`sidebar${open ? " is-open" : ""}`} aria-label="Chat history">
        <button className="btn-new" onClick={onNew}>
          <PlusIcon /> New research
        </button>

        <div className="eyebrow sidebar-label">History</div>

        {sorted.length === 0 ? (
          <p className="sidebar-empty">Your researches and chats will be saved here.</p>
        ) : (
          <ul className="thread-list">
            {sorted.map((t) => (
              <li key={t.id}>
                <div className={`thread-item${t.id === activeId ? " is-active" : ""}`}>
                  <button className="thread-main" onClick={() => onSelect(t.id)} title={t.topic}>
                    <span className="thread-title">{t.topic}</span>
                    <span className="thread-sub">{subtitle(t)}</span>
                  </button>
                  <button
                    className="thread-delete"
                    onClick={() => onDelete(t.id)}
                    aria-label={`Delete ${t.topic}`}
                    title="Delete"
                  >
                    <XIcon width={14} height={14} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </aside>
    </>
  );
}
