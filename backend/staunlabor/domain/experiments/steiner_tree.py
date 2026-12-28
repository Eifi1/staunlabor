"""The shortest network: how much road joins four towns, with two crossings that are movable (the page ``shortestnet``).

Four towns stand at the corners of a rectangle. Two crossings lie on its middle line, equally far from the centre; each is joined to the two
towns at its end, and a road joins the crossings. One number, the distance between them, sets the whole network:

    L(d) = d + 2·√((a − d)² + c²),    a: the side along the middle line, c: the side across it.

At ``d = 0`` it is one crossing of four roads, at ``d = a`` two sides and a road between their middles. Every road pulls at a crossing alike, as a
soap film between two plates does (its energy goes with its length); along the middle line that leaves ``2·cos θ − 1``, with ``θ`` half the angle
between the two roads to the towns. It is naught at 120°, the angle of every added point in a shortest network (Wikipedia, "Steiner tree
problem"; P. Dutta and others, arXiv:0806.1340, who also give ``1 + √3`` for the unit square). Such a place exists along a side only if
``a > c/√3``; so a rectangle not much longer than wide has two of them, and a film can stop at the longer.

Derived here: the network's length, its place of rest ``a − c/√3`` and that place's length ``a + √3·c``. Ours: the film's pace (S. Aaronson,
arXiv:quant-ph/0502072, saw real ones creep for around ten seconds). When a film's crossings meet and are still pulled together, it parts the other
way.

Not here: towns elsewhere than at a rectangle's corners, hills, what is already built, how much traffic a road bears; crossings off the middle line
(the tests try them: they are never shorter); the films' thickness and the pins' width, which let real films stop at still other networks.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace
from typing import Literal

Way = Literal["across", "up"]
#: Where the road between the crossings lies: along the width, or along the height.
WAYS: tuple[Way, ...] = ("across", "up")
#: The rectangle's sides, km.
SIDE_KM = (50.0, 150.0)
#: How fast the distance between the crossings changes for a pull of one road, km per second of the page's time.
PACE_KM_S = 100.0
#: The film's step, s, and how near its place of rest it counts as there, km.
STEP_S = 0.01
NEAR_KM = 0.05
#: The longest the film may be watched at once, s, and the most towns whose networks are counted.
LONGEST_S = 60.0
MOST_TOWNS = 12


@dataclass(frozen=True)
class Setup:
    """The rectangle's width and height, km, where the road between the crossings lies, and how far apart they are, km."""

    width: float = 100.0
    height: float = 100.0
    way: Way = "across"
    gap: float = 0.0

    def __post_init__(self) -> None:
        if self.way not in WAYS:
            raise ValueError(f"the way is one of {', '.join(WAYS)}")
        for name in ("width", "height"):
            if not SIDE_KM[0] <= getattr(self, name) <= SIDE_KM[1]:
                raise ValueError(f"{name} must be {SIDE_KM[0]:g} to {SIDE_KM[1]:g} km")
        if not 0 <= self.gap <= _sides(self)[0]:
            raise ValueError("the crossings lie between the towns")


@dataclass(frozen=True)
class NetworkFigures:
    """The network's length, km; the angle between a crossing's two roads to the towns, °; the pull that moves the crossings apart, in roads;
    the distance at which they rest, if there is one; and, for comparison, the three shortest sides, a single crossing and the shortest network."""

    length_km: float
    angle_deg: float
    pull: float
    rest_km: float | None
    sides_km: float
    cross_km: float
    shortest_km: float


def _sides(s: Setup) -> tuple[float, float]:
    """The side along the road between the crossings, and the one across it."""
    return (s.width, s.height) if s.way == "across" else (s.height, s.width)


def _pull(s: Setup) -> float:
    along, across = _sides(s)
    return 2 * (along - s.gap) / math.hypot(along - s.gap, across) - 1


def _rest_km(s: Setup) -> float | None:
    along, across = _sides(s)
    rest = along - across / math.sqrt(3)
    return rest if rest > 0 else None


def figures(s: Setup) -> NetworkFigures:
    """The network as it stands, and what the others would take."""
    along, across = _sides(s)
    longer, shorter = max(along, across), min(along, across)
    return NetworkFigures(
        length_km=s.gap + 2 * math.hypot(along - s.gap, across),
        angle_deg=math.degrees(2 * math.atan2(across, along - s.gap)),
        pull=_pull(s),
        rest_km=_rest_km(s),
        sides_km=longer + 2 * shorter,
        cross_km=2 * math.hypot(along, across),
        shortest_km=longer + math.sqrt(3) * shorter,
    )


def _step(s: Setup, dt: float) -> Setup:
    """One step of the film: apart or together by the pull; met and still pulled together, it parts the other way."""
    rest = _rest_km(s)
    if rest is not None and abs(s.gap - rest) <= NEAR_KM:
        return replace(s, gap=rest)
    pull = _pull(s)
    if s.gap == 0 and pull <= 0:
        return replace(s, way="up" if s.way == "across" else "across")
    return replace(s, gap=min(_sides(s)[0], max(0.0, s.gap + PACE_KM_S * pull * dt)))


def film(s: Setup, seconds: float) -> Setup:
    """The network after the film has pulled at its crossings for so long."""
    if not 0 <= seconds <= LONGEST_S:
        raise ValueError(f"the film is watched for 0 to {LONGEST_S:g} s")
    steps = math.ceil(seconds / STEP_S)
    for _ in range(steps):
        s = _step(s, seconds / steps)
    return s


def wirings(towns: int) -> int:
    """How many ways there are to join so many towns with two crossings fewer, three roads at each: (2n − 5)!!."""
    if not 3 <= towns <= MOST_TOWNS:
        raise ValueError(f"3 to {MOST_TOWNS} towns")
    return math.prod(range(1, 2 * towns - 4, 2))
