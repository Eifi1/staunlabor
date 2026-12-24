"""Who goes with whom: as many apprentices as firms, a list of wishes each, and a round of
asking and putting off that leaves no two who would rather have each other.

**The task.** ``n`` apprentices and ``n`` firms with one place each, 2 to 6 of either.
Everybody ranks all of the other side, without ties. Placed are they in pairs. Two who are
not a pair *would rather have each other* if each stands higher on the other's list than
the one the other has (:func:`rather`); a placing without such two is *stable*. "we call a
set of marriages unstable […] if under it there are a man and a woman who are not married
to each other but prefer each other to their actual mates" (D. Gale and L. S. Shapley,
"College Admissions and the Stability of Marriage", American Mathematical Monthly 69,
1962, 9–15, §3). Before everybody is placed, only those who are count here.

**The round of asking** (:class:`Asking`, :func:`asks`, :func:`answered`), their proof that
a stable placing always exists. In a round everyone of the asking side without a place asks
the next on the own list; everyone asked keeps the best so far, on call only, and refuses
the rest for good. It ends when nobody is refused any more. Either side may ask.

**All placings** (:func:`stable`): the ``n!`` ways to pair them, tried one by one, at most
720, and those that are stable kept: a second way to the same end, which also shows how
many there are and that the round finds the best of them for those who ask, the worst for
those asked.

**How long it takes** (:func:`most_asks`, :func:`most_rounds`). No asker is
refused by all but the last, since the round is over as soon as the last of those asked
has an asker: ``n(n−1) + 1`` asks at most (K. Wayne's slides to Kleinberg and Tardos),
and as the first round takes ``n`` of them and every later one at least one,
``n² − 2n + 2`` rounds at most (Gale and Shapley's figure).

**Many of them** (:func:`crowd`). With lists drawn by chance, everyone's place of the own
partner on the own list, averaged over some runs. An asker has asked as many as the
partner's place says; on average that is at most ``1 + 1/2 + … + 1/n`` (Wilson 1972, after
V. Knoblauch, "Marriage Matching: A Conjecture of Donald Knuth", 2007). Chance is
Mulberry32 (galton's and others', written again here so a change there unchecks nothing
here), whose 32-bit steps a browser repeats bit for bit.

**What it leaves out.** Firms with several places, sides of unequal size, lists that name
only some of the others: the paper's round deals with all three. Ties; couples who want two
places near each other, for whom there need be no stable placing; what a wish list costs to
make, and whether it is honest; and one group that pairs up within itself, where a stable
answer may not exist (the paper's four room-mates).
"""

from __future__ import annotations

from collections.abc import Sequence
from dataclasses import dataclass
from itertools import permutations

LEAST = 2
MOST = 6
MOST_SEED = 2**32 - 1
NOBODY = -1
SIDES = ("apprentices", "firms")

#: The trick's chart: so many on each side, averaged over so many drawings from this seed.
CROWDS = (5, 10, 20, 50, 100)
CROWD_RUNS = 60
CROWD_SEED = 1962

#: Mulberry32's step, added to the state for every draw, and the 32 bits kept.
_STEP = 0x6D2B79F5
_MASK = 0xFFFFFFFF

#: Everyone's list of the other side, best first, counted from 0.
Lists = tuple[tuple[int, ...], ...]
#: Each apprentice's firm, or NOBODY.
Placing = tuple[int, ...]


@dataclass(frozen=True)
class Wishes:
    apprentices: Lists
    firms: Lists

    def __post_init__(self) -> None:
        n = len(self.apprentices)
        everybody = list(range(n))
        if not LEAST <= n <= MOST or len(self.firms) != n:
            raise ValueError(f"there are {LEAST} to {MOST} apprentices and as many firms")
        if any(sorted(wishes) != everybody for wishes in (*self.apprentices, *self.firms)):
            raise ValueError("a list names everyone of the other side once")

    def of(self, side: str) -> Lists:
        if side not in SIDES:
            raise ValueError(f"those who ask are the {SIDES[0]} or the {SIDES[1]}")
        return self.apprentices if side == SIDES[0] else self.firms


