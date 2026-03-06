# Portfolio Website Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a sleek single-page portfolio website with a FastAPI backend and AI-powered chat using the Claude API.

**Architecture:** Separated frontend (vanilla HTML/CSS/JS) and backend (FastAPI). Backend is stateless — chat history passed per request, contact form logs to console until email credentials are added. All secrets in `.env`, never committed. Features degrade gracefully without API keys.

**Tech Stack:** Python 3.11+, FastAPI, uvicorn, anthropic SDK, slowapi, aiosmtplib, python-dotenv, pytest, pytest-asyncio, httpx (test client), vanilla HTML/CSS/JS

---

### Task 1: Project Scaffold

**Files:**
- Create: `backend/requirements.txt`
- Create: `backend/.env.example`
- Create: `backend/app/__init__.py`
- Create: `backend/app/main.py`
- Create: `backend/app/config.py`
- Create: `backend/tests/__init__.py`
- Create: `frontend/index.html`
- Create: `.gitignore`

**Step 1: Create directory structure**

```bash
mkdir -p backend/app/routers backend/tests frontend/css frontend/js docs/plans
touch backend/app/__init__.py backend/app/routers/__init__.py backend/tests/__init__.py
```

**Step 2: Create `.gitignore`**

```
.env
__pycache__/
*.pyc
.pytest_cache/
*.egg-info/
dist/
.venv/
venv/
node_modules/
```

**Step 3: Create `backend/.env.example`**

```
# Claude API - get from https://console.anthropic.com
ANTHROPIC_API_KEY=

# Email (optional) - contact form logs to console if not set
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=
SMTP_PASSWORD=
CONTACT_EMAIL=

# App
ALLOWED_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
```

**Step 4: Create `backend/app/config.py`**

```python
from pydantic_settings import BaseSettings
from typing import Optional

class Settings(BaseSettings):
    anthropic_api_key: Optional[str] = None
    smtp_host: str = "smtp.gmail.com"
    smtp_port: int = 587
    smtp_user: Optional[str] = None
    smtp_password: Optional[str] = None
    contact_email: Optional[str] = None
    allowed_origins: str = "http://localhost:3000"

    @property
    def origins(self) -> list[str]:
        return [o.strip() for o in self.allowed_origins.split(",")]

    class Config:
        env_file = ".env"

settings = Settings()
```

**Step 5: Create `backend/requirements.txt`**

```
fastapi==0.115.0
uvicorn[standard]==0.30.6
anthropic==0.34.0
python-dotenv==1.0.1
pydantic-settings==2.4.0
slowapi==0.1.9
aiosmtplib==3.0.1
httpx==0.27.2
pytest==8.3.3
pytest-asyncio==0.24.0
anyio==4.6.0
```

**Step 6: Create `backend/app/main.py`**

```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
from app.config import settings

limiter = Limiter(key_func=get_remote_address)

app = FastAPI(title="Portfolio API", version="1.0.0")
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.origins,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

from app.routers import health, contact, chat
app.include_router(health.router)
app.include_router(contact.router)
app.include_router(chat.router)
```

**Step 7: Create placeholder `frontend/index.html`**

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Portfolio</title>
</head>
<body>
  <h1>Coming soon</h1>
</body>
</html>
```

**Step 8: Install dependencies**

```bash
cd backend && python -m venv .venv && source .venv/bin/activate && pip install -r requirements.txt
```

**Step 9: Commit**

```bash
git init
git add .gitignore backend/ frontend/index.html docs/
git commit -m "feat: project scaffold with FastAPI backend structure"
```

---

### Task 2: Health Endpoint

**Files:**
- Create: `backend/app/routers/health.py`
- Create: `backend/tests/test_health.py`

**Step 1: Write the failing test**

Create `backend/tests/test_health.py`:

```python
import pytest
from httpx import AsyncClient, ASGITransport
from app.main import app

@pytest.mark.asyncio
async def test_health_returns_200():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get("/health")
    assert response.status_code == 200

@pytest.mark.asyncio
async def test_health_returns_status_ok():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get("/health")
    assert response.json()["status"] == "ok"
```

**Step 2: Run test to verify it fails**

```bash
cd backend && source .venv/bin/activate && pytest tests/test_health.py -v
```
Expected: FAIL — "404 Not Found"

**Step 3: Create `backend/app/routers/health.py`**

```python
from fastapi import APIRouter

router = APIRouter()

@router.get("/health")
async def health():
    return {"status": "ok"}
