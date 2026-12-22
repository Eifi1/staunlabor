"""The table that stops wobbling: a four-legged table on uneven ground,
turned about its middle until all four legs stand.

The exhibit's question is why turning always finds such a place. The answer
is Baritompa, Löwen, Polster and Ross's ("Mathematical table turning
revisited", arXiv:math/0511490, 2005; *Math. Intelligencer* 29(2), 49, 2007),
whose construction this module computes step by step, as their proof does.

**The table** (:class:`Table`). Its four legs end at the corners of a
rectangle (Baritompa et al.'s "mathematical table") whose middle stays on the
upright through the table's spot: legs 1 to 4 round it counter-clockwise, the
diagonal 1–3 pointing at the turn ``γ``. A café table of 70 cm a side on legs of
72 cm, or a long one of 70 by 140 cm.

**The construction** (:func:`hover`), each step one halving:

1. Legs 1 and 3 on the ground, pointing along ``γ``: their feet at
   ``±t·(cos γ, sin γ)`` on the ground, ``4t² + (g(t·u) − g(−t·u))² = 4R²``
   for the half diagonal ``R``; one ``t`` for any ground of slope at most 1
   (their "second vertex").
2. The table tipped about that diagonal until legs 2 and 4 hover equally high
   above the ground (their "equal hovering position"): the tilt ``θ`` from
   upright with leg 2 on top (−90°) to upright with leg 2 below (+90°); one
   such tilt for any ground of slope at most ``1/√2``.
3. ``h``, how high legs 2 and 4 hover (below the ground if less than naught).

**Why it stands somewhere.** Pushed down by ``h``, legs 2 and 4 stand and 1 and
3 are ``h`` in the ground: that is the construction's own result for the
direction leg 2 points in, about a quarter turn on, so ``h`` there is ``−h``,
and on the way, a continuous function, it passed naught (the intermediate
value theorem; Martin, "On the stability of four-legged tables",
arXiv:math-ph/0510065, *Phys. Lett. A* 360, 495, 2007, first with 14.4°, then
35.26°). A rectangle comes back to itself only after a half turn: within it,
Baritompa et al. show, there is still such a place, but not after a quarter.

**Standing on three** (:func:`stance`). A real table rests on three legs, its
weight on the diagonal it rocks about. With ``h > 0`` legs 1 and 3 stand and
leg 2 is pressed down (the table turned about the diagonal 1–3 until it
touches): leg 4 hangs. With ``h < 0`` the table is lifted by ``−h`` so 2 and 4
stand, and leg 1 pressed down: leg 3 hangs. The hanging leg's gap is about
``2|h|``, the wobble, counted positive when 1 and 3 stand.

**The grounds** (:class:`Ground`), each continuous but the tiles:

- a terrace of six waves, ``Σ aⱼ·cos(kⱼ·x + φⱼ)``, directions, lengths (0.4 to
  1.6 m), phases and shares drawn by Mulberry32 from a seed, scaled so the
  slopes' sum ``Σ aⱼ·|kⱼ|`` is the steepness's tangent: nowhere steeper;
- a hump, ``a·cos²(π·r/(2w))`` within ``w`` = 45 cm of its middle, steepest
  ``a·π/(2w)`` half way out, its middle ``offset_m`` beside the table's;
- a plane rising towards 30°;
- four tiles, two opposite quarters 4 mm higher (Baritompa et al.'s
  "clifflike" ground, their figure 1), its joints 60.6° and 150.6° round from
  leg 1's start, the steepness not used.

**What it leaves out.** Legs of unequal length and thick feet; the ground's
give and the legs'; where the table top or a leg would touch the ground
(Baritompa et al.'s real table: for legs at least half the long side and a
ground of the steepness allowed it never does, :func:`least_leg_m`); friction
and how the table is held while it is turned; a table off its spot.
"""

from __future__ import annotations

import itertools
import math
from collections.abc import Callable
from dataclasses import dataclass

