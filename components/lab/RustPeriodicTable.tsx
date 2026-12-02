'use client';

import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, Lock, ShieldAlert, X } from 'lucide-react';
import {
  evaluatePrimitiveBond,
  GROUP_META,
  inspectMachineValue,
  RUST_PRIMITIVE_ATOMS,
  type PrimitiveGroupId,
  type RustPrimitiveAtom,
  type RustTraitKey,
} from '@/lib/rust-atomic/primitives';

const TRAIT_FILTERS: { key: RustTraitKey; label: string; summary: string }[] = [
  { key: 'Copy', label: 'Copy', summary: 'Bitwise duplication without moving ownership' },
  { key: 'Sized', label: 'Sized', summary: 'Known compile-time byte size on the stack' },
  { key: 'Eq', label: 'Eq', summary: 'Full equivalence relation (reflexive, usable as map key)' },
  { key: 'Ord', label: 'Ord', summary: 'Strict total ordering across all domain values' },
  { key: 'Send', label: 'Send', summary: 'Safe to transfer ownership across thread boundaries' },
];

const GROUP_FILTERS: { id: 'all' | PrimitiveGroupId; label: string }[] = [
  { id: 'all', label: 'All Primitives (24)' },
  { id: 'signed-int', label: 'Signed Int' },
  { id: 'unsigned-int', label: 'Unsigned Int' },
  { id: 'float', label: 'Float' },
  { id: 'logic-text', label: 'Logic & Text' },
  { id: 'composite', label: 'Composite' },
  { id: 'reference-pointer', label: 'Ref & Ptr' },
];

function defaultProbeInput(atom: RustPrimitiveAtom): string {
  if (atom.inspectorKind === 'float64' || atom.inspectorKind === 'float32') return '2.25';
  if (atom.inspectorKind === 'signed') return '-9';
  if (atom.inspectorKind === 'unsigned') return '255';
  if (atom.inspectorKind === 'char') return 'Ω';
  if (atom.inspectorKind === 'str') return 'Ω-001';
  if (atom.inspectorKind === 'bool') return 'true';
  return '';
}

