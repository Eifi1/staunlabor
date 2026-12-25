"""How much fits into the head: a list of digits, the pieces one makes of it, and a test that finds one's own length
(the page ``sevendigits``).

The visitor sees digits one after the other, a second each, and repeats them. Lists of a few digits come back whole,
long ones do not. In groups the same digits are fewer things to hold, which is how telephone numbers are written.

**The count** (:func:`groups`, :func:`figures`). ``n`` items in groups of ``g`` are ``u = ⌈n/g⌉`` pieces, and the count
says they fit if ``u ≤ K``, the places there are; so at most ``K·g`` items do. That is Miller's rule: "Immediate memory
is limited by the number of items", and "the memory span is a fixed number of chunks" (G. A. Miller, "The Magical Number
Seven, Plus or Minus Two", *Psychological Review* 63, 1956). A last item left alone is given a neighbour, 3-3-2-2 and not
3-3-3-1, as Swiss telephone numbers are written ("0xx xxx xx xx"); the number of pieces stays the same.

**How many places.** Miller's seven was "meant more as a rough estimate and a rhetorical device than as a real capacity
limit"; Cowan's review finds "a single, central capacity limit averaging about four chunks" where neither rehearsal nor
grouping can help (N. Cowan, *Behavioral and Brain Sciences* 24, 2001). So the places are the reader's to set.

**Pieces, not information** (:func:`bits_each`, :func:`same_bits_span`). An item drawn from ``a`` is worth ``log₂ a``
bits. Were the bits what is limited, the 23 bits of seven digits would allow 23 binary digits and only two or three words
out of a thousand; found were nine and five (Miller, after Hayes). The price of a group is in :attr:`Figures.names`:
``a^g`` different pieces there are to know.

**The visitor's test** (:func:`drawn`, :func:`next_length`, :func:`result`). Memory span is "the longest list of items
that a person can repeat back in correct order immediately after presentation on 50% of all trials" (Wikipedia, "Memory
span"). The lists get longer after a right answer and shorter after a wrong one, so the length settles where both are
equally likely; the result is the mean of the middles between two lists where right turned to wrong or back. The first
steps are of two digits, until the first mistake. The digits are Mulberry32's, never the same twice running and never
three in even steps ("Recognizable patterns (for example 2, 4, 6, 8) should be avoided").

**What it leaves out.** That a freshly drawn group of three is not one familiar piece, so that grouping helps less than
the count says: Smith reached 40 binary digits with groups of four where the count gives 48, and Chen and Cowan found no
constant number of chunks for whole lists in order. The time it takes to say a list, how alike the items sound, how
practised one is, whether one hears or sees them.
"""

from __future__ import annotations

import itertools
import math
from collections.abc import Sequence
from dataclasses import dataclass

from staunlabor.domain.experiments.stroop_effect import draw

#: What a list is made of, and out of how many different items each is drawn.
KINDS = {"binary": 2, "digits": 10, "letters": 26}
#: The most items, the largest group and the most places the count takes.
MOST_ITEMS = 60
MOST_GROUP = 5
MOST_SLOTS = 12

#: The spans found: what of, out of how many, how many came back. Binary digits, digits and words are
#: Miller's (after Hayes), the letters Wikipedia's "around six".
SPANS = (("binary", 2, 9), ("digits", 10, 7), ("letters", 26, 6), ("words", 1000, 5))
#: Miller's seven digits, whose information the hypothesis holds fixed.
SEVEN = 7

#: The test: how many lists, the first one's length, the shortest and the longest, the first steps.
LISTS = 10
FIRST = 5
SHORTEST = 2
LONGEST = 20
BIG_STEP = 2
#: The group the test offers beside single digits.
TEST_GROUP = 3
#: A digit's time on the screen, the empty moment that ends each showing included, seconds.
DIGIT_S = 1.0
BLANK_S = 0.2
#: From this many items to draw from, a list has no repeats and no even steps.
PATTERNS_FROM = 10


@dataclass(frozen=True)
class Setup:
    #: One of :data:`KINDS`.
    kind: str = "digits"
    #: n, g and K: how many items, how many to a group, how many places.
    items: int = 10
    group: int = 1
    slots: int = 7

    def __post_init__(self) -> None:
        if self.kind not in KINDS:
            raise ValueError(f"a list is made of one of {', '.join(KINDS)}")
        _whole("the items of a list", self.items, MOST_ITEMS)
        _whole("the items of a group", self.group, MOST_GROUP)
        _whole("the places", self.slots, MOST_SLOTS)