#: The café table: the top's short side, the legs at its corners, their length.
SIDE_M = 0.70
LEG_M = 0.72
#: The long table's short side over its long one: 70 by 140 cm.
LONG_RATIO = 0.5
#: The steepest ground Baritompa et al.'s theorem allows: a slope of 1/√2.
STEEPEST_DEG = math.degrees(math.atan(1 / math.sqrt(2)))
#: The grounds.
KINDS = ("terrace", "hump", "slope", "tiles")
#: The terrace's six waves, their lengths' range.
WAVES = 6
SHORTEST_WAVE_M = 0.4
LONGEST_WAVE_M = 1.6
#: The hump: its radius, and its middle's distance beside the table's.
HUMP_RADIUS_M = 0.45
HUMP_OFFSET_M = 0.30
MOST_OFFSET_M = 0.60
#: The slope rises towards this direction.
SLOPE_TOWARDS_DEG = 30.0
#: The tiles: two opposite quarters this much higher, their joints this far
#: round from leg 1's start: off every half degree the page steps by, so no turn
#: it reaches puts a foot on a joint, where the last bits decide the tile.
TILE_STEP_M = 0.004
TILE_JOINT_DEG = 60.6
#: The page's start: the terrace, nowhere steeper than 5°, from seed 4.
START_STEEPNESS_DEG = 5.0
START_SEED = 4
#: The halvings of each step, and of a turn at which all four stand.
HALVINGS = 60
TURN_HALVINGS = 40
#: The search's step round a half turn, °; a hover under a nanometre is standing.
STEP_DEG = 0.5
STANDS_M = 1e-9
#: A step is upright: the tiles' steepness, °.
UPRIGHT_DEG = 90.0

#: Mulberry32's step, added to the state for every draw, and the 32 bits kept.
_STEP = 0x6D2B79F5
_MASK = 0xFFFFFFFF

Point = tuple[float, float, float]
Surface = Callable[[float, float], float]


@dataclass(frozen=True)
class Ground:
    #: One of :data:`KINDS`.
    kind: str = "terrace"
    #: Nowhere steeper than this (the tiles' step is upright regardless).
    steepness_deg: float = START_STEEPNESS_DEG
    #: The terrace's waves are drawn from it.
    seed: int = START_SEED
    #: The hump's middle, this far beside the table's.
    offset_m: float = HUMP_OFFSET_M

    def __post_init__(self) -> None:
        if self.kind not in KINDS:
            raise ValueError(f"a ground is one of {', '.join(KINDS)}")
        if not (math.isfinite(self.steepness_deg) and 0 <= self.steepness_deg <= STEEPEST_DEG + 1e-9):
            raise ValueError(f"the ground is nowhere steeper than naught to {STEEPEST_DEG:.2f}°")
        if isinstance(self.seed, bool) or not isinstance(self.seed, int) or not 0 <= self.seed <= _MASK:
            raise ValueError(f"a seed is a whole number from 0 to {_MASK}")
        if not (math.isfinite(self.offset_m) and 0 <= self.offset_m <= MOST_OFFSET_M):
            raise ValueError(f"the hump's middle is naught to {MOST_OFFSET_M * 100:g} cm beside the table's")


