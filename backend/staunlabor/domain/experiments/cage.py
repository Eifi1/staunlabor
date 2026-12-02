"""The Faraday cage: inside a closed metal shell the field is nought; inside a
cage of bars a weak field is left, and the bars' thinness, not the holes,
decides how much.

The exhibit is a cage of metal a person sits in while a high-voltage
generator throws sparks at it: inside, nothing happens, though the cage has
holes, and a radio inside goes quiet.

**The model** (electrostatics in a cross-section, no route). A long cage of
``bars`` round bars on a circle of radius ``R``, all at one potential, in a
uniform outside field ``E₀`` across them; the potential obeys Laplace's
equation ``∂²φ/∂x² + ∂²φ/∂y² = 0`` between the bars, and ``E = −∇φ``. It is
solved by relaxation on a grid of rings and spokes spaced evenly in ``ln r``
and in the angle, :data:`AROUND` points round the circle: in ``u = ln(r/R)``
and ``θ`` the equation keeps its form, ``∂²φ/∂u² + ∂²φ/∂θ² = 0``, so every
point of the grid is the mean of its four neighbours, and the ring of bars
becomes a straight row (Feynman's grid). Each bar is one point of the grid
held at the cage's potential; a point held so acts on the field round it as a
round wire of :data:`POINT_RADIUS` grid steps would (the square lattice's
Green's function, Cserti 1999, Eq. B9): about a hundredth of ``R``. A bar at
every one of the ring's points is a closed shell. The field's symmetry (odd
across the middle line facing it, even along it) leaves a quarter of the
plane to compute, and the cage's own potential is that of its middle line,
nought: a neutral cage. Outside, the grid reaches :data:`OUTSIDE_ROWS` steps,
some 54 ``R``, where the outside field's potential ``−E₀·x`` is held; inside,
:data:`INSIDE_ROWS` steps in, a twentieth of ``R`` from the middle, the
field is taken as uniform there (the grid's own uniform field, ``λ`` below):
the bars' ripple, falling inwards as ``(r/R)^(N−1)``, is down to 10⁻⁴ of its
size at the ring with four bars, and less with more. Successive
over-relaxation, ``ω`` = :data:`OMEGA`, :data:`SWEEPS` sweeps from the
outside field everywhere: every cage's largest change in a sweep falls under
:data:`SETTLED` within 350 sweeps, and what is left after is rounding (the
outermost rows hold some 50 ``E₀·R``, whose last digit is 10⁻¹⁴).

**What it shows.** Inside the closed shell the field is nought; at the shell,
facing the field, it is twice the outside field. Inside the cage of bars a
uniform field is left, weaker the more bars there are: 26 % of the outside
field with 12 bars, 10.5 % with 24, 1.8 % with 60 — the formula of Chapman,
Hewett and Trefethen (SIAM Review 2015) for bars this thin agrees to 1.2 %
up to 24 bars. Near the bars the field ripples from bar to gap, and that
ripple dies inwards as a power of ``r/R`` (Feynman's exponential, on the
ring): the holes are not what lets the field in.

**What it leaves out.** The third dimension: a cross-section of a long cage of
bars, the field across them, where a real cage is a mesh closed on every
side; the bars' thickness, which the grid sets (a hundredth of the radius);
waves (the radio's, the sparks' flash): the field here is still; the sparks
themselves, and the charge they bring onto the cage, which raises the cage
and the person in it together and changes nothing inside.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from functools import lru_cache

#: Grid points round the circle: the step in the angle, and in ``ln r``.
AROUND = 120
STEP = 2 * math.pi / AROUND
#: A quarter of the circle is computed: points 0 to ``QUARTER`` across.
QUARTER = AROUND // 4
COLUMNS = QUARTER + 1
#: Rows inside the ring, down to ``e^(−57·STEP) ≈ 0.05`` of the radius, and
#: outside it, up to ``e^(76·STEP) ≈ 54`` radii, where the outside field is held.
INSIDE_ROWS = 57
OUTSIDE_ROWS = 76
RING = INSIDE_ROWS
ROWS = INSIDE_ROWS + OUTSIDE_ROWS + 1
#: A bar at every point of the ring: the closed shell.
SHELL = AROUND
#: The cages of bars the grid can hold with the field's symmetry: an even
#: number of bars that divides the ring's points, so every bar lies on a point.
BARS = (4, 6, 8, 10, 12, 20, 24, 30, 40, 60)
#: The over-relaxation, found by trying: with it every cage settles within
#: 350 sweeps.
OMEGA = 1.92
#: A fixed count, the same for every cage and in the browser: no sweep count
#: that hangs on the last digit of a change.
SWEEPS = 500
#: Settled: no point moved by more than this in a sweep, in units of ``E₀·R``.
SETTLED = 1e-12
#: The radius of a round wire that acts on the field round it as one held
#: point of a square grid does, in grid steps: ``e^(−γ)/√8`` (the lattice
#: Green's function ``G(0) − G(r) ≈ (ln r + γ + ln 8/2)/(2π)``, Cserti 1999).
POINT_RADIUS = math.exp(-0.5772156649015329) / math.sqrt(8)
#: The grid's own uniform field inward: each row's potential ``1/λ`` of the
#: next row out's, ``cosh(ln λ) = 2 − cos(STEP)`` (the five-point stencil's
#: ``r cos θ``, which ``λ = e^STEP`` approximates to ``STEP³``).
_C = 2 - math.cos(STEP)
LAMBDA = _C + math.sqrt(_C * _C - 1)


@dataclass(frozen=True)
class Cage:
    #: The circle the bars stand on.
    radius_m: float = 1.0
    #: Bars round it, one of :data:`BARS`, or :data:`SHELL` for a closed shell.
    bars: int = 12
    #: The outside field, from the generator, across the bars.
    field_v_m: float = 1e5

    def __post_init__(self) -> None:
        if not 0.2 <= self.radius_m <= 5:
            raise ValueError("the cage is 0.2 to 5 m in radius")
        if self.bars not in BARS and self.bars != SHELL:
            raise ValueError(f"the cage has one of {BARS} bars, or {SHELL} for a closed shell")
        if not 1e3 <= self.field_v_m <= 1e7:
            raise ValueError("the outside field is 1 kV/m to 10 MV/m")


def radii() -> tuple[float, ...]:
    """Each row's radius, as a share of the cage's: ``e^((i − RING)·STEP)``."""
    return tuple(math.exp((i - RING) * STEP) for i in range(ROWS))


def held(bars: int) -> tuple[int, ...]:
    """The ring's points that are bars, across the quarter: every
    ``AROUND/bars``-th, from the one facing the field."""
    if bars not in BARS and bars != SHELL:
        raise ValueError(f"the cage has one of {BARS} bars, or {SHELL} for a closed shell")
    return tuple(range(0, COLUMNS, AROUND // bars))


def start(bars: int) -> list[float]:
    """The potential before the first sweep, row by row, in units of ``E₀·R``:
    the outside field's ``−r·cos θ`` everywhere, inside the cage too, and
    nought on the bars and on the middle line facing the field. One cell more
    at the end, always nought: what the innermost row has below it."""
    rs = radii()
    phi = [-rs[i] * math.cos(j * STEP) for i in range(ROWS) for j in range(COLUMNS)]
    for i in range(ROWS):
        phi[i * COLUMNS + QUARTER] = 0.0
    for j in held(bars):
        phi[RING * COLUMNS + j] = 0.0
    phi.append(0.0)
    return phi


@lru_cache(maxsize=16)
def _nodes(bars: int) -> tuple[tuple[int, int, int, int, int, float], ...]:
    """The points a sweep moves, in the sweep's order (row by row, outwards),
    each with its four neighbours and the weight of their sum. Along the line
    facing the field the point beyond is the mirror of the one before (the
    field is even across it); below the innermost row is the grid's uniform
    field, ``1/λ`` of the point itself, which moves that weight to the
    point's own side: ``1/(4 − 1/λ)``, and the cell below reads nought."""
    bars_at = set(held(bars))
    below = ROWS * COLUMNS
    out = []
    for i in range(ROWS - 1):
        for j in range(QUARTER):
            if i == RING and j in bars_at:
                continue
            p = i * COLUMNS + j
            out.append(
                (
                    p,
                    p - COLUMNS if i > 0 else below,
                    p + COLUMNS,
                    p - 1 if j > 0 else p + 1,
                    p + 1,
                    0.25 if i > 0 else 1 / (4 - 1 / LAMBDA),
                )
            )
    return tuple(out)


