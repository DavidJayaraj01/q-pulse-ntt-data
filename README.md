# Q-Pulse | Quantum-Classical Intelligence Platform

An enterprise-grade educational research prototype built for the **NTT DATA AI Researcher** assignment, demonstrating how **industrial sensor monitoring**, **classical machine learning (Random Forest)**, **experimental quantum computing (Qiskit Aer + Quantum Kernel Classifier)**, and the proposed **Quantum Use-Case Readiness Framework (QURF)** integrate into one reproducible evaluation workflow.

> **Transparency & Research Ethics Notice**
> - **Simulated Telemetry:** All mining-shovel readings and predictive-maintenance training datasets are **100% synthetic demonstration data** generated in Python. They are **not** real Komatsu, NTT DATA, or mine-site telemetry.
> - **Local Quantum Simulation:** All quantum circuits execute locally via **Qiskit Aer** (classical simulation), **not** physical quantum hardware.
> - **Bell State vs. QML:** The Bell-state demo (`|Φ⁺⟩`) illustrates superposition, entanglement, and noise—it is **not** a predictive machine-learning model. Supervised quantum ML is tested separately as an experimental **Quantum Kernel Classifier (QSVM)** on the exact same train/test split as Random Forest.
> - **No Quantum-Advantage Claim:** Performance advantage must be demonstrated against strong classical baselines.
> - **QURF Disclaimer:** The five-dimensional **Quantum Use-Case Readiness Framework (QURF)** is a proposed research checklist created for this assignment, **not** an established industry standard.
> - **Komatsu Case Study:** Company-reported PoC figures (*up to 7 days advance warning*, *up to one-third potential cost reduction*) are labeled explicitly as **company-reported**, not independently verified results from this prototype.

---

## Key Modules (8 Interactive Views)

1. **Overview** — 5 KPI cards (readings, risk, classical ML, quantum status, QURF readiness), health/risk trends, temperature/vibration/pressure charts, and recent threshold alerts.
2. **Sensor Monitoring** — Simulated electric mining shovel hoist-cable monitor with 5 sensors (temperature, vibration, pressure, motor load, operating hours), unit & scenario generator (`normal`, `degrading`, `critical_spike`, `mixed`), configurable alert threshold slider, equipment health indicator, alert acknowledgement, and live readings table.
3. **Predictive Maintenance** — Leakage-free scikit-learn **Random Forest** baseline (`StandardScaler` fit strictly on `X_train`), interactive failure-risk predictor, maintenance recommendations, accuracy/precision/recall/F1/ROC-AUC, confusion matrix, and Gini feature importances.
4. **Model Benchmarking** — Fair head-to-head comparison between **Random Forest** and an experimental **Qiskit Quantum Kernel Classifier (QSVM)** using the **identical dataset, stratified train/test split, and evaluation metrics**, including side-by-side confusion matrices, execution-time charts, and an honest automated verdict.
5. **Quantum Experiment** — Interactive **Bell-State Demo** (ideal vs illustrative noisy Aer simulation with depolarizing & readout noise) and **Parameterized Sensor Quantum Feature Map** (`H`, `Ry(θ)`, `Rz(φ)`, `CNOT`, ZZ-phase layers), SVG circuit diagram, raw Qiskit ASCII diagram, measurement histogram, and ⟨Z⟩ expectation values.
6. **QURF Evaluation** — Five-dimension interactive readiness checklist (1–5 ratings + written justifications), Komatsu/ERP/Battery presets, live Recharts radar chart, strengths/weaknesses analysis, rule-based decision recommendation, and SQLite persistence.
7. **Research Insights** — 7-stage methodology, evidence taxonomy (`ESTABLISHED`, `ROADMAP`, `EXPERIMENTAL`, `COMPANY-REPORTED`, `CONTESTED`), quantum fundamentals, industry hardware table (Google Willow, IBM Nighthawk/Loon/Starling, Quantinuum Helios, IonQ, Microsoft Majorana 2 + Legg critique), applications & NIST PQC timeline, limitations, and the **NTT DATA + Kipu Quantum + Komatsu** case study with primary source link.
8. **Experiment History** — SQLite-backed archive of all baseline trainings, quantum simulations, and benchmark runs with search, filtering by model type, and a JSON detail inspector modal.

---

## Project Structure

