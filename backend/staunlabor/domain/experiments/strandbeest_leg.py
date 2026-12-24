"""The crank that walks (the page ``strider``): Theo Jansen's leg, solved.

A crank turns evenly on a body. Ten rods and the body's second pivot turn that
circle into the path of a foot: flat along the ground, then up and quickly
forward. The artist Theo Jansen found the lengths with a computer that bred
them ("Fifteen hundred legs with rods of random length were generated in the
computer", strandbeest.com, "leg system", 2018) and calls them his holy
numbers: ``a = 38, b = 41.5, c = 39.3, d = 40.1, e = 55.8, f = 39.4, g = 36.7,
h = 65.7, i = 49, j = 50, k = 61.9, l = 7.8, m = 15``. ``m`` is the crank, ``a``
and ``l`` say how far the fixed pivot lies beside and under the crank's axle,
``b`` to ``k`` are the rods. The numbers are proportions; the page reads them as
centimetres, which is its own choice.

**The leg** (:func:`pose`). Two rods of known length from two known points meet
where two circles cut (:func:`meet`), so every joint follows from the ones
before it: the upper joint from ``j`` and ``b``, the outer from ``e`` and ``d``,
the knee from ``k`` and ``c``, the heel from ``f`` and ``g``, the foot from ``h``
and ``i``. The order is that of J. Wang (arXiv:2606.22129, eqs. 1–3) and of
Wikibooks' construction with ruler and compasses. Two circles cut twice; the
side taken is the one of Jansen's drawing, the upper joint above the body. Wang's
own figures (a step of 43.3, a duty factor of 0.202) belong to the leg with the
upper joint folded *down*, which is not Jansen's; the test shows both. Against
S. Sünkün and others' ten rod angles (doi:10.53070/bbd.1173829, table 1) the
engine agrees to a hundredth of a degree.

**The gait** (:func:`gait`). Legs come in pairs, one the mirror image of the
other on the same crank pin (D. Giesbrecht's thesis: "two legs are in pair and
are mirrored, where they share the same crank"), and the pairs' cranks are spread
evenly over the turn, three of them 120° apart (Wikibooks' model). The body is
held level; at every moment the foot that reaches lowest stands, so the hip is as
high as that foot is deep, and the body moves as that foot moves back. This rule
is the page's own.

**What it leaves out.** Forces, weight and wind; the body's tilt, which a real
machine has where no two feet stand far enough apart; the slip of a second foot
that touches the ground at another speed; the uneven speed of the walk at an even
crank; sand that gives way; the rods' thickness and the play in their joints.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Jansen's holy numbers, in his letters' order.
HOLY: dict[str, float] = {
    "a": 38.0,
    "b": 41.5,
    "c": 39.3,
    "d": 40.1,
    "e": 55.8,
    "f": 39.4,
    "g": 36.7,
    "h": 65.7,
    "i": 49.0,
    "j": 50.0,
    "k": 61.9,
    "l": 7.8,
    "m": 15.0,
}
#: The shortest and the longest a part may be.
SHORTEST = 1.0
LONGEST = 200.0
#: How many legs the page offers: a single one, or mirrored pairs on one, two or three cranks.
LEGS = (1, 2, 4, 6)
#: The crank's places a turn is computed at: half a degree apart, and even for 2 and 3 cranks and the mirror.
STEPS = 720
#: A foot counts as on the ground within this height of the lowest point, cm (the page's choice).
NEAR = 1.0

Point = tuple[float, float]


@dataclass(frozen=True)
class Walker:
    """The thirteen lengths, cm, and how many legs the body stands on."""

    a: float = HOLY["a"]
    b: float = HOLY["b"]
    c: float = HOLY["c"]
    d: float = HOLY["d"]
    e: float = HOLY["e"]
    f: float = HOLY["f"]
    g: float = HOLY["g"]
    h: float = HOLY["h"]
    i: float = HOLY["i"]
    j: float = HOLY["j"]
    k: float = HOLY["k"]
    l: float = HOLY["l"]  # noqa: E741 - Jansen's own letter
    m: float = HOLY["m"]
    legs: int = 6

    def __post_init__(self) -> None:
        for name in HOLY:
            length = getattr(self, name)
            if not (math.isfinite(length) and SHORTEST <= length <= LONGEST):
                raise ValueError(f"every part is {SHORTEST:g} to {LONGEST:g} cm long")
        if isinstance(self.legs, bool) or self.legs not in LEGS:
            raise ValueError("the body stands on 1, 2, 4 or 6 legs")


@dataclass(frozen=True)
class Pose:
    """Where the joints are, from the crank's axle, x to the right and y up."""

    #: The body's fixed pivot and the crank's pin.
    pivot: Point
    pin: Point
    #: The joint of ``j`` and ``b``, that of ``e`` and ``d``, that of ``k`` and ``c``, that of ``f`` and ``g``.
    upper: Point
    outer: Point
    knee: Point
    heel: Point
    foot: Point


