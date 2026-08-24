from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.db import get_db
from app.models import Account, AccountStatus
from app.schemas import SignupRequest

router = APIRouter(prefix='/v1/billing', tags=['billing'])


@router.post('/checkout')
async def create_checkout(
    request: Request,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    """Stub for Stripe Checkout. Real implementation creates a Stripe session and returns its URL."""
    settings = get_settings()
    if not settings.stripe_secret_key:
        raise HTTPException(status_code=501, detail='Stripe is not configured.')
    # Real implementation: stripe.checkout.Session.create(...)
    return {
        'url': 'https://example.com/stripe-stub',
        'note': 'Configure STRIPE_SECRET_KEY to enable real checkout.',
    }


@router.post('/webhook')
async def stripe_webhook(
    request: Request,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    settings = get_settings()
    if not settings.stripe_webhook_secret:
        raise HTTPException(status_code=501, detail='Stripe webhook not configured.')
    # Real implementation verifies signature and updates entitlements.
    payload = await request.json()
    return {'received': True, 'eventType': payload.get('type')}