```text
NTT Data/
├── backend/
│   ├── app/
│   │   ├── config.py             # Environment-variable settings
│   │   ├── database.py           # SQLite schema & CRUD helpers
│   │   ├── main.py               # FastAPI app & REST endpoints
│   │   ├── schemas.py            # Pydantic v2 request/response validation
│   │   ├── data/
│   │   │   └── research_content.py
│   │   ├── ml/
│   │   │   ├── dataset.py        # Synthetic sensor stream & training dataset
│   │   │   └── classical.py      # Random Forest baseline (leakage-free)
│   │   ├── quantum/
│   │   │   └── engine.py         # Qiskit/Aer Bell state, feature map & QSVM
│   │   └── qurf/
│   │       └── framework.py      # 5-dimension QURF checklist & presets
│   ├── data/                     # SQLite database file (qpulse.db, auto-created)
│   ├── .env.example
│   ├── requirements.txt
│   └── tests_verify.py           # End-to-end API/ML/Qiskit/SQLite verifier
├── frontend/
│   ├── src/
│   │   ├── components/           # Layout, Badge, MetricCard, CircuitDiagram, ConfusionMatrix
│   │   ├── lib/api.ts            # Typed REST API client
│   │   ├── pages/                # All 8 dashboard views
│   │   ├── types/api.ts
│   │   ├── App.tsx
│   │   ├── index.css
│   │   └── main.tsx
│   ├── .env.example
│   ├── package.json
│   ├── tailwind.config.js
│   ├── tsconfig.json
│   └── vite.config.ts
├── docs/API.md                   # Complete REST API reference
├── start-backend.ps1
├── start-frontend.ps1
└── README.md
```

---

## Prerequisites

- **Python** 3.10+
- **Node.js** 18+ (tested on Node 22) and `npm`

---

## Installation & Setup

### 1. Backend (FastAPI + Scikit-learn + Qiskit Aer + SQLite)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\pip.exe install -r requirements.txt
Copy-Item .env.example .env
```

*(Note: In this workspace, `backend\.venv` is already created with `qiskit==2.6.3`, `qiskit-aer==0.17.2`, `scikit-learn`, `fastapi`, `pandas`, and `numpy` installed.)*

### 2. Frontend (React + TypeScript + Vite + Tailwind + Recharts)

```powershell
cd frontend
npm install
Copy-Item .env.example .env
```

*(If running behind the Vite dev server proxy on port 5173, leaving `VITE_API_URL` empty also routes `/api/*` automatically to `http://127.0.0.1:8000`.)*

---

## Running Locally

Open **two terminals** from the project root:

**Terminal 1 — Backend API (`http://127.0.0.1:8000`):**
```powershell
.\start-backend.ps1
```
*(Or manually: `cd backend; .\.venv\Scripts\uvicorn.exe app.main:app --reload --host 127.0.0.1 --port 8000`)*

Interactive OpenAPI / Swagger docs are automatically available at:
`http://127.0.0.1:8000/docs`

**Terminal 2 — Frontend Dashboard (`http://localhost:5173`):**
```powershell
.\start-frontend.ps1
```
*(Or manually: `cd frontend; npm run dev`)*

---

## Verification

Run the end-to-end backend test script (uses an isolated temporary SQLite database):

```powershell
cd backend
.\.venv\Scripts\python.exe tests_verify.py
```

Build and type-check the frontend:

```powershell
cd frontend
npm run build
```

---

## Environment Variables

### Backend (`backend/.env`)
| Variable | Default | Description |
| --- | --- | --- |
| `QPULSE_ENV` | `development` | Environment label |
| `QPULSE_HOST` | `127.0.0.1` | Bind host |
| `QPULSE_PORT` | `8000` | Bind port |
| `QPULSE_DB_PATH` | `data/qpulse.db` | SQLite database file path |
| `QPULSE_CORS_ORIGINS` | `http://localhost:5173,...` | Comma-separated allowed origins |
| `QPULSE_DEFAULT_SEED` | `42` | Reproducible seed for initial data & runs |
| `QPULSE_INITIAL_SENSOR_READINGS` | `120` | Initial simulated telemetry records |
| `QPULSE_DEFAULT_ALERT_THRESHOLD` | `70.0` | Default risk-score alert threshold (%) |

### Frontend (`frontend/.env`)
| Variable | Default | Description |
| --- | --- | --- |
| `VITE_API_URL` | `http://127.0.0.1:8000` | Base URL for FastAPI REST endpoints |

---

## Primary Case-Study Reference

NTT DATA, Kipu Quantum & Komatsu Press Release (16 July 2026):  
https://www.nttdata.com/en-be/news/2026/ntt-data-kipu-quantum-and-komatsu-predict-critical-equipment-failures-in-mining-operations
