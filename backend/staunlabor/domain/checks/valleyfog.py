"""Grey below, sun above, checked against FAO-56's worked example for the sun and the day's length and against Stull's worked example for the hour
at which fog is gone; derived are how fast it gets warmer upwards in the pool, how deep the cold air lies on a dry plain, and the heat a pool
lacks, fog and all.

The task's Wikipedia articles hold no such figures. Read whole: chapter 6.8 of Stull's book, chapter 3 of FAO-56, and the two papers of Whiteman
and others. The expected values are the sources' or worked by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import temperature_inversion as engine

_FAO = "R. G. Allen, L. S. Pereira, D. Raes, M. Smith, “Crop evapotranspiration”, FAO Irrigation and Drainage Paper 56 (1998), chapter 3"
_FAO_URL = "https://www.fao.org/4/x0490e/x0490e07.htm"
_STULL = Source(
    cite="R. Stull, “Practical Meteorology”, University of British Columbia, v1.02b, chapter 6, sample application to eq. (6.12)",
    url="https://www.eoas.ubc.ca/books/Practical_Meteorology/prmet102/Ch06-clouds-v102b.pdf",
    quote="(b) t = 17.9 h = 5.9 h after sunrise = 11:54 AM",
)
_GRADIENT = Source(
    cite="C. D. Whiteman and others, “Inversion breakup in small Rocky Mountain and Alpine basins”, Journal of Applied Meteorology 43 (2004), "
    "1069",
    url="https://home.chpc.utah.edu/~whiteman/homepage/articles/Whiteman2004J%20Appl%20Meteor.pdf",
    quote="They found that mean potential temperature gradients were typically in the range from 0.020 to 0.035 K m-1",
)
_DEFICIT = Source(
    cite="C. D. Whiteman, X. Bian, S. Zhong, “Wintertime evolution of the temperature inversion in the Colorado Plateau Basin”, Journal of "
    "Applied Meteorology 38 (1999), 1103",
    url="https://home.chpc.utah.edu/~whiteman/homepage/articles/Whiteman1999J%20Appl%20Meteorol.pdf",
    quote="The heat deficit of the pool Q is the heat that must be added to obtain an atmosphere with a height-independent potential temperature",
)


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's October, at the first sunrise, and what the case changes."""
    return {"month": 10, "gap_k": 4.0, "albedo": 0.75, "floor_share": 0.3, "hours": 13.5, **values}


def _stull_h() -> float:
    """Stull's example on the engine's sun and its loss: a day of 12 h, 0.2 K·m/s at noon, fog from 3 h after sunset on, albedo 0.6."""
    day_h, noon = 12.0, 0.2
    sun = noon * 2 * day_h / math.pi
    low, high = 12.0, 24.0
    for _ in range(60):
        middle = (low + high) / 2
        if engine.LOSS_K_M_S * (middle - 3) > (1 - 0.6) * sun * engine.risen(middle, day_h):
            low = middle
        else:
            high = middle
    return low


def _plain_by_hand() -> float:
    """December, the 349th day: the night from the sun's height, its heat, and the triangle of missing warmth over a level floor."""
    sun = 0.409 * math.sin(2 * math.pi * 349 / 365 - 1.39)
    night_h = 24 - 24 / math.pi * math.acos(-math.tan(math.radians(47)) * math.tan(sun))
    heat = 0.02 * 1.2 * 1003.5 * night_h * 3600
    return math.sqrt(2 * heat / (1.2 * 1003.5 * (0.025 - 9.80665 / 1003.5 + 0.0065)))


def _pool_by_hand() -> float:
    """400 m of cold air in the page's valley, added up metre by metre: what each metre is too cold by, and what has condensed in it."""

    def full(t: float) -> float:
        return 610.94 * math.exp(17.625 * t / (t + 243.04))

    lacks = 0.025 - 9.80665 / 1003.5 + 0.0065
    heat = 0.0
    for i in range(40_000):
        z = (i + 0.5) / 100
        width = 0.3 + 0.7 * z / 1000
        t = 10 - 0.0065 * z - lacks * (400 - z)
        water = max(0.0, full(6 - 0.0018 * z) - full(t)) / (461.5 * (t + 273.15))
        heat += width * (1.2 * 1003.5 * lacks * (400 - z) + 2_501_000 * water) / 100
    return heat / 1e6


CASES: tuple[Case, ...] = (
    Case(
        key="sunlight",
        unit="MJ/m²",
        expected=lambda: 32.2,
        measured=lambda: engine.sky(246, -20)[0],
        # Three digits.
        tolerance=0.002,
        sources=(
            Source(
                cite=_FAO + ", example 8", url=_FAO_URL, quote="The extraterrestrial radiation is 32.2 MJ m-2 day-1."
            ),
        ),
        setting=_setting(),
    ),
    Case(
        key="daylight",
        unit="h",
        expected=lambda: 11.7,
        measured=lambda: engine.sky(246, -20)[1],
        # Three digits.
        tolerance=0.004,
        sources=(Source(cite=_FAO + ", example 9", url=_FAO_URL, quote="The number of daylight hours is 11.7 hours."),),
        setting=_setting(),
    ),
    Case(
        key="clears",
        unit="h",
        expected=lambda: 17.9,
        measured=_stull_h,
        # Three digits.
        tolerance=0.003,
        sources=(_STULL,),
        setting=_setting(albedo=0.6, hours=17.0),
    ),
    Case(
        key="rises",
        unit="K",
        expected=lambda: 100 * (0.025 - 9.80665 / 1003.5),
        measured=lambda: engine.temperature_c(400, 200) - engine.temperature_c(400, 100),
        tolerance=1e-9,
        sources=(_GRADIENT,),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="plain",
        unit="m",
        expected=_plain_by_hand,
        measured=lambda: engine.figures(engine.Setup(month=12, gap_k=10.0, floor_share=1.0)).dawn.depth_m,
        # The page counts in tenths of an hour: the last of the night still reads 322 m, the first after it 323.
        tolerance=1e-4,
        sources=(_DEFICIT,),
        derived=True,
        setting=_setting(month=12, gap_k=10.0, floor_share=1.0, hours=15.6),
    ),
    Case(
        key="pool",
        unit="MJ/m²",
        expected=_pool_by_hand,
        measured=lambda: engine.heat_j_m2(engine.Setup(), 400.0) / 1e6,
        tolerance=1e-5,
        sources=(_DEFICIT,),
        derived=True,
        setting=_setting(hours=12.6),
    ),
)
