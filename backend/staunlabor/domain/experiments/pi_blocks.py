"""Two blocks count π: a light block between a wall and a heavy one that slides
towards it, every hit counted, until the heavy block leaves and the light one
cannot catch it.

The exhibit is Galperin's (*Playing pool with π*, Regular and Chaotic Dynamics
8, 375–394, 2003, doi:10.1070/RD2003v008n04ABEH000252), built as blocks on a
smooth floor: the light block lies at rest, the heavy one is pushed towards it,
and every hit between them and every bounce of the light block off the wall is
counted. With equal masses the count is 3, with a hundred times the mass 31,
with 100² times 314: for ``M/m = 100^N`` the first ``N + 1`` digits of π.

**A hit** (:func:`run`). Between the blocks momentum is kept and the speed of
approach comes back times ``e`` (Wikipedia, "Inelastic collision": ``v_a =
(C_R·m_b·(u_b − u_a) + m_a·u_a + m_b·u_b)/(m_a + m_b)``; ``e = 1`` is elastic,
energy kept); at the wall the light block's speed turns round, times ``e``.
The run steps from hit to hit: the next one is the light block at the wall
while it moves towards it, else the blocks while the light one is faster than
the heavy one; each hit's moment from the gap and the closing speed. The hits
end when the light block moves away from the wall no faster than the heavy one.

**Galperin's circle** (:func:`angle_rad`, :func:`formula_hits`). Scaled by the
square roots of the masses, the speeds ``(√M·V, √m·u)`` lie on a circle while
no energy is lost; a hit between the blocks keeps their momentum and reflects
the point in a line through the middle, the wall reflects it in the other axis,
and the two reflections turn it by ``2θ``, ``θ = arctan √(m/M)`` (Galperin §6,
in his configuration space; Brown, *Quantum* 4, 357, 2020, §3, in the
speeds'). It stops before it has gone half round, so the count is the largest
``k`` with ``k·θ < π``, ``⌈π/θ⌉ − 1`` (Galperin's Lemma 2; MathWorld, "Galperin's
Billiards"); for ``M/m = 100^N``, ``θ = arctan 10^−N`` and the count is
``⌊π·10^N⌋`` or one more (Galperin's (8.2), (8.3)).

**A whole π/θ**: ``θ`` divides π only for ``M/m = 1`` (``θ = π/4``, 3 hits) and
``3`` (``π/6``, 5 hits) among ratios from 1 up; there the last state lies on
the boundary, the light block at rest or level with the heavy one, and no hit
follows (Galperin's Lemma 2(c)). The run and the formula take a last hit that
would come within ``TIE_RAD`` of the half turn as none, so both land on the
exact count there and on the same count everywhere.

**With losses** (:func:`lap_rad`, :func:`collapses`, derived). A lap, the wall
then the heavy block, is a linear map of the speeds with determinant ``e²`` and
trace ``(ρ·(1 + e²) − 2e)/(ρ + 1)``, ``ρ = M/m``. Its eigenvalues are
``e·exp(±iψ)``, ``cos ψ = (ρ·(1 + e²) − 2e)/(2e·(ρ + 1))``, while
``ρ·(1 − e)² < 4e``: the point turns by less than ``2θ`` a lap, so a little loss
brings more hits, not fewer. From ``ρ·(1 − e)² ≥ 4e`` on the eigenvalues are
real and the point no longer turns: the light block is caught between the wall
and the heavy one and the hits never end, coming ever faster as both close on
the wall (inelastic collapse). Such a run is stepped until the heavy block is
``PINCH_M`` from the wall.

**Exact digits** (:func:`digits_hits`). The count for ``100^N`` is the whole part
of ``π/arctan(10^−N)``, computed here in whole numbers: π by Machin's
``16·arctan(1/5) − 4·arctan(1/239)`` and ``arctan(10^−N)`` by its series, each
term floored at ``2N + 20`` digits, with a bound on the floors' error, the
precision doubled until both ends of the bound have the same whole part. In
doubles (:func:`doubles_hits`) ``⌈π/θ⌉ − 1`` is right up to ``100^14``; at
``100^15`` the quotient rounds to a whole number and the count comes out one
short, and from ``100^17`` the last digits are noise.

**The blocks** (:class:`Blocks`). Points on a line: the light block starts
0.5 m from the wall, the heavy one 0.5 m beyond it (their widths only move the
drawing); the page's ratio 100, the heavy block's 0.5 m/s, no loss.

**What it leaves out.** Friction on the floor; the blocks' turning and any
wobble; the time a hit takes, and a third body touching two at once (where the
hits never end, the model stops); relativity, though at ``10^10`` the light block
reaches 50 km/s at a push of 0.5 m/s and Galperin asks for ever larger masses.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import dataclass
from typing import Literal

#: Where the light block starts, m from the wall, and how far beyond it the
#: heavy block starts: the blocks as points, the light one's width taken off
#: the heavy one's place.
LIGHT_AT_M = 0.5
GAP_M = 0.5
#: The bounds: the heavy block's mass over the light one's, its speed towards
#: the wall (m/s), and the share of the speed of approach a hit gives back.
LEAST_RATIO = 1.0
MOST_RATIO = 1e10
LEAST_SPEED_M_S = 0.01
MOST_SPEED_M_S = 10.0
LEAST_RESTITUTION = 0.5
#: The most hits a run steps: the elastic run at the largest ratio has 314,159.
MOST_HITS = 400_000
#: A last hit within this angle of the half turn, rad, counts as none.
TIE_RAD = 1e-9
#: Where the hits never end, the run stops with the heavy block this close to the wall, m.
PINCH_M = 1e-9
#: The most digits the exact count takes: ``M/m = 100^N`` up to this ``N``.
MOST_DIGITS = 100

Outcome = Literal["apart", "pinched", "beyond"]


@dataclass(frozen=True)
class Blocks:
    #: ρ = M/m: the heavy block's mass over the light one's.
    ratio: float = 100.0
    #: V₀: the heavy block's speed towards the wall at the start, m/s.
    speed_m_s: float = 0.5
    #: e: the share of the speed of approach a hit gives back, at the wall and between the blocks.
    restitution: float = 1.0

    def __post_init__(self) -> None:
        _ratio(self.ratio)
        _restitution(self.restitution)
        if not (math.isfinite(self.speed_m_s) and LEAST_SPEED_M_S <= self.speed_m_s <= MOST_SPEED_M_S):
            raise ValueError(f"the heavy block comes at {LEAST_SPEED_M_S:g} to {MOST_SPEED_M_S:g} m/s")


def _ratio(ratio: float) -> None:
    if not (math.isfinite(ratio) and LEAST_RATIO <= ratio <= MOST_RATIO):
        raise ValueError(f"the heavy block is {LEAST_RATIO:g} to {MOST_RATIO:g} times as heavy")


def _restitution(e: float) -> None:
    if not (math.isfinite(e) and LEAST_RESTITUTION <= e <= 1):
        raise ValueError(f"a hit gives back {LEAST_RESTITUTION:g} to all of the speed of approach")


def angle_rad(ratio: float) -> float:
    """``θ = arctan √(m/M)``: the angle of Galperin's wedge; a lap turns the
    scaled speeds by twice it."""
    _ratio(ratio)
    return math.atan(1 / math.sqrt(ratio))


def formula_hits(ratio: float) -> int:
    """``⌈π/θ⌉ − 1``: the elastic count, the largest ``k`` with ``k·θ < π``; where
    ``k·θ`` comes within ``TIE_RAD`` of π (the whole ``π/θ`` of ``M/m`` = 1 and 3),
    that ``k`` is not a hit."""
    theta = angle_rad(ratio)
    k = round(math.pi / theta)
    if abs(math.pi - k * theta) <= TIE_RAD:
        return k - 1
    return math.ceil(math.pi / theta) - 1


def collapses(ratio: float, restitution: float) -> bool:
    """``ρ·(1 − e)² ≥ 4e``: a lap's eigenvalues are real, the speeds no longer
    turn, and the hits never end."""
    _ratio(ratio)
    _restitution(restitution)
    return ratio * (1 - restitution) ** 2 >= 4 * restitution


def collapse_restitution(ratio: float) -> float:
    """``(√(ρ + 1) − 1)²/ρ``: the ``e`` at and below which the hits never end,
    where ``ρ·(1 − e)² = 4e``; 0.819 at a hundred times the mass."""
    _ratio(ratio)
    return (math.sqrt(ratio + 1) - 1) ** 2 / ratio


def lap_rad(ratio: float, restitution: float) -> float | None:
    """``ψ``, ``cos ψ = (ρ·(1 + e²) − 2e)/(2e·(ρ + 1))``: how far a lap, the wall
    and then the heavy block, turns the speeds (``2θ`` without loss); ``None``
    where it no longer turns them."""
    if collapses(ratio, restitution):
        return None
    e = restitution
    # A hair above the threshold the cosine may round past 1.
    return math.acos(min(1.0, (ratio * (1 + e * e) - 2 * e) / (2 * e * (ratio + 1))))


def _hit(u: float, v: float, ratio: float, e: float) -> tuple[float, float]:
    """The light block's speed ``u`` and the heavy one's ``v`` after a hit
    between them, ``m = 1``, ``M = ρ``: momentum kept, the speed of approach
    back times ``e``."""
    total = u + ratio * v
    return (e * ratio * (v - u) + total) / (1 + ratio), (e * (u - v) + total) / (1 + ratio)


def _apart(u: float, v: float, ratio: float, at_wall: bool) -> bool:
    """Whether no hit follows: after the blocks' hit, the light block no longer
    moves towards the wall; after the wall, it is no faster than the heavy one.
    Measured as the angle between the scaled speeds and that boundary, so the
    ties of a whole ``π/θ`` count as apart (``TIE_RAD``)."""
    radius = math.sqrt(u * u + ratio * v * v)
    if not at_wall:
        return u >= -TIE_RAD * radius
    return (u - v) * math.sqrt(ratio / (1 + ratio)) <= TIE_RAD * radius


@dataclass(frozen=True)
class BlocksRun:
    #: Each hit's moment, s, and whether it was at the wall (else between the blocks).
    times_s: tuple[float, ...]
    at_wall: tuple[bool, ...]
    #: Where the light block and the heavy one are at each hit, m from the wall
    #: (the heavy one's place less the light one's width).
    light_m: tuple[float, ...]
    heavy_m: tuple[float, ...]
    #: Their speeds just after each hit, m/s, away from the wall.
    light_m_s: tuple[float, ...]
    heavy_m_s: tuple[float, ...]
    #: ``apart``: the hits end; ``pinched``: they never end, stepped until the
    #: heavy block is ``PINCH_M`` from the wall; ``beyond``: more than ``MOST_HITS``.
    outcome: Outcome


def run(b: Blocks) -> BlocksRun:
    """Every hit from the push on: the light block at rest ``LIGHT_AT_M`` from
    the wall, the heavy one ``GAP_M`` beyond it at ``V₀`` towards the wall."""
    ratio, e = b.ratio, b.restitution
    pinch = collapses(ratio, e)
    x, y, u, v, t = LIGHT_AT_M, LIGHT_AT_M + GAP_M, 0.0, -b.speed_m_s, 0.0
    times: list[float] = []
    walls: list[bool] = []
    xs: list[float] = []
    ys: list[float] = []
    us: list[float] = []
    vs: list[float] = []
    at_wall = False
    outcome: Outcome = "beyond"
    while len(times) < MOST_HITS:
        if at_wall:
            # The light block reaches the wall; rounding never sends the clock back.
            dt = max(0.0, x / -u)
            t, y, x, u = t + dt, y + v * dt, 0.0, -e * u
        else:
            dt = max(0.0, (y - x) / (u - v))
            t, x = t + dt, x + u * dt
            y = x
            u, v = _hit(u, v, ratio, e)
        times.append(t)
        walls.append(at_wall)
        xs.append(x)
        ys.append(y)
        us.append(u)
        vs.append(v)
        if pinch and y < PINCH_M:
            outcome = "pinched"
            break
        if not pinch and _apart(u, v, ratio, at_wall):
            outcome = "apart"
            break
        at_wall = not at_wall
    return BlocksRun(
        times_s=tuple(times),
        at_wall=tuple(walls),
        light_m=tuple(xs),
        heavy_m=tuple(ys),
        light_m_s=tuple(us),
        heavy_m_s=tuple(vs),
        outcome=outcome,
    )


@dataclass(frozen=True)
class BlocksFigures:
    #: θ = arctan √(m/M), rad.
    angle_rad: float
    #: The hits the run counts; None where they never end or pass MOST_HITS.
    hits: int | None
    #: ⌈π/θ⌉ − 1: the count without loss, by Galperin's formula; π·√(M/m), his estimate.
    formula_hits: int
    estimate: float
    #: ψ: how far a lap turns the speeds, rad; None where it no longer turns them.
    lap_rad: float | None
    #: Whether the hits never end, and the e at and below which they never do.
    collapses: bool
    collapse_below: float
    #: How the run ends.
    outcome: Outcome
    #: The last hit's moment, s.
    last_s: float
    #: The hit where the heavy block turns, s, None if it never does; how near
    #: the wall it comes, m (its place less the light block's width).
    turn_s: float | None
    nearest_m: float
    #: The light block's highest speed, m/s; the shortest time between two hits, s.
    fastest_m_s: float
    shortest_s: float
    #: The speeds after the last hit, m/s away from the wall, and the share of the energy kept.
    light_end_m_s: float
    heavy_end_m_s: float
    kept: float


def figures(b: Blocks, course: BlocksRun) -> BlocksFigures:
    """The page's numbers for ``b`` from its run ``course``."""
    times = course.times_s
    turn = next((i for i, v in enumerate(course.heavy_m_s) if v >= 0), None)
    u, v = course.light_m_s[-1], course.heavy_m_s[-1]
    return BlocksFigures(
        angle_rad=angle_rad(b.ratio),
        hits=len(times) if course.outcome == "apart" else None,
        formula_hits=formula_hits(b.ratio),
        estimate=math.pi * math.sqrt(b.ratio),
        lap_rad=lap_rad(b.ratio, b.restitution),
        collapses=collapses(b.ratio, b.restitution),
        collapse_below=collapse_restitution(b.ratio),
        outcome=course.outcome,
        last_s=times[-1],
        turn_s=None if turn is None else times[turn],
        nearest_m=min(course.heavy_m),
        fastest_m_s=max(abs(s) for s in course.light_m_s),
        shortest_s=min(later - earlier for earlier, later in itertools.pairwise(times)),
        light_end_m_s=u,
        heavy_end_m_s=v,
        kept=(u * u + b.ratio * v * v) / (b.ratio * b.speed_m_s**2),
    )


