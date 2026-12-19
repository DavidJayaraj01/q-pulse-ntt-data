import React, { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Atom,
  Cpu,
  Database,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { api, formatDateTime, formatShortTime, pct } from '../lib/api';
import { DashboardResponse, NavPage } from '../types/api';
import { Badge, mapEvidenceVariant } from '../components/Badge';
import { MetricCard } from '../components/MetricCard';

interface OverviewPageProps {
  onNavigate: (page: NavPage) => void;
}

const tooltipStyle = {
  backgroundColor: '#0d0d0d',
  border: '1px solid #333333',
  borderRadius: '6px',
  fontSize: '12px',
  color: '#EBEAE9',
  boxShadow: '0 8px 24px rgba(0,0,0,0.65)',
};

export const OverviewPage: React.FC<OverviewPageProps> = ({ onNavigate }) => {
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.dashboard();
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard telemetry.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading && !data) {
    return (
      <div className="panel flex h-64 items-center justify-center text-sm text-slate-400">
        Loading telemetry and experiment summaries...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="panel border-rose-500/35 p-6">
        <div className="flex items-center gap-2 text-rose-300 text-sm font-medium">
          <AlertTriangle className="h-4 w-4" /> Dashboard Data Unavailable
        </div>
        <p className="mt-2 text-xs text-slate-400">{error || 'No response from backend API.'}</p>
        <button type="button" onClick={load} className="btn-secondary mt-4">
          <RefreshCw className="h-3.5 w-3.5" /> Retry
        </button>
      </div>
    );
  }

  const { kpis, trends, recent_alerts } = data;
  const chartData = trends.map((r) => ({
    ...r,
    timeLabel: formatShortTime(r.timestamp),
  }));
  const latest = trends[trends.length - 1];

  return (
    <div className="space-y-5">
      {/* Compact Executive Page Toolbar */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-slate-50">
            Executive Overview
          </h2>
          <p className="mt-0.5 text-[13px] text-slate-400">
            Electric shovel hoist-cable simulation, classical Random Forest baseline, Qiskit Aer experiment, and QURF readiness.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={load} className="btn-secondary">
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
          <button type="button" onClick={() => onNavigate('benchmark')} className="btn-primary">
            Run Benchmark <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Unified Architectural KPI Strip */}
      <div className="panel overflow-hidden">
        <div className="grid grid-cols-1 divide-y divide-navy-700/70 sm:grid-cols-2 sm:divide-x xl:grid-cols-5 xl:divide-y-0">
          <MetricCard
            title="Sensor Readings"
            value={kpis.total_sensor_readings.toLocaleString()}
            subtitle={`Avg health index ${kpis.avg_health_index}% (simulated)`}
            icon={Database}
            accent="blue"
            statusText="SQLite"
            onClick={() => onNavigate('sensors')}
          />
          <MetricCard
            title="Equipment Risk"
            value={`${kpis.current_equipment_risk.toFixed(1)}%`}
            subtitle={`${kpis.active_alerts} unacknowledged alerts`}
            icon={Activity}
            accent={
              kpis.current_equipment_status === 'critical'
                ? 'rose'
                : kpis.current_equipment_status === 'warning'
                  ? 'amber'
                  : 'emerald'
            }
            statusText={kpis.current_equipment_status.charAt(0).toUpperCase() + kpis.current_equipment_status.slice(1)}
            onClick={() => onNavigate('sensors')}
          />
          <MetricCard
            title="Classical ML (RF)"
            value={kpis.classical_ml ? pct(kpis.classical_ml.f1_score) : 'Ready'}
            subtitle={
              kpis.classical_ml
                ? `F1 score · Acc ${pct(kpis.classical_ml.accuracy)} synthetic`
                : 'No baseline recorded'
            }
            icon={Cpu}
            accent="cyan"
            statusText="Baseline"
            onClick={() => onNavigate('predict')}
          />
          <MetricCard
            title="Quantum Experiment"
            value={kpis.quantum_experiment ? 'Completed' : 'Idle'}
            subtitle={
              data.quantum_runtime.qiskit_available
                ? `Qiskit ${data.quantum_runtime.qiskit_version} · Aer ${data.quantum_runtime.aer_version}`
                : 'Local simulator'
            }
            icon={Atom}
            accent="indigo"
            statusText="Sim only"
            onClick={() => onNavigate('quantum')}
          />
          <MetricCard
            title="QURF Readiness"
            value={kpis.qurf_readiness ? `${kpis.qurf_readiness.overall_score.toFixed(1)} / 5` : 'Pending'}
            subtitle={kpis.qurf_readiness?.recommendation || 'Complete checklist'}
            icon={ShieldCheck}
            accent="amber"
            statusText="Checklist"
            onClick={() => onNavigate('qurf')}
          />
        </div>
      </div>

      {/* Primary Charts Row */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="panel">
          <div className="panel-header">
            <div>
              <h3 className="panel-title">Equipment Health Index</h3>
              <p className="panel-subtitle">Simulated hoist-cable health trajectory (0–100%)</p>
            </div>
            <div className="text-right tabular">
              <div className="text-[15px] font-semibold text-[#EBEAE9]">
                {latest ? `${latest.health_index.toFixed(1)}%` : '—'}
              </div>
              <div className="text-[10.5px] text-[#757372]">Latest</div>
            </div>
          </div>
          <div className="h-[220px] px-3 pb-3 pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 4, right: 12, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="healthGradClean" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#CDCBCA" stopOpacity={0.18} />
                    <stop offset="100%" stopColor="#CDCBCA" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="#1f1f1f" />
                <XAxis
                  dataKey="timeLabel"
                  stroke="#5E5C5B"
                  tick={{ fill: '#757372', fontSize: 10.5 }}
                  tickLine={false}
                  axisLine={false}
                  minTickGap={30}
                />
                <YAxis
                  domain={[0, 100]}
                  stroke="#5E5C5B"
                  tick={{ fill: '#757372', fontSize: 10.5 }}
                  tickLine={false}
                  axisLine={false}
                  unit="%"
                />
                <Tooltip contentStyle={tooltipStyle} />
                <Area
                  type="monotone"
                  dataKey="health_index"
                  name="Health Index (%)"
                  stroke="#CDCBCA"
                  strokeWidth={1.85}
                  fill="url(#healthGradClean)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <div>
              <h3 className="panel-title">Maintenance-Risk Trend</h3>
              <p className="panel-subtitle">Composite heuristic risk score vs. 70% alert limit</p>
            </div>
            <div className="text-right tabular">
              <div className="text-[15px] font-semibold text-[#D41514]">
                {latest ? `${latest.risk_score.toFixed(1)}%` : '—'}
              </div>
              <div className="text-[10.5px] text-[#757372]">Latest</div>
            </div>
          </div>
          <div className="h-[220px] px-3 pb-3 pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 4, right: 12, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="riskGradClean" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#D41514" stopOpacity={0.28} />
                    <stop offset="100%" stopColor="#D41514" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="#1f1f1f" />
                <XAxis
                  dataKey="timeLabel"
                  stroke="#5E5C5B"
                  tick={{ fill: '#757372', fontSize: 10.5 }}
                  tickLine={false}
                  axisLine={false}
                  minTickGap={30}
                />
                <YAxis
                  domain={[0, 100]}
                  stroke="#5E5C5B"
                  tick={{ fill: '#757372', fontSize: 10.5 }}
                  tickLine={false}
                  axisLine={false}
                  unit="%"
                />
                <Tooltip contentStyle={tooltipStyle} />
                <ReferenceLine
                  y={70}
                  stroke="#CDCBCA"
                  strokeDasharray="4 4"
                  strokeOpacity={0.55}
                  label={{ value: '70% threshold', fill: '#CDCBCA', fontSize: 10, position: 'insideTopRight' }}
                />
                <Area
                  type="monotone"
                  dataKey="risk_score"
                  name="Risk Score (%)"
                  stroke="#D41514"
                  strokeWidth={1.9}
                  fill="url(#riskGradClean)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Sensor Strip */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="panel">
          <div className="panel-header">
            <div>
              <h3 className="panel-title">Temperature</h3>
              <p className="panel-subtitle">Bearing &amp; hoist drive</p>
            </div>
            <span className="font-mono text-[13px] font-semibold text-[#EBEAE9] tabular">
              {latest ? `${latest.temperature_c}°C` : '—'}
            </span>
          </div>
          <div className="h-[175px] px-3 pb-3 pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 2, right: 10, left: -16, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="#1f1f1f" />
                <XAxis
                  dataKey="timeLabel"
                  tick={{ fill: '#757372', fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                  minTickGap={34}
                />
                <YAxis tick={{ fill: '#757372', fontSize: 10 }} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Line
                  type="monotone"
                  dataKey="temperature_c"
                  name="Temperature (°C)"
                  stroke="#D41514"
                  strokeWidth={1.8}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <div>
              <h3 className="panel-title">Vibration</h3>
              <p className="panel-subtitle">RMS hoist-drum velocity</p>
            </div>
            <span className="font-mono text-[13px] font-semibold text-[#EBEAE9] tabular">
              {latest ? `${latest.vibration_mms} mm/s` : '—'}
            </span>
          </div>
          <div className="h-[175px] px-3 pb-3 pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 2, right: 10, left: -16, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="#1f1f1f" />
                <XAxis
                  dataKey="timeLabel"
                  tick={{ fill: '#757372', fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                  minTickGap={34}
                />
                <YAxis tick={{ fill: '#757372', fontSize: 10 }} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Line
                  type="monotone"
                  dataKey="vibration_mms"
                  name="Vibration (mm/s)"
                  stroke="#CDCBCA"
                  strokeWidth={1.75}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <div>
              <h3 className="panel-title">Hydraulic Pressure</h3>
              <p className="panel-subtitle">Tension line monitor</p>
            </div>
            <span className="font-mono text-[13px] font-semibold text-[#EBEAE9] tabular">
              {latest ? `${latest.pressure_bar} bar` : '—'}
            </span>
          </div>
          <div className="h-[175px] px-3 pb-3 pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 2, right: 10, left: -16, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="#1f1f1f" />
                <XAxis
                  dataKey="timeLabel"
                  tick={{ fill: '#757372', fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                  minTickGap={34}
                />
                <YAxis tick={{ fill: '#757372', fontSize: 10 }} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Line
                  type="monotone"
                  dataKey="pressure_bar"
                  name="Pressure (bar)"
                  stroke="#858382"
                  strokeWidth={1.75}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Alerts Table */}
      <div className="panel overflow-hidden">
        <div className="panel-header">
          <div>
            <h3 className="panel-title">Recent Threshold Alerts</h3>
            <p className="panel-subtitle">Simulated readings exceeding configured risk threshold</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('sensors')}
            className="inline-flex items-center gap-1 text-[12px] font-medium text-blue-400 transition hover:text-blue-300"
          >
            Inspect sensors <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="overflow-x-auto">
          {recent_alerts.length === 0 ? (
            <p className="p-5 text-xs text-slate-400">No threshold alerts triggered in the current stream.</p>
          ) : (
            <table className="w-full text-left text-[12.5px]">
              <thead className="border-b border-navy-700/60 text-[11px] font-medium text-slate-500">
                <tr>
                  <th className="px-5 py-2.5 font-medium">Timestamp</th>
                  <th className="px-5 py-2.5 font-medium">Unit</th>
                  <th className="px-5 py-2.5 font-medium">Severity</th>
                  <th className="px-5 py-2.5 font-medium">Driver</th>
                  <th className="px-5 py-2.5 font-medium">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-700/50">
                {recent_alerts.map((alert) => (
                  <tr key={alert.id} className="transition-colors hover:bg-navy-800/40">
                    <td className="px-5 py-3 font-mono text-[11.5px] text-slate-400 whitespace-nowrap tabular">
                      {formatDateTime(alert.timestamp)}
                    </td>
                    <td className="px-5 py-3 font-mono text-[12px] text-slate-200 whitespace-nowrap">
                      {alert.shovel_unit}
                    </td>
                    <td className="px-5 py-3">
                      <Badge variant={mapEvidenceVariant(alert.severity)}>
                        {alert.severity.charAt(0).toUpperCase() + alert.severity.slice(1)}
                      </Badge>
                    </td>
                    <td className="px-5 py-3 text-slate-300 whitespace-nowrap">{alert.parameter}</td>
                    <td className="px-5 py-3 text-slate-400">{alert.message.replace(/^\[SIMULATED\]\s*/, '')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};
