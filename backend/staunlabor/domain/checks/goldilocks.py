"""Not too hot, not too cold, checked: the zone's inner edge round the Sun against the 3-D climate model it was fitted to; its
outer edge against the same authors' older model; the outer edge round Kepler-186, a star of another colour, against a
published one; Mars's temperature without air against NASA's fact sheet; Proxima Centauri b's against its discoverers'; and the
greenhouse a planet needs at the outer edge, by the balance worked by hand (derived).

No case holds the page to a measured shore of the zone: nobody has one. The edges are climate models', and the models differ;
the page says so. Nothing runs in time: the page draws the browser port (``simulate/goldilocks.ts``), held to this engine by
``simulate/cases``.
"""

from __future__ import annotations

from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import habitable_zone as engine

_KOPPARAPU_2014 = "R. K. Kopparapu et al., “Habitable zones around main-sequence stars: dependence on planetary mass”, ApJL 787 (2014) L29"
_EDGES = Source(
    cite=_KOPPARAPU_2014 + ", §3.1, eqs. (4) and (5), Table 1",
    url="https://arxiv.org/abs/1404.5292",
    quote="We provide parametric equations to calculate HZs … where T⋆ = Teff − 5780 K and the coefficients are listed in "
    "Table 1. The corresponding habitable zone distances can be calculated using the relation: d = (L/L⊙ / Seff)^0.5 AU",
)
_LECONTE = Source(
    cite=_KOPPARAPU_2014 + ", §1, on J. Leconte et al., Nature 504 (2013) 268",
    url="https://arxiv.org/abs/1404.5292",
    quote="Consequently, they find that the IHZ is closer to the Sun, at 0.95 AU, than predicted by the 1-D model of "
    "Kopparapu et al. (2013).",
)
_KOPPARAPU_2013 = Source(
    cite="R. K. Kopparapu et al., “Habitable zones around main-sequence stars: new estimates”, ApJ 765 (2013) 131, §3.3",
    url="https://arxiv.org/abs/1301.6674",
    quote="corresponding to a distance d = 1.70 AU. This defines the maximum greenhouse limit on the outer edge of the HZ.",
)
_KEPLER = Source(
    cite="Wikipedia, “Kepler-186f”",
    url="https://en.wikipedia.org/wiki/Kepler-186f",
    quote="The habitable zone for this system is estimated conservatively to extend over distances receiving from 88% to 25% "
    "of Earth's illumination (from 0.23 to 0.46 AU).",
)
_MARS = Source(
    cite="NASA, “Mars Fact Sheet”: Mars beside the Earth",
    url="https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html",
    quote="Bond albedo 0.250 … Solar irradiance (W/m2) 586.2 … Black-body temperature (K) 209.8",
)
_BALANCE = Source(
    cite="Wikipedia, “Planetary equilibrium temperature”",
    url="https://en.wikipedia.org/wiki/Planetary_equilibrium_temperature",
    quote="The factor of 1/4 in the above formula comes from the fact that only a single hemisphere is lit at any moment in "
    "time (creates a factor of 1/2), and from integrating over angles of incident sunlight on the lit hemisphere (creating "
    "another factor of 1/2).",
)
_PROXIMA = Source(
    cite="Wikipedia, “Proxima Centauri b”, after G. Anglada-Escudé et al., Nature 536 (2016) 437",
    url="https://en.wikipedia.org/wiki/Proxima_Centauri_b",
    quote="receives about 65% of Earth's irradiation. Its equilibrium temperature is estimated to be about 234 K",
)

_EARTH = engine.World()
_AT_MARS = engine.World(distance_au=1.52366, greenhouse=1.08, albedo=0.25)
_AT_PROXIMA = engine.World(star_k=2833.0, light_suns=0.001567, distance_au=0.04848)
_AT_KEPLER = engine.World(star_k=3755.0, light_suns=0.055, distance_au=0.432)
_AT_EDGE = engine.World(distance_au=1.676)


def _thaw_by_hand() -> float:
    """What the ground sends out at 0 °C over what a planet at 1.676 astronomical units takes in, W/m²."""
    sends = 5.670374419e-8 * 273.15**4
    takes = 1361.0 / 1.676**2 * 0.7 / 4
    return sends / takes


CASES: tuple[Case, ...] = (
    Case(
        key="inner",
        unit="au",
        expected=lambda: 0.95,
        measured=lambda: engine.figures(_EARTH).inner_au,
        # The source's figure has two digits.
        tolerance=5e-3,
        sources=(_LECONTE, _EDGES),
        setting=asdict(_EARTH),
    ),
    Case(
        key="outer",
        unit="au",
        expected=lambda: 1.70,
        measured=lambda: engine.figures(_EARTH).outer_au,
        # An older model of the same authors: their newer table puts the edge at 1.676.
        tolerance=0.02,
        sources=(_KOPPARAPU_2013, _EDGES),
        setting=asdict(_EARTH),
    ),
    Case(
        key="star",
        unit="au",
        expected=lambda: 0.46,
        measured=lambda: engine.figures(_AT_KEPLER).outer_au,
        # Two digits, and the star's light is known to a fifth only.
        tolerance=0.02,
        sources=(_KEPLER, _EDGES),
        setting=asdict(_AT_KEPLER),
    ),
    Case(
        key="mars",
        unit="K",
        expected=lambda: 209.8,
        measured=lambda: engine.figures(_AT_MARS).balance_k,
        tolerance=5e-4,
        sources=(_MARS, _BALANCE),
        setting=asdict(_AT_MARS),
    ),
    Case(
        key="proxima",
        unit="K",
        expected=lambda: 234.0,
        measured=lambda: engine.figures(_AT_PROXIMA).balance_k,
        # The discoverers' star and albedo are not the page's.
        tolerance=0.03,
        sources=(_PROXIMA, _BALANCE),
        setting=asdict(_AT_PROXIMA),
    ),
    Case(
        key="thaw",
        unit="",
        expected=_thaw_by_hand,
        measured=lambda: engine.figures(_AT_EDGE).thaw,
        tolerance=1e-9,
        sources=(_BALANCE, _EDGES),
        derived=True,
        setting=asdict(_AT_EDGE),
    ),
)
