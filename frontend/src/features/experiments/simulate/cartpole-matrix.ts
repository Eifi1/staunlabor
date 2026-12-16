/**
 * The inverted pendulum's small matrices, in the browser: a line-for-line port
 * of `backend/staunlabor/domain/experiments/cart_pole_matrix.py` — products, a
 * linear solve, the matrix exponential by scaling and squaring, Gelfand's
 * spectral radius, Python's `sum` and the engine's written-out sine and cosine
 * — held to it by `simulate.test.ts` through the controller's numbers that
 * stand on them. Not Jacobi's eigenvalues: the upright poles are the engine's
 * alone, the page shows none.
 */

export type Matrix = number[][];

/** The engine's `SQUARINGS`. */
const SQUARINGS = 30;
/** The engine's `TAYLOR_TERMS`. */
const TAYLOR_TERMS = 18;

/** Python's `sum` over floats, to the bit: since 3.12 it carries Neumaier's
 *  compensation, and a plain running sum lands apart from the engine's where
 *  a Riccati solution is ill-conditioned (two links at 2 Hz: 4 · 10⁻⁷). */
export function pySum(values: readonly number[]): number {
  let total = 0.0;
  let c = 0.0;
  for (const x of values) {
    const t = total + x;
    c += Math.abs(total) >= Math.abs(x) ? total - t + x : x - t + total;
    total = t;
  }
  return c !== 0 && Number.isFinite(c) ? total + c : total;
}

/** Python's `sum(x * y for x, y in zip(a, b))`. */
export function dot(a: readonly number[], b: readonly number[]): number {
  return pySum(a.map((x, i) => x * b[i]));
}

export function identity(n: number): Matrix {
  return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
}

export function zeros(rows: number, cols: number): Matrix {
  return Array.from({ length: rows }, () => new Array<number>(cols).fill(0));
}

export function transpose(a: Matrix): Matrix {
  return a[0].map((_, j) => a.map((row) => row[j]));
}

export function matmul(a: Matrix, b: Matrix): Matrix {
  const cols = transpose(b);
  return a.map((row) => cols.map((col) => dot(row, col)));
}

export function matvec(a: Matrix, v: readonly number[]): number[] {
  return a.map((row) => dot(row, v));
}

/** `a + scale·b`. */
export function added(a: Matrix, b: Matrix, scale = 1): Matrix {
  return a.map((row, i) => row.map((x, j) => x + scale * b[i][j]));
}

/** The largest column sum of the sizes. */
export function norm1(a: Matrix): number {
  let best = 0;
  for (let j = 0; j < a[0].length; j++) best = Math.max(best, pySum(a.map((row) => Math.abs(row[j]))));
  return best;
}

/** `a⁻¹·b` by Gauss's elimination with the largest pivot in each column. */
export function solve(a: Matrix, b: readonly number[]): number[] {
  const n = b.length;
  const m = a.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r;
    if (m[p][c] === 0) throw new Error("the matrix is singular");
    [m[c], m[p]] = [m[p], m[c]];
    for (let r = c + 1; r < n; r++) {
      const f = m[r][c] / m[c][c];
      if (f) m[r] = m[r].map((x, k) => x - f * m[c][k]);
    }
  }
  const x = new Array<number>(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    const s = pySum(m[r].slice(r + 1, n).map((v, k) => v * x[r + 1 + k]));
    x[r] = (m[r][n] - s) / m[r][r];
  }
  return x;
}

/** `a⁻¹`, column by column. */
export function inverse(a: Matrix): Matrix {
  const n = a.length;
  return transpose(
    a.map((_, j) =>
      solve(
        a,
        Array.from({ length: n }, (_, i) => (i === j ? 1 : 0)),
      ),
    ),
  );
}

/** `e^a` by scaling and squaring, as the engine's `expm`. */
export function expm(a: Matrix): Matrix {
  const n = a.length;
  const norm = norm1(a);
  const s = norm > 0.5 ? Math.max(0, Math.ceil(Math.log2(norm / 0.5))) : 0;
  const scaled = a.map((row) => row.map((x) => x / 2 ** s));
  let total = identity(n);
  let term = identity(n);
  for (let k = 1; k <= TAYLOR_TERMS; k++) {
    term = matmul(term, scaled).map((row) => row.map((x) => x / k));
    total = added(total, term);
  }
  for (let i = 0; i < s; i++) total = matmul(total, total);
  return total;
}

/** The largest eigenvalue's size by Gelfand's formula, as the engine's `spectral_radius`. */
export function spectralRadius(a: Matrix): number {
  let logSize = 0;
  let m = a.map((row) => [...row]);
  for (let j = 0; j <= SQUARINGS; j++) {
    const norm = norm1(m);
    if (norm === 0) return 0;
    logSize += Math.log(norm) / 2 ** j;
    m = m.map((row) => row.map((x) => x / norm));
    if (j < SQUARINGS) m = matmul(m, m);
  }
  return Math.exp(logSize);
}

/** The engine's `INV_PIO2`, `PIO2_1`, `PIO2_1T`: fdlibm's `2/π` and `π/2` in two parts. */
const INV_PIO2 = 6.36619772367581382433e-1;
const PIO2_1 = 1.57079632673412561417;
const PIO2_1T = 6.07710050650619224932e-11;
/** The engine's `SIN_COEFFS` and `COS_COEFFS`: fdlibm's kernels. */
const [S1, S2, S3, S4, S5, S6] = [
  -1.66666666666666324348e-1, 8.33333333332248946124e-3, -1.98412698298579493134e-4, 2.75573137070700676789e-6,
  -2.50507602534068634195e-8, 1.58969099521155010221e-10,
];
const [C1, C2, C3, C4, C5, C6] = [
  4.16666666666666019037e-2, -1.38888888888741095749e-3, 2.48015872894767294178e-5, -2.75573143513906633035e-7,
  2.0875723212981748279e-9, -1.13596475577881948265e-11,
];

function kernelSin(x: number): number {
  const z = x * x;
  const r = S2 + z * (S3 + z * (S4 + z * (S5 + z * S6)));
  return x + z * x * (S1 + z * r);
}

function kernelCos(x: number): number {
  const z = x * x;
  const r = z * (C1 + z * (C2 + z * (C3 + z * (C4 + z * (C5 + z * C6)))));
  const hz = 0.5 * z;
  const w = 1.0 - hz;
  return w + (1.0 - w - hz + z * r);
}

/** `x = n·π/2 + r`: the quadrant `n mod 4` and `r`, as the engine's `_reduced`. */
function reduced(x: number): [number, number] {
  const n = Math.floor(x * INV_PIO2 + 0.5);
  return [((n % 4) + 4) % 4, x - n * PIO2_1 - n * PIO2_1T];
}

/** The engine's sine, to the bit (the browser's `Math.sin` rounds otherwise now and then). */
export function sin(x: number): number {
  const [q, r] = reduced(x);
  if (q === 0) return kernelSin(r);
  if (q === 1) return kernelCos(r);
  return q === 2 ? -kernelSin(r) : -kernelCos(r);
}

/** The engine's cosine, to the bit. */
export function cos(x: number): number {
  const [q, r] = reduced(x);
  if (q === 0) return kernelCos(r);
  if (q === 1) return -kernelSin(r);
  return q === 2 ? -kernelCos(r) : kernelSin(r);
}
