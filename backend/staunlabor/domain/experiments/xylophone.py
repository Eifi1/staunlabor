"""The sounding bars: how long a bar must be for its note, how its overtones sit, and the undercut that tunes them.

The exhibit is a slope with wooden bars laid across it. A ball let go at the
top rolls down over them and strikes each in turn; laid in the right order,
the bars play a melody. Every bar sounds a note of its own, set by its length
and its thickness, with overtones far from whole multiples of it unless its
underside is carved out.

**The bar** (:class:`Bar`, :func:`frequency_hz`). An Euler–Bernoulli beam
free at both ends, ``(E·I(x)·w″)″ = ω²·μ(x)·w``, ``I = b·h³/12`` and
``μ = ρ·b·h`` for a bar ``b`` wide and ``h(x)`` thick. Uniform, its modes need
``cosh(βL)·cos(βL) − 1 = 0`` (Wikipedia's "Euler–Bernoulli beam theory",
the free–free beam), ``β_n·L`` = 4.7300, 7.8532, 10.9956, and a mode sounds at
``f_n = (β_n·L)²/(2π·L²)·√(E·I/μ)``, ``√(E·I/μ) = t·√(E/(12ρ))`` for a bar
``t`` thick: the overtones stand at 2.7565 and 5.4039 times the fundamental,
and the pitch goes with ``t/L²``. An octave up takes ``L/√2``, 29 % shorter,
not half the length as on a string; twice the thickness does it too.

**The undercut** (:func:`thickness_share`). The underside carved out in a
parabola across the middle, as Orduña-Bustamante (1991) takes it: ``depth``
of the thickness at the middle, over ``width`` of the length,
``h = t·(1 − depth·(1 − u²))`` with ``u`` from −1 to 1 across the cut. The cut
takes stiffness from the middle, where the fundamental bends most, and lowers
it more than the overtones: carved right, the second mode stands at 3 times
the fundamental and the third at 6 (a xylophone's twelfth), or the second at 4
(a marimba's two octaves, HyperPhysics). A parabola cannot bring the third to
the 10 a marimba's makers aim for: tuned 1 : 4, it stands at 9.40 at most,
near a width of 0.7 (the tests' scan); :func:`tuned` gives the cuts for
1 : 3 : 6 and 1 : 4 : 9.

**How it is solved** (:func:`roots`, :func:`shape`). The bar in pieces: the
two uniform ends, and the cut in :data:`SLICES` slices, each with the mean of
``h`` and of ``h³`` over it (exact, by four-point Gauss–Legendre). In a piece
of constant ``E·I`` and ``μ`` the solution is a sum of ``cosh``, ``sinh``,
``cos`` and ``sin`` of ``β·x``, ``β⁴ = ω²·μ/(E·I)`` (Krylov's functions), so the
state ``(w, w′, M, V)`` crosses each piece exactly; started at a free end with
``M = V = 0`` from ``(1, 0)`` and ``(0, 1)``, the far end is free too where the
two ends' ``M`` and ``V`` make a determinant of naught. Its roots in
``λ = β·L`` of the uniform bar's ends are found by a scan in quarters and
halving until the bracket cannot be halved, as the tuning fork's; the shape
from the same crossing, scaled so that its square, weighted by the mass,
averages 1 over the bar (the uniform bar's ends then swing ±2).

**The blow** (:func:`shares`, :func:`swings`). An instant blow at ``ξ₀`` gives
each mode the energy ``∝ φ_n(ξ₀)²``; the page gives each mode's swing, the
square root, over the largest. Struck in the middle, the second mode, bent
one way on the left and the other on the right, gets nothing. Each swing then
falls by the logarithmic decrement :data:`DECREMENT` a swing, ``e^(−δ·f·t)``:
0.008, read from Murata, Matsumoto & Nakamura's figure for a rosewood bar's
fundamental (2023); that every mode keeps it is assumed, and their third mode
lost about nine times as much a swing.

**The run** (:class:`Run`, :func:`arrival_s`). A solid ball rolling without
slipping down a slope ``α``: ``a = g·sin α/(1 + 2/5)`` (Wikipedia's "Rolling"
with the ball's ``I = (2/5)·m·r²``), so after a drop ``h`` it runs at
``v = √(10/7·g·h)``. The bars lie :data:`SPACING_M` apart, the first
:data:`LEAD_M` below the ball's start, and the ball strikes each at its middle
when it reaches it, ``t_k = √(2·s_k/a)``: the notes come quicker towards the
foot. The eight bars of the run are the page's bar for the lowest note and its
copies, the same thickness and the same cut, shortened for a major scale in
equal temperament, ``2^(s/12)`` for ``s`` semitones: ``L·2^(−s/24)``.

**What it leaves out.** Shear and rotary inertia, which lower the overtones of
a thick bar (Orduña-Bustamante's optimal cuts take them in; Murata et al.
measured the third mode of their rectangular rosewood bar at 4.8 times the
fundamental); the bar's width and its twisting modes; the cords it hangs on
and the resonator tube under it; how each mode hands its sound to the air;
the blow's length and a ball's bounce; the knocks the ball takes on the bars,
and its rolling resistance.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from functools import cache

from staunlabor.domain.experiments.constants import SOLID_BALL_INERTIA, G

#: Honduran rosewood (Dalbergia stevensonii), the Wood Database: "Elastic
#: Modulus 3,190,000 lbf/in2 (22 GPa)", "Average Dried Weight 64.0 lbs/ft3
#: (1,025 kg/m3)".
YOUNGS_PA = 22e9
DENSITY_KG_M3 = 1025.0
#: The page's bar: 40 cm long, 2 cm thick, not cut.
LENGTH_M = 0.4
THICKNESS_M = 0.02
START_DEPTH = 0.0
START_WIDTH = 0.6
#: The page's blow: in the middle, where the ball strikes.
START_AT = 0.5
#: The modes the page keeps.
MODES = 3
#: The swing's logarithmic decrement, a swing: a rosewood bar's fundamental.
DECREMENT = 0.008
#: The cut's slices.
SLICES = 100
#: The deepest cut, a share of the thickness, and the narrowest, of the length.
DEEPEST = 0.9
NARROWEST = 0.1
#: A bar is a beam while it is this many times as long as it is thick.
SLENDER = 5.0
#: The run: the slope, the bars' spacing and the first bar's distance from the
#: ball's start.
ANGLE_DEG = 3.0
SPACING_M = 0.06
LEAD_M = 0.06
#: The bars on the slope.
BARS = 8
#: A major scale's steps from its lowest note, semitones.
SCALE = (0, 2, 4, 5, 7, 9, 11, 12)
#: The tunes the page offers, steps of the scale: up the scale, and Frère
#: Jacques's first two bars.
MELODIES: dict[str, tuple[int, ...]] = {
    "scale": (0, 1, 2, 3, 4, 5, 6, 7),
    "jacques": (0, 1, 2, 0, 0, 1, 2, 0),
}
START_MELODY = "scale"
#: The tunings the page carves: the second and the third mode over the first.
TARGETS: dict[str, tuple[float, float]] = {"xylophone": (3.0, 6.0), "marimba": (4.0, 9.0)}

#: The scan that brackets a root, in ``λ``: the roots lie about π apart.
_SCAN = 0.25
#: The scan that brackets a node along the bar.
_NODE_SCAN = 0.01
#: Where Newton's steps for a tuning start (depth, width), and its finite step.
_GUESSES: dict[str, tuple[float, float]] = {"xylophone": (0.16, 0.55), "marimba": (0.53, 0.48)}
_NEWTON_STEP = 1e-6
_NEWTON_ROUNDS = 30
_NEWTON_WITHIN = 1e-10
#: The points of the integral of a shape's square: at most this far apart along a piece.
_SAMPLE = 0.005
#: Four-point Gauss–Legendre: exact for the cube of a parabola.
_GAUSS = (
    (-0.8611363115940526, 0.34785484513745385),
    (-0.33998104358485626, 0.6521451548625461),
    (0.33998104358485626, 0.6521451548625461),
    (0.8611363115940526, 0.34785484513745385),
)


@dataclass(frozen=True)
class Bar:
    #: L and t: the bar's length and its thickness where it is not cut.
    length_m: float = LENGTH_M
    thickness_m: float = THICKNESS_M
    #: The cut: its depth at the middle, a share of the thickness; its width, of the length.
    depth: float = START_DEPTH
    width: float = START_WIDTH
    #: E and ρ: the wood's.
    youngs_pa: float = YOUNGS_PA
    density_kg_m3: float = DENSITY_KG_M3

    def __post_init__(self) -> None:
        if not 0.05 <= self.length_m <= 2:
            raise ValueError("a bar is 5 cm to 2 m long")
        if not 0.001 <= self.thickness_m <= 0.1:
            raise ValueError("a bar is 1 mm to 10 cm thick")
        if self.length_m < SLENDER * self.thickness_m:
            raise ValueError(f"a bar is at least {SLENDER:g} times as long as it is thick")
        _cut_ok(self.depth, self.width)
        if not 1e8 <= self.youngs_pa <= 1e12:
            raise ValueError("the modulus is 0.1 to 1000 GPa")
        if not 100 <= self.density_kg_m3 <= 25_000:
            raise ValueError("the bar weighs 100 to 25,000 kg a cubic metre")


@dataclass(frozen=True)
class Run:
    #: α: the slope.
    angle_deg: float = ANGLE_DEG
    #: The bars' spacing along the slope, and the first bar's distance from the ball's start.
    spacing_m: float = SPACING_M
    lead_m: float = LEAD_M

    def __post_init__(self) -> None:
        if not 1 <= self.angle_deg <= 30:
            raise ValueError("the slope is 1° to 30°")
        if not 0.03 <= self.spacing_m <= 0.2:
            raise ValueError("the bars lie 3 to 20 cm apart")
        if not 0.01 <= self.lead_m <= 0.5:
            raise ValueError("the first bar lies 1 to 50 cm below the start")


def _cut_ok(depth: float, width: float) -> None:
    if not (math.isfinite(depth) and 0 <= depth <= DEEPEST):
        raise ValueError(f"a cut takes naught to {DEEPEST:g} of the thickness")
    if not (math.isfinite(width) and NARROWEST <= width <= 1):
        raise ValueError(f"a cut spans {NARROWEST:g} of the length to all of it")


def _count(n: int) -> None:
    if isinstance(n, bool) or not isinstance(n, int) or not 1 <= n <= MODES + 1:
        raise ValueError(f"a mode is counted from 1 to {MODES + 1}")


def _place(xi: float) -> None:
    if not (math.isfinite(xi) and 0 <= xi <= 1):
        raise ValueError("a place on the bar lies from one end to the other")


def thickness_share(depth: float, width: float, xi: float) -> float:
    """``h/t`` at ``ξ`` from one end: 1 outside the cut, ``1 − depth·(1 − u²)``
    across it, ``u = (2ξ − 1)/width``."""
    _cut_ok(depth, width)
    _place(xi)
    u = (2 * xi - 1) / width
    return 1.0 if abs(u) >= 1 else 1 - depth * (1 - u * u)


def _slice(depth: float, u0: float, u1: float) -> tuple[float, float]:
    """The means of ``h/t`` and of its cube over ``u0`` to ``u1``. Summed in a
    plain loop, not by ``sum``, which compensates its rounding from Python 3.12
    on: the browser's port adds the same way, so both cross the same bar."""
    mid, half = (u0 + u1) / 2, (u1 - u0) / 2
    mean = cube = 0.0
    for g, w in _GAUSS:
        h = 1 - depth * (1 - (mid + g * half) ** 2)
        mean += w * h
        cube += w * h**3
    return mean / 2, cube / 2