@dataclass(frozen=True)
class Task:
    """The page's start: so many of either side, the seed of their lists, and who asks."""

    n: int = 5
    seed: int = 349
    ask: str = SIDES[0]

    def __post_init__(self) -> None:
        drawn(self.n, self.seed).of(self.ask)


def _lists(text: str) -> Lists:
    return tuple(tuple(int(name) - 1 for name in row) for row in text.split())


#: The checks' lists. ``three``, ``four`` and ``ten``: Gale and Shapley's examples 1 and 2 and
#: the one "which requires ten iterations", their men the apprentices A to D. ``slowest``:
#: K. Wayne's slide for the most proposals five can need. ``doctors``: the picture of the
#: Nobel committee's popular text, doctors 1 to 3 the apprentices.
EXAMPLES: dict[str, Wishes] = {
    "three": Wishes(_lists("123 231 312"), _lists("231 312 123")),
    "four": Wishes(_lists("1234 1432 2134 4231"), _lists("4312 2413 4123 3214")),
    "ten": Wishes(_lists("1234 1234 2314 3124"), _lists("3412 4123 1234 4312")),
    "slowest": Wishes(_lists("12345 23415 34125 41235 12345"), _lists("23451 34512 45123 51234 12345")),
    "doctors": Wishes(_lists("123 123 132"), _lists("123 132 123")),
}


# ── lists drawn by chance ────────────────────────────────────────────────────


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in [0, 1)."""
    state = (seed + (index + 1) * _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK
    return (t ^ (t >> 14)) / 4294967296


def _shuffled(n: int, seed: int) -> tuple[Lists, Lists]:
    """Both sides' lists, each order as likely as any other (Fisher and Yates)."""
    lists = []
    index = 0
    for _ in range(2 * n):
        wishes = list(range(n))
        for last in range(n - 1, 0, -1):
            other = int(_draw(seed, index) * (last + 1))
            index += 1
            wishes[last], wishes[other] = wishes[other], wishes[last]
        lists.append(tuple(wishes))
    return tuple(lists[:n]), tuple(lists[n:])


def drawn(n: int, seed: int) -> Wishes:
    if not LEAST <= n <= MOST:
        raise ValueError(f"there are {LEAST} to {MOST} apprentices and as many firms")
    if not 0 <= seed <= MOST_SEED:
        raise ValueError("the seed is a whole number of 32 bits")
    return Wishes(*_shuffled(n, seed))


# ── who would rather have whom ───────────────────────────────────────────────


def rather(wishes: Wishes, placing: Sequence[int]) -> tuple[tuple[int, int], ...]:
    """The apprentices and firms, both placed, who would rather have each other."""
    placed = [firm for firm in placing if firm != NOBODY]
    n = len(wishes.firms)
    if len(placing) != n or len(set(placed)) != len(placed) or not set(placed) <= set(range(n)):
        raise ValueError("a placing gives each apprentice a firm of their own or none")
    out = []
    for apprentice, firm in enumerate(placing):
        if firm == NOBODY:
            continue
        mine = wishes.apprentices[apprentice]
        for better in mine[: mine.index(firm)]:
            theirs = wishes.firms[better]
            if better in placed and theirs.index(apprentice) < theirs.index(placing.index(better)):
                out.append((apprentice, better))
    return tuple(out)


def stable(wishes: Wishes) -> tuple[Placing, ...]:
    """Every stable placing, found among all ``n!``."""
    return tuple(p for p in permutations(range(len(wishes.firms))) if not rather(wishes, p))


