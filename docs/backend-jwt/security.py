"""Núcleo de seguridad (solo biblioteca estándar: sin dependencias nuevas).

- Contraseñas: scrypt con sal aleatoria.  Formato: scrypt$<sal_b64>$<hash_b64>
- Tokens: JWT HS256 (cabecera.payload.firma), comparación de firma en tiempo constante.
Copiar a peypoints-backend/app/security.py
"""
from __future__ import annotations

import base64
import hashlib
import hmac
import json
import os
import time

_N, _R, _P = 2**14, 8, 1


def _b64e(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode()


def _b64d(txt: str) -> bytes:
    return base64.urlsafe_b64decode(txt + "=" * (-len(txt) % 4))


def hash_password(password: str) -> str:
    salt = os.urandom(16)
    digest = hashlib.scrypt(password.encode(), salt=salt, n=_N, r=_R, p=_P)
    return f"scrypt${_b64e(salt)}${_b64e(digest)}"


def verify_password(password: str, stored: str) -> bool:
    try:
        scheme, salt_b64, hash_b64 = stored.split("$")
        if scheme != "scrypt":
            return False
        digest = hashlib.scrypt(password.encode(), salt=_b64d(salt_b64), n=_N, r=_R, p=_P)
        return hmac.compare_digest(digest, _b64d(hash_b64))
    except (ValueError, TypeError):
        return False


def create_token(usuario: str, rol: str, secret: str, ttl_seconds: int = 8 * 3600) -> str:
    now = int(time.time())
    header = _b64e(json.dumps({"alg": "HS256", "typ": "JWT"}, separators=(",", ":")).encode())
    payload = _b64e(
        json.dumps({"sub": usuario, "rol": rol, "iat": now, "exp": now + ttl_seconds}, separators=(",", ":")).encode()
    )
    sig = _b64e(hmac.new(secret.encode(), f"{header}.{payload}".encode(), hashlib.sha256).digest())
    return f"{header}.{payload}.{sig}"


def decode_token(token: str, secret: str) -> dict | None:
    """Devuelve el payload si la firma es válida y no ha expirado; si no, None."""
    try:
        header_b64, payload_b64, sig_b64 = token.split(".")
        header = json.loads(_b64d(header_b64))
        if header.get("alg") != "HS256":  # evita el ataque "alg: none"
            return None
        expected = hmac.new(secret.encode(), f"{header_b64}.{payload_b64}".encode(), hashlib.sha256).digest()
        if not hmac.compare_digest(expected, _b64d(sig_b64)):
            return None
        payload = json.loads(_b64d(payload_b64))
        if int(payload.get("exp", 0)) <= int(time.time()):
            return None
        return payload
    except (ValueError, TypeError, json.JSONDecodeError):
        return None
