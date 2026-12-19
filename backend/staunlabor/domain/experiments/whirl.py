"""Three balls on a string: a motor turns the string's top, and at each of three
speeds the string flies out into another shape, a pendulum of one, two or three
parts.

The exhibit (Norman Tuck's *Three Balls on a String*) hangs three light balls
in line on one string from a motor whose speed the visitor sets. Turned on its
own axis, a string would only twist: a string carries no turning moment. So the
model's motor moves the string's top on a small circle, a crank of radius
``a`` (assumed: 2 cm; Tuck's page says only that the string is "attached to a
motor"), and each ball runs on a horizontal circle in step with it.

**A whirl** (:func:`whirls`). In the frame turning with the crank, a steady
whirl stands still: ball ``i`` at ``z_i = x_i + i·y_i`` (``x`` along the crank,
``y`` across it, ahead of it positive), ``h_i`` below its upper neighbour. Each
piece of string is straight. Its tension's upright part carries the weight of
the balls below, ``V_i = g·Σ_{j≥i} m``; its level part, with every ball below
pulled in by ``m·ω²·z`` and held back by the air, ``F = −i·k·ω²·|z|·z``
(``k = ½·ρ·c_w·π·d²/4``, quadratic drag at the ball's speed ``ω·|z|``), gives the
piece's slope ``w_i = −Σ_{j≥i}(m·ω²·z_j + F_j)/V_i``. So from the lowest ball's
circle ``ρ`` up, piece by piece, ``h_i = ℓ/√(1 + |w_i|²)`` and
``z_{i−1} = z_i + h_i·w_i``, to the top, ``z_0``. A whirl is a ``ρ`` whose top
lies on the crank's circle, ``|z_0(ρ)| = a``; turned so that the crank points
along ``x``. Every steady whirl is found so: a string cannot push, so every
piece hangs down, and the top can lie at most the string's length from the
lowest ball, ``ρ ≤ a + L``.

**The root finding, bounded** (:func:`_scan`). ``|z_0(ρ)| − a`` on 600 cells
over ``ρ_j = (a + L)·(j/600)²`` (fine near the axis, where the small whirls
are), each change of sign halved 52 times; at most 12 whirls are refined. A
speed costs at most 601 + 12·53 = 1237 passes up the string, three pieces each
(the 52 halvings and one to set the whirl out);
following the speed (:func:`follow`) looks first within 20 cells of the whirl
it follows, 42 passes and 53 per whirl there, and scans all only where that
whirl has ended. Two whirls closer than a cell are missed.

**Which whirl the string takes** (:func:`follow`). Near a critical speed there
are three: the large one, the small one and one between that does not last.
As the motor's speed changes slowly, the string keeps the whirl it is in, in
steps of 0.02 rad/s to the whirl nearest it (the balls' places summed), until
that whirl ends; then it falls to the nearest one left. From rest
(:func:`sweep`) the string first hangs straight, offset by the crank. That this
is the whirl the string keeps was checked by integrating its motion from each
whirl a sweep up and down passes (the tests repeat some): it holds for one to
three of the page's balls on pieces of 0.5 to 1.2 m with the 2 cm crank, and
fails beyond, where the air holds the balls back less: with tennis balls, or
a 3 cm crank on 0.5 m pieces, large whirls go on past where they last. So the
page keeps to those.

**The critical speeds** (:func:`critical_speeds`, :func:`modes`). Small whirls
obey the hanging chain's linear equations, ``ω²·m·q = K·q``, ``K`` tridiagonal
from the tensions; with equal balls and pieces ``ω_k² = x_k·g/ℓ`` with ``x_k``
the zeros of the Laguerre polynomial ``L_n``, the mode ``q_j = L_{n−j}(x_k)``
(P. C. Müller, DINAME 2007, after Braun 2003, his eqs. 15–19): for three balls
``x = 0.416, 2.294, 6.290``. Found here by halving on the Sturm count of ``K``,
60 halvings each. In the third mode the lowest ball moves an eighth as far as
the top one (``1/L_2(x_3)`` = 0.122): the Phaeno's guide's "one of the balls is
moving not at all". **The continuous chain** (:func:`chain_speeds`): Kolodner
(1955) showed that a uniform heavy string turning about a vertical axis leaves
the vertical at ``ω²L/g = σ_k²/4``, ``σ_k`` the zeros of ``J_0``, and between
the n-th and the next has exactly n shapes besides the straight one (as Amore,
Boyd and Márquez, *Physica D* 2023, quote him). With ``n`` balls
``n·x_{n,1} > n·σ_1²/(4n + 2)`` (DLMF 18.16.10, the ratio tending to 1), which
tends to Kolodner's ``σ_1²/4``.

**The exhibit's string** (:class:`Balls`). Three pieces of 0.8 m (Tuck: "Hanging
Element: 8 feet long"), light balls 15 cm across and 50 g (assumed:
"three lightweight balls"), a crank of 2 cm (assumed); the air 1.2041 kg/m³
(dry, 20 °C), ``c_w`` 0.47 (Wikipedia's "Drag coefficient"). Critical at 21.6,
50.6 and 83.9 turns a minute.

**What it leaves out.** The string's own weight and stiffness; the balls' size
except in the drag, and their spin; the air's drag at a coefficient that does
not change with the speed, and air that the balls set moving; the motor slowing
under load; the transitions themselves, the "steady or irregular loops" between
whirls (the museum's guide), and every motion that is not a whirl in step with
the motor.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.constants import G

#: Dry air at 20 °C and 101.325 kPa, kg/m³ (Wikipedia, "Density of air").
AIR_KG_M3 = 1.2041
#: A ball's drag coefficient (Wikipedia, "Drag coefficient": "0.47 for turbulent flow").
DRAG_COEFFICIENT = 0.47
#: The first three zeros of the Bessel function J₀ (MathWorld: 2.4048, 5.5201, 8.6537).
J0_ZEROS = (2.404825557695773, 5.520078110286311, 8.653727912911013)

#: The scan: cells over the lowest ball's circle, halvings of a change of sign,
#: the most whirls refined at one speed, the cells looked at round a whirl
#: followed, and the step a followed speed changes by, rad/s.
CELLS = 600
HALVINGS = 52
MOST_WHIRLS = 12
WINDOW = 20
FOLLOW_STEP = 0.02
#: Halvings of a critical speed's bracket, and how many critical speeds are reckoned.
SPEED_HALVINGS = 60
MODES = 3
#: A string flies out once its farthest ball circles a twentieth of its length out.
OUT_SHARE = 0.05

#: The page's string: each piece, a ball's mass and diameter, the crank, the balls.
LINK_M = 0.8
BALL_KG = 0.05
BALL_M = 0.15
CRANK_M = 0.02
COUNT = 3

#: The engine's bounds.
LEAST_LINK_M, MOST_LINK_M = 0.01, 3.0
LEAST_MASS_KG, MOST_MASS_KG = 0.001, 2.0
MOST_DIAMETER_M = 0.5
MOST_CRANK_M = 0.2
MOST_COUNT = 100
MOST_SPEED_RAD_S = 30.0


@dataclass(frozen=True)
class Balls:
    #: ℓ: each piece of string, the motor's to the first ball and between balls.
    link_m: float = LINK_M
    #: m and d: each ball's mass and diameter; a diameter of naught, no air.
    mass_kg: float = BALL_KG
    diameter_m: float = BALL_M
    #: a: the crank's radius, the circle the string's top runs on.
    crank_m: float = CRANK_M
    #: n: the balls on the string.
    count: int = COUNT

    def __post_init__(self) -> None:
        if not (math.isfinite(self.link_m) and LEAST_LINK_M <= self.link_m <= MOST_LINK_M):
            raise ValueError("each piece of string is 1 cm to 3 m long")
        if not (math.isfinite(self.mass_kg) and LEAST_MASS_KG <= self.mass_kg <= MOST_MASS_KG):
            raise ValueError("a ball weighs 1 g to 2 kg")
        if not (math.isfinite(self.diameter_m) and 0 <= self.diameter_m <= MOST_DIAMETER_M):
            raise ValueError("a ball is naught to 50 cm across")
        if not (math.isfinite(self.crank_m) and 0 <= self.crank_m <= MOST_CRANK_M):
            raise ValueError("the crank is naught to 20 cm")
        count = self.count
        if isinstance(count, bool) or not isinstance(count, int) or not 1 <= count <= MOST_COUNT:
            raise ValueError(f"one to {MOST_COUNT} balls hang on the string")


@dataclass(frozen=True)
class Whirl:
    """A steady whirl in the frame turning with the crank: the top (the crank's
    end) first, then the balls; ``x`` along the crank, ``y`` across it, ahead
    of it positive, the depths below the motor."""

    rho_m: float
    xs: tuple[float, ...]
    ys: tuple[float, ...]
    depths: tuple[float, ...]


def _speed(omega: float) -> None:
    if not (math.isfinite(omega) and 0 <= omega <= MOST_SPEED_RAD_S):
        raise ValueError("the motor turns at naught to 30 rad/s")


def length_m(b: Balls) -> float:
    """``L = n·ℓ``: the string, motor to the lowest ball."""
    return b.count * b.link_m


def drag_kg_m(b: Balls) -> float:
    """``k = ½·ρ·c_w·π·d²/4``: a ball's quadratic drag, ``F = k·v²``."""
    return 0.5 * AIR_KG_M3 * DRAG_COEFFICIENT * math.pi * b.diameter_m * b.diameter_m / 4


