import React, { useState } from 'react';
import {
  Activity,
  Atom,
  BookOpen,
  ChevronRight,
  Cpu,
  History,
  LayoutDashboard,
  Menu,
  Scale,
  ShieldCheck,
  X,
} from 'lucide-react';
import { NavPage, QuantumRuntimeStatus } from '../types/api';

interface LayoutProps {
  activePage: NavPage;
  onSelectPage: (page: NavPage) => void;
  apiOnline: boolean | null;
  quantumRuntime: QuantumRuntimeStatus | null;
  children: React.ReactNode;
}

const NAV_GROUPS: Array<{
  heading: string;
  items: Array<{
    id: NavPage;
    label: string;
    icon: React.FC<{ className?: string }>;
  }>;
}> = [
  {
    heading: 'Operations',
    items: [
      { id: 'overview', label: 'Overview', icon: LayoutDashboard },
      { id: 'sensors', label: 'Sensor Monitoring', icon: Activity },
    ],
  },
  {
    heading: 'Evaluation',
    items: [
      { id: 'predict', label: 'Predictive Maintenance', icon: Cpu },
      { id: 'benchmark', label: 'Model Benchmarking', icon: Scale },
      { id: 'quantum', label: 'Quantum Experiment', icon: Atom },
      { id: 'qurf', label: 'QURF Evaluation', icon: ShieldCheck },
    ],
  },
  {
    heading: 'Knowledge',
    items: [
      { id: 'research', label: 'Research Insights', icon: BookOpen },
      { id: 'history', label: 'Experiment History', icon: History },
    ],
  },
];

const ALL_LABELS: Record<NavPage, string> = {
  overview: 'Overview',
  sensors: 'Sensor Monitoring',
  predict: 'Predictive Maintenance',
  benchmark: 'Model Benchmarking',
  quantum: 'Quantum Experiment',
  qurf: 'QURF Evaluation',
  research: 'Research Insights',
  history: 'Experiment History',
};

const BrandMark: React.FC = () => (
  <svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true">
    <rect width="28" height="28" rx="6" fill="#0f0f0f" stroke="#383838" strokeWidth="1" />
    <circle cx="14" cy="14" r="6.5" stroke="#CDCBCA" strokeWidth="1.7" />
    <path d="M17.4 17.4L21.2 21.2" stroke="#D41514" strokeWidth="1.9" strokeLinecap="round" />
    <circle cx="14" cy="14" r="2" fill="#D41514" />
  </svg>
);

export const Layout: React.FC<LayoutProps> = ({
  activePage,
  onSelectPage,
  apiOnline,
  quantumRuntime,
  children,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (id: NavPage) => {
    onSelectPage(id);
    setMobileOpen(false);
  };

  return (
    <div className="flex min-h-screen bg-[#080808]">
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/75 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-60 flex-col border-r border-[#222222] bg-[#0c0c0c] transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-14 items-center justify-between border-b border-[#202020] px-4">
          <button
            type="button"
            onClick={() => handleNav('overview')}
            className="flex items-center gap-2.5 text-left"
          >
            <BrandMark />
            <div className="leading-tight">
              <div className="text-[13.5px] font-semibold tracking-[0.02em] text-[#EBEAE9]">
                Q<span className="text-[#D41514]">-</span>Pulse
              </div>
              <div className="text-[10px] font-medium text-[#757372]">
                Quantum-Classical Lab
              </div>
            </div>
          </button>
          <button
            type="button"
            className="rounded p-1 text-[#8F8D8C] hover:bg-[#1a1a1a] hover:text-white lg:hidden"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {NAV_GROUPS.map((group) => (
            <div key={group.heading}>
              <div className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5E5C5B]">
                {group.heading}
              </div>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = activePage === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNav(item.id)}
                      className={`relative flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] font-medium transition-colors ${
                        active
                          ? 'bg-[#181818] text-white'
                          : 'text-[#8F8D8C] hover:bg-[#141414] hover:text-[#CDCBCA]'
                      }`}
                    >
                      {active && (
                        <span className="absolute inset-y-1.5 left-0 w-[2px] rounded-full bg-[#D41514]" />
                      )}
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          active ? 'text-[#D41514]' : 'text-[#5E5C5B]'
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* System Status Footer */}
        <div className="border-t border-[#202020] px-4 py-3.5 text-[11px]">
          <div className="flex items-center justify-between">
            <span className="text-[#787675]">System API</span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  apiOnline === true
                    ? 'bg-[#CDCBCA]'
                    : apiOnline === false
                      ? 'bg-[#D41514]'
                      : 'bg-[#8F8D8C]'
                }`}
              />
              <span className={apiOnline ? 'text-[#EBEAE9]' : apiOnline === false ? 'text-[#ff8a89]' : 'text-[#8F8D8C]'}>
                {apiOnline ? 'Connected' : apiOnline === false ? 'Offline' : 'Checking'}
              </span>
            </span>
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[#5E5C5B]">
            <span>Quantum Engine</span>
            <span className="font-mono text-[10.5px] text-[#CDCBCA]">
              {quantumRuntime?.qiskit_available
                ? `Qiskit ${quantumRuntime.qiskit_version}`
                : 'Local Sim'}
            </span>
          </div>
          <div className="mt-1 flex items-center justify-between text-[#5E5C5B]">
            <span>Execution</span>
            <span className="text-[10.5px] text-[#8F8D8C]">Local Simulator</span>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-[#202020] bg-[#0c0c0c]/95 px-4 backdrop-blur-sm lg:px-7">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              className="rounded-md border border-[#2a2a2a] bg-[#141414] p-1.5 text-[#CDCBCA] hover:text-white lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-1.5 text-[13px] truncate">
              <span className="hidden text-[#5E5C5B] sm:inline">NTT DATA Research Lab</span>
              <ChevronRight className="hidden h-3.5 w-3.5 text-[#3d3c3c] sm:inline" />
              <span className="font-medium text-[#EBEAE9] truncate">{ALL_LABELS[activePage]}</span>
            </div>
          </div>

          <div className="flex items-center gap-4 text-[11.5px] shrink-0">
            <span className="hidden items-center gap-1.5 text-[#8F8D8C] md:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-[#CDCBCA]" />
              Synthetic sensor data
            </span>
            <span className="hidden h-3.5 w-px bg-[#262626] md:block" />
            <span className="inline-flex items-center gap-1.5 text-[#8F8D8C]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#D41514]" />
              {quantumRuntime?.aer_available
                ? `Aer ${quantumRuntime.aer_version} sim`
                : 'Simulator only'}
            </span>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 lg:px-7 animate-fade-in">
          {children}
        </main>

        <footer className="border-t border-[#1e1e1e] bg-[#0a0a0a] px-4 py-3 text-[11px] text-[#5E5C5B] lg:px-7">
          <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-2">
            <span>Q-Pulse · Educational research prototype for NTT DATA AI Researcher assignment</span>
            <span>Simulated telemetry · Local quantum simulation (not physical hardware) · Proposed QURF checklist</span>
          </div>
        </footer>
      </div>
    </div>
  );
};
