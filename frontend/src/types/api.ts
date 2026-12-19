export type NavPage =
  | 'overview'
  | 'sensors'
  | 'predict'
  | 'benchmark'
  | 'quantum'
  | 'qurf'
  | 'research'
  | 'history';

export interface QuantumRuntimeStatus {
  qiskit_available: boolean;
  qiskit_version: string;
  aer_available: boolean;
  aer_version: string;
  engine: string;
  label: string;
  is_real_hardware: boolean;
  execution_mode: string;
}

export interface SensorReading {
  id: number;
  timestamp: string;
  shovel_unit: string;
  temperature_c: number;
  vibration_mms: number;
  pressure_bar: number;
  motor_load_pct: number;
  operating_hours: number;
  health_index: number;
  risk_score: number;
  status: 'normal' | 'warning' | 'critical';
  is_alert: number;
  is_synthetic: number;
  scenario: string;
  exceeds_active_threshold?: boolean;
}

export interface SensorAlert {
  id: number;
  reading_id: number | null;
  timestamp: string;
  shovel_unit: string;
  severity: 'warning' | 'critical';
  parameter: string;
  value: number;
  threshold: number;
  message: string;
  acknowledged: number;
}

export interface SensorMetadataItem {
  label: string;
  unit: string;
  normal_range: [number, number];
  warning_threshold: number;
  critical_threshold: number;
  min: number;
  max: number;
}

export interface DashboardResponse {
  kpis: {
    total_sensor_readings: number;
    current_equipment_risk: number;
    current_equipment_status: 'normal' | 'warning' | 'critical';
    avg_health_index: number;
    active_alerts: number;
    critical_readings: number;
    total_experiments: number;
    classical_ml: {
      status: string;
      name: string;
      f1_score: number | null;
      accuracy: number | null;
      created_at: string;
    } | null;
    quantum_experiment: {
      status: string;
      name: string;
      model_type: string;
      runtime_label: string;
      created_at: string;
    } | null;
    qurf_readiness: {
      overall_score: number;
      readiness_band: string;
      recommendation: string;
      use_case_name: string;
    } | null;
  };
  trends: SensorReading[];
  recent_alerts: SensorAlert[];
  quantum_runtime: QuantumRuntimeStatus;
  data_notice: string;
}

export interface SensorsResponse {
  units: string[];
  selected_unit: string;
  sensor_metadata: Record<string, SensorMetadataItem>;
  summary: {
    count: number;
    exceeding_threshold: number;
    active_threshold: number;
    avg_temperature_c: number;
    avg_vibration_mms: number;
    avg_pressure_bar: number;
    avg_motor_load_pct: number;
    max_operating_hours: number;
    avg_health_index: number;
    latest_reading: SensorReading | null;
  };
  readings: SensorReading[];
  alerts: SensorAlert[];
  disclaimer: string;
}

export interface ConfusionMatrixData {
  matrix: number[][];
  tn: number;
  fp: number;
  fn: number;
  tp: number;
  labels: string[];
}

export interface EvaluationMetrics {
  accuracy: number;
  precision: number;
  recall: number;
  f1_score: number;
  roc_auc: number | null;
  confusion_matrix: ConfusionMatrixData;
  training_time_ms: number;
  prediction_time_ms: number;
}

export interface FeatureImportance {
  feature: string;
  label: string;
  importance: number;
}

export interface PredictResponse {
  model: {
    name: string;
    library: string;
    n_estimators: number;
    max_depth: number | null;
    class_weight: string;
    preprocessing: string;
  };
  dataset: {
    dataset_name: string;
    is_synthetic: boolean;
    n_samples: number;
    positive_rate: number;
    class_counts: { healthy_0: number; failure_risk_1: number };
    train_samples: number;
    test_samples: number;
    test_size: number;
    split_strategy: string;
    random_state: number;
    disclaimer: string;
  };
  prediction: {
    input_reading: Record<string, number>;
    predicted_class: number;
    predicted_label: string;
    failure_probability: number;
    risk_score: number;
    risk_tier: 'Low' | 'Moderate' | 'Elevated' | 'Critical';
    recommendation: string;
    reading_profile: Array<{
      feature: string;
      label: string;
      value: number;
      unit: string;
      train_mean: number;
      z_score: number;
      warning_threshold: number;
      critical_threshold: number;
    }>;
  };
  metrics: EvaluationMetrics;
  feature_importances: FeatureImportance[];
  disclaimer: string;
  saved_experiment: ExperimentRecord | null;
}

export interface CircuitOp {
  type: 'H' | 'RY' | 'RZ' | 'CNOT' | 'M';
  qubit?: number;
  control?: number;
  target?: number;
  cbit?: number;
  label: string;
}

export interface CircuitColumn {
  name: string;
  ops: CircuitOp[];
}

export interface HistogramBin {
  state: string;
  ideal_count: number;
  ideal_pct: number;
  noisy_count?: number;
  noisy_pct?: number;
}

