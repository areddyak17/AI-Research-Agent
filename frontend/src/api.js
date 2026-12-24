// One place for every backend call.
// Locally it uses localhost:5000; on Vercel set VITE_API_URL to your Render URL + /api.
export const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

// Turns raw backend errors into one short sentence a user can act on.
export function friendlyError(raw) {
  const msg = String(raw || "");
  if (/per day|PerDay|daily/i.test(msg)) {
    return "The daily AI limit has been reached. Please try again tomorrow.";
  }
  if (/429|quota|rate limit|busy/i.test(msg)) {
    return "The AI model is busy right now. Wait about a minute and try again.";
  }
  if (/failed to fetch|networkerror|load failed/i.test(msg)) {
    return "Can't reach the backend. Make sure it's running on port 5000.";
  }
  if (msg.length > 0 && msg.length < 160) return msg;
  return "Something went wrong. Please try again.";
}

async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(`${API}${path}`, {
      headers: { "Content-Type": "application/json" },
      ...options,
    });
  } catch (e) {
    throw new Error(friendlyError(e.message));
  }
  let data = {};
  try {
    data = await res.json();
  } catch {
    /* empty or non-JSON body */
  }
  if (!res.ok || data.error) {
    throw new Error(friendlyError(data.error || `Request failed (${res.status})`));
  }
  return data;
}

export const api = {
  // mode: "agent" (deep research loop) or "quick" (single search)
  research: (topic, sessionId, mode = "agent") =>
    request("/research", {
      method: "POST",
      body: JSON.stringify({ topic, session_id: sessionId, mode }),
    }),
  // topicId + history make each saved chat self-contained, so old chats
  // keep working after the backend restarts.
  chat: ({ question, sessionId, topicId, history }) =>
    request("/chat", {
      method: "POST",
      body: JSON.stringify({ question, session_id: sessionId, topic_id: topicId, history }),
    }),
  documents: () => request("/documents"),
  clearDocuments: () => request("/documents", { method: "DELETE" }),
};

export function hostOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}