@dataclass(frozen=True)
class Table:
    #: The top's short side; its long one is ``side_m/ratio``.
    side_m: float = SIDE_M
    #: Short side over long: 1 a square.
    ratio: float = 1.0
    leg_m: float = LEG_M

    def __post_init__(self) -> None:
        if not (math.isfinite(self.side_m) and 0.3 <= self.side_m <= 1.2):
            raise ValueError("the table is 30 cm to 1.2 m across")
        if not (math.isfinite(self.ratio) and LONG_RATIO <= self.ratio <= 1):
            raise ValueError("the table is square to twice as long as wide")
        if not (math.isfinite(self.leg_m) and 0.3 <= self.leg_m <= 1.2):
            raise ValueError("the legs are 30 cm to 1.2 m long")


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in ``[0, 1)``: its
    state is the seed plus ``index + 1`` steps."""
    state = (seed + (index + 1) * _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
    return ((t ^ (t >> 14)) & _MASK) / 4294967296


def waves(ground: Ground) -> tuple[tuple[float, float, float, float], ...]:
    """The terrace's waves, each ``(a, kx, ky, φ)``: a direction, a length
    and a phase drawn evenly, a share from ½ to 1½, the amplitudes scaled so
    ``Σ a·|k|`` is the steepness's tangent."""
    drawn = []
    for j in range(WAVES):
        towards = 2 * math.pi * _draw(ground.seed, 4 * j)
        length = SHORTEST_WAVE_M + (LONGEST_WAVE_M - SHORTEST_WAVE_M) * _draw(ground.seed, 4 * j + 1)
        phase = 2 * math.pi * _draw(ground.seed, 4 * j + 2)
        share = 0.5 + _draw(ground.seed, 4 * j + 3)
        drawn.append((towards, 2 * math.pi / length, phase, share))
    whole = sum(d[3] for d in drawn)
    slope = math.tan(math.radians(ground.steepness_deg))
    return tuple((share / whole * slope / k, k * math.cos(a), k * math.sin(a), phase) for a, k, phase, share in drawn)


def _hump(ground: Ground) -> Surface:
    top = math.tan(math.radians(ground.steepness_deg)) * 2 * HUMP_RADIUS_M / math.pi

    def at(x: float, y: float) -> float:
        r = math.hypot(x - ground.offset_m, y)
        return top * math.cos(math.pi * r / (2 * HUMP_RADIUS_M)) ** 2 if r < HUMP_RADIUS_M else 0.0

    return at


def _tiles(x: float, y: float) -> float:
    """Baritompa et al.'s figure 1, turned by :data:`TILE_JOINT_DEG`: higher
    where the angle round the middle past the first joint is in ``[0, π/2)``
    or ``[π, 3π/2)``."""
    angle = (math.atan2(y, x) - math.radians(TILE_JOINT_DEG)) % (2 * math.pi)
    high = angle < math.pi / 2 or math.pi <= angle < 1.5 * math.pi
    return TILE_STEP_M if high else 0.0


def surface(ground: Ground) -> Surface:
    """The ground's height at ``(x, y)``, the table's spot the origin."""
    if ground.kind == "terrace":
        drawn = waves(ground)
        return lambda x, y: sum(a * math.cos(kx * x + ky * y + phase) for a, kx, ky, phase in drawn)
    if ground.kind == "hump":
        return _hump(ground)
    if ground.kind == "slope":
        rise = math.tan(math.radians(ground.steepness_deg))
        cx, cy = math.cos(math.radians(SLOPE_TOWARDS_DEG)), math.sin(math.radians(SLOPE_TOWARDS_DEG))
        return lambda x, y: rise * (cx * x + cy * y)
    return _tiles


def steepest_deg(ground: Ground) -> float:
    """How steep the ground is at most: the steepness it was made to, the tiles' step upright."""
    return UPRIGHT_DEG if ground.kind == "tiles" else ground.steepness_deg


def half_diagonal_m(table: Table) -> float:
    return 0.5 * math.hypot(table.side_m, table.side_m / table.ratio)


def corner_angle(table: Table) -> float:
    """The angle between the half diagonals to legs 1 and 2, the short side between them."""
    return 2 * math.atan(table.ratio)


def least_leg_m(table: Table) -> float:
    """Baritompa et al.'s legs long enough that no part of the table goes
    below a ground of the steepness allowed: ``1/√(1 + r²)`` for diagonals of 2."""
    return half_diagonal_m(table) / math.sqrt(1 + table.ratio**2)


# ── vectors ──────────────────────────────────────────────────────────────────


def _add(a: Point, b: Point) -> Point:
    return (a[0] + b[0], a[1] + b[1], a[2] + b[2])


def _sub(a: Point, b: Point) -> Point:
    return (a[0] - b[0], a[1] - b[1], a[2] - b[2])


