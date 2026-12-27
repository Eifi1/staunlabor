"""From uranium to lead (the page ``decaychain``): fourteen decays in a row, their half-lives from 0.16 milliseconds to 4.5
billion years, and how often each station decays as time goes on.

**The chain** (:data:`CHAIN`). Uranium-238 ends as lead-206 after eight alpha and six beta decays (Wikipedia, "Decay chain",
§ Uranium series). The half-lives are NUBASE2020's (F. G. Kondev and others, Chinese Physics C 45, 030001). A sample begins as
one kind of atom, any station of the chain, pure; nothing gets in or out.

**The equations.** ``dN₁/dt = −λ₁N₁`` and ``dN_i/dt = λ_{i−1}N_{i−1} − λ_iN_i`` with ``λ = ln 2/T``: a station gets what the one
before it loses. Harry Bateman solved them in 1910 (Wikipedia, "Bateman equation").

**The solution by doubling** (:func:`_doublings`). Bateman's formula is a sum of terms that nearly cancel: soon after the start
it would lose every digit. Instead the shares that pass from station to station in one tiny step come from the exponential
series, and two equal steps make one twice as long: some seventy doublings lead from a tenth of a millisecond to ten billion years.
Only numbers that are not negative are added and multiplied, so no digits cancel; what stays put, ``e^(−λt)``, is set
anew at each doubling, since a rounded factor would be raised to a huge power.

**Ticks** (:func:`figures`). ``λ_i·N_i`` over ``λ·N`` of the first station at the start: how often a station decays, 1 being the
fresh sample. A daughter counts as in step if it decays as often as the first station does by then, to 2 per cent (the page's
own mark). In old uranium all are, and the atoms stand in the ratio of the half-lives (:func:`old_gram`).

**What it leaves out.** Side branches (0.16 per cent at protactinium, 0.02 at polonium-218 and bismuth-214, less elsewhere). That
real uranium brings uranium-234 along, since no chemistry tells the two apart. That water and escaping radon carry stations
away. Uranium-235's and thorium's chains. That atoms decay at random: these are averages of very many.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

DAY_S = 86_400.0
#: A year of 365.25 days, s.
YEAR_S = 31_557_600.0


@dataclass(frozen=True)
class Station:
    name: str
    half_life_s: float
    #: Whether it throws out an alpha particle; otherwise an electron (beta decay).
    alpha: bool


#: The stations that decay, in order.
CHAIN = (
    Station("U-238", 4.463e9 * YEAR_S, True),
    Station("Th-234", 24.107 * DAY_S, False),
    Station("Pa-234m", 1.159 * 60, False),
    Station("U-234", 245_500 * YEAR_S, True),
    Station("Th-230", 75_400 * YEAR_S, True),
    Station("Ra-226", 1600 * YEAR_S, True),
    Station("Rn-222", 3.8215 * DAY_S, True),
    Station("Po-218", 3.097 * 60, True),
    Station("Pb-214", 27.06 * 60, False),
    Station("Bi-214", 19.9 * 60, False),
    Station("Po-214", 163.47e-6, True),
    Station("Pb-210", 22.20 * YEAR_S, False),
    Station("Bi-210", 5.012 * DAY_S, False),
    Station("Po-210", 138.376 * DAY_S, True),
)
#: What lasts at the end of the chain.
END = "Pb-206"
#: Atoms in a gram of uranium-238: Avogadro's number over its molar mass, g.
ATOMS_PER_G = 6.02214076e23 / 238.0508

#: What the page's slider spans, s: ten seconds to ten billion years.
SECONDS = (10.0, 1e10 * YEAR_S)
#: How near to the first station's a daughter's decays count as in step.
IN_STEP = 0.02
#: Terms of the exponential series for the tiny first step; its argument is at most 1.
TERMS = 30

_RATES = (*(math.log(2) / station.half_life_s for station in CHAIN), 0.0)
_Table = list[list[float]]


@dataclass(frozen=True)
class Sample:
    #: Which station the sample is made of at the start: 0 is uranium-238, 12 bismuth-210.
    first: int = 0
    seconds: float = YEAR_S

    def __post_init__(self) -> None:
        if self.first not in range(len(CHAIN) - 1):
            raise ValueError("the first station is a whole number, 0 to 12")
        if not (math.isfinite(self.seconds) and SECONDS[0] <= self.seconds <= SECONDS[1]):
            raise ValueError("the time is ten seconds to ten billion years")


@dataclass(frozen=True)
class Moment:
    seconds: float
    #: How often each station decays; 1 is the first station at the start.
    ticks: list[float]


@dataclass(frozen=True)
class SampleFigures:
    ticks: list[float]
    #: Of each atom at the start, the share that is at each station now; the last is lead-206.
    atoms: list[float]
    #: All decays together; 1 is the fresh sample.
    total: float
    #: How many daughters decay as often as the first station does now.
    in_step: int
    #: The station with the most atoms; 14 is lead-206.
    most: int


def _times(a: _Table, b: _Table) -> _Table:
    """The product of two tables that lead only down the chain."""
    size = len(a)
    return [[sum(a[i][k] * b[k][j] for k in range(i, j + 1)) for j in range(size)] for i in range(size)]


def _doublings(seconds: float) -> list[tuple[float, _Table]]:
    """After ``seconds`` and after a half, a quarter … of them, the shortest first: ``table[i][j]`` is the share of station
    ``i``'s atoms that are at station ``j`` by then."""
    fastest = max(_RATES)
    count = max(0, math.ceil(math.log2(fastest * seconds)))
    size = len(_RATES)
    step = seconds / 2**count
    move = [
        [(fastest - _RATES[i]) * step if j == i else _RATES[i] * step if j == i + 1 else 0.0 for j in range(size)]
        for i in range(size)
    ]
    term = [[float(i == j) for j in range(size)] for i in range(size)]
    table = [row[:] for row in term]
    for k in range(1, TERMS + 1):
        term = [[value / k for value in row] for row in _times(term, move)]
        table = [[a + b for a, b in zip(*rows, strict=True)] for rows in zip(table, term, strict=True)]
    damp = math.exp(-fastest * step)
    table = [[value * damp for value in row] for row in table]
    steps = []
    for doubled in range(count + 1):
        if doubled:
            table = _times(table, table)
        now = seconds / 2 ** (count - doubled)
        for i, rate in enumerate(_RATES):
            table[i][i] = math.exp(-rate * now)
        steps.append((now, table))
    return steps


