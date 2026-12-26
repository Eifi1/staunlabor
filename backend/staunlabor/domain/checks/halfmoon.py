"""The half moon's light, checked: the magnitudes lost at the first quarter, against the worked example of Wikipedia's "Absolute
magnitude"; the ball of chalk's 1/π; the half moon's share by a second, older formula (Krisciunas and Schaefer 1991, after Allen); the
day of half the light by the same (derived); the rise over the last four degrees, against the Clementine probe's; and the full moon's lux.

The second formula and the page's curve are two different fits to the moon as measured, from an older and a newer edition of Allen's
handbook; how far they differ, a tenth at half moon, is roughly how well the number is known. What is measured is the engine's :func:`~staunlabor.domain.experiments.moon_brightness.figures`, which
the page shows through its port (``simulate/halfmoon.ts``, held to the engine by ``simulate/cases``).
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import moon_brightness as engine

_CITE_AM = "Wikipedia, “Absolute magnitude”, "
_URL_AM = "https://en.wikipedia.org/wiki/Absolute_magnitude"
_CITE_KS = "K. Krisciunas and B. E. Schaefer, “A model of the brightness of moonlight”, PASP 103 (1991), 1033–1039, "
_URL_KS = "https://doi.org/10.1086/132921"

_QUARTER = Source(
    cite=_CITE_AM + "§More advanced models, example 2, after A. N. Cox, Allen's Astrophysical Quantities (2000)",
    url=_URL_AM,
    quote="At first quarter phase, the approximation for the Moon gives −2.5 log₁₀ q(90°) = 2.71. With that, the apparent magnitude of "
    "the Moon is m = +0.21 + 5 log₁₀(1 · 0.00257) + 2.71 = −10.03, close to the expected value of about −10.0.",
)
_CHALK = Source(
    cite=_CITE_AM + "§Planets as diffuse spheres",
    url=_URL_AM,
    quote="q(α) = 2/3 ((1 − α/180°) cos α + 1/π sin α). … A quarter phase (α = 90°) has 1/π as much light as full phase (α = 0°).",
)
_ALLEN = Source(
    cite=_CITE_KS + "eq. 9",
    url=_URL_KS,
    quote="The magnitude of the Moon will be a function of the phase angle, α in degrees, such that m = −12.73 + 0.026 |α| + 4 × 10⁻⁹ α⁴ "
    "(see page 144 of Allen 1976).",
)
_CANDLES = Source(
    cite=_CITE_KS + "eq. 8",
    url=_URL_KS,
    quote="The illuminance of the Moon (in footcandles) can be related to the V magnitude of the Moon (m) as I* = 10^(−0.4(m + 16.57))",
)
_CLEMENTINE = Source(
    cite="B. J. Buratti, J. K. Hillier and M. Wang, “The Lunar Opposition Surge: Observations by Clementine”, Icarus 124 (1996), "
    "490–499, abstract at NASA's technical reports server",
    url="https://ntrs.nasa.gov/citations/19990098019",
    quote="The brightness of the Moon increases more than 40% between solar phase angles of 4 deg and 0 deg.",
)
_SURGE = Source(
    cite=_CITE_KS + "§3",
    url=_URL_KS,
    quote="this ignores the “opposition effect”. For |α| < 7° the brightness of the Moon deviates from this relation (see, e.g., Whitaker "
    "1969). When the Moon is exactly full it is about 35% brighter than the extrapolation would predict",
)

#: The moon's round from full moon to full moon, days ("Lunar month"), written out again by hand.
_MONTH_D = 29.530588861
_QUARTER_D = {"day": -_MONTH_D / 4}
_FULL_D = {"day": 0.0}
_FOUR_DEG = {"day": -4 / 360 * _MONTH_D}


def _figures(setting: dict[str, float]) -> engine.HalfmoonFigures:
    return engine.figures(engine.Night(**setting))


def _allen(phase_deg: float) -> float:
    """The light left by the older formula, against full moon."""
    return 10 ** (-0.4 * (0.026 * phase_deg + 4e-9 * phase_deg**4))


def _allen_half_d() -> float:
    """The days before full moon at which the older formula leaves a half: ``0.026·α + 4·10⁻⁹·α⁴ = 2.5·lg 2``, by Newton."""
    a = 28.0
    for _ in range(20):
        a -= (0.026 * a + 4e-9 * a**4 - 2.5 * math.log10(2)) / (0.026 + 16e-9 * a**3)
    return a / 360 * _MONTH_D


def _rise() -> float:
    full, near = _figures(_FULL_D), _figures(_FOUR_DEG)
    return full.moon * full.surge / (near.moon * near.surge)


CASES: tuple[Case, ...] = (
    Case(
        key="quarter",
        unit="mag",
        expected=lambda: 2.71,
        measured=lambda: -2.5 * math.log10(_figures(_QUARTER_D).moon),
        # The source rounds to two decimals: 0.005 of 2.71.
        tolerance=0.002,
        sources=(_QUARTER,),
        setting=_QUARTER_D,
    ),
    Case(
        key="chalk",
        unit="",
        expected=lambda: 1 / math.pi,
        measured=lambda: _figures(_QUARTER_D).chalk,
        # The same number by another hand; the month's last digits.
        tolerance=1e-9,
        sources=(_CHALK,),
        setting=_QUARTER_D,
    ),
    Case(
        key="second_curve",
        unit="",
        # 2.34 + 0.262 = 2.602 magnitudes: 9.1 % of the light.
        expected=lambda: _allen(90),
        measured=lambda: _figures(_QUARTER_D).moon,
        # Two different fits: 8.2 against 9.1 %.
        tolerance=0.1,
        sources=(_ALLEN,),
        setting=_QUARTER_D,
    ),
    Case(
        key="half_light",
        unit="d",
        expected=_allen_half_d,
        measured=lambda: _figures(_FULL_D).half_day,
        # As above: 2.24 against 2.37 days.
        tolerance=0.06,
        sources=(_ALLEN,),
        derived=True,
        setting={"day": -2.24},
    ),
    Case(
        key="last_degrees",
        unit="",
        expected=lambda: 1.4,
        measured=_rise,
        # The probe saw pieces of the ground, the page has the whole moon and a straight line: 1.31 against "more than" 1.4.
        tolerance=0.07,
        sources=(_CLEMENTINE, _SURGE),
        setting=_FOUR_DEG,
    ),
    Case(
        key="lux",
        unit="lx",
        # 10^(−0.4·3.84) = 0.0291 foot-candles of 10.764 lux.
        expected=lambda: 10 ** (-0.4 * (-12.73 + 16.57)) * 10.7639104,
        measured=lambda: _figures(_FULL_D).lux,
        # The same formula by another hand.
        tolerance=1e-8,
        sources=(_CANDLES, _ALLEN),
        setting=_FULL_D,
    ),
)
