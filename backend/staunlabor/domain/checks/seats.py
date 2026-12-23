"""There are no half seats, checked: English Wikipedia's small example of the Alabama
paradox; Alabama itself, from the census of 1880; the same 230,000 votes shared out by
D'Hondt and by Sainte-Laguë; Zurich's 36 seats in the National Council of 2023, from
the federal ordinance; and what D'Hondt gives the largest of four lists in the mean,
from Pukelsheim's formula.

The task's references were written from memory. Balinski and Young was read as their
working paper of 1980; their book, Stein's (the source of Seaton's find) and
Pukelsheim's were not, and are given after Wikipedia. The federal act on political rights is
quoted as the commentary on its article 17 prints it, since the official collection's
page is empty without its scripts.

The page runs the browser port (``simulate/seats.ts``), held to this engine by
``engine-cases.json``.
"""

from __future__ import annotations

from math import ceil

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import seat_apportionment as engine

_EXAMPLE = Source(
    cite="Wikipedia, “Apportionment paradox”, §Alabama paradox (three states of 6, 6 and 2, with 10 and 11 seats)",
    url="https://en.wikipedia.org/wiki/Apportionment_paradox",
    quote="Observe that state C's share decreases from 2 to 1 with the added seat.",
)
_SEATON = Source(
    cite="Wikipedia, “Apportionment paradox”, §Alabama paradox",
    url="https://en.wikipedia.org/wiki/Apportionment_paradox",
    quote="C. W. Seaton, chief clerk of the United States Census Bureau, computed apportionments for all House sizes "
    "between 275 and 350, and discovered that Alabama would get eight seats with a House size of 299 but only seven "
    "with a House size of 300.",
)
_CENSUS = Source(
    cite="Wikipedia, “1880 United States census”, §Results, table of the states",
    url="https://en.wikipedia.org/wiki/1880_United_States_census",
    quote="17 Alabama 1,262,505",
)
_DHONDT = Source(
    cite="Wikipedia, “D'Hondt method”, §Procedure and §Example (100,000, 80,000, 30,000 and 20,000 votes, 8 seats: "
    "4, 3, 1 and 0)",
    url="https://en.wikipedia.org/wiki/D%27Hondt_method",
    quote="The s winning entries are the s highest numbers in the whole grid; each party is given as many seats as "
    "there are winning entries in its row.",
)
_SAINTE = Source(
    cite="Wikipedia, “Sainte-Laguë method”, §Example (the same votes and seats: 3, 3, 1 and 1)",
    url="https://en.wikipedia.org/wiki/Sainte-Lagu%C3%AB_method",
    quote="each party's total votes are divided by 1, then by 3, and 5 (and then, if necessary, by 7, 9, 11, 13, and "
    "so on by using the formula above)",
)
_ORDINANCE = Source(
    cite="Verordnung über die Sitzverteilung bei der Gesamterneuerung des Nationalrates vom 1. September 2021, Art. 1",
    url="https://www.newsd.admin.ch/newsd/message/attachments/68033.pdf",
    quote="1. Zürich 36",
)
_COMMENTARY = Source(
    cite="Luka Markić, Kommentierung zu Art. 17 BPR, Onlinekommentar (2023), N. 23, doi:10.17176/20230719-192348-0",
    url="https://onlinekommentar.ch/de/kommentare/bpr17",
    quote="Zürich 1 553 423 / 43 563 = 35.6592292 (35 Sitze, Rest: 28 718)",
)
_BIAS = Source(
    cite="Wikipedia, “Seat bias”, §Stationary divisor methods, after Pukelsheim, Proportional Representation (2017), "
    "7.10; D'Hondt has r = 1",
    url="https://en.wikipedia.org/wiki/Seat_bias",
    quote="MeanBias(r, k, t) = (r − 1/2) · (∑ᵢ₌ₖⁿ (1/i) − 1) · (1 − n t)",
)


def _setting(votes: tuple[int, int, int, int], seats: int, method: str) -> dict[str, float | str]:
    names = ("apple", "pear", "cherry", "plum")
    return {**{name: float(v) for name, v in zip(names, votes, strict=True)}, "seats": float(seats), "method": method}


#: The two methods' example, in thousands: as the page's sliders have it, ten times that.
_VOTES = (100, 80, 30, 20)
_ON_THE_PAGE = (1000, 800, 300, 200)


def _winning(which: int, divisors: tuple[int, ...]) -> float:
    """How many of the eight highest quotients are this party's."""
    quotients = sorted((v / d for v in _VOTES for d in divisors), reverse=True)
    return float(sum(_VOTES[which] / d >= quotients[7] for d in divisors))


CASES: tuple[Case, ...] = (
    Case(
        key="paradox",
        unit="",
        # The rest of C, 8 of 14, is smaller than those of A and B, 10 of 14 each: rounded down.
        expected=lambda: float(2 * 11 // 14),
        measured=lambda: float(engine.apportion("remainder", (600, 600, 200, 0), 11).seats[2]),
        tolerance=0.0,
        sources=(_EXAMPLE,),
        setting=_setting((600, 600, 200, 0), 11, "remainder"),
    ),
    Case(
        key="alabama",
        unit="",
        expected=lambda: 7.0,
        measured=lambda: float(next(p.seats for p in engine.states(300) if p.code == "AL")),
        tolerance=0.0,
        sources=(_SEATON, _CENSUS),
        # The page draws it and has no slider for 38 states.
        setting={},
    ),
    Case(
        key="dhondt",
        unit="",
        expected=lambda: _winning(0, tuple(range(1, 9))),
        measured=lambda: float(engine.apportion("dhondt", _ON_THE_PAGE, 8).seats[0]),
        tolerance=0.0,
        sources=(_DHONDT,),
        setting=_setting(_ON_THE_PAGE, 8, "dhondt"),
    ),
    Case(
        key="sainte",
        unit="",
        expected=lambda: _winning(0, tuple(range(1, 17, 2))),
        measured=lambda: float(engine.apportion("sainte", _ON_THE_PAGE, 8).seats[0]),
        tolerance=0.0,
        sources=(_SAINTE,),
        setting=_setting(_ON_THE_PAGE, 8, "sainte"),
    ),
    Case(
        key="zurich",
        unit="",
        expected=lambda: float(ceil(1_553_423 / 43_563)),
        measured=lambda: float(next(p.seats for p in engine.cantons(200) if p.code == "ZH")),
        tolerance=0.0,
        sources=(_ORDINANCE, _COMMENTARY),
        setting={},
    ),
    Case(
        key="bias",
        unit="",
        expected=lambda: (1 - 1 / 2) * (1 + 1 / 2 + 1 / 3 + 1 / 4 - 1),
        measured=lambda: engine.bias("dhondt").beyond[0],
        # 2000 random elections: their mean strays by some 1.8 %, four times that at the most;
        # the formula is for many seats, and the page takes 30.
        tolerance=0.08,
        sources=(_BIAS,),
        setting={},
    ),
)
