'use client';

import React from 'react';
import { CheckCircle2, AlertTriangle, RefreshCw } from 'lucide-react';
import type { AutomatedTestCaseResult } from '@/lib/matrix-lab/tests';

interface CorrectnessSuitePanelProps {
  results: AutomatedTestCaseResult[];
  onRerunTests: () => void;
}

export function CorrectnessSuitePanel({
  results,
  onRerunTests,
}: CorrectnessSuitePanelProps) {
  const passedCount = results.filter((r) => r.passed).length;
  const totalCount = results.length;
  const allPassed = totalCount > 0 && passedCount === totalCount;
  const totalRuntimeMs = results.reduce((acc, r) => acc + r.runtimeMs, 0);

  return (
    <section id="verification" className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 tracking-tight">
            04. Automated Correctness & Invariant Test Suite
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Live-executed deterministic fixtures asserting PRNG repeatability, algebraic
            identities, closed-form counter exactness, padding, and IEEE-754 stability.
          </p>
        </div>

        <button
          type="button"
          onClick={onRerunTests}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Re-run Test Suite
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold">
            {totalCount === 0 ? (
              <>
                <RefreshCw className="w-4 h-4 text-slate-500 animate-spin" />
                <span className="text-slate-700">Running deterministic verification suite...</span>
              </>
            ) : allPassed ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span className="text-emerald-800">
                  {passedCount} / {totalCount} Deterministic Tests Passed
                </span>
              </>
            ) : (
              <>
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                <span className="text-rose-800">
                  {passedCount} / {totalCount} Tests Passed
                </span>
              </>
            )}
          </div>
          <div className="text-xs font-mono tabular-nums text-slate-500">
            Suite Execution Time: {totalRuntimeMs.toFixed(2)} ms
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-white text-slate-500">
                <th className="py-2.5 px-4 font-medium">ID</th>
                <th className="py-2.5 px-4 font-medium">Test Case & Category</th>
                <th className="py-2.5 px-4 font-medium">Expected Invariant</th>
                <th className="py-2.5 px-4 font-medium">Actual Measured Output</th>
                <th className="py-2.5 px-4 font-medium text-right">Runtime</th>
                <th className="py-2.5 px-4 font-medium text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {results.map((test) => (
                <tr key={test.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-mono font-semibold text-slate-700 whitespace-nowrap">
                    {test.id}
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-medium text-slate-900">{test.name}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{test.category}</div>
                  </td>
                  <td className="py-3 px-4 text-slate-600 max-w-xs">{test.expectedSummary}</td>
                  <td className="py-3 px-4 font-mono text-slate-800 max-w-xs">
                    {test.actualSummary}
                  </td>
                  <td className="py-3 px-4 font-mono tabular-nums text-right text-slate-600 whitespace-nowrap">
                    {test.runtimeMs.toFixed(2)} ms
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1 font-mono font-semibold ${
                        test.passed ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {test.passed ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" /> PASS
                        </>
                      ) : (
                        <>
                          <AlertTriangle className="w-3.5 h-3.5" /> FAIL
                        </>
                      )}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
