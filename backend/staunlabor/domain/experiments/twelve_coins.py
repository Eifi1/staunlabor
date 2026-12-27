"""One false among twelve (the page ``twelvecoins``): coins that all weigh the same but one, which is too light or too heavy, and
a balance that only says which pan goes down.

**What is known** is a mark for every coin: ``?`` it may be the false one, too light or too heavy; ``-`` if it is false it is too
light; ``+`` if it is false it is too heavy; ``=`` it is good. A ``?`` stands for two cases, ``-`` and ``+`` for one each: twelve
unknown coins are 24 cases ("the odd ball could be any of twelve balls, and it could be heavy or light", MacKay, *Information
Theory, Inference, and Learning Algorithms*, Cambridge 2003, section 4.1). Every case is taken as equally likely.

**A weighing** (:func:`weighing`) of as many coins against as many sorts the cases into three heaps, one for each answer of the
balance: a heavy coin on the left and a light one on the right send the left pan down, and so on; a false coin off the pans
leaves them level. What the answer tells on average is the entropy of the three shares, at most log₂ 3 bits, reached if the
heaps are equally large. Different numbers on the pans are refused: the pan with more coins goes down whichever is false.

**How many weighings** are needed to be sure of the coin and of which way it is wrong (:func:`fewest`) is worked out exactly, by
trying every weighing by the numbers of each kind of coin on the pans, and its worst answer, down to a single case. It agrees
with ``⌈log₃(2c + 3)⌉`` of Wikipedia's "Balance puzzle". With a good coin beside the others one coin more is possible.

**The balance that dodges** (:func:`answer`) has settled on no false coin and gives the answer that leaves the most weighings.

Left out: the balance's own errors, two false coins, or none; the easier question that asks for the coin alone."""

from __future__ import annotations

import math
from dataclasses import dataclass
from functools import cache
from itertools import product

#: How many coins the page has. With two no one could say which of them is the false one.
COINS = (3, 13)
#: What a coin may still be: false either way, false and light, false and heavy, good.
MARKS = "?-+="
#: The balance's answers: the left pan goes down, the right one does, they stay level.
ANSWERS = ("left", "right", "level")

#: Coins by their marks, in the order of ``MARKS``; and those on the left and on the right pan.
Counts = tuple[int, int, int, int]
Pans = tuple[Counts, Counts]


@dataclass(frozen=True)
class Setup:
    #: Coins among which one is false, and whether a good one lies beside them.
    coins: int = 12
    spare: bool = False
    #: The false coin's number, and whether it is too heavy (or too light).
    odd: int = 7
    heavy: bool = True
    #: Whether the balance has settled on no coin and answers as unhelpfully as it can.
    dodges: bool = False

    def __post_init__(self) -> None:
        if not (isinstance(self.coins, int) and COINS[0] <= self.coins <= COINS[1]):
            raise ValueError("the coins are a whole number, 3 to 13")
        if not (isinstance(self.odd, int) and 1 <= self.odd <= self.coins):
            raise ValueError("the false coin is one of the coins")


def start_marks(setup: Setup) -> str:
    """What is known before the first weighing: nothing of any coin; the good one is the last."""
    return "?" * setup.coins + "=" * setup.spare


def _counts(marks: str) -> Counts:
    if not COINS[0] <= len(marks) <= COINS[1] + 1 or set(marks) - set(MARKS):
        raise ValueError("the marks are ?, -, + or =, one for each of 3 to 14 coins")
    if "?" in marks and ("-" in marks or "+" in marks):
        raise ValueError("no weighing leaves coins of both kinds, unknown and half known")
    unknown, light, heavy, good = (marks.count(mark) for mark in MARKS)
    return unknown, light, heavy, good


def cases_left(marks: str) -> int:
    """In how many ways a coin may still be the false one."""
    unknown, light, heavy, _ = _counts(marks)
    return 2 * unknown + light + heavy


def _split(all_coins: Counts, pans: Pans) -> tuple[Counts, Counts, Counts]:
    """What each answer leaves, as counts: the left pan down, the right one down, level."""
    total = sum(all_coins)
    (lu, ll, lh, _), (ru, rl, rh, _) = pans
    left = (0, ru + rl, lu + lh)
    right = (0, lu + ll, ru + rh)
    level = (all_coins[0] - lu - ru, all_coins[1] - ll - rl, all_coins[2] - lh - rh)
    a, b, c = ((u, light, heavy, total - u - light - heavy) for u, light, heavy in (left, right, level))
    return a, b, c


def _cases(counts: Counts) -> int:
    return 2 * counts[0] + counts[1] + counts[2]


def _choices(all_coins: Counts) -> list[Pans]:
    """Every weighing by its counts: the suspects on both pans, good coins only to make the shorter side up."""
    unknown, light, heavy, good = all_coins
    found = []
    for lu, ll, lh in product(range(unknown + 1), range(light + 1), range(heavy + 1)):
        for ru, rl, rh in product(range(unknown - lu + 1), range(light - ll + 1), range(heavy - lh + 1)):
            short = lu + ll + lh - ru - rl - rh
            # The mirror image tells the same: the left pan never has fewer suspects.
            if 0 <= short <= good and lu + ll + lh > 0:
                found.append(((lu, ll, lh, 0), (ru, rl, rh, short)))
    return found