@cache
def _pieces(depth: float, width: float) -> tuple[tuple[float, float, float], ...]:
    """The bar in pieces of constant section: ``(length, E·I, μ)``, each a share
    of the uncut bar's. A bar not cut is one piece."""
    if depth == 0:
        return ((1.0, 1.0, 1.0),)
    end = (1 - width) / 2
    cut = []
    for k in range(SLICES):
        mean, cube = _slice(depth, -1 + 2 * k / SLICES, -1 + 2 * (k + 1) / SLICES)
        cut.append((width / SLICES, cube, mean))
    ends = ((end, 1.0, 1.0),) if end > 0 else ()
    return (*ends, *cut, *ends)


State = tuple[float, float, float, float]


def _cross(y: State, piece: tuple[float, float, float], lam: float, share: float = 1.0) -> State:
    """``(w, w′, M, V)`` carried ``share`` of the way across ``piece`` at ``λ``:
    Krylov's functions of ``z = β·x``, ``β = λ·(μ/EI)^¼``."""
    length, ei, mu = piece
    b = lam * (mu / ei) ** 0.25
    z = b * length * share
    ch, sh, c, s = math.cosh(z), math.sinh(z), math.cos(z), math.sin(z)
    s1, s2, s3, s4 = (ch + c) / 2, (sh + s) / 2, (ch - c) / 2, (sh - s) / 2
    w, t, m, v = y
    k = ei * b * b
    return (
        w * s1 + t * s2 / b + m * s3 / k + v * s4 / (k * b),
        w * b * s4 + t * s1 + m * s2 / (ei * b) + v * s3 / k,
        k * w * s3 + ei * b * t * s4 + m * s1 + v * s2 / b,
        k * b * w * s2 + k * t * s3 + m * b * s4 + v * s1,
    )


