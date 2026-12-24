import { useState } from "react";

const STATUS_LABEL = { good: "good", weak: "weak", missing: "missing" };

function Queries({ queries }) {
  if (!queries?.length) return null;
  return (
    <div className="trace-queries">
      {queries.map((q) => (
        <span key={q} className="query-chip">
          {q}
        </span>
      ))}
    </div>
  );
}

function Step({ item }) {
  switch (item.step) {
    case "plan":
      return (
        <>
          <p className="trace-title">
            Planned {item.sub_questions.length} sub-question{item.sub_questions.length === 1 ? "" : "s"}
          </p>
          <ol className="trace-subqs">
            {item.sub_questions.map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ol>
          <Queries queries={item.queries} />
        </>
      );
    case "search":
      return (
        <>
          <p className="trace-title">
            Search round {item.round}
            <span className="trace-meta">
              {item.found} new source{item.found === 1 ? "" : "s"}
              {item.skipped > 0 && ` · ${item.skipped} skipped`}
            </span>
          </p>
          <Queries queries={item.queries} />
          {item.titles?.length > 0 && (
            <ul className="trace-titles">
              {item.titles.map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ul>
          )}
        </>
      );
    case "reflect":
      return (
        <>
          <p className="trace-title">
            Checked the evidence
            <span className={`decision ${item.action === "search" ? "is-search" : "is-finish"}`}>
              {item.action === "search" ? "searching again" : "good enough"}
            </span>
          </p>
          {item.reason && <p className="trace-reason">{item.reason}</p>}
          {item.coverage?.length > 0 && (
            <ul className="coverage">
              {item.coverage.map((c, i) => (
                <li key={i}>
                  <span className={`cov-dot ${c.status}`} />
                  <span className="cov-q">{c.question}</span>
                  <span className={`cov-status ${c.status}`}>{STATUS_LABEL[c.status] || c.status}</span>
                </li>
              ))}
            </ul>
          )}
        </>
      );
    case "stop":
      return <p className="trace-title">Stopped searching<span className="trace-meta">{item.reason}</span></p>;
    case "write":
      return (
        <p className="trace-title">
          Wrote the summary
          <span className="trace-meta">from {item.sources_cited} sources</span>
        </p>
      );
    default:
      return null;
  }
}

export default function AgentTrace({ trace }) {
  const [open, setOpen] = useState(false);
  if (!trace?.length) return null;

  const plan = trace.find((t) => t.step === "plan");
  const rounds = trace.filter((t) => t.step === "search").length;
  const found = trace.filter((t) => t.step === "search").reduce((n, t) => n + (t.found || 0), 0);

  return (
    <div className={`panel trace${open ? " is-open" : ""}`}>
      <button className="trace-toggle" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span className="trace-badge">agent</span>
        <span className="trace-summary">
          How the agent worked: {plan?.sub_questions.length || 0} sub-questions · {rounds} search round
          {rounds === 1 ? "" : "s"} · {found} sources
        </span>
        <span className="trace-chevron" aria-hidden>
          {open ? "−" : "+"}
        </span>
      </button>

      {open && (
        <ol className="timeline">
          {trace.map((item, i) => (
            <li key={i} className={`tl-item tl-${item.step}`}>
              <span className="tl-dot" />
              <div className="tl-body">
                <Step item={item} />
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
