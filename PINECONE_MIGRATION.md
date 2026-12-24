# Swapping ChromaDB → Pinecone for Production

## 1. Install Pinecone SDK
```
pip install pinecone-client
```

## 2. Get a free API key
Sign up at https://www.pinecone.io → create an index named `research-docs`, dimension `384`, metric `cosine`

## 3. Set env vars
```
PINECONE_API_KEY=your_key
USE_PINECONE=true
```

## 4. Replace the ChromaDB block in agent.py

Delete:
```python
import chromadb
from chromadb.utils import embedding_functions
chroma_client = chromadb.PersistentClient(path="./chroma_db")
embed_fn = embedding_functions.DefaultEmbeddingFunction()
```

Add:
```python
from pinecone import Pinecone
from sentence_transformers import SentenceTransformer

_encoder = SentenceTransformer("all-MiniLM-L6-v2")
_pc = Pinecone(api_key=os.environ["PINECONE_API_KEY"])
_index = _pc.Index("research-docs")
```

## 5. Replace _store_chunks and _retrieve

```python
def _store_chunks(self, chunks, source_url, source_title):
    vectors = _encoder.encode(chunks).tolist()
    records = []
    for i, (chunk, vec) in enumerate(zip(chunks, vectors)):
        records.append({
            "id": f"{uuid.uuid4().hex}_{i}",
            "values": vec,
            "metadata": {"text": chunk, "source_url": source_url, "source_title": source_title, "indexed_at": datetime.utcnow().isoformat()}
        })
    _index.upsert(vectors=records)

def _retrieve(self, query, n_results=8):
    vec = _encoder.encode([query])[0].tolist()
    res = _index.query(vector=vec, top_k=n_results, include_metadata=True)
    return [{"text": m["metadata"]["text"], "meta": m["metadata"]} for m in res["matches"]]
```

That's it — everything else stays the same. 10 lines changed.