def _far(depth: float, width: float, lam: float) -> tuple[State, State]:
    """The far end's states, started free from ``(w, w′) = (1, 0)`` and ``(0, 1)``."""
    a: State = (1.0, 0.0, 0.0, 0.0)
    b: State = (0.0, 1.0, 0.0, 0.0)
    for piece in _pieces(depth, width):
        a, b = _cross(a, piece, lam), _cross(b, piece, lam)
    return a, b


def determinant(depth: float, width: float, lam: float) -> float:
    """``M_a·V_b − M_b·V_a`` at the far end: naught where the bar has a mode."""
    a, b = _far(depth, width, lam)
    return a[2] * b[3] - b[2] * a[3]


def _halved(depth: float, width: float, lo: float, hi: float, at_lo: float) -> float:
    while True:
        mid = 0.5 * (lo + hi)
        if mid <= lo or mid >= hi:
            return mid
        value = determinant(depth, width, mid)
        if value == 0:
            return mid
        if (value > 0) == (at_lo > 0):
            lo, at_lo = mid, value
        else:
            hi = mid


@cache
def _roots(depth: float, width: float) -> tuple[float, ...]:
    found: list[float] = []
    x, before = _SCAN, determinant(depth, width, _SCAN)
    while len(found) < MODES + 1:
        after = determinant(depth, width, x + _SCAN)
        if (after > 0) != (before > 0):
            found.append(_halved(depth, width, x, x + _SCAN, before))
        x, before = x + _SCAN, after
    return tuple(found)


