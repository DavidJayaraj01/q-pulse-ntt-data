"""Synthetic industrial sensor data generator inspired by electric mining shovel hoist cables.

IMPORTANT DISCLAIMER:
All readings and labels generated in this module are 100% synthetic demonstration data
created for research prototyping. They are NOT real Komatsu, NTT DATA, or mine-site telemetry.
"""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Any

import numpy as np
import pandas as pd

FEATURE_COLUMNS: list[str] = [
    "temperature_c",
    "vibration_mms",
    "pressure_bar",
    "motor_load_pct",
    "operating_hours",
]

FEATURE_METADATA: dict[str, dict[str, Any]] = {
    "temperature_c": {
        "label": "Temperature",
        "unit": "°C",
        "normal_range": [48.0, 74.0],
        "warning_threshold": 78.0,
        "critical_threshold": 90.0,
        "min": 35.0,
        "max": 120.0,
    },
    "vibration_mms": {
        "label": "Vibration",
        "unit": "mm/s",
        "normal_range": [1.2, 4.2],
        "warning_threshold": 5.2,
        "critical_threshold": 7.5,
        "min": 0.5,
        "max": 13.0,
    },
    "pressure_bar": {
        "label": "Hydraulic Pressure",
        "unit": "bar",
        "normal_range": [165.0, 215.0],
        "warning_threshold": 228.0,
        "critical_threshold": 248.0,
        "min": 120.0,
        "max": 285.0,
    },
    "motor_load_pct": {
        "label": "Motor Load",
        "unit": "%",
        "normal_range": [45.0, 78.0],
        "warning_threshold": 85.0,
        "critical_threshold": 97.0,
        "min": 20.0,
        "max": 115.0,
    },
    "operating_hours": {
        "label": "Operating Hours",
        "unit": "hrs",
        "normal_range": [0.0, 2600.0],
        "warning_threshold": 3200.0,
        "critical_threshold": 4200.0,
        "min": 0.0,
        "max": 5500.0,
    },
}


def compute_simulated_risk(
    *,
    temperature_c: float,
    vibration_mms: float,
    pressure_bar: float,
    motor_load_pct: float,
    operating_hours: float,
) -> float:
    """Compute a transparent heuristic risk score (0-100) for simulated telemetry streams."""
    temp_term = np.clip((temperature_c - 52.0) / 48.0, 0.0, 1.25)
    vib_term = np.clip((vibration_mms - 1.8) / 7.2, 0.0, 1.25)
    pres_term = np.clip(abs(pressure_bar - 188.0) / 68.0, 0.0, 1.25)
    load_term = np.clip((motor_load_pct - 50.0) / 55.0, 0.0, 1.25)
    hours_term = np.clip(operating_hours / 4500.0, 0.0, 1.25)

    # Non-linear interaction reflects coupled thermal + vibration + cable fatigue wear
    interaction = 0.25 * (temp_term * vib_term) + 0.15 * (load_term * hours_term)
    raw = (
        0.26 * temp_term
        + 0.28 * vib_term
        + 0.14 * pres_term
        + 0.16 * load_term
        + 0.16 * hours_term
        + interaction
    )
    score = 100.0 * (1.0 / (1.0 + np.exp(-4.3 * (raw - 0.62))))
    return float(np.round(np.clip(score, 2.0, 99.0), 1))


def classify_sensor_status(risk_score: float, alert_threshold: float = 70.0) -> str:
    if risk_score >= max(alert_threshold, 75.0):
        return "critical"
    if risk_score >= max(45.0, alert_threshold - 20.0):
        return "warning"
    return "normal"


