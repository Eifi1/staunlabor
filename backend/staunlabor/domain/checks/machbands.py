"""The stripes nobody drew, checked: the light area's grey against sRGB's curve; one
subtraction at the end of a ramp two spreads wide, with the bell curve's known shares
(derived), and at a hard edge, where half the surround is dark (derived); one of
Kingdom's nine filters against his equation 1 summed over the ramp (derived); and
that evening the filters out shifts nothing between them at a hard edge, which is why
his model has no bands there.

The task's list named Wikipedia's articles on Mach bands and lateral inhibition. They
state no figure for either calculation, so the cases rest on Kingdom's paper, cited
there. The expected values are worked from the sources' formulas, never from the
engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import mach_bands as engine

_SRGB = Source(
    cite="Wikipedia, “sRGB”, §Transfer function (“gamma”)",
    url="https://en.wikipedia.org/wiki/SRGB",
    quote="R′ = { 12.92 R, R ≤ 0.0031308; (1.055) R^(1/2.4) − 0.055, R > 0.0031308",
)
_NORMAL = Source(
    cite="Wikipedia, “Normal distribution”, §Standard normal distribution",
    url="https://en.wikipedia.org/wiki/Normal_distribution",
    quote="φ(z) = e^(−z²/2)/√(2π)",
)
_RULE = Source(
    cite="Wikipedia, “68–95–99.7 rule”",
    url="https://en.wikipedia.org/wiki/68%E2%80%9395%E2%80%9399.7_rule",
    quote="Pr(μ − 2σ ≤ X ≤ μ + 2σ) ≈ 95.45%",
)
_KINGDOM = (
    "F. A. A. Kingdom, “Mach bands explained by response normalization”, Frontiers in Human Neuroscience 8 (2014) 843"
)
_STEP = Source(
    cite=f"{_KINGDOM}, Introduction",
    url="https://doi.org/10.3389/fnhum.2014.00843",
    quote="the single-filter response shows the largest Mach bands at step edges, where none occur",
)
_FILTER = Source(
    cite=f"{_KINGDOM}, The model, equation 1",
    url="https://doi.org/10.3389/fnhum.2014.00843",
    quote="F(x; σ) = −(1/σ)(x²/σ² − 1) exp(−x²/2σ²) (1), where x is position and σ the standard deviation of the "
    "underlying Gaussian.",
)
_EVEN = Source(
    cite=f"{_KINGDOM}, Effect of steepness of trapezoidal edge",
    url="https://doi.org/10.3389/fnhum.2014.00843",
    quote="Because all scales of filters give the same amplitude of response to a step edge, no amount of "
    "normalization will impact upon their relative amplitudes, so the percept is predicted to be more-or-less "
    "veridical.",
)


def _two_spreads() -> float:
    # Beyond two spreads lie (1 − 0.9545)/2 of the bell curve; φ(0) = 0.3989, φ(2) = 0.0540.
    beyond = (1 - 0.9545) / 2
    at_0, at_2 = 1 / math.sqrt(2 * math.pi), math.exp(-2) / math.sqrt(2 * math.pi)
    missing = beyond + (at_0 - at_2) / 2
    return 0.3 / 0.7 * missing


def _summed(width: float, ramp: float) -> float:
    """Equation 1 laid over a picture that rises by 1, read at the ramp's upper end: the midpoint rule."""
    n, reach = 40000, 12 * width
    step = 2 * reach / n
    total = 0.0
    for i in range(n):
        x = -reach + (i + 0.5) * step
        # The place looked at is the ramp's end; x further back the picture is x/ramp lower.
        light = 1.0 if x <= 0 else max(0.0, 1 - x / ramp)
        total += -(1 / width) * (x * x / width**2 - 1) * math.exp(-x * x / (2 * width**2)) * light * step
    return total


def _setting(**values: float) -> dict[str, float | str]:
    """The page's start, and what the case changes."""
    out: dict[str, float | str] = {"ramp": 0.2, "share": 0.3, "reach": 0.03}
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="grey",
        unit="",
        # 255 · (1.055 · 0.7^(1/2.4) − 0.055) = 217.8.
        expected=lambda: 255 * (1.055 * 0.7 ** (1 / 2.4) - 0.055),
        measured=lambda: engine.figures(engine.Picture(), 0.9).level,
        # Greys are whole numbers: half a step is 0.23 %.
        tolerance=2.3e-3,
        sources=(_SRGB,),
        setting=_setting(),
    ),
    Case(
        key="two_spreads",
        unit="%",
        expected=lambda: 100 * _two_spreads(),
        measured=lambda: 100 * engine.figures(engine.Picture(ramp=0.05, reach=0.025), 0.5).band_subtraction,
        # The rule's four digits; a tenth of the picture is four spreads, 10⁻⁵ of the surround.
        tolerance=5e-4,
        sources=(_NORMAL, _RULE),
        derived=True,
        setting=_setting(ramp=0.05, reach=0.025),
    ),
    Case(
        key="hard",
        unit="%",
        # Half the surround is dark: w/(2(1 − w)) = 0.5/(2 · 0.5).
        expected=lambda: 100 * 0.5 / (2 * (1 - 0.5)),
        # The chart's first dot, the ramp of no width.
        measured=lambda: 100 * engine.by_ramp(engine.Picture(ramp=0.0, share=0.5, reach=0.02))[0][1],
        # The even area is read five spreads away, 3 · 10⁻⁷ of the surround.
        tolerance=1e-6,
        sources=(_STEP, _NORMAL),
        derived=True,
        setting=_setting(ramp=0.0, share=0.5, reach=0.02),
    ),
    Case(
        key="filter",
        unit="",
        expected=lambda: _summed(0.056, 0.2),
        measured=lambda: engine.answer(0.2, 0.056, 0.6),
        # The midpoint rule over 40,000 strips.
        tolerance=1e-6,
        sources=(_FILTER,),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="alike",
        unit="",
        expected=lambda: 1.0,
        measured=lambda: engine.gains(0.0)[0] / engine.gains(0.0)[-1],
        # Rounding only.
        tolerance=1e-9,
        sources=(_EVEN,),
        setting=_setting(ramp=0.0),
    ),
)
