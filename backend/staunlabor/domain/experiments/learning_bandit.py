"""Which machine pays more (the page ``bandit``): two machines, each of which pays a point for a coin with a chance
nobody knows; every coin put in to find out is a coin that may go into the worse one (the multi-armed bandit).

**The measure.** Auer, Cesa-Bianchi and Fischer (Machine Learning 47 (2002) 235) call the *regret* "the expected loss
due to the fact that the policy does not always play the best machine"; with two machines it is the difference ``Δ``
of their chances times the coins that went into the worse one. The page calls it the points given away.

**How long to test** (:class:`Setup`, :func:`figures`). The rule Slivkins (arXiv 1904.07272, algorithm 1.1) calls
explore-first: ``m`` coins into each machine, then all the rest into the one that paid more often, a tie broken by a
toss. ``m`` coins go into the worse one for certain, the ``N − 2m`` that are left with the chance ``P_m`` that the
test picks the wrong one:

    V(m) = Δ·m + Δ·(N − 2m)·P_m.

``P_m`` is exact (:func:`wrong_picks`): the two counts' binomial distributions, carried from ``m`` to ``m + 1`` coin
by coin. With no test ``P_0 = ½``, and ``V(0) = Δ·N/2 = V(N/2)``: never testing and testing to the last coin give
away the same.

**Rules that go on testing** (:func:`pick`, :func:`players`): always the better so far (*greedy*); the same but for one
coin in ten, on average, into a machine drawn at random (*ε-greedy*, ``ε = 0.1``); and Auer's UCB1, "Play machine j
that maximizes x̄_j + √(2 ln n / n_j)". Each first plays both machines once. Their mean loss is counted over many
seeded players: ``Δ`` times the coins in the worse machine, which spares the scatter of the pay-outs themselves.
:func:`bounds` gives Auer's bound for UCB1 (theorem 1) and the growth ``Δ·ln n/D`` Lai and Robbins (1985, as Auer's
paper quotes them) proved no rule that is good everywhere can stay under in the long run.

**The coins fall by Mulberry32**, the site's generator, counted through by index: a machine's ``k``-th coin has the same
fate whenever it is put in (Slivkins' reward tape), so a rule playing a round again meets the visitor's own machines.

**Where it is used, soberly.** Villar, Bowden and Wason (Statistical Science 30 (2015) 199) simulated a trial of two
treatments with 148 patients (:data:`TRIAL_FIXED`, :data:`TRIAL_INDEX`): a rule of this kind gave far more of them the
better one, and showed far more seldom that it was better.

**What it leaves out.** Chances that drift, more than two machines, pay-outs of different sizes, coins whose result
comes late, the best rule for a known number of coins (Gittins), and drawing by the odds (Thompson 1933).

Pure functions over floats, the standard library only.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The chances a machine may have: never certain, so every logarithm below is finite.
LEAST_CHANCE = 0.01
MOST_CHANCE = 0.99
#: The coins the test rule may have, always an even number, so that both machines can have half.
FEWEST_COINS = 10
MOST_COINS = 1000

RULES = ("test", "greedy", "epsilon", "ucb")
#: The rules :func:`players` compares: those that need not know the coins beforehand.
LASTING = ("greedy", "epsilon", "ucb")
#: ε-greedy's share of coins put in at random; Wikipedia: "A typical parameter value might be ε = 0.1".
EPSILON = 0.1

#: The visitor's round: its coins, and how many the test rule puts into each machine first.
ROUND_COINS = 50
ROUND_TRIES = 7
#: What a round's hidden machines may be: the worse one's chance and the difference, in whole per cent.
WORSE_FROM_PCT = 10
WORSE_STEPS = 41
GAP_FROM_PCT = 10
GAP_STEPS = 26

#: The comparison's coins, its players, and after how many coins their losses are read.
LONG_RUN = 10_000
PLAYERS = 100
MARKS = (2, 5, 10, 20, 30, 50, 70, 100, 150, 200, 300, 500, 700, 1000, 1500, 2000, 3000, 5000, 7000, 10_000)

#: Villar, Bowden and Wason's table 5, a cure in 30 or 50 of 100: the share of the 148 patients given the better
#: treatment and the share of trials that showed it was better, by lot in equal parts and by the Gittins index.
TRIAL_PATIENTS = 148
TRIAL_FIXED = (0.501, 0.809)
TRIAL_INDEX = (0.862, 0.364)

_STEP = 0x6D2B79F5
_MASK = 0xFFFFFFFF
#: The first draws of a seed set its hidden machines; the coins' draws follow, four for each number.
_COINS_FROM = 3


def _whole(value: int, lowest: int, highest: int, what: str) -> None:
    if value != int(value) or not lowest <= value <= highest:
        raise ValueError(f"{what} is a whole number from {lowest} to {highest}")


def _chance(value: float) -> None:
    if not LEAST_CHANCE <= value <= MOST_CHANCE:
        raise ValueError(f"a machine's chance is from {LEAST_CHANCE} to {MOST_CHANCE}")


@dataclass(frozen=True)
class Setup:
    """Two machines, the coins, how many go into each to test them, and the players' seed."""

    chance_a: float = 0.6
    chance_b: float = 0.4
    coins: int = 100
    tries: int = 3
    seed: int = 1933

    def __post_init__(self) -> None:
        _chance(self.chance_a)
        _chance(self.chance_b)
        _whole(self.coins, FEWEST_COINS, MOST_COINS, "the coins")
        if self.coins % 2:
            raise ValueError("the coins are an even number")
        _whole(self.tries, 0, self.coins // 2, "the coins to test each machine")
        _whole(self.seed, 0, _MASK, "a seed")


@dataclass(frozen=True)
class BanditFigures:
    """The page's numbers for one test length, in points where not said otherwise."""

    #: The difference of the two chances.
    gap: float
    #: The chance that the test picks the worse machine.
    wrong: float
    #: Given away while testing, and afterwards by a wrong pick; their sum.
    testing: float
    picking: float
    waste: float
    #: What the coins bring on average.
    points: float
    #: The test length that gives away the least, and what it gives away.
    best_tries: int
    best_waste: float


def wrong_picks(better: float, worse: float, most: int) -> list[float]:
    """The chance that a test of ``m`` coins in each machine picks the worse one, for ``m = 0 … most``; a tie counts
    half."""
    good, bad = [1.0], [1.0]
    out = []
    for m in range(most + 1):
        under, wrong = 0.0, 0.0
        for k in range(m + 1):
            wrong += bad[k] * (under + good[k] / 2)
            under += good[k]
        out.append(wrong)
        good, bad = _one_more(good, better), _one_more(bad, worse)
    return out


def _one_more(shares: list[float], chance: float) -> list[float]:
    """The distribution of the points after one more coin."""
    lost = [s * (1 - chance) for s in shares]
    won = [s * chance for s in shares]
    return [a + b for a, b in zip([*lost, 0.0], [0.0, *won], strict=True)]


@dataclass(frozen=True)
class Bill:
    """What each test length gives away, from none to half the coins: while testing, by a wrong pick."""

    wrong: list[float]
    testing: list[float]
    picking: list[float]
    waste: list[float]


def bill(setup: Setup) -> Bill:
    better, worse = max(setup.chance_a, setup.chance_b), min(setup.chance_a, setup.chance_b)
    gap = better - worse
    wrong = wrong_picks(better, worse, setup.coins // 2)
    testing = [gap * m for m in range(len(wrong))]
    picking = [gap * (setup.coins - 2 * m) * p for m, p in enumerate(wrong)]
    return Bill(wrong, testing, picking, [t + p for t, p in zip(testing, picking, strict=True)])


def figures(setup: Setup) -> BanditFigures:
    """The page's numbers; of two machines that pay alike nothing is given away and no test is the best."""
    lengths = bill(setup)
    m = setup.tries
    best = min(range(len(lengths.waste)), key=lengths.waste.__getitem__)
    better = max(setup.chance_a, setup.chance_b)
    return BanditFigures(
        gap=better - min(setup.chance_a, setup.chance_b),
        wrong=lengths.wrong[m],
        testing=lengths.testing[m],
        picking=lengths.picking[m],
        waste=lengths.waste[m],
        points=better * setup.coins - lengths.waste[m],
        best_tries=best,
        best_waste=lengths.waste[best],
    )


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in [0, 1)."""
    state = (seed + (index + 1) * _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
    return (t ^ (t >> 14)) / 4294967296


def machines(seed: int) -> tuple[float, float]:
    """A round's hidden chances, A's and B's: 10 to 35 points in a hundred apart, never alike."""
    _whole(seed, 0, _MASK, "a seed")
    worse = WORSE_FROM_PCT + int(_draw(seed, 0) * WORSE_STEPS)
    better = worse + GAP_FROM_PCT + int(_draw(seed, 1) * GAP_STEPS)
    return (better / 100, worse / 100) if _draw(seed, 2) < 0.5 else (worse / 100, better / 100)


@dataclass(frozen=True)
class Tally:
    """What a player has seen: the coins put into each machine and the points each gave."""

    coins_a: int = 0
    coins_b: int = 0
    points_a: int = 0
    points_b: int = 0


def pays(seed: int, machine: int, number: int, chance: float) -> bool:
    """Whether machine 0 (A) or 1 (B) pays for its coin ``number`` (from 0)."""
    return _draw(seed, _COINS_FROM + 4 * number + machine) < chance


def _better_so_far(tally: Tally, toss: float) -> int:
    lead = tally.points_a * tally.coins_b - tally.points_b * tally.coins_a
    if lead == 0:
        return 0 if toss < 0.5 else 1
    return 0 if lead > 0 else 1


def _ucb(tally: Tally, toss: float) -> int:
    """Auer's UCB1: the machine with the higher mean plus ``√(2 ln n / n_j)``."""
    spread = 2 * math.log(tally.coins_a + tally.coins_b)
    a = tally.points_a / tally.coins_a + math.sqrt(spread / tally.coins_a)
    b = tally.points_b / tally.coins_b + math.sqrt(spread / tally.coins_b)
    if a == b:
        return 0 if toss < 0.5 else 1
    return 0 if a > b else 1


def pick(rule: str, tally: Tally, seed: int) -> int:
    """The machine ``rule`` puts the next coin into: 0 (A) or 1 (B). The test rule tests with ``ROUND_TRIES`` each."""
    if rule not in RULES:
        raise ValueError(f"a rule is one of {', '.join(RULES)}")
    first = ROUND_TRIES if rule == "test" else 1
    if min(tally.coins_a, tally.coins_b) < first:
        # Turn about, whoever put the coins in before.
        return 0 if tally.coins_a <= tally.coins_b else 1
    number = _COINS_FROM + 4 * (tally.coins_a + tally.coins_b)
    toss = _draw(seed, number + 3)
    if rule == "ucb":
        return _ucb(tally, toss)
    if rule == "epsilon" and _draw(seed, number + 2) < EPSILON:
        return 0 if toss < 0.5 else 1
    return _better_so_far(tally, toss)


def put_in(tally: Tally, machine: int, seed: int, chances: tuple[float, float]) -> Tally:
    """The tally after one more coin into ``machine``."""
    a, b, won_a, won_b = tally.coins_a, tally.coins_b, tally.points_a, tally.points_b
    if machine == 0:
        return Tally(a + 1, b, won_a + pays(seed, 0, a, chances[0]), won_b)
    return Tally(a, b + 1, won_a, won_b + pays(seed, 1, b, chances[1]))


@dataclass(frozen=True)
class Players:
    """One rule's players: the points given away on average after each of ``MARKS`` coins, and the share of the
    players who had put more than half of all their coins into the worse machine at the end."""

    waste: list[float]
    stuck: float


def players(rule: str, chances: tuple[float, float], seed: int, count: int, coins: int = LONG_RUN) -> Players:
    """``count`` players of one rule, player ``i`` from the seed ``seed + i``."""
    for chance in chances:
        _chance(chance)
    _whole(seed, 0, _MASK, "a seed")
    _whole(count, 1, PLAYERS, "the players")
    _whole(coins, MARKS[0], LONG_RUN, "the coins")
    marks = [mark for mark in MARKS if mark <= coins]
    gap = abs(chances[0] - chances[1])
    lost = [0] * len(marks)
    stuck = 0
    for i in range(count):
        own = (seed + i) & _MASK
        tally = Tally()
        at = 0
        for n in range(1, coins + 1):
            tally = put_in(tally, pick(rule, tally, own), own, chances)
            if at < len(marks) and n == marks[at]:
                lost[at] += tally.coins_b if chances[0] >= chances[1] else tally.coins_a
                at += 1
        in_worse = tally.coins_b if chances[0] >= chances[1] else tally.coins_a
        stuck += 2 * in_worse > coins
    return Players([gap * x / count for x in lost], stuck / count if gap > 0 else 0.0)


@dataclass(frozen=True)
class Bounds:
    #: Lai and Robbins' growth, ``Δ·ln n/D``, and Auer's bound for UCB1, in points.
    floor: float
    ceiling: float


def bounds(chances: tuple[float, float], coins: int) -> Bounds:
    """The two bounds after ``coins`` coins; none is needed where nothing can be given away."""
    for chance in chances:
        _chance(chance)
    _whole(coins, 1, LONG_RUN, "the coins")
    better, worse = max(chances), min(chances)
    gap = better - worse
    if gap == 0:
        return Bounds(0.0, 0.0)
    distance = worse * math.log(worse / better) + (1 - worse) * math.log((1 - worse) / (1 - better))
    growth = math.log(coins)
    return Bounds(gap * growth / distance, 8 * growth / gap + (1 + math.pi**2 / 3) * gap)
