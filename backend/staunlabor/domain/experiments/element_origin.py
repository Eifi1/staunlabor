"""Where gold comes from (the page ``goldorigin``): iron nuclei catch neutrons, one by one, and decay in between.

A nucleus of iron-56 stands among free neutrons. Each one it catches makes it heavier by one and leaves it the same element;
when it has too many, one of them turns into a proton (beta decay) and it moves up by one element. Iron-56 and 141 neutrons
are 197 nucleons, and the only lasting nucleus of 197 nucleons is gold.

**The two rates** (:func:`capture_per_s`). A nucleus catches ``λ = n·σ·v`` neutrons a second in ``n`` of them per cm³, with
``v`` the speed of a neutron at 30 keV and ``σ`` **the same 100 millibarn for every nucleus**, the page's own choice: measured
ones differ widely (gold has 582, the mercury beside it 173). It decays with ``ln 2/T``, ``T`` its half-life from
:mod:`element_origin_table`. Which comes first is a matter of the two rates alone.

**The flow** (:func:`flow`). Every capture leads one nucleon up and none leads down, so the share of the nuclei that pass each
place on the chart follows in one sweep, without steps in time; the mean time is the sum of the mean stays. After the last
neutron everything decays until it lasts. :func:`track` follows the more likely turn at every fork, for the drawing.

**How far a nucleus fills up.** No nucleus takes a neutron it would bind with less than 2 MeV: in the heat of the fast process
light knocks such a one out again. That stands for the balance of capture and photodisintegration, "an r-process path for
Sₙ ≃ 2 MeV" with the masses of the same model (J. J. Cowan and others, arXiv 1901.01410, fig. 12).

**How much gold came slowly** (:func:`slow_share`). In a steady slow flow ``σ·N`` is nearly the same from one nucleus to the
next. Mercury-198 is counted wholly to the slow process, since platinum-198 lasts and stands in the fast one's way; so
``σ·N`` of mercury-198 over ``σ·N`` of gold is the share of gold that came slowly.

Left out: neutrons lost in a decay, fission, decay by helium nuclei, the heat of a star (it shortens some half-lives), neutrons
that grow scarcer, what became of everything before iron, and where in the sky it all happens.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.element_origin_table import ROWS

#: Iron-56, where every nucleus begins: its protons and its nucleons.
IRON_Z = 26
IRON_A = 56
#: The cross-section taken for every nucleus, cm² (100 millibarn), the page's own choice.
CAPTURE_CM2 = 1e-25
#: ``√(2kT/m)`` of a neutron at 30 keV, cm/s: the speed the measured cross-sections go with.
SPEED_CM_S = 29_979_245_800 * math.sqrt(2 * 30 / 939_565.42)
#: A year of 365.25 days, s.
YEAR_S = 31_557_600.0
#: Shares below this are not followed further.
LEAST = 1e-12
#: Measured at 30 keV, millibarn (KADoNiS), and atoms in the Solar System for each million of silicon (Lodders and others).
MERCURY_MB, GOLD_MB = 173.0, 582.0
MERCURY_ATOMS, GOLD_ATOMS = 0.046, 0.195

#: What the page's sliders span: the power of ten of the neutrons per cm³, and the neutrons caught.
POWERS = (6.0, 24.0)
CAUGHT = (0, 153)


@dataclass(frozen=True)
class Element:
    symbol: str
    #: The neutrons of the first nucleus in ``half_lives_s``, the most the element holds, and the most seen by 2020.
    first: int
    holds: int
    seen: int
    #: Half-lives, s (infinite if it lasts), and the share of decays that lead back to the element before.
    half_lives_s: tuple[float, ...]
    back: tuple[float, ...]


def _element(row: str) -> Element:
    symbol, first, holds, seen, *lives = row.split(" ")
    pairs = [life.split("/") for life in lives]
    return Element(
        symbol,
        int(first),
        int(holds),
        int(seen),
        tuple(math.inf if pair[0] == "s" else 10 ** float(pair[0]) for pair in pairs),
        tuple(float(pair[1]) if len(pair) > 1 else 0.0 for pair in pairs),
    )


ELEMENTS = tuple(_element(row) for row in ROWS)


@dataclass(frozen=True)
class Shower:
    #: The power of ten of the free neutrons per cm³.
    power: float = 7.0
    #: How many neutrons each nucleus catches before they are gone.
    caught: int = 141

    def __post_init__(self) -> None:
        for name, value, (low, high) in (
            ("the power of ten of the neutrons per cm³", self.power, POWERS),
            ("the number of neutrons caught", self.caught, CAUGHT),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} is {low:g} to {high:g}")
        if self.caught != math.floor(self.caught):
            raise ValueError("the number of neutrons caught is a whole one")


@dataclass(frozen=True)
class Cell:
    """A place on the chart and the share of all nuclei that pass it or end there."""

    z: int
    n: int
    share: float


@dataclass(frozen=True)
class Flow:
    cells: list[Cell]
    #: From the first neutron to the last, on average.
    seconds: float
    #: What lasts in the end, the largest share first.
    ends: list[Cell]


@dataclass(frozen=True)
class Track:
    """One nucleus that takes the more likely turn at every fork: its places, and which of them is the last neutron's."""

    z: list[int]
    n: list[int]
    last: int