def _ticks(first: int, atoms: list[float]) -> list[float]:
    return [rate * share / _RATES[first] for rate, share in zip(_RATES[:-1], atoms[:-1], strict=True)]


def course(first: int) -> list[Moment]:
    """How often each station decays, from ten seconds or a little later to ten billion years, each moment twice the one before."""
    start = Sample(first, SECONDS[1])
    return [Moment(now, _ticks(first, table[first])) for now, table in _doublings(start.seconds) if now >= SECONDS[0]]


def figures(sample: Sample) -> SampleFigures:
    """Everything the page says in numbers of one sample at one moment."""
    first = sample.first
    atoms = _doublings(sample.seconds)[-1][1][first]
    ticks = _ticks(first, atoms)
    own = ticks[first]
    return SampleFigures(
        ticks=ticks,
        atoms=atoms,
        total=sum(ticks),
        in_step=sum(own > 0 and abs(tick / own - 1) <= IN_STEP for tick in ticks[first + 1 :]),
        most=max(range(len(atoms)), key=lambda i: atoms[i]),
    )


def old_gram() -> list[float]:
    """How many atoms of each station there are with a gram of uranium-238 whose daughters are all in step."""
    return [ATOMS_PER_G * station.half_life_s / CHAIN[0].half_life_s for station in CHAIN]
