"""The moth that turned black (the page ``moth``): the dark form of the peppered moth
(*Biston betularia*) around Manchester, from rare to almost all within some fifty
generations of sooty air, and back again once the air was clean.

**The model** is Haldane's of 1924 as Cook and Turner write it (2020): one gene in two
versions, a dark one and a pale one, two copies a moth, one generation a year. One dark
copy makes the whole moth dark, so a pale copy beside it is not seen. ``q`` is the
share of the dark version among all copies, ``p = 1 - q`` the pale one's.

* **Selection** (:func:`selected`): for every young one a pale moth raises, a dark one
  raises ``w``: more than one while the bark is black, less than one when it is clean.
  Then ``q' = w q / (w + (1 - w) p²)``. The birds tell dark from pale, not one copy
  from two: that is all the page's trick is about.
* **Newcomers** (:func:`next_year`): each year a share ``m`` of the moths comes from
  country that never was sooty, all of them pale there. In sooty air they hold the pale
  form at :func:`pale_floor`, ``m w/(w - 1)``; without them it all but disappears, and in
  clean air it takes more than two centuries to come back.
* The air clears in one year (:attr:`Place.clears`); in truth it took many.
* :func:`race` is the trick: one dark copy in a thousand, seen in every moth that
  carries it, or, were it recessive, only in those with two.

**What was counted.** :data:`CALDY` holds the 18 255 moths trapped by C. A. and
F. M. M. Clarke at Caldy Common near Liverpool from 1959 to 1998, dark ones and all
others (Grant and Clarke 1999, Table 1, June and July added); :func:`misfit` is how far a
place's years lie off them. Three of the page's settings (the newcomers, the year the
air clears, the disadvantage after it) are chosen to lie close to these counts: the
agreement shows that the model can tell the story, not that it foretold it.

Left out: the in-between form *insularia* (the counts put it with the pale ones), chance,
which rules while a form is a handful of animals, the way soot and birds differ from
wood to wood, newcomers that are dark, and anything but the colour that may help or
harm a moth.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The first black one was caught alive in Manchester in this year; the page ends in the other.
FIRST_YEAR = 1848
LAST_YEAR = 2048
#: The share of dark moths at the start, the young of a dark one for a pale one's one in
#: sooty and in clean air, and the newcomers a year.
LEAST_START, MOST_START = 0.0001, 0.5
MOST_SOOTY = 3.0
LEAST_CLEAN = 0.5
MOST_NEWCOMERS = 0.1

#: Caldy Common, from :data:`CALDY_FIRST_YEAR` on, year by year: dark moths, all others.
CALDY_FIRST_YEAR = 1959
# fmt: off
CALDY = (
    (264, 19), (212, 13), (401, 30), (747, 55), (910, 85), (573, 62), (431, 47), (273, 26), (366, 31), (425, 52),
    (565, 45), (770, 78), (188, 19), (247, 29), (283, 35), (277, 36), (233, 36), (371, 75), (428, 62), (296, 59),
    (498, 134), (482, 155), (296, 111), (88, 34), (445, 244), (215, 137), (460, 400), (382, 423), (182, 262), (73, 106),
    (65, 154), (51, 103), (241, 692), (259, 861), (63, 211), (65, 283), (46, 215), (17, 184), (17, 221), (26, 200),
)
# fmt: on

#: The trick's gene: one copy in a thousand, and Haldane's advantage.
RACE_GENE = 0.001
RACE_ADVANTAGE = 1.5
RACE_YEARS = 3000


@dataclass(frozen=True)
class Place:
    #: The share of dark moths in 1848. Nobody counted; Haldane took one in a hundred.
    start: float = 0.01
    #: The young of a dark moth for every one of a pale moth's, while the bark is black …
    sooty: float = 1.5
    #: … and when it is clean.
    clean: float = 0.85
    #: The share of the moths that come from clean country each year, all pale.
    newcomers: float = 0.03
    #: The first year of clean air.
    clears: int = 1974

    def __post_init__(self) -> None:
        for value, low, high, words in (
            (self.start, LEAST_START, MOST_START, "at the start 0.0001 to 0.5 of the moths are dark"),
            (self.sooty, 1.0, MOST_SOOTY, "in sooty air a dark moth raises 1 to 3 times a pale one's young"),
            (self.clean, LEAST_CLEAN, 1.0, "in clean air a dark moth raises 0.5 to 1 times a pale one's young"),
            (self.newcomers, 0.0, MOST_NEWCOMERS, "0 to 0.1 of the moths are newcomers"),
            (self.clears, FIRST_YEAR, LAST_YEAR, f"the air clears between {FIRST_YEAR} and {LAST_YEAR}"),
        ):
            if not low <= value <= high:  # false for a NaN too
                raise ValueError(words)
        if self.clears != int(self.clears):
            raise ValueError("the air clears with a whole year")


@dataclass(frozen=True)
class MothFigures:
    #: The share of dark moths in the year, …
    dark: float
    #: … of the pale version among all copies of the gene, …
    pale_genes: float
    #: … and, of the dark moths, of those that carry a pale copy unseen.
    hidden: float
    #: By how much the share of dark moths changes until the next year.
    trend: float
    #: The largest share of dark moths from 1848 to 2048, …
    peak: float
    #: … the first year with half the moths dark, …
    half_year: int | None
    #: … and the first after it with fewer than half.
    back_year: int | None
    #: How far off the counts at Caldy Common the years lie (root of the mean square).
    misfit: float


def seen(dark_genes: float) -> float:
    """The share of dark moths: all but those with two pale copies."""
    pale = 1 - dark_genes
    return 1 - pale * pale


def hidden(dark_genes: float) -> float:
    """Of the dark moths, the share that carries a pale copy: ``2pq/(1 - p²)``."""
    pale = 1 - dark_genes
    return 2 * pale / (1 + pale)


def genes_of(dark: float) -> float:
    """The share of the dark version if ``dark`` of the moths are dark."""
    if not 0 <= dark <= 1:
        raise ValueError("a share is 0 to 1")
    return 1 - math.sqrt(1 - dark)


def selected(dark_genes: float, advantage: float) -> float:
    """The dark version's share among the young, if a dark moth raises ``advantage`` times a pale one's."""
    pale = 1 - dark_genes
    return advantage * dark_genes / (advantage + (1 - advantage) * pale * pale)


def next_year(dark_genes: float, advantage: float, newcomers: float) -> float:
    """The dark version's share a year on: selection, then the pale newcomers."""
    return (1 - newcomers) * selected(dark_genes, advantage)


