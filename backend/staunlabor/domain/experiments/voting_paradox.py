"""Three counts, three winners (the page ``vote``): the same ballots, on which every voter has put
three choices in order, counted in three ways, and each choice held against each other one.

**The counts** (:func:`figures`), as the Stanford Encyclopedia of Philosophy states them ("Voting
Methods", §1 and §2.1). *Most votes* (plurality): the most first places win. *Run-off*: whoever has more
than half of the first places wins at once; otherwise the two with the most meet, and every ballot goes to
the one it has further up. *Points* (Borda): two for a first place, one for a second, none for a last.
Where two stand equal at a place that decides, there is no winner: a real rule would draw lots or vote again.

**The duels.** For every two choices, how many ballots have one above the other. A choice that wins both of
its duels is what the literature calls a Condorcet winner. There need not be one: with a third each of ABC,
BCA and CAB, A beats B, B beats C and C beats A (Condorcet's paradox, his *Essai* of 1785).

**A second place's worth** (:func:`weighted`). Most votes and points are one rule with another number in it:
one point for a first place and ``g`` for a second, ``g`` naught or a half. :func:`turns_at` is the least ``g``
at which the one with the most votes is no longer alone in front.

**How often a circle** (:func:`cycle_share`, :func:`cycles_drawn`). Voters who draw one of the six orders by
lot: the share of such elections that go round in a circle, exactly by the recurrence in Wikipedia's
"Condorcet paradox", 1 in 18 for three voters, 8.69 % for 101, towards ``3·arccos(1/3)/2π − 1/2`` = 8.77 % for ever
more; and counted, by seeded draws.

**What it leaves out.** Real voters do not draw lots: 883 real elections among three candidates had 0.7 %
circles (Tideman and Plassmann 2012, by Wikipedia). Ballots with a choice left blank or two put equal; more than three choices;
voters who write down another order than their own because they know the rule; rules on marks instead of orders.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass

from staunlabor.domain.experiments.dilemma import draw

#: The six orders three choices can stand in, 0, 1 and 2 for A, B and C.
ORDERS = ((0, 1, 2), (0, 2, 1), (1, 0, 2), (1, 2, 0), (2, 0, 1), (2, 1, 0))
#: Each choice's duel with the next one round: A with B, B with C, C with A.
DUELS = ((0, 1), (1, 2), (2, 0))
#: The most ballots of one order.
MOST_BALLOTS = 40

#: Elections by lot: an odd number of voters, up to this many; so many elections at once, so many at most.
MOST_VOTERS = 101
BATCH = 100
MOST_ELECTIONS = 10_000
SEED = 1785

#: What the share of circles tends to for ever more voters by lot.
LIMIT = 3 * math.acos(1 / 3) / (2 * math.pi) - 1 / 2
#: Real elections among three candidates, and how many in a hundred went round (Wikipedia, "Condorcet paradox",
#: §Empirical studies, after Tideman and Plassmann 2012); only the text names them.
REAL_ELECTIONS = 883
REAL_CIRCLES_PCT = 0.7


@dataclass(frozen=True)
class Setup:
    """The page's start: how many ballots of each of the ``ORDERS`` (the example of the Stanford
    Encyclopedia's §2.1), and how many voters an election by lot has."""

    votes: tuple[int, ...] = (1, 7, 0, 7, 0, 6)
    voters: int = MOST_VOTERS

    def __post_init__(self) -> None:
        if len(self.votes) != len(ORDERS) or any(not 0 <= n <= MOST_BALLOTS for n in self.votes):
            raise ValueError(f"there are six orders of 0 to {MOST_BALLOTS} ballots each")
        if sum(self.votes) < 1:
            raise ValueError("there is at least one ballot")
        _check_voters(self.voters)


@dataclass(frozen=True)
class VoteFigures:
    ballots: int
    #: First and second places of A, B and C.
    firsts: tuple[int, ...]
    seconds: tuple[int, ...]
    #: For each of the ``DUELS``, how many ballots have the first named above the other.
    ahead: tuple[int, ...]
    points: tuple[int, ...]
    #: The three counts' winners, None where two stand equal.
    by_most: int | None
    by_runoff: int | None
    by_points: int | None
    #: The two that meet in the run-off; none if the first round decides, or if it is not settled who they are.
    finalists: tuple[int, ...]
    #: Who wins both duels.
    champion: int | None
    #: 1 if A beats B beats C beats A, −1 the other way round, 0 if they do not go round.
    circle: int
    #: What a second place has to be worth, in first places, for the one with the most votes to be no longer
    #: alone in front; None if that needs more than a first place's worth, or if nobody is alone in front.
    turns_at: float | None


