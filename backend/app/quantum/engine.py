"""Experimental Qiskit quantum circuits, Aer simulation, and Quantum Kernel Classifier.

HONESTY & TRANSPARENCY GUARANTEE:
- All executions use Qiskit Aer local simulation (or an explicit NumPy statevector fallback
  if Qiskit is absent). No physical quantum hardware is accessed.
- Bell-state entanglement demonstrations are explicitly separated from predictive ML models.
- No quantum-advantage claims are made. The Quantum Kernel Classifier is benchmarked honestly
  against a strong classical Random Forest baseline on the identical dataset and split.
"""

from __future__ import annotations

import time
from typing import Any

import numpy as np
from sklearn.metrics import accuracy_score
from sklearn.preprocessing import MinMaxScaler, StandardScaler
from sklearn.svm import SVC

from app.ml.classical import evaluate_binary_predictions
from app.ml.dataset import FEATURE_COLUMNS, FEATURE_METADATA

try:
    import qiskit
    from qiskit import QuantumCircuit, transpile
    from qiskit.quantum_info import Statevector

    QISKIT_AVAILABLE = True
    QISKIT_VERSION = qiskit.__version__
except Exception as exc:  # pragma: no cover - environment dependent
    QISKIT_AVAILABLE = False
    QISKIT_VERSION = f"unavailable ({exc.__class__.__name__})"

try:
    import qiskit_aer
    from qiskit_aer import AerSimulator
    from qiskit_aer.noise import NoiseModel, ReadoutError, depolarizing_error

    AER_AVAILABLE = True
    AER_VERSION = qiskit_aer.__version__
except Exception as exc:  # pragma: no cover - environment dependent
    AER_AVAILABLE = False
    AER_VERSION = f"unavailable ({exc.__class__.__name__})"


def get_quantum_runtime_status() -> dict[str, Any]:
    if QISKIT_AVAILABLE and AER_AVAILABLE:
        engine = "qiskit-aer"
        label = f"Qiskit {QISKIT_VERSION} + Aer {AER_VERSION} Simulator"
    elif QISKIT_AVAILABLE:
        engine = "qiskit-statevector"
        label = f"Qiskit {QISKIT_VERSION} Statevector Simulator (Aer unavailable)"
    else:
        engine = "numpy-statevector-fallback"
        label = "NumPy Statevector Fallback Simulator (Qiskit unavailable)"
    return {
        "qiskit_available": QISKIT_AVAILABLE,
        "qiskit_version": QISKIT_VERSION,
        "aer_available": AER_AVAILABLE,
        "aer_version": AER_VERSION,
        "engine": engine,
        "label": label,
        "is_real_hardware": False,
        "execution_mode": "Local classical simulation of quantum circuits",
    }


def _build_noise_model(
    *,
    two_qubit_depolarizing: float,
    one_qubit_depolarizing: float,
    readout_error: float,
) -> Any:
    noise_model = NoiseModel()
    if one_qubit_depolarizing > 0:
        err_1q = depolarizing_error(one_qubit_depolarizing, 1)
        noise_model.add_all_qubit_quantum_error(err_1q, ["h", "ry", "rz", "rx", "u", "sx", "x"])
    if two_qubit_depolarizing > 0:
        err_2q = depolarizing_error(two_qubit_depolarizing, 2)
        noise_model.add_all_qubit_quantum_error(err_2q, ["cx"])
    if readout_error > 0:
        ro = ReadoutError(
            [
                [1.0 - readout_error, readout_error],
                [readout_error, 1.0 - readout_error],
            ]
        )
        noise_model.add_all_qubit_readout_error(ro)
    return noise_model


def _counts_to_histogram(
    counts: dict[str, int],
    n_qubits: int,
    shots: int,
    noisy_counts: dict[str, int] | None = None,
) -> list[dict[str, Any]]:
    all_states = sorted(set(counts.keys()) | set((noisy_counts or {}).keys()))
    if n_qubits <= 3:
        expected = [format(i, f"0{n_qubits}b") for i in range(2 ** n_qubits)]
        all_states = sorted(set(all_states) | set(expected))
    elif len(all_states) > 16:
        all_states = sorted(
            all_states,
            key=lambda s: counts.get(s, 0) + (noisy_counts or {}).get(s, 0),
            reverse=True,
        )[:16]
        all_states = sorted(all_states)

    rows = []
    for state in all_states:
        ideal_c = int(counts.get(state, 0))
        entry: dict[str, Any] = {
            "state": state,
            "ideal_count": ideal_c,
            "ideal_pct": round(100.0 * ideal_c / max(shots, 1), 2),
        }
        if noisy_counts is not None:
            noisy_c = int(noisy_counts.get(state, 0))
            entry["noisy_count"] = noisy_c
            entry["noisy_pct"] = round(100.0 * noisy_c / max(shots, 1), 2)
        rows.append(entry)
    return rows


