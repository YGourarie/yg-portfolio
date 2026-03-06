from pathlib import Path
from typing import Literal
import anthropic
from fastapi import APIRouter, Request
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field, field_validator
from app.config import settings
from app.limiter import limiter

router = APIRouter()

KNOWLEDGE_PATH = Path(__file__).parent.parent / "knowledge.md"
# Loaded at startup — changes to knowledge.md require a server restart to take effect
SYSTEM_PROMPT = f"""You are an AI assistant answering questions about a developer's background on their portfolio site.
Be conversational, concise, and honest. If you don't know something, say so.

Here is everything you know about this developer:

{KNOWLEDGE_PATH.read_text()}
"""

STUB_RESPONSE = (
    "The AI chat is not configured yet. "
    "Please check back later or use the contact form to get in touch."
)

MAX_CONTENT_LENGTH = 2000

# Client singleton — reuses connection pool across requests
_anthropic_client: anthropic.AsyncAnthropic | None = None

def _get_client() -> anthropic.AsyncAnthropic:
    global _anthropic_client
    if _anthropic_client is None:
        _anthropic_client = anthropic.AsyncAnthropic(api_key=settings.anthropic_api_key)
    return _anthropic_client


class HistoryMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(max_length=MAX_CONTENT_LENGTH)


class ChatRequest(BaseModel):
    message: str
    history: list[HistoryMessage] = Field(default=[], max_length=20)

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
    client = _get_client()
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
