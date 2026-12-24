"""Flip, mirror, find: Grover's quantum search, round by round.

The exhibit (the page ``grover``) is Lov Grover's search (*A fast quantum mechanical algorithm for
database search*, Proc. 28th ACM STOC, 212, 1996; read as arXiv:quant-ph/9605043). ``N = 2^n`` boxes in
no order, ``t`` of them full; one may ask of a box whether it is full. A register of ``n`` qubits carries
one number for every box, the amplitude; the square of it is the probability that a measurement gives that box.

**The rounds** (:func:`walk`). At first every amplitude is ``1/√N``. A round has two halves: the question
turns the sign of the full boxes' amplitudes (*flip*), then every amplitude is mirrored at the mean of all
of them, ``a → 2m − a`` (*mirror*; Grover's "inversion about average"). By symmetry all full boxes have
one amplitude and all empty ones another, so two numbers follow the whole register, as in Boyer, Brassard,
Høyer and Tapp (*Tight bounds on quantum searching*, arXiv:quant-ph/9605034), and a million boxes are no
more work than four. With ``sin²θ = t/N`` their closed form is ``sin((2r + 1)θ)/√t`` after ``r`` rounds.

**When to stop** (:func:`best_round`). The chance rises, comes to a first crest near ``π/4·√(N/t)``
rounds, falls again, and so on: 804 rounds for one full box among ``2^20``.

**Without quantum mechanics** (:func:`figures`, ``classical``) one opens as many boxes as were asked about
and points blindly at another, as Figgatt and others count it (arXiv:1703.10535): 25 % after one
question among eight. Until a full one is found it takes ``(N + 1)/(t + 1)`` boxes on average.

**The measurement** (:func:`measure`) gives one box, drawn from a seed (Mulberry32).

**What it leaves out.** Every operation is exact; real qubits lose their state and every gate errs. One question
is counted as one, though the machine may have to look twice for it (Boyer and others count two look-ups per round,
one of them to clean up). How long a question takes, and how the boxes get into the machine, is not modelled.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

LEAST_QUBITS = 2
MOST_QUBITS = 20
MOST_HITS = 3
#: The rounds walked at least, where the first crest comes at once or never.
LEAST_LAST_ROUND = 6
#: More half rounds than the page ever walks (6436, for a million boxes).
MOST_HALVES = 10_000
#: The page's seed: its first measurement after three rounds of the page's start gives the full box.
EXHIBIT_SEED = 1996


def _whole(value: float, least: int, most: int) -> bool:
    return not isinstance(value, bool) and isinstance(value, int) and least <= value <= most


@dataclass(frozen=True)
class Setup:
    #: So many qubits stand for ``2^qubits`` boxes.
    qubits: int = 4
    #: How many boxes are full.
    hits: int = 1
    #: The number of the first full box, from 1; any others stand evenly spaced after it.
    box: int = 11

    def __post_init__(self) -> None:
        if not _whole(self.qubits, LEAST_QUBITS, MOST_QUBITS):
            raise ValueError(f"the search takes {LEAST_QUBITS} to {MOST_QUBITS} qubits")
        if not _whole(self.hits, 1, MOST_HITS):
            raise ValueError(f"one to {MOST_HITS} boxes are full")
        if not _whole(self.box, 1, 2**self.qubits):
            raise ValueError("the full box is one of the boxes")


@dataclass(frozen=True)
class State:
    """The amplitude of every full box and of every empty one."""

    full: float
    empty: float


def full_boxes(s: Setup) -> list[int]:
    """The numbers of the full boxes, in order."""
    boxes = 2**s.qubits
    return sorted((s.box - 1 + k * (boxes // s.hits)) % boxes + 1 for k in range(s.hits))


def mean(s: Setup, state: State) -> float:
    """The mean of all amplitudes, at which they are mirrored."""
    boxes = 2**s.qubits
    return (s.hits * state.full + (boxes - s.hits) * state.empty) / boxes


def chance(s: Setup, state: State) -> float:
    """The probability that a measurement now gives a full box."""
    return s.hits * state.full**2


def walk(s: Setup, halves: int) -> list[State]:
    """The register at the start and after each of ``halves`` half rounds: flip, mirror, flip, mirror …"""
    if not _whole(halves, 0, MOST_HALVES):
        raise ValueError(f"the search is walked for 0 to {MOST_HALVES} half rounds")
    level = 1 / math.sqrt(2**s.qubits)
    states = [State(level, level)]
    for half in range(halves):
        now = states[-1]
        if half % 2 == 0:
            states.append(State(-now.full, now.empty))
        else:
            m = mean(s, now)
            states.append(State(2 * m - now.full, 2 * m - now.empty))
    return states


def best_round(s: Setup) -> int:
    """The rounds to the first crest of the chance: the whole number nearest ``π/(4θ) − 1/2``."""
    theta = math.asin(math.sqrt(s.hits / 2**s.qubits))
    # A tie (half of the boxes full) goes to the fewer rounds.
    return max(0, math.ceil(math.pi / (4 * theta) - 1 - 1e-9))


def last_round(s: Setup) -> int:
    """How far the page goes: past the second crest."""
    return max(LEAST_LAST_ROUND, 4 * best_round(s) + 2)


def classical(s: Setup, questions: int) -> float:
    """The chance without quantum mechanics: so many boxes opened, and if all were empty one more pointed at blindly."""
    boxes, seen = 2**s.qubits, questions + 1
    missed = 1.0
    for k in range(s.hits):
        missed *= max(0, boxes - seen - k) / (boxes - k)
    return 1 - missed


@dataclass(frozen=True)
class GroverFigures:
    boxes: int
    #: The questions asked so far: one in every round, in its first half.
    asked: int
    #: The chance that a measurement now gives a full box, and the one without quantum mechanics.
    chance: float
    classical: float
    #: The rounds to the first crest, and the chance there.
    best: int
    best_chance: float
    #: The rounds the page goes to.
    last: int
    #: Boxes to open on average, one after the other, until a full one is found.
    classical_mean: float


def figures(s: Setup, halves: int) -> GroverFigures:
    """The page's numbers after ``halves`` half rounds."""
    best = best_round(s)
    states = walk(s, max(halves, 2 * best))
    asked = (halves + 1) // 2
    return GroverFigures(
        boxes=2**s.qubits,
        asked=asked,
        chance=chance(s, states[halves]),
        classical=classical(s, asked),
        best=best,
        best_chance=chance(s, states[2 * best]),
        last=last_round(s),
        classical_mean=(2**s.qubits + 1) / (s.hits + 1),
    )


def _draw(seed: int) -> float:
    """Mulberry32's first draw after ``seed``, in [0, 1)."""
    if not _whole(seed, 0, 2**32 - 1):
        raise ValueError("a seed is a whole number of 32 bits")
    state = (seed + 0x6D2B79F5) & 0xFFFFFFFF
    t = ((state ^ (state >> 15)) * (state | 1)) & 0xFFFFFFFF
    t = (((t + (((t ^ (t >> 7)) * (t | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF) ^ t) & 0xFFFFFFFF
    return (t ^ (t >> 14)) / 4294967296


def measure(s: Setup, state: State, seed: int) -> int:
    """The number of the box that a measurement gives: one draw, by the squares of the amplitudes."""
    p, draw, full = chance(s, state), _draw(seed), full_boxes(s)
    if draw < p:
        return full[min(s.hits - 1, math.floor(draw / p * s.hits))]
    empty = 2**s.qubits - s.hits
    box = min(empty - 1, math.floor((draw - p) / (1 - p) * empty)) + 1
    for number in full:
        if number <= box:
            box += 1
    return box