def _whole(what: str, value: int, most: int) -> None:
    if isinstance(value, bool) or not isinstance(value, int) or not 1 <= value <= most:
        raise ValueError(f"{what} are 1 to {most}, whole")


def groups(items: int, group: int) -> list[int]:
    """The sizes of the pieces ``items`` make in groups of ``group``: ``⌈items/group⌉`` of them. In groups of three and
    more a last item alone takes one from the group before."""
    _whole("the items of a list", items, MOST_ITEMS)
    _whole("the items of a group", group, MOST_GROUP)
    full, rest = divmod(items, group)
    sizes = [group] * full + ([rest] if rest else [])
    if rest == 1 and full and group >= 3:
        sizes[-2:] = [group - 1, 2]
    return sizes


def bits_each(choices: int) -> float:
    """``log₂ a``: what one item out of ``a`` equally likely ones is worth, bits."""
    if choices < 2:
        raise ValueError("an item is one of at least two")
    return math.log2(choices)


def same_bits_span(choices: int) -> float:
    """How many items out of ``choices`` carry as many bits as seven digits: the span there would be if memory were
    limited by the information."""
    return SEVEN * bits_each(10) / bits_each(choices)


@dataclass(frozen=True)
class Figures:
    #: u: the pieces; how many have no place; whether all fit.
    pieces: int
    over: int
    fits: bool
    #: K·g: the longest list that fits.
    most_items: int
    #: n·log₂ a: what the list carries, and what one piece of a full group does.
    bits: float
    piece_bits: float
    #: a^g: how many different full groups there are.
    names: int


def figures(s: Setup) -> Figures:
    """The page's numbers for one count."""
    choices = KINDS[s.kind]
    pieces = len(groups(s.items, s.group))
    return Figures(
        pieces=pieces,
        over=max(0, pieces - s.slots),
        fits=pieces <= s.slots,
        most_items=s.slots * s.group,
        bits=s.items * bits_each(choices),
        piece_bits=s.group * bits_each(choices),
        names=choices**s.group,
    )


def drawn(seed: int, count: int, choices: int) -> list[int]:
    """``count`` items out of ``choices``, numbered from naught. Out of ten and more, none stands twice running and no
    three go in even steps (2, 4, 6)."""
    _whole("the items of a list", count, MOST_ITEMS)
    if not 2 <= choices <= 26:
        raise ValueError("an item is one of 2 to 26")
    out: list[int] = []
    for k in range(count):
        barred: set[int] = set()
        if choices >= PATTERNS_FROM and k > 0:
            barred.add(out[-1])
            if k > 1:
                barred.add(2 * out[-1] - out[-2])
        free = [i for i in range(choices) if i not in barred]
        out.append(free[math.floor(draw(seed, k) * len(free))])
    return out


@dataclass(frozen=True)
class Trial:
    """One list of the visitor's test: how long it was, and whether it came back whole."""

    length: int
    right: bool


def next_length(trials: Sequence[Trial]) -> int:
    """How long the next list is: one digit longer after a right answer, one shorter after a wrong one; two longer until
    the first mistake."""
    if not trials:
        return FIRST
    last = trials[-1]
    if not last.right:
        return max(SHORTEST, last.length - 1)
    step = BIG_STEP if all(t.right for t in trials) else 1
    return min(LONGEST, last.length + step)


@dataclass(frozen=True)
class Result:
    #: How often right turned to wrong or wrong to right.
    turns: int
    #: The mean of the middles of those pairs, and the smallest and largest middle; None with fewer than two.
    span: float | None
    low: float | None
    high: float | None


def result(trials: Sequence[Trial]) -> Result:
    """Where the lists of one run turned between right and wrong."""
    middles = [(a.length + b.length) / 2 for a, b in itertools.pairwise(trials) if a.right != b.right]
    if len(middles) < 2:
        return Result(turns=len(middles), span=None, low=None, high=None)
    return Result(turns=len(middles), span=sum(middles) / len(middles), low=min(middles), high=max(middles))
