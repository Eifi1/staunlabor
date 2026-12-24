"""Down to the valley in fog, checked: the longest step on a stretched valley without
and with momentum, and how fast the best step gets nearer, against Goh's three
formulas; the line through fifteen heights and masses that the walk ends at, and the
error left there, against Wikipedia's worked example; and ten steps along the valley,
against the product they come to (derived).

The task's numbers were from memory; its "diverges beyond 2/λmax" holds, and at the
limit itself the walk swings for ever. Cauchy's paper of 1847 was read through
Lemaréchal's account only.

There is no time loop: the page draws the browser port (``simulate/descent.ts``), held
to this engine by ``engine-cases.json``; what is measured here is the engine's walk.
The expected values are the sources' formulas worked by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import gradient_descent as engine

_GOH = "https://distill.pub/2017/momentum/"
_LINE = "https://en.wikipedia.org/wiki/Simple_linear_regression"

_STEP = Source(
    cite="G. Goh, “Why Momentum Really Works”, Distill (2017), §Choosing A Step-size",
    url=_GOH,
    quote="In order to converge, each |1−αλ_i| must be strictly less than 1. All workable step-sizes, therefore, fall "
    "in the interval 0<αλ_i<2.",
)
_RATE = Source(
    cite="G. Goh, “Why Momentum Really Works”, Distill (2017), §Choosing A Step-size",
    url=_GOH,
    quote="This overall rate is minimized when the rates for λ_1 and λ_n are the same […] optimal α = 2/(λ_1+λ_n), "
    "optimal rate = (λ_n/λ_1−1)/(λ_n/λ_1+1)",
)
_MOMENTUM = Source(
    cite="G. Goh, “Why Momentum Really Works”, Distill (2017), §The Dynamics of Momentum",
    url=_GOH,
    quote="The range of available step-sizes work out to be 0<αλ_i<2+2β for 0≤β<1. We recover the previous result for "
    "gradient descent when β=0.",
)
_DATA = Source(
    cite="Wikipedia, “Simple linear regression”, §Numerical example",
    url=_LINE,
    quote="This data set gives average masses for women as a function of their height in a sample of American women of "
    "age 30–39. […] β̂ = (n S_xy − S_x S_y)/(n S_xx − S_x²) = 61.272",
)
_LEFT = Source(
    cite="Wikipedia, “Simple linear regression”, §Numerical example",
    url=_LINE,
    quote="s_ε² = 1/(n(n−2)) [n S_yy − S_y² − β̂²(n S_xx − S_x²)] = 0.5762",
)
_FACTOR = Source(
    cite="G. Goh, “Why Momentum Really Works”, Distill (2017), §First Steps: Gradient Descent",
    url=_GOH,
    quote="each of these errors follows its own, solitary path to the minimum, decreasing exponentially with a "
    "compounding rate of 1−αλ_i.",
)

#: The valley ten times as strongly curved across as along; its best step; and the line's quick one.
_STRETCH = 10.0
_BEST = 2 / 11
_QUICK = 0.9


def _setting(**changed: float | str) -> dict[str, float | str]:
    start = engine.Setup(**changed)  # type: ignore[arg-type]
    return {
        "land": start.land,
        "step": start.step,
        "momentum": start.momentum,
        "stretch": start.stretch,
        "x": start.x,
        "y": start.y,
    }


def _figures(**changed: float | str) -> engine.Figures:
    return engine.figures(engine.Setup(**changed))  # type: ignore[arg-type]


def _nearer() -> float:
    """What is left of the way to the bottom after each of the first ten best steps, on average."""
    path = engine.walk(engine.Setup(step=_BEST)).path
    return (math.hypot(*path[10]) / math.hypot(*path[0])) ** (1 / 10)


CASES: tuple[Case, ...] = (
    Case(
        key="limit",
        unit="",
        expected=lambda: 2 / _STRETCH,
        measured=lambda: _figures(step=0.21).limit,
        tolerance=1e-9,
        sources=(_STEP,),
        setting=_setting(step=0.21),
    ),
    Case(
        key="heavy",
        unit="",
        expected=lambda: (2 + 2 * 0.9) / _STRETCH,
        measured=lambda: _figures(step=0.37, momentum=0.9).limit,
        tolerance=1e-9,
        sources=(_MOMENTUM,),
        setting=_setting(step=0.37, momentum=0.9),
    ),
    Case(
        key="best",
        unit="",
        expected=lambda: (_STRETCH - 1) / (_STRETCH + 1),
        measured=_nearer,
        # Along and across shrink by the same factor at each step: rounding only.
        tolerance=1e-9,
        sources=(_RATE,),
        setting=_setting(step=_BEST),
    ),
    Case(
        key="line",
        unit="kg/10 cm",
        expected=lambda: 6.1272,
        measured=lambda: _figures(land="line", step=_QUICK, x=0.0, y=0.0).end_y,
        # The walk rests once the slope is a thousandth; the source gives five digits.
        tolerance=1e-3,
        sources=(_DATA,),
        setting=_setting(land="line", step=_QUICK, x=0.0, y=0.0),
    ),
    Case(
        key="left",
        unit="kg²",
        # The source divides the squares by 13, the page by 15 and halves them: 0.5762 · 13/30.
        expected=lambda: 0.5762 * 13 / 30,
        measured=lambda: _figures(land="line", step=0.1, x=0.0, y=0.0).end_height,
        tolerance=1e-3,
        sources=(_LEFT,),
        setting=_setting(land="line", step=0.1, x=0.0, y=0.0),
    ),
    Case(
        key="ten",
        unit="",
        # Along the valley the curvature is 1: 3.5 · 0.95¹⁰, on the far side of the start.
        expected=lambda: 3.5 * 0.95**10,
        measured=lambda: -engine.walk(engine.Setup(y=0.0)).path[10][0],
        tolerance=1e-9,
        sources=(_FACTOR,),
        derived=True,
        setting=_setting(y=0.0),
    ),
)
