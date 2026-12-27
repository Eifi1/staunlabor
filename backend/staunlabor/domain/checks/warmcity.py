"""The city that stays warm at night, checked: how much of the net radiation goes into the ground under dense grass, by day and at night,
as the FAO gives it; the widest gap T. R. Oke measured between town and country for a street as high as it is wide; how far and how late a
surface follows a swing of the heat that goes into it; and derived, how much of the sky a street sees, its floor and its walls together.

What is measured is the engine's :func:`urban_heat.figures`, which the browser port (``simulate/warmcity.ts``) is held to. The meadow's
ground was chosen so that the day's share is met; the night's is then the model's own.
"""

from __future__ import annotations

import cmath
import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import urban_heat as engine

_GRASS = Source(
    cite="R. G. Allen and others, “Crop evapotranspiration”, FAO Irrigation and Drainage Paper 56 (1998), chapter 3, equations 45 and 46",
    url="https://www.fao.org/4/x0490e/x0490e07.htm",
    quote="For hourly (or shorter) calculations, G beneath a dense cover of grass does not correlate well with air temperature. Hourly G "
    "can be approximated during daylight periods as: G_hr = 0.1 R_n (45) and during nighttime periods as: G_hr = 0.5 R_n (46)",
)
_OKE = Source(
    cite="C. M. Nakata and L. C. L. de Souza, Journal of Urban and Environmental Engineering 7, 286 (2013), equation 1 (signs lost in the copy restored), after T. R. Oke, "
    "Journal of Climatology 1, 237 (1981)",
    url="https://www.redalyc.org/pdf/2832/283230157011.pdf",
    quote="ΔT_u-r(max) = 7,45+3,97 ln(H/W) (1) where ΔT_u-r(max) = heat island intensity (ºC) and H/W ratio = ratio of the height of "
    "buildings to the width of the path relative to a point.",
)
_WAVE = Source(
    cite="K. A. Pareek and others, “Analytically Benchmarked Spatial and Temporal Discretization Guidelines for Finite Element Simulation "
    "of Thermal Waves”, arXiv 2610.20938 (2026), equation 2",
    url="https://arxiv.org/abs/2610.20938",
    quote="Applying a periodic surface heat flux q₀e^(jωt) at the surface of the semi-infinite solid governed by (1) gives the surface "
    "temperature response T(0, t) = q₀/(e√ω)·e^(j(ωt−π/4)), e = √(kρc_p)",
)
_STONE = Source(
    cite="Wikipedia, “Thermal effusivity”, the table",
    url="https://en.wikipedia.org/wiki/Thermal_effusivity",
    quote="Concrete (dense) || 2.0",
)
_CANYON = Source(
    cite="J. M. Sobstyl and others, “Role of Structural Morphology in Urban Heat Islands at Night Time”, arXiv 1705.00504 (2017)",
    url="https://arxiv.org/abs/1705.00504",
    quote="We express the ratio h̄/d in terms of the sky view, ψs, assuming a canyon geometry [16] so that h̄/d = ½ tan arccos(ψs).",
)

_PAGE = engine.Setup()
_CALM = engine.Setup(wind_m_s=0.0)
_NIGHT = [k for k in range(engine.STEPS) if not 6 < 24 * k / engine.STEPS < 18]


def _setting(s: engine.Setup, hour: float) -> dict[str, float | str]:
    return {**asdict(s), "hour": hour}


def _grass_at_night() -> float:
    """The meadow's ground against its net radiation, summed from sunset to sunrise, %."""
    meadow = engine.figures(_PAGE).meadow
    return 100 * sum(meadow.stored_w_m2[k] for k in _NIGHT) / sum(meadow.net_w_m2[k] for k in _NIGHT)


def _wave() -> complex:
    """The town's surface against the heat that goes into it: the part of both that swings once a day, K for each W/m² of surface."""
    town = engine.figures(_PAGE).town
    turns = [cmath.exp(-2j * math.pi * k / engine.STEPS) for k in range(engine.STEPS)]
    warm = sum(c * t for c, t in zip(town.surface_c, turns, strict=True))
    into = sum(w / (1 + 2 * _PAGE.walls) * t for w, t in zip(town.stored_w_m2, turns, strict=True))
    return warm / into


def _street_sees() -> float:
    """A street as high as wide: the source's angles, averaged over the floor and over the walls in 20 000 places each, %."""
    places = [(k + 0.5) / 20_000 for k in range(20_000)]
    # A place x along the floor sees between two walls; one y above the floor sees past the opposite wall's top.
    floor = sum((x / math.hypot(x, 1) + (1 - x) / math.hypot(1 - x, 1)) / 2 for x in places) / 20_000
    wall = sum((1 - (1 - y) / math.hypot(1 - y, 1)) / 2 for y in places) / 20_000
    return 100 * (floor + 2 * wall) / 3


CASES: tuple[Case, ...] = (
    Case(
        key="grass_day",
        unit="%",
        expected=lambda: 10.0,
        measured=lambda: 100 * engine.figures(_PAGE).meadow_share,
        # A rule of thumb with one digit, and the meadow's ground was chosen near it.
        tolerance=0.15,
        sources=(_GRASS,),
        setting=_setting(_PAGE, 12.0),
    ),
    Case(
        key="grass_night",
        unit="%",
        expected=lambda: 50.0,
        measured=_grass_at_night,
        # The same rule's other digit.
        tolerance=0.2,
        sources=(_GRASS,),
        setting=_setting(_PAGE, 0.0),
    ),
    Case(
        key="oke",
        unit="°C",
        expected=lambda: 7.45 + 3.97 * math.log(1.0),
        measured=lambda: engine.figures(_CALM).widest_k,
        # A line through the widest gaps of some thirty towns, against one street without heating or traffic.
        tolerance=0.25,
        sources=(_OKE,),
        setting=_setting(_CALM, 1.5),
    ),
    Case(
        key="swing",
        unit="°C",
        expected=lambda: 100 / (2000 * math.sqrt(2 * math.pi / 86_400)),
        measured=lambda: 100 * abs(_wave()),
        tolerance=1e-6,
        sources=(_WAVE, _STONE),
        setting=_setting(_PAGE, 0.0),
    ),
    Case(
        key="lag",
        unit="h",
        expected=lambda: 24 / 8,
        measured=lambda: -cmath.phase(_wave()) * 24 / (2 * math.pi),
        tolerance=1e-6,
        sources=(_WAVE,),
        setting=_setting(_PAGE, 15.0),
    ),
    Case(
        key="sky",
        unit="%",
        expected=_street_sees,
        measured=lambda: 100 * engine.figures(_PAGE).sky,
        tolerance=1e-6,
        sources=(_CANYON,),
        derived=True,
        setting=_setting(_PAGE, 0.0),
    ),
)
