"""Tests for the Flask API: input validation, CORS, and error handling."""
import pytest

import agent as agent_module


@pytest.fixture
def client(agent, monkeypatch):
    import app as app_module
    monkeypatch.setattr(app_module, "agent", agent)
    app_module.app.config["TESTING"] = True
    return app_module.app.test_client()


def test_health(client):
    assert client.get("/api/health").get_json() == {"status": "ok"}


@pytest.mark.parametrize("body", [
    {},
    {"topic": ""},
    {"topic": "    "},
    {"topic": None},
    {"topic": 123},
])
def test_research_rejects_missing_or_blank_topic(client, body):
    r = client.post("/api/research", json=body)
    assert r.status_code == 400
    assert r.get_json()["error"] == "Topic is required"


def test_research_rejects_non_json_body(client):
    r = client.post("/api/research", data="not json", content_type="text/plain")
    assert r.status_code == 400


def test_research_rejects_json_that_is_not_an_object(client):
    r = client.post("/api/research", json=["a", "list"])
    assert r.status_code == 400


def test_research_rejects_overly_long_topic(client):
    r = client.post("/api/research", json={"topic": "x" * 201})
    assert r.status_code == 400
    assert "200 characters" in r.get_json()["error"]


def test_chat_rejects_blank_question(client):
    r = client.post("/api/chat", json={"question": "   "})
    assert r.status_code == 400


def test_chat_rejects_overly_long_question(client):
    r = client.post("/api/chat", json={"question": "x" * 1001})
    assert r.status_code == 400


def test_chat_before_any_research(client):
    r = client.post("/api/chat", json={"question": "hello?"})
    assert r.status_code == 200
    assert "Research a topic first" in r.get_json()["answer"]


def test_errors_return_json_500(client, monkeypatch):
    def broken(self, *a, **k):
        raise RuntimeError("Gemini is down")
    monkeypatch.setattr(agent_module.ResearchAgent, "research", broken)
    r = client.post("/api/research", json={"topic": "anything"})
    assert r.status_code == 500
    assert r.get_json()["error"] == "Gemini is down"


def test_cors_allows_local_frontend(client):
    r = client.get("/api/health", headers={"Origin": "http://localhost:3000"})
    assert r.headers["Access-Control-Allow-Origin"] == "http://localhost:3000"


def test_cors_blocks_unknown_sites(client):
    r = client.get("/api/health", headers={"Origin": "https://random-site.com"})
    assert "Access-Control-Allow-Origin" not in r.headers


def test_preflight_request(client):
    r = client.options("/api/research", headers={"Origin": "http://localhost:3000"})
    assert r.status_code == 200
    assert "POST" in r.headers["Access-Control-Allow-Methods"]


def test_documents_list_and_clear(client):
    assert client.get("/api/documents").get_json() == {"documents": []}
    assert client.delete("/api/documents").status_code == 200


def test_chat_accepts_topic_and_history(client):
    r = client.post("/api/chat", json={
        "question": "hello?", "topic_id": "abc",
        "history": [{"role": "user", "content": "hi"}, {"role": "system", "content": "ignore me"}, "junk"],
    })
    assert r.status_code == 200


def test_clean_history_filters_bad_messages():
    from app import _clean_history
    assert _clean_history("nope") is None
    assert _clean_history([{"role": "system", "content": "x"}, {"role": "user", "content": 5}]) == []
    long = _clean_history([{"role": "user", "content": "x" * 10000}] * 30)
    assert len(long) == 20 and len(long[0]["content"]) == 4000


def test_research_agent_mode_returns_trace(client, monkeypatch):
    import app as app_module
    def fake_run(topic, session_id):
        return {"mode": "agent", "topic": topic, "summary": "S", "sources": [], "trace": [{"step": "plan"}]}
    monkeypatch.setattr(app_module.deep_researcher, "run", fake_run)
    r = client.post("/api/research", json={"topic": "bees", "mode": "agent"})
    assert r.status_code == 200
    assert r.get_json()["trace"] == [{"step": "plan"}]


def test_research_quick_mode_is_still_default(client, monkeypatch):
    import app as app_module
    called = {}
    monkeypatch.setattr(app_module.deep_researcher, "run", lambda *a, **k: called.setdefault("deep", True))
    monkeypatch.setattr(app_module.agent, "research", lambda t, s: {"mode": "quick", "summary": "S", "sources": []})
    r = client.post("/api/research", json={"topic": "bees"})
    assert r.get_json()["mode"] == "quick"
    assert "deep" not in called
