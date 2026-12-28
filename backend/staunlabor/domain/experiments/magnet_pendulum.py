"""The magnetic pendulum: an iron ball on a long string over three equal magnets, let go
at rest; above which of them does it stop?

The page is ``magnetpendulum``. Everything is as A. E. Motter, M. Gruiz, G. Károlyi and T. Tél
model it (*Doubly Transient Chaos: The Generic Form of Chaos in Autonomous Dissipative
Systems*, Phys. Rev. Lett. 111, 194101, 2013, arXiv:1310.4209), who follow Peitgen, Jürgens
and Saupe's *Chaos and Fractals*.

**The motion** (:func:`_pulls`). The string is long beside the magnets' distance, so the ball
moves in a plane: ``x'' = −ω₀²·x − α·x' + Σ (xᵢ − x)/Dᵢ³`` and the same for ``y``, with
``Dᵢ² = (xᵢ − x)² + (yᵢ − y)² + d²``. The weight pulls it back to the middle, the friction
grows with the speed, each magnet draws it by the inverse square of the distance, as a
point would. Lengths are counted in the magnets' distance, times in the unit that makes a
magnet's strength 1; the paper's ``ω₀ = 0.5``, ``α = 0.2`` and ``d = 0.3`` are the page's start.

**In centimetres and seconds.** The paper has no unit. Here the magnets are 10 cm apart and
the pendulum 2 m long (assumed), so a unit of time is ``τ = ω₀·√(L/g)``, 0.226 s, and a
swing without magnets takes 2.84 s.

**Decided** (:func:`_barrier`). Between two magnets lies a pass; once the ball's energy is
under it, the ball cannot get over to another magnet any more, and the friction takes only
more. That is when the page says "caught", not when the ball stands still.

**Solved** with the classical Runge-Kutta method, a step of ``STEP`` times the distance to the
nearest magnet. Only sums, products, quotients and square roots are used: these every
computer rounds alike, so the page's port gives the same bits, chaos or not.

**The precision** (:func:`doubtful`). The uncertainty algorithm of Grebogi, McDonald, Ott and
Yorke (1983), as the paper uses it: of many starts, the share that ends elsewhere when it is
moved a little to the left or to the right.

**What it leaves out.** The string's arc and the ball's height over the magnets, which grows
as it swings out; that iron in a field is not a point pole; the iron's own magnetisation and
the currents in it; a push or a turn as the hand lets go. The computer's rounding and
its steps are a tiny nudge themselves: beside a border, another step ends elsewhere.
"""

from __future__ import annotations

import math
from bisect import bisect_right
from dataclasses import dataclass

#: The magnets' distance from each other, m, the pendulum's length, m, and g: assumed, the paper has no units.
SPACING_M = 0.1
LENGTH_M = 2.0
G = 9.81
#: ω₀: the swing without magnets, in the paper's unit of time.
OMEGA = 0.5
#: τ: that unit, s.
TAU_S = OMEGA * math.sqrt(LENGTH_M / G)
#: A unit of length, cm.
CM = 100 * SPACING_M

#: The magnets, 1/√3 from the middle: A to the right, B and C to the left, below and above.
_REACH = 1 / math.sqrt(3)
MAGNETS = ((_REACH, 0.0), (-_REACH / 2, -0.5), (-_REACH / 2, 0.5))

#: A step is this share of the distance to the nearest magnet.
STEP = 0.08
#: No ball is followed longer than this, in units of time.
LONGEST = 400.0
#: At rest: this near to its place and this slow, in the paper's units; 0.01 is a millimetre here.
REST = 0.01
SETTLED = 1e-4
#: Slower than this, and pulled less, a ball between the magnets stays.
STILL = 1e-8
#: So much under the pass counts as under it: a ball that balances on the pass is not caught by a rounding.
MARGIN = 1e-9
#: Two balls that are this far from each other have parted, cm.
PARTED_CM = 2.0

#: The precision's starts: so many, spread evenly over a square of twice this half width, cm.
STARTS = 400
SQUARE_CM = 20.0
#: The steps of the evenly spread sequence (R₂): the powers of 1/1.3247…, the root of x³ = x + 1.
SPREAD = (0.7548776662466927, 0.5698402909980532)
#: The precisions the page compares, mm.
NUDGES_MM = (10.0, 1.0, 0.1, 0.01)


