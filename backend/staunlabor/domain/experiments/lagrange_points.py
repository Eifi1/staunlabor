"""Five places that keep pace: a probe beside the five Lagrange points of two bodies.

Two heavy bodies circle their common centre of mass, the sun and the earth say; a
probe too light to move either is set down near one of the five points where it
goes round with them in the same time. Everything is seen from the frame that
turns with the two, in which they stand still (the circular restricted three-body
problem; N. J. Cornish, "The Lagrange Points", notes for NASA's WMAP mission,
1998; T. Greenspan, "Stability of the Lagrange Points, L4 and L5", 2014).

**The units.** Lengths in the distance ``R`` of the two bodies, times so that they
turn by one radian in one unit, so ``G(M₁ + M₂) = 1`` and ``Ω = 1``. The smaller
body has the share ``μ = M₂/(M₁ + M₂)`` of the mass and stands at ``1 − μ``, the
larger at ``−μ``, the centre of mass at naught; the two turn anticlockwise, seen
from the north, so "ahead" of the smaller body is upwards.

**The motion** (:func:`run`): ``x″ − 2y′ = W_x``, ``y″ + 2x′ = W_y`` with
``W = ½(x² + y²) + (1 − μ)/r₁ + μ/r₂`` (Greenspan's 2.8 and 2.9; ``W`` is his
potential with the sign turned): both pulls, the centrifugal push, and the Coriolis
force, the sideways push on whatever moves in a turning frame. Solved with
Runge and Kutta's method of the fourth order in even steps.

**The points** (:func:`place`). L1, L2 and L3 lie on the line through both bodies,
where pulls and centrifugal push cancel (Wikipedia, "Lagrange point"); found by
halving. L4 and L5 make an equilateral triangle with the two, ahead and behind.

**Whether a probe stays** (:func:`rates`). Close to a point the motion is linear and
``λ⁴ + (4 − W_xx − W_yy)λ² + W_xx·W_yy − W_xy² = 0``. Where a root ``λ`` has a
positive real part, a deviation grows by the factor e in the time ``1/λ``: so at L1,
L2 and L3, always. At L4 and L5 all four are imaginary, and the probe loops round the
point, as long as the larger body has more than ``(25 + 3√69)/2 = 24.96`` times the
smaller one's mass; :func:`limit_ratio` finds it by halving, from the roots.

**At L3** the roots give a time of ``1/√(21μ/8)`` for a light planet, 57 years for
sun and earth. Cornish's notes say "roughly 150 years"; the curvatures printed there
(3Ω² and 7M₂/8M₁·Ω²) give 57 in the equation above, as do the eigenvalue
``√(21μ/8)`` of Baldomá, Giralt and Guardia ("Breakdown of homoclinic orbits to L3 in
the RPC3BP (I)", 2021, eq. 1.2) and this engine's integration, so the page says 57.

**The start** (:class:`Setup`). The probe is set down at rest in the turning frame, a
share of the point's distance from the smaller body beside it: at L1 and L2 on the
line, away from the smaller body; at the others along the orbit, farther from the
smaller body (at L3, where both ways lead closer, ahead). It counts as having left
once it is farther from its point than the smaller body is, or than ``R`` at L3.

**What it leaves out.** All other bodies (the moon, which circles with the earth, and
Jupiter pull at a real probe near the sun–earth points; the sun at one near the
earth–moon points), the orbits' being ellipses, light's pressure, any motion out of
the plane, so the halo orbits real probes fly round L1 and L2, and every engine.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

Pair = Literal["earth", "jupiter", "moon"]
Point = Literal["L1", "L2", "L3", "L4", "L5"]


@dataclass(frozen=True)
class Bodies:
    #: M₁/M₂: how many times heavier the larger body is.
    ratio: float
    #: R: how far apart they are, km.
    distance_km: float
    #: The time of one turn, days.
    turn_d: float


#: Sun and earth, sun and Jupiter, earth and moon: the masses and distances as
#: Wikipedia has them, the time of a turn against the stars.
PAIRS: dict[str, Bodies] = {
    "earth": Bodies(332_946.0487, 149.598e6, 365.256),
    "jupiter": Bodies(1047.35, 778.34e6, 4332.59),
    "moon": Bodies(81.3005678, 384_400.0, 27.321661),
}
DAY_S = 86_400.0
POINTS = ("L1", "L2", "L3", "L4", "L5")

#: The bounds: the ratio of the masses, and how far beside its point the probe
#: starts, in hundredths of the point's distance from the smaller body.
RATIOS = (10.0, 1e6)
MOST_OFFSET = 20.0
#: How often an interval is halved until it is as narrow as a float allows.
HALVINGS = 80
#: The steps of a turn, the fewest of a whole run, and the most points a path keeps.
STEPS_A_TURN = 120
LEAST_STEPS = 2400
MOST_POINTS = 600
#: How long a run lasts: so many times the time in which a deviation grows by e, or
#: so many loops; where it grows ever so slowly at L4 or L5, at most so many turns.
GROWTHS = 12.0
LOOPS = 2.0
MOST_TURNS = 60.0


@dataclass(frozen=True)
class Setup:
    #: Which two bodies: their distance and the time of their turn.
    pair: Pair = "earth"
    #: M₁/M₂: the pair's own, or another, as if the smaller body were heavier.
    ratio: float = PAIRS["earth"].ratio
    #: The point beside which the probe is set down.
    point: Point = "L2"
    #: How far beside it, in hundredths of the point's distance from the smaller body.
    offset_pct: float = 1.0

    def __post_init__(self) -> None:
        if self.pair not in PAIRS:
            raise ValueError("the two bodies are sun and earth, sun and Jupiter, or earth and moon")
        if not (math.isfinite(self.ratio) and RATIOS[0] <= self.ratio <= RATIOS[1]):
            raise ValueError("the larger body is 10 to 1,000,000 times as heavy as the smaller")
        if self.point not in POINTS:
            raise ValueError("the points are L1 to L5")
        if not (math.isfinite(self.offset_pct) and 0 <= self.offset_pct <= MOST_OFFSET):
            raise ValueError("the probe starts naught to 20 hundredths beside its point")


def share(ratio: float) -> float:
    """``μ = M₂/(M₁ + M₂)``: the smaller body's share of the mass."""
    return 1 / (1 + ratio)


