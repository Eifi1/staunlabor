"""The hundred-year flood, checked: 26 % in thirty years and two floods or more in a century (Wikipedia, "100-year flood", "Return
period"), the 100- and the 300-year flow of the Rhine at Basel (the Swiss Federal Office for the Environment's station report), how
rare the flow still is after a hundred years of drift, and one reading off a measured record (Wikipedia, "Gumbel distribution").
"""

from __future__ import annotations

import math
import statistics

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import return_period as engine

_FLOOD = "https://en.wikipedia.org/wiki/100-year_flood"
_BASEL = Source(
    cite="Bundesamt für Umwelt BAFU, Hochwasserstatistik, Stationsbericht Rhein – Basel, 7. November 2017, §2.1.1.a",
    url="https://www.hydrodaten.admin.ch/documents/Hochwasserstatistikberichte/2289_hq_Bericht.pdf",
    quote="146 2583.24 586.87 -0.0525 … HQ100 4474 4982 5489 … HQ300 4751 5475 6199",
)
_TREND = Source(
    cite="Bundesamt für Umwelt BAFU, Hochwasserstatistik, Stationsbericht Rhein – Basel, 7. November 2017, §2.1.1.b",
    url="https://www.hydrodaten.admin.ch/documents/Hochwasserstatistikberichte/2289_hq_Bericht.pdf",
    quote="mul Linearer Trend von µ µ = a1 + a2 ∗ t, σ, κ … 146 2345.99 3.57 608.44 -0.0437",
)
_QUANTILE = Source(
    cite="Wikipedia, “Generalized extreme value distribution”",
    url="https://en.wikipedia.org/wiki/Generalized_extreme_value_distribution",
    quote="Since the cumulative distribution function is invertible, the quantile function for the GEV distribution has an explicit "
    "expression, namely Q(p; μ, σ, ξ) = μ + σ/ξ ((−ln p)^(−ξ) − 1)",
)
_START = {"period": 100, "years": 30, "drift": 0.0, "measured": 21}


def _last_period() -> float:
    """By hand: the house's height less 99 years of drift, put into the river's distribution."""
    place, scale, shape = 2583.24, 586.87, -0.0525
    height = place + scale / shape * (math.log(100 / 99) ** -shape - 1)
    room = 1 + shape * (height - 99 * 3.57 - place) / scale
    return 1 / (1 - math.exp(-(room ** (-1 / shape))))


def _reading() -> float:
    """By hand: ``mean + k·s`` with ``k = −(√6/π)·(γ + ln ln(100/99))``, 3.137."""
    flows = engine.record(engine.Setup()).flows
    k = -math.sqrt(6) / math.pi * (0.5772156649 + math.log(math.log(100 / 99)))
    return statistics.mean(flows) + k * statistics.stdev(flows)


CASES: tuple[Case, ...] = (
    Case(
        key="thirty",
        unit="%",
        expected=lambda: 100 * (1 - 0.99**30),
        measured=lambda: 100 * (1 - engine.outlook(engine.Setup()).never),
        tolerance=1e-9,
        sources=(
            Source(
                cite="Wikipedia, “100-year flood”, §Risk",
                url=_FLOOD,
                quote="The 1% chance per year accumulates to 10% chance per decade, 26% chance during a 30-year mortgage, and 55% chance "
                "during an 80-year human lifetime.",
            ),
            Source(
                cite="Wikipedia, “Return period”, §Risk analysis",
                url="https://en.wikipedia.org/wiki/Return_period",
                quote="R = 1 − (1 − 1/T)ⁿ … n is the expected life of the structure.",
            ),
        ),
        setting=_START,
    ),
    Case(
        key="twice",
        unit="%",
        expected=lambda: 100 * (1 - 0.99**100 - 100 * 0.01 * 0.99**99),
        measured=lambda: 100 * engine.outlook(engine.Setup(years=100)).more,
        tolerance=1e-9,
        sources=(
            Source(
                cite="Wikipedia, “100-year flood”, §Risk",
                url=_FLOOD,
                quote="In any particular 100 years at one spot, there is a 37% chance that no 100-year flood happens, 37% chance that exactly "
                "one happens, and 26% chance that two or more happen.",
            ),
        ),
        setting={**_START, "years": 100},
    ),
    Case(
        key="basel_100",
        unit="m³/s",
        # The report rounds to whole m³/s, and its three numbers to two and four places.
        expected=lambda: 4982.0,
        measured=lambda: engine.outlook(engine.Setup()).level,
        tolerance=2e-4,
        sources=(_BASEL, _QUANTILE),
        setting=_START,
    ),
    Case(
        key="basel_300",
        unit="m³/s",
        expected=lambda: 5475.0,
        measured=lambda: engine.outlook(engine.Setup(period=300)).level,
        tolerance=2e-4,
        sources=(_BASEL, _QUANTILE),
        setting={**_START, "period": 300},
    ),
    Case(
        key="drift",
        unit="a",
        expected=_last_period,
        measured=lambda: engine.outlook(engine.Setup(years=100, drift=3.57)).last_period,
        tolerance=1e-9,
        sources=(_BASEL, _TREND, _QUANTILE),
        setting={**_START, "years": 100, "drift": 3.57},
        derived=True,
    ),
    Case(
        key="reading",
        unit="m³/s",
        expected=_reading,
        measured=lambda: engine.record(engine.Setup()).estimate,
        tolerance=1e-9,
        sources=(
            Source(
                cite="Wikipedia, “Gumbel distribution”",
                url="https://en.wikipedia.org/wiki/Gumbel_distribution",
                quote="The standard deviation σ is βπ/√6 hence β = σ√6/π ≈ 0.78σ. … Q(p) = μ − β ln(−ln(p))",
            ),
        ),
        setting=_START,
        derived=True,
    ),
)
