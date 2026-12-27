"""The holes one does not see (the page ``planeholes``): planes fly out, are hit anywhere, and only those that
come back can be looked at.

**The planes** (:func:`fly`). Each of a fleet gets a random number of hits, ``λ`` on average, a Poisson number. Every
hit falls anywhere on the plane with the same chance, so on a part with that part's share ``γ`` of the area; it downs
the plane with a chance ``p`` that depends on the part alone, not on the hits before. A plane comes back if none of its
hits downed it. The draws are made for hits a plane *would* get, as Abraham Wald reckoned with "dummy bullets"; so
another chance or an armour plate changes the fate of the same hits, not the hits.

**What is seen** (:func:`figures`). Hits that do no harm are a Poisson number too, so with ``q = Σ γ·(1 − p)`` a share
``e^(−λ(1−q))`` comes back, and on those a part has ``N·e^(−λ(1−q))·λ·γ·(1 − p)`` holes on average: per square metre
in the ratio of ``1 − p``. The part with the fewest holes per area is the one whose hits are the most deadly.

**The way back** (:func:`reckon`). Abraham Wald, *A Method of Estimating Plane Vulnerability Based on Damage of
Survivors* (Statistical Research Group, Columbia University, 1943; reprinted as CRC 432, Center for Naval Analyses,
1980), works with the planes sent and the returned planes' holes alone. The chance ``q`` that a hit does not down a
plane solves ``Σ a_j/q^j = 1 − a_0``, ``a_j`` the share of the planes sent that returned with ``j`` hits (his equations
26 and 84), and a part's is ``q_i = q·δ_i/γ_i``, ``δ_i`` its share of the holes seen (equation 82). The areas, the
page's chances and the counts of ``WALD_*`` are those of his numerical example of part V, which he calls hypothetical.

**The armour** (``ARMOUR``) halves the chance that a hit on its part downs the plane: assumed, no source.

**Left out.** Fire aimed at a part, or parts hidden from it (Wald needs the ``γ`` from elsewhere: from the returned
planes alone "it is impossible to estimate both"); a plane weakened by earlier hits; kinds of bullets; planes lost
otherwise; the armour's weight. The plane's outline is made of boxes with the example's areas and is no real type.
"""

from __future__ import annotations

import math
from collections.abc import Callable, Sequence
from dataclasses import dataclass, replace

#: The plane from above, nose up, as boxes (x from its axis, y from the nose, width, height; feet).
BOXES: dict[str, tuple[tuple[float, float, float, float], ...]] = {
    "engines": ((-7.75, 3.0, 2.5, 7.0), (5.25, 3.0, 2.5, 7.0)),
    "fuselage": ((-1.25, 0.0, 2.5, 18.0),),
    "fuel": ((-5.25, 6.0, 4.0, 2.5), (1.25, 6.0, 4.0, 2.5)),
    "rest": ((-11.95, 6.0, 4.2, 2.5), (7.75, 6.0, 4.2, 2.5), (-3.5, 15.5, 2.25, 2.0), (1.25, 15.5, 2.25, 2.0)),
}
PARTS = tuple(BOXES)
SQFT_M2 = 0.3048**2

#: Wald's numerical example, part V: 400 planes sent, those returned with 0 to 4 hits, and the holes on each part.
WALD_SENT = 400
WALD_BY_HITS = (240, 68, 29, 12, 10)
WALD_SEEN = (39, 78, 31, 54)

#: An armoured part's hits down a plane half as often (assumed).
ARMOUR = 0.5
ARMOURS = ("none", *PARTS)
PLANES = (20, 1000)
HITS = (0.1, 3.0)
SEED = 2
_MASK = 0xFFFFFFFF


@dataclass(frozen=True)
class Fleet:
    """How many planes, their mean number of hits, the chance that a hit on a part downs the plane, the armoured part."""

    planes: int = 400
    hits: float = 1.0
    engines: float = 0.39
    fuselage: float = 0.05
    fuel: float = 0.15
    rest: float = 0.02
    armour: str = "none"

    def __post_init__(self) -> None:
        if isinstance(self.planes, bool) or not isinstance(self.planes, int):
            raise ValueError("a fleet is a whole number of planes")
        if not PLANES[0] <= self.planes <= PLANES[1]:
            raise ValueError(f"a fleet is {PLANES[0]} to {PLANES[1]} planes")
        if not HITS[0] <= self.hits <= HITS[1]:
            raise ValueError(f"a plane gets {HITS[0]:g} to {HITS[1]:g} hits on average")
        if not all(0 <= p <= 1 for p in (self.engines, self.fuselage, self.fuel, self.rest)):
            raise ValueError("a chance is between 0 and 1")
        if self.armour not in ARMOURS:
            raise ValueError(f"the armour goes on one of {', '.join(ARMOURS)}")


@dataclass(frozen=True)
class Hit:
    part: int
    #: Where on the plane, feet.
    x: float
    y: float
    #: Whether this hit downs the plane.
    downs: bool


@dataclass(frozen=True)
class Tally:
    sent: int
    back: int
    #: The planes that came back with 0, 1, 2 … hits.
    by_hits: list[int]
    #: Holes on each part: on the planes that came back, and on those that did not.
    seen: list[int]
    unseen: list[int]


@dataclass(frozen=True)
class Reckoned:
    #: The chance that a hit downs the plane, anywhere and on each part. A part's can come out below naught by chance.
    down: float
    parts: list[float]


