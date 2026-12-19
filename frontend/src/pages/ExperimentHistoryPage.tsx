import React, { useEffect, useState } from 'react';
import { AlertTriangle, Eye, History, RefreshCw, Search, X } from 'lucide-react';
import { api, formatDateTime, pct } from '../lib/api';
import { ExperimentRecord, ExperimentsResponse } from '../types/api';
import { Badge, mapEvidenceVariant } from '../components/Badge';

const MODEL_TYPE_LABELS: Record<string, string> = {
  classical_rf: 'Random Forest',
  quantum_bell_state: 'Bell-State Sim',
  quantum_feature_map: 'Quantum Feature Map',
  benchmark_comparison: 'Benchmark (RF vs QSVM)',
};

function summarizeMetrics(exp: ExperimentRecord): string {
  const m = exp.metrics || {};
  if (exp.model_type === 'classical_rf') {
    return `Acc ${pct(m.accuracy)} · F1 ${pct(m.f1_score)} · P ${pct(m.precision)} · R ${pct(m.recall)}`;
  }
  if (exp.model_type === 'quantum_bell_state') {
    const noisy = m.bell_correlation_noisy !== null && m.bell_correlation_noisy !== undefined
      ? ` · Noisy Corr ${(Number(m.bell_correlation_noisy) * 100).toFixed(1)}%`
      : '';
    return `Ideal Corr ${(Number(m.bell_correlation_ideal ?? 0) * 100).toFixed(1)}%${noisy}`;
  }
  if (exp.model_type === 'quantum_feature_map') {
    return `Dim ${m.hilbert_space_dim ?? '—'} · States ${m.unique_states_measured_ideal ?? '—'} · Top |${m.top_state ?? '—'}⟩`;
  }
  if (exp.model_type === 'benchmark_comparison') {
    const rfF1 = m.classical_rf?.f1_score;
    const qF1 = m.quantum_kernel?.f1_score;
    return `RF F1 ${pct(rfF1)} vs QSVM F1 ${pct(qF1)}`;
  }
  return 'Recorded';
}

