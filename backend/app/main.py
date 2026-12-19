"""FastAPI application entrypoint for Q-Pulse | Quantum-Classical Intelligence Platform."""

from __future__ import annotations

import json
import os
import time
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from sklearn.model_selection import train_test_split

from app.config import settings
from app.data.research_content import get_research_payload
from app.database import (
    get_connection,
    init_db,
    row_to_experiment,
    row_to_qurf,
    save_experiment,
    utc_now_iso,
)
from app.ml.classical import (
    run_classical_prediction_pipeline,
    train_and_evaluate_random_forest,
)
from app.ml.dataset import (
    FEATURE_COLUMNS,
    FEATURE_METADATA,
    generate_sensor_stream,
    generate_training_dataset,
)
from app.quantum.engine import (
    get_quantum_runtime_status,
    run_quantum_experiment,
    train_and_evaluate_quantum_kernel_svm,
)
from app.qurf.framework import QURF_DIMENSIONS_META, QURF_PRESETS, evaluate_qurf
from app.schemas import (
    BenchmarkRequest,
    PredictRequest,
    QuantumExperimentRequest,
    QurfEvaluateRequest,
    SensorGenerateRequest,
)


def _insert_sensor_batch(
    readings: list[dict[str, Any]],
    alerts: list[dict[str, Any]],
    replace_existing: bool = False,
) -> tuple[int, int]:
    with get_connection() as conn:
        if replace_existing:
            conn.execute("DELETE FROM alerts;")
            conn.execute("DELETE FROM sensor_readings;")

        inserted_ids: list[int] = []
        for r in readings:
            cur = conn.execute(
                """
                INSERT INTO sensor_readings (
                    timestamp, shovel_unit, temperature_c, vibration_mms, pressure_bar,
                    motor_load_pct, operating_hours, health_index, risk_score,
                    status, is_alert, is_synthetic, scenario
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    r["timestamp"],
                    r["shovel_unit"],
                    r["temperature_c"],
                    r["vibration_mms"],
                    r["pressure_bar"],
                    r["motor_load_pct"],
                    r["operating_hours"],
                    r["health_index"],
                    r["risk_score"],
                    r["status"],
                    r["is_alert"],
                    r["is_synthetic"],
                    r["scenario"],
                ),
            )
            inserted_ids.append(int(cur.lastrowid))

        for a in alerts:
            idx = int(a["reading_index"])
            reading_id = inserted_ids[idx] if 0 <= idx < len(inserted_ids) else None
            conn.execute(
                """
                INSERT INTO alerts (
                    reading_id, timestamp, shovel_unit, severity, parameter,
                    value, threshold, message, acknowledged
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)
                """,
                (
                    reading_id,
                    a["timestamp"],
                    a["shovel_unit"],
                    a["severity"],
                    a["parameter"],
                    a["value"],
                    a["threshold"],
                    a["message"],
                ),
            )
    return len(readings), len(alerts)


def _seed_if_empty() -> None:
    """Populate initial simulated telemetry, baseline runs, Bell-state sim, and Komatsu QURF preset."""
    with get_connection() as conn:
        sensor_count = conn.execute("SELECT COUNT(*) FROM sensor_readings").fetchone()[0]
        exp_count = conn.execute("SELECT COUNT(*) FROM experiments").fetchone()[0]
        qurf_count = conn.execute("SELECT COUNT(*) FROM qurf_evaluations").fetchone()[0]

    if sensor_count == 0:
        half = max(24, settings.initial_sensor_readings // 2)
        readings_1, alerts_1 = generate_sensor_stream(
            count=half,
            shovel_unit="SHOVEL-SIM-01",
            scenario="mixed",
            alert_threshold=settings.default_alert_threshold,
            seed=settings.default_seed,
        )
        readings_2, alerts_2 = generate_sensor_stream(
            count=settings.initial_sensor_readings - half,
            shovel_unit="SHOVEL-SIM-02",
            scenario="degrading",
            alert_threshold=settings.default_alert_threshold,
            seed=settings.default_seed + 17,
        )
        _insert_sensor_batch(readings_1, alerts_1, replace_existing=False)
        _insert_sensor_batch(readings_2, alerts_2, replace_existing=False)

    if exp_count == 0:
        # 1. Seed initial Classical Random Forest Baseline
        rf_res = run_classical_prediction_pipeline(
            reading={
                "temperature_c": 78.5,
                "vibration_mms": 5.4,
                "pressure_bar": 198.0,
                "motor_load_pct": 81.0,
                "operating_hours": 2450.0,
            },
            n_samples=1000,
            n_estimators=150,
            max_depth=10,
            test_size=0.25,
            random_state=settings.default_seed,
        )
        save_experiment(
            name="Initial Classical Baseline (Random Forest)",
            model_type="classical_rf",
            dataset_name=rf_res["dataset"]["dataset_name"],
            status="completed",
            metrics=rf_res["metrics"],
            config=rf_res["model"],
            artifacts={
                "feature_importances": rf_res["feature_importances"],
                "prediction": rf_res["prediction"],
            },
            execution_time_ms=rf_res["metrics"]["training_time_ms"] + rf_res["metrics"]["prediction_time_ms"],
            notes="Seeded baseline run on synthetic hoist-cable dataset (stratified split, leakage-free scaler).",
        )

        # 2. Seed initial Bell-State Simulation (Slide 4)
        bell_res = run_quantum_experiment(
            mode="bell_state",
            shots=1024,
            include_noise=True,
            two_qubit_depolarizing=0.01,
            one_qubit_depolarizing=0.001,
            readout_error=0.025,
            seed=settings.default_seed,
        )
        save_experiment(
            name="Bell-State Entanglement Demo (Ideal vs Noisy Sim)",
            model_type="quantum_bell_state",
            dataset_name="2-qubit |Φ+⟩ circuit (no dataset)",
            status="completed",
            metrics=bell_res["metrics"],
            config={**bell_res["configuration"], "engine": bell_res["runtime"]["engine"]},
            artifacts={"histogram": bell_res["histogram"], "counts": bell_res["counts"]},
            execution_time_ms=bell_res["execution_time_ms"],
            notes="Seeded Slide 4 Bell-state simulation. Simulator only, not real quantum hardware.",
        )

    if qurf_count == 0:
        preset = QURF_PRESETS[0]
        result = evaluate_qurf(
            use_case_name=preset["use_case_name"],
            dimensions=preset["dimensions"],
            summary_notes=preset["summary_notes"],
        )
        with get_connection() as conn:
            conn.execute(
                """
                INSERT INTO qurf_evaluations (
                    use_case_name, created_at, dimensions_json, overall_score,
                    readiness_band, recommendation, strengths_json, weaknesses_json, summary_notes
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    result["use_case_name"],
                    utc_now_iso(),
                    json.dumps(result["dimensions"]),
                    result["overall_score"],
                    result["readiness_band"],
                    result["recommendation"],
                    json.dumps(result["strengths"]),
                    json.dumps(result["weaknesses"]),
                    result["summary_notes"],
                ),
            )


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    _seed_if_empty()
    yield


