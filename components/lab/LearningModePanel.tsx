'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
} from 'lucide-react';
import { generateMatrixPair } from '@/lib/matrix-lab/prng';
import {
  buildClassicalSteps,
  buildStrassenDecomposition,
} from '@/lib/matrix-lab/learning';
import { multiplyReference } from '@/lib/matrix-lab/algorithms';
import { MatrixGrid } from './MatrixGrid';

interface LearningModePanelProps {
  seed: string;
}

type LearningAlgorithm = 'classical' | 'strassen';

function formatBlockMatrix(block: number[][]): string {
  return block.map((r) => `[${r.join(', ')}]`).join('\n');
}

export function LearningModePanel({ seed }: LearningModePanelProps) {
  const [learnDim, setLearnDim] = useState<2 | 3 | 4>(3);
  const [mode, setMode] = useState<LearningAlgorithm>('classical');
  const [stepIdx, setStepIdx] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [selectedStrassenTerm, setSelectedStrassenTerm] = useState<number>(0);

  const pair = useMemo(
    () => generateMatrixPair(learnDim, `${seed}:learn:${learnDim}`, 'integer'),
    [learnDim, seed]
  );

  const reference = useMemo(() => multiplyReference(pair.A, pair.B), [pair]);
  const classicalSteps = useMemo(() => buildClassicalSteps(pair.A, pair.B), [pair]);
  const strassenDecomp = useMemo(() => buildStrassenDecomposition(pair.A, pair.B), [pair]);

  const safeStepIdx = Math.min(stepIdx, Math.max(0, classicalSteps.length - 1));
  const currentStep = classicalSteps[safeStepIdx];

  useEffect(() => {
    if (!isPlaying || mode !== 'classical') return;
    const timer = setInterval(() => {
      setStepIdx((prev) => {
        if (prev >= classicalSteps.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 650);
    return () => clearInterval(timer);
  }, [isPlaying, mode, classicalSteps.length]);

  const handleSelectDim = (d: 2 | 3 | 4) => {
    setIsPlaying(false);
    setLearnDim(d);
    setStepIdx(0);
    setSelectedStrassenTerm(0);
  };

  // Partial C matrix reflecting completed cells up to currentStep
  const partialC = useMemo(() => {
    const data = new Float64Array(learnDim * learnDim);
    for (let s = 0; s <= safeStepIdx; s++) {
      const st = classicalSteps[s];
      data[st.row * learnDim + st.col] = st.partialSumAfter;
    }
    return { n: learnDim, data };
  }, [classicalSteps, learnDim, safeStepIdx]);

  // Collect all k terms computed so far for current (row, col)
  const currentCellTerms = useMemo(() => {
    if (!currentStep) return [];
    return classicalSteps.filter(
      (s) =>
        s.row === currentStep.row &&
        s.col === currentStep.col &&
        s.stepIndex <= currentStep.stepIndex
    );
  }, [classicalSteps, currentStep]);

  const activeTerm = strassenDecomp.terms[selectedStrassenTerm] ?? strassenDecomp.terms[0];

  return (
    <section id="learning" className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 tracking-tight">
            03. Interactive Learning Mode
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Inspect individual row-by-column inner products and intermediate Strassen quadrant
            algebra on small integer matrices.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-md">
            {([2, 3, 4] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => handleSelectDim(d)}
                className={`px-3 py-1.5 text-xs font-mono font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  learnDim === d
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {d}×{d}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-md">
            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setMode('classical');
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'classical'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Classical Row × Column
            </button>
            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setMode('strassen');
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'strassen'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Strassen 7-Product Algebra
            </button>
          </div>
        </div>
      </div>

      {mode === 'classical' && currentStep ? (
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-6">
          {/* Playback Controls */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setStepIdx(0);
                }}
                aria-label="First step"
                className="p-2 rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 cursor-pointer"
              >
                <SkipBack className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setStepIdx((p) => Math.max(0, p - 1));
                }}
                aria-label="Previous step"
                className="p-2 rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (safeStepIdx >= classicalSteps.length - 1) {
                    setStepIdx(0);
                  }
                  setIsPlaying((p) => !p);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {isPlaying ? 'Pause' : 'Play'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setStepIdx((p) => Math.min(classicalSteps.length - 1, p + 1));
                }}
                aria-label="Next step"
                className="p-2 rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setStepIdx(classicalSteps.length - 1);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-2 rounded border border-slate-200 bg-white hover:bg-slate-50 text-xs text-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Complete
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-5 text-xs font-mono tabular-nums text-slate-600">
              <span>
                Step {safeStepIdx + 1} / {classicalSteps.length}
              </span>
              <span>
                Mults:{' '}
                <strong className="text-slate-900">{currentStep.cumulativeMultiplications}</strong>
              </span>
              <span>
                Adds:{' '}
                <strong className="text-slate-900">{currentStep.cumulativeAdditions}</strong>
              </span>
            </div>
          </div>

          {/* Interactive Matrix Visuals */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <MatrixGrid
              title={`Matrix A (Row ${currentStep.row} active)`}
              matrix={pair.A}
              highlightRow={currentStep.row}
              activeK={currentStep.k}
              accent="cobalt"
            />
            <MatrixGrid
              title={`Matrix B (Col ${currentStep.col} active)`}
              matrix={pair.B}
              highlightCol={currentStep.col}
              activeK={currentStep.k}
              accent="emerald"
            />
            <MatrixGrid
              title="Output C (click any cell to jump)"
              matrix={partialC}
              highlightCell={{ row: currentStep.row, col: currentStep.col }}
              onCellClick={(r, c) => {
                setIsPlaying(false);
                const idx = classicalSteps.findIndex(
                  (s) => s.row === r && s.col === c && s.isCellComplete
                );
                if (idx >= 0) setStepIdx(idx);
              }}
            />
          </div>

          {/* Live Inner-Product Equation Trace */}
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-slate-800">
                Active Inner Product: C[{currentStep.row}, {currentStep.col}] = Row{' '}
                {currentStep.row}(A) · Col {currentStep.col}(B)
              </div>
              <div className="text-xs font-mono tabular-nums text-slate-500">
                Reference Final Value: {reference.result.data[currentStep.row * learnDim + currentStep.col]}
              </div>
            </div>

            <div className="font-mono text-sm tabular-nums text-slate-900 overflow-x-auto py-1">
              <span className="text-slate-500">
                C[{currentStep.row},{currentStep.col}] ={' '}
              </span>
              {currentCellTerms.map((term, i) => (
                <React.Fragment key={term.stepIndex}>
                  {i > 0 && <span className="text-slate-400"> + </span>}
                  <span
                    className={
                      term.k === currentStep.k
                        ? 'px-1.5 py-0.5 rounded bg-blue-100 text-blue-900 font-semibold'
                        : 'text-slate-700'
                    }
                  >
                    ({term.aVal} × {term.bVal})
                  </span>
                </React.Fragment>
              ))}
              <span className="text-slate-400"> = </span>
              <span className="font-semibold text-slate-900">{currentStep.partialSumAfter}</span>
            </div>

            <div className="text-xs font-mono tabular-nums text-slate-600 flex flex-wrap gap-x-6 gap-y-1">
              <span>
                Current k = {currentStep.k}: {currentStep.aVal} × {currentStep.bVal} ={' '}
                {currentStep.product}
              </span>
              <span>
                Accumulator:{' '}
                {currentStep.k === 0
                  ? `initialized to ${currentStep.product} (0 additions)`
                  : `${currentStep.partialSumBefore} + ${currentStep.product} = ${currentStep.partialSumAfter} (+1 addition)`}
              </span>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="text-sm font-medium text-slate-800">
              Top-Level Strassen Quadrant Partitioning ({learnDim}×{learnDim}
              {strassenDecomp.paddedDimension !== learnDim
                ? ` zero-padded to ${strassenDecomp.paddedDimension}×${strassenDecomp.paddedDimension}`
                : ''}
              )
            </div>
            <div className="text-xs font-mono text-slate-500">
              7 Recursive Products M₁..M₇ · 4 Recombined Quadrants
            </div>
          </div>

          {/* Quadrant Inputs */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-3.5 rounded-md bg-slate-50 border border-slate-200">
              <div className="text-xs font-semibold text-slate-800 mb-2">Matrix A Quadrants</div>
              <div className="grid grid-cols-2 gap-2 font-mono text-xs tabular-nums">
                <div className="bg-white border border-slate-200 rounded p-2">
                  <div className="text-[11px] text-slate-500 mb-1">A₁₁</div>
                  <pre className="text-slate-900">{formatBlockMatrix(strassenDecomp.A11)}</pre>
                </div>
                <div className="bg-white border border-slate-200 rounded p-2">
                  <div className="text-[11px] text-slate-500 mb-1">A₁₂</div>
                  <pre className="text-slate-900">{formatBlockMatrix(strassenDecomp.A12)}</pre>
                </div>
                <div className="bg-white border border-slate-200 rounded p-2">
                  <div className="text-[11px] text-slate-500 mb-1">A₂₁</div>
                  <pre className="text-slate-900">{formatBlockMatrix(strassenDecomp.A21)}</pre>
                </div>
                <div className="bg-white border border-slate-200 rounded p-2">
                  <div className="text-[11px] text-slate-500 mb-1">A₂₂</div>
                  <pre className="text-slate-900">{formatBlockMatrix(strassenDecomp.A22)}</pre>
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-md bg-slate-50 border border-slate-200">
              <div className="text-xs font-semibold text-slate-800 mb-2">Matrix B Quadrants</div>
              <div className="grid grid-cols-2 gap-2 font-mono text-xs tabular-nums">
                <div className="bg-white border border-slate-200 rounded p-2">
                  <div className="text-[11px] text-slate-500 mb-1">B₁₁</div>
                  <pre className="text-slate-900">{formatBlockMatrix(strassenDecomp.B11)}</pre>
                </div>
                <div className="bg-white border border-slate-200 rounded p-2">
                  <div className="text-[11px] text-slate-500 mb-1">B₁₂</div>
                  <pre className="text-slate-900">{formatBlockMatrix(strassenDecomp.B12)}</pre>
                </div>
                <div className="bg-white border border-slate-200 rounded p-2">
                  <div className="text-[11px] text-slate-500 mb-1">B₂₁</div>
                  <pre className="text-slate-900">{formatBlockMatrix(strassenDecomp.B21)}</pre>
                </div>
                <div className="bg-white border border-slate-200 rounded p-2">
                  <div className="text-[11px] text-slate-500 mb-1">B₂₂</div>
                  <pre className="text-slate-900">{formatBlockMatrix(strassenDecomp.B22)}</pre>
                </div>
              </div>
            </div>
          </div>

          {/* 7 Intermediate Product Selector */}
          <div className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {strassenDecomp.terms.map((t, idx) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedStrassenTerm(idx)}
                  className={`px-3 py-1.5 text-xs font-mono rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedStrassenTerm === idx
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {t.id}
                </button>
              ))}
            </div>

            {activeTerm && (
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-mono text-sm font-semibold text-slate-900">
                    {activeTerm.id} = {activeTerm.formula}
                  </div>
                  <div className="text-xs font-mono tabular-nums text-slate-600">
                    Adds: {activeTerm.additionsUsed} · Subs: {activeTerm.subtractionsUsed} · Pure
                    Strassen Leaf Mults: {activeTerm.multiplicationsUsed}
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono text-xs tabular-nums">
                  <div className="bg-white border border-slate-200 rounded p-3">
                    <div className="text-[11px] text-slate-500 mb-1">
                      Left Factor ({activeTerm.leftLabel})
                    </div>
                    <pre className="text-slate-900">{formatBlockMatrix(activeTerm.leftValue)}</pre>
                  </div>
                  <div className="bg-white border border-slate-200 rounded p-3">
                    <div className="text-[11px] text-slate-500 mb-1">
                      Right Factor ({activeTerm.rightLabel})
                    </div>
                    <pre className="text-slate-900">{formatBlockMatrix(activeTerm.rightValue)}</pre>
                  </div>
                  <div className="bg-white border border-blue-200 rounded p-3">
                    <div className="text-[11px] text-blue-700 font-semibold mb-1">
                      Intermediate {activeTerm.id}
                    </div>
                    <pre className="text-blue-950 font-semibold">
                      {formatBlockMatrix(activeTerm.productValue)}
                    </pre>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Recombination Quadrants */}
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-3">
            <div className="text-xs font-semibold text-slate-800">
              Quadrant Recombination into Final C ({learnDim}×{learnDim})
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 font-mono text-xs tabular-nums">
              <div className="bg-white border border-slate-200 rounded p-2.5">
                <div className="text-[11px] text-slate-500 mb-1">C₁₁ = M₁ + M₄ − M₅ + M₇</div>
                <pre className="text-slate-900">{formatBlockMatrix(strassenDecomp.C11)}</pre>
              </div>
              <div className="bg-white border border-slate-200 rounded p-2.5">
                <div className="text-[11px] text-slate-500 mb-1">C₁₂ = M₃ + M₅</div>
                <pre className="text-slate-900">{formatBlockMatrix(strassenDecomp.C12)}</pre>
              </div>
              <div className="bg-white border border-slate-200 rounded p-2.5">
                <div className="text-[11px] text-slate-500 mb-1">C₂₁ = M₂ + M₄</div>
                <pre className="text-slate-900">{formatBlockMatrix(strassenDecomp.C21)}</pre>
              </div>
              <div className="bg-white border border-slate-200 rounded p-2.5">
                <div className="text-[11px] text-slate-500 mb-1">C₂₂ = M₁ − M₂ + M₃ + M₆</div>
                <pre className="text-slate-900">{formatBlockMatrix(strassenDecomp.C22)}</pre>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
