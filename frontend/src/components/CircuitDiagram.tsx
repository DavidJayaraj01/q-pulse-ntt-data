import React from 'react';
import { CircuitColumn } from '../types/api';

interface CircuitDiagramProps {
  nQubits: number;
  qubitLabels: string[];
  columns: CircuitColumn[];
}

export const CircuitDiagram: React.FC<CircuitDiagramProps> = ({
  nQubits,
  qubitLabels,
  columns,
}) => {
  const leftMargin = 92;
  const colWidth = 78;
  const rowHeight = 56;
  const topMargin = 32;
  const classicalY = topMargin + nQubits * rowHeight + 16;
  const width = Math.max(460, leftMargin + columns.length * colWidth + 44);
  const height = classicalY + 42;

  return (
    <div className="w-full overflow-x-auto rounded-lg border border-[#262626] bg-[#080808] p-4">
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        className="mx-auto block select-none"
        role="img"
        aria-label="Quantum circuit diagram"
      >
        {Array.from({ length: nQubits }).map((_, q) => {
          const y = topMargin + q * rowHeight;
          return (
            <g key={`wire-${q}`}>
              <text
                x={leftMargin - 14}
                y={y + 4}
                textAnchor="end"
                fill="#CDCBCA"
                fontSize={12}
                fontFamily="JetBrains Mono, monospace"
                fontWeight={500}
              >
                {qubitLabels[q] || `q${q}`}
              </text>
              <line x1={leftMargin} y1={y} x2={width - 24} y2={y} stroke="#383838" strokeWidth={1.6} />
            </g>
          );
        })}

        <g>
          <text
            x={leftMargin - 14}
            y={classicalY + 4}
            textAnchor="end"
            fill="#757372"
            fontSize={11.5}
            fontFamily="JetBrains Mono, monospace"
          >
            c ({nQubits})
          </text>
          <line x1={leftMargin} y1={classicalY - 2.2} x2={width - 24} y2={classicalY - 2.2} stroke="#5E5C5B" strokeWidth={1.3} />
          <line x1={leftMargin} y1={classicalY + 2.2} x2={width - 24} y2={classicalY + 2.2} stroke="#5E5C5B" strokeWidth={1.3} />
          <line x1={leftMargin + 12} y1={classicalY + 6} x2={leftMargin + 21} y2={classicalY - 6} stroke="#5E5C5B" strokeWidth={1.3} />
          <text x={leftMargin + 10} y={classicalY - 10} fill="#757372" fontSize={10} fontFamily="JetBrains Mono, monospace">
            {nQubits}
          </text>
        </g>

        {columns.map((col, cIdx) => {
          const cx = leftMargin + 44 + cIdx * colWidth;
          return (
            <g key={`col-${cIdx}-${col.name}`}>
              {col.ops.map((op, oIdx) => {
                if (op.type === 'CNOT' && op.control !== undefined && op.target !== undefined) {
                  const yCtrl = topMargin + op.control * rowHeight;
                  const yTgt = topMargin + op.target * rowHeight;
                  return (
                    <g key={`cx-${oIdx}`}>
                      <line x1={cx} y1={yCtrl} x2={cx} y2={yTgt} stroke="#CDCBCA" strokeWidth={2} />
                      <circle cx={cx} cy={yCtrl} r={5.5} fill="#EBEAE9" />
                      <circle cx={cx} cy={yTgt} r={13} fill="#181818" stroke="#CDCBCA" strokeWidth={1.75} />
                      <line x1={cx - 7} y1={yTgt} x2={cx + 7} y2={yTgt} stroke="#D41514" strokeWidth={2} />
                      <line x1={cx} y1={yTgt - 7} x2={cx} y2={yTgt + 7} stroke="#D41514" strokeWidth={2} />
                    </g>
                  );
                }

                if (op.type === 'M' && op.qubit !== undefined) {
                  const y = topMargin + op.qubit * rowHeight;
                  return (
                    <g key={`m-${oIdx}`}>
                      <line x1={cx - 2} y1={y + 18} x2={cx - 2} y2={classicalY - 4} stroke="#5E5C5B" strokeWidth={1.2} />
                      <line x1={cx + 2} y1={y + 18} x2={cx + 2} y2={classicalY - 4} stroke="#5E5C5B" strokeWidth={1.2} />
                      <polygon points={`${cx - 4.5},${classicalY - 7} ${cx + 4.5},${classicalY - 7} ${cx},${classicalY - 2}`} fill="#757372" />
                      <rect
                        x={cx - 18}
                        y={y - 17}
                        width={36}
                        height={34}
                        rx={5}
                        fill="#181818"
                        stroke="#5E5C5B"
                        strokeWidth={1.25}
                      />
                      <path
                        d={`M ${cx - 10} ${y + 6} A 10 10 0 0 1 ${cx + 10} ${y + 6}`}
                        fill="none"
                        stroke="#CDCBCA"
                        strokeWidth={1.4}
                      />
                      <line x1={cx} y1={y + 6} x2={cx + 7} y2={y - 6} stroke="#D41514" strokeWidth={1.7} />
                      <text x={cx + 10} y={classicalY - 11} fill="#8F8D8C" fontSize={9.5} fontFamily="JetBrains Mono, monospace">
                        {op.cbit}
                      </text>
                    </g>
                  );
                }

                if (op.qubit !== undefined) {
                  const y = topMargin + op.qubit * rowHeight;
                  const isH = op.type === 'H';
                  const isRy = op.type === 'RY';
                  const boxW = isH ? 36 : 62;
                  const fill = isH ? '#D41514' : isRy ? '#222222' : '#181818';
                  const stroke = isH ? '#f05251' : isRy ? '#CDCBCA' : '#5E5C5B';
                  const textFill = isH ? '#ffffff' : isRy ? '#EBEAE9' : '#CDCBCA';
                  return (
                    <g key={`g-${oIdx}`}>
                      <rect
                        x={cx - boxW / 2}
                        y={y - 17}
                        width={boxW}
                        height={34}
                        rx={5}
                        fill={fill}
                        stroke={stroke}
                        strokeWidth={1.15}
                      />
                      <text
                        x={cx}
                        y={y + 4}
                        textAnchor="middle"
                        fill={textFill}
                        fontSize={isH ? 13 : 10}
                        fontFamily="JetBrains Mono, monospace"
                        fontWeight={600}
                      >
                        {op.label}
                      </text>
                    </g>
                  );
                }
                return null;
              })}
            </g>
          );
        })}
      </svg>
    </div>
  );
};