```

**Step 4: Run tests to verify they pass**

```bash
cd backend && pytest tests/test_health.py -v
```
Expected: 2 PASSED

**Step 5: Commit**

```bash
git add backend/app/routers/health.py backend/tests/test_health.py
git commit -m "feat: add health endpoint"
```

---

### Task 3: Contact Endpoint

**Files:**
- Create: `backend/app/routers/contact.py`
- Create: `backend/tests/test_contact.py`

**Step 1: Write the failing tests**

Create `backend/tests/test_contact.py`:

```python
import pytest
from httpx import AsyncClient, ASGITransport
from app.main import app

VALID_PAYLOAD = {
    "name": "Jane Smith",
    "email": "jane@example.com",
    "message": "Hello, I'd like to connect."
}

@pytest.mark.asyncio
async def test_contact_returns_200_with_valid_data():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post("/contact", json=VALID_PAYLOAD)
    assert response.status_code == 200

@pytest.mark.asyncio
async def test_contact_returns_confirmation():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post("/contact", json=VALID_PAYLOAD)
    assert response.json()["received"] is True

@pytest.mark.asyncio
async def test_contact_rejects_missing_fields():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post("/contact", json={"name": "Jane"})
    assert response.status_code == 422

@pytest.mark.asyncio
async def test_contact_rejects_invalid_email():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post("/contact", json={**VALID_PAYLOAD, "email": "not-an-email"})
    assert response.status_code == 422

@pytest.mark.asyncio
async def test_contact_rejects_empty_message():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post("/contact", json={**VALID_PAYLOAD, "message": ""})
    assert response.status_code == 422
```

**Step 2: Run tests to verify they fail**

```bash
cd backend && pytest tests/test_contact.py -v
```
Expected: FAIL — "404 Not Found"

**Step 3: Create `backend/app/routers/contact.py`**

```python
import logging
from fastapi import APIRouter, Request
from pydantic import BaseModel, EmailStr, field_validator
from slowapi import Limiter
from slowapi.util import get_remote_address
from app.config import settings

logger = logging.getLogger(__name__)
limiter = Limiter(key_func=get_remote_address)
router = APIRouter()

class ContactRequest(BaseModel):
    name: str
    email: EmailStr
    message: str

    @field_validator("name", "message")
    @classmethod
    def must_not_be_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("must not be empty")
        return v.strip()

@router.post("/contact")
@limiter.limit("5/hour")
async def contact(request: Request, body: ContactRequest):
    if settings.smtp_user and settings.smtp_password:
        await _send_email(body)
    else:
        logger.info(
            "CONTACT FORM [no email configured]: from=%s <%s> message=%r",
            body.name, body.email, body.message
        )
    return {"received": True}

async def _send_email(body: ContactRequest):
    import aiosmtplib
    from email.message import EmailMessage
    msg = EmailMessage()
    msg["From"] = settings.smtp_user
    msg["To"] = settings.contact_email or settings.smtp_user
    msg["Subject"] = f"Portfolio contact from {body.name}"
    msg.set_content(f"From: {body.name} <{body.email}>\n\n{body.message}")
    await aiosmtplib.send(
        msg,
        hostname=settings.smtp_host,
        port=settings.smtp_port,
        username=settings.smtp_user,
        password=settings.smtp_password,
        start_tls=True,
    )
```

**Step 4: Run tests to verify they pass**

```bash
cd backend && pytest tests/test_contact.py -v
```
Expected: 5 PASSED

**Step 5: Commit**

```bash
git add backend/app/routers/contact.py backend/tests/test_contact.py
git commit -m "feat: add contact endpoint with validation and rate limiting"
```

---

### Task 4: Chat Endpoint

**Files:**
- Create: `backend/app/routers/chat.py`
- Create: `backend/app/knowledge.md`
- Create: `backend/tests/test_chat.py`

**Step 1: Create filler knowledge doc**

Create `backend/app/knowledge.md`:

```markdown
# About This Developer

[PLACEHOLDER - to be filled in via developer interview]

This is a Python backend developer with experience building APIs and backend systems.
They are learning AI-assisted development and built this portfolio site using Claude.
They are open to backend engineering roles and freelance work.
```

**Step 2: Write the failing tests**

Create `backend/tests/test_chat.py`:

```python
import pytest
from httpx import AsyncClient, ASGITransport
from app.main import app

VALID_PAYLOAD = {
    "message": "What are your skills?",
    "history": []
}

