import React, { useEffect, useState } from 'react';
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { AlertTriangle, CheckCircle2, Info, Save, ShieldCheck } from 'lucide-react';
import { api, formatDateTime } from '../lib/api';
import {
  QurfDimension,
  QurfDimensionMeta,
  QurfEvaluateResponse,
  QurfEvaluation,
  QurfPreset,
} from '../types/api';
import { Badge } from '../components/Badge';

function computeLocalRecommendation(dimensions: QurfDimension[]) {
  const scores = dimensions.map((d) => d.score);
  const overall = scores.reduce((a, b) => a + b, 0) / Math.max(scores.length, 1);
  const map = Object.fromEntries(dimensions.map((d) => [d.key, d.score]));
  const problem = map.problem_suitability ?? scores[0];
  const hardware = map.hardware_readiness ?? scores[2];
  const validation = map.performance_validation ?? scores[3];
  const business = map.business_value ?? scores[4];

  if (overall >= 3.7 && hardware >= 3 && validation >= 3 && business >= 4) {
    return 'Consider a hybrid quantum-classical approach';
  }
  if (overall >= 2.8 && problem >= 3 && business >= 3) {
    return 'Run a quantum proof of concept';
  }
  if (overall >= 2.2 && (problem >= 3 || business >= 3)) {
    return 'Conduct further research';
  }
  return 'Continue classical computing';
}