def _line_balance(mu: float, point: str, u: float) -> float:
    """Pulls less centrifugal push on the line, ``u`` from the smaller body at L1 and L2
    and from the larger at L3; positive on the smaller ``u``'s side of the balance."""
    if point == "L1":
        return mu / u**2 - (1 - mu) / (1 - u) ** 2 + (1 - mu - u)
    if point == "L2":
        return mu / u**2 + (1 - mu) / (1 + u) ** 2 - (1 - mu + u)
    return (1 - mu) / u**2 + mu / (1 + u) ** 2 - (mu + u)


def gap(mu: float, point: str) -> float:
    """How far L1 or L2 is from the smaller body, L3 from the larger, in ``R``, by halving."""
    low, high = (0.5, 1.5) if point == "L3" else (1e-6, 0.9)
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if _line_balance(mu, point, middle) > 0:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def place(mu: float, point: str) -> tuple[float, float]:
    """Where a point lies, from the centre of mass, in ``R``."""
    if point == "L1":
        return 1 - mu - gap(mu, point), 0.0
    if point == "L2":
        return 1 - mu + gap(mu, point), 0.0
    if point == "L3":
        return -mu - gap(mu, point), 0.0
    return 0.5 - mu, math.sqrt(0.75) * (1 if point == "L4" else -1)


def _push(mu: float, x: float, y: float) -> tuple[float, float]:
    """``(W_x, W_y)``: both pulls and the centrifugal push."""
    a, b = x + mu, x - 1 + mu
    near, far = mu / (b * b + y * y) ** 1.5, (1 - mu) / (a * a + y * y) ** 1.5
    return x - far * a - near * b, y * (1 - far - near)


