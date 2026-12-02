import { getCell, type SquareMatrix } from './prng';

export interface ClassicalStep {
  readonly stepIndex: number;
  readonly row: number;
  readonly col: number;
  readonly k: number;
  readonly aVal: number;
  readonly bVal: number;
  readonly product: number;
  readonly partialSumBefore: number;
  readonly partialSumAfter: number;
  readonly isCellComplete: boolean;
  readonly cumulativeMultiplications: number;
  readonly cumulativeAdditions: number;
}

export interface StrassenTermBreakdown {
  readonly id: 'M1' | 'M2' | 'M3' | 'M4' | 'M5' | 'M6' | 'M7';
  readonly formula: string;
  readonly leftLabel: string;
  readonly rightLabel: string;
  readonly leftValue: number[][];
  readonly rightValue: number[][];
  readonly productValue: number[][];
  readonly additionsUsed: number;
  readonly subtractionsUsed: number;
  readonly multiplicationsUsed: number;
}

export interface StrassenLearningDecomposition {
  readonly originalDimension: number;
  readonly paddedDimension: number;
  readonly A11: number[][];
  readonly A12: number[][];
  readonly A21: number[][];
  readonly A22: number[][];
  readonly B11: number[][];
  readonly B12: number[][];
  readonly B21: number[][];
  readonly B22: number[][];
  readonly terms: StrassenTermBreakdown[];
  readonly C11: number[][];
  readonly C12: number[][];
  readonly C21: number[][];
  readonly C22: number[][];
  readonly finalC: number[][];
}

export function buildClassicalSteps(A: SquareMatrix, B: SquareMatrix): ClassicalStep[] {
  const n = A.n;
  const steps: ClassicalStep[] = [];
  let mults = 0;
  let adds = 0;
  let stepIndex = 0;

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      let partial = 0;
      for (let k = 0; k < n; k++) {
        const aVal = getCell(A, i, k);
        const bVal = getCell(B, k, j);
        const product = aVal * bVal;
        const partialBefore = partial;
        mults += 1;
        if (k > 0) {
          adds += 1;
        }
        partial = k === 0 ? product : partial + product;

        steps.push({
          stepIndex,
          row: i,
          col: j,
          k,
          aVal,
          bVal,
          product,
          partialSumBefore: partialBefore,
          partialSumAfter: partial,
          isCellComplete: k === n - 1,
          cumulativeMultiplications: mults,
          cumulativeAdditions: adds,
        });
        stepIndex += 1;
      }
    }
  }

  return steps;
}

function add2D(X: number[][], Y: number[][]): number[][] {
  return X.map((row, r) => row.map((val, c) => val + Y[r][c]));
}

function sub2D(X: number[][], Y: number[][]): number[][] {
  return X.map((row, r) => row.map((val, c) => val - Y[r][c]));
}

function mul2D(X: number[][], Y: number[][]): number[][] {
  const m = X.length;
  const out: number[][] = Array.from({ length: m }, () => Array(m).fill(0));
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < m; j++) {
      let s = 0;
      for (let k = 0; k < m; k++) {
        s += X[i][k] * Y[k][j];
      }
      out[i][j] = s;
    }
  }
  return out;
}

/**
 * Generates top-level quadrant Strassen decomposition for small learning matrices (n = 2, 3, or 4).
 * Zero-pads n = 3 to 4x4 so 2x2 quadrants are explicitly visible.
 */
