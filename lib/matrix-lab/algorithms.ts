import type { SquareMatrix } from './prng';

export interface OperationCounters {
  readonly multiplications: number;
  readonly additions: number;
  readonly subtractions: number;
  readonly totalArithmeticOps: number;
  readonly recursiveCalls: number;
  readonly paddedDimension: number;
  readonly leafThreshold: number;
}

export interface ExecutionResult {
  readonly algorithm: 'reference' | 'classical' | 'strassen';
  readonly result: SquareMatrix;
  readonly counters: OperationCounters;
  readonly runtimeMs: number;
}

export interface VerificationReport {
  readonly algorithm: 'classical' | 'strassen';
  readonly dimension: number;
  readonly maxAbsError: number;
  readonly frobeniusError: number;
  readonly relativeError: number;
  readonly tolerance: number;
  readonly mismatchCount: number;
  readonly passed: boolean;
}

function nowMs(): number {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now();
  }
  return Date.now();
}

export function nextPowerOfTwo(n: number): number {
  let p = 1;
  while (p < n) {
    p <<= 1;
  }
  return p;
}

/**
 * Independent, un-instrumented reference matrix multiplication oracle.
 * Uses clean IEEE-754 row-by-column summation with zero shared code paths
 * from either the instrumented Classical or Strassen implementations.
 */
export function multiplyReference(A: SquareMatrix, B: SquareMatrix): ExecutionResult {
  if (A.n !== B.n) {
    throw new Error(`Dimension mismatch: A is ${A.n}x${A.n}, B is ${B.n}x${B.n}.`);
  }
  const n = A.n;
  const out = new Float64Array(n * n);
  const t0 = nowMs();

  for (let i = 0; i < n; i++) {
    const rowOffset = i * n;
    for (let j = 0; j < n; j++) {
      let sum = 0;
      for (let k = 0; k < n; k++) {
        sum += A.data[rowOffset + k] * B.data[k * n + j];
      }
      out[rowOffset + j] = sum;
    }
  }

  const runtimeMs = Math.max(0, nowMs() - t0);

  return {
    algorithm: 'reference',
    result: { n, data: out },
    counters: {
      multiplications: n * n * n,
      additions: n > 0 ? n * n * (n - 1) : 0,
      subtractions: 0,
      totalArithmeticOps: n > 0 ? 2 * n * n * n - n * n : 0,
      recursiveCalls: 0,
      paddedDimension: n,
      leafThreshold: 1,
    },
    runtimeMs,
  };
}

/**
 * Classical O(n^3) square matrix multiplication with exact scalar counters.
 * Initializes each inner product with the k=0 multiplication so scalar
 * additions equal exactly n^2 * (n - 1) and multiplications equal n^3.
 */
export function multiplyClassical(A: SquareMatrix, B: SquareMatrix): ExecutionResult {
  if (A.n !== B.n) {
    throw new Error(`Dimension mismatch: A is ${A.n}x${A.n}, B is ${B.n}x${B.n}.`);
  }
  const n = A.n;
  const out = new Float64Array(n * n);
  let multiplications = 0;
  let additions = 0;

  const t0 = nowMs();

  for (let i = 0; i < n; i++) {
    const rowOffset = i * n;
    for (let j = 0; j < n; j++) {
      let acc = A.data[rowOffset] * B.data[j];
      multiplications += 1;

      for (let k = 1; k < n; k++) {
        acc += A.data[rowOffset + k] * B.data[k * n + j];
        multiplications += 1;
        additions += 1;
      }

      out[rowOffset + j] = acc;
    }
  }

  const runtimeMs = Math.max(0, nowMs() - t0);

  return {
    algorithm: 'classical',
    result: { n, data: out },
    counters: {
      multiplications,
      additions,
      subtractions: 0,
      totalArithmeticOps: multiplications + additions,
      recursiveCalls: 0,
      paddedDimension: n,
      leafThreshold: 1,
    },
    runtimeMs,
  };
}

interface MutableStrassenCounters {
  multiplications: number;
  additions: number;
  subtractions: number;
  recursiveCalls: number;
}

function addBlocks(
  a: Float64Array,
  b: Float64Array,
  len: number,
  counters: MutableStrassenCounters
): Float64Array {
  const out = new Float64Array(len);
  for (let i = 0; i < len; i++) {
    out[i] = a[i] + b[i];
  }
  counters.additions += len;
  return out;
}