def _shoot(b: Balls, omega: float, rho: float) -> tuple[list[float], list[float], list[float]]:
    """From the lowest ball at ``(ρ, 0)`` up to the top, piece by piece: the
    positions (top first) and each piece's drop. Only sums, products,
    quotients and square roots, so the port's answer is the same to the bit."""
    n, m, k = b.count, b.mass_kg, drag_kg_m(b)
    w2 = omega * omega
    xs, ys, hs = [0.0] * (n + 1), [0.0] * (n + 1), [0.0] * (n + 1)
    xs[n] = rho
    sx = sy = 0.0
    for i in range(n, 0, -1):
        x, y = xs[i], ys[i]
        r = math.sqrt(x * x + y * y)
        # m·ω²·z − i·k·ω²·|z|·z, summed over the balls below the piece.
        sx += w2 * (m * x + k * r * y)
        sy += w2 * (m * y - k * r * x)
        weight = G * m * (n - i + 1)
        wx, wy = -sx / weight, -sy / weight
        h = b.link_m / math.sqrt(1 + wx * wx + wy * wy)
        xs[i - 1], ys[i - 1], hs[i] = x + h * wx, y + h * wy, h
    return xs, ys, hs


def _miss(b: Balls, omega: float, rho: float) -> float:
    """How far the top misses the crank's circle; with neither crank nor air,
    the top's signed place, whose changes of sign are Kolodner's shapes."""
    xs, ys, _ = _shoot(b, omega, rho)
    if b.crank_m == 0 and b.diameter_m == 0:
        return xs[0]
    return math.sqrt(xs[0] * xs[0] + ys[0] * ys[0]) - b.crank_m


