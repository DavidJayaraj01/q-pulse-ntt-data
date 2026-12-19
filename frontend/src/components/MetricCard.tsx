import React from 'react';
import { LucideIcon } from 'lucide-react';

interface MetricCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  accent?: 'blue' | 'cyan' | 'emerald' | 'amber' | 'rose' | 'indigo';
  statusText?: string;
  onClick?: () => void;
}

const DOT_MAP = {
  blue: 'bg-[#CDCBCA]',
  cyan: 'bg-[#CDCBCA]',
  emerald: 'bg-[#EBEAE9]',
  amber: 'bg-[#D41514]',
  rose: 'bg-[#D41514]',
  indigo: 'bg-[#8F8D8C]',
};

export const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  accent = 'blue',
  statusText,
  onClick,
}) => {
  const interactive = Boolean(onClick);
  return (
    <div
      onClick={onClick}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      onKeyDown={
        interactive
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') onClick?.();
            }
          : undefined
      }
      className={`group flex flex-col justify-between p-4 transition-colors ${
        interactive ? 'cursor-pointer hover:bg-[#191919]' : ''
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11.5px] font-medium text-[#8F8D8C]">{title}</span>
        <Icon className="h-3.5 w-3.5 text-[#5E5C5B] transition-colors group-hover:text-[#CDCBCA]" />
      </div>
      <div className="mt-2.5 flex items-baseline justify-between gap-2">
        <span className="text-[24px] font-semibold leading-none tracking-[-0.02em] text-[#EBEAE9] tabular">
          {value}
        </span>
        {statusText && (
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#CDCBCA]">
            <span className={`h-1.5 w-1.5 rounded-full ${DOT_MAP[accent]}`} />
            {statusText}
          </span>
        )}
      </div>
      {subtitle && (
        <p className="mt-2 text-[11.5px] text-[#787675] truncate" title={subtitle}>
          {subtitle}
        </p>
      )}
    </div>
  );
};
