"""The text nobody wrote: a die draws one letter after the other, with the odds a real text
gives them after the few letters before, and out come words that almost exist.

**The series** is C. E. Shannon's ("A Mathematical Theory of Communication", *Bell System
Technical Journal* 27, 1948, section 3, "The Series of Approximations to English"): order 0
draws every sign alike, order 1 as often as the text has it, order ``n`` with "probabilities
which depend on the preceding" ``n - 1`` letters. What the page calls the memory is
``n - 1``. He did it without tables, with a book: open it anywhere, look for the letters
written last, write down the one that follows. :func:`babble` does the same, drawing among
all the places of the text at which these letters stand (:func:`followers`).

**The texts** (:data:`TEXTS`). Four of the Brothers Grimm's tales in German (1857) and in
Margaret Hunt's English (1884), some 36,000 signs each, and one word with a space after it,
short enough to count by hand. The alphabet is the signs a text has: for the English Shannon's
27, its 26 letters and the space; the German has no y, but ä, ö and ü. A text is read as a
ring, its beginning after its end, so no place is without a next letter and every group of
``n`` letters is written, in the long run, exactly as often as the text has it.

**What is left to chance** (:func:`spread`): Shannon's ``F_n`` ("Prediction and Entropy of
Printed English", *Bell System Technical Journal* 30, 1951, equation 1), the mean of
``log₂(1/p)`` for the next letter, the letters before it known. ``2**F_n`` is the number of
sides of a fair die that leaves as much open.

**Own or copied?** (:func:`known_share`, :func:`copied`). A word is known if the text has it.
A passage counts as copied where twenty signs in a row stand in the text just so; twenty is
this module's choice. :data:`CURVES` holds both for a long run at each memory.

**What it leaves out.** Capitals, commas and full stops. Any learning: the table only knows
places it has seen, and with five letters or more nearly each has one or two. A language model of
today draws the next piece of a word by odds as well, but works them out with a network
trained on far more text, for contexts no table could list. What a sentence means is nowhere
in here.
"""

from __future__ import annotations

import math
from collections import Counter
from collections.abc import Iterator, Mapping
from dataclasses import dataclass

from staunlabor.domain.experiments.letter_babble_english import ENGLISH
from staunlabor.domain.experiments.letter_babble_german import GERMAN

__all__ = [
    "COPIED",
    "CURVES",
    "LENGTH",
    "MARKOV",
    "MOST_ORDER",
    "TEXTS",
    "Task",
    "babble",
    "copied",
    "followers",
    "known_share",
    "spread",
]

TEXTS = {"german": GERMAN, "english": ENGLISH, "abra": "abrakadabra "}
#: Eight letters before the next: more only copies.
MOST_ORDER = 9
#: How many letters the page draws, and how many signs in a row count as copied.
LENGTH = 2000
COPIED = 20
SEEDS = 2**32

#: A. A. Markov's count of 1913 in the first 20,000 letters of Pushkin's "Eugene Onegin", as
#: IEEE Spectrum tells it: neighbours that are two vowels, two consonants, or one of each.
MARKOV = {"vowels": 1104, "consonants": 3827, "mixed": 15069}

#: By memory, 0 to 8 letters: ``F_n`` in bits, the share of words the text has, and the share
#: copied, in 20,000 letters drawn from seed 1. Held to :func:`spread`, :func:`known_share` and
#: :func:`copied` by the tests; drawing them anew would keep a phone busy for seconds.
CURVES: dict[str, dict[str, tuple[float, ...]]] = {
    "german": {
        "bits": (4.075, 3.101, 2.257, 1.677, 1.254, 0.915, 0.636, 0.411, 0.266),
        "known": (0.027, 0.072, 0.358, 0.677, 0.871, 0.969, 0.992, 0.998, 1.0),
        "copied": (0.0, 0.0, 0.0, 0.0, 0.006, 0.073, 0.26, 0.614, 0.887),
    },
    "english": {
        "bits": (4.015, 3.124, 2.322, 1.675, 1.192, 0.843, 0.614, 0.415, 0.278),
        "known": (0.064, 0.135, 0.405, 0.748, 0.933, 0.993, 1.0, 1.0, 1.0),
        "copied": (0.0, 0.0, 0.0, 0.0, 0.014, 0.103, 0.309, 0.652, 0.87),
    },
}


@dataclass(frozen=True)
class Task:
    """The page's start: a text, how far back the die looks, and which throws it gets."""

    text: str = "german"
    order: int = 4
    seed: int = 1

    def __post_init__(self) -> None:
        _checked(self.text, self.order)
        if not 0 <= self.seed < SEEDS:
            raise ValueError(f"the seed is a whole number from 0 to {SEEDS - 1}")


