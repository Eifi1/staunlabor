"""The Mandelbrot set, checked: the rule itself at two places a source writes out, the rounds beside the heart's notch and beside the
gap to the disc, where π turns up, and the three places of Douady's rabbit, against the sources; and, worked out from the sources'
numbers, how many of the computer's numbers there are to a picture point.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import mandelbrot_set as engine

_SET = "https://en.wikipedia.org/wiki/Mandelbrot_set"
_WORLD = "https://mathworld.wolfram.com/MandelbrotSet.html"

_ONE = Source(
    cite="Wikipedia, “Mandelbrot set”, Formal definition",
    url=_SET,
    quote="For example, for c = 1, the sequence is 0, 1, 2, 5, 26, ..., which tends to infinity, so 1 is not an element of the "
    "Mandelbrot set.",
)
_MINUS_ONE = Source(
    cite="Wikipedia, “Mandelbrot set”, Formal definition",
    url=_SET,
    quote="On the other hand, for c=-1, the sequence is 0, −1, 0, −1, 0, ..., which is bounded, so −1 does belong to the set.",
)
_NOTCH = Source(
    cite="E. W. Weisstein, “Mandelbrot Set”, MathWorld",
    url=_WORLD,
    quote="For example, epsilon=10^(-4) gives N(epsilon)=312 (Klebanoff 2001, Numberphile 2015).",
)
_GAP = Source(
    cite="Wikipedia, “Mandelbrot set”, Pi in the Mandelbrot set",
    url=_SET,
    quote="It turns out that the necessary number of iterations, multiplied by ε, converges to pi.",
)
_RABBIT = Source(
    cite="E. W. Weisstein, “Douady’s Rabbit Fractal”, MathWorld",
    url="https://mathworld.wolfram.com/DouadysRabbitFractal.html",
    quote="Douady's rabbit fractal is a Julia set with c=-0.123+0.745i",
)
_THREE = Source(
    cite="Wikipedia, “Douady rabbit”",
    url="https://en.wikipedia.org/wiki/Douady_rabbit",
    quote="when parameter c is near the center of one of the period three bulbs of the Mandelbrot set for a complex quadratic map",
)
_DOUBLE = Source(
    cite="Wikipedia, “Double-precision floating-point format”",
    url="https://en.wikipedia.org/wiki/Double-precision_floating-point_format",
    quote="The spacing as a fraction of the numbers in the range from 2^n to 2^(n+1) is 2^(n−52).",
)

#: The spiral in the gap, a little rounded, and its picture's noughts.
_SPIRAL = (-0.7757, 0.1365)
_DEEP = 13


def _setup(
    re: float, im: float, shown: int = 40, at: tuple[float, float] = (-0.5, 0.0), zeros: float = 0.0
) -> engine.Setup:
    return engine.Setup(re, im, *at, zeros, 200, shown)


def _setting(setup: engine.Setup) -> dict[str, float | str]:
    return {
        "re": setup.re,
        "im": setup.im,
        "at_re": setup.at_re,
        "at_im": setup.at_im,
        "zeros": setup.zeros,
        "limit": setup.limit,
        "shown": setup.shown,
    }


_FLIGHT = _setup(1, 0, 3)
_TWO = _setup(-1, 0)
_CUSP = _setup(0.2501, 0)
_VALLEY = _setup(-0.75, 1e-4)
_HARE = _setup(-0.123, 0.745)
_GRAIN = _setup(*_SPIRAL, at=_SPIRAL, zeros=_DEEP)

CASES: tuple[Case, ...] = (
    Case(
        key="flight",
        unit="",
        expected=lambda: 5,
        measured=lambda: engine.figures(_FLIGHT).distance,
        tolerance=1e-6,
        sources=(_ONE,),
        setting=_setting(_FLIGHT),
    ),
    Case(
        key="two",
        unit="",
        expected=lambda: 2,
        # Counted on the way itself: the page's number of places is the disc's formula here.
        measured=lambda: len(set(engine.orbit(_TWO))),
        tolerance=1e-6,
        sources=(_MINUS_ONE,),
        setting=_setting(_TWO),
    ),
    Case(
        key="rabbit",
        unit="",
        expected=lambda: 3,
        measured=lambda: engine.figures(_HARE).places or math.nan,
        tolerance=1e-6,
        sources=(_RABBIT, _THREE),
        setting=_setting(_HARE),
    ),
    Case(
        key="cusp",
        unit="",
        expected=lambda: 312,
        measured=lambda: engine.figures(_CUSP).flown or math.nan,
        tolerance=1e-6,
        sources=(_NOTCH,),
        setting=_setting(_CUSP),
    ),
    Case(
        key="valley",
        unit="",
        # A limit for ever smaller steps; at this one the rounds are whole numbers, a ten-thousandth of 3 apart.
        expected=lambda: math.pi,
        measured=lambda: _VALLEY.im * (engine.figures(_VALLEY).flown or math.nan),
        tolerance=1e-4,
        sources=(_GAP,),
        setting=_setting(_VALLEY),
    ),
    Case(
        key="grain",
        unit="",
        expected=lambda: 3 / 10**_DEEP / 400 / 2**-53,
        measured=lambda: engine.figures(_GRAIN).grain,
        tolerance=1e-6,
        sources=(_DOUBLE,),
        derived=True,
        setting=_setting(_GRAIN),
    ),
)
