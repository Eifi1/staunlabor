"""Not too hot, not too cold (the page ``goldilocks``): how warm a planet's ground is, and between which distances from its star
its water could be liquid.

**The balance** (:func:`balance_k`). A planet takes in ``S·(1 − α)`` on its disc and gives ``σT⁴`` off from its whole sphere,
four times the disc: ``T_eq = (S·(1 − α)/(4σ))^(1/4)`` (Wikipedia, "Planetary equilibrium temperature"). Its star's light ``S``
is the Earth's 1361 W/m² (the greenhouse page's, NASA's fact sheet) times ``s = L/d²``, ``L`` in suns, ``d`` in astronomical
units.

**The air** is one number, ``g``: how many times the radiation that escapes the ground sends out, ``g = (T_s/T_eq)⁴``, so
``T_s = T_eq·g^(1/4)``. It says how strong a greenhouse is, not what it is made of. One is no air; the Earth's 1.64 is the
greenhouse page's 288 K over 255 K; NASA's fact sheets give Mars 1.08 (214 K over 209.8 K) and Venus 112 (737 K over 226.6 K).

**The zone** (:func:`edge_au`). R. K. Kopparapu et al., "Habitable zones around main-sequence stars: dependence on planetary
mass", ApJL 787, L29, 2014 (arXiv:1404.5292), eqs. (4) and (5) and Table 1 for one Earth's mass: the light at each edge is a
polynomial in the star's surface temperature, ``s = s☉ + aT + bT² + cT³ + dT⁴``, ``T = T_eff − 5780 K``, and the edge stands at
``d = √(L/s)``. Four edges. Inside the *runaway greenhouse* the oceans evaporate altogether; beyond the *maximum greenhouse* more
CO₂ no longer warms. The wider pair is no climate model but two finds: Venus has had no liquid water for a billion years at
least, Mars had some 3.8 billion years ago (their 2013 paper, arXiv:1301.6674).

**What it leaves out.** The two halves do not know of each other: ``g`` and ``α`` are the reader's and stay as they are while the
planet moves, where a real planet's vapour, ice and clouds would change them; that is what the zone's climate models reckon with.
Water is taken as liquid from 0 to 100 °C, as under the Earth's air pressure; one mean stands for poles, nights and seasons. Also
left out: the planet's mass, an oval orbit, a star that brightens, flares, and planets that keep one face to a small star: for those
another model (Yang et al. 2013, as Kopparapu et al. 2014 quote it) puts the inner edge at roughly twice the light.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

SIGMA = 5.670374419e-8
#: The Sun's light at the Earth, W/m².
SOLAR_W_M2 = 1361.0
#: Water freezes and, under the Earth's air pressure, boils, K.
FREEZES_K = 273.15
BOILS_K = 373.15

STAR_K = (2600.0, 7200.0)
LIGHT_SUNS = (0.0005, 10.0)
DISTANCE_AU = (0.01, 10.0)
GREENHOUSE = (1.0, 120.0)
ALBEDO = (0.0, 0.8)

#: The star temperature the polynomials count from, K, and Table 1: the light at the edge round the Sun, a, b, c, d.
FROM_K = 5780.0
EDGES = {
    "venus": (1.776, 2.136e-4, 2.533e-8, -1.332e-11, -3.097e-15),
    "inner": (1.107, 1.332e-4, 1.58e-8, -8.308e-12, -1.931e-15),
    "outer": (0.356, 6.171e-5, 1.698e-9, -3.198e-12, -5.575e-16),
    "mars": (0.32, 5.547e-5, 1.526e-9, -2.874e-12, -5.011e-16),
}


def _within(value: float, bounds: tuple[float, float], says: str) -> None:
    if not (math.isfinite(value) and bounds[0] <= value <= bounds[1]):
        raise ValueError(says)


@dataclass(frozen=True)
class World:
    """A star and one planet of it; as the page starts, the Sun and the Earth."""

    #: T_eff: the star's surface, K.
    star_k: float = 5780.0
    #: L: the star's light, in suns.
    light_suns: float = 1.0
    #: d: the planet's distance, astronomical units.
    distance_au: float = 1.0
    #: g: how many times what escapes the ground sends out.
    greenhouse: float = 1.64
    #: α: the share of the light sent straight back.
    albedo: float = 0.30

    def __post_init__(self) -> None:
        _within(self.star_k, STAR_K, "the star's surface has 2600 to 7200 K")
        _within(self.light_suns, LIGHT_SUNS, "the star gives 0.0005 to 10 suns of light")
        _within(self.distance_au, DISTANCE_AU, "the planet is 0.01 to 10 astronomical units away")
        _within(self.greenhouse, GREENHOUSE, "the greenhouse is 1 to 120 times")
        _within(self.albedo, ALBEDO, "the albedo is naught to 0.8")


def edge_au(star_k: float, light_suns: float, edge: str) -> float:
    """``d = √(L/s)``, ``s`` the edge's light for a star of this surface temperature."""
    t = star_k - FROM_K
    sun, a, b, c, d = EDGES[edge]
    return math.sqrt(light_suns / (sun + t * (a + t * (b + t * (c + t * d)))))


def balance_k(light: float, albedo: float) -> float:
    """``T_eq = (s·S☉·(1 − α)/(4σ))^(1/4)`` under ``light`` times the Earth's."""
    return (light * SOLAR_W_M2 * (1 - albedo) / (4 * SIGMA)) ** 0.25


def needed(world: World, distance_au: float, ground_k: float) -> float:
    """``g = (T/T_eq)⁴``: the greenhouse that gives the ground ``ground_k`` at ``distance_au``; below one, no air helps."""
    return (ground_k / balance_k(world.light_suns / distance_au**2, world.albedo)) ** 4


@dataclass(frozen=True)
class WorldFigures:
    #: s: the light at the planet, the Earth's as one.
    light: float
    #: T_eq and T_s, K.
    balance_k: float
    ground_k: float
    #: The greenhouse that brings the ground here to 0 °C.
    thaw: float
    #: The four edges, astronomical units, from the star outwards.
    venus_au: float
    inner_au: float
    outer_au: float
    mars_au: float
    #: hot, hot_edge, inside, cold_edge or cold: where the planet stands among them.
    place: str
    #: ice, liquid or steam: what the ground's mean temperature makes of water.
    water: str


def _place(distance: float, edges: tuple[float, float, float, float]) -> str:
    venus, inner, outer, mars = edges
    if distance < venus:
        return "hot"
    if distance < inner:
        return "hot_edge"
    if distance <= outer:
        return "inside"
    return "cold_edge" if distance <= mars else "cold"


def figures(world: World) -> WorldFigures:
    """The page's numbers."""
    light = world.light_suns / world.distance_au**2
    bare = balance_k(light, world.albedo)
    ground = bare * world.greenhouse**0.25
    venus, inner, outer, mars = (edge_au(world.star_k, world.light_suns, edge) for edge in EDGES)
    return WorldFigures(
        light=light,
        balance_k=bare,
        ground_k=ground,
        thaw=needed(world, world.distance_au, FREEZES_K),
        venus_au=venus,
        inner_au=inner,
        outer_au=outer,
        mars_au=mars,
        place=_place(world.distance_au, (venus, inner, outer, mars)),
        water="ice" if ground < FREEZES_K else "liquid" if ground < BOILS_K else "steam",
    )