app = FastAPI(
    title="Q-Pulse | Quantum-Classical Predictive Maintenance API",
    description=(
        "Educational research prototype API integrating simulated electric mining shovel sensors, "
        "classical Random Forest baseline ML, Qiskit Aer simulations / experimental Quantum Kernel Classifier, "
        "and the proposed five-dimensional QURF checklist."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=list(settings.cors_origins),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health_check() -> dict[str, Any]:
    return {
        "status": "ok",
        "service": "Q-Pulse Backend",
        "environment": settings.env,
        "db_path": str(settings.resolved_db_path()),
        "quantum_runtime": get_quantum_runtime_status(),
        "data_notice": "All sensor telemetry and ML datasets are synthetic demonstration data.",
    }


@app.get("/api/dashboard")
def get_dashboard() -> dict[str, Any]:
    with get_connection() as conn:
        total_readings = conn.execute("SELECT COUNT(*) FROM sensor_readings").fetchone()[0]
        active_alerts = conn.execute("SELECT COUNT(*) FROM alerts WHERE acknowledged = 0").fetchone()[0]
        critical_count = conn.execute(
            "SELECT COUNT(*) FROM sensor_readings WHERE status = 'critical'"
        ).fetchone()[0]
        latest_rows = conn.execute(
            """
            SELECT * FROM sensor_readings
            ORDER BY timestamp DESC
            LIMIT 48
            """
        ).fetchall()
        alert_rows = conn.execute(
            """
            SELECT * FROM alerts
            ORDER BY timestamp DESC
            LIMIT 8
            """
        ).fetchall()
        latest_rf = conn.execute(
            """
            SELECT * FROM experiments
            WHERE model_type IN ('classical_rf', 'benchmark_comparison')
            ORDER BY created_at DESC
            LIMIT 1
            """
        ).fetchone()
        latest_q = conn.execute(
            """
            SELECT * FROM experiments
            WHERE model_type IN ('quantum_bell_state', 'quantum_feature_map', 'benchmark_comparison')
            ORDER BY created_at DESC
            LIMIT 1
            """
        ).fetchone()
        latest_qurf = conn.execute(
            "SELECT * FROM qurf_evaluations ORDER BY created_at DESC LIMIT 1"
        ).fetchone()
        total_experiments = conn.execute("SELECT COUNT(*) FROM experiments").fetchone()[0]

    series = [dict(r) for r in reversed(latest_rows)]
    latest_reading = series[-1] if series else None
    avg_health = (
        round(sum(item["health_index"] for item in series) / len(series), 1)
        if series
        else 0.0
    )

    rf_summary = None
    if latest_rf:
        rf_exp = row_to_experiment(latest_rf)
        if rf_exp["model_type"] == "benchmark_comparison":
            m = rf_exp["metrics"].get("classical_rf", {})
        else:
            m = rf_exp["metrics"]
        rf_summary = {
            "status": rf_exp["status"],
            "name": rf_exp["name"],
            "f1_score": m.get("f1_score"),
            "accuracy": m.get("accuracy"),
            "created_at": rf_exp["created_at"],
        }

    q_summary = None
    if latest_q:
        q_exp = row_to_experiment(latest_q)
        q_summary = {
            "status": q_exp["status"],
            "name": q_exp["name"],
            "model_type": q_exp["model_type"],
            "runtime_label": get_quantum_runtime_status()["label"],
            "created_at": q_exp["created_at"],
        }

    qurf_summary = row_to_qurf(latest_qurf) if latest_qurf else None

    return {
        "kpis": {
            "total_sensor_readings": total_readings,
            "current_equipment_risk": latest_reading["risk_score"] if latest_reading else 0.0,
            "current_equipment_status": latest_reading["status"] if latest_reading else "normal",
            "avg_health_index": avg_health,
            "active_alerts": active_alerts,
            "critical_readings": critical_count,
            "total_experiments": total_experiments,
            "classical_ml": rf_summary,
            "quantum_experiment": q_summary,
            "qurf_readiness": (
                {
                    "overall_score": qurf_summary["overall_score"],
                    "readiness_band": qurf_summary["readiness_band"],
                    "recommendation": qurf_summary["recommendation"],
                    "use_case_name": qurf_summary["use_case_name"],
                }
                if qurf_summary
                else None
            ),
        },
        "trends": series,
        "recent_alerts": [dict(a) for a in alert_rows],
        "quantum_runtime": get_quantum_runtime_status(),
        "data_notice": "Simulated electric shovel telemetry — not real Komatsu equipment data.",
    }


@app.get("/api/sensors")
def get_sensors(
    unit: str | None = Query(default=None),
    limit: int = Query(default=120, ge=10, le=500),
    threshold: float = Query(default=70.0, ge=30.0, le=95.0),
) -> dict[str, Any]:
    with get_connection() as conn:
        unit_rows = conn.execute(
            "SELECT DISTINCT shovel_unit FROM sensor_readings ORDER BY shovel_unit ASC"
        ).fetchall()
        units = [r["shovel_unit"] for r in unit_rows]

        if unit and unit != "ALL":
            rows = conn.execute(
                """
                SELECT * FROM sensor_readings
                WHERE shovel_unit = ?
                ORDER BY timestamp DESC
                LIMIT ?
                """,
                (unit, limit),
            ).fetchall()
            alert_rows = conn.execute(
                """
                SELECT * FROM alerts
                WHERE shovel_unit = ?
                ORDER BY timestamp DESC
                LIMIT 40
                """,
                (unit,),
            ).fetchall()
        else:
            rows = conn.execute(
                """
                SELECT * FROM sensor_readings
                ORDER BY timestamp DESC
                LIMIT ?
                """,
                (limit,),
            ).fetchall()
            alert_rows = conn.execute(
                "SELECT * FROM alerts ORDER BY timestamp DESC LIMIT 40"
            ).fetchall()

    readings = [dict(r) for r in reversed(rows)]
    # Dynamically reflect the user-configured alert threshold for visual inspection
    exceeded_count = 0
    for r in readings:
        exceeds = r["risk_score"] >= threshold
        r["exceeds_active_threshold"] = exceeds
        if exceeds:
            exceeded_count += 1

    latest = readings[-1] if readings else None
    summary = {
        "count": len(readings),
        "exceeding_threshold": exceeded_count,
        "active_threshold": threshold,
        "avg_temperature_c": round(sum(r["temperature_c"] for r in readings) / len(readings), 1) if readings else 0.0,
        "avg_vibration_mms": round(sum(r["vibration_mms"] for r in readings) / len(readings), 2) if readings else 0.0,
        "avg_pressure_bar": round(sum(r["pressure_bar"] for r in readings) / len(readings), 1) if readings else 0.0,
        "avg_motor_load_pct": round(sum(r["motor_load_pct"] for r in readings) / len(readings), 1) if readings else 0.0,
        "max_operating_hours": round(max(r["operating_hours"] for r in readings), 1) if readings else 0.0,
        "avg_health_index": round(sum(r["health_index"] for r in readings) / len(readings), 1) if readings else 0.0,
        "latest_reading": latest,
    }

    return {
        "units": units,
        "selected_unit": unit or "ALL",
        "sensor_metadata": FEATURE_METADATA,
        "summary": summary,
        "readings": readings,
        "alerts": [dict(a) for a in alert_rows],
        "disclaimer": (
            "Simulated sensor telemetry inspired by electric mining shovel hoist-cable monitoring. "
            "Not real Komatsu equipment data."
        ),
    }


@app.post("/api/sensors/generate")
def generate_sensors(payload: SensorGenerateRequest) -> dict[str, Any]:
    readings, alerts = generate_sensor_stream(
        count=payload.count,
        shovel_unit=payload.shovel_unit,
        scenario=payload.scenario,
        alert_threshold=payload.alert_threshold,
        seed=payload.seed,
    )
    inserted, alert_count = _insert_sensor_batch(
        readings, alerts, replace_existing=payload.replace_existing
    )
    return {
        "status": "generated",
        "shovel_unit": payload.shovel_unit,
        "scenario": payload.scenario,
        "inserted_readings": inserted,
        "generated_alerts": alert_count,
        "alert_threshold": payload.alert_threshold,
        "seed": payload.seed,
        "is_synthetic": True,
        "message": (
            f"Generated {inserted} simulated readings for {payload.shovel_unit} "
            f"({payload.scenario} scenario) with {alert_count} threshold alerts."
        ),
    }


@app.post("/api/sensors/alerts/{alert_id}/acknowledge")
def acknowledge_alert(alert_id: int) -> dict[str, Any]:
    with get_connection() as conn:
        row = conn.execute("SELECT * FROM alerts WHERE id = ?", (alert_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail=f"Alert {alert_id} not found.")
        new_val = 0 if row["acknowledged"] else 1
        conn.execute("UPDATE alerts SET acknowledged = ? WHERE id = ?", (new_val, alert_id))
        updated = conn.execute("SELECT * FROM alerts WHERE id = ?", (alert_id,)).fetchone()
    return {"alert": dict(updated)}


@app.post("/api/predict")
def predict_maintenance(payload: PredictRequest) -> dict[str, Any]:
    try:
        result = run_classical_prediction_pipeline(
            reading=payload.reading.model_dump(),
            n_samples=payload.n_samples,
            n_estimators=payload.n_estimators,
            max_depth=payload.max_depth,
            test_size=payload.test_size,
            random_state=payload.random_state,
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Prediction pipeline error: {exc}") from exc

    saved_exp = None
    if payload.save_experiment:
        name = (payload.experiment_name or "").strip() or (
            f"Random Forest Risk Run (n={payload.n_samples}, trees={payload.n_estimators})"
        )
        saved_exp = save_experiment(
            name=name,
            model_type="classical_rf",
            dataset_name=result["dataset"]["dataset_name"],
            status="completed",
            metrics=result["metrics"],
            config=result["model"],
            artifacts={
                "feature_importances": result["feature_importances"],
                "prediction": result["prediction"],
            },
            execution_time_ms=result["metrics"]["training_time_ms"] + result["metrics"]["prediction_time_ms"],
            notes=result["disclaimer"],
        )

    return {**result, "saved_experiment": saved_exp}


@app.post("/api/quantum/experiment")
def run_quantum_endpoint(payload: QuantumExperimentRequest) -> dict[str, Any]:
    try:
        result = run_quantum_experiment(
            mode=payload.mode,
            shots=payload.shots,
            include_noise=payload.include_noise,
            two_qubit_depolarizing=payload.two_qubit_depolarizing,
            one_qubit_depolarizing=payload.one_qubit_depolarizing,
            readout_error=payload.readout_error,
            seed=payload.seed,
            n_qubits=payload.n_qubits,
            reps=payload.reps,
            entanglement=payload.entanglement,
            sensor_sample=payload.sensor_sample.model_dump(),
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Quantum simulation failed: {exc}") from exc

    saved_exp = None
    if payload.save_experiment:
        default_name = (
            f"Bell-State Demo ({payload.shots} shots{' + noise' if payload.include_noise else ''})"
            if payload.mode == "bell_state"
            else f"{payload.n_qubits}-Qubit Feature Map (reps={payload.reps}, {payload.entanglement})"
        )
        name = (payload.experiment_name or "").strip() or default_name
        model_type = "quantum_bell_state" if payload.mode == "bell_state" else "quantum_feature_map"
        dataset_label = (
            "2-qubit |Φ+⟩ circuit (no dataset)"
            if payload.mode == "bell_state"
            else f"Single synthetic sensor vector ({payload.n_qubits} features)"
        )
        saved_exp = save_experiment(
            name=name,
            model_type=model_type,
            dataset_name=dataset_label,
            status=result["status"],
            metrics=result["metrics"],
            config={**result["configuration"], "engine": result["runtime"]["engine"]},
            artifacts={
                "histogram": result["histogram"],
                "counts": result["counts"],
            },
            execution_time_ms=result["execution_time_ms"],
            notes=result["disclaimer"],
        )

    return {**result, "saved_experiment": saved_exp}


@app.post("/api/benchmark")
def run_benchmark(payload: BenchmarkRequest) -> dict[str, Any]:
    """Run a fair head-to-head comparison on identical dataset, split, and evaluation metrics."""
    try:
        t_start = time.perf_counter()
        df, y, dataset_meta = generate_training_dataset(
            n_samples=payload.n_samples,
            seed=payload.random_state,
        )
        X_raw = df[FEATURE_COLUMNS].to_numpy(dtype=float)

        # Single stratified split shared identically by BOTH models
        X_train_raw, X_test_raw, y_train, y_test = train_test_split(
            X_raw,
            y,
            test_size=payload.test_size,
            random_state=payload.random_state,
            stratify=y,
        )

        # Classical baseline: Random Forest
        _, _, rf_metrics, rf_importances = train_and_evaluate_random_forest(
            X_train_raw=X_train_raw,
            X_test_raw=X_test_raw,
            y_train=y_train,
            y_test=y_test,
            n_estimators=payload.rf_estimators,
            max_depth=payload.rf_max_depth,
            random_state=payload.random_state,
        )

        # Experimental Quantum Kernel Classifier (SVC with statevector fidelity kernel)
        q_metrics, q_info = train_and_evaluate_quantum_kernel_svm(
            X_train_raw=X_train_raw,
            X_test_raw=X_test_raw,
            y_train=y_train,
            y_test=y_test,
            n_qubits=payload.q_qubits,
            reps=payload.q_reps,
            svm_c=payload.q_svm_c,
        )
        total_ms = (time.perf_counter() - t_start) * 1000.0

        f1_diff = round(q_metrics["f1_score"] - rf_metrics["f1_score"], 4)
        acc_diff = round(q_metrics["accuracy"] - rf_metrics["accuracy"], 4)

        if f1_diff > 0.01:
            winner = "quantum_kernel"
            verdict = (
                f"On this small synthetic split (n={payload.n_samples}), the experimental Quantum Kernel Classifier "
                f"edged ahead by +{f1_diff:.4f} F1 ({acc_diff:+.4f} accuracy), but required "
                f"{q_metrics['training_time_ms'] / max(rf_metrics['training_time_ms'], 0.1):.1f}× the classical training time. "
                "This small-sample simulator result does NOT establish quantum advantage."
            )
        elif f1_diff < -0.01:
            winner = "classical_rf"
            verdict = (
                f"The classical Random Forest baseline outperformed the experimental Quantum Kernel Classifier "
                f"by {abs(f1_diff):.4f} F1 ({abs(acc_diff):.4f} accuracy) and trained significantly faster. "
                "This illustrates why quantum models must be tested against strong classical baselines."
            )
        else:
            winner = "tie"
            verdict = (
                f"Both models achieved comparable F1 scores (Δ={f1_diff:+.4f}, accuracy Δ={acc_diff:+.4f}) on this synthetic split, "
                "with Random Forest offering lower compute overhead and established production maturity."
            )

        required_message = (
            "Quantum computing is an experimental approach in this prototype. "
            "Performance advantage must be demonstrated against strong classical baselines."
        )

        result: dict[str, Any] = {
            "dataset": {
                **dataset_meta,
                "train_samples": int(len(X_train_raw)),
                "test_samples": int(len(X_test_raw)),
                "test_size": payload.test_size,
                "random_state": payload.random_state,
                "split_guarantee": "Identical stratified train/test split and test labels passed to both models.",
            },
            "classical": {
                "name": "Random Forest Classifier",
                "library": "scikit-learn",
                "n_estimators": payload.rf_estimators,
                "max_depth": payload.rf_max_depth,
                "features_used": FEATURE_COLUMNS,
                "metrics": rf_metrics,
                "feature_importances": rf_importances,
            },
            "quantum": {
                **q_info,
                "metrics": q_metrics,
            },
            "comparison": {
                "winner_by_f1": winner,
                "f1_delta_q_minus_c": f1_diff,
                "accuracy_delta_q_minus_c": acc_diff,
                "precision_delta_q_minus_c": round(q_metrics["precision"] - rf_metrics["precision"], 4),
                "recall_delta_q_minus_c": round(q_metrics["recall"] - rf_metrics["recall"], 4),
                "train_time_ratio_q_over_c": round(
                    q_metrics["training_time_ms"] / max(rf_metrics["training_time_ms"], 0.01), 2
                ),
                "verdict": verdict,
                "notice": required_message,
            },
            "execution_time_ms": round(total_ms, 3),
        }

        saved_exp = None
        if payload.save_experiment:
            name = (payload.experiment_name or "").strip() or (
                f"Benchmark: RF vs QSVM (n={payload.n_samples}, {payload.q_qubits}q)"
            )
            saved_exp = save_experiment(
                name=name,
                model_type="benchmark_comparison",
                dataset_name=dataset_meta["dataset_name"],
                status="completed",
                metrics={
                    "classical_rf": rf_metrics,
                    "quantum_kernel": q_metrics,
                    "f1_delta_q_minus_c": f1_diff,
                    "winner_by_f1": winner,
                },
                config={
                    "rf_estimators": payload.rf_estimators,
                    "rf_max_depth": payload.rf_max_depth,
                    "q_qubits": payload.q_qubits,
                    "q_reps": payload.q_reps,
                    "q_svm_c": payload.q_svm_c,
                    "test_size": payload.test_size,
                    "random_state": payload.random_state,
                    "engine": q_info["runtime"]["engine"],
                },
                artifacts={
                    "verdict": verdict,
                    "comparison": result["comparison"],
                },
                execution_time_ms=total_ms,
                notes=required_message,
            )

        return {**result, "saved_experiment": saved_exp}
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Benchmark execution failed: {exc}") from exc


@app.post("/api/qurf/evaluate")
def evaluate_qurf_endpoint(payload: QurfEvaluateRequest) -> dict[str, Any]:
    result = evaluate_qurf(
        use_case_name=payload.use_case_name,
        dimensions=[d.model_dump() for d in payload.dimensions],
        summary_notes=payload.summary_notes,
    )
    saved_record = None
    if payload.save_evaluation:
        created_at = utc_now_iso()
        with get_connection() as conn:
            cur = conn.execute(
                """
                INSERT INTO qurf_evaluations (
                    use_case_name, created_at, dimensions_json, overall_score,
                    readiness_band, recommendation, strengths_json, weaknesses_json, summary_notes
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    result["use_case_name"],
                    created_at,
                    json.dumps(result["dimensions"]),
                    result["overall_score"],
                    result["readiness_band"],
                    result["recommendation"],
                    json.dumps(result["strengths"]),
                    json.dumps(result["weaknesses"]),
                    result["summary_notes"],
                ),
            )
            row = conn.execute(
                "SELECT * FROM qurf_evaluations WHERE id = ?", (cur.lastrowid,)
            ).fetchone()
            saved_record = row_to_qurf(row)
    return {**result, "saved_evaluation": saved_record}


@app.get("/api/qurf/evaluations")
def list_qurf_evaluations() -> dict[str, Any]:
    with get_connection() as conn:
        rows = conn.execute(
            "SELECT * FROM qurf_evaluations ORDER BY created_at DESC LIMIT 50"
        ).fetchall()
    return {
        "dimensions_meta": QURF_DIMENSIONS_META,
        "presets": QURF_PRESETS,
        "evaluations": [row_to_qurf(r) for r in rows],
        "disclaimer": (
            "QURF is a proposed research checklist developed for this project, "
            "not an established industry standard."
        ),
    }


@app.get("/api/experiments")
def list_experiments(
    model_type: str | None = Query(default=None),
    status: str | None = Query(default=None),
    limit: int = Query(default=100, ge=1, le=500),
) -> dict[str, Any]:
    clauses: list[str] = []
    params: list[Any] = []
    if model_type and model_type != "ALL":
        clauses.append("model_type = ?")
        params.append(model_type)
    if status and status != "ALL":
        clauses.append("status = ?")
        params.append(status)

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    params.append(limit)
    with get_connection() as conn:
        rows = conn.execute(
            f"SELECT * FROM experiments {where_sql} ORDER BY created_at DESC LIMIT ?",
            tuple(params),
        ).fetchall()
        counts_rows = conn.execute(
            "SELECT model_type, COUNT(*) AS cnt FROM experiments GROUP BY model_type"
        ).fetchall()

    counts = {r["model_type"]: int(r["cnt"]) for r in counts_rows}
    return {
        "total": sum(counts.values()),
        "counts_by_type": counts,
        "experiments": [row_to_experiment(r) for r in rows],
    }


@app.get("/api/experiments/{experiment_id}")
def get_experiment_detail(experiment_id: int) -> dict[str, Any]:
    with get_connection() as conn:
        row = conn.execute("SELECT * FROM experiments WHERE id = ?", (experiment_id,)).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail=f"Experiment {experiment_id} not found.")
    return {"experiment": row_to_experiment(row)}


@app.get("/api/research")
def get_research() -> dict[str, Any]:
    return get_research_payload()


# --- Optional Static SPA Serving (single-container production deployments) ---
def _resolve_static_dir() -> Path | None:
    env_dir = os.getenv("QPULSE_STATIC_DIR", "").strip()
    candidates = [
        Path(env_dir) if env_dir else None,
        Path(__file__).resolve().parent.parent / "static",
    ]
    for candidate in candidates:
        if candidate and (candidate / "index.html").is_file():
            return candidate
    return None


_STATIC_DIR = _resolve_static_dir()
if _STATIC_DIR is not None:
    _assets_dir = _STATIC_DIR / "assets"
    if _assets_dir.is_dir():
        app.mount("/assets", StaticFiles(directory=str(_assets_dir)), name="assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    def serve_spa(full_path: str):
        if full_path.startswith("api/") or full_path in {"api", "docs", "redoc", "openapi.json"}:
            raise HTTPException(status_code=404, detail="Not found")
        static_root = _STATIC_DIR.resolve()
        target = (static_root / full_path).resolve()
        if full_path and target.is_relative_to(static_root) and target.is_file():
            return FileResponse(str(target))
        return FileResponse(str(static_root / "index.html"))

