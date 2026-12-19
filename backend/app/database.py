"""SQLite database helpers for Q-Pulse sensor data, experiments, alerts, and QURF evaluations."""

from __future__ import annotations

import json
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Iterator

from app.config import settings


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def get_db_path() -> Path:
    path = settings.resolved_db_path()
    path.parent.mkdir(parents=True, exist_ok=True)
    return path


@contextmanager
def get_connection() -> Iterator[sqlite3.Connection]:
    conn = sqlite3.connect(str(get_db_path()), timeout=15.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db() -> None:
    """Create tables and indexes if they do not exist."""
    with get_connection() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS sensor_readings (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                timestamp TEXT NOT NULL,
                shovel_unit TEXT NOT NULL,
                temperature_c REAL NOT NULL,
                vibration_mms REAL NOT NULL,
                pressure_bar REAL NOT NULL,
                motor_load_pct REAL NOT NULL,
                operating_hours REAL NOT NULL,
                health_index REAL NOT NULL,
                risk_score REAL NOT NULL,
                status TEXT NOT NULL,
                is_alert INTEGER NOT NULL DEFAULT 0,
                is_synthetic INTEGER NOT NULL DEFAULT 1,
                scenario TEXT NOT NULL DEFAULT 'mixed'
            );

            CREATE INDEX IF NOT EXISTS idx_sensor_timestamp
                ON sensor_readings(timestamp);
            CREATE INDEX IF NOT EXISTS idx_sensor_unit
                ON sensor_readings(shovel_unit);

            CREATE TABLE IF NOT EXISTS alerts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                reading_id INTEGER,
                timestamp TEXT NOT NULL,
                shovel_unit TEXT NOT NULL,
                severity TEXT NOT NULL,
                parameter TEXT NOT NULL,
                value REAL NOT NULL,
                threshold REAL NOT NULL,
                message TEXT NOT NULL,
                acknowledged INTEGER NOT NULL DEFAULT 0,
                FOREIGN KEY (reading_id) REFERENCES sensor_readings(id) ON DELETE SET NULL
            );

            CREATE INDEX IF NOT EXISTS idx_alerts_timestamp
                ON alerts(timestamp);

            CREATE TABLE IF NOT EXISTS experiments (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                model_type TEXT NOT NULL,
                dataset_name TEXT NOT NULL,
                created_at TEXT NOT NULL,
                status TEXT NOT NULL,
                metrics_json TEXT NOT NULL,
                config_json TEXT NOT NULL,
                artifacts_json TEXT NOT NULL DEFAULT '{}',
                execution_time_ms REAL NOT NULL DEFAULT 0.0,
                notes TEXT NOT NULL DEFAULT ''
            );

            CREATE INDEX IF NOT EXISTS idx_experiments_created
                ON experiments(created_at DESC);
            CREATE INDEX IF NOT EXISTS idx_experiments_model_type
                ON experiments(model_type);

            CREATE TABLE IF NOT EXISTS qurf_evaluations (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                use_case_name TEXT NOT NULL,
                created_at TEXT NOT NULL,
                dimensions_json TEXT NOT NULL,
                overall_score REAL NOT NULL,
                readiness_band TEXT NOT NULL,
                recommendation TEXT NOT NULL,
                strengths_json TEXT NOT NULL,
                weaknesses_json TEXT NOT NULL,
                summary_notes TEXT NOT NULL DEFAULT ''
            );

            CREATE INDEX IF NOT EXISTS idx_qurf_created
                ON qurf_evaluations(created_at DESC);
            """
        )


def row_to_experiment(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "id": row["id"],
        "name": row["name"],
        "model_type": row["model_type"],
        "dataset_name": row["dataset_name"],
        "created_at": row["created_at"],
        "status": row["status"],
        "metrics": json.loads(row["metrics_json"]),
        "config": json.loads(row["config_json"]),
        "artifacts": json.loads(row["artifacts_json"]),
        "execution_time_ms": row["execution_time_ms"],
        "notes": row["notes"],
    }


def save_experiment(
    *,
    name: str,
    model_type: str,
    dataset_name: str,
    status: str,
    metrics: dict[str, Any],
    config: dict[str, Any],
    artifacts: dict[str, Any] | None = None,
    execution_time_ms: float = 0.0,
    notes: str = "",
) -> dict[str, Any]:
    created_at = utc_now_iso()
    with get_connection() as conn:
        cur = conn.execute(
            """
            INSERT INTO experiments (
                name, model_type, dataset_name, created_at, status,
                metrics_json, config_json, artifacts_json, execution_time_ms, notes
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                name,
                model_type,
                dataset_name,
                created_at,
                status,
                json.dumps(metrics),
                json.dumps(config),
                json.dumps(artifacts or {}),
                round(float(execution_time_ms), 3),
                notes,
            ),
        )
        exp_id = cur.lastrowid
        row = conn.execute("SELECT * FROM experiments WHERE id = ?", (exp_id,)).fetchone()
    return row_to_experiment(row)


def row_to_qurf(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "id": row["id"],
        "use_case_name": row["use_case_name"],
        "created_at": row["created_at"],
        "dimensions": json.loads(row["dimensions_json"]),
        "overall_score": row["overall_score"],
        "readiness_band": row["readiness_band"],
        "recommendation": row["recommendation"],
        "strengths": json.loads(row["strengths_json"]),
        "weaknesses": json.loads(row["weaknesses_json"]),
        "summary_notes": row["summary_notes"],
    }
