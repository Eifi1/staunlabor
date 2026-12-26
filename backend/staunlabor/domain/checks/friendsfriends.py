"""Friends' friends, checked against S. L. Feld's paper of 1991: his eight girls, counted three ways; a star of ten; his six people among
whom most have more friends than their friends; and the 146 girls of his figure 3, as many as it shows with 1 to 7 friends.

What is measured is the engine's :func:`compare` and :func:`tally`, which the browser port (``simulate/friendsfriends.ts``) is held to.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import friendship_paradox as engine

_FELD = (
    "S. L. Feld, “Why Your Friends Have More Friends Than You Do”, American Journal of Sociology 96, 1464–1477 (1991)"
)
_URL = "https://doi.org/10.1086/229693"


def _feld(where: str, quote: str) -> tuple[Source, ...]:
    return (Source(cite=f"{_FELD}, {where}", url=_URL, quote=quote),)


def _means(net: str) -> engine.Means:
    return engine.compare(engine.lists(engine.circle(engine.Setup(net=net)), engine.PEOPLE[net]))


CASES: tuple[Case, ...] = (
    Case(
        key="listed",
        unit="",
        expected=lambda: 60 / 20,
        measured=lambda: _means("eight").listed,
        tolerance=1e-9,
        sources=_feld(
            "p. 1468",
            "There are a total of 20 friends (obviously counting some of the eight girls more than once) having a total of 60 friends, "
            "with a mean of 3.0 friends per friend.",
        ),
        setting={"net": "eight"},
    ),
    Case(
        key="each",
        unit="",
        # The paper rounds each girl's mean (3.3 for 10/3) and then the mean of them; exactly 2.9896.
        expected=lambda: 2.99,
        measured=lambda: _means("eight").each,
        tolerance=0.001,
        sources=_feld(
            "p. 1471",
            "At the same time, each girl has a mean among her friends, and the means for all the girls have a mean of 2.99.",
        ),
        setting={"net": "eight"},
    ),
    Case(
        key="fewer",
        unit="",
        expected=lambda: 5,
        measured=lambda: _means("eight").fewer,
        tolerance=1e-9,
        sources=_feld(
            "p. 1465",
            "Of the eight girls, five (Betty, Jane, Pam, Dale, and Tina) have fewer friends than the average among their friends, while "
            "only two (Sue and Alice) have more friends than the average among their friends; one (Carol) has as many as the average "
            "among her friends.",
        ),
        setting={"net": "eight"},
    ),
    Case(
        key="star",
        unit="",
        expected=lambda: 8.2,
        measured=lambda: _means("star").each,
        tolerance=1e-9,
        sources=_feld(
            "note 7",
            "For example, in the case of 10 individuals (1 hub and 9 spokes), the mean number of friends of individuals is 1.8 with a "
            "variance of 5.76, the mean number of friends' friends is 5, and the mean individual mean number of friends' friends is 8.2.",
        ),
        setting={"net": "star"},
    ),
    Case(
        key="exception",
        unit="",
        expected=lambda: 4,
        measured=lambda: _means("six").more,
        tolerance=1e-9,
        sources=_feld(
            "figure 5",
            "A and B each have fewer friends (2) than the mean of their friends (3); but C, D, E and F each have more friends (3) than "
            "the mean of their friends (2.67).",
        ),
        setting={"net": "six"},
    ),
    Case(
        key="marketville",
        unit="",
        # 1302/388 = 3.356, which the paper rounds to 3.4: 2 % allowed.
        expected=lambda: 3.4,
        measured=lambda: engine.tally(engine.MARKETVILLE)[1],
        tolerance=0.02,
        sources=_feld(
            "figure 3",
            "(a) Distribution of numbers of friends for Marketville girls; (b) distribution of number of friends' friends for "
            "Marketville girls. … a) The mean is 2.7. … b) The mean is 3.4",
        ),
        setting={},
    ),
)