@dataclass(frozen=True)
class Setup:
    #: Where the ball is let go, cm from the middle: to magnet A, and to C's side.
    x_cm: float = 12.0
    y_cm: float = 5.6
    #: α: the friction, in the paper's units.
    damping: float = 0.2
    #: d: how high the ball hangs over the magnets, cm.
    height_cm: float = 3.0
    #: How far to the right of the first the second ball is let go, mm.
    nudge_mm: float = 1.0

    def __post_init__(self) -> None:
        _within("x_cm", self.x_cm, -40, 40)
        _within("y_cm", self.y_cm, -40, 40)
        _within("damping", self.damping, 0.15, 0.4)
        _within("height_cm", self.height_cm, 2.5, 3.5)
        _within("nudge_mm", self.nudge_mm, 0.01, 10)


@dataclass(frozen=True)
class Moment:
    """One ball: the time, s, its place, cm, and its speed, cm/s."""

    t_s: float
    x_cm: float
    y_cm: float
    vx_cm_s: float
    vy_cm_s: float


@dataclass(frozen=True)
class Path:
    moments: tuple[Moment, ...]
    #: The magnet that catches it (0, 1, 2 for A, B, C); None where it stays between them.
    winner: int | None
    #: When it is caught, when it stands within a millimetre and within a hundredth of one, s.
    caught_s: float | None
    rest_s: float | None
    settled_s: float | None
    #: How often the nearest magnet changed until it was caught.
    changes: int


@dataclass(frozen=True)
class Figures:
    #: The two balls' magnets, and when each is caught.
    winner: int | None
    twin: int | None
    caught_s: float | None
    twin_caught_s: float | None
    #: When the first ball is at rest, and where, cm from the middle.
    rest_s: float | None
    settled_s: float | None
    rest_cm: float
    changes: int
    #: When the two are first `PARTED_CM` from each other; None if they never are.
    parted_s: float | None
    #: In how many seconds the energy that is left halves, as the ball comes to rest.
    half_s: float | None


def _within(name: str, v: float, lowest: float, highest: float) -> None:
    if not (math.isfinite(v) and lowest <= v <= highest):
        raise ValueError(f"{name} must be {lowest:g} to {highest:g}")


def _pulls(x: float, y: float, u: float, v: float, alpha: float, d2: float) -> tuple[float, float, float]:
    """The ball's acceleration, and its squared distance to the nearest magnet."""
    ax = -OMEGA * OMEGA * x - alpha * u
    ay = -OMEGA * OMEGA * y - alpha * v
    nearest = math.inf
    for mx, my in MAGNETS:
        a = mx - x
        b = my - y
        q = a * a + b * b + d2
        c = 1 / (q * math.sqrt(q))
        ax += a * c
        ay += b * c
        if q < nearest:
            nearest = q
    return ax, ay, nearest


def _step(
    x: float, y: float, u: float, v: float, alpha: float, d2: float, first: tuple[float, float, float]
) -> tuple[float, float, float, float, float]:
    """One Runge-Kutta step from the accelerations ``first``: the new place and speed, and the step's length."""
    a1, b1, nearest = first
    h = STEP * math.sqrt(nearest)
    k = h / 2
    u2, v2 = u + k * a1, v + k * b1
    a2, b2, _ = _pulls(x + k * u, y + k * v, u2, v2, alpha, d2)
    u3, v3 = u + k * a2, v + k * b2
    a3, b3, _ = _pulls(x + k * u2, y + k * v2, u3, v3, alpha, d2)
    u4, v4 = u + h * a3, v + h * b3
    a4, b4, _ = _pulls(x + h * u3, y + h * v3, u4, v4, alpha, d2)
    s = h / 6
    return (
        x + s * (u + 2 * u2 + 2 * u3 + u4),
        y + s * (v + 2 * v2 + 2 * v3 + v4),
        u + s * (a1 + 2 * a2 + 2 * a3 + a4),
        v + s * (b1 + 2 * b2 + 2 * b3 + b4),
        h,
    )


