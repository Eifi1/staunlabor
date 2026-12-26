"""Protected without a jab: how the vaccinated break the chains that would lead to the unprotected. The page ``herdimmunity``.

A town of 1600 people on a square of 40 by 40 whose edges meet, so that nobody lives at a rim. Some are vaccinated, and the vaccine is
taken as fully effective. One unprotected person falls ill; everyone who is ill has on average ``R₀`` contagious contacts, once, and then
is immune. A contact with a vaccinated person, or with one who has had it, comes to nothing.

* :func:`threshold` — ``1 − 1/R₀``, the share that has to be immune so that one ill person infects fewer than one on average: P. Fine,
  K. Eames and D. L. Heymann, "Herd Immunity": A Rough Guide, Clinical Infectious Diseases 52 (2011), 911. With a clustering factor
  ``φ`` it is ``1 − 1/(R₀·φ)``: S. A. Truelove et al., Vaccine 37 (2019), 732.
* :func:`town` — who is not vaccinated: scattered by lot, or a share of them together in four quarters.
* :func:`reproduction` — ``R = R₀·q``, with ``q`` the chance that a contact of an unprotected person is unprotected too, averaged over
  all of them; Truelove's ``R₀·(1 − v)·φ``. It is their clustering reckoned from the drawing instead of from a fitted curve.
* :func:`outbreak` — one outbreak, round by round: the number of contacts of each ill person is a Poisson draw, each contact a draw too.
* :func:`hundred` — the same town a hundred times, the first ill person and every contact drawn anew.

The town is ours: its size, the four quarters, and that among neighbours 8 contacts in 10 stay within the 48 people of the surrounding
7 by 7 places. Some contacts of one ill person meet the same neighbour twice, so a little fewer fall ill than ``R`` says.

Left out: vaccines that fail or wane, how long anyone is ill (a round has no length), households, schools and travel, that people keep
away from the ill, and that some people meet far more others than most do.
"""

from __future__ import annotations

import math
from collections.abc import Callable, Sequence
from dataclasses import dataclass

#: The town's side and its people.
SIDE = 40
PEOPLE = SIDE * SIDE
#: Neighbours live at most so many places away, across and up: 48 of them.
REACH = 3
#: The share of the contacts that stay among the neighbours, where people meet their neighbours.
NEAR_SHARE = 0.8
#: The middles of the quarters where the unprotected live together, as (column, row).
QUARTERS = ((10, 10), (30, 10), (10, 30), (30, 30))
#: The bounds of R₀ and of the vaccinated share.
R0 = (1.1, 18.0)
MOST_VACCINATED = 0.99
#: Outbreaks in one town.
RUNS = 100
#: The dice: who is unprotected; the outbreaks take the numbers after it.
TOWN_SEED = 2011

#: Contagion: measles before any measure, as Truelove et al. reckon and as the range they name. The seasonal flu's is no R₀, which its
#: waves do not give: it is R_p, the infections by one ill person where many are immune already, with its 95 % interval (G. Chowell,
#: M. A. Miller and C. Viboud, Epidemiology and Infection 136 (2008), 852). Its threshold is the share of those still unprotected that
#: has to become immune on top, and a town set to it stands for them.
MEASLES_R0 = 15.0
MEASLES_RANGE = (12.0, 18.0)
FLU_R0 = 1.3
FLU_RANGE = (1.2, 1.4)


@dataclass(frozen=True)
class Setup:
    """The page's start: how contagious, the vaccinated share, the share of the unprotected who live together, and whether people meet
    mostly their neighbours or anyone alike."""

    r0: float = MEASLES_R0
    vaccinated: float = 0.8
    clustered: float = 0.0
    meet: str = "neighbours"

    def __post_init__(self) -> None:
        if not R0[0] <= self.r0 <= R0[1]:
            raise ValueError(f"R0 from {R0[0]} to {R0[1]}")
        if not 0 <= self.vaccinated <= MOST_VACCINATED:
            raise ValueError(f"a vaccinated share from 0 to {MOST_VACCINATED}")
        if not 0 <= self.clustered <= 1:
            raise ValueError("a clustered share from 0 to 1")
        if self.meet not in ("neighbours", "anyone"):
            raise ValueError("people meet neighbours or anyone")


@dataclass(frozen=True)
class Outbreak:
    """Everyone who fell ill, in order, who infected each of them (−1 for the first), and how many had fallen ill by the end of each
    round; the first round is the first person alone."""

    ill: list[int]
    by: list[int]
    rounds: list[int]