@cache
def _fewest(all_coins: Counts) -> int:
    whole = _cases(all_coins)
    if whole <= 1:
        return 0
    # No weighing can do better than leave the largest of three equal heaps: found, the search ends.
    floor = math.ceil(math.log(whole, 3) - 1e-9)
    best = whole
    for pans in _choices(all_coins):
        after = _split(all_coins, pans)
        if max(map(_cases, after)) < whole:
            best = min(best, 1 + max(_fewest(heap) for heap in after))
            if best == floor:
                break
    return best


def fewest(marks: str) -> int:
    """How many weighings are surely enough from here, for the coin and which way it is wrong."""
    return _fewest(_counts(marks))


def _bits(heaps: tuple[int, ...]) -> float:
    whole = sum(heaps)
    return sum(n / whole * math.log2(whole / n) for n in heaps if n)


@dataclass(frozen=True)
class Weighing:
    #: How many cases each answer leaves, in the order of ``ANSWERS``, and the marks after it.
    heaps: tuple[int, int, int]
    after: tuple[str, str, str]
    #: What the answer tells on average, bits.
    bits: float
    #: Weighings that are surely enough, this one counted.
    total: int


def weighing(marks: str, left: tuple[int, ...], right: tuple[int, ...]) -> Weighing:
    """What a weighing would tell: ``left`` and ``right`` are the places of the coins on the pans, from 0."""
    _counts(marks)
    placed = [*left, *right]
    if not left or len(left) != len(right):
        raise ValueError("as many coins on one pan as on the other, one at least")
    if len(set(placed)) != len(placed) or not all(0 <= place < len(marks) for place in placed):
        raise ValueError("every coin lies in one place")

    def keep(light_on: tuple[int, ...], heavy_on: tuple[int, ...]) -> str:
        kept = ""
        for place, mark in enumerate(marks):
            light, heavy = place in light_on and mark in "?-", place in heavy_on and mark in "?+"
            kept += "?" if light and heavy else "-" if light else "+" if heavy else "="
        return kept

    off = tuple(place for place in range(len(marks)) if place not in placed)
    after = keep(right, left), keep(left, right), keep(off, off)
    a, b, c = (cases_left(one) for one in after)
    return Weighing(heaps=(a, b, c), after=after, bits=_bits((a, b, c)), total=1 + max(fewest(one) for one in after))


def best(marks: str) -> tuple[tuple[int, ...], tuple[int, ...]]:
    """The weighing that is surely done soonest; of several the one that tells most, then the one with the fewest coins."""
    coins = _counts(marks)
    if _cases(coins) < 2:
        raise ValueError("the false coin is found")
    whole = _cases(coins)

    def worth(pans: Pans) -> tuple[int, float, int]:
        after = _split(coins, pans)
        a, b, c = map(_cases, after)
        # A weighing whose answer is known beforehand tells nothing.
        total = 1 + max(map(_fewest, after)) if max(a, b, c) < whole else whole + 1
        return total, -round(_bits((a, b, c)), 9), sum(pans[0])

    chosen = min(_choices(coins), key=worth)
    places = {mark: [place for place, one in enumerate(marks) if one == mark] for mark in MARKS}
    sides = []
    for pan in chosen:
        side: list[int] = []
        for mark, count in zip(MARKS, pan, strict=True):
            side += places[mark][:count]
            del places[mark][:count]
        sides.append(tuple(sorted(side)))
    return sides[0], sides[1]


def answer(setup: Setup, marks: str, left: tuple[int, ...], right: tuple[int, ...]) -> str:
    """What the balance says, by the false coin or, if it dodges, whatever leaves the most to do."""
    if setup.dodges:
        shown = weighing(marks, left, right)
        rank = [(fewest(one), heap) for one, heap in zip(shown.after, shown.heaps, strict=True)]
        return ANSWERS[rank.index(max(rank))]
    if setup.odd - 1 in left:
        return "left" if setup.heavy else "right"
    if setup.odd - 1 in right:
        return "right" if setup.heavy else "left"
    return "level"


@dataclass(frozen=True)
class First:
    #: Suspected coins on both pans together, the heaps they make, what the answer tells and the weighings surely enough.
    placed: int
    heaps: tuple[int, int, int]
    bits: float
    total: int


def first_weighings(setup: Setup) -> list[First]:
    """Every first weighing: two coins on the pans, four, … and with a good coin the odd numbers too."""
    marks = start_marks(setup)
    found = []
    for placed in range(1 if setup.spare else 2, setup.coins + 1, 1 if setup.spare else 2):
        half = (placed + 1) // 2
        # With an odd number the good coin, the last, makes the right pan up.
        right = (*range(half, placed), *((setup.coins,) if placed % 2 else ()))
        shown = weighing(marks, tuple(range(half)), right)
        found.append(First(placed=placed, heaps=shown.heaps, bits=shown.bits, total=shown.total))
    return found
