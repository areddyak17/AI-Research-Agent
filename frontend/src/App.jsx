import { useEffect, useState } from "react";
import ResearchPanel from "./components/ResearchPanel.jsx";
import ChatPanel from "./components/ChatPanel.jsx";
import LibraryPanel from "./components/LibraryPanel.jsx";
import HistorySidebar from "./components/HistorySidebar.jsx";
import { SearchIcon, ChatIcon, LibraryIcon, HistoryIcon, LogoMark } from "./components/Icons.jsx";
import { loadThreads, saveThreads, newId } from "./history.js";

const TABS = [
  { id: "research", label: "Research", Icon: SearchIcon },
  { id: "chat", label: "Chat", Icon: ChatIcon },
  { id: "library", label: "Library", Icon: LibraryIcon },
];

export default function App() {
  const [tab, setTab] = useState("research");
  const [threads, setThreads] = useState(loadThreads);
  const [activeId, setActiveId] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false); // only used on small screens

  useEffect(() => saveThreads(threads), [threads]);

  const active = threads.find((t) => t.id === activeId) || null;
  const now = () => new Date().toISOString();

  // A finished research becomes a new saved thread.
  function handleResearched(data) {
    const thread = {
      id: newId(),
      topic: data.topic,
      topicId: data.topic_id,
      research: {
        summary: data.summary,
        sources: data.sources || [],
        total_sources_scraped: data.total_sources_scraped,
        mode: data.mode || "quick",
        trace: data.trace || [],
        sub_questions: data.sub_questions || [],
      },
      messages: [],
      createdAt: now(),
      updatedAt: now(),
    };
    setThreads((prev) => [thread, ...prev]);
    setActiveId(thread.id);
  }

  // Adds a message to a specific thread (by id), so a slow answer still lands
  // in the right chat even if you switched to another one meanwhile.
  function appendMessage(threadId, message) {
    setThreads((prev) =>
      prev.map((t) => (t.id === threadId ? { ...t, messages: [...t.messages, message], updatedAt: now() } : t))
    );
  }

  // "New chat": same topic and sources, fresh conversation. The old one stays in History.
  function newChat() {
    if (!active) return;
    if (active.messages.length === 0) return; // already a fresh chat
    const copy = { ...active, id: newId(), messages: [], createdAt: now(), updatedAt: now() };
    setThreads((prev) => [copy, ...prev]);
    setActiveId(copy.id);
  }

  function newResearch() {
    setActiveId(null);
    setTab("research");
    setSidebarOpen(false);
  }

  function selectThread(id) {
    const t = threads.find((x) => x.id === id);
    setActiveId(id);
    setTab(t && t.messages.length > 0 ? "chat" : "research");
    setSidebarOpen(false);
  }

  function deleteThread(id) {
    setThreads((prev) => prev.filter((t) => t.id !== id));
    if (id === activeId) setActiveId(null);
  }

  function clearEverything() {
    setThreads([]);
    setActiveId(null);
  }

  return (
    <div className="app">
      <div className="bg-glow" aria-hidden />
      <header className="topbar">
        <div className="topbar-left">
          <button className="icon-btn history-toggle" onClick={() => setSidebarOpen(true)} aria-label="Open history">
            <HistoryIcon />
          </button>
          <button className="brand" onClick={newResearch}>
            <LogoMark className="brand-mark" />
            <span className="brand-name">
              research<span className="accent">_</span>agent
            </span>
          </button>
        </div>
        <nav className="tabs" aria-label="Sections">
          {TABS.map(({ id, label, Icon }) => (
            <button
              key={id}
              className={`tab${tab === id ? " is-active" : ""}`}
              onClick={() => setTab(id)}
              aria-current={tab === id ? "page" : undefined}
            >
              <Icon />
              <span>{label}</span>
            </button>
          ))}
        </nav>
      </header>

      <div className="workspace">
        <HistorySidebar
          threads={threads}
          activeId={activeId}
          onSelect={selectThread}
          onNew={newResearch}
          onDelete={deleteThread}
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />

        <main className="main">
          {tab === "research" && (
            <ResearchPanel
              key={activeId || "new"}
              thread={active}
              onResearched={handleResearched}
              onAskFollowUp={() => setTab("chat")}
            />
          )}
          {tab === "chat" && (
            <ChatPanel
              key={activeId || "none"}
              thread={active}
              onAppend={appendMessage}
              onNewChat={newChat}
              onGoResearch={newResearch}
            />
          )}
          {tab === "library" && <LibraryPanel onCleared={clearEverything} />}
        </main>
      </div>

    </div>
  );
}