def roots(depth: float, width: float) -> tuple[float, ...]:
    """``λ_n = β_n·L`` of the uncut bar's ends, the four lowest modes: a scan
    in quarters for a change of sign and halving; kept once found."""
    _cut_ok(depth, width)
    return _roots(float(depth), float(width))


def ratio(depth: float, width: float, n: int) -> float:
    """``f_n/f_1 = (λ_n/λ_1)²``: the same for every bar of the same cut."""
    _count(n)
    found = roots(depth, width)
    return (found[n - 1] / found[0]) ** 2


def stiffness_m2_s(bar: Bar) -> float:
    """``√(E·I/μ) = t·√(E/(12ρ))`` where the bar is not cut."""
    return bar.thickness_m * math.sqrt(bar.youngs_pa / (12 * bar.density_kg_m3))


def frequency_hz(bar: Bar, n: int) -> float:
    """``f_n = λ_n²/(2π·L²)·√(E·I/μ)``."""
    _count(n)
    return roots(bar.depth, bar.width)[n - 1] ** 2 / (2 * math.pi * bar.length_m**2) * stiffness_m2_s(bar)


@cache
def _mode(depth: float, width: float, n: int) -> tuple[tuple[State, ...], float]:
    """The ``n``-th mode's state where each piece starts, and the factor that
    makes its square, weighted by the mass, average 1 with the end positive."""
    lam = _roots(depth, width)[n - 1]
    a, b = _far(depth, width, lam)
    # The start (w, w′) that leaves the far end free: the null vector of the row
    # with more weight, so a row near naught does not decide it.
    row = (a[2], b[2]) if abs(a[2]) + abs(b[2]) >= abs(a[3]) + abs(b[3]) else (a[3], b[3])
    y: State = (row[1], -row[0], 0.0, 0.0)
    starts: list[State] = []
    total = 0.0
    for piece in _pieces(depth, width):
        starts.append(y)
        steps = 2 * max(1, math.ceil(piece[0] / (2 * _SAMPLE)))
        values = [y[0] ** 2] + [_cross(y, piece, lam, j / steps)[0] ** 2 for j in range(1, steps + 1)]
        # Simpson's rule over the piece, weighted by its mass; a plain loop, as in `_slice`.
        inner = 0.0
        for j in range(1, steps):
            inner += (4 if j % 2 else 2) * values[j]
        total += piece[2] * piece[0] / (3 * steps) * (values[0] + inner + values[-1])
        y = _cross(y, piece, lam)
    scale = math.copysign(1 / math.sqrt(total), starts[0][0])
    return tuple(starts), scale


