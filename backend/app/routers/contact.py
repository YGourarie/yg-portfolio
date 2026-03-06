import logging
import aiosmtplib
from email.message import EmailMessage
from fastapi import APIRouter, Request
from pydantic import BaseModel, EmailStr, field_validator
from app.config import settings
from app.limiter import limiter

logger = logging.getLogger(__name__)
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
        try:
            await _send_email(body)
        except Exception:
            logger.exception("Failed to send contact email from %s <%s>", body.name, body.email)
    else:
        logger.info(
            "CONTACT FORM [no email configured]: from=%s <%s> message=%r",
            body.name, body.email, body.message
        )
    return {"received": True}

async def _send_email(body: ContactRequest):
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
