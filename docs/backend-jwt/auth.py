"""Autenticación JWT para FastAPI. Copiar a peypoints-backend/app/auth.py (junto a security.py).

Con AUTH_ENABLED=false (valor por defecto) todo funciona como hoy: no se exige nada.
"""
from __future__ import annotations

import time
from collections import defaultdict

from fastapi import APIRouter, Depends, Header, HTTPException, Request, WebSocket, status
from pydantic import BaseModel, Field

from .config import Settings, get_settings
from .security import create_token, decode_token, verify_password

router = APIRouter(prefix="/api/auth", tags=["Auth"])

# Hash de relleno para que "usuario inexistente" tarde lo mismo que "contraseña incorrecta".
_DUMMY = "scrypt$AAAAAAAAAAAAAAAAAAAAAA$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"
_FAILS: dict[str, list[float]] = defaultdict(list)
_MAX_FAILS, _WINDOW = 5, 300


def _users(settings: Settings) -> dict[str, tuple[str, str]]:
    """AUTH_USERS="admin:<hash>:admin;caja:<hash>:cajero"  ->  {usuario: (hash, rol)}"""
    out: dict[str, tuple[str, str]] = {}
    for item in filter(None, (x.strip() for x in settings.auth_users.split(";"))):
        usuario, pwd_hash, rol = item.split(":")
        out[usuario] = (pwd_hash, rol if rol in {"admin", "cajero"} else "cajero")
    return out


class LoginRequest(BaseModel):
    usuario: str = Field(min_length=1, max_length=60)
    password: str = Field(min_length=1, max_length=128)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    rol: str
    expira_en: int


@router.post("/login", response_model=TokenResponse)
def login(body: LoginRequest, request: Request, settings: Settings = Depends(get_settings)) -> TokenResponse:
    ip = request.client.host if request.client else "?"
    now = time.time()
    _FAILS[ip] = [t for t in _FAILS[ip] if now - t < _WINDOW]
    if len(_FAILS[ip]) >= _MAX_FAILS:
        raise HTTPException(status.HTTP_429_TOO_MANY_REQUESTS, "Demasiados intentos. Espera unos minutos.")
    pwd_hash, rol = _users(settings).get(body.usuario, (_DUMMY, ""))
    if not (verify_password(body.password, pwd_hash) and rol):
        _FAILS[ip].append(now)
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Usuario o contraseña incorrectos.")
    token = create_token(body.usuario, rol, settings.jwt_secret, settings.jwt_ttl_seconds)
    return TokenResponse(access_token=token, rol=rol, expira_en=settings.jwt_ttl_seconds)


def require_user(
    authorization: str | None = Header(default=None),
    settings: Settings = Depends(get_settings),
) -> dict:
    if not settings.auth_enabled:
        return {"sub": "anonimo", "rol": "admin"}
    scheme, _, token = (authorization or "").partition(" ")
    payload = decode_token(token, settings.jwt_secret) if scheme.lower() == "bearer" else None
    if not payload:
        raise HTTPException(
            status.HTTP_401_UNAUTHORIZED, "Sesión inválida o expirada.", headers={"WWW-Authenticate": "Bearer"}
        )
    return payload


def require_admin(user: dict = Depends(require_user)) -> dict:
    if user.get("rol") != "admin":
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Solo un administrador puede hacer esto.")
    return user


def ws_authorized(websocket: WebSocket, settings: Settings) -> bool:
    """El navegador no puede mandar cabeceras en WebSocket: el token llega en ?token=."""
    if not settings.auth_enabled:
        return True
    return decode_token(websocket.query_params.get("token", ""), settings.jwt_secret) is not None