def _energy(x: float, y: float, u: float, v: float, d2: float) -> float:
    """The ball's energy: of its motion, of its height on the string's arc and in the three magnets' pull."""
    e = 0.5 * (u * u + v * v) + 0.5 * OMEGA * OMEGA * (x * x + y * y)
    for mx, my in MAGNETS:
        a = mx - x
        b = my - y
        e -= 1 / math.sqrt(a * a + b * b + d2)
    return e


def _balance(low: float, high: float, d2: float) -> float:
    """Where on the line through the middle and magnet A the pulls cancel, between ``low`` and ``high``: by halving."""
    rising = _pulls(low, 0.0, 0.0, 0.0, 0.0, d2)[0] > 0
    for _ in range(60):
        mid = 0.5 * (low + high)
        if (_pulls(mid, 0.0, 0.0, 0.0, 0.0, d2)[0] > 0) == rising:
            low = mid
        else:
            high = mid
    return 0.5 * (low + high)


def _rest(d2: float) -> float:
    """How far from the middle the ball comes to rest: a little inside the magnet, since the weight and the others pull it in."""
    return _balance(0.2, 1.0, d2)


def _barrier(d2: float) -> float:
    """The energy on the pass between two magnets, just beside the middle: under it, a ball stays with its magnet."""
    return _energy(_balance(-_REACH / 2, -1e-3, d2), 0.0, 0.0, 0.0, d2)


def _nearest(x: float, y: float) -> int:
    best, least = 0, math.inf
    for i, (mx, my) in enumerate(MAGNETS):
        q = (mx - x) * (mx - x) + (my - y) * (my - y)
        if q < least:
            best, least = i, q
    return best


def _stays(u: float, v: float, a: float, b: float) -> bool:
    return u * u + v * v < STILL * STILL and a * a + b * b < STILL * STILL


def winner(x: float, y: float, damping: float, height: float) -> int | None:
    """The magnet that catches a ball let go at rest at ``(x, y)``, all in the paper's units; None where it stays between."""
    d2 = height * height
    under = _barrier(d2) - MARGIN
    u = v = t = 0.0
    while t < LONGEST:
        first = _pulls(x, y, u, v, damping, d2)
        if _energy(x, y, u, v, d2) < under:
            return _nearest(x, y)
        if _stays(u, v, first[0], first[1]):
            return None
        x, y, u, v, h = _step(x, y, u, v, damping, d2, first)
        t += h
    return None


def path(x_cm: float, y_cm: float, damping: float, height_cm: float) -> Path:
    """The whole way of a ball let go at rest, until it is `SETTLED` or stays between the magnets."""
    d2 = (height_cm / CM) * (height_cm / CM)
    under = _barrier(d2) - MARGIN
    away = _rest(d2)
    places = [(away * mx / _REACH, away * my / _REACH) for mx, my in MAGNETS]
    x, y, u, v, t = x_cm / CM, y_cm / CM, 0.0, 0.0, 0.0
    speed = CM / TAU_S
    moments: list[Moment] = []
    caught: int | None = None
    caught_s = rest_s = settled_s = None
    changes, near = 0, _nearest(x, y)
    while t < LONGEST:
        moments.append(Moment(t * TAU_S, x * CM, y * CM, u * speed, v * speed))
        first = _pulls(x, y, u, v, damping, d2)
        if caught is None:
            now = _nearest(x, y)
            changes, near = changes + (now != near), now
            if _energy(x, y, u, v, d2) < under:
                caught, caught_s = now, t * TAU_S
            elif _stays(u, v, first[0], first[1]):
                break
        if caught is not None:
            a, b = x - places[caught][0], y - places[caught][1]
            off = a * a + b * b + u * u + v * v
            if rest_s is None and off < REST * REST:
                rest_s = t * TAU_S
            if off < SETTLED * SETTLED:
                settled_s = t * TAU_S
                break
        x, y, u, v, h = _step(x, y, u, v, damping, d2, first)
        t += h
    return Path(tuple(moments), caught, caught_s, rest_s, settled_s, changes)


