"""At a glance (the page ``glancecount``): how many dots one names right without counting, and why it stops at about four.

Up to three or four things are named at once and almost without error (*subitizing*; E. L. Kaufman and colleagues gave it the name in
1949, says Wikipedia). Beyond, an answer without counting is an estimate, whose scatter grows with the number.

**The model** (:func:`answers`) is S. J. Cheyette and S. T. Piantadosi's, "A unified account of numerosity perception", *Nature Human
Behaviour* 4 (2020) 1265, 10.1038/s41562-020-00946-0 (read at par.nsf.gov/servlets/purl/10275754). Nothing in
it knows of a four:

* Small numbers are met more often than large ones: ``P(k) = 1/(Z·k²)``, here for k from 1 to :data:`LARGEST`.
* A glance yields only so many bits: ``min(BITS, RATE·t)``. They are what the answers' distribution ``Q(·|n)`` may differ from ``P`` by
  (Kullback and Leibler's divergence).
* Among all such distributions the one with the least mean square error is taken: ``Q(k|n) ∝ P(k)·e^(−β(n − k)²)``, with β as large
  as the bits allow. The exact answer costs ``log₂(1/P(n))`` bits; where that is affordable, the answer is exact.

β is found by halving an interval sixty times. The paper fitted 4.2 bits and 48.6 bits a second to 100 people.

**The measurement** (:data:`PEOPLE`): the paper's own data (osf.io/svcy5, ``data_anonymized.csv``), counted for this page: its first
experiment (time varied, dot size held), the 120 people of the file with all 150 trials, dots shown for 160 ms or longer; the share of
answers that hit the number exactly. The paper itself speaks of 110 people and leaves out the ten with the greatest error.

**The visitor's test** (:func:`session`, :func:`dots`, :func:`tally`): each number from 1 to 15 as often, in a seeded order, dots at seeded
places; counted apart are the numbers up to :data:`FEW` and those above.

**Left out:** slips of attention (the paper has 5 % blind guesses), how people differ, patterns one knows (a die's six), practice, and
the time an answer takes. Whether there is one system or two is disputed; this is the account with one.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass

from staunlabor.domain.experiments.stroop_effect import draw

#: The paper's group: the most bits a glance yields, and how fast they come, bits a second.
BITS = 4.2
RATE = 48.6
#: The largest number the model reckons with, as the paper's optimiser.
LARGEST = 100
#: As many dots as the paper showed at most, and the test here.
MOST_SHOWN = 15
#: Numbers up to here are counted as few.
FEW = 4
#: So long the test's dots stand, ms.
FLASH_MS = 200.0
#: Named right this often or more counts as seen at a glance.
SURE = 0.9
#: The share of exact answers to 1 to 15 dots shown for 160, 320 or 640 ms: 120 people, 720 answers each.
PEOPLE = (0.954, 0.960, 0.943, 0.878, 0.738, 0.582, 0.446, 0.381, 0.294, 0.214, 0.107, 0.192, 0.087, 0.103, 0.146)

#: How many flashes a run may have: every number as often.
COUNTS = (15, 30)
#: The dots' disc, how far apart their middles are at least, and their radii, all in the card's units.
DISC = 88.0
APART = 20.0
RADII = (5.0, 7.5)

#: The largest β tried: the nearest wrong number is then down by e^−64.
_STEEPEST = 64.0
_HALVINGS = 60
_PRIOR_SUM = sum(1 / k**2 for k in range(1, LARGEST + 1))


@dataclass(frozen=True)
class Setup:
    """The model's glance: how many dots, for how long, ms, and the most bits a glance yields."""

    shown: int = 7
    time_ms: float = FLASH_MS
    most_bits: float = BITS


@dataclass(frozen=True)
class Figures:
    #: The bits this glance yields, and those the exact number would cost.
    bits: float
    need: float
    #: The share of exact answers, the answers' mean, and their standard deviation as a share of the number shown.
    exact: float
    mean: float
    spread: float
    #: The largest number named right in at least nine glances of ten, all smaller ones too.
    glance: int


@dataclass(frozen=True)
class Dot:
    x: float
    y: float
    r: float


@dataclass(frozen=True)
class Answer:
    """A flash answered: how many dots there were and how many the visitor said."""

    shown: int
    said: int


@dataclass(frozen=True)
class Tally:
    """Of the few or of the many: the flashes, how many were answered exactly, and the mean error as a share of the number."""

    flashes: int
    right: int
    off: float