def shape(depth: float, width: float, n: int, xi: float) -> float:
    """``φ_n(ξ)``: the ``n``-th mode's swing at ``ξ`` from one end, its square,
    weighted by the mass, averaging 1 over the bar, positive at ``ξ = 0``. The
    bar is the same from both ends, so the far half is the near one mirrored,
    the odd modes alike and the even ones against: the even modes are naught
    in the middle exactly, not by the rounding of a crossing of the whole bar."""
    _cut_ok(depth, width)
    _count(n)
    _place(xi)
    if xi > 0.5:
        near = _near_half(float(depth), float(width), n, 1 - xi)
        return near if n % 2 else -near
    if xi == 0.5 and n % 2 == 0:
        return 0.0
    return _near_half(float(depth), float(width), n, xi)


def _near_half(depth: float, width: float, n: int, xi: float) -> float:
    starts, scale = _mode(depth, width, n)
    lam = _roots(depth, width)[n - 1]
    pieces = _pieces(depth, width)
    at, k = 0.0, 0
    # The piece ξ lies in; the last takes what the sum of the lengths leaves over.
    while k < len(pieces) - 1 and xi > at + pieces[k][0]:
        at, k = at + pieces[k][0], k + 1
    return scale * _cross(starts[k], pieces[k], lam, min(1.0, (xi - at) / pieces[k][0]))[0]


