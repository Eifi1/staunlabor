"""How many are there, if one saw five?, checked: the four numbers of Wikipedia's example; the five of the Guardian's column, whose
formula takes the one off a little differently; the largest number's expectation and the rule's spread for 500 taxis, by R. W.
Johnson's table; the mean of a thousand towns against the 500 there are; and the upper limit against Wikipedia's, which reckons
as if a taxi seen could be seen again.

What is measured is the engine's :func:`reading`, :func:`exact` and :func:`trial`, which the browser port
(``simulate/taxinumbers.ts``) is held to.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import serial_numbers as engine

_WIKI = "https://en.wikipedia.org/wiki/German_tank_problem"
_EXAMPLE = Source(
    cite="Wikipedia, “German tank problem”, §Example",
    url=_WIKI,
    quote="suppose that four tanks are captured and that they have the serial numbers 19, 40, 42 and 60. … N ≈ m + m/k − 1 = 74",
)
_INTERVAL = Source(
    cite="Wikipedia, “German tank problem”, §Confidence intervals",
    url=_WIKI,
    quote="for k = 5 this yields 0.05^(1/5) ≈ 0.55 and the interval [m, 1.82m]. … assuming in this section that draws are with "
    "replacement, to simplify computations; if draws are without replacement, this overstates the likelihood, and intervals will "
    "be overly conservative",
)
_GUARDIAN = Source(
    cite="G. Davies, “How a statistical formula won the war”, The Guardian, 20 July 2006",
    url="https://www.theguardian.com/world/2006/jul/20/secondworldwar.tvandradio",
    quote="Imagine that they had captured five tanks, with serial numbers 20, 31, 43, 78 and 92. … (M-1)(S+1)/S. In the example "
    "given, this translates to (92-1)(5+1)/5, which is equal to 109.2.",
)
_JOHNSON = "R. W. Johnson, “Estimating the Size of a Population”, Teaching Statistics 16 (2), 1994"
_JOHNSON_URL = (
    "https://web.archive.org/web/20140223104835/http://www.rsscse-edu.org.uk/tsj/wp-content/uploads/2011/03/johnson.pdf"
)
_LARGEST = Source(
    cite=f"{_JOHNSON}, §Theoretical results",
    url=_JOHNSON_URL,
    quote="to show E(N̂₄) = N it suffices to show, E(X₍ₙ₎) = n(N + 1)/(n + 1)",
)
_TABLE = Source(
    cite=f"{_JOHNSON}, table 1 (N̂₄ = (n + 1)/n · X₍ₙ₎ − 1)",
    url=_JOHNSON_URL,
    quote="Var(N̂ᵢ) … (1/n) (N − n)(N + 1)/(n + 2)",
)
_UNBIASED = Source(
    cite=f"{_JOHNSON}, §Theoretical results",
    url=_JOHNSON_URL,
    quote="each of the estimates is unbiased and, among the four, N̂₄ is the one with minimum variance.",
)

_PAGE = engine.Setup()

CASES: tuple[Case, ...] = (
    Case(
        key="four",
        unit="",
        # 60 + 60/4 − 1.
        expected=lambda: 74.0,
        measured=lambda: engine.reading([19, 40, 42, 60]).estimate,
        tolerance=1e-9,
        sources=(_EXAMPLE,),
        setting={"numbers": "19, 40, 42, 60"},
    ),
    Case(
        key="column",
        unit="",
        # 91 · 6/5 = 109.2; the page's 92 · 6/5 − 1 = 109.4.
        expected=lambda: (92 - 1) * (5 + 1) / 5,
        measured=lambda: engine.reading([20, 31, 43, 78, 92]).estimate,
        tolerance=0.003,
        sources=(_GUARDIAN,),
        setting={"numbers": "20, 31, 43, 78, 92"},
    ),
    Case(
        key="limit",
        unit="",
        # 92/0.05^(1/5) = 167.5; without seeing a taxi twice 165.
        expected=lambda: 92 / 0.05 ** (1 / 5),
        measured=lambda: float(engine.reading([20, 31, 43, 78, 92]).limit),
        tolerance=0.02,
        sources=(_INTERVAL,),
        setting={"numbers": "20, 31, 43, 78, 92"},
    ),
    Case(
        key="largest",
        unit="",
        # 5 · 501/6 = 417.5.
        expected=lambda: 5 * (500 + 1) / (5 + 1),
        measured=lambda: engine.exact(_PAGE.taxis, _PAGE.met)[0].mean,
        tolerance=1e-9,
        sources=(_LARGEST,),
        setting={"taxis": 500, "met": 5},
    ),
    Case(
        key="spread",
        unit="",
        # √(495 · 501/(5 · 7)) = 84.2.
        expected=lambda: math.sqrt((500 - 5) * (500 + 1) / (5 * (5 + 2))),
        measured=lambda: engine.exact(_PAGE.taxis, _PAGE.met)[3].miss,
        tolerance=1e-9,
        sources=(_TABLE,),
        setting={"taxis": 500, "met": 5},
    ),
    Case(
        key="thousand",
        unit="",
        # The mean of a thousand guesses strays by 84.2/√1000 = 2.7, half a per cent; three times that are allowed.
        expected=lambda: 500.0,
        measured=lambda: engine.trial(_PAGE.taxis, _PAGE.met, _PAGE.seed).rules[3].mean,
        tolerance=0.016,
        sources=(_UNBIASED,),
        setting={"taxis": 500, "met": 5},
    ),
)