@dataclass(frozen=True)
class ShowerFigures:
    #: The mean wait for a neutron.
    wait_s: float
    seconds: float
    ends: list[Cell]
    #: The track's nucleus at the last neutron, its half-life (none if it lasts) and the decays that follow.
    last_z: int
    last_n: int
    last_half_life_s: float | None
    decays: int
    #: How many of the track's nuclei had not been seen by 2020.
    unseen: int


def capture_per_s(power: float) -> float:
    """How many neutrons a nucleus catches in a second."""
    return 10**power * CAPTURE_CM2 * SPEED_CM_S


def _decay(z: int, n: int) -> tuple[float, float]:
    """The decays per second of a nucleus, and the share of them that lead back by one element."""
    element = ELEMENTS[z - IRON_Z]
    place = n - element.first
    return math.log(2) / element.half_lives_s[place], element.back[place]


def _catches(z: int, n: int) -> bool:
    return n + 1 <= ELEMENTS[z - IRON_Z].holds


def flow(shower: Shower) -> Flow:
    """The share of the nuclei at every place, the mean time, and what they end as."""
    rate = capture_per_s(shower.power)
    end = IRON_A + shower.caught
    passed: dict[tuple[int, int], float] = {}
    ends: dict[int, float] = {}
    seconds = 0.0
    arriving = {IRON_Z: 1.0}
    for a in range(IRON_A, end + 1):
        caught: dict[int, float] = {}
        waiting = sorted(arriving.items())
        while waiting:
            z, share = waiting.pop()
            if share < LEAST:
                continue
            n = a - z
            passed[z, n] = passed.get((z, n), 0.0) + share
            decay, back = _decay(z, n)
            capture = rate if a < end and _catches(z, n) else 0.0
            total = decay + capture
            if total == 0:
                ends[z] = ends.get(z, 0.0) + share
                continue
            if a < end:
                seconds += share / total
            caught[z] = caught.get(z, 0.0) + share * capture / total
            waiting.append((z + 1, share * decay * (1 - back) / total))
            waiting.append((z - 1, share * decay * back / total))
        arriving = caught
    cells = [Cell(z, n, share) for (z, n), share in sorted(passed.items())]
    lasting = sorted((Cell(z, end - z, share) for z, share in ends.items()), key=lambda cell: -cell.share)
    return Flow(cells, seconds, lasting)


def track(shower: Shower) -> Track:
    """One nucleus by the more likely turns, from iron to what lasts."""
    rate = capture_per_s(shower.power)
    end = IRON_A + shower.caught
    z, n = IRON_Z, IRON_A - IRON_Z
    places = [(z, n)]
    last = 0
    while True:
        decay, back = _decay(z, n)
        capture = rate if z + n < end and _catches(z, n) else 0.0
        if decay + capture == 0:
            return Track([p[0] for p in places], [p[1] for p in places], last)
        if capture >= decay:
            n += 1
            last = len(places)
        else:
            step = -1 if back > 0.5 else 1
            z, n = z + step, n - step
        places.append((z, n))


def figures(shower: Shower) -> ShowerFigures:
    """Everything the page says in numbers of one shower of neutrons."""
    result = flow(shower)
    way = track(shower)
    z, n = way.z[way.last], way.n[way.last]
    decay, _ = _decay(z, n)
    return ShowerFigures(
        wait_s=1 / capture_per_s(shower.power),
        seconds=result.seconds,
        ends=result.ends,
        last_z=z,
        last_n=n,
        last_half_life_s=math.log(2) / decay if decay else None,
        decays=len(way.z) - 1 - way.last,
        unseen=sum(m > ELEMENTS[y - IRON_Z].seen for y, m in zip(way.z, way.n, strict=True)),
    )


def slow_share() -> float:
    """The share of the Solar System's gold that came by the slow way, by mercury-198's measure."""
    return MERCURY_MB * MERCURY_ATOMS / (GOLD_MB * GOLD_ATOMS)
