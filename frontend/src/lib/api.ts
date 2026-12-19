const API_BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') || '';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const url = `${API_BASE}${path}`;
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {}),
    },
    ...options,
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const payload = await response.json();
      if (payload?.detail) {
        message = typeof payload.detail === 'string' ? payload.detail : JSON.stringify(payload.detail);
      }
    } catch {
      // Keep default HTTP error message
    }
    throw new Error(message);
  }
  return response.json() as Promise<T>;
}

export const api = {
  health: () => request<{ status: string; quantum_runtime: import('../types/api').QuantumRuntimeStatus }>('/api/health'),
  dashboard: () => request<import('../types/api').DashboardResponse>('/api/dashboard'),
  sensors: (params?: { unit?: string; limit?: number; threshold?: number }) => {
    const q = new URLSearchParams();
    if (params?.unit) q.set('unit', params.unit);
    if (params?.limit) q.set('limit', String(params.limit));
    if (params?.threshold !== undefined) q.set('threshold', String(params.threshold));
    const qs = q.toString();
    return request<import('../types/api').SensorsResponse>(`/api/sensors${qs ? `?${qs}` : ''}`);
  },
  generateSensors: (body: {
    count: number;
    shovel_unit: string;
    scenario: 'normal' | 'degrading' | 'critical_spike' | 'mixed';
    alert_threshold: number;
    seed: number;
    replace_existing: boolean;
  }) =>
    request<{
      status: string;
      message: string;
      inserted_readings: number;
      generated_alerts: number;
    }>('/api/sensors/generate', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  acknowledgeAlert: (alertId: number) =>
    request<{ alert: import('../types/api').SensorAlert }>(`/api/sensors/alerts/${alertId}/acknowledge`, {
      method: 'POST',
    }),
  predict: (body: {
    reading: {
      temperature_c: number;
      vibration_mms: number;
      pressure_bar: number;
      motor_load_pct: number;
      operating_hours: number;
    };
    n_samples: number;
    n_estimators: number;
    max_depth: number | null;
    test_size: number;
    random_state: number;
    experiment_name?: string;
    save_experiment: boolean;
  }) =>
    request<import('../types/api').PredictResponse>('/api/predict', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  runQuantum: (body: {
    mode: 'bell_state' | 'feature_map';
    shots: number;
    include_noise: boolean;
    two_qubit_depolarizing: number;
    one_qubit_depolarizing: number;
    readout_error: number;
    seed: number;
    n_qubits?: number;
    reps?: number;
    entanglement?: 'linear' | 'ring';
    sensor_sample?: {
      temperature_c: number;
      vibration_mms: number;
      pressure_bar: number;
      motor_load_pct: number;
      operating_hours: number;
    };
    experiment_name?: string;
    save_experiment: boolean;
  }) =>
    request<import('../types/api').QuantumExperimentResponse>('/api/quantum/experiment', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  runBenchmark: (body: {
    n_samples: number;
    test_size: number;
    random_state: number;
    rf_estimators: number;
    rf_max_depth: number | null;
    q_qubits: number;
    q_reps: number;
    q_svm_c: number;
    experiment_name?: string;
    save_experiment: boolean;
  }) =>
    request<import('../types/api').BenchmarkResponse>('/api/benchmark', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  getQurfEvaluations: () => request<import('../types/api').QurfListResponse>('/api/qurf/evaluations'),
  evaluateQurf: (body: {
    use_case_name: string;
    dimensions: import('../types/api').QurfDimension[];
    summary_notes: string;
    save_evaluation: boolean;
  }) =>
    request<import('../types/api').QurfEvaluateResponse>('/api/qurf/evaluate', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  getExperiments: (params?: { model_type?: string; status?: string }) => {
    const q = new URLSearchParams();
    if (params?.model_type && params.model_type !== 'ALL') q.set('model_type', params.model_type);
    if (params?.status && params.status !== 'ALL') q.set('status', params.status);
    const qs = q.toString();
    return request<import('../types/api').ExperimentsResponse>(`/api/experiments${qs ? `?${qs}` : ''}`);
  },
  getResearch: () => request<import('../types/api').ResearchResponse>('/api/research'),
};

export function formatShortTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString([], {
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function pct(val: number | null | undefined, digits = 1): string {
  if (val === null || val === undefined || Number.isNaN(val)) return '—';
  return `${(val * 100).toFixed(digits)}%`;
}
