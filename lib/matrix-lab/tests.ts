import { generateMatrixPair, matrixFromRows } from './prng';
import {
  multiplyClassical,
  multiplyReference,
  multiplyStrassen,
  verifyAgainstReference,
} from './algorithms';

export interface AutomatedTestCaseResult {
  readonly id: string;
  readonly name: string;
  readonly category: 'Determinism' | 'Algebraic Identity' | 'Counter Exactness' | 'Padding & Non-2^k' | 'Numerical Precision';
  readonly expectedSummary: string;
  readonly actualSummary: string;
  readonly maxAbsError: number;
  readonly runtimeMs: number;
  readonly passed: boolean;
}

function nowMs(): number {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now();
  }
  return Date.now();
}

function matricesExactEqual(a: Float64Array, b: Float64Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

export function runAutomatedCorrectnessSuite(): AutomatedTestCaseResult[] {
  const results: AutomatedTestCaseResult[] = [];

  // Test 1: Deterministic PRNG repeatability
  {
    const t0 = nowMs();
    const p1 = generateMatrixPair(8, 'fixture-alpha-001', 'decimal-2');
    const p2 = generateMatrixPair(8, 'fixture-alpha-001', 'decimal-2');
    const p3 = generateMatrixPair(8, 'fixture-alpha-002', 'decimal-2');
    const sameSeedMatch =
      matricesExactEqual(p1.A.data, p2.A.data) && matricesExactEqual(p1.B.data, p2.B.data);
    const diffSeedDistinct = !matricesExactEqual(p1.A.data, p3.A.data);
    const passed = sameSeedMatch && diffSeedDistinct;
    results.push({
      id: 'T-01',
      name: 'Deterministic Seeded Generator Repeatability',
      category: 'Determinism',
      expectedSummary: 'Identical bit-for-bit matrices for identical seed; distinct for different seed',
      actualSummary: passed
        ? `64/64 cells identical for 'fixture-alpha-001'; distinct for 'fixture-alpha-002'`
        : 'Seeded generation invariance failed',
      maxAbsError: 0,
      runtimeMs: Math.max(0, nowMs() - t0),
      passed,
    });
  }

  // Test 2: Known hand-computed 2x2 algebraic fixture
  {
    const t0 = nowMs();
    const A = matrixFromRows([
      [3, -2],
      [5, 4],
    ]);
    const B = matrixFromRows([
      [-1, 6],
      [7, 2],
    ]);
    const expected = matrixFromRows([
      [-17, 14],
      [23, 38],
    ]);
    const classical = multiplyClassical(A, B);
    const strassen = multiplyStrassen(A, B, 1);
    const vC = verifyAgainstReference('classical', classical.result, expected, 0);
    const vS = verifyAgainstReference('strassen', strassen.result, expected, 0);
    const err = Math.max(vC.maxAbsError, vS.maxAbsError);
    const passed = vC.passed && vS.passed;
    results.push({
      id: 'T-02',
      name: 'Hand-Computed 2×2 Integer Fixture',
      category: 'Algebraic Identity',
      expectedSummary: 'C = [[-17, 14], [23, 38]] with 0 absolute error',
      actualSummary: `Classical err=${vC.maxAbsError}, Strassen err=${vS.maxAbsError}`,
      maxAbsError: err,
      runtimeMs: Math.max(0, nowMs() - t0),
      passed,
    });
  }

  // Test 3: Identity matrix invariant (A * I = A)
  {
    const t0 = nowMs();
    const n = 8;
    const { A } = generateMatrixPair(n, 'identity-fixture-8', 'integer');
    const idData = new Float64Array(n * n);
    for (let i = 0; i < n; i++) idData[i * n + i] = 1;
    const I = { n, data: idData };

    const classical = multiplyClassical(A, I);
    const strassen = multiplyStrassen(A, I, 1);
    const vC = verifyAgainstReference('classical', classical.result, A, 0);
    const vS = verifyAgainstReference('strassen', strassen.result, A, 0);
    const err = Math.max(vC.maxAbsError, vS.maxAbsError);
    const passed = vC.passed && vS.passed;
    results.push({
      id: 'T-03',
      name: 'Multiplicative Identity Invariant (A × I₈ = A)',
      category: 'Algebraic Identity',
      expectedSummary: 'Exact equality to A across all 64 entries',
      actualSummary: `Classical err=${vC.maxAbsError}, Strassen err=${vS.maxAbsError}`,
      maxAbsError: err,
      runtimeMs: Math.max(0, nowMs() - t0),
      passed,
    });
  }

  // Test 4: Classical exact arithmetic operation counters (n = 16)
  {
    const t0 = nowMs();
    const n = 16;
    const { A, B } = generateMatrixPair(n, 'classical-counter-16', 'integer');
    const classical = multiplyClassical(A, B);
    const expectedMult = n * n * n; // 4096
    const expectedAdd = n * n * (n - 1); // 3840
    const passed =
      classical.counters.multiplications === expectedMult &&
      classical.counters.additions === expectedAdd &&
      classical.counters.subtractions === 0;
    results.push({
      id: 'T-04',
      name: 'Classical Closed-Form Counter Exactness (n=16)',
      category: 'Counter Exactness',
      expectedSummary: `Mult=${expectedMult.toLocaleString('en-US')}, Add=${expectedAdd.toLocaleString('en-US')}, Sub=0`,
      actualSummary: `Mult=${classical.counters.multiplications.toLocaleString('en-US')}, Add=${classical.counters.additions.toLocaleString('en-US')}, Sub=${classical.counters.subtractions}`,
      maxAbsError: 0,
      runtimeMs: Math.max(0, nowMs() - t0),
      passed,
    });
  }

  // Test 5: Pure Strassen closed-form counter exactness (n = 16 = 2^4, leaf=1)
  {
    const t0 = nowMs();
    const n = 16;
    const k = 4;
    const { A, B } = generateMatrixPair(n, 'strassen-counter-16', 'integer');
    const strassen = multiplyStrassen(A, B, 1);
    const expectedMult = Math.pow(7, k); // 2401
    const expectedAdd = 4 * (Math.pow(7, k) - Math.pow(4, k)); // 4*(2401-256) = 8580
    const expectedSub = 2 * (Math.pow(7, k) - Math.pow(4, k)); // 2*(2401-256) = 4290
    const passed =
      strassen.counters.multiplications === expectedMult &&
      strassen.counters.additions === expectedAdd &&
      strassen.counters.subtractions === expectedSub;
    results.push({
      id: 'T-05',
      name: 'Pure Strassen Closed-Form Counter Exactness (n=16, leaf=1)',
      category: 'Counter Exactness',
      expectedSummary: `Mult=${expectedMult.toLocaleString('en-US')} (7⁴), Add=${expectedAdd.toLocaleString('en-US')}, Sub=${expectedSub.toLocaleString('en-US')}`,
      actualSummary: `Mult=${strassen.counters.multiplications.toLocaleString('en-US')}, Add=${strassen.counters.additions.toLocaleString('en-US')}, Sub=${strassen.counters.subtractions.toLocaleString('en-US')}`,
      maxAbsError: 0,
      runtimeMs: Math.max(0, nowMs() - t0),
      passed,
    });
  }

  // Test 6: Non-power-of-2 padding verification (n = 5, n = 7, n = 13)
  {
    const t0 = nowMs();
    const dims = [5, 7, 13];
    let worstErr = 0;
    let paddingOk = true;
    const details: string[] = [];

    for (const d of dims) {
      const { A, B } = generateMatrixPair(d, `non-pow2-${d}`, 'integer');
      const ref = multiplyReference(A, B);
      const strassen = multiplyStrassen(A, B, 1);
      const v = verifyAgainstReference('strassen', strassen.result, ref.result, 0);
      worstErr = Math.max(worstErr, v.maxAbsError);
      const expectedPad = d === 5 ? 8 : d === 7 ? 8 : 16;
      if (!v.passed || strassen.counters.paddedDimension !== expectedPad || strassen.result.n !== d) {
        paddingOk = false;
      }
      details.push(`${d}→pad(${strassen.counters.paddedDimension})`);
    }

    results.push({
      id: 'T-06',
      name: 'Non-Power-of-Two Zero-Padding & Unpadding (n=5,7,13)',
      category: 'Padding & Non-2^k',
      expectedSummary: 'Exact match with Reference (err=0), padded to 8, 8, 16 and stripped back',
      actualSummary: `Verified [${details.join(', ')}], maxErr=${worstErr}`,
      maxAbsError: worstErr,
      runtimeMs: Math.max(0, nowMs() - t0),
      passed: paddingOk,
    });
  }

  // Test 7: Hybrid Strassen leaf threshold equivalence (leaf=1 vs leaf=8 on n=32)
  {
    const t0 = nowMs();
    const n = 32;
    const { A, B } = generateMatrixPair(n, 'hybrid-leaf-32', 'decimal-2');
    const ref = multiplyReference(A, B);
    const sLeaf1 = multiplyStrassen(A, B, 1);
    const sLeaf8 = multiplyStrassen(A, B, 8);
    const v1 = verifyAgainstReference('strassen', sLeaf1.result, ref.result, 1e-8);
    const v8 = verifyAgainstReference('strassen', sLeaf8.result, ref.result, 1e-8);
    const err = Math.max(v1.maxAbsError, v8.maxAbsError);
    const passed = v1.passed && v8.passed && sLeaf8.counters.multiplications > sLeaf1.counters.multiplications;
    results.push({
      id: 'T-07',
      name: 'Hybrid Strassen Threshold Equivalence (n=32, leaf=1 vs 8)',
      category: 'Numerical Precision',
      expectedSummary: 'Both within 1e-8 of Reference; leaf=8 reduces overhead ops',
      actualSummary: `leaf=1 err=${v1.maxAbsError.toExponential(2)}, leaf=8 err=${v8.maxAbsError.toExponential(2)}`,
      maxAbsError: err,
      runtimeMs: Math.max(0, nowMs() - t0),
      passed,
    });
  }

  // Test 8: Floating-point numerical stability on dense unit-float matrices (n=64)
  {
    const t0 = nowMs();
    const n = 64;
    const { A, B } = generateMatrixPair(n, 'float-stability-64', 'unit-float');
    const ref = multiplyReference(A, B);
    const classical = multiplyClassical(A, B);
    const strassen = multiplyStrassen(A, B, 1);
    const vC = verifyAgainstReference('classical', classical.result, ref.result, 1e-10);
    const vS = verifyAgainstReference('strassen', strassen.result, ref.result, 1e-10);
    const err = Math.max(vC.maxAbsError, vS.maxAbsError);
    const passed = vC.passed && vS.passed;
    results.push({
      id: 'T-08',
      name: 'Dense IEEE-754 Float64 Numerical Stability (n=64)',
      category: 'Numerical Precision',
      expectedSummary: 'Max absolute error ≤ 1e-10 against Reference oracle',
      actualSummary: `Classical=${vC.maxAbsError.toExponential(2)}, Strassen=${vS.maxAbsError.toExponential(2)}`,
      maxAbsError: err,
      runtimeMs: Math.max(0, nowMs() - t0),
      passed,
    });
  }

  return results;
}
