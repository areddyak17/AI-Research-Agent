import os
from flask import Flask, request, jsonify
from agent import ResearchAgent
from agentic import DeepResearcher

app = Flask(__name__)

MAX_TOPIC_CHARS = 200
MAX_QUESTION_CHARS = 1000

# Allow localhost in development plus your deployed frontend (set FRONTEND_URL on Render).
ALLOWED_ORIGINS = {"http://localhost:3000", "http://127.0.0.1:3000"}
if os.environ.get("FRONTEND_URL"):
    ALLOWED_ORIGINS.add(os.environ["FRONTEND_URL"].rstrip("/"))

# ONE shared agent for the whole app. Creating a new ResearchAgent() inside every
# route (the old code) threw away chat history after every message.
agent = ResearchAgent()
deep_researcher = DeepResearcher(agent)   # the agent loop, built on the same tools


@app.after_request
def add_cors_headers(response):
    origin = request.headers.get("Origin", "")
    if origin in ALLOWED_ORIGINS:
        response.headers["Access-Control-Allow-Origin"] = origin
        response.headers["Vary"] = "Origin"
    response.headers["Access-Control-Allow-Headers"] = "Content-Type"
    response.headers["Access-Control-Allow-Methods"] = "GET, POST, DELETE, OPTIONS"
    return response


def _json_body():
    """Return the request's JSON object, or {} if the body is missing or not a JSON object."""
    data = request.get_json(silent=True)
    return data if isinstance(data, dict) else {}


def _clean_text(value):
    return value.strip() if isinstance(value, str) else ""


def _clean_history(raw):
    """Keep only well-formed user/assistant messages from the client, capped in size."""
    if not isinstance(raw, list):
        return None
    cleaned = []
    for m in raw[-20:]:
        if isinstance(m, dict) and m.get("role") in ("user", "assistant") and isinstance(m.get("content"), str):
            cleaned.append({"role": m["role"], "content": m["content"][:4000]})
    return cleaned


@app.route("/api/research", methods=["POST", "OPTIONS"])
def research():
    if request.method == "OPTIONS":
        return "", 200
    data = _json_body()
    topic = _clean_text(data.get("topic"))
    session_id = _clean_text(data.get("session_id")) or "default"
    if not topic:
        return jsonify({"error": "Topic is required"}), 400
    if len(topic) > MAX_TOPIC_CHARS:
        return jsonify({"error": f"Topic must be {MAX_TOPIC_CHARS} characters or fewer"}), 400
    try:
        if data.get("mode") == "agent":
            return jsonify(deep_researcher.run(topic, session_id))
        return jsonify(agent.research(topic, session_id))
    except Exception as e:
        app.logger.exception("research failed")
        return jsonify({"error": str(e)}), 500


@app.route("/api/chat", methods=["POST", "OPTIONS"])
def chat():
    if request.method == "OPTIONS":
        return "", 200
    data = _json_body()
    question = _clean_text(data.get("question"))
    session_id = _clean_text(data.get("session_id")) or "default"
    if not question:
        return jsonify({"error": "Question is required"}), 400
    if len(question) > MAX_QUESTION_CHARS:
        return jsonify({"error": f"Question must be {MAX_QUESTION_CHARS} characters or fewer"}), 400
    try:
        topic_id = _clean_text(data.get("topic_id")) or None
        history = _clean_history(data.get("history"))
        return jsonify(agent.chat(question, session_id, topic_id=topic_id, history=history))
    except Exception as e:
        app.logger.exception("chat failed")
        return jsonify({"error": str(e)}), 500


@app.route("/api/documents", methods=["GET", "OPTIONS"])
def get_documents():
    if request.method == "OPTIONS":
        return "", 200
    try:
        return jsonify({"documents": agent.list_documents()})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/documents", methods=["DELETE"])
def clear_documents():
    try:
        agent.clear_documents()
        return jsonify({"message": "All documents cleared"})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({"status": "ok"})


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(debug=True, port=port)
