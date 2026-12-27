"""Which words of a list come back, place by place: the first and the last ones, the middle ones less often (the page ``wordlist``).

The visitor reads fifteen words, two seconds each, and writes down what is left. The first few and the last few come back most often;
after half a minute of counting backwards only the first ones still have that advantage.

**The model** (:func:`curve`) is Atkinson and Shiffrin's rehearsal buffer, "Model I" of their section on free recall (R. C. Atkinson and
R. M. Shiffrin, *Human Memory: A Proposed System and Its Control Processes*, 1968, read as Stanford's Technical Report 110, its draft;
the formulas in their Technical Report 79, 1965, p. 71). ``r`` words are kept going at once. "One by one the initial items fill up the
buffer, and thereafter each succeeding item knocks out of the buffer a randomly chosen item." While a word is kept going its trace in
long-term memory grows by ``θ`` a second. At recall ``R`` searches are made; each finds a word with the share its trace has of all the
traces, and a word found is named with ``1 − e^(−trace)``. Counting backwards knocks words out "at the same rate as new incoming items".

Their three numbers, ``r`` = 4, ``θ`` = 0.04 a second, ``R`` = 34, fitted to sixteen measured curves at once, are used as they stand.

**Three things are ours.** A word still kept going at recall is always named: the authors speak of "assuming that all of the items may be
read out of the buffer correctly", but fitted only what is left without the buffer. The pause may be short, so that some words are still
kept going after it. And the sum of the traces is the exact mean of this model; theirs is larger by a constant, which moves the printed
predictions by about one in the second decimal.

**What was measured** (:data:`MEASURED`), read off Atkinson and Shiffrin's Figures 27 and 28 to about one in a hundred: Murdock's fifteen
words at two seconds (1962), and Postman and Phillips's twenty at one second, at once and after 30 s of counting backwards (1965).

**The visitor's own lists** (:func:`drawn`, :func:`tally`). Fifteen words out of sixty, no word twice before all sixty were shown.

**What it leaves out.** That words are linked with each other and with what one knows, that naming one word disturbs the others, that some
words are easier. And one finding it cannot give: with counting after every single word, the last one too, the end's advantage comes back
(Bjork and Whitten 1974, as Wikipedia reports them).
"""

from __future__ import annotations

import itertools
import math
from collections.abc import Sequence
from dataclasses import dataclass

from staunlabor.domain.experiments.stroop_effect import draw

#: r, θ and R: how many words are kept going at once, how fast a trace grows, a second, and how many searches there are.
PLACES = 4
RATE_S = 0.04
SEARCHES = 34

#: The settings the page offers, all within what the model was fitted to: words, seconds a word, seconds of counting backwards.
WORDS = (10, 40)
PACE_S = (1.0, 2.5)
PAUSE_S = (0.0, 30.0)

#: The visitor's list: its words, how long each one stands, the empty moment that ends it included, and the pause with counting.
LIST = 15
SHOWN_S = 2.0
BLANK_S = 0.2
COUNTING_S = 30
#: How many words there are to draw from: four lists.
POOL = 60
#: How many words count as the start and as the end of a list.
ENDS = 4

#: The measured curves, read off the figures: the words, seconds a word, the pause, and the share recalled at each place.
MEASURED = (
    (15, 2.0, 0.0, (0.63, 0.51, 0.45, 0.41, 0.38, 0.38, 0.40, 0.40, 0.42, 0.49, 0.58, 0.62, 0.79, 0.88, 0.98)),
    (
        20,
        1.0,
        0.0,
        (
            0.51,
            0.40,
            0.24,
            0.18,
            0.11,
            0.24,
            0.29,
            0.20,
            0.32,
            0.23,
            0.25,
            0.25,
            0.31,
            0.28,
            0.27,
            0.26,
            0.35,
            0.55,
            0.65,
            0.83,
        ),
    ),
    (
        20,
        1.0,
        30.0,
        (
            0.46,
            0.26,
            0.23,
            0.16,
            0.20,
            0.20,
            0.26,
            0.16,
            0.16,
            0.18,
            0.21,
            0.23,
            0.20,
            0.27,
            0.24,
            0.29,
            0.26,
            0.24,
            0.16,
            0.25,
        ),
    ),
)


