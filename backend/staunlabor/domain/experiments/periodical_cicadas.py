"""Why some cicadas come every 17 years (the page ``cicadas``): two cycles of whole years, a swarm's and a rival's, and how
often they fall on the same year.

**Two cycles** (:func:`figures`). The swarm comes in the years 0, n, 2n …, the rival in the years s, s + m, s + 2m …. With
``g = gcd(n, m)`` they meet if and only if ``g`` divides ``s``; then every ``lcm(n, m)`` years, at one swarm in ``m/g``. With
both starting in the same year that is what Markus, Schulz and Goles count in "Prey population cycles are stable in an
evolutionary model if and only if their periods are prime" (ScienceAsia 28, 2002): the two appear together ``XY/lcm(X, Y)``
times in ``XY`` years.

**The start** (:func:`_by_start`, :func:`lineup`). Over all of the rival's possible starts the share of swarms met is 1/m on
average, whatever the swarm's cycle: a prime cycle meets a shorter rival as often from every start, another cycle meets it
oftener from some and never from the others. That a prime cycle is no better on average is Toivonen and Fromhage's finding
("Hybridization selects for prime-numbered life cycles in Magicicada", Ecology and Evolution 10, 2020). The line-up takes the
cycles of 10 to 20 years (Tanaka et al., PNAS 106, 2009, start from the same eleven) against rivals of 2 to 9 years, a choice of
this page: every one of them is shorter than every cycle.

**Left out.** Everything that lives: no numbers of animals, no birth, hunger or selection, no cicadas a year or four early or
late, no weather. No predator with such a cycle is known (Simon, Cooley, Karban and Sota, Annual Review of Entomology 67,
2022); the sums show what a cycle would do against one, not that this is how the 17 years came about."""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The swarm's cycles the page offers, years, and the rival's.
CYCLES = (10, 20)
RIVALS = (2, 13)
#: The rivals of the line-up, years: all shorter than the shortest cycle.
LINEUP_RIVALS = (2, 9)


@dataclass(frozen=True)
class Cicadas:
    #: The swarm comes every so many years, from the year 0 on.
    cycle: int = 17
    #: The rival comes every so many years,
    rival: int = 4
    #: for the first time in this year, before its own cycle is over.
    start: int = 0

    def __post_init__(self) -> None:
        if not all(math.isfinite(value) and value == int(value) for value in (self.cycle, self.rival, self.start)):
            raise ValueError("cycles and start are whole years")
        if not CYCLES[0] <= self.cycle <= CYCLES[1]:
            raise ValueError(f"the swarm's cycle is {CYCLES[0]} to {CYCLES[1]} years")
        if not RIVALS[0] <= self.rival <= RIVALS[1]:
            raise ValueError(f"the rival's cycle is {RIVALS[0]} to {RIVALS[1]} years")
        if not 0 <= self.start < self.rival:
            raise ValueError("the rival starts within its own first cycle")


def _by_start(cycle: int, rival: int) -> tuple[float, ...]:
    """The share of swarms the rival meets, %, for each year it may start in: counted over ``rival`` swarms, after which
    everything repeats."""
    met = [0] * rival
    for swarm in range(rival):
        met[swarm * cycle % rival] += 1
    return tuple(100 * count / rival for count in met)


@dataclass(frozen=True)
class CicadasFigures:
    #: The greatest common divisor and the least common multiple of the two cycles, years.
    divisor: int
    multiple: int
    #: One swarm in so many is met, if any is.
    every: int
    #: The first year both come, or none if they never meet.
    first_year: int | None
    #: The share of swarms met, %: from this start, from the worst one, and over all starts.
    share_percent: float
    worst_percent: float
    average_percent: float


def figures(cicadas: Cicadas) -> CicadasFigures:
    """The page's numbers for one pair of cycles."""
    cycle, rival, start = cicadas.cycle, cicadas.rival, cicadas.start
    shares = _by_start(cycle, rival)
    divisor = math.gcd(cycle, rival)
    years = (year for year in range(0, cycle * rival, cycle) if year % rival == start)
    return CicadasFigures(
        divisor=divisor,
        multiple=cycle * rival // divisor,
        every=rival // divisor,
        first_year=next(years, None),
        share_percent=shares[start],
        worst_percent=max(shares),
        average_percent=sum(shares) / rival,
    )


@dataclass(frozen=True)
class CycleLuck:
    #: A swarm's cycle, years, and the share of its swarms met, %, the mean over the line-up's rivals: with the start that suits
    #: the swarm best, over all starts, and with the worst.
    cycle: int
    best_percent: float
    average_percent: float
    worst_percent: float


def lineup() -> tuple[CycleLuck, ...]:
    """Every cycle the page offers against all rivals of the line-up."""
    rivals = range(LINEUP_RIVALS[0], LINEUP_RIVALS[1] + 1)
    out = []
    for cycle in range(CYCLES[0], CYCLES[1] + 1):
        shares = [_by_start(cycle, rival) for rival in rivals]
        out.append(
            CycleLuck(
                cycle=cycle,
                best_percent=sum(min(one) for one in shares) / len(rivals),
                average_percent=sum(sum(one) / len(one) for one in shares) / len(rivals),
                worst_percent=sum(max(one) for one in shares) / len(rivals),
            )
        )
    return tuple(out)