export const ExperimentHistoryPage: React.FC = () => {
  const [data, setData] = useState<ExperimentsResponse | null>(null);
  const [modelType, setModelType] = useState('ALL');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<ExperimentRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async (typeFilter = modelType) => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getExperiments({ model_type: typeFilter });
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch experiment history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(modelType);
  }, [modelType]);

  const filtered = (data?.experiments || []).filter((e) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      e.name.toLowerCase().includes(q) ||
      e.dataset_name.toLowerCase().includes(q) ||
      e.model_type.toLowerCase().includes(q) ||
      e.notes.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-slate-50">Experiment History</h2>
          <p className="mt-0.5 text-[13px] text-slate-400">
            {data?.total ?? 0} archived runs stored in SQLite across classical baselines, quantum simulations, and benchmarks.
          </p>
        </div>
        <button type="button" onClick={() => load()} className="btn-secondary">
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4" /> {error}
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { key: 'classical_rf', label: 'Classical RF Runs' },
          { key: 'quantum_bell_state', label: 'Bell-State Demos' },
          { key: 'quantum_feature_map', label: 'Feature-Map Runs' },
          { key: 'benchmark_comparison', label: 'Benchmark Runs' },
        ].map((item) => (
          <div key={item.key} className="panel p-4">
            <div className="text-[11px] uppercase tracking-wider text-slate-400">{item.label}</div>
            <div className="mt-1 text-2xl font-bold text-white font-mono">
              {data?.counts_by_type[item.key] ?? 0}
            </div>
          </div>
        ))}
      </div>

      {/* Filter & Search Bar */}
      <div className="panel p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {['ALL', 'classical_rf', 'benchmark_comparison', 'quantum_bell_state', 'quantum_feature_map'].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setModelType(t)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                modelType === t
                  ? 'border-blue-500/60 bg-blue-600/25 text-white'
                  : 'border-navy-700 bg-navy-900 text-slate-400 hover:text-slate-200'
              }`}
            >
              {t === 'ALL' ? 'All Types' : MODEL_TYPE_LABELS[t]}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-500" />
          <input
            type="text"
            className="input-field pl-8 text-xs"
            placeholder="Search experiments..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Table */}
      <div className="panel overflow-hidden">
        <div className="overflow-x-auto">
          {loading && !data ? (
            <div className="p-8 text-center text-sm text-slate-400">Loading experiment archive...</div>
          ) : filtered.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-400">
              No experiments match your filter. Run a prediction, simulation, or benchmark to add records.
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-navy-700 bg-navy-900/70 text-[11px] uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-4 py-3">Experiment Name</th>
                  <th className="px-4 py-3">Model Type</th>
                  <th className="px-4 py-3">Execution Date</th>
                  <th className="px-4 py-3">Dataset</th>
                  <th className="px-4 py-3">Evaluation Metrics</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-800">
                {filtered.map((exp) => (
                  <tr key={exp.id} className="hover:bg-navy-800/40">
                    <td className="px-4 py-3 font-medium text-white max-w-xs">
                      <div className="truncate">{exp.name}</div>
                      <div className="font-mono text-[10px] text-slate-500">
                        #{exp.id} · {exp.execution_time_ms.toFixed(1)} ms
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <Badge
                        variant={
                          exp.model_type === 'classical_rf'
                            ? 'established'
                            : exp.model_type === 'benchmark_comparison'
                              ? 'info'
                              : 'experimental'
                        }
                      >
                        {MODEL_TYPE_LABELS[exp.model_type] || exp.model_type}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-400 whitespace-nowrap">
                      {formatDateTime(exp.created_at)}
                    </td>
                    <td className="px-4 py-3 text-slate-300 max-w-[200px] truncate">{exp.dataset_name}</td>
                    <td className="px-4 py-3 font-mono text-[11px] text-cyan-200 whitespace-nowrap">
                      {summarizeMetrics(exp)}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={mapEvidenceVariant(exp.status)}>{exp.status}</Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelected(exp)}
                        className="btn-secondary py-1 px-2.5 text-[11px]"
                      >
                        <Eye className="h-3 w-3" /> View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Detail Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setSelected(null)}
        >
          <div
            className="panel w-full max-w-3xl max-h-[85vh] overflow-y-auto p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-navy-700 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <History className="h-4 w-4 text-cyan-300" />
                  <span className="font-mono text-xs text-slate-400">Experiment #{selected.id}</span>
                  <Badge variant={mapEvidenceVariant(selected.status)}>{selected.status}</Badge>
                </div>
                <h3 className="mt-1 text-lg font-bold text-white">{selected.name}</h3>
                <p className="mt-0.5 text-xs text-slate-400">
                  {formatDateTime(selected.created_at)} · Dataset: {selected.dataset_name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg border border-navy-700 p-1.5 text-slate-400 hover:text-white"
                aria-label="Close detail modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs">
              {selected.notes && (
                <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-amber-100">
                  {selected.notes}
                </div>
              )}

              <div>
                <h4 className="mb-1.5 font-semibold uppercase tracking-wider text-slate-300">Evaluation Metrics</h4>
                <pre className="overflow-x-auto rounded-lg border border-navy-700 bg-navy-950 p-3 font-mono text-[11px] text-cyan-200">
                  {JSON.stringify(selected.metrics, null, 2)}
                </pre>
              </div>

              <div>
                <h4 className="mb-1.5 font-semibold uppercase tracking-wider text-slate-300">Configuration</h4>
                <pre className="overflow-x-auto rounded-lg border border-navy-700 bg-navy-950 p-3 font-mono text-[11px] text-slate-200">
                  {JSON.stringify(selected.config, null, 2)}
                </pre>
              </div>

              {selected.artifacts && Object.keys(selected.artifacts).length > 0 && (
                <div>
                  <h4 className="mb-1.5 font-semibold uppercase tracking-wider text-slate-300">
                    Recorded Artifacts
                  </h4>
                  <pre className="overflow-x-auto rounded-lg border border-navy-700 bg-navy-950 p-3 font-mono text-[11px] text-slate-300">
                    {JSON.stringify(selected.artifacts, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
