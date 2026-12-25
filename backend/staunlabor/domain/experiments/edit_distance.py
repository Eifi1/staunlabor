"""How far one word is from another: the fewest letters to change, drop or add, found with a table (the page
``editdistance``).

The visitor types two words. A table with one box for every pair of a letter of the first and a letter of the second is
filled from the top left; the last box holds the distance. A second card takes a word with a slip in it and says which
words of a short list are nearest, and what the keyboard adds to that.

**The table** (:func:`table`). ``D(i, j)`` is the distance between the first ``i`` letters of one word and the first ``j``
of the other: ``D(i, 0) = i``, ``D(0, j) = j``, and else the least of ``D(i−1, j) + 1`` (drop a letter), ``D(i, j−1) + 1``
(add one) and ``D(i−1, j−1) + w`` (keep it, ``w = 0``, or change it, ``w = 1``). Wikipedia's "Levenshtein distance" states
the three lines so; the distance is named after Vladimir Levenshtein (1965), the table after Wagner and Fischer (1974).
Going back from the last box, each time to a neighbour its number came from, gives the changes themselves
(:func:`path`); where several lead back, the slanting one is taken, then the drop.

**Why a table** (:func:`all_ways`). The ways to write two words under one another, letter against letter or letter
against a gap, are the Delannoy numbers ("also counts the global alignments of two sequences of lengths m and n",
Wikipedia, "Delannoy number"): 19 825 for six and seven letters, for which the table has 42 boxes.

**Neighbouring keys** (:func:`change_cost`). "Substitutions are more likely to happen between letters that are next to
each other on the keyboard" (D. Jurafsky, J. H. Martin, *Speech and Language Processing*, draft of 19 August 2026, section
2.9), and the table allows any weight. Here a change between two keys that touch counts ``NEAR_COST = ½``: **that half is
this site's own choice**, no measurement. Which keys touch is worked out from the rows of a computer keyboard, the second
a quarter of a key and the third three quarters to the right of the first.

**The word meant** (:func:`guess`). Twelve words that travel through many languages, by their distance from what was
typed. P. Norvig's "How to Write a Spelling Corrector" (2007 to 2016) goes one step further, the commonest among the
nearest words, and is right in 68 % of 400 slips; it says itself where the nearest word is the wrong one.

**What it leaves out:** two neighbouring letters that changed places count two here and one in F. J. Damerau's reckoning
(1964); how common a word is and which words stand before it, what a phone goes by too; and for genes, that one long gap
is likelier than several short ones and that some letters change more easily than others.
"""

from __future__ import annotations

from dataclasses import dataclass

#: Letters a word may have: the table still reads on a phone.
MOST_LETTERS = 15
#: What a change between two keys that touch counts, where a keyboard is chosen (the site's choice).
NEAR_COST = 0.5
#: The keyboards' rows of letters, from the top.
KEYBOARDS: dict[str, tuple[str, str, str]] = {
    "qwertz": ("QWERTZUIOPÜ", "ASDFGHJKLÖÄ", "YXCVBNM"),
    "qwerty": ("QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"),
    "azerty": ("AZERTYUIOP", "QSDFGHJKLM", "WXCVBN"),
}
#: How far each row stands to the right of the first, in keys.
ROW_SHIFT = (0.0, 0.25, 0.75)
#: What a change may count: every one the same, or less on one of the keyboards.
KEYS = ("alike", *KEYBOARDS)
#: The words the second card knows.
WORDS = (
    "HOTEL",
    "MOTEL",
    "MODEL",
    "MOTOR",
    "MOTTO",
    "LOTTO",
    "RADIO",
    "TAXI",
    "SOFA",
    "PIZZA",
    "TANGO",
    "MANGO",
)


def _check_word(word: str) -> None:
    if len(word) > MOST_LETTERS:
        raise ValueError(f"a word has at most {MOST_LETTERS} letters")
    if any(not letter.isalpha() or letter != letter.upper() for letter in word):
        raise ValueError("a word is made of capital letters")


def _check_keys(keys: str) -> None:
    if keys not in KEYS:
        raise ValueError(f"the keys are one of {', '.join(KEYS)}")


@dataclass(frozen=True)
class Setup:
    """The page's two words, what a change between them counts, and the word typed in the second card."""

    a: str = "KITTEN"
    b: str = "SITTING"
    keys: str = "alike"
    typed: str = "GOTEL"

    def __post_init__(self) -> None:
        for word in (self.a, self.b, self.typed):
            _check_word(word)
        _check_keys(self.keys)


@dataclass(frozen=True)
class Step:
    """One step of the way: what it does (``keep``, ``change``, ``drop``, ``add``), the letters of both words used up
    after it, and what it costs."""

    kind: str
    i: int
    j: int
    cost: float


