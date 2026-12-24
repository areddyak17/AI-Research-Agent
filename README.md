# AI Research Agent

An agentic RAG system that searches the web, reads pages, stores chunks in ChromaDB, and produces cited research summaries with a React chat interface.

## Stack
- **Backend**: Flask + Anthropic Claude (claude-opus-4-5) + ChromaDB + BeautifulSoup
- **Frontend**: React + Vite
- **Search**: Serper (optional, falls back to DuckDuckGo)
- **Vector DB**: ChromaDB locally → Pinecone on deploy

---

## Local Setup

### 1. Clone & set up backend

```bash
cd backend
python -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

### 2. Set environment variables

```bash
cp .env.example .env
# Edit .env and add your ANTHROPIC_API_KEY
# Optionally add SERPER_API_KEY (free at serper.dev for 2500 req/month)
```

### 3. Run the backend

```bash
source venv/bin/activate
python app.py
# Runs on http://localhost:5000
```

### 4. Set up frontend (new terminal)

```bash
cd frontend
npm install
npm run dev
# Runs on http://localhost:3000
```

### 5. Open http://localhost:3000 and start researching!

---

## How it works

```
User enters topic
     ↓
Web Search (Serper / DuckDuckGo)
     ↓
Scrape top 5-6 pages (BeautifulSoup)
     ↓
Chunk text (500 words, 50-word overlap)
     ↓
Embed + store in ChromaDB (local vector DB)
     ↓
Retrieve top-k relevant chunks for the topic
     ↓
Claude synthesizes a cited research summary
     ↓
User can ask follow-up questions (RAG chat)
```

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/research` | Full research pipeline |
| POST | `/api/chat` | Follow-up Q&A over indexed docs |
| GET | `/api/documents` | List all indexed sources |
| DELETE | `/api/documents` | Clear the vector DB |
| GET | `/api/health` | Health check |

---

## Deploying to Render

1. Push to GitHub
2. Go to render.com → New → Blueprint → connect repo
3. Add env vars: `ANTHROPIC_API_KEY`, `SERPER_API_KEY`
4. See `PINECONE_MIGRATION.md` to swap ChromaDB → Pinecone for the cloud deploy

---

## Resume talking points

- **RAG pipeline**: web search → scrape → chunk → embed → vector similarity retrieval → LLM synthesis
- **Agentic tool use**: agent decides what to search, scrape, and retrieve
- **ChromaDB → Pinecone**: local to cloud vector DB migration
- **Flask + React**: same stack as ParkUp, extended with AI capabilities
- **Prompt engineering**: structured output, citation formatting, conversation memory
