import { useEffect, useRef, useState } from "react";
import SummaryWithSources from "./SummaryWithSources.jsx";
import AgentTrace from "./AgentTrace.jsx";
import { api } from "../api.js";
import { newId } from "../history.js";
import { ArrowIcon, AlertIcon, ChatIcon } from "./Icons.jsx";

const EXAMPLES = ["transformers", "CRISPR ethics", "coral reef bleaching", "AI fairness"];

const QUICK_STEPS = [
  { id: "search", label: "searching the web", after: 0 },
  { id: "read", label: "reading sources", after: 2500 },
  { id: "write", label: "writing summary", after: 7000 },
];

// The agent takes longer: it plans, searches, checks its own work, maybe searches again.
const AGENT_STEPS = [
  { id: "plan", label: "planning sub-questions", after: 0 },
  { id: "search", label: "searching & reading", after: 3500 },
  { id: "reflect", label: "checking for gaps", after: 14000 },
  { id: "write", label: "writing summary", after: 24000 },
];

const MODE_KEY = "research_agent_mode";

function loadMode() {
  try {
    return localStorage.getItem(MODE_KEY) === "quick" ? "quick" : "agent";
  } catch {
    return "agent";
  }
}

function Progress({ mode }) {
  const STEPS = mode === "agent" ? AGENT_STEPS : QUICK_STEPS;
  const [current, setCurrent] = useState(0);
  useEffect(() => {
    const timers = STEPS.slice(1).map((s, i) => setTimeout(() => setCurrent(i + 1), s.after));
    return () => timers.forEach(clearTimeout);
  }, [STEPS]);
  return (
    <div className="panel progress" role="status" aria-live="polite">
      {STEPS.map((s, i) => (
        <div key={s.id} className={`step${i < current ? " done" : i === current ? " live" : ""}`}>
          <span className="step-dot" />
          <span className="step-label">{s.label}</span>
        </div>
      ))}
      <div className="progress-bar">
        <span style={{ width: `${((current + 1) / STEPS.length) * 100}%` }} />
      </div>
    </div>
  );
}

export default function ResearchPanel({ thread, onResearched, onAskFollowUp }) {
  const result = thread ? { topic: thread.topic, ...thread.research } : null;
  const [topic, setTopic] = useState(result?.topic || "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [mode, setModeState] = useState(loadMode);
  const inputRef = useRef(null);

  function setMode(m) {
    setModeState(m);
    try {
      localStorage.setItem(MODE_KEY, m);
    } catch {
      /* not saved, still works */
    }
  }

  useEffect(() => {
    if (!result) inputRef.current?.focus();
  }, [result]);

  async function run(t = topic) {
    const clean = t.trim();
    if (!clean || loading) return;
    setTopic(clean);
    setLoading(true);
    setError("");
    try {
      const data = await api.research(clean, newId(), mode);
      if (!data || typeof data.summary !== "string") {
        throw new Error("The backend sent an unexpected reply. Please try again.");
      }
      onResearched(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  const noSources = result && (!result.sources || result.sources.length === 0);
  const compact = Boolean(result) || loading;

  return (
    <section className={`research${compact ? " is-compact" : ""}`}>
      <div className="hero">
        {!compact && (
          <>
            <p className="prompt">
              <span className="accent">&gt;</span> research anything<span className="caret">_</span>
            </p>
            <h1 className="hero-title">Ask a question. Get a cited answer from real sources.</h1>
          </>
        )}

        <form
          className="search"
          onSubmit={(e) => {
            e.preventDefault();
            run();
          }}
        >
          <input
            ref={inputRef}
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Enter a topic, e.g. how do transformers work"
            maxLength={200}
            disabled={loading}
            aria-label="Research topic"
          />
          <kbd className="hint">↵</kbd>
          <button type="submit" className="btn-primary" disabled={loading || !topic.trim()}>
            {loading ? "Researching" : "Research"}
            <ArrowIcon />
          </button>
        </form>

        <div className="mode-row">
          <div className="mode-switch" role="radiogroup" aria-label="Research mode">
            <button
              role="radio"
              aria-checked={mode === "agent"}
              className={mode === "agent" ? "is-active" : ""}
              onClick={() => setMode("agent")}
              disabled={loading}
            >
              Deep research <span className="mode-tag">agent</span>
            </button>
            <button
              role="radio"
              aria-checked={mode === "quick"}
              className={mode === "quick" ? "is-active" : ""}
              onClick={() => setMode("quick")}
              disabled={loading}
            >
              Quick
            </button>
          </div>
          <span className="mode-hint">
            {mode === "agent"
              ? "Plans sub-questions, checks for gaps, searches again. ~30s"
              : "One search, one summary. ~10s"}
          </span>
        </div>

        {!compact && (
          <div className="examples">
            <span className="examples-label">try</span>
            {EXAMPLES.map((ex) => (
              <button key={ex} className="chip" onClick={() => run(ex)}>
                {ex}
              </button>
            ))}
          </div>
        )}
      </div>

      {loading && <Progress mode={mode} />}

      {!loading && error && (
        <div className="panel error" role="alert">
          <AlertIcon />
          <span>{error}</span>
        </div>
      )}

      {!loading && !error && result && (
        <div className="result">
          <div className="result-head">
            <div>
              <div className="eyebrow">Research summary</div>
              <h2 className="result-title">{result.topic}</h2>
              {!noSources && (
                <p className="meta">
                  based on {result.sources.length} source{result.sources.length === 1 ? "" : "s"}
                </p>
              )}
            </div>
            {!noSources && (
              <button className="btn-ghost" onClick={onAskFollowUp}>
                <ChatIcon /> Ask a follow-up
              </button>
            )}
          </div>

          {result.trace?.length > 0 && <AgentTrace trace={result.trace} />}

          {noSources ? (
            <div className="panel empty">
              <p className="empty-title">No sources found</p>
              <p className="empty-text">{result.summary}</p>
            </div>
          ) : (
            <SummaryWithSources summary={result.summary} sources={result.sources} />
          )}
        </div>
      )}
    </section>
  );
}