def pale_floor(advantage: float, newcomers: float) -> float:
    """The share of pale moths that newcomers keep up in sooty air: ``m w/(w - 1)``, at most all."""
    if not advantage > 1:
        raise ValueError("the dark ones need an advantage")
    return min(1.0, newcomers * advantage / (advantage - 1))


def run(place: Place) -> tuple[float, ...]:
    """The dark version's share in every year from 1848 to 2048."""
    genes = [genes_of(place.start)]
    for year in range(FIRST_YEAR, LAST_YEAR):
        advantage = place.clean if year >= place.clears else place.sooty
        genes.append(next_year(genes[-1], advantage, place.newcomers))
    return tuple(genes)


def misfit(place: Place) -> float:
    """The root of the mean square distance between the place's shares and those counted at Caldy Common."""
    genes = run(place)
    first = CALDY_FIRST_YEAR - FIRST_YEAR
    squares = [(seen(genes[first + i]) - dark / (dark + pale)) ** 2 for i, (dark, pale) in enumerate(CALDY)]
    return math.sqrt(sum(squares) / len(squares))


def figures(place: Place, year: int) -> MothFigures:
    """The place in ``year``, and what is said of all its years."""
    if year != int(year) or not FIRST_YEAR <= year <= LAST_YEAR:
        raise ValueError(f"the years are {FIRST_YEAR} to {LAST_YEAR}, whole")
    genes = run(place)
    now = genes[int(year) - FIRST_YEAR]
    shares = [seen(g) for g in genes]
    half = next((i for i, share in enumerate(shares) if share >= 0.5), None)
    back = None if half is None else next((i for i, share in enumerate(shares) if i > half and share < 0.5), None)
    advantage = place.clean if year >= place.clears else place.sooty
    return MothFigures(
        dark=seen(now),
        pale_genes=1 - now,
        hidden=hidden(now),
        trend=seen(next_year(now, advantage, place.newcomers)) - seen(now),
        peak=max(shares),
        half_year=None if half is None else FIRST_YEAR + half,
        back_year=None if back is None else FIRST_YEAR + back,
        misfit=misfit(place),
    )


def race(recessive: bool) -> tuple[float, ...]:
    """The share of dark moths year by year from one dark copy in a thousand, all in sooty
    air and with no newcomers: ``recessive`` if it took two dark copies to make a dark moth."""
    genes, shares = RACE_GENE, []
    for _ in range(RACE_YEARS + 1):
        shares.append(genes * genes if recessive else seen(genes))
        # Were it recessive, the pale version would be the one that is always seen: the same
        # rule with the roles, and so the advantage, turned round.
        genes = 1 - selected(1 - genes, 1 / RACE_ADVANTAGE) if recessive else selected(genes, RACE_ADVANTAGE)
    return tuple(shares)