@dataclass(frozen=True)
class Rates:
    #: The real part of the fastest-growing root, per radian of the turn; naught where none grows.
    growth: float
    #: The slowest swing's rate, per radian of the turn; naught where a deviation grows.
    swing: float


def rates(mu: float, point: str) -> Rates:
    """The roots of ``λ⁴ + bλ² + c = 0`` at a point."""
    x, y = place(mu, point)
    a, b = x + mu, x - 1 + mu
    r1, r2 = math.hypot(a, y), math.hypot(b, y)
    far, near = (1 - mu) / r1**3, mu / r2**3
    xx = 1 - far - near + 3 * (far * a * a / r1**2 + near * b * b / r2**2)
    yy = 1 - far - near + 3 * y * y * (far / r1**2 + near / r2**2)
    xy = 3 * y * (far * a / r1**2 + near * b / r2**2)
    half, product = (4 - xx - yy) / 2, xx * yy - xy * xy
    inside = half * half - product
    if inside < 0:
        # Two pairs of complex squares: the swing grows, however slowly.
        return Rates(growth=math.sqrt((math.sqrt(product) - half) / 2), swing=0.0)
    # The root of the smaller size from the product, or it would drown in the rounding.
    big = -half - math.sqrt(inside)
    small = product / big
    return Rates(growth=math.sqrt(small), swing=0.0) if small > 0 else Rates(growth=0.0, swing=math.sqrt(-small))


def limit_ratio() -> float:
    """The mass ratio from which on L4 and L5 hold: where no root of :func:`rates` grows any more."""
    low, high = 10.0, 100.0
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if rates(share(middle), "L4").growth > 0:
            low = middle
        else:
            high = middle
    return high


def _start(s: Setup, mu: float) -> tuple[float, float]:
    """Where the probe is set down."""
    x, y = place(mu, s.point)
    beside = s.offset_pct / 100
    if s.point in ("L1", "L2"):
        return x + beside * (x - 1 + mu), 0.0
    # Along the orbit, turned about the larger body.
    turn = beside * math.hypot(x - 1 + mu, y) * (-1 if s.point == "L5" else 1)
    a = x + mu
    return a * math.cos(turn) - y * math.sin(turn) - mu, a * math.sin(turn) + y * math.cos(turn)


def _step(mu: float, state: tuple[float, ...], dt: float, twist: float) -> tuple[float, ...]:
    """One step of Runge and Kutta's method; ``twist`` is 2 with the Coriolis force, 0 without."""

    def slope(q: tuple[float, ...]) -> tuple[float, ...]:
        px, py = _push(mu, q[0], q[1])
        return q[2], q[3], px + twist * q[3], py - twist * q[2]

    k1 = slope(state)
    k2 = slope(tuple(q + dt / 2 * k for q, k in zip(state, k1, strict=True)))
    k3 = slope(tuple(q + dt / 2 * k for q, k in zip(state, k2, strict=True)))
    k4 = slope(tuple(q + dt * k for q, k in zip(state, k3, strict=True)))
    return tuple(q + dt / 6 * (a + 2 * b + 2 * c + d) for q, a, b, c, d in zip(state, k1, k2, k3, k4, strict=True))


def _turns(mu: float, point: str) -> float:
    """How many turns of the two bodies a run lasts at most."""
    r = rates(mu, point)
    if r.growth == 0:
        return LOOPS / r.swing
    turns = GROWTHS / r.growth / (2 * math.pi)
    return min(turns, MOST_TURNS) if point in ("L4", "L5") else turns


@dataclass(frozen=True)
class Run:
    #: The path: turns since the start, and where the probe is, from the centre of mass, in ``R``.
    path: tuple[tuple[float, float, float], ...]
    #: Whether it left, and the turns until then, or all that were reckoned.
    left: bool
    turns: float
    #: The farthest it was from its point, in ``R``.
    farthest: float