def _checked(text: str, order: int) -> str:
    if text not in TEXTS:
        raise ValueError(f"the texts are {', '.join(TEXTS)}")
    if order not in range(MOST_ORDER + 1):
        raise ValueError(f"the order is a whole number from 0 to {MOST_ORDER}")
    return TEXTS[text]


def _ring(signs: str, more: int) -> str:
    """The text and ``more`` signs of it over again, from the beginning."""
    return (signs * (more // len(signs) + 2))[: len(signs) + more]


# ── the table and the die ────────────────────────────────────────────────────


def followers(text: str, order: int) -> dict[str, dict[str, int]]:
    """After each group of ``order - 1`` letters, how often each sign follows it, the commonest
    first and alike ones by the alphabet. At order 0 every sign of the text once."""
    signs = _checked(text, order)
    if order == 0:
        return {"": dict.fromkeys(sorted(set(signs)), 1)}
    memory = order - 1
    ring = _ring(signs, memory)
    table: dict[str, Counter[str]] = {}
    for at in range(len(signs)):
        table.setdefault(ring[at : at + memory], Counter())[ring[at + memory]] += 1
    return {
        before: dict(sorted(counts.items(), key=lambda item: (-item[1], item[0]))) for before, counts in table.items()
    }


def _draws(seed: int) -> Iterator[float]:
    """Mulberry32 from ``seed``: draws in ``[0, 1)``, 32-bit steps a browser repeats bit for bit."""
    state = seed
    mask = 0xFFFFFFFF
    while True:
        state = (state + 0x6D2B79F5) & mask
        t = ((state ^ (state >> 15)) * (state | 1)) & mask
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & mask)) & mask) ^ t
        yield ((t ^ (t >> 14)) & mask) / 2**32


def _drawn(counts: Mapping[str, int], chance: float) -> str:
    """One of all the places at which these letters stand, each as likely, and the sign after it."""
    place = math.floor(chance * sum(counts.values()))
    for sign, count in counts.items():
        place -= count
        if place < 0:
            return sign
    raise ValueError("a chance lies from 0 to below 1")


def babble(text: str, order: int, seed: int, drawn: int = LENGTH) -> str:
    """A beginning as long as the memory, from where a word of the text begins, and ``drawn``
    letters after it, each by the odds of the letters before."""
    table = followers(text, order)
    signs = TEXTS[text]
    memory = max(0, order - 1)
    chances = _draws(seed)
    begins = [at for at in range(len(signs)) if signs[at - 1] == " "]
    at = begins[math.floor(next(chances) * len(begins))]
    written = list(_ring(signs, memory)[at : at + memory])
    for _ in range(drawn):
        before = "".join(written[-memory:]) if memory else ""
        written.append(_drawn(table[before], next(chances)))
    return "".join(written)


# ── what is left to chance ───────────────────────────────────────────────────


@dataclass(frozen=True)
class Spread:
    """How much the letters before leave open."""

    #: Shannon's ``F_n``: the bits a letter still carries on average.
    bits: float
    #: How many different groups of letters the table lists.
    groups: int
    #: The share of the text's places at which only one sign can follow.
    settled: float


def spread(text: str, order: int) -> Spread:
    table = followers(text, order)
    places = sum(sum(counts.values()) for counts in table.values())
    bits = settled = 0.0
    for counts in table.values():
        total = sum(counts.values())
        bits += sum(count * math.log2(total / count) for count in counts.values())
        settled += total * (len(counts) == 1)
    return Spread(bits=bits / places, groups=len(table), settled=settled / places)


# ── own or copied ────────────────────────────────────────────────────────────


def known_share(text: str, written: str) -> float | None:
    """The share of the whole words written that the text has; the last counts once a space
    follows it. ``None`` as long as there is none."""
    known = set(TEXTS[text].split())
    words = written[: written.rfind(" ") + 1].split()
    return sum(word in known for word in words) / len(words) if words else None


def copied(text: str, written: str) -> tuple[tuple[int, int], ...]:
    """From where to before where the text is copied: every sign in a passage belongs to twenty in
    a row that stand in the text just so."""
    ring = _ring(TEXTS[text], COPIED)
    known = {ring[at : at + COPIED] for at in range(len(TEXTS[text]))}
    spans: list[tuple[int, int]] = []
    for at in range(len(written) - COPIED + 1):
        if written[at : at + COPIED] not in known:
            continue
        if spans and at <= spans[-1][1]:
            spans[-1] = (spans[-1][0], at + COPIED)
        else:
            spans.append((at, at + COPIED))
    return tuple(spans)