export function RustPeriodicTable() {
  const [selectedSymbol, setSelectedSymbol] = useState<string>('f64');
  const [groupFilter, setGroupFilter] = useState<'all' | PrimitiveGroupId>('all');
  const [traitFilter, setTraitFilter] = useState<RustTraitKey | null>(null);
  const [probeInput, setProbeInput] = useState<string>('2.25');

  // Interactive Bond / Composition Workbench state
  const [bondPartnerSymbol, setBondPartnerSymbol] = useState<string>('i32');
  const [bondOperator, setBondOperator] = useState<'add' | 'mul' | 'eq' | 'borrow' | 'coerce'>('add');

  const selectedAtom = useMemo(
    () =>
      RUST_PRIMITIVE_ATOMS.find((a) => a.symbol === selectedSymbol) ?? RUST_PRIMITIVE_ATOMS[16],
    [selectedSymbol]
  );

  const decodedBits = useMemo(
    () => inspectMachineValue(selectedAtom, probeInput),
    [selectedAtom, probeInput]
  );

  const bondEvaluation = useMemo(
    () => evaluatePrimitiveBond(selectedAtom.symbol, bondOperator, bondPartnerSymbol),
    [selectedAtom.symbol, bondOperator, bondPartnerSymbol]
  );

  const handleSelectAtom = (atom: RustPrimitiveAtom) => {
    setSelectedSymbol(atom.symbol);
    setProbeInput(defaultProbeInput(atom));
  };

  const visibleCount = useMemo(() => {
    return RUST_PRIMITIVE_ATOMS.filter((atom) => {
      const groupMatch = groupFilter === 'all' || atom.group === groupFilter;
      const traitMatch = traitFilter === null || atom.traits[traitFilter];
      return groupMatch && traitMatch;
    }).length;
  }, [groupFilter, traitFilter]);

  return (
    <section id="atomic-table" className="space-y-6">
      {/* Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 tracking-tight">
            05. Atomic Genesis — Periodic Table of Rust Primitives
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Explore Rust&apos;s atomic alphabet by algebraic ring, floating-point approximant,
            memory layout, trait valence, and permitted composition bonds.
          </p>
        </div>
        <div className="text-xs font-mono tabular-nums text-slate-500">
          {visibleCount} / {RUST_PRIMITIVE_ATOMS.length} primitives highlighted · Sandbox Isolation
        </div>
      </div>

      {/* Interactive Filter & Trait Valence Bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-md">
            {GROUP_FILTERS.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setGroupFilter(g.id)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  groupFilter === g.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-slate-500 mr-1">Trait Valence Filter:</span>
            {TRAIT_FILTERS.map((t) => {
              const active = traitFilter === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  title={t.summary}
                  onClick={() => setTraitFilter(active ? null : t.key)}
                  className={`px-2.5 py-1 text-xs font-mono rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
            {traitFilter && (
              <button
                type="button"
                onClick={() => setTraitFilter(null)}
                className="px-2 py-1 text-xs text-slate-500 hover:text-slate-800 underline cursor-pointer whitespace-nowrap shrink-0"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Periodic Group Color Legend (unboxed text + swatches, zero pills) */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 border-t border-slate-100 text-xs text-slate-600">
          {(Object.keys(GROUP_META) as PrimitiveGroupId[]).map((gKey) => {
            const meta = GROUP_META[gKey];
            return (
              <div key={gKey} className="inline-flex items-center gap-2">
                <span
                  className={`w-3 h-3 rounded-xs border ${meta.tileBg} ${meta.accentBorder} inline-block`}
                />
                <span>{meta.shortLabel}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Split: Periodic Grid + Live Atom Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Periodic Grid */}
        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex items-baseline justify-between">
            <h3 className="text-sm font-semibold text-slate-900">
              Periodic Matrix of Primitives
            </h3>
            <span className="text-xs font-mono text-slate-500">
              Select any element to inspect bits &amp; bonds
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
            {RUST_PRIMITIVE_ATOMS.map((atom) => {
              const meta = GROUP_META[atom.group];
              const isSelected = atom.symbol === selectedAtom.symbol;
              const matchesGroup = groupFilter === 'all' || atom.group === groupFilter;
              const matchesTrait = traitFilter === null || atom.traits[traitFilter];
              const isDimmed = !matchesGroup || !matchesTrait;

              return (
                <button
                  key={atom.symbol}
                  type="button"
                  onClick={() => handleSelectAtom(atom)}
                  className={`text-left p-3 rounded-md border transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600 ${
                    isSelected
                      ? 'bg-slate-900 text-white border-slate-900'
                      : `${meta.tileBg} ${meta.accentBorder} hover:border-slate-400`
                  } ${isDimmed ? 'opacity-30' : 'opacity-100'}`}
                >
                  <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                    <span className={isSelected ? 'text-slate-300' : 'text-slate-500'}>
                      {String(atom.atomicNumber).padStart(2, '0')}
                    </span>
                    <span className={isSelected ? 'text-slate-300' : 'text-slate-500'}>
                      {atom.byteSizeLabel}
                    </span>
                  </div>

                  <div
                    className={`mt-1.5 text-lg font-mono font-semibold tracking-tight ${
                      isSelected ? 'text-white' : meta.accentText
                    }`}
                  >
                    {atom.symbol}
                  </div>

                  <div
                    className={`mt-1 text-[11px] leading-snug line-clamp-2 ${
                      isSelected ? 'text-slate-200' : 'text-slate-700'
                    }`}
                  >
                    {atom.atomicRole}
                  </div>

                  <div
                    className={`mt-2 pt-1.5 border-t text-[10px] font-mono flex items-center justify-between ${
                      isSelected
                        ? 'border-slate-700 text-slate-300'
                        : 'border-slate-200/80 text-slate-500'
                    }`}
                  >
                    <span>{atom.traits.Copy ? 'Copy' : 'Move'}</span>
                    <span>{atom.traits.Eq ? 'Eq' : atom.traits.PartialEq ? 'PartEq' : '—'}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Live Element Inspector & Bit-Level Workbench */}
        <div className="xl:col-span-5 space-y-6">
          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-5">
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <div className="text-xs font-mono text-slate-500">
                  Atom {String(selectedAtom.atomicNumber).padStart(2, '0')} ·{' '}
                  {selectedAtom.groupLabel}
                </div>
                <div className="flex items-baseline gap-3 mt-1">
                  <h3 className="text-2xl font-mono font-bold text-slate-900">
                    {selectedAtom.symbol}
                  </h3>
                  <span className="text-sm font-medium text-slate-700">{selectedAtom.name}</span>
                </div>
                <p className="text-xs text-slate-600 mt-1.5">{selectedAtom.atomicRole}</p>
              </div>
              <div className="text-right font-mono text-xs tabular-nums text-slate-600 shrink-0">
                <div>Size: {selectedAtom.byteSizeLabel}</div>
                <div>Align: {selectedAtom.alignmentLabel}</div>
              </div>
            </div>

            {/* Machine vs Mathematical Representation */}
            <div className="grid grid-cols-1 gap-3">
              <div className="p-3.5 rounded-md bg-slate-50 border border-slate-200 space-y-1">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Machine Representation
                </div>
                <p className="text-xs text-slate-800 leading-relaxed">
                  {selectedAtom.machineRepresentation}
                </p>
              </div>
              <div className="p-3.5 rounded-md bg-blue-50/50 border border-blue-200 space-y-1">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-blue-800">
                  Mathematical Model
                </div>
                <p className="text-xs text-slate-900 leading-relaxed">
                  {selectedAtom.mathematicalModel}
                </p>
              </div>
            </div>

            {/* Trait Valence Matrix (Tabular, zero pills) */}
            <div>
              <div className="text-xs font-semibold text-slate-800 mb-2">
                Compile-Time Trait &amp; Ownership Valence
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-6 border border-slate-200 rounded-md divide-x divide-y sm:divide-y-0 divide-slate-200 text-center font-mono text-xs">
                {(['Copy', 'Sized', 'Eq', 'Ord', 'PartialEq', 'Send'] as RustTraitKey[]).map(
                  (traitKey) => {
                    const hasTrait = selectedAtom.traits[traitKey];
                    return (
                      <div key={traitKey} className="p-2 bg-slate-50/70">
                        <div className="text-[10px] text-slate-500">{traitKey}</div>
                        <div
                          className={`mt-1 inline-flex items-center justify-center gap-0.5 font-semibold ${
                            hasTrait ? 'text-emerald-700' : 'text-slate-400'
                          }`}
                        >
                          {hasTrait ? (
                            <>
                              <Check className="w-3 h-3" /> Yes
                            </>
                          ) : (
                            <>
                              <X className="w-3 h-3" /> No
                            </>
                          )}
                        </div>
                      </div>
                    );
                  }
                )}
              </div>
            </div>

            {/* Constraints, Bonds & Trap */}
            <div className="space-y-3 text-xs">
              <div>
                <div className="font-semibold text-slate-800 mb-1">Permitted Bonds</div>
                <ul className="space-y-1 text-slate-600 list-disc list-inside">
                  {selectedAtom.permittedBonds.map((bond) => (
                    <li key={bond}>{bond}</li>
                  ))}
                </ul>
              </div>

              <div>
                <div className="font-semibold text-slate-800 mb-1">Constraints</div>
                <ul className="space-y-1 text-slate-600 list-disc list-inside">
                  {selectedAtom.constraints.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              </div>

              <div className="p-3 rounded-md bg-amber-50/70 border border-amber-200 flex items-start gap-2.5 text-amber-950">
                <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold">Trap / Boundary: </span>
                  {selectedAtom.forbiddenOrTrap}
                </div>
              </div>

              <pre className="p-3 rounded-md bg-slate-900 text-slate-100 font-mono text-[11px] overflow-x-auto">
                {selectedAtom.sampleSnippet}
              </pre>
            </div>
          </div>

          {/* Live Bit-Level Representation Probe */}
          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900">
                Live Machine-Bit Inspector ({selectedAtom.symbol})
              </h3>
              {(selectedAtom.inspectorKind === 'float64' ||
                selectedAtom.inspectorKind === 'float32') && (
                <div className="flex items-center gap-1.5">
                  {['2.25', '0.1', '1e16', 'NaN'].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setProbeInput(preset)}
                      className={`px-2 py-0.5 text-[11px] font-mono rounded border cursor-pointer whitespace-nowrap shrink-0 ${
                        probeInput === preset
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {selectedAtom.inspectorKind !== 'structural' && (
              <div>
                <label htmlFor="bit-probe-input" className="block text-xs text-slate-600 mb-1">
                  Test Input Value
                </label>
                <input
                  id="bit-probe-input"
                  type="text"
                  value={probeInput}
                  onChange={(e) => setProbeInput(e.target.value)}
                  className="w-full px-3 py-1.5 text-sm font-mono bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                />
              </div>
            )}

            <div className="p-3 rounded-md bg-slate-50 border border-slate-200 font-mono text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Hex Pattern</span>
                <span className="font-semibold text-slate-900 tabular-nums">{decodedBits.hex}</span>
              </div>
              <div className="text-[11px] text-slate-700 break-all bg-white border border-slate-200 rounded p-2">
                {decodedBits.binaryGrouped}
              </div>
              <div className="space-y-1 pt-1">
                {decodedBits.details.map((row) => (
                  <div key={row.label} className="flex items-baseline justify-between gap-3">
                    <span className="text-slate-500 font-sans">{row.label}</span>
                    <span className="text-slate-900 text-right tabular-nums break-all">
                      {row.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">{decodedBits.note}</p>
          </div>
        </div>
      </div>

      {/* Interactive Composition & Bond Tester */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Primitive Bond &amp; Composition Sandbox
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              Test whether Rust&apos;s type system and trait bounds permit composing two primitives.
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500">
            Static Type Valence Check
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
          <div>
            <label htmlFor="bond-left" className="block text-xs font-medium text-slate-700 mb-1">
              Left Atom
            </label>
            <select
              id="bond-left"
              value={selectedAtom.symbol}
              onChange={(e) => {
                const atom = RUST_PRIMITIVE_ATOMS.find((a) => a.symbol === e.target.value);
                if (atom) handleSelectAtom(atom);
              }}
              className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-md"
            >
              {RUST_PRIMITIVE_ATOMS.map((a) => (
                <option key={a.symbol} value={a.symbol}>
                  {a.symbol} ({a.name})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="bond-op" className="block text-xs font-medium text-slate-700 mb-1">
              Interaction / Bond
            </label>
            <select
              id="bond-op"
              value={bondOperator}
              onChange={(e) =>
                setBondOperator(
                  e.target.value as 'add' | 'mul' | 'eq' | 'borrow' | 'coerce'
                )
              }
              className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-md"
            >
              <option value="add">+ (Addition)</option>
              <option value="mul">* (Multiplication)</option>
              <option value="eq">== (Equality)</option>
              <option value="borrow">&amp; / &amp;mut (Borrow)</option>
              <option value="coerce">Coerce / Cast</option>
            </select>
          </div>

          <div>
            <label htmlFor="bond-right" className="block text-xs font-medium text-slate-700 mb-1">
              Right Atom / Target
            </label>
            <select
              id="bond-right"
              value={bondPartnerSymbol}
              onChange={(e) => setBondPartnerSymbol(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-md"
            >
              {RUST_PRIMITIVE_ATOMS.map((a) => (
                <option key={a.symbol} value={a.symbol}>
                  {a.symbol} ({a.name})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 text-xs font-mono text-slate-600 py-2">
            <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
            <span>
              {selectedAtom.symbol} [{bondOperator}] {bondPartnerSymbol}
            </span>
          </div>
        </div>

        <div
          className={`p-4 rounded-md border space-y-2 ${
            bondEvaluation.permitted
              ? 'bg-emerald-50/60 border-emerald-200'
              : 'bg-rose-50/60 border-rose-200'
          }`}
        >
          <div className="flex items-center gap-2 text-xs font-semibold">
            {bondEvaluation.permitted ? (
              <>
                <Check className="w-4 h-4 text-emerald-700" />
                <span className="text-emerald-900">{bondEvaluation.verdictLabel}</span>
              </>
            ) : (
              <>
                <Lock className="w-4 h-4 text-rose-700" />
                <span className="text-rose-900">{bondEvaluation.verdictLabel}</span>
              </>
            )}
          </div>
          <p className="text-xs text-slate-800 leading-relaxed">{bondEvaluation.explanation}</p>
          <pre className="p-2.5 rounded bg-slate-900 text-slate-100 font-mono text-[11px] overflow-x-auto">
            {bondEvaluation.codeExample}
          </pre>
        </div>
      </div>
    </section>
  );
}