def _checked(s: Setup) -> None:
    if isinstance(s.shown, bool) or not isinstance(s.shown, int) or not 1 <= s.shown <= MOST_SHOWN:
        raise ValueError("1 to 15 dots are shown")
    if not 20 <= s.time_ms <= 640:
        raise ValueError("the dots stand for 20 to 640 ms")
    if not 2 <= s.most_bits <= 6:
        raise ValueError("a glance yields 2 to 6 bits at most")


def cost(n: int) -> float:
    """How many bits the exact number ``n`` costs."""
    return math.log2(_PRIOR_SUM * n * n)


def _tilted(shown: int, beta: float) -> tuple[list[float], float]:
    """``P`` drawn towards ``shown`` with ``beta``, and by how many bits it then differs from ``P``."""
    pulls = [math.exp(-beta * (shown - k) ** 2) for k in range(1, LARGEST + 1)]
    weights = [pull / (_PRIOR_SUM * k * k) for k, pull in enumerate(pulls, 1)]
    whole = sum(weights)
    # log2(Q/P) is log2(pull/whole): a mean of −β(n − k)², less the whole's logarithm.
    square = sum(w * (shown - k) ** 2 for k, w in enumerate(weights, 1)) / whole
    return [w / whole for w in weights], -(beta * square + math.log(whole)) / math.log(2)


def answers(shown: int, bits: float) -> tuple[float, ...]:
    """How often each number from 1 to :data:`LARGEST` is answered to ``shown`` dots, with ``bits`` to spend."""
    if not bits >= 0:
        raise ValueError("no fewer than naught bits")
    if bits >= cost(shown):
        return tuple(1.0 if k == shown else 0.0 for k in range(1, LARGEST + 1))
    low, high = 0.0, _STEEPEST
    for _ in range(_HALVINGS):
        middle = (low + high) / 2
        if _tilted(shown, middle)[1] < bits:
            low = middle
        else:
            high = middle
    return tuple(_tilted(shown, low)[0])


def _glance(bits: float) -> int:
    n = 0
    while n < MOST_SHOWN and answers(n + 1, bits)[n] >= SURE:
        n += 1
    return n


def figures(s: Setup) -> Figures:
    """The page's numbers for ``s``."""
    _checked(s)
    bits = min(s.most_bits, RATE * s.time_ms / 1000)
    said = answers(s.shown, bits)
    mean = sum(k * share for k, share in enumerate(said, 1))
    variance = sum((k - mean) ** 2 * share for k, share in enumerate(said, 1))
    return Figures(
        bits=bits,
        need=cost(s.shown),
        exact=said[s.shown - 1],
        mean=mean,
        spread=math.sqrt(variance) / s.shown,
        glance=_glance(bits),
    )


def dots(seed: int, count: int) -> tuple[Dot, ...]:
    """``count`` seeded dots in the disc, none touching another."""
    if isinstance(count, bool) or not isinstance(count, int) or not 1 <= count <= MOST_SHOWN:
        raise ValueError("1 to 15 dots are shown")
    placed: list[Dot] = []
    i = 0
    while len(placed) < count:
        x, y = (DISC * (2 * draw(seed, i + j) - 1) for j in (0, 1))
        r = RADII[0] + draw(seed, i + 2) * (RADII[1] - RADII[0])
        i += 3
        if x * x + y * y <= DISC * DISC and all((x - d.x) ** 2 + (y - d.y) ** 2 >= APART * APART for d in placed):
            placed.append(Dot(x, y, r))
    return tuple(placed)


def session(seed: int, count: int) -> tuple[int, ...]:
    """A run's numbers, 1 to 15 each as often, shuffled (Fisher-Yates)."""
    if count not in COUNTS:
        raise ValueError("a run has 15 or 30 flashes")
    numbers = [1 + k % MOST_SHOWN for k in range(count)]
    for k in range(count - 1, 0, -1):
        j = int(draw(seed, k) * (k + 1))
        numbers[k], numbers[j] = numbers[j], numbers[k]
    return tuple(numbers)


def tally(given: Sequence[Answer]) -> tuple[Tally, Tally]:
    """The answers to few dots (up to :data:`FEW`) and to many, apart."""
    out = []
    for many in (False, True):
        part = [a for a in given if (a.shown > FEW) is many]
        off = sum(abs(a.said - a.shown) / a.shown for a in part) / len(part) if part else 0.0
        out.append(Tally(flashes=len(part), right=sum(a.said == a.shown for a in part), off=off))
    return out[0], out[1]
