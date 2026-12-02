import { generateMatrixPair } from './prng';
import {
  multiplyClassical,
  multiplyReference,
  multiplyStrassen,
  verifyAgainstReference,
  type OperationCounters,
} from './algorithms';

export const EXPONENT_CLASSICAL = 3;
export const EXPONENT_STRASSEN = Math.log2(7); // ~2.807354922057604
export const EXPONENT_CLAIMED_RESEARCH = 2.25;

export interface TheoreticalScalingPoint {
  readonly n: number;
  readonly classicalAsymptotic: number; // n^3
  readonly classicalExactOps: number; // 2n^3 - n^2
  readonly strassenAsymptotic: number; // n^log2(7)
  readonly strassenExactOpsPowerOf2: number | null; // 7*n^log2(7) - 6*n^2 when n is 2^k
  readonly claimed225Projection: number; // n^2.25 (unvalidated theoretical projection)
}

export interface MeasuredSweepPoint {
  readonly n: number;
  readonly classicalCounters: OperationCounters;
  readonly strassenCounters: OperationCounters;
  readonly classicalRuntimeMs: number;
  readonly strassenRuntimeMs: number;
  readonly referenceRuntimeMs: number;
  readonly classicalMaxError: number;
  readonly strassenMaxError: number;
  readonly allVerified: boolean;
}

export const THEORETICAL_CHART_DIMENSIONS = [2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048, 4096];
export const EMPIRICAL_SWEEP_DIMENSIONS = [2, 4, 8, 16, 32, 64, 128];

export function isPowerOfTwo(n: number): boolean {
  return n > 0 && (n & (n - 1)) === 0;
}

/**
 * Generates pure mathematical asymptotic projections for log-log scaling comparison.
 * Note: n^2.25 is strictly a theoretical projection pending independent validation.
 */
export function buildTheoreticalSeries(
  dimensions: number[] = THEORETICAL_CHART_DIMENSIONS
): TheoreticalScalingPoint[] {
  return dimensions.map((n) => {
    const n3 = Math.pow(n, EXPONENT_CLASSICAL);
    const nStrassen = Math.pow(n, EXPONENT_STRASSEN);
    const n225 = Math.pow(n, EXPONENT_CLAIMED_RESEARCH);

    let strassenExactOpsPowerOf2: number | null = null;
    if (isPowerOfTwo(n)) {
      const k = Math.round(Math.log2(n));
      const sevenK = Math.pow(7, k);
      const fourK = Math.pow(4, k);
      strassenExactOpsPowerOf2 = 7 * sevenK - 6 * fourK;
    }

    return {
      n,
      classicalAsymptotic: n3,
      classicalExactOps: 2 * n3 - n * n,
      strassenAsymptotic: nStrassen,
      strassenExactOpsPowerOf2,
      claimed225Projection: n225,
    };
  });
}

/**
 * Runs genuine empirical benchmarks in-browser across deterministic fixtures.
 * Measured arithmetic counts and wall-clock runtimes are stored separately.
 */
export function runEmpiricalSweep(
  seed: string,
  leafThreshold = 1,
  dimensions: number[] = EMPIRICAL_SWEEP_DIMENSIONS
): MeasuredSweepPoint[] {
  return dimensions.map((n) => {
    const pair = generateMatrixPair(n, `${seed}:sweep:${n}`, 'decimal-2');
    const ref = multiplyReference(pair.A, pair.B);
    const classical = multiplyClassical(pair.A, pair.B);
    const strassen = multiplyStrassen(pair.A, pair.B, leafThreshold);

    const vClassical = verifyAgainstReference('classical', classical.result, ref.result, 1e-8);
    const vStrassen = verifyAgainstReference('strassen', strassen.result, ref.result, 1e-8);

    return {
      n,
      classicalCounters: classical.counters,
      strassenCounters: strassen.counters,
      classicalRuntimeMs: classical.runtimeMs,
      strassenRuntimeMs: strassen.runtimeMs,
      referenceRuntimeMs: ref.runtimeMs,
      classicalMaxError: vClassical.maxAbsError,
      strassenMaxError: vStrassen.maxAbsError,
      allVerified: vClassical.passed && vStrassen.passed,
    };
  });
}
