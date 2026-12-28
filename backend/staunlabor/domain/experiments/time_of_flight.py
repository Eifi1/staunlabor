"""The room felt out with light (the page ``lidar``): a scanner turns on its own axis in a furnished room, sends one flash of laser
light in each of 360 directions and times the echo. Every time becomes a dot, and the dots are the room as the machine knows it.

**The model.** ``d = c·t/2``: Wikipedia, "Lidar". How far an echo carries: the light that comes back from a matt surface wider than the
beam goes as ``ρ·cos θ/R²`` ("Ranging Performance Analysis in Automotive DToF Lidars", arXiv:2501.17884, Eq. (5)), so a scanner that
reaches ``R_w`` on white (``ρ = 0.9``) reaches ``R_w·√(ρ·cos θ/0.9)`` on anything else (derived). SLAMTEC's data sheet of the RPLIDAR S2
gives 30 m at 90 % and 10 m at 10 %, which is this very law. A pane of glass answers by itself only within a degree of straight on
(Foster and others, "VisAGGE", ICRA 2013); beyond that the light goes through and loses 8 % each way (Wikipedia, "Fresnel equations"). A
mirror throws the flash on, and the scanner, which knows nothing of it, sets the dot straight ahead behind the mirror (Zhao and others,
arXiv:1909.12483).

**The page's own choice:** the room, one flash a degree, white walls and furniture, and that a mirror answers by itself at the same
angles as glass. The clock's errors are drawn from a normal distribution with a fixed seed.

**Left out:** where the scanner stands is taken as known, while a robot has to find it out from the same dots (SLAM); the
beam's width, an edge that sends two echoes, daylight, the flash's own length, more light thrown back by glass at a slant, and
everything above and below the one plane the beam turns in.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass
from typing import Literal, get_args

#: The speed of light, metres in a nanosecond.
C_M_NS = 0.299792458
#: One flash in each degree, in the middle of it.
BEAMS = 360
#: What white and black throw back, as the RPLIDAR S2's data sheet takes them.
WHITE = 0.9
BLACK = 0.1
#: What a pane lets through, one way.
PANE = 0.92
#: Glass answers by itself this close to straight on, degrees.
OWN_DEG = 1.0
#: Where the scanner may stand, m from the left wall and from the back wall.
X_M = (0.3, 7.7)
Y_M = (0.3, 3.8)
#: The walls are counted in pieces of about this length, m.
PIECE_M = 0.25

Pane = Literal["white", "black", "glass", "mirror"]
Kind = Literal["wall", "pane", "behind", "ghost"]
Point = tuple[float, float]

#: What can be hit in a room 8 m wide and 5 m deep, each from one point to the other: the partition first, then the walls, the front one in
#: the three parts the cupboards leave free, then the two cupboards.
SEGMENTS: tuple[tuple[Point, Point], ...] = (
    ((5.05, 0.0), (5.05, 2.7)),
    ((0.0, 0.0), (8.0, 0.0)),
    ((8.0, 0.0), (8.0, 5.0)),
    ((8.0, 5.0), (7.3, 5.0)),
    ((6.3, 5.0), (3.0, 5.0)),
    ((1.6, 5.0), (0.0, 5.0)),
    ((0.0, 5.0), (0.0, 0.0)),
    ((1.6, 5.0), (1.6, 4.2)),
    ((1.6, 4.2), (3.0, 4.2)),
    ((3.0, 4.2), (3.0, 5.0)),
    ((6.3, 5.0), (6.3, 4.3)),
    ((6.3, 4.3), (7.3, 4.3)),
    ((7.3, 4.3), (7.3, 5.0)),
)


def _within(name: str, v: float, lowest: float, highest: float) -> None:
    if not (math.isfinite(v) and lowest <= v <= highest):
        raise ValueError(f"{name} must be {lowest:g} to {highest:g}")


@dataclass(frozen=True)
class Setup:
    #: Where the scanner stands, m from the left wall and from the back wall.
    x_m: float = 2.0
    y_m: float = 1.5
    #: What the partition is made of.
    pane: Pane = "white"
    #: The clock's error, one standard deviation, ns.
    error_ns: float = 0.2
    #: How far away the scanner still sees white, straight on, m.
    reach_m: float = 9.0

    def __post_init__(self) -> None:
        _within("x_m", self.x_m, *X_M)
        _within("y_m", self.y_m, *Y_M)
        if self.pane not in get_args(Pane):
            raise ValueError("pane must be white, black, glass or mirror")
        _within("error_ns", self.error_ns, 0, 2)
        _within("reach_m", self.reach_m, 3, 30)


@dataclass(frozen=True)
class Echo:
    """One flash and what came of it."""

    #: Its direction, degrees: 0 to the right, 90 to the front.
    angle_deg: float
    #: What threw it back: a wall, the pane itself, a wall behind the glass, or one seen in the mirror.
    kind: Kind
    #: The light's way out, from the scanner over the mirror to where it was thrown back.
    way: tuple[Point, ...]
    #: Which of ``SEGMENTS`` threw it back.
    segment: int
    #: How long it is on the way, there and back, ns.
    time_ns: float
    #: Where the scanner sets its dot; nowhere if the echo is too weak.
    dot: Point | None


def flight_ns(way_m: float) -> float:
    """How long light takes for ``way_m`` and back, ns."""
    return 2 * way_m / C_M_NS


def reach_m(on_white_m: float, share: float, cosine: float = 1.0) -> float:
    """How far a scanner that sees white from ``on_white_m`` sees a surface that throws back ``share``, met at a slant."""
    return on_white_m * math.sqrt(share * cosine / WHITE)


def _nearest(at: Point, along: Point, skip: int | None) -> tuple[float, int]:
    """How far from ``at`` the ray meets something, and what, leaving out the segment ``skip``."""
    best, which = math.inf, -1
    for k, ((x1, y1), (x2, y2)) in enumerate(SEGMENTS):
        sx, sy = x2 - x1, y2 - y1
        cross = along[0] * sy - along[1] * sx
        if k == skip or cross == 0:
            continue
        ox, oy = x1 - at[0], y1 - at[1]
        far = (ox * sy - oy * sx) / cross
        part = (ox * along[1] - oy * along[0]) / cross
        # A hair more than the segment, or a ray into a corner might slip between two walls.
        if -1e-9 <= part <= 1 + 1e-9 and 0 < far < best:
            best, which = far, k
    return best, which


def _cosine(along: Point, segment: int) -> float:
    """The cosine of the angle between a ray and straight on."""
    # Every wall, partition and cupboard stands along the room or across it.
    (x1, _), (x2, _) = SEGMENTS[segment]
    return abs(along[0]) if x1 == x2 else abs(along[1])


def _bell(seed: int, index: int) -> float:
    """A number from the standard normal distribution: two of Mulberry32's draws from ``seed``, by Box and Muller."""
    draws = []
    for k in (2 * index + 1, 2 * index + 2):
        state = (seed + k * 0x6D2B79F5) & 0xFFFFFFFF
        t = ((state ^ (state >> 15)) * (state | 1)) & 0xFFFFFFFF
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF) ^ t
        draws.append(((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296)
    return math.sqrt(-2 * math.log(1 - draws[0])) * math.cos(2 * math.pi * draws[1])


def _flash(s: Setup, beam: int, turn: int) -> Echo:
    """The flash in direction ``beam`` of the scanner's turn number ``turn``."""
    angle = beam + 0.5
    along = (math.cos(math.radians(angle)), math.sin(math.radians(angle)))
    here = (s.x_m, s.y_m)
    far, hit = _nearest(here, along, None)
    way = [here, (here[0] + far * along[0], here[1] + far * along[1])]
    cosine = _cosine(along, hit)
    kind: Kind = "wall"
    if hit == 0 and s.pane in ("glass", "mirror"):
        if cosine >= math.cos(math.radians(OWN_DEG)):
            kind = "pane"
        elif s.pane == "glass":
            kind = "behind"
            far, hit = _nearest(here, along, 0)
            way[1] = (here[0] + far * along[0], here[1] + far * along[1])
        else:
            kind = "ghost"
            # The partition stands across the room: the mirror turns the ray's first number round.
            back = (-along[0], along[1])
            more, hit = _nearest(way[1], back, 0)
            way.append((way[1][0] + more * back[0], way[1][1] + more * back[1]))
            far += more
        cosine = _cosine(along, hit)
    # The echo as a multiple of the weakest the scanner notices. Thrown straight back as by a mirror it is far stronger than anything
    # matt, and taken as seen from everywhere.
    strength = math.inf
    if kind != "pane":
        share = BLACK if hit == 0 and s.pane == "black" else WHITE
        strength = (reach_m(s.reach_m, share, cosine) / far) ** 2 * (PANE**2 if kind == "behind" else 1)
    time = flight_ns(far)
    read = max(0.0, time + s.error_ns * _bell(turn, beam)) * C_M_NS / 2
    dot = (here[0] + read * along[0], here[1] + read * along[1]) if strength >= 1 else None
    return Echo(angle, kind, tuple(way), hit, time, dot)


def scan(s: Setup, turn: int = 1) -> tuple[Echo, ...]:
    """One whole turn, flash by flash; another ``turn``, other errors of the clock."""
    return tuple(_flash(s, beam, turn) for beam in range(BEAMS))


def mapped(places: Sequence[Setup]) -> float:
    """The share of walls, partition and cupboards that have at least one dot, scanned from all these places; what is seen only in the
    mirror does not count."""
    known = set()
    pieces = [round(math.dist(a, b) / PIECE_M) for a, b in SEGMENTS]
    for s in places:
        for echo in scan(s):
            if echo.dot is None or echo.kind == "ghost":
                continue
            a, b = SEGMENTS[echo.segment]
            part = math.dist(a, echo.way[-1]) / math.dist(a, b)
            known.add((echo.segment, min(pieces[echo.segment] - 1, math.floor(part * pieces[echo.segment]))))
    return len(known) / sum(pieces)


@dataclass(frozen=True)
class Figures:
    """One turn's figures."""

    #: How many flashes became a dot, how many of these dots stand where nothing is, and how many on the glass or the mirror itself.
    dots: int
    ghosts: int
    own: int
    #: How many came back too weak.
    lost: int
    #: The longest time measured, ns.
    longest_ns: float
    #: What the clock's error is in distance, m.
    error_m: float
    #: From how far black is still seen, straight on, m.
    black_m: float
    #: The share of the walls this one turn knows.
    known: float


def figures(s: Setup) -> Figures:
    """The page's numbers of one turn at ``s``."""
    echoes = scan(s)
    seen = [e for e in echoes if e.dot is not None]
    return Figures(
        dots=len(seen),
        ghosts=sum(e.kind == "ghost" for e in seen),
        own=sum(e.kind == "pane" for e in seen),
        lost=BEAMS - len(seen),
        longest_ns=max(e.time_ns for e in seen),
        error_m=s.error_ns * C_M_NS / 2,
        black_m=reach_m(s.reach_m, BLACK),
        known=mapped((s,)),
    )