def _check_voters(voters: int) -> None:
    if not 3 <= voters <= MOST_VOTERS or voters % 2 == 0:
        raise ValueError(f"an odd number of voters from 3 to {MOST_VOTERS}")


def _alone(scores: Sequence[float]) -> int | None:
    """Who has the highest score, if only one has it."""
    best = max(scores)
    return scores.index(best) if scores.count(best) == 1 else None


def _above(votes: Sequence[int], one: int, other: int) -> int:
    """Ballots that have ``one`` above ``other``."""
    return sum(n for n, order in zip(votes, ORDERS, strict=True) if order.index(one) < order.index(other))


def _runoff(votes: Sequence[int], firsts: tuple[int, ...]) -> tuple[tuple[int, ...], int | None]:
    """The two that meet, and who wins."""
    leader = _alone(firsts)
    if leader is not None and 2 * firsts[leader] > sum(votes):
        return (), leader
    out = _alone(tuple(-n for n in firsts))
    if out is None:
        return (), None
    one, other = (k for k in range(3) if k != out)
    lead = 2 * _above(votes, one, other) - sum(votes)
    return (one, other), None if lead == 0 else one if lead > 0 else other


def _turns_at(firsts: tuple[int, ...], seconds: tuple[int, ...]) -> float | None:
    leader = _alone(firsts)
    if leader is None:
        return None
    level = [
        (firsts[leader] - firsts[k]) / (seconds[k] - seconds[leader])
        for k in range(3)
        if seconds[k] - seconds[leader] >= firsts[leader] - firsts[k] > 0
    ]
    return min(level, default=None)


def figures(setup: Setup) -> VoteFigures:
    votes = setup.votes
    firsts, seconds = (
        tuple(sum(n for n, order in zip(votes, ORDERS, strict=True) if order[place] == k) for k in range(3))
        for place in (0, 1)
    )
    ahead = tuple(_above(votes, one, other) for one, other in DUELS)
    leads = [2 * n - sum(votes) for n in ahead]
    points = tuple(2 * first + second for first, second in zip(firsts, seconds, strict=True))
    finalists, by_runoff = _runoff(votes, firsts)
    return VoteFigures(
        ballots=sum(votes),
        firsts=firsts,
        seconds=seconds,
        ahead=ahead,
        points=points,
        by_most=_alone(firsts),
        by_runoff=by_runoff,
        by_points=_alone(points),
        finalists=finalists,
        # k's own duel won, and the one the choice before it has with k lost for that one.
        champion=next((k for k in range(3) if leads[k] > 0 and leads[k - 1] < 0), None),
        circle=1 if min(leads) > 0 else -1 if max(leads) < 0 else 0,
        turns_at=_turns_at(firsts, seconds),
    )


def weighted(setup: Setup) -> list[tuple[float, ...]]:
    """What A, B and C score at one point for a first place and ``g`` for a second: rows of ``g`` from naught
    to 1 and the three scores."""
    f = figures(setup)
    return [(g / 20, *(a + g / 20 * b for a, b in zip(f.firsts, f.seconds, strict=True))) for g in range(21)]


# ── elections by lot ─────────────────────────────────────────────────────────


def cycle_share(voters: int) -> float:
    """The share of elections that go round in a circle when each voter draws one of the six orders."""
    _check_voters(voters)
    # ahead[i][j]: the chance that i of the voters so far have A above B, and j have B above C.
    ahead = [[1.0]]
    for n in range(1, voters + 1):
        ahead = [
            [
                (ahead[i][j] if i < n and j < n else 0.0) / 6
                + (ahead[i - 1][j] if i > 0 and j < n else 0.0) / 3
                + (ahead[i][j - 1] if i < n and j > 0 else 0.0) / 3
                + (ahead[i - 1][j - 1] if i > 0 and j > 0 else 0.0) / 6
                for j in range(n + 1)
            ]
            for i in range(n + 1)
        ]
    more = voters // 2 + 1
    return 3 * sum(p for row in ahead[more:] for p in row[more:]) - 1 / 2


def cycles_drawn(voters: int, batch: int) -> int:
    """How many of the ``BATCH`` elections number ``batch`` (from 0) go round in a circle, their voters drawn by lot."""
    _check_voters(voters)
    if not 0 <= batch < MOST_ELECTIONS // BATCH:
        raise ValueError(f"at most {MOST_ELECTIONS} elections are drawn")
    circles = 0
    for election in range(batch * BATCH, (batch + 1) * BATCH):
        votes = [0] * len(ORDERS)
        for voter in range(voters):
            votes[int(draw(SEED, election * voters + voter) * len(ORDERS))] += 1
        ahead = [2 * _above(votes, one, other) > voters for one, other in DUELS]
        circles += all(ahead) or not any(ahead)
    return circles
