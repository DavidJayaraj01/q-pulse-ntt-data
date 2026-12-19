"""Structured research content aligned with the NTT DATA AI Researcher 9-slide deck."""

from __future__ import annotations

from typing import Any


def get_research_payload() -> dict[str, Any]:
    return {
        "title": "Exploring Quantum Computing: From Fundamentals to Real-World Innovation",
        "author": "David Jayaraj A",
        "context": "NTT DATA | AI Researcher Assignment",
        "research_question": (
            "How would you approach exploring an emerging technology like Quantum Computing in today's world, "
            "from understanding its fundamentals to evaluating its potential and real-world applications?"
        ),
        "methodology_stages": [
            {"step": "01", "name": "DISCOVER", "summary": "Define the technology, its purpose, and current maturity status."},
            {"step": "02", "name": "LEARN", "summary": "Study qubits, superposition, entanglement, interference, and quantum gates."},
            {"step": "03", "name": "INVESTIGATE", "summary": "Survey peer-reviewed papers, vendor roadmaps, and published hardware results."},
            {"step": "04", "name": "EXPERIMENT", "summary": "Build and run hands-on circuits (Bell state & feature maps) in Qiskit Aer."},
            {"step": "05", "name": "VALIDATE", "summary": "Trace every claim to a primary source, check the date, and classify evidence."},
            {"step": "06", "name": "EVALUATE", "summary": "Assess feasibility, baseline comparisons, and business value via QURF."},
            {"step": "07", "name": "COMMUNICATE", "summary": "Present balanced findings, evidence tags, and actionable recommendations."},
        ],
        "evidence_taxonomy": [
            {
                "status": "ESTABLISHED",
                "definition": "Peer-reviewed result or formal standard.",
                "tone": "emerald",
            },
            {
                "status": "ROADMAP",
                "definition": "Announced target or milestone, not yet demonstrated at scale.",
                "tone": "blue",
            },
            {
                "status": "EXPERIMENTAL",
                "definition": "Shown in lab or small-scale proof-of-concept demonstrations.",
                "tone": "amber",
            },
            {
                "status": "COMPANY-REPORTED",
                "definition": "Vendor or press-release figure not independently verified.",
                "tone": "slate",
            },
            {
                "status": "CONTESTED",
                "definition": "Disputed in literature by independent researchers.",
                "tone": "red",
            },
        ],
        "fundamentals": [
            {
                "title": "Qubit & State Representation",
                "formula": "|ψ⟩ = α|0⟩ + β|1⟩,   |α|² + |β|² = 1",
                "summary": (
                    "The fundamental unit of quantum information. Unlike a classical bit (strictly 0 or 1), "
                    "a qubit is described by complex probability amplitudes α and β whose squared magnitudes sum to 1."
                ),
            },
            {
                "title": "Superposition",
                "formula": "H|0⟩ = (|0⟩ + |1⟩) / √2",
                "summary": (
                    "A qubit can exist in a linear combination of |0⟩ and |1⟩ prior to measurement. "
                    "Measuring in the computational basis collapses the state to a single classical bit."
                ),
            },
            {
                "title": "Entanglement",
                "formula": "|Φ⁺⟩ = (|00⟩ + |11⟩) / √2",
                "summary": (
                    "Created with a Hadamard gate followed by a CNOT gate. Some entangled states exhibit "
                    "non-classical correlations that cannot be explained by local hidden-variable models."
                ),
            },
            {
                "title": "Interference",
                "formula": "P(x) = |∑ᵢ aᵢ(x)|²",
                "summary": (
                    "Common myth clarified: a quantum computer does NOT simply try every answer at once. "
                    "Quantum algorithms engineer constructive and destructive interference to amplify correct outcomes."
                ),
            },
            {
                "title": "Quantum Gates",
                "formula": "U†U = I  (reversible unitary operators)",
                "summary": (
                    "Single-qubit gates (H, Ry, Rz, X) rotate state vectors on the Bloch sphere, while "
                    "two-qubit entangling gates (CNOT/CX, CZ) build multi-qubit correlations."
                ),
            },
            {
                "title": "Quantum Error Correction (QEC)",
                "formula": "Physical qubits → Logical qubit (below threshold)",
                "summary": (
                    "Physical qubits suffer decoherence and gate noise. QEC encodes one logical qubit across "
                    "many physical qubits. Below the surface-code error threshold, adding distance reduces logical error rates."
                ),
            },
        ],
        "industry_developments": [
            {
                "organization": "Google Quantum AI",
                "modality": "Superconducting",
                "development": (
                    "Willow (Nature, Dec 2024): 101-qubit distance-7 surface code. "
                    "Logical error rate fell 2.14× per step up in code size, reaching 0.143% per cycle."
                ),
                "evidence_status": "ESTABLISHED",
                "note": "Demonstrated below-threshold quantum error-corrected memory.",
            },
            {
                "organization": "IBM Quantum",
                "modality": "Superconducting",
                "development": (
                    "Nighthawk (120 qubits) and experimental Loon delivered. "
                    "Starling (200 logical qubits, 100 million operations) is a 2029 roadmap target, not yet built."
                ),
                "evidence_status": "ROADMAP",
                "note": "Clear multi-year fault-tolerance roadmap; Starling remains a target.",
            },
            {
                "organization": "Quantinuum",
                "modality": "Trapped Ion",
                "development": (
                    "Helios (Nature, 2026): 98-qubit processor. Logical-qubit demonstrations use small "
                    "error-detecting or error-correcting codes, not full large-scale fault tolerance."
                ),
                "evidence_status": "EXPERIMENTAL",
                "note": "Strong gate fidelity and flexible connectivity with slower gate speeds.",
            },
            {
                "organization": "IonQ",
                "modality": "Trapped Ion",
                "development": (
                    "99.99% two-qubit gate fidelity reported (Oct 2025, qubit pair on an R&D prototype). "
                    "Superion 256 launched Sept 2026 without full-system benchmark results."
                ),
                "evidence_status": "COMPANY-REPORTED",
                "note": "Prototype pair metrics do not automatically equal full-system execution performance.",
            },
            {
                "organization": "Microsoft Quantum",
                "modality": "Topological",
                "development": (
                    "Majorana 2 preprint (June 2026) reports a 20-second parity lifetime. "
                    "A published Nature critique (Legg, 2026) disputes the underlying physics claims."
                ),
                "evidence_status": "CONTESTED",
                "note": "Potentially robust architecture if confirmed, currently disputed in peer-reviewed literature.",
            },
        ],
        "applications": [
            {
                "domain": "Drug Discovery & Chemistry",
                "potential": "Molecular electronic-structure simulation; requires large error-corrected machines.",
                "maturity": "LONG-TERM",
            },
            {
                "domain": "Materials Science",
                "potential": "Exploration of catalysts, superconductors, and novel battery materials.",
                "maturity": "EXPERIMENTAL",
            },
            {
                "domain": "Optimization",
                "potential": "Combinatorial logistics, scheduling, and routing (must beat strong solvers).",
                "maturity": "NOT PROVEN",
            },
            {
                "domain": "Finance",
                "potential": "Portfolio optimization, derivative pricing, and risk modeling.",
                "maturity": "EXPERIMENTAL",
            },
            {
                "domain": "Cybersecurity (PQC)",
                "potential": "Migration to quantum-resistant Post-Quantum Cryptography standards.",
                "maturity": "ACTIVE MIGRATION",
            },
            {
                "domain": "Energy",
                "potential": "Next-generation battery chemistry and nitrogen-fixation catalyst modeling.",
                "maturity": "LONG-TERM",
            },
        ],
        "pqc_timeline": [
            {
                "date": "Aug 2024",
                "milestone": "NIST publishes FIPS 203, 204, and 205 — the first finalized post-quantum cryptography standards.",
            },
            {
                "date": "May 2025",
                "milestone": "Published resource estimate (Gidney, arXiv:2505.15917): breaking RSA-2048 may require under 1M noisy qubits under stated assumptions (far beyond today's devices).",
            },
            {
                "date": "After 2030",
                "milestone": "NIST plans to deprecate quantum-vulnerable public-key algorithms (RSA, ECC).",
            },
            {
                "date": "After 2035",
                "milestone": "Disallowed under NIST guidance (NIST IR 8547, final Oct 2026) — guidance, not a worldwide legal ban.",
            },
        ],
        "limitations": [
            {"title": "Decoherence & Noise", "detail": "Environmental interactions rapidly degrade fragile quantum states, introducing gate and readout errors."},
            {"title": "Error-Correction Overhead", "detail": "Fault-tolerant logical qubits demand substantial physical-qubit redundancy and real-time decoding."},
            {"title": "Hardware Scalability", "detail": "More physical qubits alone is not progress; logical error rates, connectivity, and circuit depth matter."},
            {"title": "Infrastructure & Cost", "detail": "Cryogenic dilution refrigerators, vacuum chambers, laser control, and cloud access remain expensive."},
            {"title": "No Proven Commercial Advantage Yet", "detail": "Every candidate quantum workflow must beat strong tuned classical baselines (Random Forest, XGBoost, solvers)."},
            {"title": "Data-Loading & Talent Constraints", "detail": "Encoding large industrial datasets into qubits creates bottlenecks, alongside scarce hybrid engineering talent."},
        ],
        "case_study": {
            "partners": "NTT DATA + Kipu Quantum + Komatsu",
            "title": "Predictive Maintenance of Electric Shovel Hoist Cables in Mining Operations",
            "press_release_date": "16 July 2026",
            "problem": (
                "An unexpected electric-shovel hoist-cable failure halts mining operations. Unplanned downtime can cost "
                "up to three times as much as preventive maintenance. Real-world sensor data is noisy, failure events "
                "are rare, and operating conditions vary widely."
            ),
            "approach": (
                "A proof of concept applied quantum machine learning with Digitized Quantum Feature Mapping (DQFM), "
                "transforming sensor observations into quantum feature spaces intended to surface subtle wear patterns."
            ),
            "outcomes": [
                {
                    "metric": "Up to 7 days",
                    "label": "Company-reported potential advance failure alerts",
                    "evidence_status": "COMPANY-REPORTED",
                },
                {
                    "metric": "Up to one-third",
                    "label": "Company-reported potential maintenance cost reduction",
                    "evidence_status": "COMPANY-REPORTED",
                },
            ],
            "critical_assessment": (
                "No public head-to-head comparison against strong tuned classical baselines (such as Random Forest or XGBoost) "
                "was found in the announcement. These figures are company-reported proof-of-concept outcomes, NOT independently "
                "verified production results and NOT generated by this Q-Pulse prototype."
            ),
            "recommended_validation": [
                {"model": "Random Forest", "role": "Classical baseline (implemented in Q-Pulse)"},
                {"model": "XGBoost / Gradient Boosting", "role": "Strong classical tabular baseline"},
                {"model": "Quantum ML (DQFM / Kernel)", "role": "Experimental approach benchmarked on identical splits"},
            ],
            "source_url": "https://www.nttdata.com/en-be/news/2026/ntt-data-kipu-quantum-and-komatsu-predict-critical-equipment-failures-in-mining-operations",
            "source_label": "NTT DATA Press Release (16 July 2026)",
        },
        "references": [
            {
                "label": "NTT DATA, Kipu Quantum & Komatsu Press Release (16 July 2026)",
                "detail": "Predictive maintenance of critical mining equipment hoist cables.",
                "url": "https://www.nttdata.com/en-be/news/2026/ntt-data-kipu-quantum-and-komatsu-predict-critical-equipment-failures-in-mining-operations",
            },
            {
                "label": "Google Quantum AI — Willow (Nature 638, 920–926, 2025)",
                "detail": "Quantum error correction below the surface code threshold (arXiv:2408.13687).",
                "url": "https://doi.org/10.1038/s41586-024-08449-y",
            },
            {
                "label": "IBM Quantum Roadmap & IBM Quantum Learning",
                "detail": "Nighthawk, Loon, Starling roadmap and quantum computing fundamentals.",
                "url": "https://www.ibm.com/roadmaps/quantum/",
            },
            {
                "label": "Quantinuum Helios (Ransford et al., Nature 655, 81–86, 2026)",
                "detail": "98-qubit trapped-ion processor and logical-qubit experiments.",
                "url": "https://doi.org/10.1038/s41586-026-10676-4",
            },
            {
                "label": "Legg (Nature 654, E22, 2026)",
                "detail": "Independent critique disputing Microsoft topological qubit physics claims.",
                "url": "https://www.nature.com/nature",
            },
            {
                "label": "NIST Post-Quantum Cryptography Standardization & IR 8547 (Oct 2026)",
                "detail": "FIPS 203/204/205 standards and transition timeline.",
                "url": "https://csrc.nist.gov/pubs/ir/8547/final",
            },
            {
                "label": "Gidney (2025) — arXiv:2505.15917",
                "detail": "Resource estimate for factoring 2048-bit RSA integers under stated assumptions.",
                "url": "https://arxiv.org/abs/2505.15917",
            },
            {
                "label": "NTT DATA Japan — Q2B Copenhagen 2026 Report (27 Nov 2026)",
                "detail": "Outlook anticipating practical quantum applications around 2030–2035.",
                "url": "https://www.nttdata.com/jp/ja/trends/data-insight/2026/112701/",
            },
        ],
        "core_quote": (
            "Emerging technology should be judged by experiment, evidence and measurable business impact, "
            "not by its theoretical promise alone."
        ),
    }