def _mulberry(seed: int) -> Callable[[], float]:
    """Mulberry32: draws in [0, 1), the same numbers here and in the browser."""
    state = seed & 0xFFFFFFFF

    def draw() -> float:
        nonlocal state
        state = (state + 0x6D2B79F5) & 0xFFFFFFFF
        t = ((state ^ (state >> 15)) * (state | 1)) & 0xFFFFFFFF
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF) ^ t
        return (t ^ (t >> 14)) / 4294967296

    return draw


def threshold(r0: float, clustering: float = 1.0) -> float:
    """The share that has to be immune so that one ill person infects one other on average."""
    if not r0 * clustering >= 1:
        raise ValueError("one ill person has to infect at least one other")
    return 1 - 1 / (r0 * clustering)


def _apart(a: int, b: int) -> int:
    """How far apart two columns or rows are, the shorter way round."""
    gap = abs(a - b)
    return min(gap, SIDE - gap)


def town(vaccinated: float, clustered: float) -> list[int]:
    """The unprotected, in order of their places: the clustered part of them nearest the four quarters' middles, the others by lot."""
    draw = _mulberry(TOWN_SEED)
    order = list(range(PEOPLE))
    for i in range(PEOPLE - 1, 0, -1):
        j = math.floor(draw() * (i + 1))
        order[i], order[j] = order[j], order[i]
    count = math.floor(PEOPLE * (1 - vaccinated) + 0.5)
    together = math.floor(count * clustered + 0.5)

    def far(place: int) -> int:
        return min(_apart(place % SIDE, x) ** 2 + _apart(place // SIDE, y) ** 2 for x, y in QUARTERS)

    # The sort keeps the lot's order among places equally far.
    chosen = set(sorted(order, key=far)[:together])
    for place in order:
        if len(chosen) >= count:
            break
        chosen.add(place)
    return sorted(chosen)


def _neighbours() -> list[list[int]]:
    """Everyone's 48 neighbours."""
    steps = [(dx, dy) for dy in range(-REACH, REACH + 1) for dx in range(-REACH, REACH + 1) if dx or dy]
    return [[(p // SIDE + dy) % SIDE * SIDE + (p % SIDE + dx) % SIDE for dx, dy in steps] for p in range(PEOPLE)]


_NEIGHBOURS = _neighbours()


def reproduction(setup: Setup, unprotected: Sequence[int]) -> float:
    """How many contagious contacts of an ill person meet an unprotected one, averaged over all the unprotected, at the start."""
    count = len(unprotected)
    anyone = (count - 1) / (PEOPLE - 1)
    if setup.meet == "anyone":
        return setup.r0 * anyone
    open_to = set(unprotected)
    near = sum(sum(n in open_to for n in _NEIGHBOURS[p]) for p in unprotected)
    return setup.r0 * (NEAR_SHARE * near / (count * len(_NEIGHBOURS[0])) + (1 - NEAR_SHARE) * anyone)


def outbreak(setup: Setup, unprotected: Sequence[int], run: int) -> Outbreak:
    """One outbreak in the town, the ``run``-th of the hundred, until nobody infects anybody any more."""
    if not 0 <= run < RUNS:
        raise ValueError(f"an outbreak from 0 to {RUNS - 1}")
    draw = _mulberry(TOWN_SEED + 1 + run)
    can = [False] * PEOPLE
    for place in unprotected:
        can[place] = True
    first = unprotected[math.floor(draw() * len(unprotected))]
    can[first] = False
    ill, by, rounds = [first], [-1], [1]
    none = math.exp(-setup.r0)
    near = NEAR_SHARE if setup.meet == "neighbours" else 0.0
    at = 0
    while at < len(ill):
        for person in ill[at : rounds[-1]]:
            # Knuth's Poisson draw: contacts until the product of the draws falls below e^(−R₀).
            left = draw()
            while left > none:
                left *= draw()
                if draw() < near:
                    met = _NEIGHBOURS[person][math.floor(draw() * len(_NEIGHBOURS[person]))]
                else:
                    # Anyone but oneself.
                    met = (person + 1 + math.floor(draw() * (PEOPLE - 1))) % PEOPLE
                if can[met]:
                    can[met] = False
                    ill.append(met)
                    by.append(person)
        at = rounds[-1]
        if len(ill) > at:
            rounds.append(len(ill))
    return Outbreak(ill, by, rounds)


def hundred(setup: Setup, unprotected: Sequence[int]) -> list[int]:
    """How many fall ill in each of the hundred outbreaks."""
    return [len(outbreak(setup, unprotected, run).ill) for run in range(RUNS)]


def tenths(sizes: Sequence[int], count: int) -> list[int]:
    """How many outbreaks reached under a tenth of the ``count`` unprotected, one to two tenths … nine tenths or more."""
    out = [0] * 10
    for size in sizes:
        out[min(9, 10 * size // count)] += 1
    return out