def _scale(a: Point, s: float) -> Point:
    return (a[0] * s, a[1] * s, a[2] * s)


def _cross(a: Point, b: Point) -> Point:
    return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])


def _unit(a: Point) -> Point:
    return _scale(a, 1 / math.sqrt(a[0] ** 2 + a[1] ** 2 + a[2] ** 2))


def _above(g: Surface, p: Point) -> float:
    """How high ``p`` is above the ground (below it, less than naught)."""
    return p[2] - g(p[0], p[1])


# ── the construction ─────────────────────────────────────────────────────────


@dataclass(frozen=True)
class Hover:
    """Baritompa et al.'s equal hovering: legs 1 and 3 on the ground, the
    table tipped about their diagonal until 2 and 4 are equally high."""

    turn_deg: float
    #: The four feet, legs 1 to 4.
    feet: tuple[Point, Point, Point, Point]
    #: How high legs 2 and 4 hover.
    hover_m: float


def _diagonal(g: Surface, half: float, ux: float, uy: float) -> tuple[Point, Point]:
    """Legs 1 and 3 on the ground along ``(ux, uy)``, ``2R`` apart."""
    lo, hi = 0.0, half
    for _ in range(HALVINGS):
        mid = 0.5 * (lo + hi)
        rise = g(mid * ux, mid * uy) - g(-mid * ux, -mid * uy)
        if 4 * mid * mid + rise * rise < 4 * half * half:
            lo = mid
        else:
            hi = mid
    t = 0.5 * (lo + hi)
    return (t * ux, t * uy, g(t * ux, t * uy)), (-t * ux, -t * uy, g(-t * ux, -t * uy))


def hover(ground: Ground, table: Table, turn_deg: float) -> Hover:
    """Legs 1 and 3 on the ground along ``turn_deg``, the table tipped until 2
    and 4 hover equally: the ``θ`` where their heights above the ground agree,
    by halving between upright one way and the other."""
    if not math.isfinite(turn_deg):
        raise ValueError("a turn is a number of degrees")
    g = surface(ground)
    half, beta = half_diagonal_m(table), corner_angle(table)
    gamma = math.radians(turn_deg)
    ux, uy = math.cos(gamma), math.sin(gamma)
    a, c = _diagonal(g, half, ux, uy)
    middle = _scale(_add(a, c), 0.5)
    e1 = _unit(_sub(a, c))
    e2: Point = (-uy, ux, 0.0)
    e3 = _cross(e1, e2)

    def legs(theta: float) -> tuple[Point, Point]:
        across = _sub(_scale(e2, math.cos(theta)), _scale(e3, math.sin(theta)))
        arm = _add(_scale(e1, half * math.cos(beta)), _scale(across, half * math.sin(beta)))
        return _add(middle, arm), _sub(middle, arm)

    def lean(theta: float) -> float:
        b, d = legs(theta)
        return _above(g, b) - _above(g, d)

    lo, hi = -math.pi / 2, math.pi / 2
    if not (lean(lo) > 0 > lean(hi)):
        raise ValueError("the ground is too steep for the table to be tipped here")
    for _ in range(HALVINGS):
        mid = 0.5 * (lo + hi)
        if lean(mid) > 0:
            lo = mid
        else:
            hi = mid
    b, d = legs(0.5 * (lo + hi))
    return Hover(turn_deg=turn_deg, feet=(a, b, c, d), hover_m=0.5 * (_above(g, b) + _above(g, d)))


def _rotate(p: Point, pivot: Point, axis: Point, angle: float) -> Point:
    """``p`` turned by ``angle`` about the line through ``pivot`` along the unit ``axis`` (Rodrigues)."""
    v = _sub(p, pivot)
    cos, sin = math.cos(angle), math.sin(angle)
    along = axis[0] * v[0] + axis[1] * v[1] + axis[2] * v[2]
    turned = _add(_add(_scale(v, cos), _scale(_cross(axis, v), sin)), _scale(axis, along * (1 - cos)))
    return _add(pivot, turned)