def generate_training_dataset(
    n_samples: int = 1000,
    seed: int = 42,
) -> tuple[pd.DataFrame, np.ndarray, dict[str, Any]]:
    """Generate a reproducible synthetic predictive-maintenance dataset with realistic overlap.

    Binary target:
      0 = Healthy / Routine Operation
      1 = Elevated Hoist-Cable Failure Risk (within simulated 7-day window)

    Realistic Gaussian noise and overlapping latent wear factors ensure neither classical
    nor quantum models achieve trivial 100% separation.
    """
    rng = np.random.default_rng(seed)

    # Latent wear state mixtures: healthy, transitioning, high-wear
    n_healthy = int(n_samples * 0.56)
    n_transition = int(n_samples * 0.24)
    n_stressed = n_samples - n_healthy - n_transition

    def _sample_regime(count: int, wear_mean: float, wear_std: float) -> dict[str, np.ndarray]:
        wear = np.clip(rng.normal(wear_mean, wear_std, count), 0.0, 1.35)
        operating_hours = np.clip(wear * 3400.0 + rng.normal(350.0, 520.0, count), 120.0, 5400.0)
        motor_load = np.clip(58.0 + wear * 34.0 + rng.normal(0.0, 10.5, count), 25.0, 112.0)
        temperature = np.clip(
            54.0 + 0.30 * (motor_load - 50.0) + wear * 28.0 + rng.normal(0.0, 6.8, count),
            40.0,
            118.0,
        )
        vibration = np.clip(
            2.1 + wear * 4.9 + 0.03 * np.maximum(temperature - 72.0, 0.0) + rng.normal(0.0, 1.05, count),
            0.7,
            12.2,
        )
        # Pressure can either spike (blockage/surge) or sag (seal leak) during wear
        sign = rng.choice([-1.0, 1.0], size=count, p=[0.32, 0.68])
        pressure = np.clip(
            188.0 + sign * (wear * 38.0) + rng.normal(0.0, 15.0, count),
            125.0,
            280.0,
        )
        return {
            "temperature_c": temperature,
            "vibration_mms": vibration,
            "pressure_bar": pressure,
            "motor_load_pct": motor_load,
            "operating_hours": operating_hours,
        }

    blocks = [
        _sample_regime(n_healthy, wear_mean=0.28, wear_std=0.18),
        _sample_regime(n_transition, wear_mean=0.66, wear_std=0.16),
        _sample_regime(n_stressed, wear_mean=0.96, wear_std=0.16),
    ]

    data = {
        col: np.concatenate([b[col] for b in blocks]) for col in FEATURE_COLUMNS
    }
    df = pd.DataFrame(data)

    # Compute probabilistic failure label with irreducible sensor/process noise
    temp_z = (df["temperature_c"].to_numpy() - 72.0) / 14.0
    vib_z = (df["vibration_mms"].to_numpy() - 4.7) / 2.1
    pres_z = (np.abs(df["pressure_bar"].to_numpy() - 188.0) - 24.0) / 22.0
    load_z = (df["motor_load_pct"].to_numpy() - 76.0) / 16.0
    hours_z = (df["operating_hours"].to_numpy() - 2250.0) / 1150.0

    # Non-linear cross-terms mimic coupled electromechanical fatigue
    logit = (
        -0.55
        + 1.05 * temp_z
        + 1.25 * vib_z
        + 0.58 * pres_z
        + 0.68 * load_z
        + 0.72 * hours_z
        + 0.55 * (temp_z * vib_z)
        - 0.25 * (hours_z ** 2)
        + rng.normal(0.0, 1.15, n_samples)  # irreducible process uncertainty
    )
    prob_failure = 1.0 / (1.0 + np.exp(-logit))
    y = rng.binomial(1, prob_failure).astype(int)

    # Shuffle deterministically
    perm = rng.permutation(n_samples)
    df = df.iloc[perm].reset_index(drop=True)
    y = y[perm]

    metadata = {
        "dataset_name": f"synthetic_hoist_cable_v1 (n={n_samples}, seed={seed})",
        "is_synthetic": True,
        "n_samples": int(n_samples),
        "positive_rate": round(float(np.mean(y)), 4),
        "class_counts": {
            "healthy_0": int(np.sum(y == 0)),
            "failure_risk_1": int(np.sum(y == 1)),
        },
        "features": FEATURE_COLUMNS,
        "disclaimer": (
            "Synthetic demonstration dataset modeled on hoist-cable stress proxies. "
            "Not validated industrial data from Komatsu or NTT DATA."
        ),
    }
    return df, y, metadata