export interface QuantumExperimentResponse {
  mode: 'bell_state' | 'feature_map';
  title: string;
  purpose_note: string;
  status: string;
  runtime: QuantumRuntimeStatus;
  execution_time_ms: number;
  configuration: {
    n_qubits: number;
    reps?: number;
    entanglement?: string;
    shots: number;
    seed: number;
    include_noise: boolean;
    noise_model: {
      type: string;
      two_qubit_depolarizing: number;
      one_qubit_depolarizing: number;
      readout_error: number;
    } | null;
    circuit_depth: number;
    gate_counts: Record<string, number>;
  };
  encoded_features?: Array<{
    feature: string;
    label: string;
    raw_value: number;
    unit: string;
    normalized_0_1: number;
    rotation_rad: number;
  }>;
  z_expectations?: Array<{
    qubit: string;
    feature: string;
    expectation_z: number;
  }>;
  circuit: {
    n_qubits: number;
    qubit_labels: string[];
    columns: CircuitColumn[];
    ascii_diagram: string;
  };
  histogram: HistogramBin[];
  counts: {
    ideal: Record<string, number>;
    noisy: Record<string, number> | null;
  };
  metrics: Record<string, number | string | null>;
  disclaimer: string;
  saved_experiment: ExperimentRecord | null;
}

export interface BenchmarkResponse {
  dataset: {
    dataset_name: string;
    is_synthetic: boolean;
    n_samples: number;
    train_samples: number;
    test_samples: number;
    test_size: number;
    random_state: number;
    positive_rate: number;
    split_guarantee: string;
    disclaimer: string;
  };
  classical: {
    name: string;
    library: string;
    n_estimators: number;
    max_depth: number | null;
    features_used: string[];
    metrics: EvaluationMetrics;
    feature_importances: FeatureImportance[];
  };
  quantum: {
    name: string;
    kernel: string;
    feature_map: string;
    features_encoded: string[];
    svm_c: number;
    preprocessing: string;
    train_accuracy_reference: number;
    runtime: QuantumRuntimeStatus;
    note: string;
    metrics: EvaluationMetrics;
  };
  comparison: {
    winner_by_f1: 'classical_rf' | 'quantum_kernel' | 'tie';
    f1_delta_q_minus_c: number;
    accuracy_delta_q_minus_c: number;
    precision_delta_q_minus_c: number;
    recall_delta_q_minus_c: number;
    train_time_ratio_q_over_c: number;
    verdict: string;
    notice: string;
  };
  execution_time_ms: number;
  saved_experiment: ExperimentRecord | null;
}

export interface QurfDimensionMeta {
  key: string;
  label: string;
  prompt: string;
  low_anchor: string;
  high_anchor: string;
}

export interface QurfDimension {
  key: string;
  label: string;
  score: number;
  justification: string;
}

export interface QurfEvaluation {
  id: number;
  use_case_name: string;
  created_at: string;
  dimensions: QurfDimension[];
  overall_score: number;
  readiness_band: string;
  recommendation: string;
  strengths: string[];
  weaknesses: string[];
  summary_notes: string;
}

export interface QurfPreset {
  id: string;
  use_case_name: string;
  summary_notes: string;
  dimensions: QurfDimension[];
}

export interface QurfListResponse {
  dimensions_meta: QurfDimensionMeta[];
  presets: QurfPreset[];
  evaluations: QurfEvaluation[];
  disclaimer: string;
}

export interface QurfEvaluateResponse {
  use_case_name: string;
  dimensions: QurfDimension[];
  overall_score: number;
  overall_pct: number;
  readiness_band: string;
  recommendation: string;
  recommendation_rationale: string;
  strengths: string[];
  weaknesses: string[];
  summary_notes: string;
  disclaimer: string;
  saved_evaluation: QurfEvaluation | null;
}

export interface ExperimentRecord {
  id: number;
  name: string;
  model_type: string;
  dataset_name: string;
  created_at: string;
  status: string;
  metrics: Record<string, any>;
  config: Record<string, any>;
  artifacts: Record<string, any>;
  execution_time_ms: number;
  notes: string;
}

export interface ExperimentsResponse {
  total: number;
  counts_by_type: Record<string, number>;
  experiments: ExperimentRecord[];
}

export interface ResearchResponse {
  title: string;
  author: string;
  context: string;
  research_question: string;
  methodology_stages: Array<{ step: string; name: string; summary: string }>;
  evidence_taxonomy: Array<{ status: string; definition: string; tone: string }>;
  fundamentals: Array<{ title: string; formula: string; summary: string }>;
  industry_developments: Array<{
    organization: string;
    modality: string;
    development: string;
    evidence_status: string;
    note: string;
  }>;
  applications: Array<{ domain: string; potential: string; maturity: string }>;
  pqc_timeline: Array<{ date: string; milestone: string }>;
  limitations: Array<{ title: string; detail: string }>;
  case_study: {
    partners: string;
    title: string;
    press_release_date: string;
    problem: string;
    approach: string;
    outcomes: Array<{ metric: string; label: string; evidence_status: string }>;
    critical_assessment: string;
    recommended_validation: Array<{ model: string; role: string }>;
    source_url: string;
    source_label: string;
  };
  references: Array<{ label: string; detail: string; url: string }>;
  core_quote: string;
}