@pytest.mark.asyncio
async def test_chat_returns_200():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post("/chat", json=VALID_PAYLOAD)
    assert response.status_code == 200

@pytest.mark.asyncio
async def test_chat_rejects_empty_message():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post("/chat", json={"message": "", "history": []})
    assert response.status_code == 422

@pytest.mark.asyncio
async def test_chat_returns_text_stream():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post("/chat", json=VALID_PAYLOAD)
    assert "text/plain" in response.headers["content-type"]

@pytest.mark.asyncio
async def test_chat_stub_when_no_api_key(monkeypatch):
    monkeypatch.setattr("app.routers.chat.settings.anthropic_api_key", None)
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post("/chat", json=VALID_PAYLOAD)
    assert response.status_code == 200
    assert b"not configured" in response.content or len(response.content) > 0
```

**Step 3: Run tests to verify they fail**

```bash
cd backend && pytest tests/test_chat.py -v
```
Expected: FAIL — "404 Not Found"

**Step 4: Create `backend/app/routers/chat.py`**

```python
from pathlib import Path
from fastapi import APIRouter, Request
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, field_validator
from slowapi import Limiter
from slowapi.util import get_remote_address
from app.config import settings

limiter = Limiter(key_func=get_remote_address)
router = APIRouter()

KNOWLEDGE_PATH = Path(__file__).parent.parent / "knowledge.md"
SYSTEM_PROMPT = f"""You are an AI assistant answering questions about a developer's background on their portfolio site.
Be conversational, concise, and honest. If you don't know something, say so.

Here is everything you know about this developer:

{KNOWLEDGE_PATH.read_text()}
"""

STUB_RESPONSE = (
    "The AI chat is not configured yet. "
    "Please check back later or use the contact form to get in touch."
)

class HistoryMessage(BaseModel):
    role: str
    content: str

class ChatRequest(BaseModel):
    message: str
    history: list[HistoryMessage] = []

    @field_validator("message")
    @classmethod
    def must_not_be_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("must not be empty")
        return v.strip()

@router.post("/chat")
@limiter.limit("20/hour")
async def chat(request: Request, body: ChatRequest):
    if not settings.anthropic_api_key:
        async def stub():
            yield STUB_RESPONSE
        return StreamingResponse(stub(), media_type="text/plain")

    return StreamingResponse(
        _stream_response(body),
        media_type="text/plain",
    )

async def _stream_response(body: ChatRequest):
    import anthropic
    client = anthropic.AsyncAnthropic(api_key=settings.anthropic_api_key)
    messages = [{"role": m.role, "content": m.content} for m in body.history]
    messages.append({"role": "user", "content": body.message})
    async with client.messages.stream(
        model="claude-opus-4-6",
        max_tokens=1024,
        system=SYSTEM_PROMPT,
        messages=messages,
    ) as stream:
        async for text in stream.text_stream:
            yield text
```

**Step 5: Run tests to verify they pass**

```bash
cd backend && pytest tests/test_chat.py -v
```
Expected: 4 PASSED

**Step 6: Run all tests**

```bash
cd backend && pytest -v
```
Expected: all PASSED

**Step 7: Commit**

```bash
git add backend/app/routers/chat.py backend/app/knowledge.md backend/tests/test_chat.py
git commit -m "feat: add streaming chat endpoint with Claude API and stub fallback"
```

---

### Task 5: Frontend — Layout + Hero/About/Skills

> **Note:** Use the `frontend-design` skill when implementing this task to generate a polished, distinctive design.

**Files:**
- Modify: `frontend/index.html`
- Create: `frontend/css/style.css`
- Create: `frontend/js/main.js`

**Step 1: Invoke frontend-design skill**

Before writing any frontend code for this task, invoke the `frontend-design` skill with this prompt:

> "Build a sleek, single-page portfolio for a Python/backend developer. Sections: Hero (name + tagline), About (bio), Skills (Python, FastAPI, backend, AI tooling). Vanilla HTML/CSS/JS. The developer is also learning AI-assisted development. Design must impress both technical and non-technical visitors. Dark, modern aesthetic. Smooth scroll. No frameworks."

Follow the skill's output exactly.

**Step 2: Verify the page renders**

Open `frontend/index.html` directly in a browser. All three sections (Hero, About, Skills) should be visible and styled.

**Step 3: Commit**

```bash
git add frontend/
git commit -m "feat: add frontend layout with Hero, About, and Skills sections"
```

---

### Task 6: Frontend — Contact Section

> **Note:** Use the `frontend-design` skill when implementing this task.

**Files:**
- Modify: `frontend/index.html`
- Modify: `frontend/css/style.css`
- Create: `frontend/js/contact.js`

**Step 1: Invoke frontend-design skill**

Invoke `frontend-design` with:

> "Add a Contact section to the existing portfolio page. Form fields: Name, Email, Message. Submit button. Client-side validation (required fields, email format). On submit, POST JSON to `http://localhost:8000/contact`. Show success message on 200, error message otherwise. Match the existing dark modern aesthetic."

