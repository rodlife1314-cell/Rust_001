export type MatrixValueDomain = 'integer' | 'decimal-2' | 'unit-float';

export interface SquareMatrix {
  readonly n: number;
  readonly data: Float64Array;
}

export interface GeneratedMatrixPair {
  readonly n: number;
  readonly seed: string;
  readonly seedHash: number;
  readonly domain: MatrixValueDomain;
  readonly A: SquareMatrix;
  readonly B: SquareMatrix;
}

/**
 * FNV-1a 32-bit hash to map arbitrary string or numeric seeds deterministically
 * to a 32-bit unsigned integer state.
 */
export function hashSeed(seed: string | number): number {
  const input = String(seed);
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/**
 * Mulberry32 deterministic PRNG returning floats in [0, 1).
 */
export function createSeededRng(seed: string | number): () => number {
  let state = hashSeed(seed) || 1;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateSquareMatrix(
  n: number,
  rng: () => number,
  domain: MatrixValueDomain
): SquareMatrix {
  const safeN = Math.max(1, Math.floor(n));
  const data = new Float64Array(safeN * safeN);

  for (let i = 0; i < data.length; i++) {
    const u = rng();
    if (domain === 'integer') {
      // Uniform integer in [-9, 9]
      data[i] = Math.floor(u * 19) - 9;
    } else if (domain === 'decimal-2') {
      // Uniform 2-decimal number in [-5.00, 5.00]
      data[i] = Math.round((u * 10 - 5) * 100) / 100;
    } else {
      // Full double-precision float in [-1, 1)
      data[i] = u * 2 - 1;
    }
  }

  return { n: safeN, data };
}

export function generateMatrixPair(
  n: number,
  seed: string | number,
  domain: MatrixValueDomain = 'integer'
): GeneratedMatrixPair {
  const normalizedSeed = String(seed).trim() || 'omega-001';
  const seedHash = hashSeed(normalizedSeed);
  const rng = createSeededRng(normalizedSeed);
  const A = generateSquareMatrix(n, rng, domain);
  const B = generateSquareMatrix(n, rng, domain);

  return {
    n: A.n,
    seed: normalizedSeed,
    seedHash,
    domain,
    A,
    B,
  };
}

export function matrixFromRows(rows: number[][]): SquareMatrix {
  const n = rows.length;
  const data = new Float64Array(n * n);
  for (let i = 0; i < n; i++) {
    if (rows[i].length !== n) {
      throw new Error(`Row ${i} length (${rows[i].length}) does not match matrix dimension ${n}.`);
    }
    for (let j = 0; j < n; j++) {
      data[i * n + j] = rows[i][j];
    }
  }
  return { n, data };
}

export function getCell(M: SquareMatrix, row: number, col: number): number {
  return M.data[row * M.n + col];
}
