'use client';

import React from 'react';
import type { SquareMatrix } from '@/lib/matrix-lab/prng';

interface MatrixGridProps {
  title: string;
  subtitle?: string;
  matrix: SquareMatrix;
  maxDisplay?: number;
  highlightRow?: number | null;
  highlightCol?: number | null;
  highlightCell?: { row: number; col: number } | null;
  activeK?: number | null;
  accent?: 'cobalt' | 'emerald' | 'slate';
  onCellClick?: (row: number, col: number) => void;
}

function formatCellValue(val: number): string {
  if (Object.is(val, -0)) return '0';
  if (Number.isInteger(val)) return String(val);
  const abs = Math.abs(val);
  if (abs !== 0 && (abs < 0.01 || abs >= 10000)) {
    return val.toExponential(2);
  }
  return val.toFixed(2);
}

export function MatrixGrid({
  title,
  subtitle,
  matrix,
  maxDisplay = 6,
  highlightRow = null,
  highlightCol = null,
  highlightCell = null,
  activeK = null,
  accent = 'slate',
  onCellClick,
}: MatrixGridProps) {
  const n = matrix.n;
  const displayN = Math.min(n, maxDisplay);
  const isTruncated = n > maxDisplay;

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-4">
      <div className="flex items-baseline justify-between gap-2 mb-3">
        <span className="text-sm font-semibold text-slate-900">{title}</span>
        <span className="text-xs font-mono tabular-nums text-slate-500">
          {subtitle ?? `${n}×${n}`}
          {isTruncated ? ` · top-left ${displayN}×${displayN}` : ''}
        </span>
      </div>

      <div className="overflow-x-auto">
        <div
          className="inline-grid gap-1 font-mono text-xs tabular-nums"
          style={{
            gridTemplateColumns: `repeat(${displayN}, minmax(3.25rem, 1fr))`,
          }}
        >
          {Array.from({ length: displayN }).map((_, r) =>
            Array.from({ length: displayN }).map((__, c) => {
              const val = matrix.data[r * n + c];
              const isSelectedCell =
                highlightCell !== null && highlightCell.row === r && highlightCell.col === c;
              const isRowMatch = highlightRow === r;
              const isColMatch = highlightCol === c;
              const isActiveKInRow = isRowMatch && activeK === c;
              const isActiveKInCol = isColMatch && activeK === r;

              let cellStyle = 'bg-slate-50 text-slate-800 border-slate-200';
              if (isSelectedCell) {
                cellStyle = 'bg-slate-900 text-white border-slate-900 font-semibold';
              } else if (isActiveKInRow) {
                cellStyle = 'bg-blue-600 text-white border-blue-700 font-semibold';
              } else if (isActiveKInCol) {
                cellStyle = 'bg-emerald-600 text-white border-emerald-700 font-semibold';
              } else if (isRowMatch && accent === 'cobalt') {
                cellStyle = 'bg-blue-50 text-blue-900 border-blue-200';
              } else if (isColMatch && accent === 'emerald') {
                cellStyle = 'bg-emerald-50 text-emerald-900 border-emerald-200';
              }

              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  disabled={!onCellClick}
                  onClick={() => onCellClick?.(r, c)}
                  title={`[${r}, ${c}] = ${val}`}
                  className={`px-2 py-1.5 rounded border text-right transition-colors ${cellStyle} ${
                    onCellClick ? 'cursor-pointer hover:border-slate-400' : 'cursor-default'
                  }`}
                >
                  {formatCellValue(val)}
                </button>
              );
            })
          )}
        </div>
      </div>

      {isTruncated && (
        <p className="mt-2.5 text-[11px] font-mono text-slate-500">
          Preview slice: rows 0..{displayN - 1}, cols 0..{displayN - 1} of {n}×{n} matrix
        </p>
      )}
    </div>
  );
}