def _rest(g: Surface, p: Point, q: Point, pressed: Point, other: Point) -> tuple[Point, Point]:
    """The table turned about the diagonal ``p``–``q`` (both on the ground)
    until ``pressed`` touches: the turn by halving up to a right angle, the
    way that lowers ``pressed``."""
    axis = _unit(_sub(q, p))
    way = -1.0 if _cross(axis, _sub(pressed, p))[2] > 0 else 1.0
    lo, hi = 0.0, math.pi / 2
    if _above(g, _rotate(pressed, p, axis, way * hi)) >= 0:
        raise ValueError("the ground is too steep for the table to rest on three legs here")
    for _ in range(HALVINGS):
        mid = 0.5 * (lo + hi)
        if _above(g, _rotate(pressed, p, axis, way * mid)) > 0:
            lo = mid
        else:
            hi = mid
    angle = way * 0.5 * (lo + hi)
    return _rotate(pressed, p, axis, angle), _rotate(other, p, axis, angle)


@dataclass(frozen=True)
class Stance:
    """The table resting on three legs (or four) at a turn."""

    turn_deg: float
    #: Baritompa et al.'s equal hover of legs 2 and 4.
    hover_m: float
    #: The four feet, legs 1 to 4, as it rests.
    feet: tuple[Point, Point, Point, Point]
    #: The leg in the air, 3 or 4; naught when all four stand.
    hanging: int
    #: How high it hangs.
    gap_m: float
    #: The gap, less than naught when legs 2 and 4 stand (leg 3 hangs).
    wobble_m: float
    #: The top's tilt from level.
    tilt_deg: float


def _tilt_deg(feet: tuple[Point, Point, Point, Point]) -> float:
    a, b, c, d = feet
    normal = _cross(_sub(a, c), _sub(b, d))
    # By the arc tangent: the arc cosine of a level table's 0.9999999999999999 is 10⁻⁶°.
    return math.degrees(math.atan2(math.hypot(normal[0], normal[1]), abs(normal[2])))


def stance(ground: Ground, table: Table, turn_deg: float) -> Stance:
    """How the table rests at ``turn_deg``: on legs 1, 2, 3 with 4 hanging
    when ``h > 0``, on 1, 2, 4 with 3 hanging when ``h < 0``, on all four
    when ``|h|`` is under a nanometre."""
    held = hover(ground, table, turn_deg)
    a, b, c, d = held.feet
    h = held.hover_m
    if abs(h) <= STANDS_M:
        return Stance(turn_deg, h, held.feet, 0, 0.0, 0.0, _tilt_deg(held.feet))
    g = surface(ground)
    if h > 0:
        b, d = _rest(g, a, c, b, d)
        feet = (a, b, c, d)
        return Stance(turn_deg, h, feet, 4, _above(g, d), _above(g, d), _tilt_deg(feet))
    up: Point = (0.0, 0.0, -h)
    a, b, c, d = (_add(p, up) for p in held.feet)
    a, c = _rest(g, b, d, a, c)
    feet = (a, b, c, d)
    return Stance(turn_deg, h, feet, 3, _above(g, c), -_above(g, c), _tilt_deg(feet))


def partner_deg(ground: Ground, table: Table, turn_deg: float) -> float:
    """Where leg 2 points at ``turn_deg``: for a square, the turn at which the
    construction finds the table pushed down by ``h`` (about a quarter turn on)."""
    _, b, _, _ = hover(ground, table, turn_deg).feet
    return turn_deg + (math.degrees(math.atan2(b[1], b[0])) - turn_deg) % 360


# ── turning ──────────────────────────────────────────────────────────────────


def _side(h: float) -> int:
    return 0 if abs(h) <= STANDS_M else (1 if h > 0 else -1)


