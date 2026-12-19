"""Application configuration driven by environment variables."""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")


def _parse_origins(raw: str) -> list[str]:
    origins = [item.strip() for item in raw.split(",") if item.strip()]
    return origins or ["http://localhost:5173", "http://127.0.0.1:5173"]


@dataclass(frozen=True)
class Settings:
    env: str = os.getenv("QPULSE_ENV", "development")
    host: str = os.getenv("QPULSE_HOST", "127.0.0.1")
    port: int = int(os.getenv("QPULSE_PORT", "8000"))
    db_path: Path = Path(
        os.getenv("QPULSE_DB_PATH", str(BASE_DIR / "data" / "qpulse.db"))
    )
    cors_origins: tuple[str, ...] = tuple(
        _parse_origins(
            os.getenv(
                "QPULSE_CORS_ORIGINS",
                "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173",
            )
        )
    )
    default_seed: int = int(os.getenv("QPULSE_DEFAULT_SEED", "42"))
    initial_sensor_readings: int = int(os.getenv("QPULSE_INITIAL_SENSOR_READINGS", "120"))
    default_alert_threshold: float = float(os.getenv("QPULSE_DEFAULT_ALERT_THRESHOLD", "70.0"))

    def resolved_db_path(self) -> Path:
        if self.db_path.is_absolute():
            return self.db_path
        return BASE_DIR / self.db_path


settings = Settings()
