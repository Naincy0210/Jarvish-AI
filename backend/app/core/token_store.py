"""In-memory JWT revocation store for logout support."""

from datetime import datetime, timezone
from threading import Lock


class TokenRevocationStore:
    """
    Tracks revoked JWT IDs (jti) until their natural expiry.

    Suitable for single-instance deployments. For multi-worker production,
    replace with Redis or a database-backed store.
    """

    def __init__(self) -> None:
        self._revoked: dict[str, datetime] = {}
        self._lock = Lock()

    def revoke(self, jti: str, expires_at: datetime) -> None:
        with self._lock:
            self._cleanup()
            self._revoked[jti] = expires_at

    def is_revoked(self, jti: str) -> bool:
        with self._lock:
            self._cleanup()
            return jti in self._revoked

    def _cleanup(self) -> None:
        now = datetime.now(timezone.utc)
        expired = [jti for jti, exp in self._revoked.items() if exp <= now]
        for jti in expired:
            del self._revoked[jti]


token_revocation_store = TokenRevocationStore()
