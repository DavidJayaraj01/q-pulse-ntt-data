import React, { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, Play, Scale, ShieldAlert } from 'lucide-react';
import { api, pct } from '../lib/api';
import { BenchmarkResponse } from '../types/api';
import { Badge } from '../components/Badge';
import { ConfusionMatrix } from '../components/ConfusionMatrix';

export const BenchmarkingPage: React.FC = () => {
  const [nSamples, setNSamples] = useState(240);
  const [testSize, setTestSize] = useState(0.25);
  const [randomState, setRandomState] = useState(42);
  const [rfEstimators, setRfEstimators] = useState(150);
  const [qQubits, setQQubits] = useState(4);
  const [qReps, setQReps] = useState(1);
  const [qSvmC, setQSvmC] = useState(1.0);
  const [saveExp, setSaveExp] = useState(true);

  const [result, setResult] = useState<BenchmarkResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (persist = saveExp) => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.runBenchmark({
        n_samples: nSamples,
        test_size: testSize,
        random_state: randomState,
        rf_estimators: rfEstimators,
        rf_max_depth: 10,
        q_qubits: qQubits,
        q_reps: qReps,
        q_svm_c: qSvmC,
        save_experiment: persist,
      });
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Benchmark failed.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    run(false);
  }, []);

  const metricBars = result
    ? [
        {
          metric: 'Accuracy',
          Classical: Number((result.classical.metrics.accuracy * 100).toFixed(2)),
          Quantum: Number((result.quantum.metrics.accuracy * 100).toFixed(2)),
        },
        {
          metric: 'Precision',
          Classical: Number((result.classical.metrics.precision * 100).toFixed(2)),
          Quantum: Number((result.quantum.metrics.precision * 100).toFixed(2)),
        },
        {
          metric: 'Recall',
          Classical: Number((result.classical.metrics.recall * 100).toFixed(2)),
          Quantum: Number((result.quantum.metrics.recall * 100).toFixed(2)),
        },
        {
          metric: 'F1-Score',
          Classical: Number((result.classical.metrics.f1_score * 100).toFixed(2)),
          Quantum: Number((result.quantum.metrics.f1_score * 100).toFixed(2)),
        },
      ]
    : [];

  const timeBars = result
    ? [
        {
          phase: 'Training (ms)',
          Classical: result.classical.metrics.training_time_ms,
          Quantum: result.quantum.metrics.training_time_ms,
        },
        {
          phase: 'Prediction (ms)',
          Classical: result.classical.metrics.prediction_time_ms,
          Quantum: result.quantum.metrics.prediction_time_ms,
        },
      ]
    : [];

  const deltaBadge = (delta: number) => {
    const sign = delta > 0 ? '+' : '';
    const color =
      delta > 0.005 ? 'text-cyan-300' : delta < -0.005 ? 'text-amber-300' : 'text-slate-300';
    return <span className={`font-mono font-semibold ${color}`}>{`${sign}${(delta * 100).toFixed(2)} pp`}</span>;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-slate-50">
            Classical vs Quantum Model Benchmarking
          </h2>
          <p className="mt-0.5 text-[13px] text-slate-400">
            Head-to-head evaluation of Random Forest and an experimental Quantum Kernel Classifier (QSVM) on the identical split.
          </p>
        </div>
      </div>

      {/* Required Benchmark Notice */}
      <div className="callout-amber flex items-start gap-2.5 text-[13px]">
        <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-amber-400" />
        <div className="text-slate-200">
          “Quantum computing is an experimental approach in this prototype. Performance advantage must be demonstrated
          against strong classical baselines.”
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4" /> {error}
        </div>
      )}

      {/* Benchmark Controls */}
      <div className="panel p-5">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <div>
            <label className="mb-1 block text-[11px] text-slate-400">Dataset Size (n)</label>
            <select className="input-field font-mono" value={nSamples} onChange={(e) => setNSamples(Number(e.target.value))}>
              {[120, 180, 240, 300, 360].map((n) => (
                <option key={n} value={n}>
                  {n} samples
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-slate-400">Test Split</label>
            <select className="input-field font-mono" value={testSize} onChange={(e) => setTestSize(Number(e.target.value))}>
              {[0.2, 0.25, 0.3, 0.35].map((s) => (
                <option key={s} value={s}>
                  {Math.round(s * 100)}% test
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-slate-400">Seed</label>
            <input
              type="number"
              className="input-field font-mono"
              value={randomState}
              onChange={(e) => setRandomState(Number(e.target.value))}
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-slate-400">RF Estimators</label>
            <input
              type="number"
              min={20}
              max={400}
              step={10}
              className="input-field font-mono"
              value={rfEstimators}
              onChange={(e) => setRfEstimators(Number(e.target.value))}
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-slate-400">QSVM Qubits</label>
            <select className="input-field font-mono" value={qQubits} onChange={(e) => setQQubits(Number(e.target.value))}>
              {[2, 3, 4, 5].map((q) => (
                <option key={q} value={q}>
                  {q} qubits
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-slate-400">Map Reps / C</label>
            <div className="flex gap-1.5">
              <select className="input-field font-mono px-2" value={qReps} onChange={(e) => setQReps(Number(e.target.value))}>
                <option value={1}>1</option>
                <option value={2}>2</option>
              </select>
              <input
                type="number"
                step={0.5}
                min={0.1}
                max={20}
                className="input-field font-mono px-2"
                value={qSvmC}
                onChange={(e) => setQSvmC(Number(e.target.value))}
                title="SVM regularization C"
              />
            </div>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={saveExp}
              onChange={(e) => setSaveExp(e.target.checked)}
              className="accent-blue-500"
            />
            Archive benchmark comparison in SQLite
          </label>
          <button type="button" onClick={() => run(saveExp)} disabled={loading} className="btn-primary">
            <Play className="h-3.5 w-3.5" /> {loading ? 'Running Head-to-Head...' : 'Run Benchmark Comparison'}
          </button>
        </div>
      </div>

      {result && (
        <>
          {/* Honest Verdict Banner */}
          <div className="panel p-5 border-l-2 border-l-brand">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Scale className="h-4 w-4 text-cyan-300" /> Honest Benchmark Verdict
              </h3>
              <Badge
                variant={
                  result.comparison.winner_by_f1 === 'classical_rf'
                    ? 'established'
                    : result.comparison.winner_by_f1 === 'quantum_kernel'
                      ? 'experimental'
                      : 'muted'
                }
              >
                {result.comparison.winner_by_f1 === 'classical_rf'
                  ? 'Higher F1: Random Forest'
                  : result.comparison.winner_by_f1 === 'quantum_kernel'
                    ? 'Higher F1: QSVM (Sim)'
                    : 'Comparable F1'}
              </Badge>
            </div>
            <p className="mt-2 text-sm text-slate-200 leading-relaxed">{result.comparison.verdict}</p>
            <p className="mt-2 text-[11px] text-slate-400">
              {result.dataset.split_guarantee} Train: {result.dataset.train_samples} · Test: {result.dataset.test_samples} ·{' '}
              Quantum engine: <span className="font-mono text-cyan-300">{result.quantum.runtime.label}</span>
            </p>
          </div>

          {/* Quality Bar Chart & Execution Time Chart */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="panel p-5">
              <h3 className="panel-title">Classification Metrics (%)</h3>
              <p className="panel-subtitle mb-3">Test split evaluation across identical ground-truth labels</p>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={metricBars}>
                    <CartesianGrid vertical={false} stroke="#1f1f1f" />
                    <XAxis dataKey="metric" tick={{ fill: '#CDCBCA', fontSize: 11.5 }} tickLine={false} axisLine={false} />
                    <YAxis domain={[0, 100]} tick={{ fill: '#757372', fontSize: 10.5 }} tickLine={false} axisLine={false} unit="%" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0d0d0d',
                        border: '1px solid #333333',
                        borderRadius: '6px',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px', color: '#CDCBCA' }} />
                    <Bar dataKey="Classical" name="Random Forest" fill="#CDCBCA" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Quantum" name="Quantum Kernel (Sim)" fill="#D41514" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="panel p-5">
              <h3 className="panel-title">Execution-Time Comparison (ms)</h3>
              <p className="panel-subtitle mb-3">
                Simulated kernel construction overhead ({result.comparison.train_time_ratio_q_over_c}× classical training time)
              </p>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={timeBars}>
                    <CartesianGrid vertical={false} stroke="#1f1f1f" />
                    <XAxis dataKey="phase" tick={{ fill: '#CDCBCA', fontSize: 11.5 }} tickLine={false} axisLine={false} />
                    <YAxis tick={{ fill: '#757372', fontSize: 10.5 }} tickLine={false} axisLine={false} unit=" ms" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0d0d0d',
                        border: '1px solid #333333',
                        borderRadius: '6px',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px', color: '#CDCBCA' }} />
                    <Bar dataKey="Classical" name="Random Forest (ms)" fill="#CDCBCA" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Quantum" name="QSVM Sim (ms)" fill="#D41514" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Comparison Table */}
          <div className="panel overflow-hidden">
            <div className="panel-header">
              <div>
                <h3 className="panel-title">Side-by-Side Metric Table</h3>
                <p className="panel-subtitle">{result.quantum.feature_map}</p>
              </div>
              <Badge variant="simulation">Ideal noiseless kernel sim</Badge>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-navy-700 bg-navy-900/70 text-[11px] uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Metric</th>
                    <th className="px-4 py-3">Random Forest (Classical)</th>
                    <th className="px-4 py-3">Quantum Kernel Classifier (QSVM)</th>
                    <th className="px-4 py-3">Delta (Q − C)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy-800">
                  <tr>
                    <td className="px-4 py-3 font-medium text-slate-200">Accuracy</td>
                    <td className="px-4 py-3 font-mono text-white">{pct(result.classical.metrics.accuracy, 2)}</td>
                    <td className="px-4 py-3 font-mono text-cyan-200">{pct(result.quantum.metrics.accuracy, 2)}</td>
                    <td className="px-4 py-3">{deltaBadge(result.comparison.accuracy_delta_q_minus_c)}</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium text-slate-200">Precision</td>
                    <td className="px-4 py-3 font-mono text-white">{pct(result.classical.metrics.precision, 2)}</td>
                    <td className="px-4 py-3 font-mono text-cyan-200">{pct(result.quantum.metrics.precision, 2)}</td>
                    <td className="px-4 py-3">{deltaBadge(result.comparison.precision_delta_q_minus_c)}</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium text-slate-200">Recall</td>
                    <td className="px-4 py-3 font-mono text-white">{pct(result.classical.metrics.recall, 2)}</td>
                    <td className="px-4 py-3 font-mono text-cyan-200">{pct(result.quantum.metrics.recall, 2)}</td>
                    <td className="px-4 py-3">{deltaBadge(result.comparison.recall_delta_q_minus_c)}</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium text-slate-200">F1-Score</td>
                    <td className="px-4 py-3 font-mono text-white">{pct(result.classical.metrics.f1_score, 2)}</td>
                    <td className="px-4 py-3 font-mono text-cyan-200">{pct(result.quantum.metrics.f1_score, 2)}</td>
                    <td className="px-4 py-3">{deltaBadge(result.comparison.f1_delta_q_minus_c)}</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium text-slate-200">Training Time</td>
                    <td className="px-4 py-3 font-mono text-slate-300">{result.classical.metrics.training_time_ms.toFixed(2)} ms</td>
                    <td className="px-4 py-3 font-mono text-amber-300">{result.quantum.metrics.training_time_ms.toFixed(2)} ms</td>
                    <td className="px-4 py-3 font-mono text-slate-300">{result.comparison.train_time_ratio_q_over_c}×</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium text-slate-200">Prediction Time</td>
                    <td className="px-4 py-3 font-mono text-slate-300">{result.classical.metrics.prediction_time_ms.toFixed(2)} ms</td>
                    <td className="px-4 py-3 font-mono text-amber-300">{result.quantum.metrics.prediction_time_ms.toFixed(2)} ms</td>
                    <td className="px-4 py-3 font-mono text-slate-400">
                      {(
                        result.quantum.metrics.prediction_time_ms /
                        Math.max(result.classical.metrics.prediction_time_ms, 0.01)
                      ).toFixed(1)}
                      ×
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="border-t border-navy-800 px-4 py-3 text-[11px] text-slate-400">
              <strong>Methodology Note:</strong> {result.quantum.note} Classical RF used all 5 sensor features; QSVM encoded the first{' '}
              {result.quantum.features_encoded.length} features ({result.quantum.features_encoded.join(', ')}).
            </div>
          </div>

          {/* Side-by-side Confusion Matrices */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <ConfusionMatrix
              title="Random Forest Confusion Matrix"
              data={result.classical.metrics.confusion_matrix}
              accent="blue"
            />
            <ConfusionMatrix
              title="Quantum Kernel Classifier (QSVM) Confusion Matrix"
              data={result.quantum.metrics.confusion_matrix}
              accent="cyan"
            />
          </div>
        </>
      )}
    </div>
  );
};
