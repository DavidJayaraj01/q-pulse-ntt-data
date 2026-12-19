import React, { useEffect, useState } from 'react';
import { AlertTriangle, BookOpen, ExternalLink, ShieldCheck } from 'lucide-react';
import { api } from '../lib/api';
import { ResearchResponse } from '../types/api';
import { Badge, mapEvidenceVariant } from '../components/Badge';

export const ResearchInsightsPage: React.FC = () => {
  const [data, setData] = useState<ResearchResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getResearch()
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load research insights.'));
  }, []);

  if (error) {
    return (
      <div className="panel border-rose-500/40 p-6 text-sm text-rose-200 flex items-center gap-2">
        <AlertTriangle className="h-4 w-4" /> {error}
      </div>
    );
  }
  if (!data) {
    return <div className="panel p-8 text-center text-sm text-slate-400">Loading research insights...</div>;
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="panel p-6">
        <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-blue-400">
          {data.context}
        </div>
        <h2 className="mt-1.5 text-[22px] font-semibold tracking-[-0.02em] text-white">{data.title}</h2>
        <p className="mt-2 max-w-4xl text-[13.5px] text-slate-300 leading-relaxed">
          <span className="font-medium text-slate-100">Research question:</span> {data.research_question}
        </p>
        <blockquote className="mt-4 border-l-2 border-brand pl-4 text-[13px] italic text-slate-300">
          “{data.core_quote}”
        </blockquote>
      </div>

      {/* 7-Stage Methodology */}
      <div className="panel p-5">
        <h3 className="panel-title mb-3">Seven-Stage Research Methodology (Slide 2)</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
          {data.methodology_stages.map((stage) => (
            <div
              key={stage.step}
              className="rounded-xl border border-navy-700/80 bg-navy-900/75 p-3 flex flex-col"
            >
              <span className="font-mono text-[11px] font-bold text-cyan-300">{stage.step}</span>
              <div className="mt-1 text-xs font-bold tracking-wider text-white">{stage.name}</div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">{stage.summary}</p>
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-navy-800 pt-3">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mr-1">
            Evidence Taxonomy:
          </span>
          {data.evidence_taxonomy.map((ev) => (
            <span key={ev.status} className="inline-flex items-center gap-1.5 text-[11px] text-slate-300">
              <Badge variant={mapEvidenceVariant(ev.status)}>{ev.status}</Badge>
              <span className="hidden md:inline text-slate-500 mr-2">{ev.definition}</span>
            </span>
          ))}
        </div>
      </div>

      {/* Featured Case Study: NTT DATA + Kipu Quantum + Komatsu */}
      <div className="panel overflow-hidden">
        <div className="border-b border-navy-700/70 bg-navy-900/70 px-6 py-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="company-reported">Case Study · Company-Reported PoC</Badge>
              <span className="text-[11px] text-slate-500">{data.case_study.press_release_date}</span>
            </div>
            <h3 className="mt-1.5 text-[16px] font-semibold tracking-[-0.01em] text-white">
              {data.case_study.partners} — {data.case_study.title}
            </h3>
          </div>
          <a
            href={data.case_study.source_url}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary text-xs"
          >
            Official Press Release <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        <div className="p-6 space-y-5">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="rounded-xl border border-navy-700 bg-navy-900/70 p-4">
              <div className="text-[11px] font-bold uppercase tracking-wider text-blue-300">Problem</div>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">{data.case_study.problem}</p>
            </div>
            <div className="rounded-xl border border-navy-700 bg-navy-900/70 p-4">
              <div className="text-[11px] font-bold uppercase tracking-wider text-cyan-300">Approach</div>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">{data.case_study.approach}</p>
            </div>
            <div className="rounded-xl border border-navy-600 bg-navy-950/90 p-4 space-y-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                Company-Reported PoC Outcomes
              </div>
              {data.case_study.outcomes.map((out) => (
                <div key={out.metric}>
                  <div className="text-2xl font-bold text-white">{out.metric}</div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                    <span>{out.label}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs text-amber-100 space-y-2">
            <div className="font-semibold flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-amber-300" /> Critical Validation Assessment
            </div>
            <p className="leading-relaxed">{data.case_study.critical_assessment}</p>
            <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-3">
              {data.case_study.recommended_validation.map((v) => (
                <div key={v.model} className="rounded-lg border border-amber-500/25 bg-navy-950/70 px-3 py-2">
                  <div className="font-semibold text-white">{v.model}</div>
                  <div className="text-[10px] text-slate-400">{v.role}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="text-[11px] text-slate-400">
            Source:{' '}
            <a
              href={data.case_study.source_url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-cyan-300 underline hover:text-cyan-200 break-all"
            >
              {data.case_study.source_url}
            </a>
          </div>
        </div>
      </div>

      {/* Fundamentals Grid */}
      <div className="panel p-5">
        <div className="mb-4">
          <h3 className="panel-title">Quantum Computing Fundamentals</h3>
          <p className="panel-subtitle">Core physics and information concepts behind circuits, gates, and error correction</p>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {data.fundamentals.map((f) => (
            <div key={f.title} className="rounded-xl border border-navy-700/80 bg-navy-900/70 p-4 flex flex-col">
              <h4 className="text-sm font-semibold text-white">{f.title}</h4>
              <div className="mt-2 rounded-md border border-navy-700 bg-navy-950/90 px-2.5 py-1.5 font-mono text-[11px] text-cyan-300">
                {f.formula}
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-slate-300">{f.summary}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Industry Developments Table */}
      <div className="panel overflow-hidden">
        <div className="panel-header">
          <div>
            <h3 className="panel-title">Industry Developments &amp; Hardware Landscape (Slide 5)</h3>
            <p className="panel-subtitle">
              More physical qubits alone is not progress — reliable logical qubits, error rates, and QEC matter most
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-navy-700 bg-navy-900/70 text-[11px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-3">Organization</th>
                <th className="px-4 py-3">Modality</th>
                <th className="px-4 py-3">Published / Announced Development</th>
                <th className="px-4 py-3">Evidence Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-800">
              {data.industry_developments.map((row) => (
                <tr key={row.organization} className="hover:bg-navy-800/40">
                  <td className="px-4 py-3 font-semibold text-white whitespace-nowrap">{row.organization}</td>
                  <td className="px-4 py-3 text-slate-400 whitespace-nowrap">{row.modality}</td>
                  <td className="px-4 py-3 text-slate-200 max-w-xl">
                    <div>{row.development}</div>
                    <div className="mt-1 text-[11px] text-slate-400">{row.note}</div>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={mapEvidenceVariant(row.evidence_status)}>{row.evidence_status}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Applications + PQC Timeline */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-5">
        <div className="panel overflow-hidden xl:col-span-3">
          <div className="panel-header">
            <h3 className="panel-title">Real-World Applications &amp; Maturity (Slide 6)</h3>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="border-b border-navy-700 bg-navy-900/70 text-[11px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-3">Domain</th>
                <th className="px-4 py-3">Potential</th>
                <th className="px-4 py-3">Maturity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-800">
              {data.applications.map((app) => (
                <tr key={app.domain} className="hover:bg-navy-800/35">
                  <td className="px-4 py-3 font-semibold text-white whitespace-nowrap">{app.domain}</td>
                  <td className="px-4 py-3 text-slate-300">{app.potential}</td>
                  <td className="px-4 py-3">
                    <Badge variant={mapEvidenceVariant(app.maturity)}>{app.maturity}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="panel p-5 xl:col-span-2">
          <h3 className="panel-title">Post-Quantum Cryptography (PQC) Timeline</h3>
          <p className="panel-subtitle mb-4">Cybersecurity is the immediate, dated enterprise priority</p>
          <div className="space-y-4">
            {data.pqc_timeline.map((item) => (
              <div key={item.date} className="flex gap-3">
                <div className="flex flex-col items-center">
                  <span className="h-2.5 w-2.5 rounded-full bg-cyan-400 mt-1" />
                  <span className="w-px flex-1 bg-navy-700 mt-1" />
                </div>
                <div className="pb-2">
                  <div className="text-xs font-bold text-cyan-300">{item.date}</div>
                  <p className="mt-0.5 text-xs text-slate-300 leading-relaxed">{item.milestone}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Limitations */}
      <div className="panel p-5">
        <h3 className="panel-title mb-3">Current Quantum Computing Limitations</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.limitations.map((lim) => (
            <div key={lim.title} className="rounded-xl border border-navy-700/80 bg-navy-900/65 p-3.5">
              <div className="text-xs font-semibold text-rose-200">{lim.title}</div>
              <p className="mt-1 text-xs text-slate-400 leading-relaxed">{lim.detail}</p>
            </div>
          ))}
        </div>
      </div>

      {/* References */}
      <div className="panel p-5">
        <h3 className="panel-title mb-3 flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-cyan-300" /> Primary Sources &amp; References
        </h3>
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
          {data.references.map((ref) => (
            <a
              key={ref.label}
              href={ref.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group rounded-lg border border-navy-700 bg-navy-900/60 p-3 text-xs transition hover:border-blue-500/60 hover:bg-navy-800/70"
            >
              <div className="flex items-start justify-between gap-2 font-semibold text-slate-100 group-hover:text-cyan-200">
                <span>{ref.label}</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-500 group-hover:text-cyan-300" />
              </div>
              <p className="mt-1 text-[11px] text-slate-400">{ref.detail}</p>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
};
