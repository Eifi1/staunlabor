"""How fast one forgets, checked: Ebbinghaus's formula against the values he worked out himself, 63 minutes and 31 days after
learning (his book's table prints them; its ``t`` is 64 and 31·1440 minutes); the surface's best gap for a test after 350 days
against the 23 days its authors give. Three are derived from their formulas by another way: the recall at the page's own start,
worked out by hand; the day a gap of 24 days overtakes none, found by walking along both curves; and the days until half is gone
without a gap, from the logarithm.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import forgetting_curve as engine

_BOOK = "H. Ebbinghaus, “Memory: A Contribution to Experimental Psychology” (1885; English 1913), §29"
_CEPEDA = (
    "N. J. Cepeda, E. Vul, D. Rohrer, J. T. Wixted, H. Pashler, “Spacing Effects in Learning: A Temporal Ridgeline of Optimal "
    "Retention”, Psychological Science 19 (2008) 1095, "
)
_URL_CEPEDA = "https://www.yorku.ca/ncepeda/publications/CVRWP2008.pdf"

_FORMULA = Source(
    cite=_BOOK,
    url="https://psychclassics.yorku.ca/Ebbinghaus/memory7.htm",
    quote="t the time in minutes counting from one minute before the end of the learning … By using common logarithms and with merely "
    "approximate estimates, not involving exact calculation by the method of least squares, k = 1.84 c = 1.25",
)
_TABLE = Source(
    cite=_BOOK + ", p. 78",
    url="https://archive.org/details/memorycontributi00ebbiuoft",
    quote="t; b Observed; b Calculated … 64; 44.2; 46.7 … 31 x 1440; 21.1; 21.2",
)
_WRITTEN = Source(
    cite="Wikipedia, “Forgetting curve”, §History",
    url="https://en.wikipedia.org/wiki/Forgetting_curve",
    quote="b = 100k/((log(t))^c + k) Here, b represents 'Savings' expressed as a percentage, and t represents time in minutes, "
    "counting from one minute before end of learning.",
)
_RIDGE = Source(
    cite=_CEPEDA + "Discussion",
    url=_URL_CEPEDA,
    quote="In Figure 4, for example, the optimal gap for the 350-day RI is 23 days, which is just 7% of the RI.",
)
_SURFACE = Source(
    cite=_CEPEDA + "Discussion",
    url=_URL_CEPEDA,
    quote="recall = A(bt + 1)^−R, where A equals immediate recall performance (i.e., when test delay, t, is 0), R equals the rate of "
    "forgetting, and b is a temporal scaling parameter … A = p + (1 − p)e^−ag … R = 1 + c[ln(g + 1) − d]² … (The surface in Fig. 4 "
    "has the following parameter values: b = 0.011, p = 0.760, a = 0.017, c = 0.092, and d = 3.453.)",
)


def _figures(**setting: float) -> engine.Figures:
    return engine.figures(engine.Plan(**setting))


def _by_hand() -> float:
    """One day's gap, 70 days on: A = 0.76 + 0.24·e^−0.017, R = 1 + 0.092·(ln 2 − 3.453)², and 1.77 to the power −R."""
    return (0.76 + 0.24 * math.exp(-0.017)) * 1.77 ** -(1 + 0.092 * (math.log(2) - 3.453) ** 2)


def _met() -> float:
    """Where the two curves meet, by halving the days between the repeat and day 100."""

    def ahead(day: float) -> float:
        late = (0.76 + 0.24 * math.exp(-0.017 * 24)) * (1 + 0.011 * day) ** -(1 + 0.092 * (math.log(25) - 3.453) ** 2)
        return late - (1 + 0.011 * day) ** -(1 + 0.092 * 3.453**2)

    low, high = 0.0, 100.0
    for _ in range(80):
        middle = (low + high) / 2
        low, high = (low, middle) if ahead(middle) > 0 else (middle, high)
    return low


def _overtakes() -> float:
    day = _figures(gap_d=24.0, delay_d=7.0).overtakes_d
    return math.nan if day is None else day


CASES: tuple[Case, ...] = (
    Case(
        key="hour",
        unit="",
        expected=lambda: 0.467,
        measured=lambda: _figures(after_h=1.05).saved,
        # He gives a tenth of a per cent and worked by hand: 46.7 for 46.77.
        tolerance=0.002,
        sources=(_FORMULA, _TABLE, _WRITTEN),
        setting={"after_h": 1.05},
    ),
    Case(
        key="month",
        unit="",
        expected=lambda: 0.212,
        measured=lambda: _figures(after_h=744.0).saved,
        # The last digit he gives.
        tolerance=0.0025,
        sources=(_FORMULA, _TABLE),
        setting={"after_h": 744.0},
    ),
    Case(
        key="ridge",
        unit="d",
        expected=lambda: 23.0,
        measured=lambda: _figures(gap_d=23.0, delay_d=350.0).best_d,
        # The source gives whole days: one day.
        tolerance=1 / 23,
        sources=(_RIDGE, _SURFACE),
        setting={"gap_d": 23.0, "delay_d": 350.0},
    ),
    Case(
        key="by_hand",
        unit="",
        expected=_by_hand,
        measured=lambda: _figures(gap_d=1.0, delay_d=70.0).recall,
        tolerance=1e-9,
        sources=(_SURFACE,),
        derived=True,
        setting={"gap_d": 1.0, "delay_d": 70.0},
    ),
    Case(
        key="crossing",
        unit="d",
        expected=_met,
        measured=_overtakes,
        tolerance=1e-9,
        sources=(_SURFACE,),
        derived=True,
        setting={"gap_d": 24.0, "delay_d": 7.0},
    ),
    Case(
        key="half_gone",
        unit="d",
        # Without a gap A = 1: (0.011·t + 1)^R = 2.
        expected=lambda: (math.exp(math.log(2) / (1 + 0.092 * 3.453**2)) - 1) / 0.011,
        measured=lambda: _figures(gap_d=0.0, delay_d=36.0).half_none_d,
        tolerance=1e-9,
        sources=(_SURFACE,),
        derived=True,
        setting={"gap_d": 0.0, "delay_d": 36.0},
    ),
)