def run(s: Setup) -> tuple[Path, Path]:
    """The two balls: the first, and the one let go ``nudge_mm`` to its right."""
    return (
        path(s.x_cm, s.y_cm, s.damping, s.height_cm),
        path(s.x_cm + s.nudge_mm / 10, s.y_cm, s.damping, s.height_cm),
    )


def at(p: Path, t_s: float) -> Moment:
    """The ball at any time, between two steps by the cubic through their places and speeds; held at both ends."""
    if not math.isfinite(t_s):
        raise ValueError("t_s must be a number")
    m = p.moments
    i = bisect_right(m, t_s, key=lambda one: one.t_s)
    if i == 0:
        return m[0]
    if i == len(m):
        return m[-1]
    a, b = m[i - 1], m[i]
    h = b.t_s - a.t_s
    k = (t_s - a.t_s) / h
    r = 1 - k
    p0, p1, q0, q1 = r * r * (1 + 2 * k), k * k * (3 - 2 * k), k * r * r * h, -k * k * r * h
    return Moment(
        t_s,
        p0 * a.x_cm + p1 * b.x_cm + q0 * a.vx_cm_s + q1 * b.vx_cm_s,
        p0 * a.y_cm + p1 * b.y_cm + q0 * a.vy_cm_s + q1 * b.vy_cm_s,
        r * a.vx_cm_s + k * b.vx_cm_s,
        r * a.vy_cm_s + k * b.vy_cm_s,
    )


def _parted_s(one: Path, other: Path) -> float | None:
    # The longer way gives the times: a ball that balances in the middle has a single moment.
    clock = one if one.moments[-1].t_s >= other.moments[-1].t_s else other
    for t_s in (m.t_s for m in clock.moments):
        a, b = at(one, t_s), at(other, t_s)
        x, y = a.x_cm - b.x_cm, a.y_cm - b.y_cm
        if x * x + y * y > PARTED_CM * PARTED_CM:
            return t_s
    return None


def _half_s(p: Path, height_cm: float) -> float | None:
    """How long the energy left over takes to halve, from `REST` to the end: from its first and last value there."""
    if p.rest_s is None or p.settled_s is None:
        return None
    d2 = (height_cm / CM) * (height_cm / CM)
    least = _energy(_rest(d2), 0.0, 0.0, 0.0, d2)
    speed = CM / TAU_S

    def left(m: Moment) -> float:
        return _energy(m.x_cm / CM, m.y_cm / CM, m.vx_cm_s / speed, m.vy_cm_s / speed, d2) - least

    return (p.settled_s - p.rest_s) * math.log(2) / math.log(left(at(p, p.rest_s)) / left(p.moments[-1]))


def figures(s: Setup, balls: tuple[Path, Path]) -> Figures:
    """The page's numbers for the two balls of :func:`run`."""
    one, other = balls
    last = one.moments[-1]
    return Figures(
        winner=one.winner,
        twin=other.winner,
        caught_s=one.caught_s,
        twin_caught_s=other.caught_s,
        rest_s=one.rest_s,
        settled_s=one.settled_s,
        rest_cm=math.sqrt(last.x_cm * last.x_cm + last.y_cm * last.y_cm),
        changes=one.changes,
        parted_s=_parted_s(one, other),
        half_s=_half_s(one, s.height_cm),
    )


def doubtful(damping: float, height_cm: float, first: int = 1, last: int = STARTS) -> list[int]:
    """How many of the starts ``first`` to ``last`` end elsewhere when moved to the left or the right by each of `NUDGES_MM`."""
    if not 1 <= first <= last <= STARTS:
        raise ValueError(f"starts are counted from 1 to {STARTS}")
    d = height_cm / CM
    half = SQUARE_CM / CM
    counts = [0] * len(NUDGES_MM)
    for i in range(first, last + 1):
        x = half * (2 * (i * SPREAD[0] % 1) - 1)
        y = half * (2 * (i * SPREAD[1] % 1) - 1)
        ends = winner(x, y, damping, d)
        for k, nudge in enumerate(NUDGES_MM):
            e = nudge / 10 / CM
            if winner(x + e, y, damping, d) != ends or winner(x - e, y, damping, d) != ends:
                counts[k] += 1
    return counts