def places(wishes: Wishes, placing: Placing) -> tuple[tuple[int, ...], tuple[int, ...]]:
    """On which place of the own list the partner stands, counted from 1, 0 without one:
    the apprentices', then the firms'."""
    firms = [0] * len(placing)
    for apprentice, firm in enumerate(placing):
        if firm != NOBODY:
            firms[firm] = wishes.firms[firm].index(apprentice) + 1
    apprentices = (0 if f == NOBODY else wishes.apprentices[a].index(f) + 1 for a, f in enumerate(placing))
    return tuple(apprentices), tuple(firms)


# ── the round of asking ──────────────────────────────────────────────────────


@dataclass(frozen=True)
class Asking:
    """After ``rounds`` rounds: whom everyone asked keeps, and how often each asker was refused."""

    kept: tuple[int, ...]
    refused: tuple[int, ...]
    rounds: int = 0
    asked: int = 0


def begin(n: int) -> Asking:
    return Asking((NOBODY,) * n, (0,) * n)


def asks(wishes: Wishes, side: str, asking: Asking) -> tuple[tuple[int, int], ...]:
    """Who asks whom in the next round; nobody once everyone is kept."""
    lists = wishes.of(side)
    free = (asker for asker in range(len(lists)) if asker not in asking.kept)
    return tuple((asker, lists[asker][asking.refused[asker]]) for asker in free)


def answered(wishes: Wishes, side: str, asking: Asking) -> Asking:
    """One round on: each one asked keeps the best and refuses the rest."""
    now = asks(wishes, side, asking)
    if not now:
        return asking
    theirs = wishes.firms if side == SIDES[0] else wishes.apprentices
    kept, refused = list(asking.kept), list(asking.refused)
    for asker, asked in now:
        other = kept[asked]
        best = asker if other == NOBODY else min(asker, other, key=theirs[asked].index)
        for no in {asker, other} - {best, NOBODY}:
            refused[no] += 1
        kept[asked] = best
    return Asking(tuple(kept), tuple(refused), asking.rounds + 1, asking.asked + len(now))


def to_the_end(wishes: Wishes, side: str) -> Asking:
    asking = begin(len(wishes.firms))
    while asks(wishes, side, asking):
        asking = answered(wishes, side, asking)
    return asking


def placing_of(side: str, asking: Asking) -> Placing:
    """Each apprentice's firm as the round has it, whoever asks."""
    if side != SIDES[0]:
        return asking.kept
    return tuple(asking.kept.index(a) if a in asking.kept else NOBODY for a in range(len(asking.kept)))


def most_asks(n: int) -> int:
    return n * (n - 1) + 1


def most_rounds(n: int) -> int:
    return n * n - 2 * n + 2


# ── many of them ─────────────────────────────────────────────────────────────


def _lone_runs(askers: Lists, asked: Lists) -> tuple[float, float]:
    """The mean places of one run in which one after the other asks: the same end as by
    rounds, whatever the order (Gale and Shapley's theorem 2), and quicker for many."""
    n = len(askers)
    rank = [[0] * n for _ in asked]
    for one, wishes in enumerate(asked):
        for place, asker in enumerate(wishes):
            rank[one][asker] = place
    kept = [NOBODY] * n
    refused = [0] * n
    for first in range(n):
        asker = first
        while asker != NOBODY:
            one = askers[asker][refused[asker]]
            other = kept[one]
            if other == NOBODY or rank[one][asker] < rank[one][other]:
                kept[one], asker = asker, other
            if asker != NOBODY:
                refused[asker] += 1
    return sum(refused) / n + 1, sum(rank[one][asker] for one, asker in enumerate(kept)) / n + 1


def crowd(n: int, runs: int = CROWD_RUNS, seed: int = CROWD_SEED) -> tuple[float, float]:
    """With ``n`` on each side and lists drawn by chance, on average over ``runs`` drawings:
    on which place of the own list askers find their partner, and on which those asked."""
    if n < 1 or runs < 1:
        raise ValueError("a crowd has someone in it and is drawn at least once")
    means = [_lone_runs(*_shuffled(n, seed + run)) for run in range(runs)]
    return sum(m[0] for m in means) / runs, sum(m[1] for m in means) / runs
