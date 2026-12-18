"""The birthday paradox, checked: 23 people against the 0.507297 Wikipedia
works out for them; the people at the first match, on average, against
``1 + Q(365)`` = 24.61659; your own birthday against the 253 others it needs;
three on one day against the 88 Diaconis & Mosteller give from McKinney and
Levin; real births, as the page counts them, against Wikipedia's "23, as in
the theoretical uniform distribution" (derived: the source does not use these
data); and the page's thousand rooms against the same mean, held to three of
their standard errors.

The plan's references were written from memory. Feller's *Probability Theory*
was not read; Diaconis & Mosteller's paper was (the PDF on David Aldous's
course page at Berkeley, cited by its DOI); Cortina Borja & Haigh (2007) could
not be fetched and is quoted only as Wikipedia cites it. No source with every
day's births in Switzerland was found, so the page counts the United States'
from 2000 to 2014.

The expected values are the sources' formulas worked here in exact fractions,
or the whole numbers they state; the measured side is the engine: the chances
built day by day, the even-odds count found from them, and the seeded rooms.
"""

from __future__ import annotations

from fractions import Fraction

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import birthday as engine

_WIKI = "https://en.wikipedia.org/wiki/Birthday_problem"
_DM = "P. Diaconis and F. Mosteller, “Methods for Studying Coincidences”, J. Amer. Statist. Assoc. 84 (1989) 853–861"
_DM_URL = "https://doi.org/10.1080/01621459.1989.10478847"

_TWENTY_THREE = Source(
    cite="Wikipedia, “Birthday problem”, §Calculating the probability",
    url=_WIKI,
    quote="When k = 23, the two counts are given by V_nr = 365 · 364 · 363 · ⋯ · (365 − 22) = 365!/(365 − 23)! and "
    "V_t = 365 · 365 · 365 · ⋯ · 365 = 365^23, their ratio is P(A) = V_nr/V_t ≈ 0.492703, and so P(B) = 1 − P(A) ≈ "
    "1 − 0.492703 = 0.507297 (50.7297%).",
)
_PRODUCT = Source(
    cite=f"{_DM}, §7.1, Problem 1",
    url=_DM_URL,
    quote="Problem 1: The Standard Birthday Problem. Suppose N balls are dropped at random into c categories, N ≤ c. "
    "The chance of no match (no more than one ball) in any of the categories is ∏_{i=1}^{N−1} (1 − i/c). (7.1) […] "
    "Thus, if c = 365, N = 22.9 or 23 for a 50% chance and about 48 for a 95% chance.",
)
_MEAN = Source(
    cite="Wikipedia, “Birthday problem”, §Average number of people to get at least one shared birthday",
    url=_WIKI,
    quote="It may be shown that if one samples uniformly, with replacement, from a population of size M, the number "
    "of trials required for the first repeated sampling of some individual has expected value n̄ = 1 + Q(M), where "
    "Q(M) = Σ_{k=1}^{M} M!/((M − k)! M^k). […] With M = 365 days in a year, the average number of people required "
    "to find a pair with the same birthday is n̄ = 1 + Q(M) ≈ 24.61659, somewhat more than 23, the number required "
    "for a 50% chance.",
)
_YOURS = Source(
    cite="Wikipedia, “Birthday problem”, §Same birthday as you",
    url=_WIKI,
    quote="By contrast, the probability q(n) that at least one other person in a room of n other people has the "
    "same birthday as a particular person (for example, you) is given by q(n) = 1 − ((365 − 1)/365)^n […] For a "
    "greater than 50% chance that at least one other person in a roomful of n people has the same birthday as you, "
    "n would need to be at least 253.",
)
_THREE_DM = Source(
    cite=f"{_DM}, §7.1, Problem 3, and Table 3 (Bruce Levin)",
    url=_DM_URL,
    quote="Problem 3: Multiple Events. […] What is the least number of people required to ensure that the "
    "probability exceeds 1/2 that k or more of them have the same birthday? McKinney (1966) found, for k = 3, that "
    "88 people are required. For k = 4, we require 187. […] Table 3. Number N Required to Have Probability Greater "
    "Than 1/2 of k or More Matches With 365 Categories (Bruce Levin): k 2 3 4 5 …, N 23 88 187 313 …",
)
_THREE_WIKI = Source(
    cite="Wikipedia, “Birthday problem”, §More than two people sharing a birthday",
    url=_WIKI,
    quote="It is possible to extend the problem to ask how many people in a group are necessary for there to be a "
    "greater than 50% probability that at least 3, 4, 5, etc. of the group share the same birthday. The first few "
    "values are as follows: >50% probability of 3 people sharing a birthday - 88 people; >50% probability of 4 "
    "people sharing a birthday - 187 people",
)
_UNEVEN = Source(
    cite="Wikipedia, “Birthday problem”, §Calculating the probability, citing D. Bloom, Amer. Math. Monthly 80 "
    "(1973) 1141–1142, and M. Cortina Borja and J. Haigh, Significance 4 (2007) 124–127",
    url=_WIKI,
    quote="For independent birthdays, a uniform distribution of birthdays minimizes the probability of two people "
    "in a group having the same birthday. Any unevenness increases the likelihood of two people sharing a birthday. "
    "However, real-world birthdays are not sufficiently uneven to make much change: the real-world group size "
    "necessary to have a greater than 50% chance of a shared birthday is 23, as in the theoretical uniform "
    "distribution.",
)
_US_DATA = Source(
    cite="FiveThirtyEight, data/births, README (the data CC BY 4.0)",
    url="https://github.com/fivethirtyeight/data/tree/master/births",
    quote="`US_births_2000-2014_SSA.csv` contains U.S. births data for the years 2000 to 2014, as provided by the "
    "Social Security Administration. […] `births` | Number of births",
)