def _reach(b: Balls) -> float:
    return b.crank_m + length_m(b)


def _straight(b: Balls) -> Whirl:
    n = b.count
    depths = tuple(i * b.link_m for i in range(n + 1))
    return Whirl(rho_m=0.0, xs=(0.0,) * (n + 1), ys=(0.0,) * (n + 1), depths=depths)


def _whirl(b: Balls, omega: float, rho: float) -> Whirl:
    """The whirl through ``ρ``, turned so that its top lies along the crank."""
    xs, ys, hs = _shoot(b, omega, rho)
    # Without a crank the top is on the axis and the whirl keeps its own turn.
    top = math.sqrt(xs[0] * xs[0] + ys[0] * ys[0])
    c, s = (xs[0] / top, ys[0] / top) if b.crank_m > 0 else (1.0, 0.0)
    depths = [0.0] * len(hs)
    for i in range(1, len(hs)):
        depths[i] = depths[i - 1] + hs[i]
    return Whirl(
        rho_m=rho,
        xs=tuple(x * c + y * s for x, y in zip(xs, ys, strict=True)),
        ys=tuple(y * c - x * s for x, y in zip(xs, ys, strict=True)),
        depths=tuple(depths),
    )


def _halve(b: Balls, omega: float, lo: float, hi: float, below: bool) -> float:
    for _ in range(HALVINGS):
        mid = 0.5 * (lo + hi)
        if (_miss(b, omega, mid) < 0) == below:
            lo = mid
        else:
            hi = mid
    return 0.5 * (lo + hi)


