"""The smog that needs the Sun, checked: against three readings of L. J. Clapp and M. E. Jenkin's London study (how much ozone is left at
40 ppb of NOx; where ozone and nitrogen dioxide are level, and where the two nitrogen oxides are), and three derived: how often the
midday light splits a nitrogen dioxide molecule, worked out by hand; fresh exhaust let react step by step; and the night, by subtraction.

The three sourced ones are the authors' own calculation of the same balance ("the lines"), which their Fig. 1 shows to run through
six sites' daily means; "about" stands before their numbers, so the tolerances are wide. Their light and their oxidant are set as
they give them, but this engine's rate of NO with ozone is for 25 °C, not for London's November.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import ozone_smog as engine

_CLAPP = "L. J. Clapp, M. E. Jenkin, “Analysis of the relationship between ambient levels of O3, NO2 and NO as a function of NOx in the UK”, "
_CLAPP += "Atmospheric Environment 35, 6391–6405 (2001)"
_CLAPP_URL = "https://londonair.org.uk/london/reports/clapp_and%20_jenkin_O3_NOX.pdf"
_TREBS_URL = "https://doi.org/10.5194/amt-2-725-2009"

_FORTY = Source(
    cite=_CLAPP + ", §2.6",
    url=_CLAPP_URL,
    quote="At ca. 40 ppbv NOx, the levels of NO and O3 are predicted to be comparable, in the region of 10–15 ppbv.",
)
_ANNUAL = Source(
    cite=_CLAPP + ", Table 2 and Fig. 13",
    url=_CLAPP_URL,
    quote="the regional OX contribution, B = 35.7 ppbv … based on the assumption of photostationary state and a value of J2 = 2.2×10−3 s−1",
)
_CROSSING = Source(
    cite=_CLAPP + ", §2.3",
    url=_CLAPP_URL,
    quote="The data in Fig. 1 indicate that the NOx crossover point occurs at about 60 ppbv NOx. At lower levels, NO2 is the major component "
    "of NOx, whereas NO dominates at higher mixing ratios. The OX crossover point occurs at about 25 ppbv NOx, with O3 being the "
    "dominant form at lower levels, and NO2 dominating at higher levels.",
)
_NOVEMBER = Source(
    cite=_CLAPP + ", §2.2 and Fig. 2b",
    url=_CLAPP_URL,
    quote="The lines in Fig. 1 were calculated using a November daytime average value of J2 = 2.9×10−3 s−1 (51.5°N latitude) with the "
    "assumption of photostationary state. … [OX] = 31.1 + 0.104 [NOx]",
)
_BALANCE = Source(
    cite=_CLAPP + ", §2.2",
    url=_CLAPP_URL,
    quote="These reactions therefore represent a closed system which has the overall effect of partitioning NOx between its component "
    "forms of NO and NO2, and oxidant (OX) between its component forms of O3 and NO2, but leaving the total mixing ratio of both NOx "
    "and OX unchanged. During daylight hours, NO, NO2 and O3 are typically equilibrated on the timescale of a few minutes",
)
_TENTH = Source(
    cite=_CLAPP + ", §2.3",
    url=_CLAPP_URL,
    quote="The local contribution (Fig. 4b) shows remarkably little variation with season, and amounts to about 10% of the NOx level "
    "throughout the year",
)
_NIGHT = Source(
    cite=_CLAPP + ", §2.6",
    url=_CLAPP_URL,
    quote="the simple photostationary state relationship with J2 = 0 (Section 2.3) would predict that O3 and NO cannot co-exist at night, "
    "i.e., conversion to NO2 occurs instantaneously",
)
_RATE = Source(
    cite="R. Atkinson and others, “Evaluated kinetic and photochemical data for atmospheric chemistry: Volume I – gas phase reactions of "
    "Ox, HOx, NOx and SOx species”, Atmospheric Chemistry and Physics 4, 1461–1738 (2004), I.A3.54",
    url="https://doi.org/10.5194/acp-4-1461-2004",
    quote="k = 1.4×10−12 exp(−1310/T) cm3 molecule−1 s−1 over the temperature range 195–308 K.",
)
_TREBS = Source(
    cite="I. Trebs and others, “Relationship between the NO2 photolysis frequency and the solar global irradiance”, Atmospheric "
    "Measurement Techniques 2, 725–739 (2009)",
    url=_TREBS_URL,
    quote="B1 = (1.47 ± 0.03) × 10−5 W−1 m2 s−1 and B2 = (−4.84 ± 0.31) × 10−9 W−2 m4 s−1 can be used to estimate ground-level j(NO2) "
    "directly from G, independent of solar zenith angle under all atmospheric conditions.",
)
_CLEAR = Source(
    cite="pvlib python, pvlib.clearsky.haurwitz, after B. Haurwitz, Journal of Meteorology 2, 154–166 (1945)",
    url="https://pvlib-python.readthedocs.io/en/stable/_modules/pvlib/clearsky.html",
    quote="ghi_clear[cos_zen_gte_0] = (1098.0 * cos_zenith[cos_zen_gte_0] * np.exp(-0.059/cos_zenith[cos_zen_gte_0]))",
)
_ZENITH = Source(
    cite="Wikipedia, “Solar zenith angle”, §Formula",
    url="https://en.wikipedia.org/wiki/Solar_zenith_angle",
    quote="Therefore at solar noon, θs = Φ − δ",
)


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: midday at a busy street under a clear sky, and what the case changes."""
    return {"hour": 12.0, "nox_ppb": 80.0, "ox_ppb": 60.0, "sun": 1.0, **values}


