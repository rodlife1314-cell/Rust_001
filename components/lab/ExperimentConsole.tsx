'use client';

import React from 'react';
import { CheckCircle2, AlertTriangle, Play, RotateCcw } from 'lucide-react';
import type { MatrixValueDomain } from '@/lib/matrix-lab/prng';
import type { ExecutionResult, VerificationReport } from '@/lib/matrix-lab/algorithms';
import type { GeneratedMatrixPair } from '@/lib/matrix-lab/prng';
import { MatrixGrid } from './MatrixGrid';

export interface ExperimentState {
  pair: GeneratedMatrixPair;
  reference: ExecutionResult;
  classical: ExecutionResult;
  strassen: ExecutionResult;
  verifyClassical: VerificationReport;
  verifyStrassen: VerificationReport;
}

interface ExperimentConsoleProps {
  dimension: number;
  seed: string;
  domain: MatrixValueDomain;
  leafThreshold: number;
  experiment: ExperimentState;
  onDimensionChange: (n: number) => void;
  onSeedChange: (seed: string) => void;
  onDomainChange: (domain: MatrixValueDomain) => void;
  onLeafThresholdChange: (threshold: number) => void;
  onRunExperiment: () => void;
  onResetDefaults: () => void;
}

const DIMENSION_PRESETS = [
  { label: '4', value: 4 },
  { label: '5 (non-2ᵏ)', value: 5 },
  { label: '8', value: 8 },
  { label: '12 (non-2ᵏ)', value: 12 },
  { label: '16', value: 16 },
  { label: '32', value: 32 },
  { label: '64', value: 64 },
];

const SEED_PRESETS = ['omega-001', 'strassen-bench', 'matrix-fixture-7'];

function formatOps(n: number): string {
  return n.toLocaleString('en-US');
}

function formatMs(ms: number): string {
  if (ms < 0.01) return `${ms.toFixed(4)} ms`;
  if (ms < 1) return `${ms.toFixed(3)} ms`;
  return `${ms.toFixed(2)} ms`;
}