def nodes(depth: float, width: float, n: int) -> tuple[float, ...]:
    """Where the ``n``-th mode stands still, shares from one end: ``n + 1`` of
    them, bracketed in steps of :data:`_NODE_SCAN` and halved."""
    found: list[float] = []
    before, k = shape(depth, width, n, 0.0), 0
    while len(found) < n + 1:
        after = shape(depth, width, n, min(1.0, (k + 1) * _NODE_SCAN))
        if (after > 0) != (before > 0):
            lo, hi, at_lo = k * _NODE_SCAN, min(1.0, (k + 1) * _NODE_SCAN), before
            while (mid := 0.5 * (lo + hi)) > lo and mid < hi:
                value = shape(depth, width, n, mid)
                if (value > 0) == (at_lo > 0):
                    lo, at_lo = mid, value
                else:
                    hi = mid
            found.append(mid)
        k, before = k + 1, after
    return tuple(found)


def shares(bar: Bar, at: float) -> tuple[float, ...]:
    """Each kept mode's swing after an instant blow at ``at``, ``|φ_n(ξ₀)|``,
    over the largest of them."""
    given = [abs(shape(bar.depth, bar.width, n, at)) for n in range(1, MODES + 1)]
    most = max(given)
    return tuple(g / most if most > 0 else 0.0 for g in given)


def decay_s(bar: Bar, n: int) -> float:
    """``τ_n = 1/(δ·f_n)``: the time a swing takes to fall to ``1/e``."""
    return 1 / (DECREMENT * frequency_hz(bar, n))


def swings(bar: Bar, at: float, t_s: float) -> tuple[float, ...]:
    """Each kept mode's swing ``t_s`` after the blow, over the largest right after it."""
    if not (math.isfinite(t_s) and t_s >= 0):
        raise ValueError("time is counted from the blow on")
    return tuple(s * math.exp(-t_s / decay_s(bar, n)) for n, s in enumerate(shares(bar, at), start=1))


def octave_length_m(bar: Bar) -> float:
    """The length that sounds an octave higher, the rest kept: ``L/√2``."""
    return bar.length_m / math.sqrt(2)


def _step(degree: int) -> int:
    if isinstance(degree, bool) or not isinstance(degree, int) or not 0 <= degree < len(SCALE):
        raise ValueError(f"a note is a step of the scale, 0 to {len(SCALE) - 1}")
    return SCALE[degree]


def note_hz(bar: Bar, degree: int) -> float:
    """The scale's ``degree``-th note over ``bar``'s: ``f_1·2^(s/12)``."""
    return frequency_hz(bar, 1) * 2 ** (_step(degree) / 12)


def note_length_m(bar: Bar, degree: int) -> float:
    """The length of the bar for that note, the thickness and the cut kept: ``L·2^(−s/24)``."""
    return bar.length_m * 2 ** (-_step(degree) / 24)


def melody(name: str) -> tuple[int, ...]:
    if name not in MELODIES:
        raise ValueError(f"the tunes are {', '.join(MELODIES)}")
    return MELODIES[name]


def acceleration_m_s2(run: Run) -> float:
    """``a = g·sin α/(1 + 2/5)``: a solid ball rolling without slipping."""
    return G * math.sin(math.radians(run.angle_deg)) / (1 + SOLID_BALL_INERTIA)


def _bar(k: int) -> None:
    if isinstance(k, bool) or not isinstance(k, int) or not 0 <= k < BARS:
        raise ValueError(f"the bars on the slope are counted 0 to {BARS - 1}")


def distance_m(run: Run, k: int) -> float:
    """How far the ball rolls from its start to the ``k``-th bar's middle line."""
    _bar(k)
    return run.lead_m + k * run.spacing_m


def arrival_s(run: Run, k: int) -> float:
    """``t_k = √(2·s_k/a)``: when the ball strikes the ``k``-th bar."""
    return math.sqrt(2 * distance_m(run, k) / acceleration_m_s2(run))


def speed_m_s(run: Run, k: int) -> float:
    """``v = √(2·g·h/(1 + 2/5)) = √(10/7·g·h)``, ``h`` the drop to the ``k``-th bar."""
    drop = distance_m(run, k) * math.sin(math.radians(run.angle_deg))
    return math.sqrt(2 * G * drop / (1 + SOLID_BALL_INERTIA))