export const QurfPage: React.FC = () => {
  const [meta, setMeta] = useState<QurfDimensionMeta[]>([]);
  const [presets, setPresets] = useState<QurfPreset[]>([]);
  const [savedList, setSavedList] = useState<QurfEvaluation[]>([]);

  const [useCaseName, setUseCaseName] = useState('');
  const [summaryNotes, setSummaryNotes] = useState('');
  const [dimensions, setDimensions] = useState<QurfDimension[]>([]);
  const [result, setResult] = useState<QurfEvaluateResponse | null>(null);

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadData = async (applyInitialPreset = false) => {
    try {
      const res = await api.getQurfEvaluations();
      setMeta(res.dimensions_meta);
      setPresets(res.presets);
      setSavedList(res.evaluations);
      if (applyInitialPreset && res.presets.length > 0) {
        applyPreset(res.presets[0]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load QURF checklist.');
    }
  };

  useEffect(() => {
    loadData(true);
  }, []);

  const applyPreset = (p: QurfPreset) => {
    setUseCaseName(p.use_case_name);
    setSummaryNotes(p.summary_notes);
    setDimensions(p.dimensions.map((d) => ({ ...d })));
    setResult(null);
    setMessage(null);
  };

  const updateScore = (idx: number, score: number) => {
    setDimensions((prev) => prev.map((d, i) => (i === idx ? { ...d, score } : d)));
  };

  const updateJustification = (idx: number, justification: string) => {
    setDimensions((prev) => prev.map((d, i) => (i === idx ? { ...d, justification } : d)));
  };

  const handleSaveEvaluation = async () => {
    if (!useCaseName.trim()) {
      setError('Please enter a use-case name before saving.');
      return;
    }
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const res = await api.evaluateQurf({
        use_case_name: useCaseName.trim(),
        dimensions,
        summary_notes: summaryNotes,
        save_evaluation: true,
      });
      setResult(res);
      setMessage(`Evaluation saved to SQLite: "${res.recommendation}" (${res.overall_score}/5.0).`);
      await loadData(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save QURF evaluation.');
    } finally {
      setSaving(false);
    }
  };

  const liveAvg =
    dimensions.length > 0
      ? dimensions.reduce((acc, d) => acc + d.score, 0) / dimensions.length
      : 0;
  const liveRec = dimensions.length === 5 ? computeLocalRecommendation(dimensions) : '—';
  const radarData = dimensions.map((d) => ({
    dimension: d.label.replace(' ', '\n'),
    short: d.label,
    score: d.score,
    fullMark: 5,
  }));

  const liveStrengths = dimensions.filter((d) => d.score >= 4);
  const liveWeaknesses = dimensions.filter((d) => d.score <= 2);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-slate-50">
            QURF — Quantum Use-Case Readiness Framework
          </h2>
          <p className="mt-0.5 text-[13px] text-slate-400">
            Five-dimensional readiness checklist for evaluating whether a problem warrants classical ML, research, a PoC, or hybrid pilot.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {presets.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => applyPreset(p)}
              className="btn-secondary text-xs py-1.5"
            >
              {p.id === 'komatsu_hoist_cable'
                ? 'Load Komatsu Preset'
                : p.id === 'classical_erp_automation'
                  ? 'ERP Control Case'
                  : 'Battery Hybrid Case'}
            </button>
          ))}
        </div>
      </div>

      <div className="callout-slate flex items-start gap-2.5">
        <Info className="h-4 w-4 shrink-0 mt-0.5 text-slate-400" />
        <span>
          <strong className="text-slate-100">Disclosure:</strong> QURF is a proposed research checklist developed specifically for this project
          (aligned with Slide 8 of the NTT DATA AI Researcher assignment). It is <strong className="text-slate-100">not</strong> a validated
          industry-standard framework or formal scoring model.
        </span>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4" /> {error}
        </div>
      )}
      {message && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4" /> {message}
        </div>
      )}

      {/* Main Split: Scoring Form + Live Radar & Recommendation */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
        {/* Form */}
        <div className="panel p-5 space-y-5 xl:col-span-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Use Case Title</label>
            <input
              type="text"
              className="input-field"
              value={useCaseName}
              onChange={(e) => setUseCaseName(e.target.value)}
              placeholder="e.g., Electric Shovel Hoist-Cable Predictive Maintenance"
            />
          </div>

          <div className="space-y-4">
            {dimensions.map((d, idx) => {
              const m = meta.find((x) => x.key === d.key);
              return (
                <div
                  key={d.key}
                  className="rounded-xl border border-navy-700/80 bg-navy-900/65 p-4 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-600/30 text-xs font-bold text-blue-300 border border-blue-500/40">
                          {idx + 1}
                        </span>
                        <h4 className="text-sm font-semibold text-white">{d.label}</h4>
                      </div>
                      {m && <p className="mt-1 text-xs text-slate-400">{m.prompt}</p>}
                    </div>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => updateScore(idx, s)}
                          className={`h-8 w-8 rounded-lg border text-xs font-bold transition ${
                            d.score === s
                              ? s >= 4
                                ? 'border-emerald-400 bg-emerald-500/25 text-emerald-200'
                                : s === 3
                                  ? 'border-blue-400 bg-blue-500/25 text-blue-200'
                                  : 'border-amber-400 bg-amber-500/25 text-amber-200'
                              : 'border-navy-700 bg-navy-950 text-slate-400 hover:border-navy-500 hover:text-white'
                          }`}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                  <textarea
                    rows={2}
                    className="input-field text-xs resize-none"
                    value={d.justification}
                    onChange={(e) => updateJustification(idx, e.target.value)}
                    placeholder={`Written justification for ${d.label} score...`}
                  />
                  {m && (
                    <div className="flex flex-wrap justify-between gap-2 text-[10px] text-slate-500">
                      <span>{m.low_anchor}</span>
                      <span>{m.high_anchor}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Executive Summary Notes</label>
            <textarea
              rows={2}
              className="input-field text-xs"
              value={summaryNotes}
              onChange={(e) => setSummaryNotes(e.target.value)}
              placeholder="Summarize caveats, assumptions, and proposed validation step..."
            />
          </div>

          <div className="flex justify-end">
            <button type="button" onClick={handleSaveEvaluation} disabled={saving} className="btn-primary">
              <Save className="h-3.5 w-3.5" /> {saving ? 'Evaluating & Saving...' : 'Evaluate & Save to SQLite'}
            </button>
          </div>
        </div>

        {/* Radar & Live Assessment */}
        <div className="space-y-5 xl:col-span-2">
          <div className="panel p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Overall Readiness Score
              </span>
              <ShieldCheck className="h-4 w-4 text-cyan-300" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-4xl font-bold text-white font-mono">{liveAvg.toFixed(2)}</span>
              <span className="text-sm text-slate-400">/ 5.00 ({((liveAvg / 5) * 100).toFixed(0)}%)</span>
            </div>
            <div className="mt-3 rounded-lg border border-blue-500/40 bg-blue-500/15 px-3.5 py-2.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-blue-300">
                Recommended Decision Outcome
              </div>
              <div className="mt-0.5 text-sm font-bold text-white">
                {result?.recommendation || liveRec}
              </div>
              {result?.recommendation_rationale && (
                <p className="mt-1 text-xs text-slate-300">{result.recommendation_rationale}</p>
              )}
            </div>

            <div className="mt-4 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData} outerRadius="72%">
                  <PolarGrid stroke="#2a2a2a" />
                  <PolarAngleAxis dataKey="short" tick={{ fill: '#CDCBCA', fontSize: 10 }} />
                  <PolarRadiusAxis domain={[0, 5]} tickCount={6} tick={{ fill: '#757372', fontSize: 10 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0d0d0d',
                      border: '1px solid #333333',
                      borderRadius: '6px',
                      fontSize: '12px',
                    }}
                  />
                  <Radar
                    name="Score"
                    dataKey="score"
                    stroke="#D41514"
                    fill="#D41514"
                    fillOpacity={0.28}
                    strokeWidth={2}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="panel p-5 space-y-4">
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-emerald-300 mb-2">
                Strengths (Score ≥ 4)
              </h4>
              <ul className="space-y-1.5 text-xs text-slate-300">
                {liveStrengths.length > 0 ? (
                  liveStrengths.map((s) => (
                    <li key={s.key} className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3 py-2">
                      <strong>
                        {s.label} ({s.score}/5):
                      </strong>{' '}
                      {s.justification || 'Strong readiness signal.'}
                    </li>
                  ))
                ) : (
                  <li className="text-slate-500">No dimension rated ≥ 4 yet.</li>
                )}
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-amber-300 mb-2">
                Weaknesses / Gaps (Score ≤ 2)
              </h4>
              <ul className="space-y-1.5 text-xs text-slate-300">
                {liveWeaknesses.length > 0 ? (
                  liveWeaknesses.map((w) => (
                    <li key={w.key} className="rounded-lg border border-amber-500/25 bg-amber-500/10 px-3 py-2">
                      <strong>
                        {w.label} ({w.score}/5):
                      </strong>{' '}
                      {w.justification || 'Needs further evidence or mitigation.'}
                    </li>
                  ))
                ) : (
                  <li className="text-slate-500">No dimension rated ≤ 2.</li>
                )}
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Saved Evaluations Table */}
      <div className="panel overflow-hidden">
        <div className="panel-header">
          <div>
            <h3 className="panel-title">Saved QURF Evaluations (SQLite)</h3>
            <p className="panel-subtitle">Click any row to reload its scores and justifications into the editor</p>
          </div>
          <Badge variant="muted">{savedList.length} saved</Badge>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-navy-700 bg-navy-900/70 text-[11px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Use Case</th>
                <th className="px-4 py-3">Overall</th>
                <th className="px-4 py-3">Recommendation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-800">
              {savedList.map((ev) => (
                <tr
                  key={ev.id}
                  onClick={() => {
                    setUseCaseName(ev.use_case_name);
                    setSummaryNotes(ev.summary_notes);
                    setDimensions(ev.dimensions);
                    setResult(null);
                  }}
                  className="cursor-pointer hover:bg-navy-800/50"
                >
                  <td className="px-4 py-3 font-mono text-slate-400 whitespace-nowrap">
                    {formatDateTime(ev.created_at)}
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-200">{ev.use_case_name}</td>
                  <td className="px-4 py-3 font-mono font-bold text-cyan-300">{ev.overall_score.toFixed(2)} / 5</td>
                  <td className="px-4 py-3">
                    <Badge variant="info">{ev.recommendation}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