def _numpy_bell_fallback(shots: int, seed: int, include_noise: bool, p2: float, p1: float, ro: float):
    rng = np.random.default_rng(seed)
    probs_ideal = np.array([0.5, 0.0, 0.0, 0.5])
    states = ["00", "01", "10", "11"]
    samples_ideal = rng.choice(states, size=shots, p=probs_ideal)
    ideal_counts = {s: int(np.sum(samples_ideal == s)) for s in states}

    noisy_counts = None
    if include_noise:
        depol = min(0.5, p2 + p1)
        probs_noisy = (1.0 - depol) * probs_ideal + depol * 0.25
        # Symmetric readout error on 2 bits
        m = np.array([[1 - ro, ro], [ro, 1 - ro]])
        ro_mat = np.kron(m, m)
        probs_noisy = ro_mat @ probs_noisy
        probs_noisy = probs_noisy / probs_noisy.sum()
        samples_noisy = rng.choice(states, size=shots, p=probs_noisy)
        noisy_counts = {s: int(np.sum(samples_noisy == s)) for s in states}

    ascii_diagram = (
        "     ┌───┐     ┌─┐   \n"
        "q_0: ┤ H ├──■──┤M├───\n"
        "     └───┘┌─┴─┐└╥┘┌─┐\n"
        "q_1: ─────┤ X ├─╫─┤M├\n"
        "          └───┘ ║ └╥┘\n"
        "c: 2/═══════════╩══╩═\n"
        "                0  1 "
    )
    return ideal_counts, noisy_counts, ascii_diagram


def _build_feature_map_circuit(
    angles: np.ndarray,
    n_qubits: int,
    reps: int,
    entanglement: str,
    add_measurements: bool = False,
) -> tuple[Any, list[dict[str, Any]]]:
    """Construct a ZZ-inspired parameterized angle + entangling quantum feature map."""
    layout_cols: list[dict[str, Any]] = []
    if QISKIT_AVAILABLE:
        qc = QuantumCircuit(n_qubits, n_qubits if add_measurements else 0)
    else:
        qc = None

    for r in range(reps):
        # Hadamard layer
        h_ops = []
        for q in range(n_qubits):
            if qc is not None:
                qc.h(q)
            h_ops.append({"type": "H", "qubit": q, "label": "H"})
        layout_cols.append({"name": f"H-L{r+1}", "ops": h_ops})

        # Single-qubit parameterized encoding: Ry(x_i) followed by Rz(2 * x_i)
        ry_ops = []
        for q in range(n_qubits):
            theta = float(angles[q % len(angles)])
            if qc is not None:
                qc.ry(theta, q)
            ry_ops.append({"type": "RY", "qubit": q, "label": f"Ry({theta:.2f})"})
        layout_cols.append({"name": f"Ry-L{r+1}", "ops": ry_ops})

        rz_ops = []
        for q in range(n_qubits):
            phi = float(angles[q % len(angles)] * (1.25 if r == 0 else 0.75))
            if qc is not None:
                qc.rz(phi, q)
            rz_ops.append({"type": "RZ", "qubit": q, "label": f"Rz({phi:.2f})"})
        layout_cols.append({"name": f"Rz-L{r+1}", "ops": rz_ops})

        # Entangling CNOT layer
        pairs = [(q, q + 1) for q in range(n_qubits - 1)]
        if entanglement == "ring" and n_qubits > 2:
            pairs.append((n_qubits - 1, 0))
        for ctrl, tgt in pairs:
            if qc is not None:
                qc.cx(ctrl, tgt)
            layout_cols.append(
                {
                    "name": f"CX-{ctrl}-{tgt}",
                    "ops": [{"type": "CNOT", "control": ctrl, "target": tgt, "label": "CX"}],
                }
            )

        # ZZ phase interaction encoding pairwise sensor correlations
        zz_ops = []
        for q in range(n_qubits):
            partner = (q + 1) % n_qubits
            gamma = float((np.pi - angles[q % len(angles)]) * (np.pi - angles[partner % len(angles)]) / np.pi)
            if qc is not None:
                qc.rz(gamma * 0.5, partner)
            zz_ops.append({"type": "RZ", "qubit": partner, "label": f"Φ({gamma * 0.5:.2f})"})
        layout_cols.append({"name": f"Int-L{r+1}", "ops": zz_ops})

    if add_measurements:
        m_ops = []
        for q in range(n_qubits):
            if qc is not None:
                qc.measure(q, q)
            m_ops.append({"type": "M", "qubit": q, "cbit": q, "label": "M"})
        layout_cols.append({"name": "Measure", "ops": m_ops})

    return qc, layout_cols