export function buildStrassenDecomposition(
  A: SquareMatrix,
  B: SquareMatrix
): StrassenLearningDecomposition {
  const n = A.n;
  const padded = n <= 2 ? 2 : 4;
  const half = padded / 2;

  const extractBlock = (M: SquareMatrix, r0: number, c0: number): number[][] => {
    const block: number[][] = [];
    for (let r = 0; r < half; r++) {
      const row: number[] = [];
      for (let c = 0; c < half; c++) {
        const rr = r0 + r;
        const cc = c0 + c;
        row.push(rr < n && cc < n ? getCell(M, rr, cc) : 0);
      }
      block.push(row);
    }
    return block;
  };

  const A11 = extractBlock(A, 0, 0);
  const A12 = extractBlock(A, 0, half);
  const A21 = extractBlock(A, half, 0);
  const A22 = extractBlock(A, half, half);

  const B11 = extractBlock(B, 0, 0);
  const B12 = extractBlock(B, 0, half);
  const B21 = extractBlock(B, half, 0);
  const B22 = extractBlock(B, half, half);

  const qCells = half * half;
  // When half === 1 (n=2), each M_i uses 1 scalar multiplication.
  // When half === 2 (n=3 or 4), recursive Strassen on 2x2 uses 7 scalar mults (or 8 if leaf=2).
  // Here we show pure top-level 7-product structure and note exact leaf count for pure Strassen (half=1 -> 1 mult, half=2 -> 7 mults).
  const leafMults = half === 1 ? 1 : 7;

  const s1L = add2D(A11, A22);
  const s1R = add2D(B11, B22);
  const M1 = mul2D(s1L, s1R);

  const s2L = add2D(A21, A22);
  const M2 = mul2D(s2L, B11);

  const s3R = sub2D(B12, B22);
  const M3 = mul2D(A11, s3R);

  const s4R = sub2D(B21, B11);
  const M4 = mul2D(A22, s4R);

  const s5L = add2D(A11, A12);
  const M5 = mul2D(s5L, B22);

  const s6L = sub2D(A21, A11);
  const s6R = add2D(B11, B12);
  const M6 = mul2D(s6L, s6R);

  const s7L = sub2D(A12, A22);
  const s7R = add2D(B21, B22);
  const M7 = mul2D(s7L, s7R);

  const terms: StrassenTermBreakdown[] = [
    {
      id: 'M1',
      formula: '(A₁₁ + A₂₂) × (B₁₁ + B₂₂)',
      leftLabel: 'A₁₁ + A₂₂',
      rightLabel: 'B₁₁ + B₂₂',
      leftValue: s1L,
      rightValue: s1R,
      productValue: M1,
      additionsUsed: 2 * qCells,
      subtractionsUsed: 0,
      multiplicationsUsed: leafMults,
    },
    {
      id: 'M2',
      formula: '(A₂₁ + A₂₂) × B₁₁',
      leftLabel: 'A₂₁ + A₂₂',
      rightLabel: 'B₁₁',
      leftValue: s2L,
      rightValue: B11,
      productValue: M2,
      additionsUsed: qCells,
      subtractionsUsed: 0,
      multiplicationsUsed: leafMults,
    },
    {
      id: 'M3',
      formula: 'A₁₁ × (B₁₂ − B₂₂)',
      leftLabel: 'A₁₁',
      rightLabel: 'B₁₂ − B₂₂',
      leftValue: A11,
      rightValue: s3R,
      productValue: M3,
      additionsUsed: 0,
      subtractionsUsed: qCells,
      multiplicationsUsed: leafMults,
    },
    {
      id: 'M4',
      formula: 'A₂₂ × (B₂₁ − B₁₁)',
      leftLabel: 'A₂₂',
      rightLabel: 'B₂₁ − B₁₁',
      leftValue: A22,
      rightValue: s4R,
      productValue: M4,
      additionsUsed: 0,
      subtractionsUsed: qCells,
      multiplicationsUsed: leafMults,
    },
    {
      id: 'M5',
      formula: '(A₁₁ + A₁₂) × B₂₂',
      leftLabel: 'A₁₁ + A₁₂',
      rightLabel: 'B₂₂',
      leftValue: s5L,
      rightValue: B22,
      productValue: M5,
      additionsUsed: qCells,
      subtractionsUsed: 0,
      multiplicationsUsed: leafMults,
    },
    {
      id: 'M6',
      formula: '(A₂₁ − A₁₁) × (B₁₁ + B₁₂)',
      leftLabel: 'A₂₁ − A₁₁',
      rightLabel: 'B₁₁ + B₁₂',
      leftValue: s6L,
      rightValue: s6R,
      productValue: M6,
      additionsUsed: qCells,
      subtractionsUsed: qCells,
      multiplicationsUsed: leafMults,
    },
    {
      id: 'M7',
      formula: '(A₁₂ − A₂₂) × (B₂₁ + B₂₂)',
      leftLabel: 'A₁₂ − A₂₂',
      rightLabel: 'B₂₁ + B₂₂',
      leftValue: s7L,
      rightValue: s7R,
      productValue: M7,
      additionsUsed: qCells,
      subtractionsUsed: qCells,
      multiplicationsUsed: leafMults,
    },
  ];

  const C11 = add2D(sub2D(add2D(M1, M4), M5), M7);
  const C12 = add2D(M3, M5);
  const C21 = add2D(M2, M4);
  const C22 = add2D(add2D(sub2D(M1, M2), M3), M6);

  const finalC: number[][] = Array.from({ length: n }, () => Array(n).fill(0));
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (r < half && c < half) finalC[r][c] = C11[r][c];
      else if (r < half && c >= half) finalC[r][c] = C12[r][c - half];
      else if (r >= half && c < half) finalC[r][c] = C21[r - half][c];
      else finalC[r][c] = C22[r - half][c - half];
    }
  }

  return {
    originalDimension: n,
    paddedDimension: padded,
    A11,
    A12,
    A21,
    A22,
    B11,
    B12,
    B21,
    B22,
    terms,
    C11,
    C12,
    C21,
    C22,
    finalC,
  };
}
