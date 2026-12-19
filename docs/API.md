# Q-Pulse REST API Documentation

Base URL: `http://127.0.0.1:8000`  
Interactive Swagger UI: `http://127.0.0.1:8000/docs`  
ReDoc: `http://127.0.0.1:8000/redoc`

All endpoints validate inputs via Pydantic v2 and return HTTP `422` for out-of-range parameters or HTTP `404` / `500` with structured `{ "detail": "..." }` messages on errors.

---

## `GET /api/health`
Returns service health, active SQLite database path, and Qiskit / Qiskit Aer runtime status (`is_real_hardware` is always `false`).

## `GET /api/dashboard`
Returns aggregated KPIs (`total_sensor_readings`, `current_equipment_risk`, `classical_ml`, `quantum_experiment`, `qurf_readiness`), the latest 48 simulated readings for trend charts, and recent threshold alerts.

## `GET /api/sensors`
Query parameters:
- `unit` (optional, e.g., `SHOVEL-SIM-01`, `SHOVEL-SIM-02`, or `ALL`)
- `limit` (10–500, default `120`)
- `threshold` (30–95, default `70.0`)

Returns available units, sensor threshold metadata, summary statistics, simulated readings (flagged `is_synthetic: 1`), and alerts.

## `POST /api/sensors/generate`
Generates and persists a new synthetic telemetry batch and derived threshold alerts.
```json
{
  "count": 48,
  "shovel_unit": "SHOVEL-SIM-01",
  "scenario": "degrading",
  "alert_threshold": 70.0,
  "seed": 42,
  "replace_existing": false
}
```
Allowed `scenario` values: `"normal"`, `"degrading"`, `"critical_spike"`, `"mixed"`.

## `POST /api/sensors/alerts/{alert_id}/acknowledge`
Toggles the acknowledgement state of a generated alert in SQLite.

## `POST /api/predict`
Trains and evaluates a leakage-free Random Forest classifier (`StandardScaler` fit strictly on `X_train`) on a reproducible synthetic hoist-cable dataset, scores the supplied reading, and optionally persists the run to SQLite.
```json
{
  "reading": {
    "temperature_c": 82.4,
    "vibration_mms": 6.1,
    "pressure_bar": 224.0,
    "motor_load_pct": 87.5,
    "operating_hours": 2980.0
  },
  "n_samples": 1000,
  "n_estimators": 150,
  "max_depth": 10,
  "test_size": 0.25,
  "random_state": 42,
  "save_experiment": true
}
```

## `POST /api/quantum/experiment`
Runs either the Bell-state entanglement demo (`"bell_state"`) or a parameterized sensor feature map (`"feature_map"`) using **Qiskit Aer** ideal and optional illustrative noisy simulators (with automatic fallback notice if Qiskit is absent).
```json
{
  "mode": "bell_state",
  "shots": 1024,
  "include_noise": true,
  "two_qubit_depolarizing": 0.01,
  "one_qubit_depolarizing": 0.001,
  "readout_error": 0.025,
  "seed": 42,
  "save_experiment": true
}
```

## `POST /api/benchmark`
Executes a fair head-to-head comparison between **Random Forest** and an experimental **Quantum Kernel Classifier (SVC with statevector fidelity kernel)** on the exact same dataset, stratified train/test split, and evaluation metrics.
```json
{
  "n_samples": 240,
  "test_size": 0.25,
  "random_state": 42,
  "rf_estimators": 150,
  "rf_max_depth": 10,
  "q_qubits": 4,
  "q_reps": 1,
  "q_svm_c": 1.0,
  "save_experiment": true
}
```

## `GET /api/qurf/evaluations`
Returns the five QURF dimension definitions, built-in presets (including the Komatsu hoist-cable case study), and saved SQLite evaluations.

## `POST /api/qurf/evaluate`
Scores a five-dimensional QURF assessment (each dimension scored `1`–`5` with written justification), computes overall readiness score, strengths, weaknesses, and one of the four recommendation outcomes (`Continue classical computing`, `Conduct further research`, `Run a quantum proof of concept`, `Consider a hybrid quantum-classical approach`), and persists to SQLite.

## `GET /api/experiments`
Query parameters: `model_type` (`ALL`, `classical_rf`, `quantum_bell_state`, `quantum_feature_map`, `benchmark_comparison`), `status`, `limit`.  
Returns counts by model type and recorded experiment rows.

## `GET /api/experiments/{experiment_id}`
Returns the full stored metrics, configuration, and artifacts JSON for a single experiment.

## `GET /api/research`
Returns structured research insights, the 7-stage methodology, evidence taxonomy, quantum fundamentals, industry landscape, real-world applications & NIST PQC timeline, limitations, NTT DATA–Kipu Quantum–Komatsu case study, and source URLs.
