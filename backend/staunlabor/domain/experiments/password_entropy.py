"""How long it takes to guess a password: what counts is among how many equally likely ones it was drawn. The page ``password``.

Three recipes stand side by side, and the thief knows each of them, only not how the draw fell:

* **characters** drawn by lot from a set of ``N`` (the ten digits up to the 94 characters of an English keyboard), ``L`` of them: ``N**L``;
* **words** drawn by lot from a list of 7776, as five dice pick them (Wikipedia, "Diceware"; A. G. Reinhold, "The Diceware FAQ"): ``7776**W``;
* a **habit**: one word, a capital at its front or not, some digits and one sign at the end, as in "Password1!", which NIST SP 800-63B-4,
  appendix A, names as what people make of the rules.

A recipe's strength is the binary logarithm of its number of passwords (Wikipedia, "Password strength"). A thief who has the stolen list of
fingerprints tries one password after another, ``rate`` of them a second, and finds the right one half way through on average. The three rates
the page offers are one graphics card's, measured with hashcat 6.2.6 on an RTX 4090 (S. Croley, 2022), bcrypt with 32 rounds; more rounds take longer in proportion.

**Assumed here**: the habit's word is one of 7776 like the drawn ones, and every word, digit and sign is equally likely in it. Real people
prefer a few, and a thief begins with those: J. Bonneau measured about 20 bits for 70 million real passwords against a thief who does.
**Left out**: guessing at the login itself, where a site locks after some false tries, passwords used twice or given away, several thieves'
cards beyond the one rate, faster cards to come, and people who know their victim.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The characters each set holds. "all" is what an English keyboard prints: 26 small and 26 capital letters, 10 digits, 32 signs.
SETS = {"digits": 10, "lower": 26, "lower_digits": 36, "letters_digits": 62, "all": 94}
#: Words on the list: five dice, 6**5.
WORDS = 7776
#: The habit's parts besides its word: a capital or not, a digit, a sign (94 less the letters and digits).
CASES, DIGITS, SIGNS = 2, 10, 32

#: Guesses a second of one RTX 4090: bcrypt with 32 rounds, which is slow on purpose, SHA-256 and MD5, which are not.
RATES = {"bcrypt": 184_000.0, "sha256": 21.9755e9, "md5": 164.1e9}

#: The bounds of the page's settings: characters, words, the habit's digits, guesses a second.
LENGTH, COUNT, TAIL, RATE = (4, 16), (1, 8), (0, 4), (1e3, 1e14)

YEAR_S = 365.25 * 86_400
#: The times marked on the drawing, s: a second, a day, a year, a million years, the universe's age (13.8 billion years).
MARKS_S = (1.0, 86_400.0, YEAR_S, 1e6 * YEAR_S, 13.8e9 * YEAR_S)


@dataclass(frozen=True, slots=True)
class Setup:
    """The characters' set and number, the number of words, the digits at the habit's end, and the thief's guesses a second."""

    kind: str = "all"
    length: int = 8
    words: int = 5
    digits: int = 1
    rate: float = RATES["sha256"]


@dataclass(frozen=True, slots=True)
class Strength:
    """How many passwords a recipe can give, the same in bits, and how long the thief takes on average, s."""

    count: float
    bits: float
    mean_s: float


@dataclass(frozen=True, slots=True)
class Figures:
    """The three recipes; how many times the characters' work the words make; the bits guessed half way through in each marked time."""

    characters: Strength
    words: Strength
    habit: Strength
    ratio: float
    marks: tuple[float, ...]


def _check(setup: Setup) -> None:
    if setup.kind not in SETS:
        raise ValueError("unknown set of characters")
    for name, value, (low, high) in (
        ("characters", setup.length, LENGTH),
        ("words", setup.words, COUNT),
        ("digits", setup.digits, TAIL),
    ):
        if value != int(value) or not low <= value <= high:
            raise ValueError(f"{low} to {high} {name}")
    if not RATE[0] <= setup.rate <= RATE[1]:
        raise ValueError("1000 to 1e14 guesses a second")


def _strength(count: float, rate: float) -> Strength:
    return Strength(count, math.log2(count), count / (2 * rate))


def figures(setup: Setup) -> Figures:
    """Everything the page shows of a setup."""
    _check(setup)
    characters = _strength(float(SETS[setup.kind]) ** setup.length, setup.rate)
    words = _strength(float(WORDS) ** setup.words, setup.rate)
    habit = _strength(float(WORDS) * CASES * float(DIGITS) ** setup.digits * SIGNS, setup.rate)
    return Figures(
        characters=characters,
        words=words,
        habit=habit,
        ratio=words.count / characters.count,
        marks=tuple(math.log2(2 * setup.rate * seconds) for seconds in MARKS_S),
    )
