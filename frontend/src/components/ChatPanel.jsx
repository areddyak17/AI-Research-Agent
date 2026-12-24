import { useEffect, useRef, useState } from "react";
import Markdown from "./Markdown.jsx";
import { api, hostOf } from "../api.js";
import { ArrowIcon, PlusIcon, AlertIcon, SearchIcon } from "./Icons.jsx";

const SUGGESTIONS = [
  "Summarize the key findings in 3 bullet points",
  "What are the main open problems?",
  "Explain this like I'm new to the topic",
];

function Message({ m }) {
  if (m.role === "user") {
    return (
      <div className="msg user">
        <div className="bubble">{m.content}</div>
      </div>
    );
  }
  if (m.role === "error") {
    return (
      <div className="msg bot">
        <div className="bubble error-bubble">
          <AlertIcon /> {m.content}
        </div>
      </div>
    );
  }
  return (
    <div className="msg bot">
      <div className="avatar" aria-hidden>
        ▲
      </div>
      <div className="bubble">
        <Markdown text={m.content} sources={m.sources} />
        {m.sources?.length > 0 && (
          <div className="msg-sources">
            {m.sources.map((s, i) => (
              <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer" title={s.title}>
                <span>{i + 1}</span>
                {hostOf(s.url)}
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function ChatPanel({ thread, onAppend, onNewChat, onGoResearch }) {
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const endRef = useRef(null);
  const inputRef = useRef(null);
  const messages = thread?.messages || [];

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, loading]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  async function send(text = input) {
    const q = text.trim();
    if (!q || loading || !thread) return;
    const threadId = thread.id;
    // Send the conversation so far, so the backend doesn't need to remember it.
    const history = messages
      .filter((m) => m.role === "user" || m.role === "assistant")
      .map((m) => ({ role: m.role, content: m.content }));

    setInput("");
    onAppend(threadId, { role: "user", content: q });
    setLoading(true);
    try {
      const data = await api.chat({ question: q, sessionId: threadId, topicId: thread.topicId, history });
      onAppend(threadId, { role: "assistant", content: data.answer, sources: data.sources || [] });
    } catch (e) {
      onAppend(threadId, { role: "error", content: e.message });
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  }

  if (!thread) {
    return (
      <section className="chat">
        <div className="panel thread">
          <div className="chat-empty">
            <p className="empty-title">Research a topic first</p>
            <p className="empty-text">
              Chat answers follow-up questions using the sources the agent read. Pick a past chat from History or
              start a new research.
            </p>
            <button className="btn-ghost" onClick={onGoResearch}>
              <SearchIcon /> New research
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="chat">
      <div className="chat-head">
        <div>
          <div className="eyebrow">Follow-up chat</div>
          <p className="chat-context">
            Answering from sources on <strong>{thread.topic}</strong>
          </p>
        </div>
        <button className="btn-ghost" onClick={onNewChat} disabled={messages.length === 0 || loading}>
          <PlusIcon /> New chat
        </button>
      </div>

      <div className="panel thread">
        {messages.length === 0 && !loading ? (
          <div className="chat-empty">
            <p className="empty-title">Ask anything about {thread.topic}</p>
            <div className="suggestions">
              {SUGGESTIONS.map((s) => (
                <button key={s} className="chip" onClick={() => send(s)}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="messages">
            {messages.map((m, i) => (
              <Message key={i} m={m} />
            ))}
            {loading && (
              <div className="msg bot">
                <div className="avatar" aria-hidden>
                  ▲
                </div>
                <div className="bubble typing" aria-label="Thinking">
                  <span />
                  <span />
                  <span />
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>
        )}
      </div>

      <form
        className="search composer"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <input
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={`Ask about ${thread.topic}...`}
          maxLength={1000}
          disabled={loading}
          aria-label="Your question"
        />
        <button type="submit" className="btn-primary" disabled={loading || !input.trim()}>
          Send <ArrowIcon />
        </button>
      </form>
    </section>
  );
}
