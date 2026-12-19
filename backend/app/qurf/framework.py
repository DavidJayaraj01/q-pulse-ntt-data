"""Proposed Quantum Use-Case Readiness Framework (QURF) evaluation engine.

DISCLAIMER:
QURF is a proposed five-dimensional research checklist created for this project
(aligned with Slide 8 of the NTT DATA AI Researcher assignment). It is NOT a
validated industry-standard framework or formal scoring model.
"""

from __future__ import annotations

from typing import Any

QURF_DIMENSIONS_META: list[dict[str, Any]] = [
    {
        "key": "problem_suitability",
        "label": "Problem Suitability",
        "prompt": "Could the problem's mathematical structure plausibly benefit from quantum algorithms?",
        "low_anchor": "1 — Classical heuristics already excel; no quantum structure found.",
        "high_anchor": "5 — Strongly mapped to hard combinatorial/simulation/kernel structure.",
    },
    {
        "key": "data_suitability",
        "label": "Data Suitability",
        "prompt": "Can the required industrial/business data be loaded, encoded, and processed efficiently?",
        "low_anchor": "1 — Massive high-frequency streams create severe QRAM/encoding bottlenecks.",
        "high_anchor": "5 — Compact, structured features compatible with low-depth quantum encoding.",
    },
    {
        "key": "hardware_readiness",
        "label": "Hardware Readiness",
        "prompt": "Is currently accessible quantum hardware reliable enough (error rates, qubits, latency)?",
        "low_anchor": "1 — Requires large fault-tolerant hardware far beyond current roadmaps.",
        "high_anchor": "5 — Runs reliably on available hardware or error-mitigated systems with acceptable cost.",
    },
    {
        "key": "performance_validation",
        "label": "Performance Validation",
        "prompt": "Has the quantum/hybrid approach beaten a tuned classical baseline on the same data and metrics?",
        "low_anchor": "1 — No benchmark or clearly worse than classical baselines.",
        "high_anchor": "5 — Reproducible, independently verified advantage over strong classical baselines.",
    },
    {
        "key": "business_value",
        "label": "Business Value",
        "prompt": "Is there a measurable, material gain in cost, downtime, time-to-decision, or safety?",
        "low_anchor": "1 — Marginal impact; does not justify R&D or integration spend.",
        "high_anchor": "5 — High financial/operational stake with clear ROI pathway.",
    },
]

QURF_PRESETS: list[dict[str, Any]] = [
    {
        "id": "komatsu_hoist_cable",
        "use_case_name": "Electric Shovel Hoist-Cable Predictive Maintenance (Komatsu Case Study)",
        "summary_notes": (
            "Reflects Slide 8 assessment: promising industrial stake and noisy rare-event structure, "
            "but no publicly available comparison against tuned classical baselines (Random Forest / XGBoost) "
            "and hardware still needs validation. Recommended next step: benchmarked proof of concept."
        ),
        "dimensions": [
            {
                "key": "problem_suitability",
                "label": "Problem Suitability",
                "score": 4,
                "justification": "Rare failure signatures, non-linear sensor coupling, and noisy multivariate regimes make it a plausible candidate for experimental quantum feature mapping.",
            },
            {
                "key": "data_suitability",
                "label": "Data Suitability",
                "score": 3,
                "justification": "Compact aggregated sensor summaries fit small feature maps, though real high-frequency telemetry streams still face classical-to-quantum data-loading constraints.",
            },
            {
                "key": "hardware_readiness",
                "label": "Hardware Readiness",
                "score": 2,
                "justification": "Today's NISQ devices exhibit gate/readout noise and limited logical-qubit capacity; production mine deployment requires validated reliability and latency.",
            },
            {
                "key": "performance_validation",
                "label": "Performance Validation",
                "score": 2,
                "justification": "NTT DATA/Kipu/Komatsu reported PoC outcomes, but no published head-to-head comparison against tuned classical Random Forest or XGBoost baselines was found.",
            },
            {
                "key": "business_value",
                "label": "Business Value",
                "score": 4,
                "justification": "Unplanned hoist-cable halts can cost up to 3x preventive maintenance; company-reported PoC claims indicate meaningful potential downtime savings if validated.",
            },
        ],
    },
    {
        "id": "classical_erp_automation",
        "use_case_name": "Routine Invoice Reconciliation & ERP Workflow",
        "summary_notes": "Example control case where classical databases, rules, and standard ML strictly dominate.",
        "dimensions": [
            {
                "key": "problem_suitability",
                "label": "Problem Suitability",
                "score": 1,
                "justification": "Deterministic ledger matching has no mathematical bottleneck suitable for quantum speedup.",
            },
            {
                "key": "data_suitability",
                "label": "Data Suitability",
                "score": 2,
                "justification": "High-volume tabular records incur steep encoding overhead with no benefit over SQL/indexing.",
            },
            {
                "key": "hardware_readiness",
                "label": "Hardware Readiness",
                "score": 2,
                "justification": "Production ERP uptime SLAs cannot rely on experimental noisy quantum backends.",
            },
            {
                "key": "performance_validation",
                "label": "Performance Validation",
                "score": 1,
                "justification": "No evidence or credible rationale for beating classical relational pipelines.",
            },
            {
                "key": "business_value",
                "label": "Business Value",
                "score": 1,
                "justification": "Zero incremental ROI over mature classical automation.",
            },
        ],
    },
    {
        "id": "hybrid_battery_screening",
        "use_case_name": "Hybrid Molecular Screening for Battery Electrolytes",
        "summary_notes": "Long-horizon scientific domain aligned with Slide 6 & Slide 9 insights (hybrid transition).",
        "dimensions": [
            {
                "key": "problem_suitability",
                "label": "Problem Suitability",
                "score": 5,
                "justification": "Electronic-structure simulation maps natively to quantum Hamiltonians; strongest long-term theoretical fit.",
            },
            {
                "key": "data_suitability",
                "label": "Data Suitability",
                "score": 4,
                "justification": "Active-space molecular descriptors are inherently compact relative to classical tensor grids.",
            },
            {
                "key": "hardware_readiness",
                "label": "Hardware Readiness",
                "score": 3,
                "justification": "Fault-tolerant chemistry still awaits lower logical error rates, but hybrid classical-quantum active-space experiments are actively researched.",
            },
            {
                "key": "performance_validation",
                "label": "Performance Validation",
                "score": 3,
                "justification": "Small-molecule demonstrations exist experimentally, though commercial advantage over DFT/CCSD(T) remains unestablished.",
            },
            {
                "key": "business_value",
                "label": "Business Value",
                "score": 5,
                "justification": "Breakthroughs in cathode/electrolyte chemistry carry transformative IP and energy-transition value.",
            },
        ],
    },
]