def _numpy_feature_map_statevector(
    angles: np.ndarray,
    n_qubits: int,
    reps: int,
    entanglement: str,
) -> np.ndarray:
    """Exact statevector simulation fallback matching _build_feature_map_circuit gates."""
    dim = 1 << n_qubits
    state = np.zeros(dim, dtype=np.complex128)
    state[0] = 1.0

    def apply_1q(vec: np.ndarray, gate: np.ndarray, q: int) -> np.ndarray:
        step = 1 << q
        out = vec.copy()
        for i in range(0, dim, step * 2):
            for j in range(step):
                a = vec[i + j]
                b = vec[i + j + step]
                out[i + j] = gate[0, 0] * a + gate[0, 1] * b
                out[i + j + step] = gate[1, 0] * a + gate[1, 1] * b
        return out

    def apply_cx(vec: np.ndarray, ctrl: int, tgt: int) -> np.ndarray:
        out = vec.copy()
        ctrl_mask = 1 << ctrl
        tgt_mask = 1 << tgt
        for idx in range(dim):
            if (idx & ctrl_mask) and not (idx & tgt_mask):
                partner = idx | tgt_mask
                out[idx], out[partner] = vec[partner], vec[idx]
        return out

    h_gate = np.array([[1, 1], [1, -1]], dtype=np.complex128) / np.sqrt(2.0)

    for r in range(reps):
        for q in range(n_qubits):
            state = apply_1q(state, h_gate, q)
        for q in range(n_qubits):
            theta = float(angles[q % len(angles)])
            ry = np.array(
                [[np.cos(theta / 2), -np.sin(theta / 2)], [np.sin(theta / 2), np.cos(theta / 2)]],
                dtype=np.complex128,
            )
            state = apply_1q(state, ry, q)
        for q in range(n_qubits):
            phi = float(angles[q % len(angles)] * (1.25 if r == 0 else 0.75))
            rz = np.array([[np.exp(-0.5j * phi), 0], [0, np.exp(0.5j * phi)]], dtype=np.complex128)
            state = apply_1q(state, rz, q)
        pairs = [(q, q + 1) for q in range(n_qubits - 1)]
        if entanglement == "ring" and n_qubits > 2:
            pairs.append((n_qubits - 1, 0))
        for ctrl, tgt in pairs:
            state = apply_cx(state, ctrl, tgt)
        for q in range(n_qubits):
            partner = (q + 1) % n_qubits
            gamma = float((np.pi - angles[q % len(angles)]) * (np.pi - angles[partner % len(angles)]) / np.pi)
            rz = np.array(
                [[np.exp(-0.25j * gamma), 0], [0, np.exp(0.25j * gamma)]],
                dtype=np.complex128,
            )
            state = apply_1q(state, rz, partner)

    return state


