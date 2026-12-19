import React, { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, CheckCircle2, Play, RefreshCw, SlidersHorizontal } from 'lucide-react';
import { api, formatDateTime, formatShortTime } from '../lib/api';
import { SensorsResponse } from '../types/api';
import { Badge, mapEvidenceVariant } from '../components/Badge';

const SENSOR_OPTIONS = [
  { key: 'temperature_c', label: 'Temperature', unit: '°C', color: '#D41514' },
  { key: 'vibration_mms', label: 'Vibration', unit: 'mm/s', color: '#CDCBCA' },
  { key: 'pressure_bar', label: 'Pressure', unit: 'bar', color: '#8F8D8C' },
  { key: 'motor_load_pct', label: 'Motor Load', unit: '%', color: '#EBEAE9' },
  { key: 'operating_hours', label: 'Operating Hours', unit: 'hrs', color: '#e55958' },
] as const;

type SensorKey = (typeof SENSOR_OPTIONS)[number]['key'];

export const SensorMonitoringPage: React.FC = () => {
  const [data, setData] = useState<SensorsResponse | null>(null);
  const [unit, setUnit] = useState<string>('ALL');
  const [selectedSensor, setSelectedSensor] = useState<SensorKey>('temperature_c');
  const [threshold, setThreshold] = useState<number>(70);
  const [scenario, setScenario] = useState<'normal' | 'degrading' | 'critical_spike' | 'mixed'>('degrading');
  const [genUnit, setGenUnit] = useState('SHOVEL-SIM-01');
  const [genCount, setGenCount] = useState(48);
  const [genSeed, setGenSeed] = useState(42);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async (targetUnit = unit, targetThreshold = threshold) => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.sensors({ unit: targetUnit, limit: 150, threshold: targetThreshold });
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load sensor data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(unit, threshold);
  }, [unit, threshold]);

  const handleGenerate = async () => {
    setGenerating(true);
    setError(null);
    setMessage(null);
    try {
      const res = await api.generateSensors({
        count: genCount,
        shovel_unit: genUnit.trim() || 'SHOVEL-SIM-01',
        scenario,
        alert_threshold: threshold,
        seed: genSeed,
        replace_existing: false,
      });
      setMessage(res.message);
      setGenSeed((s) => s + 1);
      await load(unit, threshold);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate simulated readings.');
    } finally {
      setGenerating(false);
    }
  };

  const handleAck = async (alertId: number) => {
    try {
      await api.acknowledgeAlert(alertId);
      await load(unit, threshold);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update alert status.');
    }
  };

  const activeMeta = SENSOR_OPTIONS.find((s) => s.key === selectedSensor)!;
  const sensorThresholds = data?.sensor_metadata[selectedSensor];
  const chartRows = (data?.readings || []).map((r) => ({
    ...r,
    timeLabel: formatShortTime(r.timestamp),
  }));
  const latest = data?.summary.latest_reading;
  const healthPct = latest?.health_index ?? 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-slate-50">
            Industrial Sensor Monitoring
          </h2>
          <p className="mt-0.5 text-[13px] text-slate-400">
            Simulated electric mining shovel hoist-cable telemetry (inspired by Komatsu PoC; not real equipment data).
          </p>
        </div>
        <button type="button" onClick={() => load()} className="btn-secondary">
          <RefreshCw className="h-3.5 w-3.5" /> Refresh Stream
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0" /> {error}
        </div>
      )}
      {message && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> {message}
        </div>
      )}

      {/* Controls Row */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        {/* Equipment Health Indicator */}
        <div className="panel p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Simulated Health Indicator
            </span>
            {latest && <Badge variant={mapEvidenceVariant(latest.status)}>{latest.status}</Badge>}
          </div>
          <div className="my-4 flex items-center gap-5">
            <div className="relative h-24 w-24 shrink-0">
              <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                <circle cx="50" cy="50" r="42" fill="none" stroke="#262626" strokeWidth="9" />
                <circle
                  cx="50"
                  cy="50"
                  r="42"
                  fill="none"
                  stroke={healthPct >= 65 ? '#CDCBCA' : healthPct >= 40 ? '#e55958' : '#D41514'}
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray={`${(healthPct / 100) * 264} 264`}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-lg font-bold text-white">{healthPct.toFixed(0)}%</span>
                <span className="text-[9px] uppercase text-slate-400">Health</span>
              </div>
            </div>
            <div className="space-y-1.5 text-xs">
              <div className="text-slate-300">
                Latest Risk: <span className="font-semibold text-white">{latest?.risk_score.toFixed(1) ?? '—'}%</span>
              </div>
              <div className="text-slate-400">
                Unit: <span className="font-mono text-slate-200">{latest?.shovel_unit ?? '—'}</span>
              </div>
              <div className="text-slate-400">
                Hours: <span className="font-mono text-slate-200">{data?.summary.max_operating_hours.toLocaleString() ?? '—'}</span>
              </div>
              <div className="text-slate-400">
                Exceeding ≥{threshold}%:{' '}
                <span className="font-semibold text-amber-300">{data?.summary.exceeding_threshold ?? 0}</span> /{' '}
                {data?.summary.count ?? 0}
              </div>
            </div>
          </div>

          <div className="border-t border-navy-700/60 pt-3">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="flex items-center gap-1.5 text-slate-300 font-medium">
                <SlidersHorizontal className="h-3.5 w-3.5 text-cyan-300" /> Risk Alert Threshold
              </span>
              <span className="font-mono font-semibold text-amber-300">{threshold}%</span>
            </div>
            <input
              type="range"
              min={35}
              max={95}
              step={1}
              value={threshold}
              onChange={(e) => setThreshold(Number(e.target.value))}
              className="w-full accent-blue-500 cursor-pointer"
            />
          </div>
        </div>

        {/* Synthetic Telemetry Generator */}
        <div className="panel p-5 xl:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="panel-title">Generate Simulated Telemetry Batch</h3>
              <p className="panel-subtitle">Inject realistic wear scenarios and store readings &amp; alerts in SQLite</p>
            </div>
            <Badge variant="muted">Deterministic Seed</Badge>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-400">Simulated Unit</label>
              <select className="input-field" value={genUnit} onChange={(e) => setGenUnit(e.target.value)}>
                <option value="SHOVEL-SIM-01">SHOVEL-SIM-01</option>
                <option value="SHOVEL-SIM-02">SHOVEL-SIM-02</option>
                <option value="SHOVEL-SIM-03">SHOVEL-SIM-03</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-400">Wear Scenario</label>
              <select
                className="input-field"
                value={scenario}
                onChange={(e) => setScenario(e.target.value as any)}
              >
                <option value="normal">Normal Operation</option>
                <option value="degrading">Progressive Cable Wear</option>
                <option value="critical_spike">Critical Load Spike</option>
                <option value="mixed">Mixed Regime</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-400">Sample Count</label>
              <input
                type="number"
                min={10}
                max={200}
                className="input-field font-mono"
                value={genCount}
                onChange={(e) => setGenCount(Number(e.target.value))}
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-400">Random Seed</label>
              <input
                type="number"
                min={0}
                max={99999}
                className="input-field font-mono"
                value={genSeed}
                onChange={(e) => setGenSeed(Number(e.target.value))}
              />
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              Filter View:
              <select
                className="rounded-lg border border-navy-700 bg-navy-900 px-2.5 py-1.5 text-xs text-slate-200"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
              >
                <option value="ALL">All Units</option>
                {(data?.units || []).map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
            <button type="button" onClick={handleGenerate} disabled={generating} className="btn-primary">
              <Play className="h-3.5 w-3.5" /> {generating ? 'Generating...' : 'Generate Readings'}
            </button>
          </div>
        </div>
      </div>

      {/* Sensor Selector & Historical Trend */}
      <div className="panel">
        <div className="panel-header">
          <div>
            <h3 className="panel-title">
              {activeMeta.label} Historical Trend ({activeMeta.unit})
            </h3>
            <p className="panel-subtitle">
              Warning: {sensorThresholds?.warning_threshold ?? '—'} {activeMeta.unit} · Critical:{' '}
              {sensorThresholds?.critical_threshold ?? '—'} {activeMeta.unit}
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {SENSOR_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setSelectedSensor(opt.key)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                  selectedSensor === opt.key
                    ? 'border-blue-500/60 bg-blue-600/25 text-white'
                    : 'border-navy-700 bg-navy-900 text-slate-400 hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
        <div className="h-72 p-4">
          {loading && !data ? (
            <div className="flex h-full items-center justify-center text-sm text-slate-400">Loading trend...</div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartRows}>
                <defs>
                  <linearGradient id="sensorFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={activeMeta.color} stopOpacity={0.3} />
                    <stop offset="95%" stopColor={activeMeta.color} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="#1f1f1f" />
                <XAxis dataKey="timeLabel" tick={{ fill: '#757372', fontSize: 10.5 }} tickLine={false} axisLine={false} minTickGap={26} />
                <YAxis tick={{ fill: '#757372', fontSize: 10.5 }} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0d0d0d',
                    border: '1px solid #333333',
                    borderRadius: '6px',
                    fontSize: '12px',
                  }}
                />
                {sensorThresholds && (
                  <>
                    <ReferenceLine
                      y={sensorThresholds.warning_threshold}
                      stroke="#8F8D8C"
                      strokeDasharray="4 4"
                      label={{ value: 'Warning', fill: '#CDCBCA', fontSize: 10, position: 'insideTopRight' }}
                    />
                    <ReferenceLine
                      y={sensorThresholds.critical_threshold}
                      stroke="#D41514"
                      strokeDasharray="4 4"
                      label={{ value: 'Critical', fill: '#ff8a89', fontSize: 10, position: 'insideTopRight' }}
                    />
                  </>
                )}
                <Area
                  type="monotone"
                  dataKey={selectedSensor}
                  name={`${activeMeta.label} (${activeMeta.unit})`}
                  stroke={activeMeta.color}
                  strokeWidth={2}
                  fill="url(#sensorFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Alert History + Recent Readings */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <div className="panel overflow-hidden">
          <div className="panel-header">
            <h3 className="panel-title">Generated Alerts ({data?.alerts.length ?? 0})</h3>
            <span className="text-[11px] text-slate-400">Click to acknowledge</span>
          </div>
          <div className="max-h-80 overflow-y-auto divide-y divide-navy-800">
            {(data?.alerts || []).length === 0 ? (
              <p className="p-5 text-sm text-slate-400">No alerts triggered for selected filter.</p>
            ) : (
              data!.alerts.map((a) => (
                <div key={a.id} className="flex items-start justify-between gap-3 px-4 py-3 text-xs hover:bg-navy-800/35">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={mapEvidenceVariant(a.severity)}>{a.severity}</Badge>
                      <span className="font-mono text-slate-300">{a.shovel_unit}</span>
                      <span className="text-[10px] text-slate-500">{formatDateTime(a.timestamp)}</span>
                    </div>
                    <p className="mt-1 text-slate-300">{a.message}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleAck(a.id)}
                    className={`shrink-0 rounded-md border px-2.5 py-1 text-[10px] font-semibold transition ${
                      a.acknowledged
                        ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                        : 'border-navy-600 bg-navy-900 text-slate-300 hover:border-blue-500/60'
                    }`}
                  >
                    {a.acknowledged ? 'Ack’d' : 'Acknowledge'}
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="panel overflow-hidden">
          <div className="panel-header">
            <h3 className="panel-title">Latest Telemetry Samples</h3>
            <Badge variant="simulation">Synthetic</Badge>
          </div>
          <div className="max-h-80 overflow-auto">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 border-b border-navy-700/70 bg-navy-900 text-[10px] uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-3 py-2.5">Time</th>
                  <th className="px-3 py-2.5">Temp</th>
                  <th className="px-3 py-2.5">Vib</th>
                  <th className="px-3 py-2.5">Pres</th>
                  <th className="px-3 py-2.5">Load</th>
                  <th className="px-3 py-2.5">Risk</th>
                  <th className="px-3 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-800 font-mono text-[11px]">
                {[...(data?.readings || [])].reverse().slice(0, 25).map((r) => (
                  <tr
                    key={r.id}
                    className={r.exceeds_active_threshold ? 'bg-rose-500/10' : 'hover:bg-navy-800/40'}
                  >
                    <td className="px-3 py-2 text-slate-300 whitespace-nowrap">{formatShortTime(r.timestamp)}</td>
                    <td className="px-3 py-2 text-slate-200">{r.temperature_c}°C</td>
                    <td className="px-3 py-2 text-slate-200">{r.vibration_mms}</td>
                    <td className="px-3 py-2 text-slate-200">{r.pressure_bar}</td>
                    <td className="px-3 py-2 text-slate-200">{r.motor_load_pct}%</td>
                    <td className="px-3 py-2 font-semibold text-amber-300">{r.risk_score}%</td>
                    <td className="px-3 py-2 font-sans">
                      <Badge variant={mapEvidenceVariant(r.status)}>{r.status}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