def meet(p: Point, r: float, q: Point, s: float, side: int) -> Point | None:
    """Where a rod ``r`` from ``p`` and a rod ``s`` from ``q`` meet, to the left (``side`` 1) or the right
    (−1) of the way from ``p`` to ``q``; ``None`` where they do not reach each other."""
    dx, dy = q[0] - p[0], q[1] - p[1]
    apart = math.sqrt(dx * dx + dy * dy)
    if apart == 0:
        return None
    along = (r * r - s * s + apart * apart) / (2 * apart)
    square = r * r - along * along
    if square < 0:
        return None
    off = side * math.sqrt(square)
    return (p[0] + (along * dx - off * dy) / apart, p[1] + (along * dy + off * dx) / apart)


def pose(w: Walker, turn_deg: float) -> Pose | None:
    """The leg with its crank ``turn_deg`` round, counted against the clock from the right; ``None``
    where the rods do not reach."""
    if not math.isfinite(turn_deg):
        raise ValueError("the crank's angle is a number")
    turn = math.radians(turn_deg)
    pivot = (-w.a, -w.l)
    pin = (w.m * math.cos(turn), w.m * math.sin(turn))
    upper = meet(pin, w.j, pivot, w.b, -1)
    knee = meet(pin, w.k, pivot, w.c, 1)
    if upper is None or knee is None:
        return None
    outer = meet(upper, w.e, pivot, w.d, -1)
    if outer is None:
        return None
    heel = meet(outer, w.f, knee, w.g, -1)
    if heel is None:
        return None
    foot = meet(knee, w.i, heel, w.h, 1)
    if foot is None:
        return None
    return Pose(pivot=pivot, pin=pin, upper=upper, outer=outer, knee=knee, heel=heel, foot=foot)


def foot_path(w: Walker) -> list[Point | None]:
    """The foot at each of a turn's :data:`STEPS` places of the crank, seen from the body."""
    poses = [pose(w, k * 360 / STEPS) for k in range(STEPS)]
    return [None if p is None else p.foot for p in poses]


def crank_offsets(legs: int) -> list[int]:
    """How far each crank is ahead of the first, in steps: spread evenly over the turn."""
    cranks = max(1, legs // 2)
    return [n * STEPS // cranks for n in range(cranks)]


def feet(path: list[Point], legs: int, step: int) -> list[Point]:
    """Every foot at ``step`` of the first crank, a leg and then its mirror image."""
    out: list[Point] = []
    for offset in crank_offsets(legs):
        at = (step + offset) % STEPS
        out.append(path[at])
        if legs > 1:
            # The mirrored leg sees the same pin from the other side: its crank stands at 180° less the angle.
            x, y = path[(STEPS // 2 - at) % STEPS]
            out.append((-x, y))
    return out


@dataclass(frozen=True)
class Gait:
    #: At each step: the hip over the ground, how far the body has come (to the left), the feet on the ground.
    hip: list[float]
    way: list[float]
    down: list[int]
    #: How far one whole turn carries the body.
    advance: float


def gait(path: list[Point], legs: int) -> Gait:
    """The walk over one turn: the lowest foot stands, and the body moves as it moves back."""
    hip: list[float] = []
    way: list[float] = []
    down: list[int] = []
    here = 0.0
    now = feet(path, legs, 0)
    for step in range(STEPS):
        then = feet(path, legs, step + 1)
        stands = min(range(len(now)), key=lambda n: now[n][1])
        low = now[stands][1]
        hip.append(-low)
        way.append(here)
        down.append(sum(1 for _, y in now if y <= low + NEAR))
        here += then[stands][0] - now[stands][0]
        now = then
    # A single foot is back where it was: naught, not what rounding leaves of 720 sums.
    return Gait(hip=hip, way=way, down=down, advance=here if legs > 1 else 0.0)


@dataclass(frozen=True)
class StriderFigures:
    #: Whether the crank goes all the way round, and the last whole step it reaches from 0°, degrees
    #: (``None`` where the rods do not even meet there).
    goes: bool
    last_deg: float | None
    #: The foot's path seen from the body: how wide, how high, and the share of the turn within
    #: :data:`NEAR` of its lowest point. ``None`` from here on where the crank does not go round.
    width: float | None
    lift: float | None
    ground: float | None
    #: The hip at its highest over the ground, how much it rises and falls, the way of one turn.
    hip: float | None
    wobble: float | None
    advance: float | None
    #: The fewest feet on the ground at any moment.
    down: int | None


def figures(w: Walker) -> StriderFigures:
    """The page's numbers for ``w``."""
    path = foot_path(w)
    whole = [p for p in path if p is not None]
    if len(whole) < STEPS:
        reached = next(k for k, p in enumerate(path) if p is None)
        last = None if reached == 0 else (reached - 1) * 360 / STEPS
        return StriderFigures(False, last, None, None, None, None, None, None, None)
    xs = [x for x, _ in whole]
    ys = [y for _, y in whole]
    low = min(ys)
    walk = gait(whole, w.legs)
    return StriderFigures(
        goes=True,
        last_deg=360.0,
        width=max(xs) - min(xs),
        lift=max(ys) - low,
        ground=sum(1 for y in ys if y <= low + NEAR) / STEPS,
        hip=max(walk.hip),
        wobble=max(walk.hip) - min(walk.hip),
        advance=walk.advance,
        down=min(walk.down),
    )