def generate_sensor_stream(
    *,
    count: int = 60,
    shovel_unit: str = "SHOVEL-SIM-01",
    scenario: str = "mixed",
    alert_threshold: float = 70.0,
    seed: int = 42,
    start_time: datetime | None = None,
    interval_minutes: int = 30,
) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """Generate a chronological synthetic telemetry stream and derived threshold alerts."""
    rng = np.random.default_rng(seed)
    if start_time is None:
        start_time = datetime.now(timezone.utc) - timedelta(minutes=interval_minutes * count)

    base_hours = 1400.0 if shovel_unit.endswith("01") else 2150.0
    readings: list[dict[str, Any]] = []
    alerts: list[dict[str, Any]] = []

    for i in range(count):
        t = i / max(count - 1, 1)
        cycle = np.sin(2.0 * np.pi * i / 16.0)

        if scenario == "normal":
            severity = 0.18 + 0.12 * cycle
        elif scenario == "degrading":
            severity = 0.18 + 0.72 * (t ** 1.15) + 0.08 * cycle
        elif scenario == "critical_spike":
            spike = np.exp(-((t - 0.72) ** 2) / 0.018)
            severity = 0.25 + 0.20 * t + 0.65 * spike + 0.06 * cycle
        else:  # mixed
            wave = 0.42 + 0.28 * np.sin(2.0 * np.pi * t * 1.4 - 0.6)
            drift = 0.28 * t
            burst = 0.22 if 0.68 <= t <= 0.80 else 0.0
            severity = wave + drift + burst

        severity = float(np.clip(severity + rng.normal(0.0, 0.06), 0.05, 1.12))

        temperature = float(np.round(np.clip(53.0 + severity * 44.0 + rng.normal(0.0, 2.2), 42.0, 112.0), 1))
        vibration = float(np.round(np.clip(1.9 + severity * 6.8 + rng.normal(0.0, 0.35), 0.8, 11.5), 2))
        pres_drift = severity * 46.0 if (i % 5 != 0) else -severity * 32.0
        pressure = float(np.round(np.clip(186.0 + pres_drift + rng.normal(0.0, 5.5), 130.0, 272.0), 1))
        motor_load = float(np.round(np.clip(52.0 + severity * 46.0 + rng.normal(0.0, 3.0), 32.0, 108.0), 1))
        operating_hours = float(np.round(base_hours + i * 2.4 + rng.uniform(0.0, 0.6), 1))

        risk_score = compute_simulated_risk(
            temperature_c=temperature,
            vibration_mms=vibration,
            pressure_bar=pressure,
            motor_load_pct=motor_load,
            operating_hours=operating_hours,
        )
        health_index = float(np.round(np.clip(100.0 - risk_score * 0.92, 4.0, 99.0), 1))
        status = classify_sensor_status(risk_score, alert_threshold)
        is_alert = risk_score >= alert_threshold
        ts = (start_time + timedelta(minutes=interval_minutes * i)).isoformat()

        reading = {
            "timestamp": ts,
            "shovel_unit": shovel_unit,
            "temperature_c": temperature,
            "vibration_mms": vibration,
            "pressure_bar": pressure,
            "motor_load_pct": motor_load,
            "operating_hours": operating_hours,
            "health_index": health_index,
            "risk_score": risk_score,
            "status": status,
            "is_alert": int(is_alert),
            "is_synthetic": 1,
            "scenario": scenario,
        }
        readings.append(reading)

        if is_alert:
            # Attribute primary contributing parameter
            deviations = {
                "Temperature": (temperature - 78.0) / 16.0,
                "Vibration": (vibration - 5.2) / 2.5,
                "Hydraulic Pressure": (abs(pressure - 188.0) - 32.0) / 25.0,
                "Motor Load": (motor_load - 85.0) / 14.0,
            }
            dominant_param = max(deviations, key=deviations.get)
            param_val = {
                "Temperature": temperature,
                "Vibration": vibration,
                "Hydraulic Pressure": pressure,
                "Motor Load": motor_load,
            }[dominant_param]
            unit_str = {
                "Temperature": "°C",
                "Vibration": "mm/s",
                "Hydraulic Pressure": "bar",
                "Motor Load": "%",
            }[dominant_param]
            sev_label = "critical" if risk_score >= max(alert_threshold + 8.0, 82.0) else "warning"
            alerts.append(
                {
                    "reading_index": i,
                    "timestamp": ts,
                    "shovel_unit": shovel_unit,
                    "severity": sev_label,
                    "parameter": dominant_param,
                    "value": param_val,
                    "threshold": float(alert_threshold),
                    "message": (
                        f"[SIMULATED] {shovel_unit} risk score {risk_score:.1f}% exceeded "
                        f"threshold {alert_threshold:.0f}% (peak driver: {dominant_param} = {param_val}{unit_str})."
                    ),
                }
            )

    return readings, alerts
