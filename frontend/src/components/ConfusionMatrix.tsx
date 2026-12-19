import React from 'react';
import { ConfusionMatrixData } from '../types/api';

interface ConfusionMatrixProps {
  title: string;
  data: ConfusionMatrixData;
  accent?: 'blue' | 'cyan';
}

export const ConfusionMatrix: React.FC<ConfusionMatrixProps> = ({
  title,
  data,
  accent = 'blue',
}) => {
  const total = Math.max(data.tn + data.fp + data.fn + data.tp, 1);

  const cellStyle = (value: number, isCorrect: boolean): React.CSSProperties => {
    const ratio = value / total;
    if (isCorrect) {
      return accent === 'cyan'
        ? {
            backgroundColor: `rgba(205, 203, 202, ${Math.min(0.24, 0.08 + ratio * 0.28)})`,
            borderColor: 'rgba(205, 203, 202, 0.34)',
          }
        : {
            backgroundColor: `rgba(235, 234, 233, ${Math.min(0.22, 0.07 + ratio * 0.25)})`,
            borderColor: 'rgba(205, 203, 202, 0.28)',
          };
    }
    return {
      backgroundColor: `rgba(212, 21, 20, ${Math.min(0.32, 0.08 + ratio * 0.5)})`,
      borderColor: 'rgba(212, 21, 20, 0.4)',
    };
  };

  return (
    <div className="rounded-lg border border-[#262626] bg-[#0e0e0e] p-4">
      <div className="mb-3 flex items-center justify-between">
        <h4 className="text-[12px] font-semibold text-[#EBEAE9]">{title}</h4>
        <span className="font-mono text-[11px] text-[#757372] tabular">n = {total}</span>
      </div>
      <div className="grid grid-cols-[auto_1fr_1fr] gap-2 text-center text-xs">
        <div />
        <div className="pb-1 text-[11px] font-medium text-[#8F8D8C]">Pred: Healthy</div>
        <div className="pb-1 text-[11px] font-medium text-[#8F8D8C]">Pred: Risk</div>

        <div className="flex items-center justify-end pr-2 text-[11px] font-medium text-[#8F8D8C]">
          Actual: Healthy
        </div>
        <div className="rounded-md border p-3" style={cellStyle(data.tn, true)}>
          <div className="text-[10px] font-medium text-[#8F8D8C]">TN</div>
          <div className="mt-0.5 text-xl font-semibold text-white tabular">{data.tn}</div>
          <div className="font-mono text-[10.5px] text-[#CDCBCA] tabular">{((data.tn / total) * 100).toFixed(1)}%</div>
        </div>
        <div className="rounded-md border p-3" style={cellStyle(data.fp, false)}>
          <div className="text-[10px] font-medium text-[#ffb0af]">FP</div>
          <div className="mt-0.5 text-xl font-semibold text-white tabular">{data.fp}</div>
          <div className="font-mono text-[10.5px] text-[#ffd4d3] tabular">{((data.fp / total) * 100).toFixed(1)}%</div>
        </div>

        <div className="flex items-center justify-end pr-2 text-[11px] font-medium text-[#8F8D8C]">
          Actual: Risk
        </div>
        <div className="rounded-md border p-3" style={cellStyle(data.fn, false)}>
          <div className="text-[10px] font-medium text-[#ffb0af]">FN</div>
          <div className="mt-0.5 text-xl font-semibold text-white tabular">{data.fn}</div>
          <div className="font-mono text-[10.5px] text-[#ffd4d3] tabular">{((data.fn / total) * 100).toFixed(1)}%</div>
        </div>
        <div className="rounded-md border p-3" style={cellStyle(data.tp, true)}>
          <div className="text-[10px] font-medium text-[#8F8D8C]">TP</div>
          <div className="mt-0.5 text-xl font-semibold text-white tabular">{data.tp}</div>
          <div className="font-mono text-[10.5px] text-[#CDCBCA] tabular">{((data.tp / total) * 100).toFixed(1)}%</div>
        </div>
      </div>
    </div>
  );
};