export function ExperimentConsole({
  dimension,
  seed,
  domain,
  leafThreshold,
  experiment,
  onDimensionChange,
  onSeedChange,
  onDomainChange,
  onLeafThresholdChange,
  onRunExperiment,
  onResetDefaults,
}: ExperimentConsoleProps) {
  const { pair, reference, classical, strassen, verifyClassical, verifyStrassen } = experiment;
  const multRatio =
    classical.counters.multiplications > 0
      ? (strassen.counters.multiplications / classical.counters.multiplications) * 100
      : 100;
  const totalRatio =
    classical.counters.totalArithmeticOps > 0
      ? (strassen.counters.totalArithmeticOps / classical.counters.totalArithmeticOps) * 100
      : 100;
  const isNonPowerOfTwo = strassen.counters.paddedDimension !== pair.n;

  return (
    <section id="experiment" className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 tracking-tight">
            01. Deterministic Experiment Console
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Configure matrix dimension and PRNG seed to compare exact scalar operation counts,
            independent numerical verification, and empirical runtime.
          </p>
        </div>
        <div className="text-xs font-mono tabular-nums text-slate-500">
          Seed Hash: 0x{pair.seedHash.toString(16).padStart(8, '0').toUpperCase()} · Tolerance:{' '}
          {verifyStrassen.tolerance === 0 ? '0 (Exact)' : verifyStrassen.tolerance.toExponential(0)}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Control Column */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-5 space-y-5">
          <div>
            <div className="flex items-center justify-between mb-2">
              <label htmlFor="matrix-dim-slider" className="text-sm font-medium text-slate-800">
                Matrix Dimension (n × n)
              </label>
              <span className="text-sm font-mono font-semibold tabular-nums text-blue-700">
                {dimension} × {dimension}
              </span>
            </div>
            <input
              id="matrix-dim-slider"
              type="range"
              min={2}
              max={128}
              value={dimension}
              onChange={(e) => onDimensionChange(Number(e.target.value))}
              className="w-full accent-blue-600 cursor-pointer"
            />
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 mt-1">
              <span>2×2</span>
              <span>64×64</span>
              <span>128×128</span>
            </div>
            <div className="flex flex-wrap gap-1.5 mt-3">
              {DIMENSION_PRESETS.map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => onDimensionChange(preset.value)}
                  className={`px-2.5 py-1 text-xs font-mono rounded border transition-colors whitespace-nowrap shrink-0 ${
                    dimension === preset.value
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4">
            <label htmlFor="seed-input" className="block text-sm font-medium text-slate-800 mb-1.5">
              Deterministic Random Seed
            </label>
            <input
              id="seed-input"
              type="text"
              value={seed}
              onChange={(e) => onSeedChange(e.target.value)}
              placeholder="omega-001"
              className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
            />
            <div className="flex flex-wrap gap-1.5 mt-2">
              {SEED_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onSeedChange(preset)}
                  className={`px-2 py-1 text-[11px] font-mono rounded border transition-colors whitespace-nowrap shrink-0 ${
                    seed === preset
                      ? 'bg-blue-50 text-blue-800 border-blue-300'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4">
            <span className="block text-sm font-medium text-slate-800 mb-2">Entry Value Domain</span>
            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-md">
              {(
                [
                  { id: 'integer', label: 'Int [-9,9]' },
                  { id: 'decimal-2', label: 'Dec [-5,5]' },
                  { id: 'unit-float', label: 'Float [-1,1]' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onDomainChange(opt.id)}
                  className={`px-2 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                    domain === opt.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4">
            <span className="block text-sm font-medium text-slate-800 mb-1">
              Strassen Leaf Crossover Threshold
            </span>
            <p className="text-xs text-slate-500 mb-2">
              Size ≤ threshold switches to classical base multiplication. Use 1 for pure Strassen.
            </p>
            <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-md">
              {[1, 4, 8, 16].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => onLeafThresholdChange(t)}
                  className={`px-2 py-1.5 text-xs font-mono font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                    leafThreshold === t
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t === 1 ? '1 (Pure)' : `≤ ${t}`}
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4 flex items-center gap-2">
            <button
              type="button"
              onClick={onRunExperiment}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="w-4 h-4" />
              Run Experiment
            </button>
            <button
              type="button"
              onClick={onResetDefaults}
              title="Reset to default parameters"
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reset
            </button>
          </div>
        </aside>

        {/* Right Inspection Stage */}
        <div className="lg:col-span-8 space-y-6">
          {/* Summary KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <div className="text-xs text-slate-500">Input / Padded Size</div>
              <div className="text-xl font-mono font-semibold tabular-nums text-slate-900 mt-1">
                {pair.n}×{pair.n}
              </div>
              <div className="text-xs font-mono text-slate-500 mt-1">
                {isNonPowerOfTwo
                  ? `Strassen padded → ${strassen.counters.paddedDimension}×${strassen.counters.paddedDimension}`
                  : 'Exact power of 2'}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <div className="text-xs text-slate-500">Classical Multiplications</div>
              <div className="text-xl font-mono font-semibold tabular-nums text-slate-900 mt-1">
                {formatOps(classical.counters.multiplications)}
              </div>
              <div className="text-xs font-mono text-slate-500 mt-1">
                Exact n³ ({formatOps(pair.n * pair.n * pair.n)})
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <div className="text-xs text-slate-500">Strassen Multiplications</div>
              <div className="text-xl font-mono font-semibold tabular-nums text-blue-700 mt-1">
                {formatOps(strassen.counters.multiplications)}
              </div>
              <div className="text-xs font-mono text-slate-500 mt-1">
                {multRatio.toFixed(1)}% of classical mults
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <div className="text-xs text-slate-500">Oracle Verification</div>
              <div className="mt-1 flex items-center gap-1.5">
                {verifyClassical.passed && verifyStrassen.passed ? (
                  <>
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    <span className="text-lg font-semibold text-emerald-700">Verified</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
                    <span className="text-lg font-semibold text-rose-700">Mismatch</span>
                  </>
                )}
              </div>
              <div className="text-xs font-mono tabular-nums text-slate-500 mt-1">
                Max Δ: {Math.max(verifyClassical.maxAbsError, verifyStrassen.maxAbsError).toExponential(2)}
              </div>
            </div>
          </div>

          {/* Exact Arithmetic Operation Counters Table */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70">
              <h3 className="text-sm font-semibold text-slate-900">
                Exact Arithmetic Operation Counters (Algorithmic Complexity)
              </h3>
              <span className="text-xs font-mono text-slate-500">
                Hardware-independent scalar operation instrumentation
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500 bg-white">
                    <th className="py-2.5 px-5 font-medium">Operation Metric</th>
                    <th className="py-2.5 px-4 font-medium text-right">Classical O(n³)</th>
                    <th className="py-2.5 px-4 font-medium text-right">
                      Strassen O(n^log₂7)
                    </th>
                    <th className="py-2.5 px-5 font-medium text-right">Strassen / Classical</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono text-xs tabular-nums">
                  <tr>
                    <td className="py-2.5 px-5 font-sans text-sm text-slate-800">
                      Scalar Multiplications
                    </td>
                    <td className="py-2.5 px-4 text-right text-slate-900">
                      {formatOps(classical.counters.multiplications)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-semibold text-blue-700">
                      {formatOps(strassen.counters.multiplications)}
                    </td>
                    <td className="py-2.5 px-5 text-right text-slate-600">
                      {multRatio.toFixed(2)}%
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-5 font-sans text-sm text-slate-800">
                      Scalar Additions
                    </td>
                    <td className="py-2.5 px-4 text-right text-slate-900">
                      {formatOps(classical.counters.additions)}
                    </td>
                    <td className="py-2.5 px-4 text-right text-slate-900">
                      {formatOps(strassen.counters.additions)}
                    </td>
                    <td className="py-2.5 px-5 text-right text-slate-600">
                      {classical.counters.additions > 0
                        ? `${((strassen.counters.additions / classical.counters.additions) * 100).toFixed(2)}%`
                        : '—'}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-5 font-sans text-sm text-slate-800">
                      Scalar Subtractions
                    </td>
                    <td className="py-2.5 px-4 text-right text-slate-500">0</td>
                    <td className="py-2.5 px-4 text-right text-slate-900">
                      {formatOps(strassen.counters.subtractions)}
                    </td>
                    <td className="py-2.5 px-5 text-right text-slate-500">Strassen-only</td>
                  </tr>
                  <tr className="bg-slate-50/70 font-semibold">
                    <td className="py-2.5 px-5 font-sans text-sm text-slate-900">
                      Total Arithmetic Operations
                    </td>
                    <td className="py-2.5 px-4 text-right text-slate-900">
                      {formatOps(classical.counters.totalArithmeticOps)}
                    </td>
                    <td className="py-2.5 px-4 text-right text-slate-900">
                      {formatOps(strassen.counters.totalArithmeticOps)}
                    </td>
                    <td className="py-2.5 px-5 text-right text-slate-800">
                      {totalRatio.toFixed(2)}%
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-5 font-sans text-sm text-slate-700">
                      Recursive Invocations
                    </td>
                    <td className="py-2.5 px-4 text-right text-slate-500">0 (iterative)</td>
                    <td className="py-2.5 px-4 text-right text-slate-800">
                      {formatOps(strassen.counters.recursiveCalls)}
                    </td>
                    <td className="py-2.5 px-5 text-right text-slate-500">
                      Leaf ≤ {strassen.counters.leafThreshold}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Independent Numerical Verification & Runtime Separation */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Independent Numerical Verification */}
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-slate-900">
                  Independent Oracle Verification
                </h3>
                <span className="text-[11px] font-mono text-slate-500">vs. Reference Loop</span>
              </div>
              <div className="space-y-3 text-xs">
                {[verifyClassical, verifyStrassen].map((rep) => (
                  <div
                    key={rep.algorithm}
                    className="p-3 rounded-md bg-slate-50 border border-slate-200 space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-800 capitalize">
                        {rep.algorithm} Output
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 font-mono font-medium ${
                          rep.passed ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {rep.passed ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" /> PASS
                          </>
                        ) : (
                          <>
                            <AlertTriangle className="w-3.5 h-3.5" /> FAIL
                          </>
                        )}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-x-3 gap-y-1 font-mono tabular-nums text-slate-600 pt-1">
                      <span>Max |Δ|: {rep.maxAbsError.toExponential(2)}</span>
                      <span>Frobenius: {rep.frobeniusError.toExponential(2)}</span>
                      <span>Rel Error: {rep.relativeError.toExponential(2)}</span>
                      <span>Mismatches: {rep.mismatchCount}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Wall-Clock Runtime Panel */}
            <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Measured Wall-Clock Runtime
                  </h3>
                  <span className="text-[11px] font-mono text-amber-700">
                    Empirical Timing ≠ Complexity
                  </span>
                </div>
                <div className="space-y-2.5 font-mono text-xs tabular-nums">
                  <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                    <span className="font-sans text-slate-700">Reference Oracle</span>
                    <span className="text-slate-900 font-medium">{formatMs(reference.runtimeMs)}</span>
                  </div>
                  <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                    <span className="font-sans text-slate-700">Classical (instrumented)</span>
                    <span className="text-slate-900 font-medium">{formatMs(classical.runtimeMs)}</span>
                  </div>
                  <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                    <span className="font-sans text-slate-700">
                      Strassen (leaf ≤ {strassen.counters.leafThreshold})
                    </span>
                    <span className="text-blue-700 font-semibold">{formatMs(strassen.runtimeMs)}</span>
                  </div>
                </div>
              </div>
              <p className="text-xs text-slate-500 mt-4 leading-relaxed">
                Runtime reflects JavaScript TypedArray allocations, recursion frames, and browser JIT
                state. At small n, Strassen&apos;s recursive overhead exceeds its multiplication savings
                until larger crossover dimensions.
              </p>
            </div>
          </div>

          {/* Matrix Previews */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <MatrixGrid title="Matrix A" matrix={pair.A} />
            <MatrixGrid title="Matrix B" matrix={pair.B} />
            <MatrixGrid title="Verified Product C" matrix={strassen.result} />
          </div>
        </div>
      </div>
    </section>
  );
}
