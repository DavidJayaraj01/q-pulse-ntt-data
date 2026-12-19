"""Classical predictive-maintenance baseline using Random Forest with leakage-free preprocessing."""

from __future__ import annotations

import time
from typing import Any

import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler

from app.ml.dataset import FEATURE_COLUMNS, FEATURE_METADATA, generate_training_dataset


def _risk_tier(prob: float) -> tuple[str, str]:
    pct = prob * 100.0
    if pct >= 75.0:
        return (
            "Critical",
            "Schedule immediate simulated hoist-cable ultrasonic & tension inspection, reduce peak shovel load, and halt high-duty cycles pending review.",
        )
    if pct >= 50.0:
        return (
            "Elevated",
            "Flag unit for priority preventive maintenance within the next shift window. Increase vibration and thermal sampling frequency.",
        )
    if pct >= 28.0:
        return (
            "Moderate",
            "Continue monitoring trend slopes across temperature, vibration, and pressure. Verify lubrication and brake-release calibration at routine check.",
        )
    return (
        "Low",
        "Simulated parameters remain within nominal operating envelopes. Maintain standard preventive-maintenance cadence.",
    )


def evaluate_binary_predictions(
    y_true: np.ndarray,
    y_pred: np.ndarray,
    y_proba: np.ndarray | None = None,
) -> dict[str, Any]:
    cm = confusion_matrix(y_true, y_pred, labels=[0, 1])
    tn, fp, fn, tp = (int(v) for v in cm.ravel())
    metrics: dict[str, Any] = {
        "accuracy": round(float(accuracy_score(y_true, y_pred)), 4),
        "precision": round(float(precision_score(y_true, y_pred, zero_division=0)), 4),
        "recall": round(float(recall_score(y_true, y_pred, zero_division=0)), 4),
        "f1_score": round(float(f1_score(y_true, y_pred, zero_division=0)), 4),
        "confusion_matrix": {
            "matrix": [[tn, fp], [fn, tp]],
            "tn": tn,
            "fp": fp,
            "fn": fn,
            "tp": tp,
            "labels": ["Healthy (0)", "Failure Risk (1)"],
        },
    }
    if y_proba is not None and len(np.unique(y_true)) == 2:
        metrics["roc_auc"] = round(float(roc_auc_score(y_true, y_proba)), 4)
    else:
        metrics["roc_auc"] = None
    return metrics


def train_and_evaluate_random_forest(
    *,
    X_train_raw: np.ndarray,
    X_test_raw: np.ndarray,
    y_train: np.ndarray,
    y_test: np.ndarray,
    n_estimators: int = 150,
    max_depth: int | None = 10,
    random_state: int = 42,
) -> tuple[RandomForestClassifier, StandardScaler, dict[str, Any], list[dict[str, Any]]]:
    """Fit StandardScaler strictly on X_train to prevent data leakage, then train Random Forest."""
    t0 = time.perf_counter()
    scaler = StandardScaler()
    X_train = scaler.fit_transform(X_train_raw)
    clf = RandomForestClassifier(
        n_estimators=n_estimators,
        max_depth=max_depth,
        min_samples_leaf=3,
        class_weight="balanced",
        random_state=random_state,
        n_jobs=1,
    )
    clf.fit(X_train, y_train)
    train_ms = (time.perf_counter() - t0) * 1000.0

    t1 = time.perf_counter()
    X_test = scaler.transform(X_test_raw)
    y_pred = clf.predict(X_test)
    y_proba = clf.predict_proba(X_test)[:, 1]
    predict_ms = (time.perf_counter() - t1) * 1000.0

    metrics = evaluate_binary_predictions(y_test, y_pred, y_proba)
    metrics["training_time_ms"] = round(train_ms, 3)
    metrics["prediction_time_ms"] = round(predict_ms, 3)

    importances = [
        {
            "feature": col,
            "label": FEATURE_METADATA[col]["label"],
            "importance": round(float(imp), 4),
        }
        for col, imp in zip(FEATURE_COLUMNS, clf.feature_importances_)
    ]
    importances.sort(key=lambda item: item["importance"], reverse=True)
    return clf, scaler, metrics, importances


def run_classical_prediction_pipeline(
    *,
    reading: dict[str, float],
    n_samples: int = 1000,
    n_estimators: int = 150,
    max_depth: int | None = 10,
    test_size: float = 0.25,
    random_state: int = 42,
) -> dict[str, Any]:
    df, y, dataset_meta = generate_training_dataset(n_samples=n_samples, seed=random_state)
    X_raw = df[FEATURE_COLUMNS].to_numpy(dtype=float)

    X_train_raw, X_test_raw, y_train, y_test = train_test_split(
        X_raw,
        y,
        test_size=test_size,
        random_state=random_state,
        stratify=y,
    )

    clf, scaler, metrics, importances = train_and_evaluate_random_forest(
        X_train_raw=X_train_raw,
        X_test_raw=X_test_raw,
        y_train=y_train,
        y_test=y_test,
        n_estimators=n_estimators,
        max_depth=max_depth,
        random_state=random_state,
    )

    sample_df = pd.DataFrame([{col: float(reading[col]) for col in FEATURE_COLUMNS}])
    sample_scaled = scaler.transform(sample_df.to_numpy(dtype=float))
    failure_prob = float(clf.predict_proba(sample_scaled)[0, 1])
    predicted_class = int(failure_prob >= 0.5)
    risk_score = round(failure_prob * 100.0, 1)
    tier, recommendation = _risk_tier(failure_prob)

    # Deviation analysis vs synthetic training-set mean (computed on X_train only)
    train_means = X_train_raw.mean(axis=0)
    train_stds = np.where(X_train_raw.std(axis=0) > 1e-6, X_train_raw.std(axis=0), 1.0)
    reading_profile = []
    for idx, col in enumerate(FEATURE_COLUMNS):
        val = float(reading[col])
        z_score = float((val - train_means[idx]) / train_stds[idx])
        reading_profile.append(
            {
                "feature": col,
                "label": FEATURE_METADATA[col]["label"],
                "value": val,
                "unit": FEATURE_METADATA[col]["unit"],
                "train_mean": round(float(train_means[idx]), 2),
                "z_score": round(z_score, 2),
                "warning_threshold": FEATURE_METADATA[col]["warning_threshold"],
                "critical_threshold": FEATURE_METADATA[col]["critical_threshold"],
            }
        )

    return {
        "model": {
            "name": "Random Forest Classifier",
            "library": "scikit-learn",
            "n_estimators": n_estimators,
            "max_depth": max_depth,
            "class_weight": "balanced",
            "preprocessing": "StandardScaler fit exclusively on X_train (no data leakage)",
        },
        "dataset": {
            **dataset_meta,
            "train_samples": int(len(X_train_raw)),
            "test_samples": int(len(X_test_raw)),
            "test_size": test_size,
            "split_strategy": "stratified train_test_split",
            "random_state": random_state,
        },
        "prediction": {
            "input_reading": {col: float(reading[col]) for col in FEATURE_COLUMNS},
            "predicted_class": predicted_class,
            "predicted_label": "Failure Risk" if predicted_class == 1 else "Healthy",
            "failure_probability": round(failure_prob, 4),
            "risk_score": risk_score,
            "risk_tier": tier,
            "recommendation": recommendation,
            "reading_profile": reading_profile,
        },
        "metrics": metrics,
        "feature_importances": importances,
        "disclaimer": (
            "Results are evaluated on synthetic demonstration data generated in this prototype, "
            "not validated industrial performance."
        ),
    }
