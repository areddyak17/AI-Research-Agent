# AI Research Agent

An AI research agent that **plans its own research**. Give it a topic and it breaks it into sub-questions, searches the web, reads the sources, **checks its own evidence for gaps**, searches again if needed, and writes a cited summary. You can then ask follow-up questions that are answered only from the sources it found.

![Agent timeline](docs/agent-timeline.png)

---

## What it does

- **Deep research (agent mode):** the AI plans sub-questions, picks its own search queries, rates the evidence for each sub-question (good / weak / missing), and decides whether to search again or stop.
- **Quick mode:** one search, one summary. Faster and uses fewer API calls.
- **Cited answers:** every claim links to its source with a clickable citation, and a sources panel sits beside the text.
- **"How the agent worked" view:** shows every step: the plan, each search round, what it found, and why it searched again or stopped.
- **Follow-up chat** grounded in the indexed sources, with conversation memory.
- **Saved history:** past researches and chats are saved in the browser and can be reopened.
- **Library:** all indexed sources, grouped by topic.

## How the agent works

```mermaid
flowchart TD
    A[User enters a topic] --> B[PLAN<br/>Gemini splits the topic into sub-questions<br/>and writes search queries]
    B --> C[SEARCH<br/>Serper / DuckDuckGo → scrape pages in parallel<br/>→ chunk → embed → store in ChromaDB]
    C --> D{REFLECT<br/>Gemini rates the evidence<br/>for each sub-question}
    D -- weak or missing --> E[New search queries]
    E --> C
    D -- good enough --> F[WRITE<br/>Cited summary, one section per sub-question,<br/>plus Gaps and limits]
    D -- search limit reached --> F
```

The AI makes the decisions; the code sets hard limits. The agent can search again at most twice, so one deep research uses **at most 4 LLM calls** (plan, up to 2 reflections, write). It can't loop forever or burn through the API quota.

## AI concepts used

| Concept | Where |
|---|---|
| **Agentic loop (plan → act → reflect)** | `backend/agentic.py` |
| **RAG (Retrieval-Augmented Generation)** | Answers come only from retrieved source chunks |
| **Embeddings + semantic search** | ChromaDB with a sentence-transformer model (all-MiniLM-L6-v2) |
| **Chunking with overlap** | 500-word chunks, 50-word overlap |
| **Metadata filtering** | Each chunk is tagged by topic, so chats never mix topics |
| **Grounding / hallucination control** | Strict prompt rules; no summary is written when no sources are found; off-topic pages are filtered out |
| **Prompt injection defense** | Scraped text is wrapped as untrusted data and never treated as instructions |
| **Structured output** | The planner and reflection steps return JSON, with safe fallbacks if parsing fails |
| **Rate-limit handling** | Retries with backoff; friendly errors in the UI |

## Tech stack

- **Backend:** Python, Flask, ChromaDB, Google Gemini API, BeautifulSoup, Serper API (DuckDuckGo fallback)
- **Frontend:** React, Vite, react-markdown
- **Testing:** pytest (63 tests, with Gemini, search and scraping mocked so tests run offline in about a second)

## Project structure

```
backend/
  app.py          Flask API
  agent.py        RAG tools: search, scrape, chunk, store, retrieve, generate
  agentic.py      Deep research agent loop (plan → search → reflect → write)
  tests/          pytest suite
frontend/
  src/
    App.jsx                     Layout, tabs, saved history
    components/ResearchPanel    Search, Deep/Quick mode, results
    components/AgentTrace       "How the agent worked" timeline
    components/ChatPanel        Follow-up chat
    components/LibraryPanel     Indexed sources
```

## Run it locally

You'll need Python 3.10+, Node 18+, a [Gemini API key](https://aistudio.google.com) and, optionally, a [Serper API key](https://serper.dev).

**1. Backend**
```bash
cd backend
python3 -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env              # then add your API keys to .env
set -a && source .env && set +a
python app.py                     # runs on http://localhost:5000
```

**2. Frontend** (in a new terminal)
```bash
cd frontend
npm install
npm run dev                       # runs on http://localhost:3000
```

**3.** Open http://localhost:3000.

**Run the tests**
```bash
cd backend
source venv/bin/activate
python -m pytest -q
```

## API

| Method | Endpoint | What it does |
|---|---|---|
| POST | `/api/research` | Research a topic. Body: `{ "topic": "...", "mode": "agent" \| "quick" }` |
| POST | `/api/chat` | Follow-up question. Body: `{ "question": "...", "topic_id": "...", "history": [...] }` |
| GET | `/api/documents` | List indexed sources |
| DELETE | `/api/documents` | Clear the index |
| GET | `/api/health` | Health check |

## Challenges I worked through

- **Keeping the AI honest:** early versions mixed in facts that weren't in the sources. I fixed this with stricter grounding rules, better chunking, an off-topic page filter, and refusing to write when no sources are found.
- **Making it truly agentic:** I moved from a fixed pipeline to a loop where the AI judges its own evidence, with hard limits so it stays fast and cheap.
- **Switching LLM providers** mid-build, from Anthropic to Gemini.
- **Debugging:** CORS, a macOS port conflict (AirPlay on port 5000), Gemini free-tier rate limits, and ChromaDB version differences in tests.

## Limitations and next steps

- Free-tier Gemini limits how many deep researches can run per day.
- ChromaDB is stored locally; a hosted vector DB is needed for a multi-user deploy.
- Saved chats live in the browser (localStorage), not on a server.
- **Next:** streaming answers, an evaluation dashboard (faithfulness and citation accuracy), hybrid search with reranking, and deployment.