def _scan(b: Balls, omega: float, first: int, last: int) -> list[float]:
    """The roots of :func:`_miss` in the cells ``first`` to ``last``, at most
    :data:`MOST_WHIRLS` of them."""
    reach = _reach(b)
    at = [reach * (j / CELLS) * (j / CELLS) for j in range(first, last + 1)]
    sign = [_miss(b, omega, r) < 0 for r in at]
    roots: list[float] = []
    for j in range(len(at) - 1):
        if sign[j] != sign[j + 1] and len(roots) < MOST_WHIRLS:
            roots.append(_halve(b, omega, at[j], at[j + 1], sign[j]))
    return roots


def whirls(b: Balls, omega: float) -> tuple[Whirl, ...]:
    """Every steady whirl at ``omega`` rad/s, the lowest ball's circle growing;
    without a crank the straight string first."""
    _speed(omega)
    if b.crank_m > 0:
        return tuple(_whirl(b, omega, r) for r in _scan(b, omega, 0, CELLS))
    found = _scan(b, omega, 1, CELLS) if b.diameter_m == 0 else []
    return (_straight(b), *(_whirl(b, omega, r) for r in found))


def _apart(one: Whirl, other: Whirl) -> float:
    pairs = zip(one.xs, other.xs, one.ys, other.ys, strict=True)
    return sum((a - c) * (a - c) + (p - q) * (p - q) for a, c, p, q in pairs)


def _step(b: Balls, whirl: Whirl, omega: float) -> Whirl:
    """The whirl at ``omega`` nearest ``whirl``: among those within
    :data:`WINDOW` cells of it, else among all."""
    if b.crank_m == 0 and whirl.rho_m == 0:
        return _straight(b)
    j = min(CELLS - 1, math.floor(CELLS * math.sqrt(whirl.rho_m / _reach(b))))
    near = _scan(b, omega, max(0, j - WINDOW), min(CELLS, j + WINDOW + 1))
    found = [_whirl(b, omega, r) for r in near] if near else list(whirls(b, omega))
    return min(found, key=lambda other: _apart(whirl, other))


def follow(b: Balls, whirl: Whirl, start: float, end: float) -> Whirl:
    """The whirl the string is in at ``end`` rad/s, the motor turned slowly from
    ``start`` where it was in ``whirl``: steps of at most :data:`FOLLOW_STEP`."""
    _speed(start)
    _speed(end)
    steps = max(1, math.ceil(abs(end - start) / FOLLOW_STEP))
    for s in range(1, steps + 1):
        whirl = _step(b, whirl, start + (end - start) * s / steps)
    return whirl


def sweep(b: Balls, omega: float) -> Whirl:
    """The whirl at ``omega`` after the motor started from rest and sped up slowly."""
    return follow(b, whirls(b, 0.0)[0], 0.0, omega)


def critical_speeds(b: Balls) -> tuple[float, ...]:
    """The lowest (up to three) speeds at which the straight string leaves the
    vertical, rad/s: the eigenvalues of ``K/m``, ``K_ii = (g/ℓ)·(2(n − i) + 1)``,
    ``K_i,i+1 = −(g/ℓ)·(n − i)``, by halving on the Sturm count."""
    n, s = b.count, G / b.link_m
    diagonal = [s * (2 * (n - i) + 1) for i in range(1, n + 1)]
    beside = [s * (n - i) for i in range(1, n)]

    def below(x: float) -> int:
        count, d = 0, diagonal[0] - x
        for i in range(n):
            if i:
                d = diagonal[i] - x - beside[i - 1] * beside[i - 1] / d
            if d == 0:
                d = -1e-300
            count += d < 0
        return count

    speeds = []
    for k in range(1, min(n, MODES) + 1):
        lo, hi = 0.0, s * (4 * n - 2)
        for _ in range(SPEED_HALVINGS):
            mid = 0.5 * (lo + hi)
            if below(mid) >= k:
                hi = mid
            else:
                lo = mid
        speeds.append(math.sqrt(0.5 * (lo + hi)))
    return tuple(speeds)