def sweep(bars: int, phi: list[float]) -> float:
    """One sweep of over-relaxation, in place: each point moved ``ω`` times
    the way from where it is to the mean of its neighbours. The largest
    change, in units of ``E₀·R``."""
    largest = 0.0
    for p, down, up, left, right, weight in _nodes(bars):
        change = OMEGA * ((phi[down] + phi[up] + phi[left] + phi[right]) * weight - phi[p])
        phi[p] += change
        if change > largest:
            largest = change
        elif -change > largest:
            largest = -change
    return largest


@dataclass(frozen=True)
class Relaxed:
    bars: int
    #: The potential, row by row, :data:`ROWS` × :data:`COLUMNS`, in units of ``E₀·R``.
    phi: tuple[float, ...]
    #: The field at each point, outwards and round the circle (towards the
    #: line across the field), as shares of the outside field.
    radial: tuple[float, ...]
    turning: tuple[float, ...]
    #: The largest change in the last sweep, in units of ``E₀·R``.
    last_change: float
    #: The first sweep whose largest change was under :data:`SETTLED`.
    settled_after: int


def point_fields(phi: list[float]) -> tuple[list[float], list[float]]:
    """The field at every point from its neighbours' potentials, central
    differences: ``−(1/r)·∂φ/∂u`` and ``−(1/r)·∂φ/∂θ``. Across the line
    facing the field the neighbour beyond is the mirror of the one before
    (the slope round is nought there); across the middle line the potential
    turns sign; below the innermost row it is ``1/λ`` of the row's; the
    outermost row, held, takes the slope to the row inside it."""
    rs = radii()
    w = COLUMNS
    radial = [0.0] * (ROWS * w)
    turning = [0.0] * (ROWS * w)
    for i in range(ROWS):
        for j in range(w):
            p = i * w + j
            if i == 0:
                along_u = (phi[p + w] - phi[p] / LAMBDA) / (2 * STEP)
            elif i == ROWS - 1:
                along_u = (phi[p] - phi[p - w]) / STEP
            else:
                along_u = (phi[p + w] - phi[p - w]) / (2 * STEP)
            if j == 0:
                along_theta = 0.0
            elif j == QUARTER:
                along_theta = -phi[p - 1] / STEP
            else:
                along_theta = (phi[p + 1] - phi[p - 1]) / (2 * STEP)
            radial[p] = -along_u / rs[i]
            turning[p] = -along_theta / rs[i]
    return radial, turning


