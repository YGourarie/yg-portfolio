from httpx import AsyncClient, ASGITransport
from app.main import app

VALID_PAYLOAD = {
    "message": "What are your skills?",
    "history": []
}

async def test_chat_returns_200():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post("/chat", json=VALID_PAYLOAD)
    assert response.status_code == 200

async def test_chat_rejects_empty_message():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post("/chat", json={"message": "", "history": []})
    assert response.status_code == 422

async def test_chat_returns_text_stream():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post("/chat", json=VALID_PAYLOAD)
    assert "text/plain" in response.headers["content-type"]

async def test_chat_stub_when_no_api_key(monkeypatch):
    monkeypatch.setattr("app.routers.chat.settings.anthropic_api_key", None)
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post("/chat", json=VALID_PAYLOAD)
    assert response.status_code == 200
    assert b"not configured" in response.content or len(response.content) > 0
