"""How often a heart beats in a life (the page ``billionbeats``): the pulse, mostly at rest, times the longest life known, for 36 mammals and a fowl.

**The count** (:func:`figures`). A heart that beats ``f`` times a minute for ``L`` years has beaten ``N = f·L·525 960`` times.

**The animals** (:data:`MAMMALS`: mass, kg, pulse, 1/min, longest life, years). The pulses are those of table S1 of Storlund, Rosen and Trites
("Electrocardiographic scaling reveals differences in electrocardiogram interval durations between marine and terrestrial mammals",
Frontiers in Physiology 12, 690029, 2021), the lives the "maximum longevity" of AnAge, build 15 (Human Ageing Genomic Resources, 2023). Taken is
**every** mammal of that table that was awake, whose species has a longest life in AnAge, and whose mass there lies within a factor of two of
AnAge's adult mass: 34. The last rule keeps out young animals, whose hearts are faster (a gorilla of 13 kg), and one kangaroo with a
mass that cannot be its own. Added are the Etruscan shrew (Jürgens and others, J. Exp. Biol. 199, 1996: 835 a minute at rest) and man (Quer and
others, PLoS ONE 15, 2020: 65 a minute, the mean of 92 457 wearers of a wrist tracker). The fowl (:data:`FOWL`, a red junglefowl's 295 a
minute, under anaesthesia: Altimiras and others, Scientific Reports 7, 2017) stands beside them and is in no mean.

**The two laws** (:func:`law`). ``f = 241·M^(−0.25)`` (Stahl 1967, as He and others quote him, Physiological Reports 11, 2023) and
``ln L = 0.851 + 0.209·ln M`` with ``M`` in grams (Speakman, J. Exp. Biol. 208, 2005, 249 mammals). Their product goes as ``M^(−0.041)``: that is
our own step.

**What it leaves out**: a record is the longest life of one animal, in a species of which many or few were watched, most in a zoo; a common
life is shorter. The pulse at rest is not the mean of day and night, of work and of dives, and many of the table's were taken from one or two
animals. The blue whale's 13 is no plain pulse at rest: Goldbogen and others (PNAS 116, 25329, 2019) reckon it for one whale from a dive of five minutes at
night (8) and two minutes at the surface (25), and Storlund warns that sea mammals may not have been at rest. AnAge calls the ages of the shrew and the cat questionable. And no cause: that the count is alike does not say that a heart has a
number of beats to spend.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Minutes in a year of 365.25 days.
YEAR_MIN = 525960.0

#: Mass, kg, pulse, 1/min (at rest, but for the blue whale's mean of a dive and the surface), and the longest life known, years.
MAMMALS = {
    "shrew": (0.002, 835.0, 3.2),
    "mouse": (0.017, 710.0, 4.0),
    "vole": (0.024, 633.2, 4.8),
    "marmoset": (0.337, 230.0, 22.8),
    "guineapig": (0.429, 231.4, 12.0),
    "mink": (0.59, 333.0, 8.4),
    "squirrelmonkey": (0.8, 231.0, 30.2),
    "marten": (0.92, 243.0, 18.2),
    "polecat": (1.03, 300.0, 11.1),
    "echidna": (2.978, 59.0, 49.5),
    "marmot": (3.35, 200.0, 17.4),
    "cat": (3.9, 158.5, 30.0),
    "sloth": (6.07, 63.0, 36.8),
    "raccoondog": (7.46, 93.0, 16.6),
    "jackal": (8.8, 128.0, 18.8),
    "wombat": (17.5, 88.0, 29.9),
    "porpoise": (28.7, 116.7, 20.4),
    "commondolphin": (50.0, 71.0, 25.0),
    "human": (62.0, 65.0, 122.5),
    "dog": (64.4, 103.2, 27.0),
    "llama": (115.0, 134.0, 28.9),
    "tapir": (150.0, 58.5, 39.6),
    "dolphin": (162.2, 81.0, 51.6),
    "donkey": (177.5, 60.0, 47.0),
    "okapi": (212.5, 43.5, 33.5),
    "dromedary": (265.0, 27.0, 28.4),
    "manatee": (320.1, 63.3, 69.0),
    "camel": (433.0, 55.0, 35.4),
    "sumatranrhino": (698.1, 46.0, 32.8),
    "beluga": (986.0, 31.3, 40.0),
    "indianrhino": (1600.0, 36.0, 43.5),
    "orca": (2718.0, 44.0, 90.0),
    "asianelephant": (3320.0, 40.6, 79.6),
    "elephant": (6654.0, 41.5, 65.0),
    "humpback": (30000.0, 32.5, 95.0),
    "bluewhale": (70000.0, 13.0, 110.0),
}
#: The red junglefowl, the hen's wild kin: the same three numbers, its pulse under anaesthesia.
FOWL = (0.78, 295.0, 30.0)

#: Stahl's pulse, 1/min over kg, and Speakman's logarithm of the longest life, years over grams.
PULSE = (241.0, -0.25)
LIFE = (0.851, 0.209)

#: The clock's end, years: man's record, the longest of all here.
YEARS = (0.0, 122.5)


@dataclass(frozen=True)
class Race:
    """Two animals, born together, and the years since."""

    one: str = "shrew"
    other: str = "bluewhale"
    years: float = 0.0

    def __post_init__(self) -> None:
        for name in (self.one, self.other):
            if name != "fowl" and name not in MAMMALS:
                raise ValueError("no animal of that name is here")
        if not YEARS[0] <= self.years <= YEARS[1]:
            raise ValueError("the clock runs from 0 to 122.5 years")


@dataclass(frozen=True)
class Life:
    #: The pulse, 1/min, and the longest life, years.
    rate: float
    years: float
    #: How many of the years on the clock it lived.
    lived: float
    #: The heart's beats by now and in the whole life, thousand millions.
    beats: float
    total: float


@dataclass(frozen=True)
class RaceFigures:
    one: Life
    other: Life
    #: The faster pulse over the slower, and the larger total over the smaller.
    rates_apart: float
    totals_apart: float


@dataclass(frozen=True)
class Law:
    #: The pulse, 1/min, the longest life, years, and the beats in it, thousand millions, of a mammal of this mass by the two laws.
    rate: float
    years: float
    beats: float


@dataclass(frozen=True)
class Herd:
    #: The mammals' beats in a life, thousand millions: the geometric mean, the fewest and the most.
    middle: float
    fewest: float
    most: float
    #: How many of them lie between half and twice the mean.
    near: int


def _beats(rate: float, years: float) -> float:
    """The beats in ``years`` at ``rate`` a minute, thousand millions."""
    return rate * years * YEAR_MIN / 1e9


def _life(name: str, clock: float) -> Life:
    _, rate, years = FOWL if name == "fowl" else MAMMALS[name]
    lived = min(clock, years)
    return Life(rate=rate, years=years, lived=lived, beats=_beats(rate, lived), total=_beats(rate, years))


def figures(race: Race) -> RaceFigures:
    one, other = _life(race.one, race.years), _life(race.other, race.years)
    return RaceFigures(
        one=one,
        other=other,
        rates_apart=max(one.rate, other.rate) / min(one.rate, other.rate),
        totals_apart=max(one.total, other.total) / min(one.total, other.total),
    )


def law(mass_kg: float) -> Law:
    """What the two laws give a mammal of ``mass_kg``."""
    if not 0 < mass_kg < math.inf:
        raise ValueError("a mammal has a mass")
    rate = PULSE[0] * mass_kg ** PULSE[1]
    years = math.exp(LIFE[0] + LIFE[1] * math.log(1000 * mass_kg))
    return Law(rate=rate, years=years, beats=_beats(rate, years))


def herd() -> Herd:
    """The 36 mammals together."""
    totals = [_beats(rate, years) for _, rate, years in MAMMALS.values()]
    middle = math.exp(sum(math.log(total) for total in totals) / len(totals))
    return Herd(
        middle=middle,
        fewest=min(totals),
        most=max(totals),
        near=sum(middle / 2 <= total <= 2 * middle for total in totals),
    )
