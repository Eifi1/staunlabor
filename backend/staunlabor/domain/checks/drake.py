"""How many are calling out there, checked: Green Bank's lowest and highest guesses of 1961
against the products Wikipedia gives, 20 and 50 million; the ranges of Sandberg, Drexler and
Ord against what their random draws gave, 52 % below one, a median of 0.32 and a mean of
27 million; and the chance of N below one with life's rate known exactly, against another way
to add up six uniform numbers (derived).

Read on 2026-12-25: the preprint arXiv:1806.02404v1 in full, Wikipedia's "Drake equation" and
"Fermi paradox". Not read: Drake and Sobel's book, Wikipedia's source for the guesses of 1961.
The preprint's "nearly 38 %" for N below 10⁻¹⁰ is no case here: this engine gives 39.4 %, and
nothing in the preprint says where the difference comes from.

What is measured is what the page shows: :func:`civilizations` for the guesses, :func:`odds`
for the ranges, both held to the browser's port by ``simulate/cases``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import drake_equation as engine

_URL_WIKI = "https://en.wikipedia.org/wiki/Drake_equation"
_URL_PAPER = "https://arxiv.org/abs/1806.02404"
_CITE_PAPER = "A. Sandberg, E. Drexler, T. Ord, “Dissolving the Fermi Paradox” (preprint, 2018), arXiv:1806.02404v1"

_GUESSES = Source(
    cite="Wikipedia, “Drake equation”, §Original estimates",
    url=_URL_WIKI,
    quote="R∗ = 1 yr⁻¹ (1 star formed per year, on the average over the life of the galaxy; this was regarded as "
    "conservative); fp = 0.2 to 0.5 (one fifth to one half of all stars formed will have planets); ne = 1 to 5 (stars "
    "with planets will have between 1 and 5 planets capable of developing life); fl = 1 (100% of these planets will "
    "develop life); fi = 1 (100% of which will develop intelligent life); fc = 0.1 to 0.2 (10–20% of which will be able "
    "to communicate); L = somewhere between 1000 and 100,000,000 years",
)
_PRODUCTS = Source(
    cite="Wikipedia, “Drake equation”, §Original estimates",
    url=_URL_WIKI,
    quote="Inserting the above minimum numbers into the equation gives a minimum N of 20 (see: Range of results). "
    "Inserting the maximum numbers gives a maximum of 50,000,000.",
)
_TABLE = Source(
    cite=f"{_CITE_PAPER}, table 1",
    url=_URL_PAPER,
    quote="R∗ log-uniform from 1 to 100. fp log-uniform from 0.1 to 1. ne log-uniform from 0.1 to 1. fl log-normal "
    "rate, described in previous section. fi log-uniform from 0.001 to 1. fc log-uniform from 0.01 to 1. L log-uniform "
    "from 100 to 10,000,000,000.",
)
_LIFE = Source(
    cite=f"{_CITE_PAPER}, §3.1.1",
    url=_URL_PAPER,
    quote="We represent the current scientific uncertainty over the rate of abiogenesis per lifetime of a habitable "
    "planet with a log-normal, whose standard deviation is 50 orders of magnitude. … setting the median to the high rate "
    "of 1 abiogenesis event per planet. From this fl is calculated as fl = 1 − e^(−λVt) (giving fl mean 0.5 and median "
    "0.63).",
)
_RESULTS = Source(
    cite=f"{_CITE_PAPER}, §3.2",
    url=_URL_PAPER,
    quote="The mean for N is very optimistic, at 27 million, but the median is now only 0.32 – less than one "
    "civilization per galaxy like our own. The probability of N < 1 is now 52 % (up from 30 % with literature "
    "resampling).",
)

#: Green Bank's guesses, written out again by hand.
_LOW = (1.0, 0.2, 1.0, 1.0, 1.0, 0.1, 1e3)
_HIGH = (1.0, 0.5, 5.0, 1.0, 1.0, 0.2, 1e8)
_NAMES = ("rate", "planets", "habitable", "life", "mind", "signal", "years")
#: Table 1's widths in powers of ten without life, and the middle of their sum:
#: 1 − 0.5 − 0.5 − 1.5 − 1 + 6.
_WIDTHS = (2, 1, 1, 3, 2, 8)
_MIDDLE = 3.5


def _guesses(values: tuple[float, ...]) -> dict[str, float | str]:
    return {"mode": "guess", **dict(zip(_NAMES, values, strict=True))}


def _ranges(spread: float) -> dict[str, float | str]:
    return {"mode": "draw", "spread": spread, "draws": 1000.0}


def _below_one_by_waves() -> float:
    """The chance that six uniform numbers about ``_MIDDLE`` add up to less than ``−lg(1 − 1/e)``,
    from the sum's characteristic function, a product of ``sin(wu/2)/(wu/2)``:
    ``P = 1/2 + (1/π)·∫₀^∞ ∏ … · sin(u·x)/u du``, by the midpoint rule to u = 200, beyond which
    less than 10⁻¹⁴ is left."""
    x = -math.log10(1 - math.exp(-1)) - _MIDDLE
    step = 0.001
    total = 0.0
    for k in range(200_000):
        u = (k + 0.5) * step
        waves = math.prod(math.sin(w * u / 2) / (w * u / 2) for w in _WIDTHS)
        total += waves * math.sin(u * x) / u
    return 0.5 + total * step / math.pi


CASES: tuple[Case, ...] = (
    Case(
        key="low",
        unit="",
        # 1 · 0.2 · 1 · 1 · 1 · 0.1 · 1000 = 20.
        expected=lambda: 20.0,
        measured=lambda: engine.civilizations(engine.Guess()),
        # A product of seven: rounding only.
        tolerance=1e-12,
        sources=(_GUESSES, _PRODUCTS),
        setting=_guesses(_LOW),
    ),
    Case(
        key="high",
        unit="",
        # 1 · 0.5 · 5 · 1 · 1 · 0.2 · 10⁸ = 50 million.
        expected=lambda: 5e7,
        measured=lambda: engine.civilizations(engine.Guess(*_HIGH)),
        tolerance=1e-12,
        sources=(_GUESSES, _PRODUCTS),
        setting=_guesses(_HIGH),
    ),
    Case(
        key="alone",
        unit="",
        expected=lambda: 0.52,
        measured=lambda: engine.odds(50.0).below_one,
        # The source rounds to a hundredth: half of one is 1 % of 0.52.
        tolerance=0.01,
        sources=(_RESULTS, _TABLE, _LIFE),
        setting=_ranges(50.0),
    ),
    Case(
        key="median",
        unit="",
        expected=lambda: 0.32,
        measured=lambda: engine.odds(50.0).median,
        # The source rounds to a hundredth: half of one is 1.6 % of 0.32.
        tolerance=0.016,
        sources=(_RESULTS, _TABLE, _LIFE),
        setting=_ranges(50.0),
    ),
    Case(
        key="mean",
        unit="",
        expected=lambda: 27e6,
        measured=lambda: engine.odds(50.0).mean,
        # The source rounds to a million (2 %), and its mean is of random draws, led by the few largest.
        tolerance=0.04,
        sources=(_RESULTS, _TABLE, _LIFE),
        setting=_ranges(50.0),
    ),
    Case(
        key="known_life",
        unit="",
        expected=_below_one_by_waves,
        measured=lambda: engine.odds(0.0).below_one,
        # The midpoint rule at steps of 0.001 against the closed form.
        tolerance=1e-6,
        sources=(_TABLE, _LIFE),
        derived=True,
        setting=_ranges(0.0),
    ),
)