def rolled_m(run: Run, t_s: float) -> float:
    """``a·t²/2``: how far the ball has rolled ``t_s`` after it was let go."""
    if not (math.isfinite(t_s) and t_s >= 0):
        raise ValueError("time is counted from the start on")
    return acceleration_m_s2(run) * t_s * t_s / 2


def _solve2(j: tuple[tuple[float, float], tuple[float, float]], r: tuple[float, float]) -> tuple[float, float]:
    (a, b), (c, d) = j
    det = a * d - b * c
    return ((d * r[0] - b * r[1]) / det, (a * r[1] - c * r[0]) / det)


@cache
def tuned(kind: str) -> tuple[float, float]:
    """The cut ``(depth, width)`` whose second and third modes stand at
    :data:`TARGETS`' ratios: Newton's steps from :data:`_GUESSES`, the slopes
    by a step of :data:`_NEWTON_STEP` in each."""
    if kind not in TARGETS:
        raise ValueError(f"the tunings are {', '.join(TARGETS)}")
    goal = TARGETS[kind]

    def miss(d: float, w: float) -> tuple[float, float]:
        return (ratio(d, w, 2) - goal[0], ratio(d, w, 3) - goal[1])

    d, w = _GUESSES[kind]
    for _ in range(_NEWTON_ROUNDS):
        r = miss(d, w)
        if max(abs(r[0]), abs(r[1])) < _NEWTON_WITHIN:
            return d, w
        rd, rw = miss(d + _NEWTON_STEP, w), miss(d, w + _NEWTON_STEP)
        slopes = (
            ((rd[0] - r[0]) / _NEWTON_STEP, (rw[0] - r[0]) / _NEWTON_STEP),
            ((rd[1] - r[1]) / _NEWTON_STEP, (rw[1] - r[1]) / _NEWTON_STEP),
        )
        step = _solve2(slopes, r)
        d, w = min(DEEPEST, max(0.0, d - step[0])), min(1.0, max(NARROWEST, w - step[1]))
    raise ValueError(f"no cut found for {kind}")


@dataclass(frozen=True)
class XylophoneFigures:
    #: The kept modes' tones, and over the fundamental.
    frequencies_hz: tuple[float, ...]
    ratios: tuple[float, ...]
    #: Where the fundamental stands still, shares from one end.
    nodes: tuple[float, ...]
    #: Each mode's swing right after the blow, over the largest.
    shares: tuple[float, ...]
    #: Each mode's swing falls to 1/e in this time.
    decay_s: tuple[float, ...]
    #: The length an octave up takes.
    octave_length_m: float
    #: The run's bars for the scale's eight notes, their tones, and when and how
    #: fast the ball reaches each place on the slope.
    lengths_m: tuple[float, ...]
    notes_hz: tuple[float, ...]
    arrivals_s: tuple[float, ...]
    speeds_m_s: tuple[float, ...]


def figures(bar: Bar, at: float, run: Run) -> XylophoneFigures:
    """The page's numbers for ``bar`` struck at ``at`` and the ``run`` it lies on."""
    places = range(BARS)
    return XylophoneFigures(
        frequencies_hz=tuple(frequency_hz(bar, n) for n in range(1, MODES + 1)),
        ratios=tuple(ratio(bar.depth, bar.width, n) for n in range(1, MODES + 1)),
        nodes=nodes(bar.depth, bar.width, 1),
        shares=shares(bar, at),
        decay_s=tuple(decay_s(bar, n) for n in range(1, MODES + 1)),
        octave_length_m=octave_length_m(bar),
        lengths_m=tuple(note_length_m(bar, k) for k in range(len(SCALE))),
        notes_hz=tuple(note_hz(bar, k) for k in range(len(SCALE))),
        arrivals_s=tuple(arrival_s(run, k) for k in places),
        speeds_m_s=tuple(speed_m_s(run, k) for k in places),
    )