@dataclass(frozen=True)
class Figures:
    """The page's numbers for one setup."""

    distance: float
    #: The boxes to fill, without the first row and column.
    boxes: int
    #: Ways to write the words under one another, and how many of them cost least.
    ways: int
    shortest: int
    #: Letters that differ if the words are compared place by place, with those one word has more.
    place_by_place: int
    #: The nearest words of the second card, and how far they are.
    nearest: tuple[str, ...]
    nearest_cost: float


def _place(letter: str, keys: str) -> tuple[int, float] | None:
    """The row of a key and how far to the right it stands, or none if the keyboard has no such letter."""
    for row, letters in enumerate(KEYBOARDS[keys]):
        if letter in letters:
            return row, letters.index(letter) + ROW_SHIFT[row]
    return None


def change_cost(x: str, y: str, keys: str) -> float:
    """What it costs to write ``y`` for ``x``: naught for the same letter, a half for keys that touch, else one."""
    _check_keys(keys)
    if x == y:
        return 0.0
    if keys == "alike":
        return 1.0
    here, there = _place(x, keys), _place(y, keys)
    if here is None or there is None:
        return 1.0
    rows, across = abs(here[0] - there[0]), abs(here[1] - there[1])
    touch = across <= 1.0 if rows == 0 else rows == 1 and across < 1.0
    return NEAR_COST if touch else 1.0


def table(a: str, b: str, keys: str) -> list[list[float]]:
    """``D(i, j)``, the first row and column included."""
    _check_word(a)
    _check_word(b)
    rows = [[float(j) for j in range(len(b) + 1)]]
    for i, x in enumerate(a, start=1):
        row = [float(i)]
        for j, y in enumerate(b, start=1):
            row.append(min(rows[i - 1][j - 1] + change_cost(x, y, keys), rows[i - 1][j] + 1.0, row[j - 1] + 1.0))
        rows.append(row)
    return rows


def path(a: str, b: str, keys: str) -> list[Step]:
    """One of the cheapest ways from ``a`` to ``b``, from the first letter on."""
    d = table(a, b, keys)
    i, j = len(a), len(b)
    steps: list[Step] = []
    while i > 0 or j > 0:
        change = change_cost(a[i - 1], b[j - 1], keys) if i > 0 and j > 0 else 0.0
        if i > 0 and j > 0 and d[i][j] == d[i - 1][j - 1] + change:
            steps.append(Step("change" if change > 0 else "keep", i, j, change))
            i, j = i - 1, j - 1
        elif i > 0 and d[i][j] == d[i - 1][j] + 1.0:
            steps.append(Step("drop", i, j, 1.0))
            i -= 1
        else:
            steps.append(Step("add", i, j, 1.0))
            j -= 1
    return steps[::-1]


def all_ways(m: int, n: int) -> int:
    """The Delannoy number: ways to write ``m`` and ``n`` letters under one another."""
    if not (0 <= m <= MOST_LETTERS and 0 <= n <= MOST_LETTERS):
        raise ValueError(f"a word has at most {MOST_LETTERS} letters")
    row = [1] * (n + 1)
    for _ in range(m):
        above, row = row, [1]
        for j in range(1, n + 1):
            row.append(above[j - 1] + above[j] + row[j - 1])
    return row[n]


def _shortest_ways(a: str, b: str, keys: str) -> int:
    """How many of the ways cost least: each box adds up those of the neighbours its number came from."""
    d = table(a, b, keys)
    ways = [[1] * (len(b) + 1) for _ in range(len(a) + 1)]
    for i in range(1, len(a) + 1):
        for j in range(1, len(b) + 1):
            slanting = d[i - 1][j - 1] + change_cost(a[i - 1], b[j - 1], keys) == d[i][j]
            ways[i][j] = (
                slanting * ways[i - 1][j - 1]
                + (d[i - 1][j] + 1.0 == d[i][j]) * ways[i - 1][j]
                + (d[i][j - 1] + 1.0 == d[i][j]) * ways[i][j - 1]
            )
    return ways[len(a)][len(b)]


def guess(typed: str, keys: str) -> list[tuple[str, float]]:
    """The words of the list with their distance from ``typed``, the nearest first, equals in the list's order."""
    return sorted(((word, table(typed, word, keys)[-1][-1]) for word in WORDS), key=lambda entry: entry[1])


def figures(s: Setup) -> Figures:
    """The page's numbers for one setup."""
    ranked = guess(s.typed, s.keys)
    least = ranked[0][1]
    return Figures(
        distance=table(s.a, s.b, s.keys)[-1][-1],
        boxes=len(s.a) * len(s.b),
        ways=all_ways(len(s.a), len(s.b)),
        shortest=_shortest_ways(s.a, s.b, s.keys),
        place_by_place=sum(x != y for x, y in zip(s.a, s.b, strict=False)) + abs(len(s.a) - len(s.b)),
        nearest=tuple(word for word, cost in ranked if cost == least),
        nearest_cost=least,
    )