def run_quantum_experiment(
    *,
    mode: str = "bell_state",
    shots: int = 1024,
    include_noise: bool = True,
    two_qubit_depolarizing: float = 0.01,
    one_qubit_depolarizing: float = 0.001,
    readout_error: float = 0.025,
    seed: int = 42,
    n_qubits: int = 4,
    reps: int = 1,
    entanglement: str = "linear",
    sensor_sample: dict[str, float] | None = None,
) -> dict[str, Any]:
    """Execute either the Bell-state entanglement demo or a parameterized quantum feature map."""
    t0 = time.perf_counter()
    runtime = get_quantum_runtime_status()

    if mode == "bell_state":
        layout_cols = [
            {"name": "H", "ops": [{"type": "H", "qubit": 0, "label": "H"}]},
            {"name": "CX", "ops": [{"type": "CNOT", "control": 0, "target": 1, "label": "CX"}]},
            {
                "name": "Measure",
                "ops": [
                    {"type": "M", "qubit": 0, "cbit": 0, "label": "M"},
                    {"type": "M", "qubit": 1, "cbit": 1, "label": "M"},
                ],
            },
        ]
        if QISKIT_AVAILABLE and AER_AVAILABLE:
            qc = QuantumCircuit(2, 2)
            qc.h(0)
            qc.cx(0, 1)
            qc.measure([0, 1], [0, 1])

            ideal_sim = AerSimulator(seed_simulator=seed)
            t_qc = transpile(qc, ideal_sim)
            ideal_counts = {str(k): int(v) for k, v in ideal_sim.run(t_qc, shots=shots, seed_simulator=seed).result().get_counts().items()}

            noisy_counts = None
            if include_noise:
                noise_model = _build_noise_model(
                    two_qubit_depolarizing=two_qubit_depolarizing,
                    one_qubit_depolarizing=one_qubit_depolarizing,
                    readout_error=readout_error,
                )
                noisy_sim = AerSimulator(noise_model=noise_model, seed_simulator=seed)
                t_qc_noisy = transpile(qc, noisy_sim)
                noisy_counts = {
                    str(k): int(v)
                    for k, v in noisy_sim.run(t_qc_noisy, shots=shots, seed_simulator=seed).result().get_counts().items()
                }
            ascii_diagram = str(qc.draw(output="text"))
            circuit_depth = int(qc.depth())
            gate_count = {str(k): int(v) for k, v in qc.count_ops().items()}
        elif QISKIT_AVAILABLE:
            qc = QuantumCircuit(2)
            qc.h(0)
            qc.cx(0, 1)
            sv = Statevector.from_instruction(qc)
            probs = sv.probabilities_dict()
            rng = np.random.default_rng(seed)
            states = ["00", "01", "10", "11"]
            p_arr = np.array([probs.get(s, 0.0) for s in states])
            p_arr = p_arr / p_arr.sum()
            ideal_counts = {s: int(np.sum(rng.choice(states, size=shots, p=p_arr) == s)) for s in states}
            noisy_counts = None
            if include_noise:
                _, noisy_counts, _ = _numpy_bell_fallback(
                    shots, seed, True, two_qubit_depolarizing, one_qubit_depolarizing, readout_error
                )
            qc_m = qc.copy()
            qc_m.measure_all()
            ascii_diagram = str(qc_m.draw(output="text"))
            circuit_depth = int(qc_m.depth())
            gate_count = {str(k): int(v) for k, v in qc_m.count_ops().items()}
        else:
            ideal_counts, noisy_counts, ascii_diagram = _numpy_bell_fallback(
                shots, seed, include_noise, two_qubit_depolarizing, one_qubit_depolarizing, readout_error
            )
            circuit_depth = 3
            gate_count = {"h": 1, "cx": 1, "measure": 2}

        elapsed_ms = (time.perf_counter() - t0) * 1000.0
        histogram = _counts_to_histogram(ideal_counts, 2, shots, noisy_counts)
        ideal_corr = (ideal_counts.get("00", 0) + ideal_counts.get("11", 0)) / max(shots, 1)
        noisy_corr = (
            (noisy_counts.get("00", 0) + noisy_counts.get("11", 0)) / max(shots, 1)
            if noisy_counts is not None
            else None
        )

        return {
            "mode": "bell_state",
            "title": "Bell-State Entanglement Demonstration |Φ+⟩ = (|00⟩ + |11⟩)/√2",
            "purpose_note": (
                "Educational entanglement circuit (not a predictive machine-learning model). "
                "Demonstrates superposition (H), two-qubit entanglement (CNOT), and illustrative noise degradation."
            ),
            "status": "completed",
            "runtime": runtime,
            "execution_time_ms": round(elapsed_ms, 3),
            "configuration": {
                "n_qubits": 2,
                "shots": shots,
                "seed": seed,
                "include_noise": include_noise,
                "noise_model": (
                    {
                        "type": "Illustrative (not calibrated to real hardware)",
                        "two_qubit_depolarizing": two_qubit_depolarizing,
                        "one_qubit_depolarizing": one_qubit_depolarizing,
                        "readout_error": readout_error,
                    }
                    if include_noise
                    else None
                ),
                "circuit_depth": circuit_depth,
                "gate_counts": gate_count,
            },
            "circuit": {
                "n_qubits": 2,
                "qubit_labels": ["q₀", "q₁"],
                "columns": layout_cols,
                "ascii_diagram": ascii_diagram,
            },
            "histogram": histogram,
            "counts": {
                "ideal": ideal_counts,
                "noisy": noisy_counts,
            },
            "metrics": {
                "bell_correlation_ideal": round(ideal_corr, 4),
                "bell_correlation_noisy": round(noisy_corr, 4) if noisy_corr is not None else None,
                "error_rate_noisy": round(1.0 - noisy_corr, 4) if noisy_corr is not None else None,
                "entropy_bits_ideal": round(
                    float(
                        -sum(
                            (v / shots) * np.log2(v / shots)
                            for v in ideal_counts.values()
                            if v > 0
                        )
                    ),
                    4,
                ),
            },
            "disclaimer": (
                "SIMULATION, NOT REAL HARDWARE. Results are generated locally via simulator. "
                "Measurements in additional bases (e.g., X/Z Bell bases) are needed to test Bell-inequality violations."
            ),
        }

    # --- Parameterized Quantum Feature-Map Experiment ---
    sample = sensor_sample or {
        "temperature_c": 78.5,
        "vibration_mms": 5.4,
        "pressure_bar": 198.0,
        "motor_load_pct": 81.0,
        "operating_hours": 2450.0,
    }
    encoded_features = []
    angles_list = []
    for col in FEATURE_COLUMNS[:n_qubits]:
        meta = FEATURE_METADATA[col]
        val = float(sample.get(col, meta["normal_range"][0]))
        norm = float(np.clip((val - meta["min"]) / max(meta["max"] - meta["min"], 1e-6), 0.0, 1.0))
        angle = round(norm * float(np.pi), 4)
        angles_list.append(angle)
        encoded_features.append(
            {
                "feature": col,
                "label": meta["label"],
                "raw_value": val,
                "unit": meta["unit"],
                "normalized_0_1": round(norm, 4),
                "rotation_rad": angle,
            }
        )
    angles = np.array(angles_list, dtype=float)

    qc_vis, layout_cols = _build_feature_map_circuit(
        angles=angles,
        n_qubits=n_qubits,
        reps=reps,
        entanglement=entanglement,
        add_measurements=True,
    )

    if QISKIT_AVAILABLE and AER_AVAILABLE:
        ideal_sim = AerSimulator(seed_simulator=seed)
        t_qc = transpile(qc_vis, ideal_sim)
        ideal_counts = {
            str(k): int(v)
            for k, v in ideal_sim.run(t_qc, shots=shots, seed_simulator=seed).result().get_counts().items()
        }
        noisy_counts = None
        if include_noise:
            noise_model = _build_noise_model(
                two_qubit_depolarizing=two_qubit_depolarizing,
                one_qubit_depolarizing=one_qubit_depolarizing,
                readout_error=readout_error,
            )
            noisy_sim = AerSimulator(noise_model=noise_model, seed_simulator=seed)
            t_qc_noisy = transpile(qc_vis, noisy_sim)
            noisy_counts = {
                str(k): int(v)
                for k, v in noisy_sim.run(t_qc_noisy, shots=shots, seed_simulator=seed).result().get_counts().items()
            }
        # Exact statevector for Z expectation values
        qc_sv, _ = _build_feature_map_circuit(angles, n_qubits, reps, entanglement, add_measurements=False)
        sv_probs = np.abs(Statevector.from_instruction(qc_sv).data) ** 2
        ascii_diagram = str(qc_vis.draw(output="text"))
        circuit_depth = int(qc_vis.depth())
        gate_count = {str(k): int(v) for k, v in qc_vis.count_ops().items()}
    elif QISKIT_AVAILABLE:
        qc_sv, _ = _build_feature_map_circuit(angles, n_qubits, reps, entanglement, add_measurements=False)
        sv_probs = np.abs(Statevector.from_instruction(qc_sv).data) ** 2
        rng = np.random.default_rng(seed)
        labels = [format(i, f"0{n_qubits}b") for i in range(1 << n_qubits)]
        chosen = rng.choice(labels, size=shots, p=sv_probs / sv_probs.sum())
        ideal_counts = {s: int(np.sum(chosen == s)) for s in set(chosen)}
        noisy_counts = None
        ascii_diagram = str(qc_vis.draw(output="text"))
        circuit_depth = int(qc_vis.depth())
        gate_count = {str(k): int(v) for k, v in qc_vis.count_ops().items()}
    else:
        sv = _numpy_feature_map_statevector(angles, n_qubits, reps, entanglement)
        sv_probs = np.abs(sv) ** 2
        rng = np.random.default_rng(seed)
        labels = [format(i, f"0{n_qubits}b") for i in range(1 << n_qubits)]
        chosen = rng.choice(labels, size=shots, p=sv_probs / sv_probs.sum())
        ideal_counts = {s: int(np.sum(chosen == s)) for s in set(chosen)}
        noisy_counts = None
        ascii_diagram = f"NumPy fallback circuit: {n_qubits} qubits, {reps} reps, {entanglement} CNOT entanglement"
        circuit_depth = reps * (3 + n_qubits)
        gate_count = {"h": n_qubits * reps, "ry": n_qubits * reps, "rz": 2 * n_qubits * reps}

    # Compute single-qubit <Z_q> expectation values from statevector probabilities
    z_expectations = []
    for q in range(n_qubits):
        mask = 1 << q
        exp_z = float(sum(sv_probs[idx] * (-1.0 if (idx & mask) else 1.0) for idx in range(1 << n_qubits)))
        z_expectations.append(
            {
                "qubit": f"q{q}",
                "feature": FEATURE_METADATA[FEATURE_COLUMNS[q]]["label"],
                "expectation_z": round(exp_z, 4),
            }
        )

    elapsed_ms = (time.perf_counter() - t0) * 1000.0
    histogram = _counts_to_histogram(ideal_counts, n_qubits, shots, noisy_counts)

    return {
        "mode": "feature_map",
        "title": f"{n_qubits}-Qubit Parameterized Sensor Quantum Feature Map",
        "purpose_note": (
            "Educational quantum feature-encoding circuit mapping normalized industrial sensor readings "
            "into Hilbert space amplitudes via H, Ry(θ), Rz(φ), and entangling CNOT layers."
        ),
        "status": "completed",
        "runtime": runtime,
        "execution_time_ms": round(elapsed_ms, 3),
        "configuration": {
            "n_qubits": n_qubits,
            "reps": reps,
            "entanglement": entanglement,
            "shots": shots,
            "seed": seed,
            "include_noise": include_noise,
            "noise_model": (
                {
                    "type": "Illustrative (not calibrated to real hardware)",
                    "two_qubit_depolarizing": two_qubit_depolarizing,
                    "one_qubit_depolarizing": one_qubit_depolarizing,
                    "readout_error": readout_error,
                }
                if include_noise
                else None
            ),
            "circuit_depth": circuit_depth,
            "gate_counts": gate_count,
        },
        "encoded_features": encoded_features,
        "z_expectations": z_expectations,
        "circuit": {
            "n_qubits": n_qubits,
            "qubit_labels": [f"q{i} ({FEATURE_METADATA[FEATURE_COLUMNS[i]]['label'][:4]})" for i in range(n_qubits)],
            "columns": layout_cols,
            "ascii_diagram": ascii_diagram,
        },
        "histogram": histogram,
        "counts": {
            "ideal": ideal_counts,
            "noisy": noisy_counts,
        },
        "metrics": {
            "unique_states_measured_ideal": len(ideal_counts),
            "hilbert_space_dim": int(2 ** n_qubits),
            "top_state": max(ideal_counts, key=ideal_counts.get) if ideal_counts else None,
            "top_state_prob": round(max(ideal_counts.values()) / max(shots, 1), 4) if ideal_counts else 0.0,
        },
        "disclaimer": (
            "SIMULATION, NOT REAL HARDWARE. Feature mapping illustrates how classical sensor values "
            "are angle-encoded into qubits. Predictive classification is benchmarked separately in Model Benchmarking."
        ),
    }


