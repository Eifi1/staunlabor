"""The sun that laps itself, checked: the equator's rate and the one at 30° against another observatory's fifty years of
spots; how Carrington's 25.38 days look from the moving earth; Babcock's five to six turns that the equator gains in three
years; then two worked out here: when the equator's spot has lapped the one at 30°, from the two rounds' lengths, and
how far a spot moves on the disc in its first day from the middle, from the chord it goes along.

The page's own law is Howard, Gilman and Gilman's of 1984, read in a table of 2025; the first two checks do not use it.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import sun_rotation as engine

_LAW = Source(
    cite="E. J. Lößnitz et al., “Differential rotation of solar α sunspots and implications for stellar light curves”, "
    "Astronomy & Astrophysics 703, A187 (2025), table A.1; arXiv:2508.08196",
    url="https://arxiv.org/abs/2508.08196",
    quote="Coefficients for sidereal differential rotation rates in units of [deg day−1] … Howard et al. (1984), all "
    "spots, 14.522 ± 0.004, −2.840 ± 0.043",
)
_KANZEL = Source(
    cite="I. Poljančić Beljan et al., “Solar differential rotation in the period 1964–2016 determined by the "
    "Kanzelhöhe data set”, Astronomy & Astrophysics 606, A72 (2017), abstract; arXiv:1707.07886",
    url="https://arxiv.org/abs/1707.07886",
    quote="The best fit solar differential rotation profile for the whole time period is ω(b) = (14.47 ± 0.01) - (2.66 "
    "± 0.10) sin²b (deg/day) for the DS method and ω(b) = (14.50 ± 0.01) - (2.87 ± 0.12) sin²b (deg/day) for the rLSQ "
    "method.",
)
_CARRINGTON = Source(
    cite="Wikipedia, “Solar rotation”, §Carrington rotation",
    url="https://en.wikipedia.org/wiki/Solar_rotation",
    quote="Carrington determined the solar rotation rate from low latitude sunspots in the 1850s and arrived at 25.38 "
    "days for the sidereal rotation period. Sidereal rotation is measured relative to the stars, but because the Earth "
    "is orbiting the Sun, we see this period as 27.2753 days.",
)
_YEAR = Source(
    cite="Wikipedia, “Earth's orbit”",
    url="https://en.wikipedia.org/wiki/Earth%27s_orbit",
    quote="One complete orbit takes 365.256 days (1 sidereal year)",
)
_BABCOCK = Source(
    cite="H. W. Babcock, “The Solar Magnetic Cycle”, Transactions of the International Astronomical Union 11B (1962), "
    "Joint Discussion",
    url="https://doi.org/10.1017/S0251107X00023038",
    quote="After the winding of the submerged lines of force has proceeded for about 3 years, the equator will have "
    "gained about 5-6 turns compared to the latitude circle at 55°.",
)
_GALILEO = Source(
    cite="Wikipedia, “Letters on Sunspots”",
    url="https://en.wikipedia.org/wiki/Letters_on_Sunspots",
    quote="The apparent acceleration of the spots as they approach the centre of the Sun and their slower speeds "
    "towards the edges, are perfectly consistent with a circular rotation on the surface.",
)


def _setting(latitude_deg: float, day: float, seen_from: str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the second spot, the day, and from where the sun is seen."""
    return {"latitude_deg": latitude_deg, "day": day, "seen_from": seen_from}


def _lapped_by_rounds() -> float:
    """When two that run in a circle meet again: the lengths of their rounds, against the stars, alone."""
    first, second = 360 / 14.522, 360 / (14.522 - 2.840 / 4)
    return first * second / (second - first)


def _first_day_by_chord() -> float:
    """How far to the side a point on a circle of radius 1 gets by the first day's turn: the chord ``2·sin(α/2)``,
    which leans by ``α/2``."""
    half = math.pi * (14.522 / 360 - 1 / 365.256)
    return 2 * math.sin(half) * math.cos(half)


CASES: tuple[Case, ...] = (
    Case(
        key="equator",
        unit="°/d",
        expected=lambda: 14.50,
        measured=lambda: engine.figures(engine.Watch(0.0, 0.0, "stars")).spot_rate,
        # The two methods of the source itself lie 0.03 apart, 0.2 %.
        tolerance=0.005,
        sources=(_KANZEL, _LAW),
        setting=_setting(0.0, 0.0, "stars"),
    ),
    Case(
        key="thirty",
        unit="°/d",
        expected=lambda: 14.50 - 2.87 * 0.25,
        measured=lambda: engine.figures(engine.Watch(30.0, 27.0, "stars")).spot_rate,
        # The source's own ± 0.01 and ± 0.12 make ± 0.03 here, 0.2 %; its other method gives 13.81.
        tolerance=0.005,
        sources=(_KANZEL, _LAW),
        setting=_setting(30.0, 27.0, "stars"),
    ),
    Case(
        key="carrington",
        unit="d",
        expected=lambda: 27.2753,
        measured=lambda: 360 / engine.seen_rate(360 / 25.38),
        # The page's year of 365.256 days gives 27.2752, one of 365.25 the source's 27.2753.
        tolerance=1e-5,
        sources=(_CARRINGTON, _YEAR),
        # On this law 25.4 days belong to 20°.
        setting=_setting(20.0, 27.2, "earth"),
    ),
    Case(
        key="winding",
        unit="",
        expected=lambda: 5.5,
        measured=lambda: engine.gained(55.0) * 3 * engine.YEAR_DAYS / 360,
        # "about 5-6 turns": half a turn to either side.
        tolerance=0.5 / 5.5,
        sources=(_BABCOCK, _LAW),
        setting=_setting(40.0, 600.0, "earth"),
    ),
    Case(
        key="lapped",
        unit="d",
        expected=_lapped_by_rounds,
        measured=lambda: engine.figures(engine.Watch(30.0)).lap_days or 0.0,
        tolerance=1e-6,
        sources=(_LAW,),
        # The first full day after the lap: on day 507 the spot is still 0.03° short of it.
        setting=_setting(30.0, 508.0, "earth"),
        derived=True,
    ),
    Case(
        key="step",
        unit="",
        expected=_first_day_by_chord,
        measured=lambda: engine.place(0.0, engine.rate(0.0, "earth"))[0],
        tolerance=1e-6,
        sources=(_GALILEO, _LAW, _YEAR),
        setting=_setting(0.0, 1.0, "earth"),
        derived=True,
    ),
)
