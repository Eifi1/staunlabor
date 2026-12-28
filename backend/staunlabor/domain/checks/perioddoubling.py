"""The road to chaos, checked: two years by hand, the two shares that take turns, the second fork, Feigenbaum's constant, the window with the
beat of three, and the doubling of a small difference at the knob's end.

Read on 2026-12-28: Wikipedia, "Logistic map", "Feigenbaum constants", "Period-doubling bifurcation", "Bifurcation diagram"; R. M. May,
"Simple mathematical models with very complicated dynamics" (Nature 261, 459, 1976), as reprinted by San Diego State University.

What is measured is the engine's (:mod:`logistic_map`), which the browser port (``simulate/perioddoubling.ts``) is held to. The expected values
are worked by hand from the sources' formulas, never by the engine's code.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import logistic_map as engine

_WIKI = "https://en.wikipedia.org/wiki/Logistic_map"
_MAP = Source(
    cite="Wikipedia, “Period-doubling bifurcation”, Examples: Logistic map",
    url="https://en.wikipedia.org/wiki/Period-doubling_bifurcation",
    quote="The logistic map is x_{n+1} = r x_n (1 − x_n) where x_n is a function of the (discrete) time n = 0, 1, 2, ….",
)
_PAIR = Source(
    cite="Wikipedia, “Logistic map”, Case when 3 ≤ r ≤ 3.44949",
    url=_WIKI,
    quote="These two values are dependent on r and given by x_± = 1/(2r) (r + 1 ± √((r − 3)(r + 1))).",
)
_FORK = Source(
    cite="Wikipedia, “Logistic map”, Case when 3 ≤ r ≤ 3.44949",
    url=_WIKI,
    quote="when r exceeds 1 + √6 = 3.44949..., the 2-periodic points are no longer asymptotically stable and their behavior changes.",
)
_RATIO = Source(
    cite="Wikipedia, “Logistic map”, Case when 3.44949 ≤ r ≤ 3.56995",
    url=_WIKI,
    quote="the ratio between the lengths of two successive bifurcation intervals approaches the Feigenbaum constant δ ≈ 4.66920.",
)
_WINDOW = Source(
    cite="Wikipedia, “Logistic map”, Case when 3.56995 < r < 4",
    url=_WIKI,
    quote="At r = 1 + √8 = 3.8284..., the stable period-3 cycle emerges.",
)
_MAY = Source(
    cite="R. M. May, “Simple mathematical models with very complicated dynamics”, Nature 261, 459 (1976)",
    url="https://carretero.sdsu.edu/teaching/M-538/lectures/references/May/May.html",
    quote="until at last the three-point cycle appears (at a = 3.8284 . . for equation (3)).",
)
_LOG = Source(
    cite="Wikipedia, “Logistic map”, When r = 4",
    url=_WIKI,
    quote="The value of λ for the logistic map at r = 4 can be calculated precisely, and its value is λ = log 2.",
)


def _setting(growth: float) -> dict[str, float | str]:
    return {"growth": growth}


def _second_year() -> float:
    first = 2.8 * 0.2 * 0.8
    return 100 * 2.8 * first * (1 - first)


def _last_ratio() -> float:
    at = engine.forks()
    return (at[-2] - at[-3]) / (at[-1] - at[-2])


CASES: tuple[Case, ...] = (
    Case(
        key="first",
        unit="%",
        expected=_second_year,
        measured=lambda: 100 * engine.course(engine.Setup(2.8))[2],
        tolerance=1e-9,
        sources=(_MAP,),
        setting=_setting(2.8),
    ),
    Case(
        key="pair",
        unit="%",
        expected=lambda: 100 * (4.2 - math.sqrt(0.2 * 4.2)) / 6.4,
        measured=lambda: 100 * engine.beat(engine.Setup(3.2)).low,
        tolerance=1e-9,
        sources=(_PAIR,),
        setting=_setting(3.2),
    ),
    Case(
        key="fork",
        unit="",
        expected=lambda: 1 + math.sqrt(6),
        measured=lambda: engine.forks()[1],
        tolerance=1e-8,
        sources=(_FORK,),
        setting=_setting(3.4495),
    ),
    Case(
        key="ratio",
        unit="",
        # A limit: the sixth stage's ratio is near it, not on it.
        expected=lambda: 4.66920,
        measured=_last_ratio,
        tolerance=1e-4,
        sources=(_RATIO,),
        setting=_setting(3.5698),
    ),
    Case(
        key="window",
        unit="",
        # The beat just beyond the window's edge, at the edge rounded up to the knob's four decimals.
        expected=lambda: 3.0,
        measured=lambda: float(engine.beat(engine.Setup(math.ceil(10_000 * (1 + math.sqrt(8))) / 10_000)).years),
        tolerance=1e-9,
        sources=(_WINDOW, _MAY),
        setting=_setting(3.8285),
    ),
    Case(
        key="chaos",
        unit="",
        # An average over a thousand years, so not on the limit.
        expected=lambda: math.exp(math.log(2)),
        measured=lambda: engine.beat(engine.Setup(4.0)).spread,
        tolerance=1e-3,
        sources=(_LOG,),
        setting=_setting(4.0),
    ),
)
