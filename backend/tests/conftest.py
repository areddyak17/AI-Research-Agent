"""Shared test setup.

Tests never touch the network or real API keys:
- ChromaDB writes to a temporary folder, not your real ./chroma_db
- embeddings come from a tiny fake function (no model download)
- Gemini, search and scraping are replaced with fakes per test
"""
import os
import sys
import tempfile
import hashlib

import numpy as np
import pytest

os.environ["CHROMA_PATH"] = tempfile.mkdtemp(prefix="chroma_test_")
os.environ["GEMINI_API_KEY"] = "test-key"
os.environ["SERPER_API_KEY"] = ""
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from chromadb.api.types import EmbeddingFunction  # noqa: E402
import agent as agent_module  # noqa: E402


class FakeEmbedding(EmbeddingFunction):
    """Bag-of-words hashed into 128 dims, so texts that share words land close together."""

    def __init__(self):
        pass

    def __call__(self, input):
        vectors = []
        for text in input:
            v = np.zeros(128, dtype=np.float32)
            for word in text.lower().split():
                v[int(hashlib.md5(word.encode()).hexdigest(), 16) % 128] += 1.0
            norm = np.linalg.norm(v)
            vectors.append((v / norm if norm else v).tolist())
        return vectors

    @staticmethod
    def name():
        return "fake-test-embedding"

    def get_config(self):
        return {}

    @staticmethod
    def build_from_config(config):
        return FakeEmbedding()


class FakeResponse:
    def __init__(self, text):
        self._text = text

    @property
    def text(self):
        if self._text is None:
            raise ValueError("blocked")
        return self._text


class FakeGemini:
    """Records every prompt and returns canned answers (or raises queued errors)."""

    def __init__(self):
        self.prompts = []
        self.queue = []   # items: str answer, None (blocked), or Exception to raise

    def generate_content(self, prompt, **kwargs):
        self.prompts.append(prompt)
        item = self.queue.pop(0) if self.queue else "Fake answer [Source 1]"
        if isinstance(item, Exception):
            raise item
        return FakeResponse(item)


@pytest.fixture
def gemini(monkeypatch):
    fake = FakeGemini()
    monkeypatch.setattr(agent_module, "gemini_model", fake)
    monkeypatch.setattr(agent_module.time, "sleep", lambda s: None)  # don't wait on retries
    return fake


@pytest.fixture
def agent(monkeypatch, gemini):
    monkeypatch.setattr(agent_module, "embed_fn", FakeEmbedding())
    a = agent_module.ResearchAgent()
    a.clear_documents()   # every test starts with an empty index
    return a


def article(*topic_words, n=300):
    """Build a fake article: real-looking lines of text about the given words."""
    words = " ".join(topic_words)
    line = f"This paragraph discusses {words} in detail with several findings."
    return "\n".join([line] * (n // 10))


@pytest.fixture
def fake_web(monkeypatch):
    """Configure fake search results and page contents: fake_web(results, pages)."""
    calls = {"scraped": []}

    def configure(results, pages):
        def fake_search(self, query, num_results=5):
            return results

        def fake_scrape(self, url):
            calls["scraped"].append(url)
            return pages.get(url, "")

        monkeypatch.setattr(agent_module.ResearchAgent, "_web_search", fake_search)
        monkeypatch.setattr(agent_module.ResearchAgent, "_scrape_page", fake_scrape)
        return calls

    return configure