def _street(**values: float) -> engine.Air:
    return engine.figures(engine.Smog(**values)).street


#: The share of the 21 June's midday sunshine that gives London's mean light: ``j`` = 2.2e-3 over the year, 2.9e-3 on a November day.
#: The unit test works both out.
_YEAR = {"nox_ppb": 40.0, "ox_ppb": 35.7, "sun": 0.167}
_LEVEL = {"nox_ppb": 25.0, "ox_ppb": 31.1, "sun": 0.225}
_HALVES = {"nox_ppb": 60.0, "ox_ppb": 31.1, "sun": 0.225}


def _splits_by_hand() -> float:
    """At noon the Sun stands 47 − 23.44 degrees from overhead; its light on the ground; the fit; times 3600."""
    down = math.cos(math.radians(47 - 23.44))
    sunshine = 1098 * down * math.exp(-0.059 / down)
    return 3600 * (1.47e-5 * sunshine - 4.84e-9 * sunshine**2)


def _exhaust_mixed_in() -> float:
    """The ozone, ppb, a quarter of an hour after 80 ppb of NOx, a tenth of it NO2, met 60 ppb of ozone at midday: both reactions in
    steps of a twentieth of a second, by the midpoint."""
    splits = _splits_by_hand() / 3600
    # Molecules in a cm³ at 25 °C and 101 325 Pa, a billionth of them: one ppb.
    ppb = 101_325 / (1.380649e-23 * 298.15) / 1e6 / 1e9
    meets = 1.4e-12 * math.exp(-1310 / 298.15) * ppb
    ozone, step = 60.0, 0.05
    # Every ozone molecule lost takes an NO with it and leaves an NO2.
    for _ in range(18_000):
        half = ozone + step / 2 * (splits * (8 + 60 - ozone) - meets * (72 - 60 + ozone) * ozone)
        ozone += step * (splits * (8 + 60 - half) - meets * (72 - 60 + half) * half)
    return ozone


CASES: tuple[Case, ...] = (
    Case(
        key="forty",
        unit="ppb",
        # The middle of "10–15"; the engine has 11.8.
        expected=lambda: 12.5,
        measured=lambda: _street(**_YEAR).ozone,
        tolerance=0.2,
        sources=(_FORTY, _ANNUAL),
        setting=_setting(**_YEAR),
    ),
    Case(
        key="level",
        unit="",
        # As much ozone as nitrogen dioxide; the engine has 0.91 times as much.
        expected=lambda: 1.0,
        measured=lambda: _street(**_LEVEL).ozone / _street(**_LEVEL).no2,
        tolerance=0.15,
        sources=(_CROSSING, _NOVEMBER),
        setting=_setting(**_LEVEL),
    ),
    Case(
        key="halves",
        unit="",
        # As much nitric oxide as nitrogen dioxide; the engine has 0.99 times as much.
        expected=lambda: 1.0,
        measured=lambda: _street(**_HALVES).no / _street(**_HALVES).no2,
        tolerance=0.1,
        sources=(_CROSSING, _NOVEMBER),
        setting=_setting(**_HALVES),
    ),
    Case(
        key="splits",
        unit="1/h",
        # 944 W/m² at noon: 34.4 times an hour.
        expected=_splits_by_hand,
        measured=lambda: engine.figures(engine.Smog()).splits_per_h,
        tolerance=1e-6,
        sources=(_TREBS, _CLEAR, _ZENITH),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="exhaust",
        unit="ppb",
        # From 60 down to 25.5.
        expected=_exhaust_mixed_in,
        measured=lambda: _street().ozone,
        tolerance=1e-6,
        sources=(_BALANCE, _TENTH, _RATE, _TREBS, _CLEAR),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="night",
        unit="ppb",
        # 60 of ozone meet 36 of nitric oxide, one for one.
        expected=lambda: 60.0 - 0.9 * 40.0,
        measured=lambda: _street(hour=0.0, nox_ppb=40.0).ozone,
        tolerance=1e-6,
        sources=(_NIGHT, _TENTH),
        derived=True,
        setting=_setting(hour=0.0, nox_ppb=40.0),
    ),
)