def _digits(n: int) -> None:
    if isinstance(n, bool) or not isinstance(n, int) or not 0 <= n <= MOST_DIGITS:
        raise ValueError(f"the exact count takes M/m = 100^N for whole N from naught to {MOST_DIGITS}")


def _arctan_inverse(x: int, scale: int) -> tuple[int, int]:
    """``arctan(1/x)·scale`` by its series, each term floored; and how many
    terms, the bound on the floors' and the tail's error in units."""
    total, k, power = 0, 0, x
    while True:
        term = scale // (power * (2 * k + 1))
        if term == 0:
            return total, k + 1
        total += -term if k % 2 else term
        k += 1
        power *= x * x


def digits_hits(n: int) -> int:
    """The elastic count for ``M/m = 100^n``, exactly: the whole part of
    ``π/arctan(10^−n)`` in whole numbers (3 for ``n = 0``, where ``θ = π/4``)."""
    _digits(n)
    if n == 0:
        return 3
    places = 2 * n + 20
    while True:
        scale = 10**places
        five, err5 = _arctan_inverse(5, scale)
        far, err239 = _arctan_inverse(239, scale)
        pi, err_pi = 16 * five - 4 * far, 16 * err5 + 4 * err239
        theta, err_theta = _arctan_inverse(10**n, scale)
        low = (pi - err_pi) // (theta + err_theta)
        if low == (pi + err_pi) // (theta - err_theta):
            return low
        places *= 2


def doubles_hits(n: int) -> int:
    """``⌈π/arctan(10^−n)⌉ − 1`` in doubles, as a page that trusts them would
    count: right to ``n = 14``, one short at 15 and 16, noise from 17."""
    _digits(n)
    return math.ceil(math.pi / math.atan(float(f"1e-{n}"))) - 1