@dataclass(frozen=True)
class Figures:
    """The means over very many such fleets."""

    #: The chance that a hit anywhere downs the plane.
    down: float
    back: float
    #: How many of them the armour brings home.
    saved: float
    #: Holes on each part of the planes that came back, and per square metre; all the hits per square metre.
    seen: list[float]
    seen_m2: list[float]
    all_m2: float


def _areas() -> list[float]:
    """The parts' areas, square feet."""
    return [sum(w * h for _, _, w, h in boxes) for boxes in BOXES.values()]


def shares() -> list[float]:
    """``γ``: each part's share of the plane's area."""
    areas = _areas()
    return [area / sum(areas) for area in areas]


def _downs(fleet: Fleet) -> list[float]:
    """``p`` of each part, the armour on."""
    bare = (fleet.engines, fleet.fuselage, fleet.fuel, fleet.rest)
    return [p * (ARMOUR if part == fleet.armour else 1.0) for part, p in zip(PARTS, bare, strict=True)]


def _mulberry(seed: int) -> Callable[[], float]:
    """Mulberry32 from ``seed``: the next draw in ``[0, 1)``."""
    state = seed

    def draw() -> float:
        nonlocal state
        state = (state + 0x6D2B79F5) & _MASK
        t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
        return ((t ^ (t >> 14)) & _MASK) / 4294967296

    return draw


def _place(draw: Callable[[], float]) -> tuple[int, float, float]:
    """A point anywhere on the plane: its part and where."""
    boxes = [(part, box) for part, name in enumerate(PARTS) for box in BOXES[name]]
    left = draw() * sum(_areas())
    at = 0
    while at < len(boxes) - 1 and left >= boxes[at][1][2] * boxes[at][1][3]:
        left -= boxes[at][1][2] * boxes[at][1][3]
        at += 1
    part, (x, y, w, h) = boxes[at]
    return part, x + w * draw(), y + h * draw()


def fly(fleet: Fleet, seed: int = SEED) -> list[list[Hit]]:
    """Every plane's hits. How many is Knuth's count of draws whose product stays above ``e^(−λ)``."""
    if isinstance(seed, bool) or not isinstance(seed, int) or not 0 <= seed <= _MASK:
        raise ValueError("a seed is a whole number from 0 to 2³² − 1")
    draw = _mulberry(seed)
    downs = _downs(fleet)
    planes = []
    for _ in range(fleet.planes):
        hits = []
        product = draw()
        while product > math.exp(-fleet.hits):
            part, x, y = _place(draw)
            hits.append(Hit(part, x, y, draw() < downs[part]))
            product *= draw()
        planes.append(hits)
    return planes


def tally(planes: Sequence[Sequence[Hit]]) -> Tally:
    """What a list of planes comes to: who is back, and where the holes are."""
    by_hits = [0]
    seen, unseen = [0] * len(PARTS), [0] * len(PARTS)
    for hits in planes:
        lost = any(hit.downs for hit in hits)
        for hit in hits:
            (unseen if lost else seen)[hit.part] += 1
        if not lost:
            by_hits += [0] * (len(hits) + 1 - len(by_hits))
            by_hits[len(hits)] += 1
    return Tally(len(planes), sum(by_hits), by_hits, seen, unseen)


def reckon(sent: int, by_hits: Sequence[int], seen: Sequence[int]) -> Reckoned | None:
    """Wald's way back from the planes sent, the returned planes by their hits and the holes on their parts; ``None``
    where no returned plane has a hole. If none was lost, no hit downed one."""
    back, holes = sum(by_hits), sum(seen)
    if back > sent or holes != sum(j * n for j, n in enumerate(by_hits)):
        raise ValueError("no more planes come back than were sent, and their hits are the holes on them")
    if holes == 0:
        return None
    if back == sent:
        return Reckoned(0.0, [0.0] * len(seen))
    # Σ A_j/q^j falls as q grows, from more than the N − A_0 planes hit to fewer: halve towards the root.
    low, high = 0.0, 1.0
    for _ in range(60):
        q = (low + high) / 2
        hit = sum(n / q**j for j, n in enumerate(by_hits) if j > 0)
        low, high = (q, high) if hit > sent - by_hits[0] else (low, q)
    q = (low + high) / 2
    return Reckoned(1 - q, [1 - q * n / holes / share for n, share in zip(seen, shares(), strict=True)])


def figures(fleet: Fleet) -> Figures:
    """The page's means for ``fleet``."""
    gammas, downs = shares(), _downs(fleet)
    bare = _downs(replace(fleet, armour="none"))
    down = sum(g * p for g, p in zip(gammas, downs, strict=True))
    back = fleet.planes * math.exp(-fleet.hits * down)
    unarmoured = fleet.planes * math.exp(-fleet.hits * sum(g * p for g, p in zip(gammas, bare, strict=True)))
    seen = [back * fleet.hits * g * (1 - p) for g, p in zip(gammas, downs, strict=True)]
    return Figures(
        down=down,
        back=back,
        saved=back - unarmoured,
        seen=seen,
        seen_m2=[n / (area * SQFT_M2) for n, area in zip(seen, _areas(), strict=True)],
        all_m2=fleet.planes * fleet.hits / (sum(_areas()) * SQFT_M2),
    )
