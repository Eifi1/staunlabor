"""Chance's clumps, checked: Clarke's squares of London and his test, as Shaw and Shaw print them; Poisson's law at three a
week, against Wikipedia's call centre; and derived: the weeks with three accidents and more, the year with one accident in
every week, and the year of twelve in which two share a week.

The random draws are held to nothing outside: the unit test compares them with the law. The page draws the browser port
(``simulate/poissonrain.ts``), held to this engine by ``simulate/cases``. The expected values are worked from the sources'
numbers and formulas, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import poisson_process as engine

_SHAW = 'L. P. Shaw, L. F. Shaw, "The flying bomb and the actuary", Significance 16(5), 12 (2019), the authors\' copy at Oxford'
_SHAW_URL = "https://ora.ox.ac.uk/objects/uuid:956eb915-04d6-48fe-b602-0ce26dd24321"
_TABLE = Source(
    cite=f"{_SHAW}, table 1",
    url=_SHAW_URL,
    quote="Number of V-1s in square (k) … Expected number of squares (Poisson) … Observed number of squares … 0 226.74 229",
)
_TEST = Source(
    cite=f"{_SHAW}, A textbook example",
    url=_SHAW_URL,
    quote="Clarke’s test value is large (p=0.88), so this tells us that the observed data fit the Poisson distribution "
    "very well.",
)
_WIKI = "https://en.wikipedia.org/wiki/Poisson_distribution"
_LAW = Source(
    cite='Wikipedia, "Poisson distribution", introduction',
    url=_WIKI,
    quote="Under a Poisson distribution with the expectation of λ events in a given interval, the probability of k events "
    "in the same interval is: λ^k e^(−λ) / k!.",
)
_CALLS = Source(
    cite='Wikipedia, "Poisson distribution", introduction',
    url=_WIKI,
    quote="For instance, consider a call center which receives an average of λ = 3 calls per minute at all times of day. … "
    "Receiving k = 1 to 4 calls then has a probability of about 0.77, while receiving 0 or at least 5 calls has a "
    "probability of about 0.23.",
)
_BIRTHDAY = Source(
    cite='Wikipedia, "Birthday problem", Calculating the probability',
    url="https://en.wikipedia.org/wiki/Birthday_problem",
    quote="The event that all 23 people have different birthdays is the same as the event that person 2 does not have the "
    "same birthday as person 1, and that person 3 does not have the same birthday as either person 1 or person 2, and so on, "
    "and finally that person 23 does not have the same birthday as any of persons 1 through 22.",
)


def _figures(accidents: int, way: str = "chance") -> engine.YearFigures:
    setup = engine.Setup(accidents=accidents, way=way)
    return engine.figures(setup, engine.year(setup), engine.WEEKS)


def _setting(accidents: int, way: str = "chance") -> dict[str, float | str]:
    return {"accidents": accidents, "way": way, "seed": engine.Setup().seed}


def _apart(accidents: int) -> float:
    """The chance that no two of the accidents share a week: the second has 51 weeks left, the third 50 …"""
    return math.prod((52 - i) / 52 for i in range(accidents))


CASES: tuple[Case, ...] = (
    Case(
        key="squares",
        unit="",
        expected=lambda: 226.74,
        measured=lambda: engine.london().expected[0],
        # The paper gives two decimals.
        tolerance=3e-5,
        sources=(_TABLE,),
        # Nothing to set: the squares are 1944's, in the chart of the trick.
        setting={},
    ),
    Case(
        key="fit",
        unit="",
        expected=lambda: 0.88,
        measured=lambda: engine.london().share,
        # The paper gives two digits.
        tolerance=6e-3,
        sources=(_TEST, _TABLE),
        setting={},
    ),
    Case(
        key="calls",
        unit="",
        expected=lambda: 0.77,
        measured=lambda: sum(_figures(156).expected[1:5]) / engine.WEEKS,
        # The article gives two digits.
        tolerance=7e-3,
        sources=(_CALLS,),
        setting=_setting(156),
    ),
    Case(
        key="triples",
        unit="",
        expected=lambda: 52 * (1 - 2.5 / math.e),
        measured=lambda: _figures(52).expected_triples,
        tolerance=1e-9,
        sources=(_LAW,),
        derived=True,
        setting=_setting(52),
    ),
    Case(
        key="even",
        unit="",
        expected=lambda: math.factorial(52) / 52**52,
        measured=lambda: engine.no_more_than(52, 1),
        tolerance=1e-9,
        sources=(_BIRTHDAY,),
        derived=True,
        setting=_setting(52, "spread"),
    ),
    Case(
        key="pair",
        unit="",
        expected=lambda: 1 - _apart(12),
        measured=lambda: _figures(12).share,
        tolerance=1e-9,
        sources=(_BIRTHDAY,),
        derived=True,
        setting=_setting(12),
    ),
)