def evaluate_qurf(
    *,
    use_case_name: str,
    dimensions: list[dict[str, Any]],
    summary_notes: str = "",
) -> dict[str, Any]:
    """Compute transparent QURF summary, strengths/weaknesses, and recommendation."""
    scores = [int(d["score"]) for d in dimensions]
    by_key = {d["key"]: int(d["score"]) for d in dimensions}
    overall_score = round(sum(scores) / max(len(scores), 1), 2)

    problem = by_key.get("problem_suitability", scores[0])
    data = by_key.get("data_suitability", scores[1] if len(scores) > 1 else overall_score)
    hardware = by_key.get("hardware_readiness", scores[2] if len(scores) > 2 else overall_score)
    validation = by_key.get("performance_validation", scores[3] if len(scores) > 3 else overall_score)
    business = by_key.get("business_value", scores[4] if len(scores) > 4 else overall_score)

    # Transparent rule mapping directly to the 4 allowed Slide 8 outcomes
    if overall_score >= 3.7 and hardware >= 3 and validation >= 3 and business >= 4:
        recommendation = "Consider a hybrid quantum-classical approach"
        readiness_band = "Hybrid Pilot Candidate"
        rationale = (
            "Strong overall alignment with validated experimental promise, tolerable hardware readiness, "
            "and high business upside. Pair classical pipelines with targeted quantum subroutines."
        )
    elif overall_score >= 2.8 and problem >= 3 and business >= 3:
        recommendation = "Run a quantum proof of concept"
        readiness_band = "PoC Benchmarking Stage"
        rationale = (
            "Problem fit and business stakes justify a strictly scoped, benchmarked proof of concept "
            "against strong classical baselines before any production investment."
        )
    elif overall_score >= 2.2 and (problem >= 3 or business >= 3):
        recommendation = "Conduct further research"
        readiness_band = "Exploratory Research Stage"
        rationale = (
            "Interesting theoretical or commercial potential exists, but data encoding, hardware maturity, "
            "or baseline validation gaps remain too wide for an active PoC today."
        )
    else:
        recommendation = "Continue classical computing"
        readiness_band = "Classical-First Recommended"
        rationale = (
            "Current readiness indicators do not support quantum exploration cost or complexity. "
            "Invest in robust classical ML, data engineering, and monitoring instead."
        )

    strengths = [
        f"{d['label']} ({d['score']}/5): {d['justification'].strip() or 'Rated as a relative strength.'}"
        for d in dimensions
        if int(d["score"]) >= 4
    ]
    weaknesses = [
        f"{d['label']} ({d['score']}/5): {d['justification'].strip() or 'Requires mitigation or further evidence.'}"
        for d in dimensions
        if int(d["score"]) <= 2
    ]

    if not strengths:
        top = max(dimensions, key=lambda x: int(x["score"]))
        strengths.append(f"Relative highest dimension: {top['label']} ({top['score']}/5) — still below the 4/5 strength bar.")
    if not weaknesses:
        low = min(dimensions, key=lambda x: int(x["score"]))
        weaknesses.append(f"No dimensions scored ≤2/5; monitor {low['label']} ({low['score']}/5) closely during benchmarking.")

    return {
        "use_case_name": use_case_name,
        "dimensions": dimensions,
        "overall_score": overall_score,
        "overall_pct": round((overall_score / 5.0) * 100.0, 1),
        "readiness_band": readiness_band,
        "recommendation": recommendation,
        "recommendation_rationale": rationale,
        "strengths": strengths,
        "weaknesses": weaknesses,
        "summary_notes": summary_notes,
        "disclaimer": (
            "QURF is a proposed research checklist developed for this project, NOT an established "
            "industry standard or validated scoring model."
        ),
    }
