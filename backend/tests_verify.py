"""End-to-end verification script for Q-Pulse backend API, ML, Qiskit Aer, and SQLite."""

from __future__ import annotations

import json
import os
import tempfile
from pathlib import Path

# Point tests at an isolated temporary database so the workspace DB stays pristine
_tmp_dir = tempfile.TemporaryDirectory()
os.environ["QPULSE_DB_PATH"] = str(Path(_tmp_dir.name) / "test_qpulse.db")

from fastapi.testclient import TestClient  # noqa: E402
from app.main import app  # noqa: E402


def main() -> None:
    with TestClient(app) as client:
        # 1. Health & Qiskit runtime
        r = client.get("/api/health")
        assert r.status_code == 200, r.text
        health = r.json()
        print("HEALTH:", json.dumps(health["quantum_runtime"], indent=2))
        assert health["quantum_runtime"]["qiskit_available"] is True
        assert health["quantum_runtime"]["aer_available"] is True
        assert health["quantum_runtime"]["is_real_hardware"] is False

        # 2. Dashboard
        r = client.get("/api/dashboard")
        assert r.status_code == 200, r.text
        dash = r.json()
        print("DASHBOARD KPIs:", dash["kpis"]["total_sensor_readings"], "readings,", dash["kpis"]["active_alerts"], "alerts")
        assert dash["kpis"]["total_sensor_readings"] > 0
        assert len(dash["trends"]) > 0

        # 3. Sensors GET & POST generate & acknowledge
        r = client.get("/api/sensors?limit=50&threshold=65")
        assert r.status_code == 200, r.text
        sensors = r.json()
        assert len(sensors["readings"]) > 0

        r = client.post(
            "/api/sensors/generate",
            json={
                "count": 25,
                "shovel_unit": "SHOVEL-SIM-03",
                "scenario": "critical_spike",
                "alert_threshold": 68.0,
                "seed": 99,
                "replace_existing": False,
            },
        )
        assert r.status_code == 200, r.text
        print("SENSORS GENERATE:", r.json()["message"])

        # 4. Classical Random Forest prediction
        r = client.post(
            "/api/predict",
            json={
                "reading": {
                    "temperature_c": 88.0,
                    "vibration_mms": 7.2,
                    "pressure_bar": 236.0,
                    "motor_load_pct": 94.0,
                    "operating_hours": 3600.0,
                },
                "n_samples": 600,
                "n_estimators": 100,
                "max_depth": 10,
                "test_size": 0.25,
                "random_state": 42,
                "save_experiment": True,
            },
        )
        assert r.status_code == 200, r.text
        pred = r.json()
        print(
            "PREDICT RF:",
            "risk=", pred["prediction"]["risk_score"],
            "tier=", pred["prediction"]["risk_tier"],
            "acc=", pred["metrics"]["accuracy"],
            "f1=", pred["metrics"]["f1_score"],
            "cm=", pred["metrics"]["confusion_matrix"]["matrix"],
        )

        # 5. Quantum Bell State (Qiskit Aer Ideal vs Noisy)
        r = client.post(
            "/api/quantum/experiment",
            json={
                "mode": "bell_state",
                "shots": 1024,
                "include_noise": True,
                "two_qubit_depolarizing": 0.01,
                "one_qubit_depolarizing": 0.001,
                "readout_error": 0.025,
                "seed": 42,
                "save_experiment": True,
            },
        )
        assert r.status_code == 200, r.text
        bell = r.json()
        print("BELL STATE:", "engine=", bell["runtime"]["engine"], "ideal=", bell["counts"]["ideal"], "noisy=", bell["counts"]["noisy"])
        assert sum(bell["counts"]["ideal"].values()) == 1024
        assert sum(bell["counts"]["noisy"].values()) == 1024

        # 6. Quantum Feature Map (4 qubits)
        r = client.post(
            "/api/quantum/experiment",
            json={
                "mode": "feature_map",
                "shots": 512,
                "include_noise": True,
                "n_qubits": 4,
                "reps": 1,
                "entanglement": "ring",
                "seed": 42,
                "save_experiment": True,
            },
        )
        assert r.status_code == 200, r.text
        fmap = r.json()
        print("FEATURE MAP:", "dim=", fmap["metrics"]["hilbert_space_dim"], "states=", fmap["metrics"]["unique_states_measured_ideal"], "time_ms=", fmap["execution_time_ms"])

        # 7. Head-to-head Benchmark (RF vs QSVM on identical split)
        r = client.post(
            "/api/benchmark",
            json={
                "n_samples": 240,
                "test_size": 0.25,
                "random_state": 42,
                "rf_estimators": 150,
                "rf_max_depth": 10,
                "q_qubits": 4,
                "q_reps": 1,
                "q_svm_c": 1.0,
                "save_experiment": True,
            },
        )
        assert r.status_code == 200, r.text
        bm = r.json()
        print(
            "BENCHMARK:",
            "RF F1=", bm["classical"]["metrics"]["f1_score"],
            "RF Acc=", bm["classical"]["metrics"]["accuracy"],
            "RF ms=", bm["classical"]["metrics"]["training_time_ms"],
            "| QSVM F1=", bm["quantum"]["metrics"]["f1_score"],
            "QSVM Acc=", bm["quantum"]["metrics"]["accuracy"],
            "QSVM ms=", bm["quantum"]["metrics"]["training_time_ms"],
            "| winner=", bm["comparison"]["winner_by_f1"],
        )

        # 8. QURF evaluate + list
        r = client.post(
            "/api/qurf/evaluate",
            json={
                "use_case_name": "Verification Test Case",
                "dimensions": [
                    {"key": "problem_suitability", "label": "Problem Suitability", "score": 4, "justification": "Non-linear coupling."},
                    {"key": "data_suitability", "label": "Data Suitability", "score": 3, "justification": "Aggregated features."},
                    {"key": "hardware_readiness", "label": "Hardware Readiness", "score": 2, "justification": "NISQ noise."},
                    {"key": "performance_validation", "label": "Performance Validation", "score": 2, "justification": "No classical beat yet."},
                    {"key": "business_value", "label": "Business Value", "score": 4, "justification": "High downtime cost."},
                ],
                "summary_notes": "Smoke test evaluation.",
                "save_evaluation": True,
            },
        )
        assert r.status_code == 200, r.text
        qurf = r.json()
        print("QURF:", qurf["overall_score"], "->", qurf["recommendation"])

        r = client.get("/api/qurf/evaluations")
        assert r.status_code == 200 and len(r.json()["evaluations"]) >= 2

        # 9. Experiments history
        r = client.get("/api/experiments")
        assert r.status_code == 200, r.text
        hist = r.json()
        print("EXPERIMENTS STORED:", hist["total"], hist["counts_by_type"])
        assert hist["total"] >= 5

        # 10. Research insights
        r = client.get("/api/research")
        assert r.status_code == 200, r.text
        res = r.json()
        assert "nttdata.com/en-be/news/2026/ntt-data-kipu-quantum-and-komatsu" in res["case_study"]["source_url"]
        print("RESEARCH:", len(res["industry_developments"]), "vendors,", len(res["references"]), "references")

        # 11. Validation error handling check
        r = client.post("/api/quantum/experiment", json={"mode": "bell_state", "shots": 10})
        assert r.status_code == 422

    print("ALL BACKEND TESTS PASSED!")


if __name__ == "__main__":
    main()