function subBlocks(
  a: Float64Array,
  b: Float64Array,
  len: number,
  counters: MutableStrassenCounters
): Float64Array {
  const out = new Float64Array(len);
  for (let i = 0; i < len; i++) {
    out[i] = a[i] - b[i];
  }
  counters.subtractions += len;
  return out;
}

function splitQuadrants(
  m: Float64Array,
  size: number
): [Float64Array, Float64Array, Float64Array, Float64Array] {
  const half = size >> 1;
  const qLen = half * half;
  const q11 = new Float64Array(qLen);
  const q12 = new Float64Array(qLen);
  const q21 = new Float64Array(qLen);
  const q22 = new Float64Array(qLen);

  for (let r = 0; r < half; r++) {
    const topSrc = r * size;
    const botSrc = (r + half) * size;
    const dst = r * half;
    for (let c = 0; c < half; c++) {
      q11[dst + c] = m[topSrc + c];
      q12[dst + c] = m[topSrc + half + c];
      q21[dst + c] = m[botSrc + c];
      q22[dst + c] = m[botSrc + half + c];
    }
  }

  return [q11, q12, q21, q22];
}

function strassenRecursive(
  a: Float64Array,
  b: Float64Array,
  size: number,
  leafThreshold: number,
  counters: MutableStrassenCounters
): Float64Array {
  counters.recursiveCalls += 1;

  if (size <= leafThreshold) {
    if (size === 1) {
      const out = new Float64Array(1);
      out[0] = a[0] * b[0];
      counters.multiplications += 1;
      return out;
    }

    const out = new Float64Array(size * size);
    for (let i = 0; i < size; i++) {
      const rowOffset = i * size;
      for (let j = 0; j < size; j++) {
        let acc = a[rowOffset] * b[j];
        counters.multiplications += 1;
        for (let k = 1; k < size; k++) {
          acc += a[rowOffset + k] * b[k * size + j];
          counters.multiplications += 1;
          counters.additions += 1;
        }
        out[rowOffset + j] = acc;
      }
    }
    return out;
  }

  const half = size >> 1;
  const qLen = half * half;

  const [a11, a12, a21, a22] = splitQuadrants(a, size);
  const [b11, b12, b21, b22] = splitQuadrants(b, size);

  // 7 Strassen intermediate products
  const m1 = strassenRecursive(
    addBlocks(a11, a22, qLen, counters),
    addBlocks(b11, b22, qLen, counters),
    half,
    leafThreshold,
    counters
  );
  const m2 = strassenRecursive(
    addBlocks(a21, a22, qLen, counters),
    b11,
    half,
    leafThreshold,
    counters
  );
  const m3 = strassenRecursive(
    a11,
    subBlocks(b12, b22, qLen, counters),
    half,
    leafThreshold,
    counters
  );
  const m4 = strassenRecursive(
    a22,
    subBlocks(b21, b11, qLen, counters),
    half,
    leafThreshold,
    counters
  );
  const m5 = strassenRecursive(
    addBlocks(a11, a12, qLen, counters),
    b22,
    half,
    leafThreshold,
    counters
  );
  const m6 = strassenRecursive(
    subBlocks(a21, a11, qLen, counters),
    addBlocks(b11, b12, qLen, counters),
    half,
    leafThreshold,
    counters
  );
  const m7 = strassenRecursive(
    subBlocks(a12, a22, qLen, counters),
    addBlocks(b21, b22, qLen, counters),
    half,
    leafThreshold,
    counters
  );

  // Recombine quadrants:
  // C11 = M1 + M4 - M5 + M7
  // C12 = M3 + M5
  // C21 = M2 + M4
  // C22 = M1 - M2 + M3 + M6
  const c11 = addBlocks(
    subBlocks(addBlocks(m1, m4, qLen, counters), m5, qLen, counters),
    m7,
    qLen,
    counters
  );
  const c12 = addBlocks(m3, m5, qLen, counters);
  const c21 = addBlocks(m2, m4, qLen, counters);
  const c22 = addBlocks(
    addBlocks(subBlocks(m1, m2, qLen, counters), m3, qLen, counters),
    m6,
    qLen,
    counters
  );

  const combined = new Float64Array(size * size);
  for (let r = 0; r < half; r++) {
    const topDst = r * size;
    const botDst = (r + half) * size;
    const src = r * half;
    for (let c = 0; c < half; c++) {
      combined[topDst + c] = c11[src + c];
      combined[topDst + half + c] = c12[src + c];
      combined[botDst + c] = c21[src + c];
      combined[botDst + half + c] = c22[src + c];
    }
  }

  return combined;
}