@lru_cache(maxsize=16)
def relax(bars: int) -> Relaxed:
    """The cage's potential after :data:`SWEEPS` sweeps, and its field. It
    does not hang on the cage's size or field, which only scale it."""
    phi = start(bars)
    change = 0.0
    settled_after = 0
    for k in range(1, SWEEPS + 1):
        change = sweep(bars, phi)
        if not settled_after and change < SETTLED:
            settled_after = k
    radial, turning = point_fields(phi)
    return Relaxed(
        bars=bars,
        phi=tuple(phi[: ROWS * COLUMNS]),
        radial=tuple(radial),
        turning=tuple(turning),
        last_change=change,
        settled_after=settled_after,
    )


def field(relaxed: Relaxed, x: float, y: float) -> tuple[float, float]:
    """The field at ``(x, y)``, in units of the cage's radius, as shares of the
    outside field: the points' fields read bilinearly between the four round
    the place (in ``ln r`` and the angle), turned from the ring's directions
    to ``x`` and ``y``. The quarter's field, mirrored: ``E_x`` the same in
    every quarter, ``E_y`` turning sign across each middle line. Inside the
    innermost row, that row's: the uniform field of the middle."""
    r = math.hypot(x, y)
    theta = math.atan2(abs(y), abs(x))
    rows = math.log(r) / STEP + RING if r > 0 else 0.0
    rows = min(max(rows, 0.0), ROWS - 1.0)
    across = min(theta / STEP, float(QUARTER))
    i = min(int(rows), ROWS - 2)
    j = min(int(across), QUARTER - 1)
    s, t = rows - i, across - j
    w = COLUMNS

    def read(values: tuple[float, ...]) -> float:
        return (1 - s) * ((1 - t) * values[i * w + j] + t * values[i * w + j + 1]) + s * (
            (1 - t) * values[(i + 1) * w + j] + t * values[(i + 1) * w + j + 1]
        )

    radial, turning = read(relaxed.radial), read(relaxed.turning)
    cos_t, sin_t = math.cos(theta), math.sin(theta)
    ex = radial * cos_t - turning * sin_t
    ey = radial * sin_t + turning * cos_t
    flip = (1.0 if x >= 0 else -1.0) * (1.0 if y >= 0 else -1.0)
    return ex, ey * flip


