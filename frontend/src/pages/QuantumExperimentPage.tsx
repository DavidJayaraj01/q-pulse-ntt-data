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
import { AlertTriangle, Atom, Info, Play } from 'lucide-react';
import { api } from '../lib/api';
import { QuantumExperimentResponse } from '../types/api';
import { Badge } from '../components/Badge';
import { CircuitDiagram } from '../components/CircuitDiagram';

export const QuantumExperimentPage: React.FC = () => {
  const [mode, setMode] = useState<'bell_state' | 'feature_map'>('bell_state');
  const [shots, setShots] = useState(1024);
  const [includeNoise, setIncludeNoise] = useState(true);
  const [p2, setP2] = useState(0.01);
  const [p1, setP1] = useState(0.001);
  const [roErr, setRoErr] = useState(0.025);
  const [seed, setSeed] = useState(42);
  const [nQubits, setNQubits] = useState(4);
  const [reps, setReps] = useState(1);
  const [entanglement, setEntanglement] = useState<'linear' | 'ring'>('linear');
  const [saveExp, setSaveExp] = useState(true);

  const [sensorSample, setSensorSample] = useState({
    temperature_c: 78.5,
    vibration_mms: 5.4,
    pressure_bar: 198.0,
    motor_load_pct: 81.0,
    operating_hours: 2450.0,
  });

  const [result, setResult] = useState<QuantumExperimentResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const execute = async (targetMode = mode, persist = saveExp) => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.runQuantum({
        mode: targetMode,
        shots,
        include_noise: includeNoise,
        two_qubit_depolarizing: p2,
        one_qubit_depolarizing: p1,
        readout_error: roErr,
        seed,
        n_qubits: nQubits,
        reps,
        entanglement,
        sensor_sample: sensorSample,
        save_experiment: persist,
      });
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Quantum simulation failed.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    execute(mode, false);
  }, [mode]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-slate-50">
            Quantum Machine Learning Experiment
          </h2>
          <p className="mt-0.5 text-[13px] text-slate-400">
            {result?.runtime.label || 'Qiskit Aer local simulator'} · Circuit initialization, gates, entanglement, and measurement.
          </p>
        </div>

        {/* Mode toggle */}
        <div className="inline-flex rounded-md border border-navy-700 bg-navy-900 p-0.5">
          <button
            type="button"
            onClick={() => setMode('bell_state')}
            className={`rounded px-3 py-1.5 text-xs font-medium transition ${
              mode === 'bell_state' ? 'bg-navy-750 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Bell-State Demo (Slide 4)
          </button>
          <button
            type="button"
            onClick={() => setMode('feature_map')}
            className={`rounded px-3 py-1.5 text-xs font-medium transition ${
              mode === 'feature_map' ? 'bg-navy-750 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Quantum Feature Map
          </button>
        </div>
      </div>

      {/* Mandatory distinction notice */}
      <div className="callout-blue flex items-start gap-2.5">
        <Info className="h-4 w-4 shrink-0 mt-0.5 text-sky-400" />
        <div>
          {mode === 'bell_state' ? (
            <>
              <strong>Bell-State Entanglement Demonstration (NOT a predictive ML model):</strong> Prepares{' '}
              <span className="font-mono">|Φ⁺⟩ = (|00⟩ + |11⟩)/√2</span> with H + CNOT and compares an ideal Aer simulator
              against an illustrative noise model. Additional measurement bases are required to test Bell-inequality violations.
            </>
          ) : (
            <>
              <strong>Quantum Feature-Mapping Demonstration:</strong> Encodes normalized sensor readings into rotation gates{' '}
              <span className="font-mono">Ry(θ), Rz(φ)</span> plus entangling <span className="font-mono">CNOT</span> layers.
              For actual supervised quantum ML classification against Random Forest, visit <strong>Model Benchmarking</strong>.
            </>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4" /> {error}
        </div>
      )}

      {/* Configuration Controls */}
      <div className="panel p-5">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <div>
            <label className="mb-1 block text-[11px] text-slate-400">Shots</label>
            <select
              className="input-field font-mono"
              value={shots}
              onChange={(e) => setShots(Number(e.target.value))}
            >
              {[128, 256, 512, 1024, 2048, 4096].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-slate-400">Seed</label>
            <input
              type="number"
              className="input-field font-mono"
              value={seed}
              onChange={(e) => setSeed(Number(e.target.value))}
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-slate-400">2-Qubit Depol Error</label>
            <input
              type="number"
              step={0.005}
              min={0}
              max={0.15}
              disabled={!includeNoise}
              className="input-field font-mono disabled:opacity-40"
              value={p2}
              onChange={(e) => setP2(Number(e.target.value))}
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-slate-400">1-Qubit Depol Error</label>
            <input
              type="number"
              step={0.001}
              min={0}
              max={0.05}
              disabled={!includeNoise}
              className="input-field font-mono disabled:opacity-40"
              value={p1}
              onChange={(e) => setP1(Number(e.target.value))}
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-slate-400">Readout Error</label>
            <input
              type="number"
              step={0.005}
              min={0}
              max={0.2}
              disabled={!includeNoise}
              className="input-field font-mono disabled:opacity-40"
              value={roErr}
              onChange={(e) => setRoErr(Number(e.target.value))}
            />
          </div>
          <div className="flex flex-col justify-end">
            <label className="mb-2 inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={includeNoise}
                onChange={(e) => setIncludeNoise(e.target.checked)}
                className="accent-blue-500"
              />
              Compare with Noise
            </label>
          </div>
        </div>

        {mode === 'feature_map' && (
          <div className="mt-4 grid grid-cols-1 gap-3 border-t border-navy-700/60 pt-4 sm:grid-cols-2 lg:grid-cols-6">
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Qubits</label>
              <select className="input-field font-mono" value={nQubits} onChange={(e) => setNQubits(Number(e.target.value))}>
                {[2, 3, 4, 5].map((q) => (
                  <option key={q} value={q}>
                    {q} qubits
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Depth Reps</label>
              <select className="input-field font-mono" value={reps} onChange={(e) => setReps(Number(e.target.value))}>
                {[1, 2, 3].map((r) => (
                  <option key={r} value={r}>
                    {r} layer{r > 1 ? 's' : ''}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Entanglement</label>
              <select
                className="input-field"
                value={entanglement}
                onChange={(e) => setEntanglement(e.target.value as 'linear' | 'ring')}
              >
                <option value="linear">Linear</option>
                <option value="ring">Ring</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Temp (°C)</label>
              <input
                type="number"
                className="input-field font-mono"
                value={sensorSample.temperature_c}
                onChange={(e) => setSensorSample((s) => ({ ...s, temperature_c: Number(e.target.value) }))}
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Vibration (mm/s)</label>
              <input
                type="number"
                step={0.1}
                className="input-field font-mono"
                value={sensorSample.vibration_mms}
                onChange={(e) => setSensorSample((s) => ({ ...s, vibration_mms: Number(e.target.value) }))}
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Pressure (bar)</label>
              <input
                type="number"
                className="input-field font-mono"
                value={sensorSample.pressure_bar}
                onChange={(e) => setSensorSample((s) => ({ ...s, pressure_bar: Number(e.target.value) }))}
              />
            </div>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={saveExp}
              onChange={(e) => setSaveExp(e.target.checked)}
              className="accent-blue-500"
            />
            Log execution to SQLite Experiment History
          </label>
          <button type="button" onClick={() => execute(mode, saveExp)} disabled={loading} className="btn-primary">
            <Play className="h-3.5 w-3.5" /> {loading ? 'Simulating...' : 'Run Quantum Circuit'}
          </button>
        </div>
      </div>

      {/* Circuit Visualization */}
      {result && (
        <>
          <div className="panel p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="panel-title flex items-center gap-2">
                  <Atom className="h-4 w-4 text-cyan-300" /> {result.title}
                </h3>
                <p className="panel-subtitle">{result.purpose_note}</p>
              </div>
              <div className="flex flex-wrap gap-2 text-[11px] font-mono text-slate-300">
                <span className="rounded border border-navy-700 bg-navy-900 px-2 py-0.5">
                  Depth: {result.configuration.circuit_depth}
                </span>
                <span className="rounded border border-navy-700 bg-navy-900 px-2 py-0.5">
                  Shots: {result.configuration.shots}
                </span>
                <span className="rounded border border-navy-700 bg-navy-900 px-2 py-0.5">
                  Runtime: {result.execution_time_ms.toFixed(1)} ms
                </span>
              </div>
            </div>

            <CircuitDiagram
              nQubits={result.circuit.n_qubits}
              qubitLabels={result.circuit.qubit_labels}
              columns={result.circuit.columns}
            />

            <details className="mt-3 rounded-lg border border-navy-700/70 bg-navy-950/60 p-3 text-xs">
              <summary className="cursor-pointer font-medium text-slate-300">
                Show raw Qiskit ASCII circuit diagram
              </summary>
              <pre className="mt-2 overflow-x-auto font-mono text-[11px] text-cyan-200 leading-snug">
                {result.circuit.ascii_diagram}
              </pre>
            </details>
          </div>

          {/* Measurement Histogram & Metadata */}
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
            <div className="panel p-5 xl:col-span-2">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h3 className="panel-title">Measurement Histogram (% of {result.configuration.shots} shots)</h3>
                  <p className="panel-subtitle">Ideal simulator vs illustrative noisy simulator</p>
                </div>
                <Badge variant="simulation">Status: {result.status}</Badge>
              </div>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={result.histogram}>
                    <CartesianGrid vertical={false} stroke="#1f1f1f" />
                    <XAxis dataKey="state" tick={{ fill: '#CDCBCA', fontSize: 11.5, fontFamily: 'JetBrains Mono, monospace' }} tickLine={false} axisLine={false} />
                    <YAxis tick={{ fill: '#757372', fontSize: 10.5 }} tickLine={false} axisLine={false} unit="%" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0d0d0d',
                        border: '1px solid #333333',
                        borderRadius: '6px',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px', color: '#CDCBCA' }} />
                    <Bar dataKey="ideal_pct" name="Ideal Simulator (%)" fill="#CDCBCA" radius={[4, 4, 0, 0]} />
                    {result.configuration.include_noise && result.counts.noisy && (
                      <Bar dataKey="noisy_pct" name="Noisy Simulator (%)" fill="#D41514" radius={[4, 4, 0, 0]} />
                    )}
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="panel p-5 space-y-4">
              <div>
                <h3 className="panel-title">Simulation Configuration &amp; Counts</h3>
                <p className="panel-subtitle">Reproducible local execution metadata</p>
              </div>

              <div className="space-y-1.5 rounded-lg border border-navy-700/70 bg-navy-950/70 p-3 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">Engine</span>
                  <span className="font-mono text-cyan-300">{result.runtime.engine}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Real Hardware?</span>
                  <span className="font-semibold text-amber-300">No (Local Sim)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Qiskit Version</span>
                  <span className="font-mono text-slate-200">{result.runtime.qiskit_version}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Aer Version</span>
                  <span className="font-mono text-slate-200">{result.runtime.aer_version}</span>
                </div>
                {Object.entries(result.metrics).map(([k, v]) => (
                  <div key={k} className="flex justify-between">
                    <span className="text-slate-400 capitalize">{k.replace(/_/g, ' ')}</span>
                    <span className="font-mono text-slate-100">{v !== null ? String(v) : '—'}</span>
                  </div>
                ))}
              </div>

              <div className="max-h-52 overflow-auto rounded-lg border border-navy-700/70">
                <table className="w-full text-left text-xs font-mono">
                  <thead className="bg-navy-900 text-[10px] uppercase text-slate-400">
                    <tr>
                      <th className="px-3 py-2">State</th>
                      <th className="px-3 py-2">Ideal</th>
                      {result.counts.noisy && <th className="px-3 py-2">Noisy</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-navy-800">
                    {result.histogram.map((bin) => (
                      <tr key={bin.state}>
                        <td className="px-3 py-1.5 text-cyan-300">|{bin.state}⟩</td>
                        <td className="px-3 py-1.5 text-slate-200">
                          {bin.ideal_count} ({bin.ideal_pct}%)
                        </td>
                        {result.counts.noisy && (
                          <td className="px-3 py-1.5 text-slate-300">
                            {bin.noisy_count} ({bin.noisy_pct}%)
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Encoded features table for feature map mode */}
          {result.encoded_features && result.z_expectations && (
            <div className="panel p-5">
              <h3 className="panel-title mb-3">Encoded Sensor Angles &amp; Single-Qubit ⟨Z⟩ Expectations</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-navy-700 text-[11px] uppercase tracking-wider text-slate-400">
                    <tr>
                      <th className="px-3 py-2">Qubit</th>
                      <th className="px-3 py-2">Feature</th>
                      <th className="px-3 py-2">Raw Value</th>
                      <th className="px-3 py-2">Normalized [0,1]</th>
                      <th className="px-3 py-2">Angle θ (rad)</th>
                      <th className="px-3 py-2">⟨Z⟩ Expectation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-navy-800 font-mono">
                    {result.encoded_features.map((f, idx) => (
                      <tr key={f.feature}>
                        <td className="px-3 py-2 text-cyan-300">q{idx}</td>
                        <td className="px-3 py-2 font-sans text-slate-200">{f.label}</td>
                        <td className="px-3 py-2 text-slate-300">
                          {f.raw_value} {f.unit}
                        </td>
                        <td className="px-3 py-2 text-slate-300">{f.normalized_0_1}</td>
                        <td className="px-3 py-2 text-blue-300">{f.rotation_rad}</td>
                        <td className="px-3 py-2 text-emerald-300">
                          {result.z_expectations?.[idx]?.expectation_z ?? '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