/**
 * Recursive Strassen O(n^log2(7)) matrix multiplication with separate
 * multiplication, addition, and subtraction instrumentation.
 * Arbitrary dimensions are zero-padded to the next power of 2 and unpadded on return.
 */
export function multiplyStrassen(
  A: SquareMatrix,
  B: SquareMatrix,
  leafThreshold = 1
): ExecutionResult {
  if (A.n !== B.n) {
    throw new Error(`Dimension mismatch: A is ${A.n}x${A.n}, B is ${B.n}x${B.n}.`);
  }
  const n = A.n;
  const safeThreshold = Math.max(1, nextPowerOfTwo(Math.floor(leafThreshold)));
  const paddedN = nextPowerOfTwo(n);

  const counters: MutableStrassenCounters = {
    multiplications: 0,
    additions: 0,
    subtractions: 0,
    recursiveCalls: 0,
  };

  const t0 = nowMs();

  let padA: Float64Array;
  let padB: Float64Array;

  if (paddedN === n) {
    padA = A.data;
    padB = B.data;
  } else {
    padA = new Float64Array(paddedN * paddedN);
    padB = new Float64Array(paddedN * paddedN);
    for (let r = 0; r < n; r++) {
      const srcRow = r * n;
      const dstRow = r * paddedN;
      for (let c = 0; c < n; c++) {
        padA[dstRow + c] = A.data[srcRow + c];
        padB[dstRow + c] = B.data[srcRow + c];
      }
    }
  }

  const paddedResult = strassenRecursive(padA, padB, paddedN, safeThreshold, counters);

  let finalData: Float64Array;
  if (paddedN === n) {
    finalData = paddedResult;
  } else {
    finalData = new Float64Array(n * n);
    for (let r = 0; r < n; r++) {
      const srcRow = r * paddedN;
      const dstRow = r * n;
      for (let c = 0; c < n; c++) {
        finalData[dstRow + c] = paddedResult[srcRow + c];
      }
    }
  }

  const runtimeMs = Math.max(0, nowMs() - t0);

  return {
    algorithm: 'strassen',
    result: { n, data: finalData },
    counters: {
      multiplications: counters.multiplications,
      additions: counters.additions,
      subtractions: counters.subtractions,
      totalArithmeticOps:
        counters.multiplications + counters.additions + counters.subtractions,
      recursiveCalls: counters.recursiveCalls,
      paddedDimension: paddedN,
      leafThreshold: safeThreshold,
    },
    runtimeMs,
  };
}

/**
 * Independent numerical verification comparing candidate matrix C against reference R.
 */
export function verifyAgainstReference(
  algorithm: 'classical' | 'strassen',
  candidate: SquareMatrix,
  reference: SquareMatrix,
  tolerance = 1e-8
): VerificationReport {
  if (candidate.n !== reference.n) {
    throw new Error('Cannot verify matrices with mismatched dimensions.');
  }

  const len = candidate.data.length;
  let maxAbsError = 0;
  let sumSqError = 0;
  let sumSqRef = 0;
  let mismatchCount = 0;

  for (let i = 0; i < len; i++) {
    const diff = Math.abs(candidate.data[i] - reference.data[i]);
    if (diff > maxAbsError) {
      maxAbsError = diff;
    }
    if (diff > tolerance) {
      mismatchCount += 1;
    }
    sumSqError += diff * diff;
    sumSqRef += reference.data[i] * reference.data[i];
  }

  const frobeniusError = Math.sqrt(sumSqError);
  const refNorm = Math.sqrt(sumSqRef);
  const relativeError = refNorm > 0 ? frobeniusError / refNorm : frobeniusError;

  return {
    algorithm,
    dimension: candidate.n,
    maxAbsError,
    frobeniusError,
    relativeError,
    tolerance,
    mismatchCount,
    passed: maxAbsError <= tolerance && !Number.isNaN(maxAbsError),
  };
}