**Step 2: Start the backend and test the form manually**

```bash
cd backend && source .venv/bin/activate && cp .env.example .env && uvicorn app.main:app --reload --port 8000
```

Open `frontend/index.html` in browser, fill out the contact form, submit. Check backend terminal for the console log line.

**Step 3: Commit**

```bash
git add frontend/
git commit -m "feat: add contact section with form and API integration"
```

---

### Task 7: Frontend — Chat UI

> **Note:** Use the `frontend-design` skill when implementing this task.

**Files:**
- Modify: `frontend/index.html`
- Modify: `frontend/css/style.css`
- Create: `frontend/js/chat.js`

**Step 1: Invoke frontend-design skill**

Invoke `frontend-design` with:

> "Add an 'Ask me anything' chat section to the portfolio. Chat bubble UI with user messages on right, assistant on left. Text input + send button. On send, POST to `http://localhost:8000/chat` with `{message, history}` and read the streaming `text/plain` response token-by-token using `fetch` + `ReadableStream`. Show a typing indicator while streaming. Maintain conversation history in JS. Match existing dark modern aesthetic. Section title: 'Ask Me Anything'."

**Step 2: Test manually with backend running**

With the backend running (from Task 6 Step 2), open `frontend/index.html` and test the chat. With no API key set, it should show the stub response. Streaming should work end-to-end.

**Step 3: Commit**

```bash
git add frontend/
git commit -m "feat: add AI chat UI with streaming response support"
```

---

### Task 8: Polish and Integration

**Files:**
- Modify: various frontend files as needed

**Step 1: Run all backend tests one final time**

```bash
cd backend && pytest -v
```
Expected: all PASSED

**Step 2: Manual end-to-end checklist**

With backend running on port 8000:
- [ ] All 5 sections render and look correct
- [ ] Smooth scroll navigation works
- [ ] Contact form validates, submits, shows success message
- [ ] Chat sends a message, shows streaming response (stub or real)
- [ ] Page looks good on mobile (resize browser)
- [ ] `GET /health` returns 200
- [ ] `GET /docs` (FastAPI auto-docs) shows all 3 endpoints

**Step 3: Fix any issues found, then commit**

```bash
git add -p  # stage only relevant changes
git commit -m "fix: polish and integration fixes"
```

---

### Task 9: Developer Interview + Knowledge Doc

**This task requires your active participation.**

**Step 1: Claude interviews the developer**

Claude will ask questions one at a time to gather:
- Full name and professional title/tagline
- Background story (how you got into development)
- Work experience (described without NDA specifics — what you built, what problems you solved, at what scale)
- Technical skills (languages, frameworks, tools, cloud)
- What you're learning / currently excited about (AI-assisted dev)
- What kinds of work you're open to
- Personality / how you want to come across to visitors
- Anything you want visitors to know that a resume wouldn't say

**Step 2: Write `backend/app/knowledge.md`**

Replace filler with a structured knowledge doc based on the interview. Format:

```markdown
# About [Name]

## Who I Am
[2-3 sentence personal introduction]

## Background
[Career story, how they got here]

## What I've Built
[Work experience described without NDA specifics]

## Technical Skills
[Skills list with context]

## What I'm Learning
[AI-assisted development, current interests]

## Open To
[Types of work, roles, collaborations]

## Other Things Worth Knowing
[Personality, values, anything else]
```

**Step 3: Update filler content in `frontend/index.html`**

Replace all placeholder text (Hero tagline, About bio, Skills list) with real content from the interview.

**Step 4: Add API keys to `.env`**

```
ANTHROPIC_API_KEY=<your key>
```

**Step 5: Test the real chat**

Start the backend with the real API key, open the frontend, ask a few questions you'd expect a visitor to ask. Verify responses are accurate and well-voiced.

**Step 6: Final commit**

```bash
git add backend/app/knowledge.md frontend/
git commit -m "feat: add real developer content and knowledge doc"
```
