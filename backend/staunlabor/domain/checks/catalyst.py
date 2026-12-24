"""The catalyst, checked: hot gas without a coating against the thermal reactor's 250 ms at 750 °C;
the honeycomb's wall against the course's table; the lean edge of the window; and, derived, a wall
30 °C above its light-off by Arrhenius's law, Dryer and Glassman's rate worked out by hand, and
the count of the oxygen when 2 % of the air is missing.

The task named Wikipedia's articles; they hold for what a catalyst is and for the window's sense, but have no
curve. The numbers are from B. P. Pundir's open course at IIT Kanpur (NPTEL), from C. Depcik et al. (2013) and from the
abstract of Dryer and Glassman (1973), whose paper was not read. The Open University's course on
the three-way converter and M. V. Twigg's review (2005) could not be opened and are not used. The coating's
half at 220 °C and the share at the rich edge are set from the course, so no case claims them as a
finding; the lean edge comes from a curve laid through the course's figure, and is only as good as that.

There is no route: what is measured is the engine's :func:`figures`, which the browser port
(``simulate/catalyst.ts``) is held to.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import car_catalyst as engine

_NPTEL = "https://archive.nptel.ac.in/content/storage2/courses/112104033"
_COURSE = "B. P. Pundir, “Engine Combustion”, NPTEL, IIT Kanpur, module 5"

_REACTOR = Source(
    cite=f"{_COURSE}, lecture 21, §Thermal reactors",
    url=f"{_NPTEL}/lecture21/21_2.htm",
    quote="Similarly, for 90 percent oxidation of CO 250 ms and 70 ms would be necessary at 750º C and 850º C, "
    "respectively.",
)
_MONOLITH = Source(
    cite=f"{_COURSE}, lecture 21, table 5.1 (400/6.5)",
    url=f"{_NPTEL}/lecture21/21_6.htm",
    quote="Substrate diameter, mm 105.7 … Substrate length, mm 98 … Substrate volume, l 0.86 … GSA, m2 / l 2.74",
)
_WINDOW = Source(
    cite=f"{_COURSE}, lecture 22, §3-way catalytic converters",
    url=f"{_NPTEL}/lecture22/22_5.htm",
    quote="High conversion rates of over 80% of all the three pollutants are obtained in a small window of about 0.12 "
    "A/F unit width (0.997 < f < 1.005) around the stoichiometric air-fuel ratio.",
)
_LIGHT_OFF = Source(
    cite=f"{_COURSE}, lecture 22, §Light-off temperature",
    url=f"{_NPTEL}/lecture22/22_3.htm",
    quote="The temperature at which 50% CO or HC conversion is obtained is defined as the light off temperature. … The "
    "light off temperature for a new catalyst varies from about 220",
)
_BARRIER = Source(
    cite="C. Depcik et al., “Adaptive Global Carbon Monoxide Kinetic Mechanism over Platinum/Alumina Catalysts”, "
    "Catalysts 3 (2013) 517–542, table 6",
    url="https://doi.org/10.3390/catal3020517",
    quote="Literature activation energies for RDS of reaction … 107 … 20% Pt/γ-Al2O3",
)
_ARRHENIUS = Source(
    cite="Wikipedia, “Arrhenius equation”",
    url="https://en.wikipedia.org/wiki/Arrhenius_equation",
    quote="The Arrhenius equation describes the exponential dependence of the rate constant of a chemical reaction on "
    "the absolute temperature",
)
_GAS = Source(
    cite="F. L. Dryer, I. Glassman, “High-temperature oxidation of CO and CH4”, Symposium (International) on "
    "Combustion 14 (1973) 987–1003, abstract (EPA HERO 6289932)",
    url="https://hero.epa.gov/hero/index.cfm/reference/details/reference_id/6289932",
    quote="The over-all rate expression found was −d[CO]/dt=1014.6±0.25 exp[(−40,000±1200)/RT][CO]1.0[H2O]0.5[O2]0.25 "
    "mole cm−3 sec−1.",
)
_OCTANE = Source(
    cite="A. York, “The evolution of catalytic converters”, Education in Chemistry (RSC), 2011",
    url="https://edu.rsc.org/feature/the-evolution-of-catalytic-converters/2020252.article",
    quote="8 H 18 (g) + 12½O 2 (g) → 8CO 2 (g) + 9H 2 O(g)",
)

#: Kelvin, the gas constant and a molecule of exhaust, written out again by hand.
_R = 8.314462618
_EXHAUST = 8 + 9 + 12.5 * 3.773


def _run(temperature_c: float, air_ratio: float, time_ms: float, wall: engine.Wall) -> engine.CatalystFigures:
    return engine.figures(engine.Setup(temperature_c, air_ratio, time_ms, wall))


def _setting(temperature_c: float, air_ratio: float, time_ms: float, wall: str) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {"temperature_c": temperature_c, "air_ratio": air_ratio, "time_ms": time_ms, "wall": wall}


def _glassman_by_hand() -> float:
    """850 °C and 33 ms: 82.36·T cm³ hold a mole at one atmosphere, 14.03 % of it water, 0.39 % oxygen."""
    kelvin = 850 + 273.15
    mole = 1 / (_R / 0.101325 * kelvin)
    rate = 10**14.6 * math.exp(-167_360 / (_R * kelvin))
    return 1 - math.exp(-0.033 * rate * math.sqrt(9 / _EXHAUST * mole) * (0.0039 * mole) ** 0.25)


CASES: tuple[Case, ...] = (
    Case(
        key="reactor",
        unit="",
        expected=lambda: 0.90,
        measured=lambda: _run(750, 1, 250, "bare").converted_co,
        # A laboratory's formula against a reactor in an exhaust pipe: the page has 99.5 %, a rate 2.3 times
        # the course's, and at its second point (850 °C, 70 ms) 3.5 times. The course gives no reason.
        tolerance=0.12,
        sources=(_REACTOR, _GAS),
        setting=_setting(750, 1, 250, "bare"),
    ),
    Case(
        key="area",
        unit="m²",
        # 2.74 m² a litre in 0.86 litres: 2.36 m².
        expected=lambda: 2.74 * 0.86,
        measured=lambda: _run(400, 1, 33, "coated").wall_m2,
        # Two and three digits in the table.
        tolerance=5e-3,
        sources=(_MONOLITH,),
        setting=_setting(400, 1, 33, "coated"),
    ),
    Case(
        key="edge",
        unit="",
        expected=lambda: 0.80,
        measured=lambda: _run(400, 1 / 0.997, 33, "coated").converted_no,
        # "Over 80 %"; the curve through the course's figure has 84 %.
        tolerance=0.10,
        sources=(_WINDOW,),
        setting=_setting(400, 1 / 0.997, 33, "coated"),
    ),
    Case(
        key="warm",
        unit="",
        # ln 2 · 30/s at 493.15 K, 4.466 times as fast at 523.15 K, for 33 ms: 95.3 %.
        expected=lambda: 1 - 0.5 ** (0.99 * math.exp(107_000 / _R * (1 / 493.15 - 1 / 523.15))),
        measured=lambda: _run(250, 1, 33, "coated").converted_co,
        # The gas's own rate, a hundred-millionth of the wall's, is left out by hand.
        tolerance=1e-6,
        sources=(_BARRIER, _ARRHENIUS, _LIGHT_OFF),
        derived=True,
        setting=_setting(250, 1, 33, "coated"),
    ),
    Case(
        key="glassman",
        unit="",
        expected=_glassman_by_hand,
        measured=lambda: _run(850, 1, 33, "bare").converted_co,
        # The same formula in other units.
        tolerance=1e-6,
        sources=(_GAS, _OCTANE),
        derived=True,
        setting=_setting(850, 1, 33, "bare"),
    ),
    Case(
        key="missing",
        unit="",
        # 0.02 · 25/64.16 = 0.78 % of oxygen atoms missing beside the 0.78 % there are: half the CO.
        expected=lambda: 0.0078 / (0.0078 + 0.02 * 25 / _EXHAUST),
        measured=lambda: _run(400, 0.98, 33, "coated").converted_co,
        # Exact but for rounding: at 400 °C no CO is left that has a partner.
        tolerance=1e-6,
        sources=(_OCTANE, _WINDOW),
        derived=True,
        setting=_setting(400, 0.98, 33, "coated"),
    ),
)
