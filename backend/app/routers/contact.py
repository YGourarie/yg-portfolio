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
