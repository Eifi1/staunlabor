"""The small matrices the inverted pendulum's controller works with: products,
a linear solve, the matrix exponential, a symmetric matrix's eigenvalues and a
matrix's spectral radius, over plain lists of floats.

The pendulum's controller needs a matrix exponential (the zero-order hold),
the discrete Riccati equation (``cart_pole_control.py``) and the size of the
closed loop's largest eigenvalue; the standard library has none of them, and
the browser port (``simulate/cartpole-matrix.ts``) repeats each step for step
but :func:`symmetric_eigenvalues`, which only the upright poles need.

* :func:`expm` scales the matrix by halving until its norm is below a half,
  sums Taylor's series to the term below ``10⁻¹⁷`` and squares back.
* :func:`spectral_radius` is Gelfand's formula, ``ρ(A) = lim ‖Aᵏ‖^(1/k)``: the
  matrix squared again and again (``k = 2³⁰``), each square scaled back to
  norm one and the logarithms of the scales summed. No QR algorithm, and
  exact enough to say on which side of the unit circle the largest
  eigenvalue lies.
* :func:`symmetric_eigenvalues` is Jacobi's rotations, for the at most three
  links' upright poles.
* :func:`sin` and :func:`cos` are fdlibm's kernels after a two-part reduction
  by π/2, written out: ``math.sin`` and the browser's ``Math.sin`` round a last
  bit differently now and then, and a swing-up's path magnifies it to the
  ninth digit, so the plant's sine and cosine are the same arithmetic on both
  sides and the port repeats the engine to the bit.

What it deliberately does not do: anything an exhibit tunes, or sparse or
large matrices (the largest here is the state with the inputs in flight,
some fifty rows).
"""

from __future__ import annotations

import math

Matrix = list[list[float]]

#: Squarings of :func:`spectral_radius`: ``k = 2³⁰`` in Gelfand's formula.
SQUARINGS = 30

#: Taylor's terms in :func:`expm` beyond which, at a norm below a half, a term
#: is below ``10⁻¹⁷``.
TAYLOR_TERMS = 18

#: fdlibm's ``2/π`` and ``π/2`` in two parts, its first 33 bits (so ``n·PIO2_1``
#: is exact for ``|n|`` below 2²⁰) and the rest.
INV_PIO2 = 6.36619772367581382433e-01
PIO2_1 = 1.57079632673412561417e00
PIO2_1T = 6.07710050650619224932e-11
#: fdlibm's ``__kernel_sin`` and ``__kernel_cos`` on ``[−π/4, π/4]``.
SIN_COEFFS = (
    -1.66666666666666324348e-01,
    8.33333333332248946124e-03,
    -1.98412698298579493134e-04,
    2.75573137070700676789e-06,
    -2.50507602534068634195e-08,
    1.58969099521155010221e-10,
)
COS_COEFFS = (
    4.16666666666666019037e-02,
    -1.38888888888741095749e-03,
    2.48015872894767294178e-05,
    -2.75573143513906633035e-07,
    2.08757232129817482790e-09,
    -1.13596475577881948265e-11,
)


def identity(n: int) -> Matrix:
    return [[1.0 if i == j else 0.0 for j in range(n)] for i in range(n)]


def zeros(rows: int, cols: int) -> Matrix:
    return [[0.0] * cols for _ in range(rows)]


def matmul(a: Matrix, b: Matrix) -> Matrix:
    cols = list(zip(*b, strict=True))
    return [[sum(x * y for x, y in zip(row, col, strict=True)) for col in cols] for row in a]


def matvec(a: Matrix, v: list[float]) -> list[float]:
    return [sum(x * y for x, y in zip(row, v, strict=True)) for row in a]


def transpose(a: Matrix) -> Matrix:
    return [list(col) for col in zip(*a, strict=True)]


def added(a: Matrix, b: Matrix, scale: float = 1.0) -> Matrix:
    """``a + scale·b``."""
    return [[x + scale * y for x, y in zip(ra, rb, strict=True)] for ra, rb in zip(a, b, strict=True)]


def norm1(a: Matrix) -> float:
    """The largest column sum of the sizes."""
    return max(sum(abs(row[j]) for row in a) for j in range(len(a[0])))


def solve(a: Matrix, b: list[float]) -> list[float]:
    """``a⁻¹·b`` by Gauss's elimination with the largest pivot in each column."""
    n = len(b)
    m = [[*row, b[i]] for i, row in enumerate(a)]
    for c in range(n):
        p = max(range(c, n), key=lambda r: abs(m[r][c]))
        if m[p][c] == 0:
            raise ValueError("the matrix is singular")
        m[c], m[p] = m[p], m[c]
        for r in range(c + 1, n):
            f = m[r][c] / m[c][c]
            if f:
                m[r] = [x - f * y for x, y in zip(m[r], m[c], strict=True)]
    x = [0.0] * n
    for r in range(n - 1, -1, -1):
        x[r] = (m[r][n] - sum(m[r][k] * x[k] for k in range(r + 1, n))) / m[r][r]
    return x