def centre_share(relaxed: Relaxed) -> float:
    """The field in the middle of the cage, as a share of the outside field:
    the innermost row's, on the line facing the field."""
    return relaxed.radial[0]


def surface_share(relaxed: Relaxed) -> float:
    """The field just outside the ring on the line facing the field, as a
    share of the outside field: ``−∂φ/∂r`` from the ring's point outwards, by
    the second-order one-sided difference. On a closed shell, the shell's own
    field there."""
    phi, w = relaxed.phi, COLUMNS
    slope = (-3 * phi[RING * w] + 4 * phi[(RING + 1) * w] - phi[(RING + 2) * w]) / (2 * STEP)
    return -slope / radii()[RING]


def bar_radius_share() -> float:
    """The bars' radius, as a share of the cage's: :data:`POINT_RADIUS` grid
    steps, a step at the ring being ``STEP`` radii."""
    return POINT_RADIUS * STEP


def homogenized_share(bars: int) -> float:
    """The field in the middle of a cage of ``bars`` thin bars, as a share of
    the outside field, by Chapman, Hewett and Trefethen's continuum model
    (SIAM Review 57, 2015, Eq. 5.14): ``1/(1 + n/(2·ln(1/(r·n))))``, ``r`` the
    bars' radius in the cage's. For the page's chart, beside the grid's."""
    rn = bar_radius_share() * bars
    return 1 / (1 + bars / (2 * math.log(1 / rn)))


@dataclass(frozen=True)
class CageFigures:
    #: The field in the middle, as a share of the outside field and in V/m.
    centre_share: float
    centre_v_m: float
    #: From bar to bar along the circle, m; ``None`` for the closed shell.
    spacing_m: float | None
    #: The bars' radius, m: the grid's held point as a round wire.
    bar_radius_m: float
    #: Chapman, Hewett and Trefethen's middle field for these bars; ``None``
    #: for the closed shell.
    homogenized_share: float | None
    #: The field at the closed shell, facing the field, as a share of the
    #: outside field; ``None`` for a cage of bars.
    surface_share: float | None
    #: The largest change of the potential in the last sweep, V.
    last_change_v: float
    #: The sweep after which no point moved by more than :data:`SETTLED`.
    settled_after: int


def figures(cage: Cage) -> CageFigures:
    relaxed = relax(cage.bars)
    shell = cage.bars == SHELL
    share = centre_share(relaxed)
    return CageFigures(
        centre_share=share,
        centre_v_m=share * cage.field_v_m,
        spacing_m=None if shell else 2 * math.pi * cage.radius_m / cage.bars,
        bar_radius_m=bar_radius_share() * cage.radius_m,
        homogenized_share=None if shell else homogenized_share(cage.bars),
        surface_share=surface_share(relaxed) if shell else None,
        last_change_v=relaxed.last_change * cage.field_v_m * cage.radius_m,
        settled_after=relaxed.settled_after,
    )
