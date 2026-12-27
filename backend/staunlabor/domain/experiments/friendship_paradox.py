"""Your friends have more friends than you: how a mean over people differs from a mean over friends. The page ``friendsfriends``.

The observation and its reckoning are S. L. Feld's, "Why Your Friends Have More Friends Than You Do", American Journal of Sociology 96
(1991), 1464: whoever has many friends stands in many circles of friends, and so counts there many times.

* :func:`circle` — the friendships the page starts from: Feld's eight girls (his figure 1), his six people among whom most have *more*
  friends than their friends (his figure 5), a star of ten (his footnote 7), and a town drawn at random.
* :func:`befriend` — one friendship made or ended by the reader.
* :func:`compare` — the mean over people, over all friends on all lists (``Σx²/Σx``, his "mean number of friends of friends") and over
  people of the mean of their friends; and how many have fewer friends than that mean, more, or as many.
* :func:`draws` — a person drawn, then one of that person's friends, again and again: what R. Cohen, S. Havlin and D. ben-Avraham,
  Phys. Rev. Lett. 91 (2003), 247901, propose for vaccinating.
* :func:`tally` — the two means from a count of people by their number of friends; :data:`MARKETVILLE` is Feld's figure 3a.

The town is ours: 40 people, each with a weight ``rank^(−uneven)``; everyone gets a first friend, then friendships are added between two
people drawn by weight. Who has no friend left is counted apart and enters no mean, as Feld counts only those with a friend.

Left out: why people become friends, that friends of one person tend to know each other, that the popular befriend the popular, and
friendships that only one of the two would name.
"""

from __future__ import annotations

import math
from collections.abc import Callable, Sequence
from dataclasses import dataclass

#: Feld 1991, figure 1: Betty, Sue, Alice, Jane, Dale, Tina, Carol, Pam; clockwise as the page draws them.
_EIGHT = ((0, 1), (1, 2), (1, 7), (1, 4), (2, 3), (2, 7), (2, 4), (3, 4), (7, 6), (6, 5))
#: Feld 1991, figure 5: two with two friends each, four with three each.
_SIX = ((0, 1), (0, 5), (3, 2), (3, 4), (1, 2), (2, 4), (4, 5), (5, 1))
#: One who is everyone's friend, and nine who know nobody else.
_STAR = tuple((0, i) for i in range(1, 10))

#: The people of each net.
PEOPLE = {"eight": 8, "star": 10, "six": 6, "town": 40}
#: The town's friendships, at least and at most.
FEWEST_LINKS = 40
MOST_LINKS = 160

#: Feld 1991, figure 3a: how many of Marketville's girls have 1, 2, 3 … 7 friends; 146 in all.
MARKETVILLE = (29, 53, 26, 20, 14, 3, 1)

Link = tuple[int, int]


@dataclass(frozen=True)
class Setup:
    """The page's start: which net, and for the town how unevenly friendships fall, how many there are, and the dice."""

    net: str = "eight"
    uneven: float = 0.8
    links: int = 80
    seed: int = 1


@dataclass(frozen=True)
class Means:
    """The mean number of friends over people, its spread (standard deviation), the mean over all friends on all lists, the mean over
    people of the mean of their friends; and how many have fewer friends than their friends' mean, more, as many, or none at all."""

    mean: float
    spread: float
    listed: float
    each: float
    fewer: int
    more: int
    same: int
    alone: int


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


def _town(uneven: float, links: int, seed: int) -> list[Link]:
    """The town's friendships, in the order in which they are made."""
    if not (0 <= uneven <= 1 and FEWEST_LINKS <= links <= MOST_LINKS):
        raise ValueError(f"unevenness from 0 to 1, from {FEWEST_LINKS} to {MOST_LINKS} friendships")
    people = PEOPLE["town"]
    weights = [(rank + 1) ** -uneven for rank in range(people)]
    total = sum(weights)
    draw = _mulberry(seed)

    def pick() -> int:
        left = draw() * total
        for person, weight in enumerate(weights):
            left -= weight
            if left < 0:
                return person
        return people - 1

    out: list[Link] = []
    known = [set[int]() for _ in range(people)]

    def join(a: int, b: int) -> None:
        if a != b and b not in known[a]:
            known[a].add(b)
            known[b].add(a)
            out.append((a, b))

    for person in range(people):
        while not known[person]:
            join(person, pick())
    while len(out) < links:
        join(pick(), pick())
    return out


def circle(setup: Setup) -> list[Link]:
    """The friendships the page starts from."""
    if setup.net == "town":
        return _town(setup.uneven, setup.links, setup.seed)
    fixed = {"eight": _EIGHT, "star": _STAR, "six": _SIX}
    if setup.net not in fixed:
        raise ValueError(f"a net is one of {', '.join(PEOPLE)}")
    return list(fixed[setup.net])


def befriend(links: Sequence[Link], a: int, b: int) -> list[Link]:
    """The same friendships with the one between ``a`` and ``b`` ended, or made where there was none."""
    if a == b:
        raise ValueError("a friendship takes two people")
    kept = [link for link in links if set(link) != {a, b}]
    return kept if len(kept) < len(links) else [*kept, (a, b)]


def lists(links: Sequence[Link], people: int) -> list[list[int]]:
    """Everyone's friends, in order."""
    known: list[list[int]] = [[] for _ in range(people)]
    for a, b in links:
        known[a].append(b)
        known[b].append(a)
    return [sorted(row) for row in known]


def friends_mean(known: Sequence[Sequence[int]], person: int) -> float:
    """The mean number of friends of one person's friends; 0 for who has none."""
    row = known[person]
    return sum(len(known[b]) for b in row) / len(row) if row else 0.0


def compare(known: Sequence[Sequence[int]]) -> Means:
    """The three means, and who has fewer friends than the mean of their friends."""
    counts = [len(row) for row in known if row]
    if not counts:
        raise ValueError("at least one friendship")
    mean, listed, spread = tally([counts.count(k) for k in range(1, max(counts) + 1)])
    each = 0.0
    fewer = more = 0
    for person, row in enumerate(known):
        if row:
            each += friends_mean(known, person)
            # In whole numbers, so that "as many" is not lost to rounding.
            total = sum(len(known[b]) for b in row)
            fewer += len(row) ** 2 < total
            more += len(row) ** 2 > total
    people = len(counts)
    return Means(mean, spread, listed, each / people, fewer, more, people - fewer - more, len(known) - people)


def tally(counts: Sequence[int]) -> tuple[float, float, float]:
    """From how many people have 1, 2, 3 … friends: the mean over people, the mean over all friends on all lists, and the spread."""
    people = sum(counts)
    ends = sum(k * n for k, n in enumerate(counts, 1))
    squares = sum(k * k * n for k, n in enumerate(counts, 1))
    mean = ends / people
    return mean, squares / ends, math.sqrt(max(0.0, squares / people - mean * mean))


def draws(known: Sequence[Sequence[int]], seed: int, times: int) -> list[Link]:
    """So many times a person who has a friend, drawn evenly, and one of that person's friends, drawn evenly."""
    some = [person for person, row in enumerate(known) if row]
    if not some:
        raise ValueError("at least one friendship")
    draw = _mulberry(seed)
    out = []
    for _ in range(times):
        person = some[math.floor(draw() * len(some))]
        row = known[person]
        out.append((person, row[math.floor(draw() * len(row))]))
    return out
