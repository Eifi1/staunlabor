"""The year's warmth sinking into the ground, checked: how much later than the
upper thermometer the deep one in Edinburgh's rock was warmest, and how much of
the swing the one between them kept; a soil in Japan half a year late; how deep
the year and the day reach into wet sand; and how deep Davos would freeze.

The task's references were written from memory. Read were William Thomson's paper
of 1861 in his collected papers (the scan's text at the Internet Archive), whose
table V agrees with itself: its amplitudes and angles follow from its own cosine
and sine columns; Ingersoll and Zobel's textbook of 1913 with Tamura's table from
Japan; the Canadian Building Digest 180; Caprais et al. at arXiv; Kusuda and
Achenbach's report of 1965; and MeteoSwiss's open data. Not read: Forbes's own
account of 1846 and Tamura's of 1905.

Edinburgh's diffusivity comes from the swings of the thermometers at 3 and 24
French feet and nothing else, so the delay between the two, and the swing at 12
feet, are the model's to get right. The page draws the browser port
(``simulate/cellar.ts``), held to this engine by ``engine-cases.json``. The
expected values are the sources' printed numbers, or their formula worked by
hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import ground_temperature as engine

_THOMSON = (
    "W. Thomson (Lord Kelvin), “On the reduction of observations of underground temperature”, 1861, in: Mathematical "
    "and Physical Papers III (1890), art. XCIII"
)
_URL_THOMSON = "https://archive.org/details/india.history.resource.92750"
_INGERSOLL = (
    "L. R. Ingersoll and O. J. Zobel, “An introduction to the mathematical theory of heat conduction” (1913), art. 46"
)
_URL_INGERSOLL = "https://archive.org/details/introductiontoma00ingeuoft"
_DIGEST = "G. P. Williams and L. W. Gold, “Ground Temperatures”, Canadian Building Digest 180 (1976)"
_URL_DIGEST = "https://doi.org/10.4224/40000712"

_TABLE_V = Source(
    cite=f"{_THOMSON}, table V, “Annual harmonic variation of temperature in Calton Hill, from 1837 to 1854 inclusive”",
    url=_URL_THOMSON,
    quote="Depths[,] Amplitudes in degrees Fah.[,] Epochs in degrees and minutes[:] 3 feet 7°·1949 223°54' … "
    "12 feet 2·4094 284 19 … 24 feet 0·6319 362 47",
)
_ONE_NUMBER = Source(
    cite=f"{_THOMSON}, abstract, proposition (2)",
    url=_URL_THOMSON,
    quote="The absolute measure, in ratio of arc to radius, for the retardation of phase, is equal to the diminution of "
    "the Neperian logarithm of the amplitude",
)
_UNEVEN = Source(
    cite=f"{_THOMSON}, § 22",
    url=_URL_THOMSON,
    quote="Although, as in the previous comparisons, the agreement is on the whole better than might have been expected, "
    "there are certainly greater differences than can be attributed to errors of observation.",
)
_JAPAN = Source(
    cite=f"{_INGERSOLL}, table after Tamura, Monthly Weather Review 33, 296 (1905)",
    url=_URL_INGERSOLL,
    quote="The following table is compiled from measurements of underground temperatures in Japan, cited by Tamura. The "
    "computed temperature range and lag were calculated for a diffusivity of h² = .0027 … 500 cm. … Observed lag … "
    "177.5 days[,] Calculated lag … 176.5 days",
)
_REACH = Source(
    cite=f"{_DIGEST}, “General Behaviour of Ground Temperature” and table I",
    url=_URL_DIGEST,
    quote="If the “penetration depth” is defined as the depth at which the amplitude of a temperature variation is reduced "
    "to 0.01 of its amplitude at the surface … Wet sand[:] K/Cv 0.010 cm²/sec[,] Penetration Depth Day 0.80 m[,] Year "
    "14.5 m",
)
_FORMULA = Source(
    cite="M. Caprais et al., “Application of the heat equation to the study of underground temperature”, "
    "arXiv:2405.15284 (2024), eq. (9)",
    url="https://arxiv.org/abs/2405.15284",
    quote="T(z, t) = C₀ + Σ Cₙ exp(−z/δₙ) cos(ωₙt − Δₙ − z/δₙ) with √(π/(Dτₙ)) = 1/δₙ",
)
_DAVOS = Source(
    cite="MeteoSwiss, open data, automatic weather stations, Davos, monthly values (ogd-smn_dav_m.csv, column tre200m0)",
    url="https://data.geo.admin.ch/ch.meteoschweiz.ogd-smn/dav/ogd-smn_dav_m.csv",
    quote="tre200m0: “Air temperature 2 m above ground; monthly mean”",
)


def _setting(kappa: float, depth_m: float, year: tuple[float, float] = engine.BERN) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the ground, the air's year and the thermometer's depth."""
    return {"diffusivity_m2_s": kappa, "mean_c": year[0], "swing_k": year[1], "depth_m": depth_m}


