from httpx import AsyncClient, ASGITransport
from app.main import app

VALID_PAYLOAD = {
    "name": "Jane Smith",
    "email": "jane@example.com",
    "message": "Hello, I'd like to connect."
}

async def test_contact_returns_200_with_valid_data():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post("/contact", json=VALID_PAYLOAD)
    assert response.status_code == 200

async def test_contact_returns_confirmation():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post("/contact", json=VALID_PAYLOAD)
    assert response.json()["received"] is True

async def test_contact_rejects_missing_fields():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post("/contact", json={"name": "Jane"})
    assert response.status_code == 422

async def test_contact_rejects_invalid_email():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post("/contact", json={**VALID_PAYLOAD, "email": "not-an-email"})
    assert response.status_code == 422

async def test_contact_rejects_empty_message():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post("/contact", json={**VALID_PAYLOAD, "message": ""})
    assert response.status_code == 422
