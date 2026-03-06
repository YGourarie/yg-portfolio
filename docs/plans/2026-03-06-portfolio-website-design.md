# Portfolio Website Design

**Date:** 2026-03-06

## Overview

A sleek, single-page portfolio website for a Python/backend developer who is also learning AI-assisted development. The site itself serves as the primary showcase piece — demonstrating real backend engineering through a live FastAPI backend and an AI chat feature powered by the Claude API.

## Architecture

Separated frontend and backend:

```
resume/
  frontend/   # Vanilla HTML/CSS/JS, served statically
  backend/    # FastAPI application
  docs/
```

No database to start. The system is stateless — chat context is passed from the frontend per request, and contact form submissions are delivered via email.

## Backend (FastAPI)

Three endpoints:

- `POST /chat` — Accepts visitor message + conversation history, streams Claude API response. System prompt loaded from a knowledge doc containing developer background info.
- `POST /contact` — Validates and rate-limits contact form submissions, sends email notification.
- `GET /health` — Simple uptime/health check endpoint.

All secrets (Claude API key, email credentials) are read from a `.env` file. When keys are not set, affected features return graceful stub responses so the full app runs and is testable at any point without real credentials.

The Claude system prompt is built from a structured knowledge document populated via an interview at the end of the project.

## Frontend (Vanilla HTML/CSS/JS)

Single-page layout with five sections:

1. **Hero** — Name, one-line tagline, subtle animation
2. **About** — Short bio, highlights AI-assisted development angle
3. **Skills** — Python, FastAPI, backend focus, AI tooling
4. **Chat** — "Ask me anything" UI, streams token-by-token responses
5. **Contact** — Form with real client + server validation

Design goals: sleek enough for non-technical visitors, with enough technical substance (live API, streaming, clean code) to impress developers.

## AI Chat

- Stateless: conversation history passed from client each request
- Streaming responses (token-by-token) for live feel
- Soft rate limit per session (no auth required)
- System prompt uses filler content during development; replaced with real knowledge doc at end
- Graceful stub mode when Claude API key is not configured

## API Keys / Secrets Strategy

All external service credentials live in `.env` (never committed). A `.env.example` is committed with placeholder values and clear instructions. Features degrade gracefully without keys:

- No `ANTHROPIC_API_KEY` → chat returns a stub message
- No email credentials → contact form logs submission to console

## Implementation Order

Build incrementally, committing after each piece:

1. Project scaffold (directory structure, configs, dependencies, `.env.example`)
2. Backend: health + contact endpoints (console-log mode, no email key needed)
3. Backend: chat endpoint with Claude streaming (filler system prompt, stub mode)
4. Frontend: layout + Hero/About/Skills sections (filler content)
5. Frontend: Contact section
6. Frontend: Chat UI with streaming
7. Polish and integration testing
8. Developer interview → knowledge doc → replace all filler content + add real API keys

## Out of Scope (for now)

- Projects section (planned for later)
- Database
- Authentication
- Deployment configuration
