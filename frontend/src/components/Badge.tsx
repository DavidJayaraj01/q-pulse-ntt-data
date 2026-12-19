import React from 'react';

type BadgeVariant =
  | 'established'
  | 'roadmap'
  | 'experimental'
  | 'company-reported'
  | 'contested'
  | 'normal'
  | 'warning'
  | 'critical'
  | 'simulation'
  | 'info'
  | 'muted';

const STYLE_MAP: Record<BadgeVariant, { text: string; dot: string; wrap: string }> = {
  established: {
    text: 'text-[#EBEAE9]',
    dot: 'bg-[#CDCBCA]',
    wrap: 'border-[#CDCBCA]/35 bg-[#CDCBCA]/[0.08]',
  },
  roadmap: {
    text: 'text-[#CDCBCA]',
    dot: 'bg-[#8F8D8C]',
    wrap: 'border-[#3d3c3c] bg-[#1a1a1a]',
  },
  experimental: {
    text: 'text-[#EBEAE9]',
    dot: 'bg-[#D41514]',
    wrap: 'border-[#D41514]/40 bg-[#D41514]/[0.10]',
  },
  'company-reported': {
    text: 'text-[#CDCBCA]',
    dot: 'bg-[#9a9897]',
    wrap: 'border-[#383838] bg-[#181818]',
  },
  contested: {
    text: 'text-[#ff8584]',
    dot: 'bg-[#D41514]',
    wrap: 'border-[#D41514]/55 bg-[#D41514]/[0.16]',
  },
  normal: {
    text: 'text-[#EBEAE9]',
    dot: 'bg-[#CDCBCA]',
    wrap: 'border-[#CDCBCA]/25 bg-[#CDCBCA]/[0.06]',
  },
  warning: {
    text: 'text-[#f0c7c6]',
    dot: 'bg-[#e55958]',
    wrap: 'border-[#D41514]/35 bg-[#D41514]/[0.09]',
  },
  critical: {
    text: 'text-[#ff8a89]',
    dot: 'bg-[#D41514]',
    wrap: 'border-[#D41514]/55 bg-[#D41514]/[0.16]',
  },
  simulation: {
    text: 'text-[#CDCBCA]',
    dot: 'bg-[#CDCBCA]',
    wrap: 'border-[#343434] bg-[#161616]',
  },
  info: {
    text: 'text-[#EBEAE9]',
    dot: 'bg-[#D41514]',
    wrap: 'border-[#3d3c3c] bg-[#171717]',
  },
  muted: {
    text: 'text-[#8F8D8C]',
    dot: 'bg-[#5E5C5B]',
    wrap: 'border-[#2a2a2a] bg-[#111111]',
  },
};

export function mapEvidenceVariant(status: string): BadgeVariant {
  const s = status.toLowerCase();
  if (s.includes('establish') || s.includes('active migration')) return 'established';
  if (s.includes('roadmap') || s.includes('long-term')) return 'roadmap';
  if (s.includes('experiment')) return 'experimental';
  if (s.includes('company') || s.includes('not proven')) return 'company-reported';
  if (s.includes('contest')) return 'contested';
  if (s === 'critical') return 'critical';
  if (s === 'warning' || s === 'elevated' || s === 'moderate') return 'warning';
  if (s === 'normal' || s === 'low' || s === 'completed') return 'normal';
  return 'muted';
}

export const Badge: React.FC<{
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
  showDot?: boolean;
}> = ({ children, variant = 'muted', className = '', showDot = true }) => {
  const st = STYLE_MAP[variant];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${st.wrap} ${st.text} ${className}`}
    >
      {showDot && <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${st.dot}`} />}
      {children}
    </span>
  );
};