def _crossing(ground: Ground, table: Table, lo: float, hi: float, high: int) -> tuple[float, bool]:
    """The turn between ``lo`` and ``hi`` where the hover changes sign (side
    ``high`` at ``lo``), by halving, and whether all four stand there (not if
    it jumps across naught, as on the tiles)."""
    for _ in range(TURN_HALVINGS):
        mid = 0.5 * (lo + hi)
        # By the sign itself: halved by "standing or not", it stopped where the
        # hover is a nanometre, the line between the two.
        if (hover(ground, table, mid).hover_m > 0) == (high > 0):
            lo = mid
        else:
            hi = mid
    mid = 0.5 * (lo + hi)
    return mid, _side(hover(ground, table, mid).hover_m) == 0


@dataclass(frozen=True)
class Turning:
    """Where the table stands over a half turn (it then repeats)."""

    #: The turns in ``[0°, 180°)`` at which all four stand.
    standing_deg: tuple[float, ...]
    #: All four stand at every turn.
    everywhere: bool
    #: Turns at which the hover changes sign by a jump, never standing (the tiles).
    jumps_deg: tuple[float, ...]
    #: The longest turn one way from one standing place to the next; None if there is none.
    longest_deg: float | None


def _walk(ground: Ground, table: Table, start: float) -> list[tuple[float, bool]]:
    """Each place over a half turn from ``start`` where the hover is naught
    or changes sign, in order: the turn, and whether all four stand there."""
    found: list[tuple[float, bool]] = []
    steps = round(180 / STEP_DEG)
    last = _side(hover(ground, table, start).hover_m)
    if last == 0:
        found.append((start, True))
    for k in range(1, steps + 1):
        turn = start + k * STEP_DEG
        side = _side(hover(ground, table, turn).hover_m)
        if side == 0 and k < steps:
            found.append((turn, True))
        elif side != 0 and last != 0 and side != last:
            found.append(_crossing(ground, table, turn - STEP_DEG, turn, last))
        last = side
    return found


def turning(ground: Ground, table: Table) -> Turning:
    """The standing places over a half turn from 0°, each change of sign
    between steps of 0.5° halved to a hair."""
    found = _walk(ground, table, 0.0)
    standing = tuple(turn for turn, stands in found if stands)
    jumps = tuple(turn for turn, stands in found if not stands)
    if len(standing) == round(180 / STEP_DEG):
        return Turning((), True, jumps, 0.0)
    if not standing:
        return Turning((), False, jumps, None)
    steps = [b - a for a, b in itertools.pairwise(standing)]
    steps.append(standing[0] + 180 - standing[-1])
    return Turning(standing, False, jumps, max(steps))


def next_standing_deg(ground: Ground, table: Table, from_deg: float) -> float | None:
    """How far to turn the table to the left (counter-clockwise) from
    ``from_deg`` until all four stand, within a half turn; None if never."""
    for turn, stands in _walk(ground, table, from_deg):
        if stands:
            return turn - from_deg
    return None


@dataclass(frozen=True)
class TableFigures:
    now: Stance
    turning: Turning
    #: Turned this far to the left from now, all four stand; None if never.
    next_deg: float | None
    #: Where leg 2 points now, and the hover there.
    partner_deg: float
    partner_hover_m: float
    steepest_deg: float
    least_leg_m: float
    #: Within the theorem: the ground no steeper than 35.26°, the legs long enough.
    within: bool


def figures(ground: Ground, table: Table, turn_deg: float) -> TableFigures:
    """The page's numbers at ``turn_deg``."""
    partner = partner_deg(ground, table, turn_deg)
    steep = steepest_deg(ground)
    least = least_leg_m(table)
    return TableFigures(
        now=stance(ground, table, turn_deg),
        turning=turning(ground, table),
        next_deg=next_standing_deg(ground, table, turn_deg),
        partner_deg=partner,
        partner_hover_m=hover(ground, table, partner).hover_m,
        steepest_deg=steep,
        least_leg_m=least,
        within=steep <= STEEPEST_DEG + 1e-9 and table.leg_m >= least,
    )
