"""Pydantic schemas for request validation and API responses."""

from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, Field


SensorScenario = Literal["normal", "degrading", "critical_spike", "mixed"]
QuantumMode = Literal["bell_state", "feature_map"]
EntanglementTopology = Literal["linear", "ring"]


class SensorGenerateRequest(BaseModel):
    count: int = Field(default=48, ge=10, le=300)
    shovel_unit: str = Field(default="SHOVEL-SIM-01", min_length=3, max_length=40)
    scenario: SensorScenario = "mixed"
    alert_threshold: float = Field(default=70.0, ge=30.0, le=95.0)
    seed: int = Field(default=42, ge=0, le=999999)
    replace_existing: bool = False


class SensorReadingInput(BaseModel):
    temperature_c: float = Field(default=78.5, ge=10.0, le=160.0)
    vibration_mms: float = Field(default=5.4, ge=0.1, le=25.0)
    pressure_bar: float = Field(default=198.0, ge=40.0, le=350.0)
    motor_load_pct: float = Field(default=81.0, ge=5.0, le=130.0)
    operating_hours: float = Field(default=2450.0, ge=0.0, le=20000.0)


class PredictRequest(BaseModel):
    reading: SensorReadingInput = Field(default_factory=SensorReadingInput)
    n_samples: int = Field(default=1000, ge=200, le=5000)
    n_estimators: int = Field(default=150, ge=20, le=500)
    max_depth: int | None = Field(default=10, ge=2, le=30)
    test_size: float = Field(default=0.25, ge=0.15, le=0.40)
    random_state: int = Field(default=42, ge=0, le=999999)
    experiment_name: str | None = Field(default=None, max_length=120)
    save_experiment: bool = True


class QuantumExperimentRequest(BaseModel):
    mode: QuantumMode = "bell_state"
    shots: int = Field(default=1024, ge=128, le=8192)
    include_noise: bool = True
    two_qubit_depolarizing: float = Field(default=0.01, ge=0.0, le=0.15)
    one_qubit_depolarizing: float = Field(default=0.001, ge=0.0, le=0.05)
    readout_error: float = Field(default=0.025, ge=0.0, le=0.20)
    seed: int = Field(default=42, ge=0, le=999999)
    # Feature-map specific controls
    n_qubits: int = Field(default=4, ge=2, le=5)
    reps: int = Field(default=1, ge=1, le=3)
    entanglement: EntanglementTopology = "linear"
    sensor_sample: SensorReadingInput = Field(default_factory=SensorReadingInput)
    experiment_name: str | None = Field(default=None, max_length=120)
    save_experiment: bool = True


class BenchmarkRequest(BaseModel):
    n_samples: int = Field(default=240, ge=100, le=400)
    test_size: float = Field(default=0.25, ge=0.15, le=0.40)
    random_state: int = Field(default=42, ge=0, le=999999)
    rf_estimators: int = Field(default=150, ge=20, le=400)
    rf_max_depth: int | None = Field(default=10, ge=2, le=30)
    q_qubits: int = Field(default=4, ge=2, le=5)
    q_reps: int = Field(default=1, ge=1, le=2)
    q_svm_c: float = Field(default=1.0, ge=0.1, le=20.0)
    experiment_name: str | None = Field(default=None, max_length=120)
    save_experiment: bool = True


class QurfDimensionInput(BaseModel):
    key: str = Field(..., min_length=2, max_length=50)
    label: str = Field(..., min_length=2, max_length=80)
    score: int = Field(..., ge=1, le=5)
    justification: str = Field(default="", max_length=1200)


class QurfEvaluateRequest(BaseModel):
    use_case_name: str = Field(..., min_length=3, max_length=140)
    dimensions: list[QurfDimensionInput] = Field(..., min_length=5, max_length=5)
    summary_notes: str = Field(default="", max_length=1500)
    save_evaluation: bool = True


class ApiError(BaseModel):
    detail: str
    context: dict[str, Any] | None = None
