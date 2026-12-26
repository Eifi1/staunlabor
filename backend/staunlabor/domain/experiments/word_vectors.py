"""King minus man plus woman: words as points, reckoned from the company they keep. The page ``wordvectors``.

The oldest way to give a word numbers (Wikipedia, "Distributional semantics": "linguistic items with similar distributions have
similar meanings"): count which words stand beside it. Everything here is small enough to be counted by hand.

* :data:`TEXT` — an invented text of nine words with four lines each; a line is a word and three neighbours, as they are left of a
  sentence once the small words are struck out. A word's point is the row of its counts, one number for each neighbour
  (:func:`points`). The king may get further lines from the game of chess, where he is a piece: the same word, other company.
* :func:`reckon` — "a − b + c": T. Mikolov, W. Yih, G. Zweig, "Linguistic Regularities in Continuous Space Word Representations",
  NAACL 2013, §5, add and subtract the points and take the word whose point has the greatest cosine with the result. Three rules:
  as it is usually done, without the question's own three words (``usual``); with every word allowed (``open``); and without any
  arithmetic, the word nearest to a alone (``alone``), the last two as in T. Linzen, "Issues in evaluating semantic spaces using word
  analogies", 2016, where they are called VANILLA and ONLY-B. The points as they lie on the flat sheet through a, b and c go with it,
  for the page's drawing: on that sheet the arithmetic is exact, every other word is seen from above.
* :func:`score` — how many of the 72 questions whose answer the words' own kinship gives (:data:`QUESTIONS`) each rule gets right.

Left out: what real word vectors have more: weights that make rare neighbours count for more, rows brought to one length, and above
all the learning that squeezes millions of counts into a few hundred numbers.
"""

from __future__ import annotations

import itertools
import math
from collections.abc import Sequence
from dataclasses import dataclass
from typing import Literal, get_args

Rule = Literal["usual", "open", "alone"]
RULES: tuple[Rule, ...] = get_args(Rule)

#: The counted neighbours, a number each in a word's row.
NEIGHBOURS = (
    *("crown", "throne", "castle", "father", "brother", "mother", "sister"),
    *("house", "work", "bread", "school", "game", "chess", "board"),
)
#: The nine words that become points, each with its four lines of three neighbours.
TEXT = {
    "king": ("crown throne castle", "crown father castle", "throne father brother", "crown throne school"),
    "queen": ("crown throne castle", "crown mother castle", "throne mother house", "crown castle sister"),
    "prince": ("castle father school", "crown brother game", "castle school game", "crown throne brother"),
    "princess": ("castle mother school", "crown sister game", "castle sister game", "crown throne school"),
    "man": ("father house work", "house work bread", "father brother work", "house bread father"),
    "woman": ("mother house work", "house work bread", "mother sister bread", "house bread mother"),
    "boy": ("school game brother", "house father school", "game bread school", "house brother game"),
    "girl": ("school game sister", "house mother school", "game bread sister", "house school game"),
    "pawn": ("chess board game", "chess board house", "chess game board", "board chess game"),
}
WORDS = tuple(TEXT)
#: The line the king gets once more for every line of chess, and the most of them.
CHESS_LINE = "chess board game"
MOST_CHESS = 12
#: The words' kinship, from which the questions are made: royal or not, grown up or not, male or not. The pawn has none.
KIN = {
    "king": (1, 1, 1),
    "queen": (1, 1, 0),
    "prince": (1, 0, 1),
    "princess": (1, 0, 0),
    "man": (0, 1, 1),
    "woman": (0, 1, 0),
    "boy": (0, 0, 1),
    "girl": (0, 0, 0),
}


@dataclass(frozen=True)
class Setup:
    """The page's start: the question a − b + c, the king's lines from chess, and the rule by which the answer is sought."""

    a: str = "king"
    b: str = "man"
    c: str = "woman"
    chess: int = 0
    rule: Rule = "usual"


@dataclass(frozen=True)
class Reckoning:
    """``target`` is what is sought, a number for each neighbour; ``likeness`` the cosine of every word with it, in the order of
    :data:`WORDS`; ``answer`` the most alike of the words allowed, ``first`` of all words. ``sheet`` has for every word its place on
    the sheet through a, b and c, in counts from b (right, up) and its distance from the sheet; ``spot`` is the target's place."""

    target: list[int]
    likeness: list[float]
    answer: str
    first: str
    sheet: list[tuple[float, float, float]]
    spot: tuple[float, float]


