'use client';

import React, { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { MotionConfig } from 'motion/react';
import { Play } from 'lucide-react';
import {
  generateMatrixPair,
  type MatrixValueDomain,
} from '@/lib/matrix-lab/prng';
import {
  multiplyClassical,
  multiplyReference,
  multiplyStrassen,
  verifyAgainstReference,
} from '@/lib/matrix-lab/algorithms';
import {
  buildTheoreticalSeries,
  runEmpiricalSweep,
  type MeasuredSweepPoint,
} from '@/lib/matrix-lab/scaling';
import {
  runAutomatedCorrectnessSuite,
  type AutomatedTestCaseResult,
} from '@/lib/matrix-lab/tests';
import { ExperimentConsole, type ExperimentState } from './ExperimentConsole';
import { ScalingChartPanel } from './ScalingChartPanel';
import { LearningModePanel } from './LearningModePanel';
import { CorrectnessSuitePanel } from './CorrectnessSuitePanel';
import { RustPeriodicTable } from './RustPeriodicTable';

const DEFAULT_DIMENSION = 16;
const DEFAULT_SEED = 'omega-001';
const DEFAULT_DOMAIN: MatrixValueDomain = 'integer';
const DEFAULT_LEAF_THRESHOLD = 1;

const emptySubscribe = () => () => {};
function useIsHydrated(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

function executeExperiment(
  dimension: number,
  seed: string,
  domain: MatrixValueDomain,
  leafThreshold: number
): ExperimentState {
  const pair = generateMatrixPair(dimension, seed, domain);
  const refRaw = multiplyReference(pair.A, pair.B);
  const classRaw = multiplyClassical(pair.A, pair.B);
  const strassRaw = multiplyStrassen(pair.A, pair.B, leafThreshold);

  const tolerance = domain === 'integer' ? 0 : 1e-8;
  const verifyClassical = verifyAgainstReference(
    'classical',
    classRaw.result,
    refRaw.result,
    tolerance
  );
  const verifyStrassen = verifyAgainstReference(
    'strassen',
    strassRaw.result,
    refRaw.result,
    tolerance
  );

  return {
    pair,
    reference: refRaw,
    classical: classRaw,
    strassen: strassRaw,
    verifyClassical,
    verifyStrassen,
  };
}

export function PathfinderLabClient() {
  const isHydrated = useIsHydrated();
  const [dimension, setDimension] = useState<number>(DEFAULT_DIMENSION);
  const [seed, setSeed] = useState<string>(DEFAULT_SEED);
  const [domain, setDomain] = useState<MatrixValueDomain>(DEFAULT_DOMAIN);
  const [leafThreshold, setLeafThreshold] = useState<number>(DEFAULT_LEAF_THRESHOLD);

  const [experiment, setExperiment] = useState<ExperimentState | null>(null);
  const [sweepData, setSweepData] = useState<MeasuredSweepPoint[]>([]);
  const [testResults, setTestResults] = useState<AutomatedTestCaseResult[]>([]);

  const theoreticalSeries = useMemo(() => buildTheoreticalSeries(), []);

  const handleRunExperiment = useCallback(
    (
      nextDim = dimension,
      nextSeed = seed,
      nextDomain = domain,
      nextLeaf = leafThreshold
    ) => {
      const result = executeExperiment(nextDim, nextSeed, nextDomain, nextLeaf);
      setExperiment(result);
    },
    [dimension, seed, domain, leafThreshold]
  );

  const handleRunSweep = useCallback(() => {
    const measured = runEmpiricalSweep(seed, leafThreshold);
    setSweepData(measured);
  }, [seed, leafThreshold]);

  const handleRerunTests = useCallback(() => {
    setTestResults(runAutomatedCorrectnessSuite());
  }, []);

  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => {
      setExperiment(
        executeExperiment(
          DEFAULT_DIMENSION,
          DEFAULT_SEED,
          DEFAULT_DOMAIN,
          DEFAULT_LEAF_THRESHOLD
        )
      );
      setSweepData(runEmpiricalSweep(DEFAULT_SEED, DEFAULT_LEAF_THRESHOLD));
      setTestResults(runAutomatedCorrectnessSuite());
    });
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const handleDimensionChange = (n: number) => {
    const clamped = Math.max(2, Math.min(128, Math.floor(n) || 2));
    setDimension(clamped);
    handleRunExperiment(clamped, seed, domain, leafThreshold);
  };

  const handleSeedChange = (nextSeed: string) => {
    setSeed(nextSeed);
    handleRunExperiment(dimension, nextSeed, domain, leafThreshold);
  };

  const handleDomainChange = (nextDomain: MatrixValueDomain) => {
    setDomain(nextDomain);
    handleRunExperiment(dimension, seed, nextDomain, leafThreshold);
  };

  const handleLeafChange = (nextLeaf: number) => {
    setLeafThreshold(nextLeaf);
    handleRunExperiment(dimension, seed, domain, nextLeaf);
    setSweepData(runEmpiricalSweep(seed, nextLeaf));
  };

  const handleResetDefaults = () => {
    setDimension(DEFAULT_DIMENSION);
    setSeed(DEFAULT_SEED);
    setDomain(DEFAULT_DOMAIN);
    setLeafThreshold(DEFAULT_LEAF_THRESHOLD);
    handleRunExperiment(
      DEFAULT_DIMENSION,
      DEFAULT_SEED,
      DEFAULT_DOMAIN,
      DEFAULT_LEAF_THRESHOLD
    );
    setSweepData(runEmpiricalSweep(DEFAULT_SEED, DEFAULT_LEAF_THRESHOLD));
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
        {/* Strict 3-Zone Top Navigation Bar */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
            {/* Zone 1: Single-line brand wordmark */}
            <a
              href="#top"
              className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
            >
              Pathfinder Ω-001
            </a>

            {/* Zone 2: 4 concise single-line nav links */}
            <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
              <a
                href="#experiment"
                className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                Experiment
              </a>
              <a
                href="#scaling"
                className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                Scaling
              </a>
              <a
                href="#learning"
                className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                Learning Mode
              </a>
              <a
                href="#verification"
                className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                Verification
              </a>
              <a
                href="#atomic-table"
                className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                Atomic Table
              </a>
            </nav>

            {/* Zone 3: 1 primary CTA */}
            <div className="shrink-0">
              <button
                type="button"
                onClick={() => {
                  handleRunExperiment();
                  document.getElementById('experiment')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                Run Experiment
              </button>
            </div>
          </div>
        </header>

        {/* Main Research Workspace */}
        <main id="top" className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-8 space-y-12">
          {/* Restrained Laboratory Hero Header */}
          <section className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-3xl space-y-3">
              <div className="text-xs font-mono text-slate-500">
                Isolated Mathematical Sandbox · Square Matrix Multiplication · IEEE-754 Verification
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight text-balance">
                Computational Scaling Laboratory
              </h1>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Instrument exact scalar arithmetic operations, verify Classical O(n³) and recursive
                Strassen O(n^log₂7) outputs against an independent reference oracle, and compare
                empirical measurements against unvalidated theoretical exponent projections.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end gap-3 shrink-0">
              <button
                type="button"
                onClick={() => {
                  handleRunExperiment();
                  handleRunSweep();
                  handleRerunTests();
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="w-4 h-4" />
                Execute Full Laboratory Run
              </button>
              <span className="text-xs font-mono text-slate-500">
                Deterministic Seed · Zero External Dependencies
              </span>
            </div>
          </section>

          {isHydrated && experiment ? (
            <>
              <ExperimentConsole
                dimension={dimension}
                seed={seed}
                domain={domain}
                leafThreshold={leafThreshold}
                experiment={experiment}
                onDimensionChange={handleDimensionChange}
                onSeedChange={handleSeedChange}
                onDomainChange={handleDomainChange}
                onLeafThresholdChange={handleLeafChange}
                onRunExperiment={() => handleRunExperiment()}
                onResetDefaults={handleResetDefaults}
              />

              <ScalingChartPanel
                theoreticalSeries={theoreticalSeries}
                sweepData={sweepData}
                leafThreshold={leafThreshold}
                onRunSweep={handleRunSweep}
              />

              <LearningModePanel seed={seed} />

              <CorrectnessSuitePanel results={testResults} onRerunTests={handleRerunTests} />

              <RustPeriodicTable />
            </>
          ) : (
            <section
              id="experiment"
              className="bg-white border border-slate-200 rounded-lg p-8 text-center text-sm text-slate-500 font-mono"
            >
              Initializing computational scaling workspace...
            </section>
          )}
        </main>

        {/* Quiet Footer */}
        <footer className="border-t border-slate-200 bg-white mt-12">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-slate-500">
            <span>Pathfinder Ω-001 — Isolated Computational Scaling Laboratory</span>
            <span className="font-mono">
              2.25 exponent shown strictly as unvalidated theoretical projection
            </span>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
