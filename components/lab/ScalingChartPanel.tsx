'use client';

import React, { useState } from 'react';
import { Activity, Info } from 'lucide-react';
import {
  EXPONENT_CLAIMED_RESEARCH,
  EXPONENT_CLASSICAL,
  EXPONENT_STRASSEN,
  type MeasuredSweepPoint,
  type TheoreticalScalingPoint,
} from '@/lib/matrix-lab/scaling';

interface ScalingChartPanelProps {
  theoreticalSeries: TheoreticalScalingPoint[];
  sweepData: MeasuredSweepPoint[];
  leafThreshold: number;
  onRunSweep: () => void;
}

type ChartMode = 'theoretical-ops' | 'measured-runtime';

export function ScalingChartPanel({
  theoreticalSeries,
  sweepData,
  leafThreshold,
  onRunSweep,
}: ScalingChartPanelProps) {
  const [chartMode, setChartMode] = useState<ChartMode>('theoretical-ops');
  const [showMeasuredOverlay, setShowMeasuredOverlay] = useState<boolean>(true);
  const [hoveredN, setHoveredN] = useState<number | null>(null);

  const activeDimensions =
    chartMode === 'theoretical-ops'
      ? theoreticalSeries.map((d) => d.n)
      : sweepData.map((d) => d.n);

  const selectedN = hoveredN ?? activeDimensions[Math.min(5, activeDimensions.length - 1)] ?? 64;

  // SVG Layout Constants
  const width = 760;
  const height = 380;
  const padLeft = 72;
  const padRight = 32;
  const padTop = 28;
  const padBottom = 48;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const r2 = (v: number) => Math.round(v * 100) / 100;

  // X mapping: log2(n)
  const minLog2N = Math.log2(activeDimensions[0] ?? 2);
  const maxLog2N = Math.log2(activeDimensions[activeDimensions.length - 1] ?? 4096);
  const xForN = (n: number) => {
    const t = (Math.log2(n) - minLog2N) / Math.max(1e-6, maxLog2N - minLog2N);
    return r2(padLeft + t * plotW);
  };

  // Y mapping for Theoretical Ops mode (log10)
  const minLog10Ops = Math.log10(Math.pow(2, 2.25)); // ~0.67
  const maxLog10Ops = Math.log10(Math.pow(4096, 3) * 2); // ~11.14
  const yForLog10Val = (val: number, minY: number, maxY: number) => {
    const safeVal = Math.max(val, 1e-6);
    const logVal = Math.log10(safeVal);
    const t = (logVal - minY) / Math.max(1e-6, maxY - minY);
    return r2(padTop + plotH - t * plotH);
  };

  // Runtime bounds for Measured Runtime mode (log10 ms, clamped floor 0.001ms)
  const minRuntimeFloor = 0.001;
  const maxMeasuredMs = Math.max(
    1,
    ...sweepData.flatMap((d) => [d.classicalRuntimeMs, d.strassenRuntimeMs, d.referenceRuntimeMs])
  );
  const minLog10Ms = Math.log10(minRuntimeFloor);
  const maxLog10Ms = Math.ceil(Math.log10(maxMeasuredMs * 1.5));

  const buildPath = (pts: { x: number; y: number }[]) =>
    pts.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(' ');

  const classicalTheoryPts = theoreticalSeries.map((d) => ({
    x: xForN(d.n),
    y: yForLog10Val(d.classicalAsymptotic, minLog10Ops, maxLog10Ops),
  }));
  const strassenTheoryPts = theoreticalSeries.map((d) => ({
    x: xForN(d.n),
    y: yForLog10Val(d.strassenAsymptotic, minLog10Ops, maxLog10Ops),
  }));
  const claimed225Pts = theoreticalSeries.map((d) => ({
    x: xForN(d.n),
    y: yForLog10Val(d.claimed225Projection, minLog10Ops, maxLog10Ops),
  }));

  const measuredClassicalOpsPts = sweepData.map((d) => ({
    n: d.n,
    x: xForN(d.n),
    y: yForLog10Val(d.classicalCounters.totalArithmeticOps, minLog10Ops, maxLog10Ops),
    val: d.classicalCounters.totalArithmeticOps,
  }));
  const measuredStrassenOpsPts = sweepData.map((d) => ({
    n: d.n,
    x: xForN(d.n),
    y: yForLog10Val(d.strassenCounters.totalArithmeticOps, minLog10Ops, maxLog10Ops),
    val: d.strassenCounters.totalArithmeticOps,
  }));

  const runtimeClassicalPts = sweepData.map((d) => ({
    n: d.n,
    x: xForN(d.n),
    y: yForLog10Val(Math.max(minRuntimeFloor, d.classicalRuntimeMs), minLog10Ms, maxLog10Ms),
    val: d.classicalRuntimeMs,
  }));
  const runtimeStrassenPts = sweepData.map((d) => ({
    n: d.n,
    x: xForN(d.n),
    y: yForLog10Val(Math.max(minRuntimeFloor, d.strassenRuntimeMs), minLog10Ms, maxLog10Ms),
    val: d.strassenRuntimeMs,
  }));

  const hoveredTheory = theoreticalSeries.find((d) => d.n === selectedN);
  const hoveredMeasured = sweepData.find((d) => d.n === selectedN);

  const yTicksOps = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  const yTicksMs = Array.from(
    { length: maxLog10Ms - minLog10Ms + 1 },
    (_, idx) => minLog10Ms + idx
  );

  return (
    <section id="scaling" className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 tracking-tight">
            02. Logarithmic Asymptotic Scaling & Empirical Sweep
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Compare theoretical growth exponents (3, log₂7 ≈ 2.807, and 2.25) separately from
            live measured operation counts and wall-clock execution time.
          </p>
        </div>

        <button
          type="button"
          onClick={onRunSweep}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Activity className="w-3.5 h-3.5" />
          Re-run Live Sweep (n = 2..128)
        </button>
      </div>

      {/* Epistemic Boundary Callout (hairline border, no thick left accent) */}
      <div className="bg-amber-50/70 border border-amber-200 rounded-lg p-4 flex items-start gap-3">
        <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <div className="text-xs text-amber-950 leading-relaxed space-y-1">
          <p className="font-semibold">
            Epistemic Boundary: Unvalidated 2.25 Exponent vs. Executed Algorithms
          </p>
          <p>
            The <span className="font-mono font-semibold">n^{EXPONENT_CLAIMED_RESEARCH}</span> curve
            represents a claimed theoretical research projection pending independent validation. No
            executable algorithm achieving exponent 2.25 is implemented or fabricated in this
            laboratory. All empirical counters and runtimes are measured strictly from the executed
            Classical (<span className="font-mono">ω = 3</span>) and Strassen (
            <span className="font-mono">ω = log₂7 ≈ {EXPONENT_STRASSEN.toFixed(4)}</span>)
            implementations.
          </p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-5">
        {/* Chart Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-md">
            <button
              type="button"
              onClick={() => {
                setChartMode('theoretical-ops');
                setHoveredN(null);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                chartMode === 'theoretical-ops'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Log-Log Arithmetic Scaling (Theory + Measured Ops)
            </button>
            <button
              type="button"
              onClick={() => {
                setChartMode('measured-runtime');
                setHoveredN(null);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                chartMode === 'measured-runtime'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Measured Wall-Clock Runtime (ms)
            </button>
          </div>

          {chartMode === 'theoretical-ops' && (
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={showMeasuredOverlay}
                onChange={(e) => setShowMeasuredOverlay(e.target.checked)}
                className="accent-blue-600 rounded"
              />
              Overlay Measured Arithmetic Counts (n = 2..128)
            </label>
          )}
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Interactive SVG Log-Log Chart */}
          <div className="xl:col-span-8">
            <div className="w-full overflow-x-auto">
              <svg
                viewBox={`0 0 ${width} ${height}`}
                className="w-full h-auto min-w-[560px] select-none cursor-crosshair"
                role="img"
                aria-label="Logarithmic scaling comparison chart"
              >
                {/* Horizontal gridlines */}
                {chartMode === 'theoretical-ops'
                  ? yTicksOps.map((pow10) => {
                      const y = yForLog10Val(Math.pow(10, pow10), minLog10Ops, maxLog10Ops);
                      if (y < padTop || y > padTop + plotH) return null;
                      return (
                        <g key={pow10}>
                          <line
                            x1={padLeft}
                            y1={y}
                            x2={padLeft + plotW}
                            y2={y}
                            stroke="#E2E8F0"
                            strokeWidth={1}
                          />
                          <text
                            x={padLeft - 10}
                            y={r2(y + 4)}
                            textAnchor="end"
                            className="fill-slate-500 text-[10px] font-mono"
                          >
                            10^{pow10}
                          </text>
                        </g>
                      );
                    })
                  : yTicksMs.map((pow10) => {
                      const y = yForLog10Val(Math.pow(10, pow10), minLog10Ms, maxLog10Ms);
                      if (y < padTop || y > padTop + plotH) return null;
                      return (
                        <g key={pow10}>
                          <line
                            x1={padLeft}
                            y1={y}
                            x2={padLeft + plotW}
                            y2={y}
                            stroke="#E2E8F0"
                            strokeWidth={1}
                          />
                          <text
                            x={padLeft - 10}
                            y={r2(y + 4)}
                            textAnchor="end"
                            className="fill-slate-500 text-[10px] font-mono"
                          >
                            {Math.pow(10, pow10)} ms
                          </text>
                        </g>
                      );
                    })}

                {/* Vertical gridlines & X labels */}
                {activeDimensions.map((nVal) => {
                  const x = xForN(nVal);
                  const isSelected = nVal === selectedN;
                  return (
                    <g key={nVal}>
                      <line
                        x1={x}
                        y1={padTop}
                        x2={x}
                        y2={padTop + plotH}
                        stroke={isSelected ? '#94A3B8' : '#F1F5F9'}
                        strokeWidth={isSelected ? 1.5 : 1}
                        strokeDasharray={isSelected ? '3 3' : undefined}
                      />
                      <text
                        x={x}
                        y={padTop + plotH + 20}
                        textAnchor="middle"
                        className={`text-[10px] font-mono ${
                          isSelected ? 'fill-slate-900 font-semibold' : 'fill-slate-500'
                        }`}
                      >
                        {nVal}
                      </text>
                    </g>
                  );
                })}

                {/* Axis borders */}
                <line
                  x1={padLeft}
                  y1={padTop}
                  x2={padLeft}
                  y2={padTop + plotH}
                  stroke="#94A3B8"
                  strokeWidth={1}
                />
                <line
                  x1={padLeft}
                  y1={padTop + plotH}
                  x2={padLeft + plotW}
                  y2={padTop + plotH}
                  stroke="#94A3B8"
                  strokeWidth={1}
                />

                {/* Axis Titles */}
                <text
                  x={padLeft + plotW / 2}
                  y={height - 6}
                  textAnchor="middle"
                  className="fill-slate-600 text-[11px] font-sans"
                >
                  Matrix Dimension n (log₂ scale)
                </text>
                <text
                  x={16}
                  y={padTop + plotH / 2}
                  textAnchor="middle"
                  transform={`rotate(-90 16 ${padTop + plotH / 2})`}
                  className="fill-slate-600 text-[11px] font-sans"
                >
                  {chartMode === 'theoretical-ops'
                    ? 'Arithmetic Operations (log₁₀ scale)'
                    : 'Measured Runtime (ms, log₁₀ scale)'}
                </text>

                {chartMode === 'theoretical-ops' ? (
                  <>
                    {/* Classical n^3 curve */}
                    <path
                      d={buildPath(classicalTheoryPts)}
                      fill="none"
                      stroke="#0F172A"
                      strokeWidth={2}
                    />
                    {/* Strassen n^log2(7) curve */}
                    <path
                      d={buildPath(strassenTheoryPts)}
                      fill="none"
                      stroke="#2563EB"
                      strokeWidth={2}
                    />
                    {/* Claimed 2.25 unvalidated theoretical projection */}
                    <path
                      d={buildPath(claimed225Pts)}
                      fill="none"
                      stroke="#D97706"
                      strokeWidth={2}
                      strokeDasharray="5 4"
                    />

                    {/* Measured total arithmetic operation markers */}
                    {showMeasuredOverlay && (
                      <>
                        {measuredClassicalOpsPts.map((pt) => (
                          <circle
                            key={`mc-${pt.n}`}
                            cx={pt.x}
                            cy={pt.y}
                            r={pt.n === selectedN ? 5 : 3.5}
                            fill="#FFFFFF"
                            stroke="#0F172A"
                            strokeWidth={2}
                          />
                        ))}
                        {measuredStrassenOpsPts.map((pt) => (
                          <rect
                            key={`ms-${pt.n}`}
                            x={r2(pt.x - (pt.n === selectedN ? 4.5 : 3))}
                            y={r2(pt.y - (pt.n === selectedN ? 4.5 : 3))}
                            width={pt.n === selectedN ? 9 : 6}
                            height={pt.n === selectedN ? 9 : 6}
                            fill="#2563EB"
                            stroke="#FFFFFF"
                            strokeWidth={1.2}
                          />
                        ))}
                      </>
                    )}
                  </>
                ) : (
                  <>
                    <path
                      d={buildPath(runtimeClassicalPts)}
                      fill="none"
                      stroke="#0F172A"
                      strokeWidth={2}
                    />
                    <path
                      d={buildPath(runtimeStrassenPts)}
                      fill="none"
                      stroke="#2563EB"
                      strokeWidth={2}
                    />
                    {runtimeClassicalPts.map((pt) => (
                      <circle
                        key={`rc-${pt.n}`}
                        cx={pt.x}
                        cy={pt.y}
                        r={pt.n === selectedN ? 5 : 3.5}
                        fill="#FFFFFF"
                        stroke="#0F172A"
                        strokeWidth={2}
                      />
                    ))}
                    {runtimeStrassenPts.map((pt) => (
                      <rect
                        key={`rs-${pt.n}`}
                        x={r2(pt.x - (pt.n === selectedN ? 4.5 : 3))}
                        y={r2(pt.y - (pt.n === selectedN ? 4.5 : 3))}
                        width={pt.n === selectedN ? 9 : 6}
                        height={pt.n === selectedN ? 9 : 6}
                        fill="#2563EB"
                        stroke="#FFFFFF"
                        strokeWidth={1.2}
                      />
                    ))}
                  </>
                )}

                {/* Invisible interactive hit bands for each n */}
                {activeDimensions.map((nVal) => {
                  const x = xForN(nVal);
                  const bandW = r2(plotW / Math.max(1, activeDimensions.length));
                  return (
                    <rect
                      key={`hit-${nVal}`}
                      x={r2(x - bandW / 2)}
                      y={padTop}
                      width={bandW}
                      height={plotH}
                      fill="transparent"
                      onMouseEnter={() => setHoveredN(nVal)}
                      onClick={() => setHoveredN(nVal)}
                    />
                  );
                })}
              </svg>
            </div>

            {/* Legend */}
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 mt-3 pt-3 border-t border-slate-100 text-xs text-slate-700">
              <div className="inline-flex items-center gap-2">
                <span className="w-4 h-0.5 bg-slate-900 inline-block" />
                <span>Classical (ω = {EXPONENT_CLASSICAL})</span>
              </div>
              <div className="inline-flex items-center gap-2">
                <span className="w-4 h-0.5 bg-blue-600 inline-block" />
                <span>Strassen (ω = log₂7 ≈ {EXPONENT_STRASSEN.toFixed(3)})</span>
              </div>
              {chartMode === 'theoretical-ops' && (
                <>
                  <div className="inline-flex items-center gap-2">
                    <span className="w-4 border-t-2 border-dashed border-amber-600 inline-block" />
                    <span className="text-amber-800 font-medium">
                      Claimed Projection (ω = {EXPONENT_CLAIMED_RESEARCH} · Unvalidated)
                    </span>
                  </div>
                  {showMeasuredOverlay && (
                    <div className="inline-flex items-center gap-2 text-slate-600">
                      <span className="w-2.5 h-2.5 rounded-full border-2 border-slate-900 inline-block" />
                      <span>Measured Total Ops (Classical ○ / Strassen ■)</span>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Interactive Crosshair Inspector HUD */}
          <div className="xl:col-span-4 bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-4">
            <div className="flex items-baseline justify-between border-b border-slate-200 pb-2.5">
              <span className="text-xs font-medium text-slate-600">Selected Crosshair</span>
              <span className="text-base font-mono font-semibold tabular-nums text-slate-900">
                n = {selectedN} (2^{Math.log2(selectedN).toFixed(0)})
              </span>
            </div>

            {hoveredTheory && (
              <div className="space-y-2">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                  Theoretical Asymptotic Curves
                </div>
                <div className="space-y-1.5 font-mono text-xs tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-slate-700">n³ (Classical):</span>
                    <span className="font-semibold text-slate-900">
                      {Math.round(hoveredTheory.classicalAsymptotic).toLocaleString('en-US')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-blue-700">n^log₂(7) (Strassen):</span>
                    <span className="font-semibold text-blue-700">
                      {Math.round(hoveredTheory.strassenAsymptotic).toLocaleString('en-US')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-amber-700">n^2.25 (Claimed):</span>
                    <span className="font-semibold text-amber-700">
                      {Math.round(hoveredTheory.claimed225Projection).toLocaleString('en-US')}
                    </span>
                  </div>
                </div>
              </div>
            )}

            <div className="border-t border-slate-200 pt-3 space-y-2">
              <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                Empirical Measurement (Leaf ≤ {leafThreshold})
              </div>
              {hoveredMeasured ? (
                <div className="space-y-1.5 font-mono text-xs tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Classical Total Ops:</span>
                    <span className="text-slate-900">
                      {hoveredMeasured.classicalCounters.totalArithmeticOps.toLocaleString('en-US')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Strassen Total Ops:</span>
                    <span className="text-blue-700">
                      {hoveredMeasured.strassenCounters.totalArithmeticOps.toLocaleString('en-US')}
                    </span>
                  </div>
                  <div className="flex justify-between pt-1 border-t border-slate-200/80">
                    <span className="text-slate-600">Classical Runtime:</span>
                    <span className="text-slate-900">
                      {hoveredMeasured.classicalRuntimeMs.toFixed(3)} ms
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Strassen Runtime:</span>
                    <span className="text-blue-700">
                      {hoveredMeasured.strassenRuntimeMs.toFixed(3)} ms
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Oracle Verified:</span>
                    <span
                      className={
                        hoveredMeasured.allVerified ? 'text-emerald-700 font-semibold' : 'text-rose-700'
                      }
                    >
                      {hoveredMeasured.allVerified ? 'PASS' : 'FAIL'}
                    </span>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-500 leading-relaxed">
                  In-browser empirical sweep covers n = 2..128. Dimension n = {selectedN} shows
                  mathematical projection only.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Empirical Sweep Table */}
        <div className="border border-slate-200 rounded-md overflow-hidden">
          <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-800">
              Live Empirical Sweep Measurements vs. Theoretical Projections (n = 2..128)
            </span>
            <span className="text-[11px] font-mono text-slate-500">
              All outputs verified against Reference oracle
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-white text-slate-500">
                  <th className="py-2 px-4 font-medium">n</th>
                  <th className="py-2 px-3 font-medium text-right">Classical Ops (Measured)</th>
                  <th className="py-2 px-3 font-medium text-right">Strassen Ops (Measured)</th>
                  <th className="py-2 px-3 font-medium text-right">n^2.25 (Theory Only)</th>
                  <th className="py-2 px-3 font-medium text-right">Classical Time</th>
                  <th className="py-2 px-3 font-medium text-right">Strassen Time</th>
                  <th className="py-2 px-4 font-medium text-right">Max |Δ|</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                {sweepData.map((row) => {
                  const theory225 = Math.pow(row.n, EXPONENT_CLAIMED_RESEARCH);
                  const worstErr = Math.max(row.classicalMaxError, row.strassenMaxError);
                  return (
                    <tr
                      key={row.n}
                      onMouseEnter={() => setHoveredN(row.n)}
                      className={`transition-colors ${
                        selectedN === row.n ? 'bg-blue-50/50' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-2 px-4 font-semibold text-slate-900">{row.n}</td>
                      <td className="py-2 px-3 text-right text-slate-800">
                        {row.classicalCounters.totalArithmeticOps.toLocaleString('en-US')}
                      </td>
                      <td className="py-2 px-3 text-right text-blue-700 font-medium">
                        {row.strassenCounters.totalArithmeticOps.toLocaleString('en-US')}
                      </td>
                      <td className="py-2 px-3 text-right text-amber-700">
                        {Math.round(theory225).toLocaleString('en-US')} (unvalidated)
                      </td>
                      <td className="py-2 px-3 text-right text-slate-700">
                        {row.classicalRuntimeMs.toFixed(3)} ms
                      </td>
                      <td className="py-2 px-3 text-right text-slate-700">
                        {row.strassenRuntimeMs.toFixed(3)} ms
                      </td>
                      <td className="py-2 px-4 text-right text-emerald-700">
                        {worstErr.toExponential(1)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
