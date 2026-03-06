# Portfolio Website

A single-page portfolio site with a FastAPI backend and AI-powered chat. Built with Python, FastAPI, and vanilla HTML/CSS/JS. The AI chat is powered by the Claude API and streams responses in real time.

## Project Structure

```
resume/
  backend/       FastAPI application
  frontend/      Vanilla HTML/CSS/JS
  docs/plans/    Design doc and implementation plan
```

## Local Development

You need two terminals — one for the backend, one for the frontend.

### Backend

```bash
cd backend
source .venv/bin/activate
uvicorn app.main:app --reload --port 8000
```

The API runs at `http://localhost:8000`. Interactive docs at `http://localhost:8000/docs`.

### Frontend

```bash
cd frontend
python3 -m http.server 3000
```

Open `http://localhost:3000` in your browser.

> **Note:** Open via `http://localhost:3000`, not via the `file://` path — the browser blocks API requests from `file://` URLs due to CORS.

### Environment Variables

Copy the example file and fill in your keys:

```bash
cp backend/.env.example backend/.env
```

| Variable | Required | Description |
|---|---|---|
| `ANTHROPIC_API_KEY` | For live chat | Get from [console.anthropic.com](https://console.anthropic.com) |
| `SMTP_HOST` / `SMTP_PORT` | For email | SMTP server for contact form |
| `SMTP_USER` / `SMTP_PASSWORD` | For email | SMTP credentials |
| `CONTACT_EMAIL` | For email | Where to send contact form submissions |
| `ALLOWED_ORIGINS` | Optional | Comma-separated allowed origins (default: `http://localhost:3000`) |

Without `ANTHROPIC_API_KEY`, the chat returns a stub message. Without SMTP credentials, contact form submissions are logged to the console.

### Running Tests

```bash
cd backend
source .venv/bin/activate
pytest -v
```

## API Endpoints

| Method | Path | Description |
|---|---|---|
| `GET` | `/health` | Health check |
| `POST` | `/contact` | Contact form submission (rate limited: 5/hour) |
| `POST` | `/chat` | Streaming AI chat (rate limited: 20/hour) |

## Tech Stack

- **Backend:** Python, FastAPI, Pydantic, slowapi, aiosmtplib, Anthropic SDK
- **Frontend:** Vanilla HTML, CSS, JavaScript
- **AI:** Claude API (claude-opus-4-6) with streaming responses
- **Tests:** pytest, pytest-asyncio, httpx
