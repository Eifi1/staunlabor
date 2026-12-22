"""Who sorts faster? Four ways of putting a deck of numbered cards in order,
each asking one question at a time, "is this card larger than that one?", and
how many such questions each needs.

**The methods**, each as English Wikipedia writes it in pseudocode, the cards
``1 … n`` all different. *Bubble sort* (:func:`events`, "Bubble sort",
§Optimizing bubble sort; German Wikipedia's ``bubbleSort2``): passes through the
deck compare each pair of neighbours and swap them if the left one is larger;
each pass is one shorter than the one before, as its last card is in place, and
the passes stop after one without a swap. *Insertion sort* ("Insertion sort"):
each card in turn is swapped leftwards past every larger neighbour, a card's
walk ending at a smaller one or at the deck's start. *Merge sort*
("Merge sort", §Top-down implementation): the deck split at ``⌊n/2⌋``, both
halves sorted the same way, and merged by comparing the two halves' first
cards, the smaller taken; once a half is used up the rest of the other follows
without a question. Drawn in place: the card taken from the right half moves
before what is left of the left one, so the deck stays a deck. *Quicksort*
("Quicksort", §Lomuto partition scheme): the last card of a stretch is the
pivot; every other card of it is compared with the pivot once, the smaller ones
swapped to the front; the pivot then stands between the two parts, which are
sorted the same way, the left first (a stack, so a thousand sorted cards need no
thousand nested calls).

**The questions counted** (:func:`count`) are the comparisons of two cards;
moving cards costs nothing here. **The fewest possible** (:func:`bound`): the
``n!`` orders of a deck must all be told apart, each question has two answers,
so some deck needs at least ``⌈log₂ n!⌉`` questions and the decks on average at
least ``log₂ n!`` (English Wikipedia, "Comparison sort", §Number of comparisons
required to sort a list and its table: 62 for twenty cards, 18,488,885 for a
million). ``log₂ n!`` is summed term by term up to a thousand cards and taken
from Stirling's series beyond (Wikipedia, "Stirling's approximation":
``ln n! ~ n ln n − n + ½ ln(2πn) + 1/(12n) − 1/(360n³) + 1/(1260n⁵)``).

**Each method's worst** (:func:`worst`): ``n(n − 1)/2`` for bubble sort on a
reversed deck (German Wikipedia, "Bubblesort", §Ungünstigster Fall), for
insertion sort on a reversed deck (its every card walking to the start) and for
quicksort on a sorted or reversed one (each pivot splits off nothing, "Quicksort":
"degrades to O(n²) when the array is already in order"); for merge sort
``n·l − 2^l + 1``, ``l = ⌈log₂ n⌉`` (German Wikipedia, "Mergesort", its
``S_m(n)``; English Wikipedia, "Merge sort": "the sorting numbers").

**Each method's mean** over all ``n!`` decks equally likely (:func:`mean`).
*Quicksort*: ``C(n) = n − 1 + (2/n)·Σ_{i<n} C(i)`` (English Wikipedia,
"Quicksort", §Using recurrences: each partition makes ``n − 1`` comparisons, the
pivot's rank even), solved ``2(n + 1)·H_n − 4n``, about ``1.39·n·log₂ n``
("Solving the recurrence gives C(n) = 2n ln n ≈ 1.39n log₂ n"). *Merge sort*:
merging ``a`` and ``b`` random cards asks ``a + b − a/(b + 1) − b/(a + 1)``
questions on average, as many as both less the cards left over when the other
half runs out (derived; German Wikipedia's "Mergesort" gives it for ``a = b``
and ``a = b + 1``, ``2a²/(a + 1)`` and that less one, and its table of the whole
sort's mean, 45.689 for sixteen cards); the halves of a random deck are random,
so the means add up level by level. *Insertion sort*: every out-of-order pair
costs one swap, ``n(n − 1)/4`` on average (German Wikipedia, "Insertionsort":
"Die Anzahl der Schiebeoperationen im Average Case beträgt n(n−1)/4"), and each
card's walk one question more unless it walked to the start, which a card does
when it is the smallest so far, the ``k``-th with ``1/k``: ``n(n − 1)/4 + n − H_n``
(derived). *Bubble sort*: the passes are as many as the most larger cards left
of any one card, plus the pass without a swap (each pass takes one larger card
from every card's left); with ``B`` that most, the questions are
``n(n − 1)/2 − D(D − 1)/2``, ``D = n − 1 − B``, and ``B ≤ k`` with
``k!·(k + 1)^(n−k)/n!`` (the left counts are independent and even, a card
``j`` from the top having ``0 … j − 1``), so
``P(D ≥ d) = P(D ≥ d − 1)·(1 − 1/(n − d + 1))^d`` and the mean is
``n(n − 1)/2 − Σ_{d≥2} (d − 1)·P(D ≥ d)`` (derived, summed until the terms are
below a double's reach). ``H_n`` is summed up to a thousand and taken from its
series beyond (Wikipedia, "Harmonic number": ``ln n + γ + 1/(2n) − 1/(12n²) +
1/(120n⁴)``).

**The deck** (:func:`deal`) is sorted, reversed, or shuffled by Fisher and
Yates from Mulberry32 (the birthday paradox's generator, written again here so
a change there unchecks nothing here), whose 32-bit integer steps a browser
repeats bit for bit. The page's first deck: twenty cards from the seed 1945,
the year von Neumann invented merge sort ("Merge sort").

**How long** (:func:`seconds`): the questions at a given number a second; a
person at one a second, a computer at a hundred million (both assumed).

**What it leaves out.** Sorting without comparing (sorting cards into bins by
their number, as a coin sorter does by size), which the bound does not bind;
the cost of moving cards, of memory and of a computer's caches; equal cards;
other pivots (the first, the median of three) and Hoare's partition; the
fastest sorts in use (Timsort, introsort), mixtures of these.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The four methods and the three decks, in the page's order.
METHODS = ("bubble", "insertion", "merge", "quick")
ORDERS = ("shuffled", "sorted", "reversed")

#: The most cards the methods sort card by card: two hundred reversed cards take
#: 19,900 comparisons and as many swaps in bubble sort, the dearest of them.
MOST_CARDS = 200
#: The most cards the counts' formulas take: a billion; bubble sort's mean then
#: sums some 370,000 terms, the dearest of the formulas.
MOST_MANY = 1_000_000_000
#: Up to this many cards ``log₂ n!`` and ``H_n`` are summed term by term; from
#: the next on their series are used, exact to a double's last bits there.
SUMMED = 1_000
#: The Euler–Mascheroni constant, ``H_n − ln n`` in the limit.
EULER_GAMMA = 0.5772156649015329
#: Bubble sort's mean stops summing where a term is this share of the whole.
TINY = 1e-20

#: The page's start: twenty cards from the seed 1945; a million cards and a
#: computer's hundred million comparisons a second for "many cards".
EXHIBIT_CARDS = 20
EXHIBIT_ORDER = "shuffled"
EXHIBIT_SEED = 1945
START_MANY = 1_000_000
START_SPEED = 1e8
#: A person comparing two cards a second, and the speeds the page allows.
HAND_SPEED = 1.0
SLOWEST = 0.1
FASTEST = 1e10

#: Mulberry32's step, added to the state for every draw, and the 32 bits kept.
_STEP = 0x6D2B79F5
_MASK = 0xFFFFFFFF


def _whole(value: int, lowest: int, highest: int, what: str) -> None:
    if isinstance(value, bool) or not isinstance(value, int) or not lowest <= value <= highest:
        raise ValueError(f"{what} is a whole number from {lowest} to {highest}")


def _method(method: str) -> None:
    if method not in METHODS:
        raise ValueError(f"a method is one of {', '.join(METHODS)}")


@dataclass(frozen=True)
class Deck:
    """``cards`` numbered ``1 … n``, sorted, reversed or shuffled from ``seed``."""

    cards: int = EXHIBIT_CARDS
    order: str = EXHIBIT_ORDER
    seed: int = EXHIBIT_SEED

    def __post_init__(self) -> None:
        _whole(self.cards, 1, MOST_CARDS, "the cards")
        if self.order not in ORDERS:
            raise ValueError(f"a deck is one of {', '.join(ORDERS)}")
        _whole(self.seed, 0, _MASK, "a seed")


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in ``[0, 1)``: its
    state is the seed plus ``index + 1`` steps."""
    state = (seed + (index + 1) * _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
    return ((t ^ (t >> 14)) & _MASK) / 4294967296


def deal(deck: Deck) -> tuple[int, ...]:
    """The deck's cards from left to right: ``1 … n`` in order, the other way
    round, or shuffled by Fisher and Yates, swap ``i`` taking draw ``i``."""
    n = deck.cards
    if deck.order == "sorted":
        return tuple(range(1, n + 1))
    if deck.order == "reversed":
        return tuple(range(n, 0, -1))
    cards = list(range(1, n + 1))
    for i in range(n - 1, 0, -1):
        j = math.floor(_draw(deck.seed, n - 1 - i) * (i + 1))
        cards[i], cards[j] = cards[j], cards[i]
    return tuple(cards)


#: One step of a method: ``("compare", i, j)`` the cards at places ``i < j``
#: compared; ``("swap", i, j)`` two cards swapped; ``("move", i, j)`` the card at
#: ``i`` taken out and put in at ``j < i``, the cards between moving up one.
Event = tuple[str, int, int]


def _cards(cards: tuple[int, ...]) -> list[int]:
    n = len(cards)
    if not 1 <= n <= MOST_CARDS or sorted(cards) != list(range(1, n + 1)):
        raise ValueError(f"a deck is the cards 1 to n in some order, n from 1 to {MOST_CARDS}")
    return list(cards)


def _swap(cards: list[int], i: int, j: int, out: list[Event]) -> None:
    cards[i], cards[j] = cards[j], cards[i]
    out.append(("swap", i, j))


def _bubble(cards: list[int], out: list[Event]) -> None:
    """Passes, each one shorter, until one swaps nothing."""
    n, swapped = len(cards), True
    while swapped:
        swapped = False
        for i in range(1, n):
            out.append(("compare", i - 1, i))
            if cards[i - 1] > cards[i]:
                _swap(cards, i - 1, i, out)
                swapped = True
        n -= 1


def _insertion(cards: list[int], out: list[Event]) -> None:
    """Each card swapped leftwards past every larger neighbour."""
    for i in range(1, len(cards)):
        j = i
        while j > 0:
            out.append(("compare", j - 1, j))
            if cards[j - 1] < cards[j]:
                break
            _swap(cards, j - 1, j, out)
            j -= 1


def _merge(cards: list[int], lo: int, hi: int, out: list[Event]) -> None:
    """Top-down: the halves ``lo … mid`` and ``mid … hi`` sorted, then merged in
    place, the right half's first card moved before the left's when smaller."""
    if hi - lo <= 1:
        return
    mid = (lo + hi) // 2
    _merge(cards, lo, mid, out)
    _merge(cards, mid, hi, out)
    i, j = lo, mid
    while i < j < hi:
        out.append(("compare", i, j))
        if cards[j] < cards[i]:
            cards.insert(i, cards.pop(j))
            out.append(("move", j, i))
            j += 1
        i += 1


def _quick(cards: list[int], out: list[Event]) -> None:
    """Lomuto's partition, the last card the pivot; the left part first."""
    stack = [(0, len(cards) - 1)]
    while stack:
        lo, hi = stack.pop()
        if lo >= hi:
            continue
        i = lo
        for j in range(lo, hi):
            out.append(("compare", j, hi))
            if cards[j] < cards[hi]:
                if i != j:
                    _swap(cards, i, j, out)
                i += 1
        if i != hi:
            _swap(cards, i, hi, out)
        stack.append((i + 1, hi))
        stack.append((lo, i - 1))


_SORTS = {"bubble": _bubble, "insertion": _insertion, "quick": _quick}


def events(method: str, cards: tuple[int, ...]) -> tuple[Event, ...]:
    """Every step ``method`` takes on ``cards``, in order."""
    _method(method)
    deck, out = _cards(cards), []
    if method == "merge":
        _merge(deck, 0, len(deck), out)
    else:
        _SORTS[method](deck, out)
    if deck != sorted(deck):
        raise AssertionError(f"{method} left the deck unsorted")
    return tuple(out)


def count(method: str, cards: tuple[int, ...]) -> int:
    """How many questions ``method`` asks of ``cards``."""
    return sum(1 for kind, _, _ in events(method, cards) if kind == "compare")


def inversions(cards: tuple[int, ...]) -> int:
    """The pairs of cards the wrong way round: as many swaps as bubble and
    insertion sort make."""
    deck = _cards(cards)
    return sum(1 for i, a in enumerate(deck) for b in deck[i + 1 :] if a > b)


def _many(n: int) -> None:
    _whole(n, 1, MOST_MANY, "the cards")


def log2_factorial(n: int) -> float:
    """``log₂ n!``: the bits it takes to tell the ``n!`` orders apart; summed up
    to :data:`SUMMED` cards, Stirling's series beyond."""
    _many(n)
    if n <= SUMMED:
        return sum(math.log2(k) for k in range(2, n + 1))
    x = float(n)
    ln = x * math.log(x) - x + 0.5 * math.log(2 * math.pi * x) + 1 / (12 * x) - 1 / (360 * x**3) + 1 / (1260 * x**5)
    return ln / math.log(2)


def bound(n: int) -> int:
    """``⌈log₂ n!⌉``: the questions some deck of ``n`` needs, whatever the method."""
    return math.ceil(log2_factorial(n))


def harmonic(n: int) -> float:
    """``H_n = 1 + 1/2 + … + 1/n``; summed up to :data:`SUMMED`, its series beyond."""
    _many(n)
    if n <= SUMMED:
        return sum(1 / k for k in range(1, n + 1))
    x = float(n)
    return math.log(x) + EULER_GAMMA + 1 / (2 * x) - 1 / (12 * x**2) + 1 / (120 * x**4)


def worst(method: str, n: int) -> int:
    """The most questions ``method`` asks of any deck of ``n``."""
    _method(method)
    _many(n)
    if method == "merge":
        levels = (n - 1).bit_length()
        return n * levels - 2**levels + 1
    return n * (n - 1) // 2


def merge_mean(a: int, b: int) -> float:
    """``a + b − a/(b + 1) − b/(a + 1)``: the mean questions merging ``a`` and
    ``b`` cards, every way of interleaving them as likely."""
    if a == 0 or b == 0:
        return 0.0
    return a + b - a / (b + 1) - b / (a + 1)


def _merge_means(n: int) -> float:
    """Merge sort's mean, level by level: at most two sizes of stretch a level."""
    level = {n: 1}
    total = 0.0
    while any(size > 1 for size in level):
        below: dict[int, int] = {}
        for size, times in level.items():
            if size > 1:
                left, right = size // 2, size - size // 2
                total += times * merge_mean(left, right)
                below[left] = below.get(left, 0) + times
                below[right] = below.get(right, 0) + times
        level = below
    return total


def _bubble_mean(n: int) -> float:
    """``n(n − 1)/2 − Σ_{d≥2} (d − 1)·P(D ≥ d)``, each ``P(D ≥ d)`` from the last."""
    whole = n * (n - 1) / 2
    saved, chance = 0.0, 1.0
    for d in range(1, n):
        chance *= math.exp(d * math.log1p(-1 / (n - d + 1)))
        saved += (d - 1) * chance
        if d >= 2 and (d - 1) * chance < TINY * whole:
            break
    return whole - saved


def mean(method: str, n: int) -> float:
    """The mean questions ``method`` asks of a deck of ``n``, every order as likely."""
    _method(method)
    _many(n)
    if method == "bubble":
        return _bubble_mean(n)
    if method == "insertion":
        return n * (n - 1) / 4 + n - harmonic(n)
    if method == "merge":
        return _merge_means(n)
    return 2 * (n + 1) * harmonic(n) - 4 * n


def bits_per_question(method: str, n: int) -> float:
    """``log₂ n!`` over the mean questions: how much of a bit, on average, each
    of ``method``'s questions tells; 1 for one card's naught over naught."""
    asked = mean(method, n)
    return 1.0 if asked == 0 else log2_factorial(n) / asked


def seconds(questions: float, speed: float) -> float:
    """How long ``questions`` take at ``speed`` comparisons a second."""
    if not (math.isfinite(questions) and questions >= 0):
        raise ValueError("questions are naught or more")
    if not (math.isfinite(speed) and SLOWEST <= speed <= FASTEST):
        raise ValueError(f"a speed is {SLOWEST:g} to {FASTEST:g} comparisons a second")
    return questions / speed


@dataclass(frozen=True)
class SortingFigures:
    #: n, the deck's orders n! as a power of ten, the bits to tell them apart and
    #: the fewest questions.
    cards: int
    orders_log10: float
    bits: float
    bound: int
    #: The pairs the wrong way round in this deck.
    inversions: int
    #: Each method's questions on this deck, on average and at most, in :data:`METHODS`' order.
    counts: tuple[int, ...]
    means: tuple[float, ...]
    worst: tuple[int, ...]


def figures(deck: Deck) -> SortingFigures:
    """The page's numbers for ``deck``."""
    cards = deal(deck)
    n = deck.cards
    return SortingFigures(
        cards=n,
        orders_log10=log2_factorial(n) * math.log10(2),
        bits=log2_factorial(n),
        bound=bound(n),
        inversions=inversions(cards),
        counts=tuple(count(m, cards) for m in METHODS),
        means=tuple(mean(m, n) for m in METHODS),
        worst=tuple(worst(m, n) for m in METHODS),
    )


@dataclass(frozen=True)
class ManyFigures:
    #: n and the speed, comparisons a second.
    cards: int
    speed: float
    #: The bits, the fewest questions on average and for the worst deck, and their time.
    bits: float
    bound: int
    bound_s: float
    #: Each method's mean questions, their time, and the share of a bit each tells.
    means: tuple[float, ...]
    times_s: tuple[float, ...]
    bits_per_question: tuple[float, ...]


def many(n: int, speed: float) -> ManyFigures:
    """The page's "many cards": the means for ``n`` cards and their time at ``speed``."""
    means = tuple(mean(m, n) for m in METHODS)
    bits = log2_factorial(n)
    return ManyFigures(
        cards=n,
        speed=speed,
        bits=bits,
        bound=bound(n),
        bound_s=seconds(bits, speed),
        means=means,
        times_s=tuple(seconds(q, speed) for q in means),
        bits_per_question=tuple(bits_per_question(m, n) for m in METHODS),
    )