def run(s: Setup, *, sideways: bool = True) -> Run:
    """The probe's way from its start until it has left its point or the time is up;
    ``sideways=False`` leaves out the Coriolis force, to show what it does."""
    mu = share(s.ratio)
    px, py = place(mu, s.point)
    turns = _turns(mu, s.point)
    if s.offset_pct == 0:
        # On the point all pushes cancel: standing still solves the equations. Reckoned
        # in steps, the last bit's rounding would grow and carry the probe off.
        return Run(path=((0.0, px, py), (turns, px, py)), left=False, turns=turns, farthest=0.0)
    steps = max(LEAST_STEPS, math.ceil(turns * STEPS_A_TURN))
    every = math.ceil(steps / MOST_POINTS)
    dt = 2 * math.pi * turns / steps
    gone = min(1.0, math.hypot(px - 1 + mu, py))
    state: tuple[float, ...] = (*_start(s, mu), 0.0, 0.0)
    path = [(0.0, state[0], state[1])]
    farthest = math.hypot(state[0] - px, state[1] - py)
    for n in range(1, steps + 1):
        state = _step(mu, state, dt, 2.0 if sideways else 0.0)
        away = math.hypot(state[0] - px, state[1] - py)
        farthest = max(farthest, away)
        left = away > gone
        if left or n % every == 0 or n == steps:
            path.append((n * turns / steps, state[0], state[1]))
        if left:
            return Run(path=tuple(path), left=True, turns=n * turns / steps, farthest=farthest)
    return Run(path=tuple(path), left=False, turns=turns, farthest=farthest)


def ground(angle_rad: float) -> float:
    """``cos φ − 1/(2·sin(φ/2))``: how high the ground of the turning frame lies along the
    orbit, ``φ`` ahead of the smaller body, for its share of the mass ``μ``; the negative
    of ``W`` at the distance ``R`` from the larger body, without what is the same everywhere."""
    if not (math.isfinite(angle_rad) and 0 < angle_rad < 2 * math.pi):
        raise ValueError("the angle lies between the smaller body and once round")
    return math.cos(angle_rad) - 1 / (2 * math.sin(angle_rad / 2))


@dataclass(frozen=True)
class LagrangeFigures:
    #: How far the point is from the smaller body and from the larger, km.
    smaller_km: float
    larger_km: float
    #: How far beside it the probe starts, and the farthest it was from it, km.
    start_km: float
    farthest_km: float
    #: The time in which a small deviation grows by e, days; None where none grows.
    growth_d: float | None
    #: The time of a small loop round the point, days; None where a deviation grows.
    loop_d: float | None
    #: Whether the probe left, and the days until then, or all that were reckoned.
    left: bool
    time_d: float
    #: The mass ratio from which on L4 and L5 hold.
    limit_ratio: float
    #: Without the Coriolis force, the days until the probe leaves L4 or L5; None elsewhere, or if it does not.
    hill_d: float | None
    #: How fast a probe would be that slid from L4 along the orbit to the far side, m/s: the hill's height.
    hill_m_s: float


def figures(s: Setup) -> LagrangeFigures:
    """The page's numbers for a probe set down as ``s`` says."""
    bodies = PAIRS[s.pair]
    mu = share(s.ratio)
    x, y = place(mu, s.point)
    r = rates(mu, s.point)
    radian_d = bodies.turn_d / (2 * math.pi)
    way = run(s)
    x0, y0 = _start(s, mu)
    slide = run(s, sideways=False) if s.point in ("L4", "L5") else None
    return LagrangeFigures(
        smaller_km=math.hypot(x - 1 + mu, y) * bodies.distance_km,
        larger_km=math.hypot(x + mu, y) * bodies.distance_km,
        start_km=math.hypot(x0 - x, y0 - y) * bodies.distance_km,
        farthest_km=way.farthest * bodies.distance_km,
        growth_d=radian_d / r.growth if r.growth > 0 else None,
        loop_d=bodies.turn_d / r.swing if r.swing > 0 else None,
        left=way.left,
        time_d=way.turns * bodies.turn_d,
        limit_ratio=limit_ratio(),
        hill_d=slide.turns * bodies.turn_d if slide is not None and slide.left else None,
        hill_m_s=1000
        * bodies.distance_km
        / (radian_d * DAY_S)
        * math.sqrt(2 * mu * (ground(math.pi / 3) - ground(math.pi))),
    )