def _dot(u: Sequence[float], v: Sequence[float]) -> float:
    total = 0.0
    for x, y in zip(u, v, strict=True):
        total += x * y
    return total


def _cosine(u: Sequence[int], v: Sequence[int]) -> float:
    """The cosine of the angle between two rows; 0 where one of them is all naught. Whole numbers up to the root."""
    sizes = _dot(u, u) * _dot(v, v)
    return _dot(u, v) / math.sqrt(sizes) if sizes > 0 else 0.0


def points(chess: int) -> dict[str, list[int]]:
    """Every word's row: how often each neighbour stands in its lines."""
    if isinstance(chess, bool) or not isinstance(chess, int) or not 0 <= chess <= MOST_CHESS:
        raise ValueError(f"0 to {MOST_CHESS} whole lines of chess")
    lines = {word: [line.split() for line in own] for word, own in TEXT.items()}
    lines["king"] += [CHESS_LINE.split()] * chess
    return {word: [sum(near in line for line in own) for near in NEIGHBOURS] for word, own in lines.items()}


def _most(likeness: Sequence[float], barred: Sequence[str]) -> str:
    """The word most alike that is not barred; the first in the order of the words where two are equally so."""
    best = -math.inf
    found = ""
    for word, value in zip(WORDS, likeness, strict=True):
        if word not in barred and value > best:
            best, found = value, word
    return found


def _sought(rows: dict[str, list[int]], a: str, b: str, c: str, rule: Rule) -> tuple[list[int], list[float], str]:
    """The row sought, every word's cosine with it, and the answer the rule allows."""
    target = rows[a] if rule == "alone" else [x - y + z for x, y, z in zip(rows[a], rows[b], rows[c], strict=True)]
    likeness = [_cosine(rows[word], target) for word in WORDS]
    return target, likeness, _most(likeness, () if rule == "open" else (a, b, c))


def _axes(rows: dict[str, list[int]], a: str, b: str, c: str) -> tuple[list[float], list[float]]:
    """Two directions of length 1 at right angles on the sheet: from b to c, and what is left of the way from b to a."""
    over = [z - y for y, z in zip(rows[b], rows[c], strict=True)]
    size = math.sqrt(_dot(over, over))
    right = [x / size for x in over]
    way = [x - y for x, y in zip(rows[a], rows[b], strict=True)]
    along = _dot(way, right)
    rest = [x - along * e for x, e in zip(way, right, strict=True)]
    size = math.sqrt(_dot(rest, rest))
    return right, [x / size for x in rest]


def reckon(setup: Setup) -> Reckoning:
    """The row "a − b + c", the likeness of every word with it, and the sheet through the three."""
    a, b, c = setup.a, setup.b, setup.c
    if any(word not in TEXT for word in (a, b, c)) or len({a, b, c}) < 3:
        raise ValueError("three different words of the text")
    if setup.rule not in RULES:
        raise ValueError("a rule: usual, open or alone")
    rows = points(setup.chess)
    target, likeness, answer = _sought(rows, a, b, c, setup.rule)
    right, up = _axes(rows, a, b, c)

    def place(row: Sequence[int]) -> tuple[float, float, float]:
        way = [x - y for x, y in zip(row, rows[b], strict=True)]
        x, y = _dot(way, right), _dot(way, up)
        rest = [w - x * e - y * f for w, e, f in zip(way, right, up, strict=True)]
        return x, y, math.sqrt(_dot(rest, rest))

    return Reckoning(target, likeness, answer, _most(likeness, ()), [place(rows[w]) for w in WORDS], place(target)[:2])


def _questions() -> list[tuple[str, str, str, str]]:
    """Every "a − b + c = d" the kinship gives: b and c differ in one trait alone, a and d in the same one and the same way; the
    couples are two of the four that differ so."""
    found = []
    for trait in range(3):
        for b, c in itertools.permutations(KIN, 2):
            if any((KIN[b][n] != KIN[c][n]) != (n == trait) for n in range(3)):
                continue
            for a, kin in KIN.items():
                if a != b and kin[trait] == KIN[b][trait]:
                    other = tuple(1 - k if n == trait else k for n, k in enumerate(kin))
                    found.append((a, b, c, next(word for word, own in KIN.items() if own == other)))
    return found


def score(chess: int) -> list[int]:
    """How many of the questions each rule answers rightly, in the order of :data:`RULES`."""
    rows = points(chess)
    asked = _questions()
    return [sum(_sought(rows, a, b, c, rule)[2] == d for a, b, c, d in asked) for rule in RULES]
