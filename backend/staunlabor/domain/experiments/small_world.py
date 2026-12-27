"""A few long links, and everyone is near: how many handshakes lead from one person to another. The page ``smallworld``.

The model is the one of D. J. Watts and S. H. Strogatz, "Collective dynamics of 'small-world' networks", Nature 393 (1998), 440:
people on a ring, each acquainted with the ``friends`` nearest; then some of these links are moved, one end staying where it is and
the other going to anyone in the ring, "with duplicate edges forbidden".

* :func:`moves` — every link's move, in the order in which they are made. The paper goes round the ring and moves each link with a
  probability; here the links are shuffled and moved one after the other, so that a town with one more moved link is the same town
  and one link more (ours). A share ``p`` of the links moved stands for the paper's probability ``p``.
* :func:`town` — who knows whom after the first so many moves.
* :func:`handshakes` and :func:`way` — how many handshakes lead from one person to every other, and one shortest way.
* :func:`measure` — the paper's two figures: the handshakes on the shortest way, averaged over all pairs (its ``L``), and the share of
  a person's acquaintances who know each other, averaged over all persons (its ``C``); besides, the farthest pair.
* :func:`curve` — both figures while more and more links are moved, the paper's figure 2 for one town.
* :func:`ring_rule` and :func:`random_rule` — the paper's two limits, ``n/2k`` for the ring and ``ln n/ln k`` for links at random.
* :data:`CHAINS` — what was measured: the 64 letters that arrived in J. Travers and S. Milgram, "An Experimental Study of the Small
  World Problem", Sociometry 32 (1969), 425, figure 1, read off by eye.

Left out: that some people know very many and most know few; that acquaintances live near each other in two dimensions, share a job
or a family; that a link is stronger or weaker; and that nobody sees the whole net, so that a real letter need not take the shortest way.
"""

from __future__ import annotations

import math
from collections.abc import Callable, Sequence
from dataclasses import dataclass

#: The sizes of ring and of circles of acquaintances the page offers.
PEOPLE = (20, 100, 500)
FRIENDS = (4, 6, 10)

#: Travers and Milgram 1969, figure 1: the letters that arrived after 1, 2, 3 … 10 people in between; 64 in all.
CHAINS = (2, 3, 8, 14, 8, 16, 6, 2, 2, 3)


#: For the estimate of the whole world, both assumed: its people, and how many each of them knows.
WORLD = 8e9
WORLD_FRIENDS = 100


@dataclass(frozen=True)
class Setup:
    """The page's start: the people, whom each knows, the links moved, the other person's place, and the dice."""

    people: int = 100
    friends: int = 4
    moved: int = 0
    other: int = 50
    seed: int = 5


@dataclass(frozen=True)
class Net:
    """What a town is like: the mean number of handshakes over all pairs that a way joins, the most between two of them, the share of
    acquaintances who know each other, and the pairs no way joins."""

    mean: float
    farthest: int
    clique: float
    apart: int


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


def _ring(people: int, friends: int) -> list[tuple[int, int]]:
    """The ring's links: everyone with the nearest clockwise, then with the second nearest, and so on."""
    if people not in PEOPLE or friends not in FRIENDS:
        raise ValueError(f"people {PEOPLE}, acquaintances {FRIENDS}")
    return [(i, (i + reach) % people) for reach in range(1, friends // 2 + 1) for i in range(people)]


def moves(people: int, friends: int, seed: int) -> list[tuple[int, int, int]]:
    """Every link once, in the order of the moves: who keeps it, whom it leaves and whom it goes to."""
    links = _ring(people, friends)
    known = [set[int]() for _ in range(people)]
    for a, b in links:
        known[a].add(b)
        known[b].add(a)
    draw = _mulberry(seed)
    for i in range(len(links) - 1, 0, -1):
        j = math.floor(draw() * (i + 1))
        links[i], links[j] = links[j], links[i]
    out = []
    for a, old in links:
        free = [b for b in range(people) if b != a and b not in known[a]]
        # Nobody left to get to know: the link stays.
        new = free[math.floor(draw() * len(free))] if free else old
        known[a].remove(old)
        known[old].remove(a)
        known[a].add(new)
        known[new].add(a)
        out.append((a, old, new))
    return out


def town(people: int, plan: Sequence[tuple[int, int, int]], moved: int) -> list[list[int]]:
    """Whom everyone knows, in order, after the first ``moved`` moves of ``plan``."""
    if not 0 <= moved <= len(plan):
        raise ValueError(f"from 0 to {len(plan)} links moved")
    known: list[list[int]] = [[] for _ in range(people)]
    for i, (a, old, new) in enumerate(plan):
        b = new if i < moved else old
        known[a].append(b)
        known[b].append(a)
    return [sorted(row) for row in known]


def handshakes(known: Sequence[Sequence[int]], start: int) -> list[int]:
    """The handshakes from ``start`` to everyone, -1 where no way leads."""
    far = [-1] * len(known)
    far[start] = 0
    row = [start]
    for a in row:
        for b in known[a]:
            if far[b] < 0:
                far[b] = far[a] + 1
                row.append(b)
    return far


def way(known: Sequence[Sequence[int]], start: int, end: int) -> list[int]:
    """One shortest way from ``start`` to ``end``, both ends in it; empty where none leads."""
    far = handshakes(known, end)
    if far[start] < 0:
        return []
    out = [start]
    while out[-1] != end:
        here = out[-1]
        out.append(next(b for b in known[here] if far[b] == far[here] - 1))
    return out


def _clique(known: Sequence[Sequence[int]]) -> float:
    """The share of a person's acquaintances who know each other, averaged over all persons."""
    sets = [set(row) for row in known]
    total = 0.0
    for row in known:
        pairs = len(row) * (len(row) - 1) / 2
        joined = sum(b in sets[a] for i, a in enumerate(row) for b in row[i + 1 :])
        total += joined / pairs
    return total / len(known)


def measure(known: Sequence[Sequence[int]]) -> Net:
    """The two figures of the paper, the farthest pair and the pairs without a way."""
    total = joined = farthest = 0
    for start in range(len(known)):
        for far in handshakes(known, start):
            if far > 0:
                total += far
                joined += 1
                farthest = max(farthest, far)
    ways = len(known) * (len(known) - 1)
    return Net(total / joined, farthest, _clique(known), (ways - joined) // 2)


def curve(people: int, plan: Sequence[tuple[int, int, int]]) -> list[tuple[int, float, float]]:
    """The mean number of handshakes and the share of acquaintances who know each other, for 0, 1, 2, 3, 4, 6, 9 … links moved."""
    out = []
    moved = 0
    while True:
        net = measure(town(people, plan, moved))
        out.append((moved, net.mean, net.clique))
        if moved == len(plan):
            return out
        moved = min(len(plan), moved + max(1, moved // 2))


def ring_rule(people: float, friends: float) -> float:
    """The paper's mean number of handshakes on a large ring without a moved link: ``n/2k``."""
    return people / (2 * friends)


def random_rule(people: float, friends: float) -> float:
    """The paper's mean number of handshakes with the links at random: ``ln n/ln k``."""
    return math.log(people) / math.log(friends)


def letters() -> float:
    """The mean number of people in between, over the 64 letters that arrived."""
    return sum(between * count for between, count in enumerate(CHAINS, 1)) / sum(CHAINS)
