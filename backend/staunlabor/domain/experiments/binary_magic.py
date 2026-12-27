"""Six cards that know your number (the page ``binarycards``): a number between 1 and 63 stands on some of six cards, and the first
numbers of just these cards add up to it.

**The cards.** Their first numbers double: 1, 2, 4, 8, 16, 32. A card holds every number that needs its first number in the sum, that is
every number with a one at that place when written in twos (N. Parlante and J. Zelenski, "A Binary Parlor Trick", Stanford CS107;
C. Cafiero, "A binary puzzle, demystified", University of Vermont, 2025; NRICH, "Guesswork"). That one number of each degree makes all
numbers below the double of the highest is Leibniz's "propriété célèbre" ("Explication de l'arithmétique binaire", 1703, p. 85-86).

**The answer** (:func:`figures`). Yes or no for each card, and the sum of the first numbers told. One card told wrongly changes the sum by
that card's first number and by nothing else. How many numbers stand on as many cards is a binomial coefficient.

**Left out**: what a real performer adds (the talk, cards in disorder, numbers in disorder on them), and any way of noticing a wrong
answer, which the six cards do not have. Whole numbers only, nothing random.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The page's sets have so many cards.
FEWEST = 3
MOST = 6


@dataclass(frozen=True)
class Setup:
    """How many cards there are, the number thought of, and the first number of the card told wrongly (0: none)."""

    cards: int = 6
    number: int = 37
    slip: int = 0

    def __post_init__(self) -> None:
        if not FEWEST <= self.cards <= MOST:
            raise ValueError(f"cards must be {FEWEST} to {MOST}")
        if not 1 <= self.number < 2**self.cards:
            raise ValueError("the number must stand on one of the cards")
        if self.slip != 0 and self.slip not in firsts(self.cards):
            raise ValueError("slip must be 0 or the first number of a card")


@dataclass(frozen=True)
class CardFigures:
    """What the cards tell."""

    #: The largest number on the cards, and how many numbers each card holds.
    largest: int
    each: int
    #: The first numbers of the cards said to hold the number, their sum, and by how much it misses the number.
    told: tuple[int, ...]
    found: int
    off: int
    #: On how many cards the number really stands, and how many numbers stand on as many, itself among them.
    count: int
    alike: int


def firsts(cards: int) -> tuple[int, ...]:
    """The cards' first numbers: each twice the one before."""
    return tuple(2**k for k in range(cards))


def card(first: int, cards: int) -> tuple[int, ...]:
    """Every number on the card that begins with ``first``."""
    return tuple(n for n in range(1, 2**cards) if n // first % 2 == 1)


def figures(setup: Setup) -> CardFigures:
    """What is told of each card, and what the first numbers of the cards told add up to."""
    first = firsts(setup.cards)
    on = [setup.number in card(f, setup.cards) for f in first]
    told = tuple(f for f, stands in zip(first, on, strict=True) if stands != (f == setup.slip))
    return CardFigures(
        largest=sum(first),
        each=len(card(first[0], setup.cards)),
        told=told,
        found=sum(told),
        off=sum(told) - setup.number,
        count=sum(on),
        alike=math.comb(setup.cards, sum(on)),
    )
