"""Two nails, and one is not enough (the page ``picturenails``): a picture's cord wound round nails so that pulling any
one of them lets it fall.

The cord's way is a word. Each time it goes round a nail it writes a letter: ``a``, ``b``, ``c``, ``d`` for the first to
the fourth nail clockwise, the capital for the same nail counterclockwise. A letter beside its own opposite undoes it. A
nail pulled out takes its letters along; what is left cancels as far as it can, and the picture falls when no letter is
left. ``abAB``, the commutator of the two nails, holds on both and falls from either.

From E. D. Demaine, M. L. Demaine, Y. N. Minsky, J. S. B. Mitchell, R. L. Rivest and M. Pătraşcu, "Picture-Hanging
Puzzles" (arXiv:1203.3602): the notation (section 3.2), the hanging for ``n`` nails nail by nail (section 3.3, "Exponential
construction") and by halves (the same, "Polynomial construction").

**What it leaves out.** Friction, the cord's thickness and stiffness, and the picture's weight: a real cord may jam where
the word says it falls. The nails have no heads the cord could catch on. How the cord lies over itself is left out
because it does not matter: with its two ends at the picture, only its way round the nails counts.
"""

from __future__ import annotations

from dataclasses import dataclass
from itertools import combinations

FEWEST_NAILS = 2
MOST_NAILS = 4
#: The most turns the page winds; the hanging nail by nail on four nails has 22.
MOST_TURNS = 24
#: The table of both hangings goes up to this many nails.
TABLE_NAILS = 8
NAMES = "abcdefgh"


@dataclass(frozen=True)
class Hanging:
    nails: int = 2
    #: The cord's turns in order: small clockwise, capital counterclockwise. Empty: it goes round no nail.
    word: str = "ab"

    def __post_init__(self) -> None:
        if not FEWEST_NAILS <= self.nails <= MOST_NAILS:
            raise ValueError("two to four nails")
        if len(self.word) > MOST_TURNS:
            raise ValueError("at most 24 turns")
        if not set(self.word.lower()) <= set(NAMES[: self.nails]):
            raise ValueError("a turn goes round one of the nails")
        if any(one == other.swapcase() for one, other in zip(self.word, self.word[1:], strict=False)):
            raise ValueError("a turn wound straight back is no turn")


def unravel(word: str, pulled: str) -> tuple[list[tuple[int, int]], list[int]]:
    """What the cord does when the nails ``pulled`` are gone: the pairs of turns that undo each other, by their places in
    ``word`` and in an order in which each pair lies side by side when its time comes, and the places left."""
    pairs: list[tuple[int, int]] = []
    left: list[int] = []
    for place, turn in enumerate(word):
        if turn.lower() in pulled:
            continue
        if left and word[left[-1]] == turn.swapcase():
            pairs.append((left.pop(), place))
        else:
            left.append(place)
    return pairs, left


def _back(word: str) -> str:
    """The same way walked back: the turns in reverse order, each the other way round."""
    return word[::-1].swapcase()


def _commutator(one: str, other: str) -> str:
    return one + other + _back(one) + _back(other)


def by_halves(names: str) -> str:
    """``E``: a hanging that falls when any one of the nails ``names`` goes, put together from its two halves'."""
    if len(names) == 1:
        return names
    half = (len(names) + 1) // 2
    return _commutator(by_halves(names[:half]), by_halves(names[half:]))


def nail_by_nail(names: str) -> str:
    """``S``: the same, put together by adding one nail after the other."""
    if len(names) == 1:
        return names
    return _commutator(nail_by_nail(names[:-1]), names[-1])


@dataclass(frozen=True)
class HangingFigures:
    #: The cord's turns, and for each nail those clockwise less those counterclockwise.
    turns: int
    net: tuple[int, ...]
    #: The word left without the pulled nails, and whether the picture falls: nothing is left.
    left: str
    falls: bool
    #: Every set of nails whose going lets the picture fall, the smallest first.
    felled: tuple[str, ...]
    #: It hangs, and any one nail's going lets it fall.
    any_one: bool


def figures(hanging: Hanging, pulled: str = "") -> HangingFigures:
    """The page's numbers for one hanging without the nails ``pulled``."""
    names, word = NAMES[: hanging.nails], hanging.word
    if not set(pulled) <= set(names):
        raise ValueError("only a nail that is there can be pulled")
    sets = ["".join(some) for size in range(1, len(names) + 1) for some in combinations(names, size)]
    felled = tuple(some for some in sets if not unravel(word, some)[1])
    left = "".join(word[place] for place in unravel(word, pulled)[1])
    return HangingFigures(
        turns=len(word),
        net=tuple(word.count(name) - word.count(name.upper()) for name in names),
        left=left,
        falls=left == "",
        felled=felled,
        any_one=word != "" and set(names) <= set(felled),
    )


def table() -> list[dict[str, int]]:
    """For two to eight nails: how many turns each of the two hangings has that fall from any one nail."""
    return [
        {"nails": n, "nail_by_nail": len(nail_by_nail(NAMES[:n])), "by_halves": len(by_halves(NAMES[:n]))}
        for n in range(FEWEST_NAILS, TABLE_NAILS + 1)
    ]
