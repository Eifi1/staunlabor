"""Why the kettle whistles, checked: the rings' tone after a review of kitchen flows; the chamber's as a Helmholtz
resonator with a hole in a thin plate; the spout's third tone with the speed of sound of an ideal gas in place of the
table's; and three derived ones, how fast the steam leaves, the heat at the switch and the heat that meets the spout.

Henrywood and Agarwal's paper is behind a paywall: only its abstract was read, and it gives no pitch and no size. No
measured tone of a whistle with all its sizes was found. Expected values are the sources' formulas worked by hand, never
the engine's.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import whistling_kettle as engine

_PAPER = Source(
    cite="R. H. Henrywood and A. Agarwal, “The aeroacoustics of a steam kettle”, Physics of Fluids 25, 107101 (2013), "
    "abstract",
    url="https://doi.org/10.1063/1.4821782",
    quote="The first, occurring at Reynolds numbers (based on orifice diameter and jet velocity) below Reδ ≈ 2000, "
    "exhibits a near-constant frequency behaviour. A mathematical model based on a Helmholtz resonator has been developed "
    "for this part of the mechanism. The second, for Reynolds numbers greater than Reδ ≈ 2000, the whistle exhibits a "
    "constant Strouhal number behaviour.",
)
_REVIEW = Source(
    cite="A. J. T. M. Mathijssen, M. Lisicki, V. N. Prakash and E. J. L. Mossige, “Culinary fluid mechanics and other "
    "currents in food science”, arXiv 2201.12128v2 (2022), “Sound generation by kitchen flows”",
    url="https://arxiv.org/abs/2201.12128",
    quote="above a critical Reynolds number, Reδ ≳ 2000, the whistle’s tone is determined by vortex shedding [878], with a "
    "frequency that increases with U0 at an approximately constant Stδ ≈ 0.2",
)
_RESONATOR = Source(
    cite="Z. Zeng and A. Sharma, “Novel ultrasonic bat deterrents based on aerodynamic whistles”, arXiv 2302.08037v1 "
    "(2023), appendix A, eq. (8)",
    url="https://arxiv.org/abs/2302.08037",
    quote="For resonators in which the neck is formed of a thin wall i.e., L is very small, Ma et al. [35] suggests using "
    "an “effective” neck length equal to the opening length of the neck to calculate fHR",
)
_STEAM = Source(
    cite="NIST Chemistry WebBook, SRD 69, “Isobaric properties for water”, 1 atm, the row of the vapour at 99.974 °C",
    url="https://webbook.nist.gov/chemistry/fluid/",
    quote="Density (kg/m3) 0.59766 […] Enthalpy (kJ/kg) 2675.5 […] Cv (J/g*K) 1.5558, Cp (J/g*K) 2.0799, Sound Spd. (m/s) "
    "472.18 […] Viscosity (uPa*s) 12.231 […] vapor; and of the liquid at the same temperature: Enthalpy (kJ/kg) 419.06",
)
_PIPE = Source(
    cite="Wikipedia, “Acoustic resonance”, “Closed at one end”",
    url="https://en.wikipedia.org/wiki/Acoustic_resonance",
    quote="A closed tube will have approximate resonances of: f = nv/4L",
)
_GAS = Source(
    cite="Wikipedia, “Speed of sound”, “Speed of sound in ideal gases and air”",
    url="https://en.wikipedia.org/wiki/Speed_of_sound",
    quote="c_ideal = √(γp/ρ) = √(γRT/M) = √(γkT/m)",
)

#: The steam by hand: density, viscosity, the heat a kilogram takes, J.
_RHO, _MU, _BOIL = 0.59766, 12.231e-6, (2675.5 - 419.06) * 1000

_PAGE = engine.Whistle()
_FOUR = engine.Whistle(power_w=600.0, hole_mm=4.0)
_EARLY = engine.Whistle(power_w=100.0)
_LONG = engine.Whistle(power_w=400.0, spout_mm=120.0)
#: The page's whistle at the heat of its switch, and at the one that meets its spout's lowest tone.
_AT_SWITCH = engine.Whistle(power_w=2000 * math.pi * _MU * 0.003 * _BOIL / 4)
_MET_W = 472.18 / (4 * 0.06) * 0.003 / 0.2 * math.pi * 0.003**2 / 4 * _RHO * _BOIL
_MET = engine.Whistle(power_w=_MET_W)


def _setting(whistle: engine.Whistle) -> dict[str, float | str]:
    return dict(asdict(whistle))


CASES: tuple[Case, ...] = (
    Case(
        key="rings",
        unit="Hz",
        # The speed by hand: the steam's volume a second over the hole's area.
        expected=lambda: 0.2 * (600 / _BOIL / _RHO) / (math.pi * 0.002**2) / 0.004,
        measured=lambda: engine.figures(_FOUR).hz,
        tolerance=1e-6,
        sources=(_REVIEW, _STEAM),
        setting=_setting(_FOUR),
    ),
    Case(
        key="chamber",
        unit="Hz",
        expected=lambda: (
            472.18 / (2 * math.pi) * math.sqrt((math.pi * 0.0015**2) / ((math.pi * 0.02**2 * 0.012) * 0.003))
        ),
        measured=lambda: engine.figures(_EARLY).hz,
        tolerance=1e-6,
        sources=(_RESONATOR, _PAPER, _STEAM),
        setting=_setting(_EARLY),
    ),
    Case(
        key="spout",
        unit="Hz",
        expected=lambda: 3 * math.sqrt(2.0799 / 1.5558 * 8.314 * (99.974 + 273.15) / 0.0180153) / (4 * 0.12),
        measured=lambda: engine.figures(_LONG).spout_hz,
        # Steam about to condense is not quite an ideal gas: its sound is 1.6 % slower.
        tolerance=0.02,
        sources=(_PIPE, _GAS, _STEAM),
        setting=_setting(_LONG),
    ),
    Case(
        key="speed",
        unit="m/s",
        expected=lambda: 300 / _BOIL / _RHO / (math.pi * 0.0015**2),
        measured=lambda: engine.figures(_PAGE).speed_ms,
        tolerance=1e-6,
        sources=(_STEAM,),
        setting=_setting(_PAGE),
        derived=True,
    ),
    Case(
        key="switch",
        unit="W",
        expected=lambda: 2000 * math.pi * _MU * 0.003 * _BOIL / 4,
        measured=lambda: engine.figures(_AT_SWITCH).switch_w,
        tolerance=1e-6,
        sources=(_PAPER, _STEAM),
        setting=_setting(_AT_SWITCH),
        derived=True,
    ),
    Case(
        key="meet",
        unit="Hz",
        expected=lambda: 472.18 / (4 * 0.06),
        measured=lambda: engine.figures(_MET).hz,
        tolerance=1e-6,
        sources=(_PIPE, _REVIEW, _STEAM),
        setting=_setting(_MET),
        derived=True,
    ),
)