def _compute_statevector_matrix(
    X_angles: np.ndarray,
    n_qubits: int,
    reps: int,
    entanglement: str = "linear",
) -> np.ndarray:
    """Return complex statevector matrix of shape (n_samples, 2**n_qubits)."""
    states = np.empty((len(X_angles), 1 << n_qubits), dtype=np.complex128)
    for i, row in enumerate(X_angles):
        if QISKIT_AVAILABLE:
            qc, _ = _build_feature_map_circuit(
                angles=row,
                n_qubits=n_qubits,
                reps=reps,
                entanglement=entanglement,
                add_measurements=False,
            )
            states[i] = Statevector.from_instruction(qc).data
        else:
            states[i] = _numpy_feature_map_statevector(row, n_qubits, reps, entanglement)
    return states


def train_and_evaluate_quantum_kernel_svm(
    *,
    X_train_raw: np.ndarray,
    X_test_raw: np.ndarray,
    y_train: np.ndarray,
    y_test: np.ndarray,
    n_qubits: int = 4,
    reps: int = 1,
    svm_c: float = 1.0,
    entanglement: str = "linear",
) -> tuple[dict[str, Any], dict[str, Any]]:
    """Evaluate a Quantum Kernel Classifier (SVC with precomputed fidelity kernel) on exact split.

    Kernel definition:
        K(x_i, x_j) = |<phi(x_i) | phi(x_j)>|^2

    Preprocessing:
        StandardScaler -> clip -> MinMaxScaler([0, pi]) fitted strictly on X_train to prevent leakage.
    """
    runtime = get_quantum_runtime_status()
    cols_used = min(n_qubits, X_train_raw.shape[1])

    t0 = time.perf_counter()
    std_scaler = StandardScaler()
    mm_scaler = MinMaxScaler(feature_range=(0.0, float(np.pi)))
    X_train_std = np.clip(std_scaler.fit_transform(X_train_raw[:, :cols_used]), -3.0, 3.0)
    X_train_angles = mm_scaler.fit_transform(X_train_std)

    train_sv = _compute_statevector_matrix(X_train_angles, cols_used, reps, entanglement)
    # Gram matrix via batched complex inner products: exact fidelity |<psi_i | psi_j>|^2
    inner_train = train_sv @ train_sv.conj().T
    K_train = np.abs(inner_train) ** 2

    svc = SVC(kernel="precomputed", C=svm_c, class_weight="balanced", probability=True, random_state=42)
    svc.fit(K_train, y_train)
    train_ms = (time.perf_counter() - t0) * 1000.0

    t1 = time.perf_counter()
    X_test_std = np.clip(std_scaler.transform(X_test_raw[:, :cols_used]), -3.0, 3.0)
    X_test_angles = mm_scaler.transform(X_test_std)
    test_sv = _compute_statevector_matrix(X_test_angles, cols_used, reps, entanglement)
    K_test = np.abs(test_sv @ train_sv.conj().T) ** 2

    y_pred = svc.predict(K_test)
    y_proba = svc.predict_proba(K_test)[:, 1]
    predict_ms = (time.perf_counter() - t1) * 1000.0

    metrics = evaluate_binary_predictions(y_test, y_pred, y_proba)
    metrics["training_time_ms"] = round(train_ms, 3)
    metrics["prediction_time_ms"] = round(predict_ms, 3)

    # Also record mean train accuracy to give honest overfitting visibility
    train_acc = float(accuracy_score(y_train, svc.predict(K_train)))
    model_info = {
        "name": "Quantum Kernel Classifier (QSVM)",
        "kernel": "Exact statevector fidelity |<φ(xᵢ)|φ(xⱼ)>|²",
        "feature_map": f"Angle + CNOT + ZZ-phase ({cols_used} qubits, reps={reps}, {entanglement})",
        "features_encoded": FEATURE_COLUMNS[:cols_used],
        "svm_c": svm_c,
        "preprocessing": "StandardScaler + clip[-3,3] + MinMaxScaler[0,π] fit strictly on X_train",
        "train_accuracy_reference": round(train_acc, 4),
        "runtime": runtime,
        "note": (
            "Evaluated using exact simulated statevectors (ideal, noiseless fidelity kernel) "
            "without hardware noise or shot sampling error; real hardware overhead would be substantially higher."
        ),
    }
    return metrics, model_info
