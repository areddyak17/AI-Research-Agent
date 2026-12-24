import { useState } from "react";
import Markdown from "./Markdown.jsx";
import { hostOf } from "../api.js";
import { ExternalIcon } from "./Icons.jsx";

// Strips a chatty first line like "Here is a research summary based strictly on..."
function cleanSummary(text) {
  return (text || "").replace(/^\s*here (is|are)[^\n]*\n+/i, "");
}

export default function SummaryWithSources({ summary, sources = [] }) {
  const [active, setActive] = useState(null);
  const ordered = [...sources].sort((a, b) => (a.index ?? 0) - (b.index ?? 0));

  return (
    <div className="summary-layout">
      <article className="panel summary">
        <Markdown text={cleanSummary(summary)} sources={ordered} active={active} onActive={setActive} />
      </article>

      {ordered.length > 0 && (
        <aside className="panel sources">
          <div className="eyebrow">Sources</div>
          <ol className="source-list">
            {ordered.map((s, i) => {
              const n = String(i + 1);
              return (
                <li key={s.url}>
                  <a
                    className={`source${active === n ? " is-active" : ""}`}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onMouseEnter={() => setActive(n)}
                    onMouseLeave={() => setActive(null)}
                  >
                    <span className="source-num">{n.padStart(2, "0")}</span>
                    <span className="source-text">
                      <span className="source-title">{s.title || s.url}</span>
                      <span className="source-host">
                        {hostOf(s.url)} <ExternalIcon width={11} height={11} />
                      </span>
                    </span>
                  </a>
                </li>
              );
            })}
          </ol>
        </aside>
      )}
    </div>
  );
}
