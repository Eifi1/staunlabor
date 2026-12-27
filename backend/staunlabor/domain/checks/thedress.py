"""The dress of two colours, checked: a bulb's place in the CIE's chart and the contrast of the measured pixels against their
sources; and derived, by an approximation to the glowing body's curve that the engine does not use, which lamp each part of
the dress looks like, how bright a warm lamp must be, and how blue the cloth comes out under a bulb.

Read on 2026-12-25: Rabin and others' paper, Lafer-Sousa and Conway's, and the Wikipedia articles named below.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import colour_constancy as engine

_BULB = Source(
    cite="Wikipedia, “Standard illuminant”, §Illuminant A",
    url="https://en.wikipedia.org/wiki/Standard_illuminant",
    quote="Its relative spectral power distribution is that of a Planckian radiator at a temperature of approximately 2856 K. … "
    "the chromaticity coordinates using the standard observer are (x, y) = (0.44758, 0.40745).",
)
_PIXELS = Source(
    cite="J. Rabin, B. Houser, C. Talbert, R. Patel, “Blue-Black or White-Gold? Early Stage Processing and the Color of "
    "‘The Dress’”, PLoS ONE 11(8), e0161090 (2016), table 1",
    url="https://doi.org/10.1371/journal.pone.0161090",
    quote="Dress Component Blue Black Luminance (cd/m2) 50.85 31.48 CIE chromaticity (x, y) 0.27, 0.28 0.40, 0.42 … "
    "Luminance contrast 23.53%",
)
_LOCUS = Source(
    cite="Wikipedia, “Planckian locus”, §Approximation (Krystek’s formula, 1985)",
    url="https://en.wikipedia.org/wiki/Planckian_locus",
    quote="ū(T) = (0.860117757 + 1.54118254×10⁻⁴ T + 1.28641212×10⁻⁷ T²)/(1 + 8.42420235×10⁻⁴ T + 7.08145163×10⁻⁷ T²), "
    "v̄(T) = (0.317398726 + 4.22806245×10⁻⁵ T + 4.20481691×10⁻⁸ T²)/(1 − 2.89741816×10⁻⁵ T + 1.61456053×10⁻⁷ T²)",
)
_CONES = Source(
    cite="Wikipedia, “LMS color space”, §Hunt, RLAB, the Hunt–Pointer–Estevez matrix normalized to D65",
    url="https://en.wikipedia.org/wiki/LMS_color_space",
    quote="Normalized to D65: 0.4002 0.7076 −0.0808, −0.2263 1.1653 0.0457, 0 0 0.9182",
)
_KRIES = Source(
    cite="Wikipedia, “Von Kries coefficient law”",
    url="https://en.wikipedia.org/wiki/Von_Kries_coefficient_law",
    quote="The von Kries coefficient law compensates for the illumination change using a purely diagonal scaling of the cone "
    "absorptions. While the law does not provide a precise indication of the correction, it typically provides a reasonable "
    "approximation.",
)


def _krystek(kelvin: float) -> tuple[float, float]:
    """The glowing body's place in the chart of 1960, from the source's two fractions."""
    t = kelvin
    u = (0.860117757 + 1.54118254e-4 * t + 1.28641212e-7 * t * t) / (1 + 8.42420235e-4 * t + 7.08145163e-7 * t * t)
    v = (0.317398726 + 4.22806245e-5 * t + 4.20481691e-8 * t * t) / (1 - 2.89741816e-5 * t + 1.61456053e-7 * t * t)
    return u, v


def _nearest(x: float, y: float) -> float:
    """The temperature, to 1 K, whose place lies nearest to ``x, y``: all of them tried."""
    below = -2 * x + 12 * y + 3
    here = (4 * x / below, 6 * y / below)
    return float(min(range(2800, 15001), key=lambda kelvin: math.dist(here, _krystek(kelvin))))


def _least_level(kelvin: float) -> float:
    """The S cones get the least from a warm lamp, and they see ``Z`` alone: the cloth's ``Z`` over the lamp's."""
    u, v = _krystek(kelvin)
    x, y = 3 * u / (2 * u - 8 * v + 4), 2 * v / (2 * u - 8 * v + 4)
    return 0.5085 * (1 - 0.27 - 0.28) / 0.28 / ((1 - x - y) / y)


def _blue_under_a_bulb(level: float) -> float:
    """CIELAB's ``b*`` of the cloth, by hand from the bulb's place in the chart."""

    def xyz(x: float, y: float, bright: float) -> tuple[float, float, float]:
        return x / y * bright, bright, (1 - x - y) / y * bright

    def long_and_middle(x: float, y: float, z: float) -> tuple[float, float]:
        return 0.4002 * x + 0.7076 * y - 0.0808 * z, -0.2263 * x + 1.1653 * y + 0.0457 * z

    cloth, bulb, white = xyz(0.27, 0.28, 0.5085), xyz(0.44758, 0.40745, level), xyz(0.3127, 0.3290, 1.0)
    blue = cloth[2] / bulb[2]
    (l1, m1), (l2, m2), (l3, m3) = (long_and_middle(*light) for light in (cloth, bulb, white))
    first = l1 / l2 * l3 + 0.0808 * blue * white[2]
    second = m1 / m2 * m3 - 0.0457 * blue * white[2]
    # X taken out of the two rows: 0.2263 times the first and 0.4002 times the second.
    bright = (0.2263 * first + 0.4002 * second) / (0.2263 * 0.7076 + 0.4002 * 1.1653)
    return 200 * (bright ** (1 / 3) - blue ** (1 / 3))


def _setting(kelvin: float, level: float) -> dict[str, float | str]:
    return {"kelvin": kelvin, "level": level}


def _contrast() -> float:
    cloth, lace = engine.pixel_xyz("cloth")[1], engine.pixel_xyz("lace")[1]
    return 100 * (cloth - lace) / (cloth + lace)


CASES: tuple[Case, ...] = (
    Case(
        key="bulb",
        unit="",
        expected=lambda: 0.44758,
        measured=lambda: engine.figures(engine.Lamp(2856.0, 4.0)).lamp_xy[0],
        # The source's temperature is rounded to the kelvin, and its place summed over finer steps.
        tolerance=2e-4,
        sources=(_BULB,),
        setting=_setting(2856.0, 4.0),
    ),
    Case(
        key="contrast",
        unit="%",
        expected=lambda: 23.53,
        measured=_contrast,
        # The source rounds to two decimals.
        tolerance=0.005 / 23.53,
        sources=(_PIXELS,),
        setting=_setting(6500.0, 1.0),
    ),
    Case(
        key="sky",
        unit="K",
        expected=lambda: _nearest(0.27, 0.28),
        measured=lambda: engine.like_kelvin("cloth"),
        # The approximation is off by up to 0.00009 in the chart, so this is no exact match: 0.08 %.
        tolerance=0.003,
        sources=(_PIXELS, _LOCUS),
        derived=True,
        setting=_setting(12000.0, 0.55),
    ),
    Case(
        key="lamplight",
        unit="K",
        expected=lambda: _nearest(0.40, 0.42),
        measured=lambda: engine.like_kelvin("lace"),
        # The approximation's own error again.
        tolerance=0.003,
        sources=(_PIXELS, _LOCUS),
        derived=True,
        setting=_setting(3830.0, 4.0),
    ),
    Case(
        key="least",
        unit="",
        expected=lambda: _least_level(3500.0),
        measured=lambda: engine.figures(engine.Lamp(3500.0, 4.0)).least_level,
        # The approximation's own error again.
        tolerance=0.003,
        sources=(_PIXELS, _LOCUS, _KRIES, _CONES),
        derived=True,
        setting=_setting(3500.0, 1.6),
    ),
    Case(
        key="blue",
        unit="",
        expected=lambda: _blue_under_a_bulb(4.0),
        measured=lambda: engine.figures(engine.Lamp(2856.0, 4.0)).cloth.b,
        # The bulb's place is the source's, to five digits; the engine sums Planck's curve in steps of 5 nm.
        tolerance=0.001,
        sources=(_PIXELS, _BULB, _KRIES, _CONES),
        derived=True,
        setting=_setting(2856.0, 4.0),
    ),
)