@dataclass(frozen=True)
class Setup:
    #: n, t and D: how many words, how long each one stands, how long one counts backwards before recall.
    words: int = 15
    pace_s: float = 2.0
    pause_s: float = 0.0
    #: The word looked at, counted from 1.
    place: int = 8

    def __post_init__(self) -> None:
        if isinstance(self.words, bool) or not isinstance(self.words, int) or not WORDS[0] <= self.words <= WORDS[1]:
            raise ValueError("a list has 10 to 40 words, whole")
        if not PACE_S[0] <= self.pace_s <= PACE_S[1]:
            raise ValueError("a word stands for 1 to 2.5 s")
        if not PAUSE_S[0] <= self.pause_s <= PAUSE_S[1]:
            raise ValueError("the pause is 0 to 30 s")
        if isinstance(self.place, bool) or not isinstance(self.place, int) or not 1 <= self.place <= self.words:
            raise ValueError("the word looked at is one of the list")


@dataclass(frozen=True)
class Word:
    """One place of the list."""

    #: How likely the word is still kept going when recall begins.
    kept: float
    #: How likely it is no longer kept going, but found in long-term memory.
    found: float
    #: Both together: how likely it is named.
    recall: float
    #: How long it was kept going until then, seconds, in the mean.
    going_s: float


def steps(s: Setup) -> int:
    """``N``: the words shown and, at the same pace, the steps of counting backwards after them."""
    # The small amount less keeps a whole number whole.
    return s.words + math.ceil(s.pause_s / s.pace_s - 1e-9)


def curve(s: Setup) -> list[Word]:
    """Every place of the list."""
    last = steps(s)
    stay = 1 - 1 / PLACES
    # Nobody pushes a word out before the places are full: word i can go from step max(i, r) + 1 on.
    full = [max(i, PLACES) for i in range(1, s.words + 1)]
    going = [
        s.pace_s * (first - i + 1 + sum(stay**k for k in range(1, last - first + 1)))
        for i, first in enumerate(full, start=1)
    ]
    traces = RATE_S * sum(going)
    out = []
    for i, first in enumerate(full, start=1):
        kept = stay ** (last - first)
        found = 0.0
        for gone in range(first + 1, last + 1):
            trace = RATE_S * s.pace_s * (gone - i)
            named = trace / traces * (1 - math.exp(-trace))
            found += stay ** (gone - first - 1) / PLACES * (1 - (1 - named) ** SEARCHES)
        out.append(Word(kept=kept, found=found, recall=kept + found, going_s=going[i - 1]))
    return out


def _mean(values: Sequence[float]) -> float:
    return sum(values) / len(values)


@dataclass(frozen=True)
class Figures:
    #: How many words come back, in the mean.
    recalled: float
    #: The mean share of the first four, of those between, and of the last four.
    start: float
    middle: float
    end: float
    #: The word looked at.
    word: Word


def figures(s: Setup) -> Figures:
    """The page's numbers for one list."""
    words = curve(s)
    shares = [w.recall for w in words]
    return Figures(
        recalled=sum(shares),
        start=_mean(shares[:ENDS]),
        middle=_mean(shares[ENDS:-ENDS]),
        end=_mean(shares[-ENDS:]),
        word=words[s.place - 1],
    )


def drawn(seed: int, number: int) -> list[int]:
    """The visitor's list ``number`` (from 0): fifteen of the sixty words, by their numbers from 0. Every four lists show all sixty."""
    if number < 0:
        raise ValueError("the lists are counted from 0")
    lists = POOL // LIST
    order = list(range(POOL))
    for left in range(POOL - 1, 0, -1):
        other = math.floor(draw(seed + number // lists, POOL - 1 - left) * (left + 1))
        order[left], order[other] = order[other], order[left]
    start = number % lists * LIST
    return order[start : start + LIST]


@dataclass(frozen=True)
class Tally:
    """What the visitor's lists of one kind say together."""

    #: How many words came back of a list, in the mean.
    recalled: float
    #: The share that came back at each place, and of the first four, those between and the last four.
    places: list[float]
    start: float
    middle: float
    end: float


def tally(lists: Sequence[Sequence[bool]]) -> Tally:
    """The visitor's lists, place by place: ``True`` where the word came back."""
    if not lists or any(len(one) != LIST for one in lists):
        raise ValueError("a list has 15 words, and there is at least one")
    places = [_mean([float(back) for back in place]) for place in zip(*lists, strict=True)]
    return Tally(
        recalled=_mean([float(back) for back in itertools.chain(*lists)]) * LIST,
        places=places,
        start=_mean(places[:ENDS]),
        middle=_mean(places[ENDS:-ENDS]),
        end=_mean(places[-ENDS:]),
    )