def modes(b: Balls) -> tuple[tuple[float, ...], ...]:
    """Each critical speed's shape, the balls top first, the lowest at 1: the
    linear pass up the string, ``q_{i−1} = q_i − ℓ·ω²·Σ_{j≥i} q_j/(g·(n − i + 1))``."""
    n = b.count
    shapes = []
    for omega in critical_speeds(b):
        q = [0.0] * (n + 1)
        q[n], total = 1.0, 0.0
        for i in range(n, 0, -1):
            total += q[i]
            q[i - 1] = q[i] - b.link_m * omega * omega * total / (G * (n - i + 1))
        shapes.append(tuple(q[1:]))
    return tuple(shapes)


def chain_speeds(b: Balls) -> tuple[float, ...]:
    """Kolodner's uniform chain of the string's length: ``ω_k = (σ_k/2)·√(g/L)``, rad/s."""
    return tuple(sigma / 2 * math.sqrt(G / length_m(b)) for sigma in J0_ZEROS)


def parts(b: Balls, whirl: Whirl) -> int:
    """The mode the whirl is most like, 1 to 3: its share along each shape,
    ``|Σ q_j·z_j|²/Σ q_j²``, the largest."""
    best, most = 1, -1.0
    for k, q in enumerate(modes(b), start=1):
        along_x = sum(qj * x for qj, x in zip(q, whirl.xs[1:], strict=True))
        along_y = sum(qj * y for qj, y in zip(q, whirl.ys[1:], strict=True))
        share = (along_x * along_x + along_y * along_y) / sum(qj * qj for qj in q)
        if share > most:
            best, most = k, share
    return best


def _radii(whirl: Whirl) -> tuple[float, ...]:
    return tuple(math.sqrt(x * x + y * y) for x, y in zip(whirl.xs[1:], whirl.ys[1:], strict=True))


def branches(b: Balls, top: float, samples: int) -> tuple[tuple[float, float, int], ...]:
    """Every whirl at ``samples + 1`` speeds from naught to ``top``: the speed,
    the farthest ball's circle and the mode it is most like."""
    _speed(top)
    if isinstance(samples, bool) or not isinstance(samples, int) or not 1 <= samples <= 1000:
        raise ValueError("a chart takes 1 to 1000 steps")
    points = []
    for j in range(samples + 1):
        omega = top * j / samples
        for w in whirls(b, omega):
            shown = figures(b, omega, w)
            points.append((omega, shown.largest_m, shown.parts))
    return tuple(points)


@dataclass(frozen=True)
class WhirlFigures:
    #: The motor's speed, turns a minute.
    rpm: float
    #: Each ball's circle, top first, and the farthest.
    radii_m: tuple[float, ...]
    largest_m: float
    #: Whether the string flies out, and the mode it is most like.
    out: bool
    parts: int
    #: The tension at the motor, and the power the motor makes good to the air.
    tension_n: float
    power_w: float


def rpm_of(omega: float) -> float:
    return omega * 60 / (2 * math.pi)


def figures(b: Balls, omega: float, whirl: Whirl) -> WhirlFigures:
    """The page's numbers for ``whirl`` at ``omega`` rad/s."""
    _speed(omega)
    radii = _radii(whirl)
    largest = max(radii)
    k = drag_kg_m(b)
    return WhirlFigures(
        rpm=rpm_of(omega),
        radii_m=radii,
        largest_m=largest,
        out=largest >= OUT_SHARE * length_m(b),
        parts=parts(b, whirl),
        tension_n=G * b.mass_kg * b.count * b.link_m / whirl.depths[1],
        power_w=sum(k * omega * omega * omega * r * r * r for r in radii),
    )
