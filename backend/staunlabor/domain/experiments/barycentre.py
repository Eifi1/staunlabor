"""Pluto does not circle alone (the page ``dancingpair``): two bodies that circle each other, and the point both of them go round.

**The point.** Both pull at each other equally hard, so the sum of their momenta stays as it is and their common centre of mass, the
barycentre, moves evenly; seen from there it rests, and both bodies go round it. It divides the distance ``a`` between the two centres the wrong
way round by their masses: ``r₁ = a·m₂/(m₁ + m₂)`` from the heavier one's centre and ``r₂ = a − r₁`` from the lighter one's (Wikipedia,
"Barycenter", "Two-body problem"). Whether it lies inside the heavier body or in the empty space between them is a matter of the mass ratio
*and* of the distance: outside from ``a = R₁·(1 + m₁/m₂)`` on.

**The round.** Both take the same time, ``T = 2π√(a³/(G(m₁ + m₂)))`` (Wikipedia, "Orbital period"), and stand always on opposite sides of the point.
So their momenta are equally large, ``m₁v₁ = m₂v₂``, and of the angular momentum the heavier body has the smaller share, ``m₂/(m₁ + m₂)``.

**The bodies** are Wikipedia's (read on 2026-12-28; the Sun's radius is the one of its "Barycenter"). A lighter body whose mass the
visitor changes keeps its density: its size only serves the drawing.

**Left out:** the ellipses (Charon's is a circle to 0.02 %, the Moon's varies by 5.5 %), every third body (the Sun is moved by all its planets, so the
point it goes round lies now inside and now outside it), the bodies' own turning, and general relativity. Pure functions, no time loop.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The gravitational constant, m³/(kg·s²) (CODATA 2018).
G = 6.6743e-11
#: The page's mass ratios, lighter to heavier, and distances, as shares of the real one.
RATIO = (1e-6, 1.0)
DISTANCE = (0.25, 4.0)
#: Within this share of its radius from the heavier body's surface the point counts as lying at it.
EDGE = 5e-4


@dataclass(frozen=True)
class Pair:
    #: The heavier body's mass, kg, and radius, km; the lighter one's mass as a share of it, and its radius, km; the distance of their centres, km.
    heavy_kg: float
    heavy_km: float
    ratio: float
    light_km: float
    apart_km: float


#: The page's pairs. The ratios are those of Wikipedia's masses: 1.5897/13.025, "0.0123 of Earth's", 1.898125/1988.475 and 5.97217/1988475.
PAIRS: dict[str, Pair] = {
    "pluto": Pair(1.3025e22, 1188.3, 0.12205, 606.0, 19_595.764),
    "moon": Pair(5.97217e24, 6371.0, 0.0123, 1737.1513, 384_399.0),
    "jupiter": Pair(1.988475e30, 695_700.0, 9.54563e-4, 69_886.0, 7.78479e8),
    "earth": Pair(1.988475e30, 695_700.0, 3.00339e-6, 6371.0, 1.49598023e8),
}


@dataclass(frozen=True)
class Setup:
    pair: str = "pluto"
    #: The lighter body's mass as a share of the heavier one's.
    ratio: float = 0.12205
    #: The distance of the centres as a share of the real one.
    distance: float = 1.0

    def __post_init__(self) -> None:
        if self.pair not in PAIRS:
            raise ValueError(f"no such pair: {self.pair!r}")
        if not (math.isfinite(self.ratio) and RATIO[0] <= self.ratio <= RATIO[1]):
            raise ValueError("the lighter body has a millionth of the heavier one's mass up to all of it")
        if not (math.isfinite(self.distance) and DISTANCE[0] <= self.distance <= DISTANCE[1]):
            raise ValueError(f"the distance is {DISTANCE[0]:g} to {DISTANCE[1]:g} times the real one")


@dataclass(frozen=True)
class Figures:
    #: Where the point lies: ``inside`` the heavier body, at its ``surface``, ``outside`` it, or in the ``middle``: two equal masses.
    state: str
    apart_km: float
    #: From the point to the heavier body's centre and to the lighter one's, km: the radii of their circles.
    heavy_path_km: float
    light_path_km: float
    #: The bodies' own radii, km.
    heavy_km: float
    light_km: float
    #: The heavier body's circle in its own radii; more than one: the point lies outside it.
    reach: float
    #: The point's height over the heavier body's surface, km; below naught inside it.
    height_km: float
    #: From this distance of the centres on the point lies outside, km.
    edge_km: float
    round_d: float
    heavy_m_s: float
    light_m_s: float
    #: The heavier body's share of the angular momentum of the two circles.
    momentum_share: float


def border(ratio: float) -> float:
    """The distance at which the point lies at the heavier body's surface, in that body's radii: ``1 + m₁/m₂``."""
    return 1 + 1 / ratio


def figures(s: Setup) -> Figures:
    """The page's numbers at ``s``."""
    p = PAIRS[s.pair]
    apart = s.distance * p.apart_km
    heavy_path = apart * s.ratio / (1 + s.ratio)
    light_path = apart - heavy_path
    round_s = 2 * math.pi * math.sqrt((1000 * apart) ** 3 / (G * p.heavy_kg * (1 + s.ratio)))
    reach = heavy_path / p.heavy_km
    state = "middle" if s.ratio == 1 else "surface" if abs(reach - 1) < EDGE else "outside" if reach > 1 else "inside"
    return Figures(
        state=state,
        apart_km=apart,
        heavy_path_km=heavy_path,
        light_path_km=light_path,
        heavy_km=p.heavy_km,
        light_km=p.light_km * math.cbrt(s.ratio / p.ratio),
        reach=reach,
        height_km=heavy_path - p.heavy_km,
        edge_km=p.heavy_km * border(s.ratio),
        round_d=round_s / 86_400,
        heavy_m_s=2 * math.pi * 1000 * heavy_path / round_s,
        light_m_s=2 * math.pi * 1000 * light_path / round_s,
        momentum_share=s.ratio / (1 + s.ratio),
    )