def inverse(a: Matrix) -> Matrix:
    """``a⁻¹``, column by column."""
    n = len(a)
    return transpose([solve(a, [1.0 if i == j else 0.0 for i in range(n)]) for j in range(n)])


def expm(a: Matrix) -> Matrix:
    """``e^a`` by scaling and squaring: ``a/2ˢ`` of norm below a half, Taylor's
    series to :data:`TAYLOR_TERMS` terms, squared ``s`` times."""
    n = len(a)
    norm = norm1(a)
    s = max(0, math.ceil(math.log2(norm / 0.5))) if norm > 0.5 else 0
    scaled = [[x / 2**s for x in row] for row in a]
    total, term = identity(n), identity(n)
    for k in range(1, TAYLOR_TERMS + 1):
        term = [[x / k for x in row] for row in matmul(term, scaled)]
        total = added(total, term)
    for _ in range(s):
        total = matmul(total, total)
    return total


def spectral_radius(a: Matrix) -> float:
    """The largest eigenvalue's size by Gelfand's formula: ``‖A^(2ʲ)‖`` over
    :data:`SQUARINGS` squarings, each scaled back to norm one, its logarithm
    summed with the weight ``2⁻ʲ``."""
    log_size = 0.0
    m = [row[:] for row in a]
    for j in range(SQUARINGS + 1):
        norm = norm1(m)
        if norm == 0:
            return 0.0
        log_size += math.log(norm) / 2**j
        m = [[x / norm for x in row] for row in m]
        if j < SQUARINGS:
            m = matmul(m, m)
    return math.exp(log_size)


def _rotate(s: Matrix, p: int, q: int) -> None:
    """One Jacobi rotation that zeroes ``s[p][q]``, in place."""
    theta = (s[q][q] - s[p][p]) / (2 * s[p][q])
    t = math.copysign(1.0, theta) / (abs(theta) + math.sqrt(theta * theta + 1))
    c = 1 / math.sqrt(t * t + 1)
    sn = t * c
    n = len(s)
    for k in range(n):
        skp, skq = s[k][p], s[k][q]
        s[k][p], s[k][q] = c * skp - sn * skq, sn * skp + c * skq
    for k in range(n):
        spk, sqk = s[p][k], s[q][k]
        s[p][k], s[q][k] = c * spk - sn * sqk, sn * spk + c * sqk


def symmetric_eigenvalues(a: Matrix) -> list[float]:
    """A symmetric matrix's eigenvalues by Jacobi's rotations, until no
    off-diagonal entry is above ``10⁻¹⁴`` of the diagonal's size."""
    s = [row[:] for row in a]
    n = len(s)
    for _ in range(100):
        scale = max(abs(s[i][i]) for i in range(n))
        off = [(abs(s[p][q]), p, q) for p in range(n) for q in range(p + 1, n)]
        if not off or max(off)[0] <= 1e-14 * scale:
            break
        for _, p, q in off:
            if s[p][q] != 0:
                _rotate(s, p, q)
    return [s[i][i] for i in range(n)]


def _kernel_sin(x: float) -> float:
    s1, s2, s3, s4, s5, s6 = SIN_COEFFS
    z = x * x
    r = s2 + z * (s3 + z * (s4 + z * (s5 + z * s6)))
    return x + z * x * (s1 + z * r)


def _kernel_cos(x: float) -> float:
    c1, c2, c3, c4, c5, c6 = COS_COEFFS
    z = x * x
    r = z * (c1 + z * (c2 + z * (c3 + z * (c4 + z * (c5 + z * c6)))))
    hz = 0.5 * z
    w = 1.0 - hz
    return w + (((1.0 - w) - hz) + z * r)


def _reduced(x: float) -> tuple[int, float]:
    """``x = n·π/2 + r``, ``|r| ≤ π/4``: the quadrant ``n mod 4`` and ``r``."""
    n = math.floor(x * INV_PIO2 + 0.5)
    return n % 4, (x - n * PIO2_1) - n * PIO2_1T


def sin(x: float) -> float:
    """The sine, the browser port's to the bit."""
    q, r = _reduced(x)
    if q == 0:
        return _kernel_sin(r)
    if q == 1:
        return _kernel_cos(r)
    return -_kernel_sin(r) if q == 2 else -_kernel_cos(r)


def cos(x: float) -> float:
    """The cosine, the browser port's to the bit."""
    q, r = _reduced(x)
    if q == 0:
        return _kernel_cos(r)
    if q == 1:
        return -_kernel_sin(r)
    return -_kernel_cos(r) if q == 2 else _kernel_sin(r)
