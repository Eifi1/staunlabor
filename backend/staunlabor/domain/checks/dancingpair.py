"""Pluto does not circle alone, checked: how far the common point lies from the heavier body's centre, for Pluto and Charon, the Earth and the Moon,
the Sun and Jupiter and the Sun and the Earth, against Wikipedia's table; the round of Pluto and Charon against its observed period; and the
distance at which the Earth's and the Moon's point would lie at the Earth's surface (derived).

Checked is what the page shows: the engine's :func:`figures`. The expected values are the sources' figures and formulas worked by hand.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import barycentre as engine

_BARYCENTER = "https://en.wikipedia.org/wiki/Barycenter"
_CHARON = "https://en.wikipedia.org/wiki/Charon_(moon)"
_MOON = "https://en.wikipedia.org/wiki/Moon"
_TABLE_CITE = (
    "Wikipedia, “Barycenter”, §Primary–secondary examples, table (m₁ and m₂ in Earth masses, a, r₁ and R₁ in km, r₁/R₁)"
)

_FORMULA = Source(
    cite="Wikipedia, “Barycenter”, §Two-body problem",
    url=_BARYCENTER,
    quote="In a simple two-body case, the distance from the center of the primary to the barycenter, r₁, is given by: "
    "r₁ = a · m₂/(m₁ + m₂) = a/(1 + m₁/m₂)",
)
_PLUTO_ROW = Source(
    cite=_TABLE_CITE,
    url=_BARYCENTER,
    quote="Pluto | Charon | 0.0021 | 0.000254 (0.121 M♇) | 19,600 | 2,110 | 1,188.3 | 1.78",
)
_MOON_ROW = Source(
    cite=_TABLE_CITE,
    url=_BARYCENTER,
    quote="Earth | Moon | 1 | 0.0123 | 384,400 | 4,671 | 6,371 | 0.733",
)
_JUPITER_ROW = Source(
    cite=_TABLE_CITE,
    url=_BARYCENTER,
    quote="Sun | Jupiter | 333,000 | 318 (0.000955 M☉) | 778,000,000 (5.20 AU) | 742,370 | 695,700 | 1.07",
)
_EARTH_ROW = Source(
    cite=_TABLE_CITE,
    url=_BARYCENTER,
    quote="Sun | Earth | 333,000 | 1 | 150,000,000 (1 AU) | 449 | 695,700 | 0.000645",
)
_ROUND = Source(
    cite="Wikipedia, “Charon (moon)”, §Orbit",
    url=_CHARON,
    quote="Charon and Pluto orbit each other every 6.387 days.",
)
_KEPLER = Source(
    cite="Wikipedia, “Orbital period”, §Two bodies orbiting each other",
    url="https://en.wikipedia.org/wiki/Orbital_period",
    quote="when both orbiting bodies' masses have to be taken into account, the orbital period T can be calculated as follows: T = 2π√(a³/(G(M₁ + M₂)))",
)
_OUTWARD = Source(
    cite="Wikipedia, “Moon”, §Earth–Moon system, Orbit",
    url=_MOON,
    quote="This barycenter is slowly moving outward as tidal friction drains energy from the rotating pair, and eventually the barycenter will "
    "be outside the Earth.",
)

#: The Earth's and the Moon's own numbers, written out again by hand: the ratio of the masses, the Earth's radius and the mean distance, km.
_MOON_SHARE = 0.0123
_EARTH_KM = 6371.0
_APART_KM = 384_399.0


def _setup(pair: str, distance: float = 1.0) -> engine.Setup:
    return engine.Setup(pair, engine.PAIRS[pair].ratio, distance)


def _setting(s: engine.Setup) -> dict[str, float | str]:
    return {"pair": s.pair, "ratio": s.ratio, "distance": s.distance}


_PLUTO = _setup("pluto")
#: The Moon so far away that the point has come to the Earth's surface.
_LEAVING = _setup("moon", _EARTH_KM * (1 + 1 / _MOON_SHARE) / _APART_KM)

CASES: tuple[Case, ...] = (
    Case(
        key="pluto",
        unit="km",
        expected=lambda: 2110.0,
        measured=lambda: engine.figures(_PLUTO).heavy_path_km,
        # The table has 0.121 for the ratio of the masses, the masses of 2024 give 0.122.
        tolerance=0.015,
        sources=(_PLUTO_ROW, _FORMULA),
        setting=_setting(_PLUTO),
    ),
    Case(
        key="moon",
        unit="km",
        expected=lambda: 4671.0,
        measured=lambda: engine.figures(_setup("moon")).heavy_path_km,
        # Four digits.
        tolerance=2e-4,
        sources=(_MOON_ROW, _FORMULA),
        setting=_setting(_setup("moon")),
    ),
    Case(
        key="jupiter",
        unit="km",
        expected=lambda: 742_370.0,
        measured=lambda: engine.figures(_setup("jupiter")).heavy_path_km,
        tolerance=2e-4,
        sources=(_JUPITER_ROW, _FORMULA),
        setting=_setting(_setup("jupiter")),
    ),
    Case(
        key="earth",
        unit="km",
        expected=lambda: 449.0,
        measured=lambda: engine.figures(_setup("earth")).heavy_path_km,
        # Three digits.
        tolerance=2e-3,
        sources=(_EARTH_ROW, _FORMULA),
        setting=_setting(_setup("earth")),
    ),
    Case(
        key="round",
        unit="d",
        expected=lambda: 6.387,
        measured=lambda: engine.figures(_PLUTO).round_d,
        tolerance=2e-4,
        sources=(_ROUND, _KEPLER),
        setting=_setting(_PLUTO),
    ),
    Case(
        key="leaving",
        unit="",
        # r₁ = a/(1 + m₁/m₂) = R₁: the point lies one Earth radius from the centre.
        expected=lambda: 1.0,
        measured=lambda: engine.figures(_LEAVING).reach,
        tolerance=1e-9,
        sources=(_FORMULA, _OUTWARD),
        derived=True,
        setting=_setting(_LEAVING),
    ),
)