#: The days of the year, written out again from the sources, not taken from the engine.
_DAYS = 365
#: The page's people for even odds, Diaconis & Mosteller's three, and the others for yours.
_PEOPLE = 23
_THREE = 88
_YOURS_OTHERS = 253
#: The rooms run at a press, from the page's first seed.
_ROOMS = 1000


def _distinct(n: int) -> Fraction:
    """Diaconis & Mosteller's ``∏_{i=1}^{N−1} (1 − i/c)``, exactly."""
    out = Fraction(1)
    for i in range(1, n):
        out *= Fraction(_DAYS - i, _DAYS)
    return out


def _mean_by_hand() -> Fraction:
    """Wikipedia's ``1 + Q(M)``, ``Q(M) = Σ_{k=1}^{M} M!/((M − k)!·M^k)``, its
    terms each from the last: ``M!/((M − k)!·M^k) = ∏_{i=0}^{k−1} (M − i)/M``."""
    total = Fraction(1)
    term = Fraction(1)
    for k in range(1, _DAYS + 1):
        term *= Fraction(_DAYS - k + 1, _DAYS)
        total += term
    return total


def _yours_by_hand() -> int:
    """The fewest others ``n`` with ``1 − (364/365)^n`` above one half, in
    fractions."""
    n, missed = 0, Fraction(1)
    while 1 - missed <= Fraction(1, 2):
        n += 1
        missed *= Fraction(_DAYS - 1, _DAYS)
    return n


def _rooms_mean() -> float:
    found = engine.rooms("pair", "even", engine.EXHIBIT_SEED, _ROOMS)
    return sum(n for n in found if n is not None) / len(found)


def _setting(variant: str, births: str, people: int, **more: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: what counts as a match, how birthdays
    fall, the people in the room, the page's first room and, for the rooms'
    case, how many rooms."""
    return {
        "variant": variant,
        "births": births,
        "people": float(people),
        "seed": float(engine.EXHIBIT_SEED),
        **more,
    }


CASES: tuple[Case, ...] = (
    Case(
        key="even_odds",
        unit="",
        # 1 − 365·364···343/365²³ = 1 − 0.492703 = 0.507297.
        expected=lambda: float(1 - _distinct(_PEOPLE)),
        measured=lambda: engine.chances("pair", "even", _PEOPLE)[_PEOPLE],
        # Fractions on one side, a sum of positive floats day by day on the
        # other: rounding only.
        tolerance=1e-12,
        sources=(_TWENTY_THREE, _PRODUCT),
        setting=_setting("pair", "even", _PEOPLE),
    ),
    Case(
        key="mean_first",
        unit="",
        # 1 + Q(365) = 24.61659.
        expected=lambda: float(_mean_by_hand()),
        measured=lambda: engine.mean_first("pair", "even"),
        # As above: 366 sums of positive floats against fractions.
        tolerance=1e-12,
        sources=(_MEAN,),
        setting=_setting("pair", "even", 0),
    ),
    Case(
        key="yours",
        unit="",
        # (364/365)^252 = 0.5009 is above a half, (364/365)^253 = 0.4995 below.
        expected=lambda: float(_yours_by_hand()),
        measured=lambda: float(engine.even_odds("you", "even")),
        # Whole numbers: one more or fewer would miss by 0.4 %.
        tolerance=1e-12,
        sources=(_YOURS,),
        setting=_setting("you", "even", _YOURS_OTHERS),
    ),
    Case(
        key="three",
        unit="",
        expected=lambda: float(_THREE),
        measured=lambda: float(engine.even_odds("triple", "even")),
        # As above: 87 or 89 would miss by more than 1 %.
        tolerance=1e-12,
        sources=(_THREE_DM, _THREE_WIKI),
        setting=_setting("triple", "even", _THREE),
    ),
    Case(
        key="real_births",
        unit="",
        expected=lambda: float(_PEOPLE),
        measured=lambda: float(engine.even_odds("pair", "real")),
        # As above.
        tolerance=1e-12,
        sources=(_UNEVEN, _US_DATA),
        derived=True,
        setting=_setting("pair", "real", _PEOPLE),
    ),
    Case(
        key="rooms",
        unit="",
        expected=lambda: float(_mean_by_hand()),
        measured=_rooms_mean,
        # The first match spreads with a standard deviation of 12.19 people, so
        # the mean of a thousand rooms with 0.39: three of those are 4.7 % of
        # 24.62, and five per cent allows them.
        tolerance=0.05,
        sources=(_MEAN,),
        setting=_setting("pair", "even", 0, rooms=float(_ROOMS)),
    ),
)
