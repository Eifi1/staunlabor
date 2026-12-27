"""The poll, checked by hand: the margin of error as Wikipedia works it out, the sample for one point, the correction for a sample that is
a good part of its country, a town beside a country, 95 polls of 100, and what the two million ballots of 1936 were worth.

What is measured is the engine's (``poll_margin.py``), which the browser port (``simulate/polling.ts``) is held to.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import poll_margin as engine

_MARGIN = "https://en.wikipedia.org/wiki/Margin_of_error"
_FINITE = Source(
    cite="Wikipedia, “Margin of error”",
    url=_MARGIN,
    quote="if poll P were conducted over 24% of, say, an electorate of 300,000 voters, MOE₉₅(0.5) = z₀.₉₅σ ≈ 0.98/√72,000 = ±0.4%; "
    "MOE₉₅,FPC(0.5) = z₀.₉₅σ√((N−n)/(N−1)) ≈ 0.98/√72,000 · √((300,000−72,000)/(300,000−1)) = ±0.3%",
)

#: The election of 1936 and the Digest's ballots, Roosevelt and Landon alone (the sources stand in the case ``digest``).
ROOSEVELT, LANDON = 27_747_636, 16_679_543
BALLOTS_ROOSEVELT, BALLOTS_LANDON = 972_897, 1_293_669
_VOTED, _BALLOTS = ROOSEVELT + LANDON, BALLOTS_ROOSEVELT + BALLOTS_LANDON
_TOWN, _ASKED, _COUNTRY = 20_000, 1000, 8_000_000
_POLLS = 10_000


def _worth_1936() -> float:
    """By hand: ``p(1 − p)/(p − q)²``."""
    won, found = ROOSEVELT / _VOTED, BALLOTS_ROOSEVELT / _BALLOTS
    return won * (1 - won) / (won - found) ** 2


CASES: tuple[Case, ...] = (
    Case(
        key="thousand",
        unit="%",
        # 0.98/√1013; the country is eight million, not endless, hence one part in ten thousand.
        expected=lambda: 98 / math.sqrt(1013),
        measured=lambda: 100 * engine.margin(0.5, 1013, _COUNTRY),
        tolerance=1e-4,
        sources=(
            Source(
                cite="Wikipedia, “Margin of error”",
                url=_MARGIN,
                quote="With p=0.5, n=1013: MOE₉₅(0.5) = z₀.₉₅σ ≈ z₀.₉₅√(σ²/n) = 1.96√(.25/n) = 0.98/√n = ±3.1%",
            ),
        ),
        setting={"share": 0.5, "people": _COUNTRY, "asked": 1013, "eager": 1.0},
    ),
    Case(
        key="ten_thousand",
        unit="%",
        # The source rounds 1.96 to 2 and says "around", hence 3 %.
        expected=lambda: 1.0,
        measured=lambda: 100 * engine.margin(0.5, 10_000, _COUNTRY),
        tolerance=0.03,
        sources=(
            Source(
                cite="Wikipedia, “Opinion poll”",
                url="https://en.wikipedia.org/wiki/Opinion_poll",
                quote="if a pollster wishes to reduce the margin of error to 1% they would need a sample of around 10,000 people.",
            ),
        ),
        setting={"share": 0.5, "people": _COUNTRY, "asked": 10_000, "eager": 1.0},
    ),
    Case(
        key="quarter",
        unit="%",
        # 98/√72 000 · √(228 000/299 999).
        expected=lambda: 98 / math.sqrt(72_000) * math.sqrt(228_000 / 299_999),
        measured=lambda: 100 * engine.margin(0.5, 72_000, 300_000),
        tolerance=1e-9,
        sources=(_FINITE,),
        setting={"share": 0.5, "people": 300_000, "asked": 72_000, "eager": 1.0},
    ),
    Case(
        key="town",
        unit="%",
        # √(19 000/19 999): the two margins' only difference, but for the country's own 0.006 %.
        expected=lambda: 100 * math.sqrt((_TOWN - _ASKED) / (_TOWN - 1)),
        measured=lambda: 100 * engine.margin(0.5, _ASKED, _TOWN) / engine.margin(0.5, _ASKED, _COUNTRY),
        tolerance=1e-4,
        sources=(
            Source(
                cite="Wikipedia, “Margin of error”",
                url=_MARGIN,
                quote="The margin of error for a particular sampling method is essentially the same regardless of whether the population "
                "of interest is the size of a school, city, state, or country, as long as the sampling fraction is small.",
            ),
            _FINITE,
        ),
        setting={"share": 0.5, "people": _TOWN, "asked": _ASKED, "eager": 1.0},
        derived=True,
    ),
    Case(
        key="cover",
        unit="%",
        # Ten thousand polls drawn scatter by 0.2 of 95, and heads are counted in whole numbers.
        expected=lambda: 95.0,
        measured=lambda: 100 * engine.gather(engine.Setup(), 0, _POLLS) / _POLLS,
        tolerance=0.01,
        sources=(
            Source(
                cite="Wikipedia, “Opinion poll”",
                url="https://en.wikipedia.org/wiki/Opinion_poll",
                quote="A 3% margin of error means that if the same procedure is used a large number of times, 95% of the time the true "
                "population average will be within the sample estimate plus or minus 3%.",
            ),
        ),
        setting={"share": 0.55, "people": _COUNTRY, "asked": _ASKED, "eager": 1.0},
    ),
    Case(
        key="digest",
        unit="",
        expected=_worth_1936,
        # The eagerness is chosen so that the ballots come out as they did; it and the share are rounded, hence 0.1 %.
        measured=lambda: engine.outlook(engine.Setup(0.6246, _VOTED, _BALLOTS, 2.314)).worth,
        tolerance=0.001,
        sources=(
            Source(
                cite="S. L. Lohr, J. M. Brick, “Roosevelt Predicted to Win: Revisiting the 1936 Literary Digest Poll”, Statistics, "
                "Politics and Policy 8, 65–84 (2017), its reference Literary Digest (1936c)",
                url="https://doi.org/10.1515/spp-2016-0006",
                quote="“Landon, 1,293,669; Roosevelt, 972,897: Final Returns in ‘The Digest’s’ Poll of Ten Million Voters,”",
            ),
            Source(
                cite="Wikipedia, “1936 United States presidential election”",
                url="https://en.wikipedia.org/wiki/1936_United_States_presidential_election",
                quote="Popular vote 27,747,636 16,679,543",
            ),
        ),
        setting={"share": 0.6246, "people": _VOTED, "asked": _BALLOTS, "eager": 2.314},
        derived=True,
    ),
)