def _edinburgh_lag_days() -> float:
    feet = engine.FRENCH_FOOT_M
    return engine.lag_days(engine.CALTON_ROCK, 24 * feet) - engine.lag_days(engine.CALTON_ROCK, 3 * feet)


def _edinburgh_middle_k() -> float:
    """The swing at 12 French feet that the model makes of the one measured at 3, K."""
    feet = engine.FRENCH_FOOT_M
    kept = engine.share_at(engine.CALTON_ROCK, 12 * feet) / engine.share_at(engine.CALTON_ROCK, 3 * feet)
    return 7.1949 * 5 / 9 * kept


def _frost_m() -> float:
    frost = engine.frost_m(engine.Ground(engine.CALTON_ROCK, *engine.DAVOS))
    assert frost is not None
    return frost


CASES: tuple[Case, ...] = (
    Case(
        key="late",
        unit="d",
        # 362°47' − 223°54' = 138°53', of a year of 365.25 days: 140.9.
        expected=lambda: (362 + 47 / 60 - 223 - 54 / 60) / 360 * 365.25,
        measured=_edinburgh_lag_days,
        tolerance=0.01,
        sources=(_TABLE_V, _ONE_NUMBER),
        setting=_setting(engine.CALTON_ROCK, 7.8),
    ),
    Case(
        key="middle",
        unit="K",
        # 2.4094 °F are 1.339 K.
        expected=lambda: 2.4094 * 5 / 9,
        measured=_edinburgh_middle_k,
        # The rock is not the same all the way down: the source finds the swing falling off faster near the top.
        tolerance=0.08,
        sources=(_TABLE_V, _UNEVEN),
        setting=_setting(engine.CALTON_ROCK, 3.9),
    ),
    Case(
        key="japan",
        unit="d",
        expected=lambda: 177.5,
        measured=lambda: engine.lag_days(engine.JAPAN_SOIL, 5.0),
        tolerance=0.02,
        sources=(_JAPAN,),
        setting=_setting(engine.JAPAN_SOIL, 5.0),
    ),
    Case(
        key="year_reach",
        unit="m",
        expected=lambda: 14.5,
        measured=lambda: engine.figures(engine.Ground(engine.WET_SAND)).still_m,
        # The table is rounded to half a metre.
        tolerance=0.02,
        sources=(_REACH,),
        setting=_setting(engine.WET_SAND, 14.5),
    ),
    Case(
        key="day_reach",
        unit="m",
        expected=lambda: 0.80,
        measured=lambda: math.log(100) * engine.figures(engine.Ground(engine.WET_SAND)).day_skin_m,
        # The table is rounded to five centimetres.
        tolerance=0.05,
        sources=(_REACH,),
        setting=_setting(engine.WET_SAND, 0.8),
    ),
    Case(
        key="frost",
        unit="m",
        # d = √(7.83·10⁻⁷ · 31 557 600 / π) = 2.805 m; 2.805 · ln(9/4) = 2.27 m.
        expected=lambda: math.sqrt(7.83e-7 * 365.25 * 86_400 / math.pi) * math.log(9 / 4),
        measured=_frost_m,
        tolerance=0.001,
        sources=(_FORMULA, _DAVOS),
        setting=_setting(engine.CALTON_ROCK, 2.3, engine.DAVOS),
        derived=True,
    ),
)
