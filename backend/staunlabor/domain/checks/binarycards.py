"""The cards that know your number, checked: two numbers written in twos, Wikipedia's 37 and Leibniz's 13; the largest number five
cards reach; how many numbers a card holds; and, derived, one card told wrongly and how many numbers stand on three of six cards.

Read on 2026-12-26: Leibniz's essay of 1703 as printed (a scan), Wikipedia's "Binary number", "Power of two" and "Finger binary",
and three universities' pages on the cards themselves: Stanford, Vermont and Cambridge (NRICH). Who first made such cards was looked for and
not found; the page says nothing of it.
"""

from __future__ import annotations

from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import binary_magic as engine

_PLACES = Source(
    cite="Wikipedia, “Binary number”, §Counting in binary",
    url="https://en.wikipedia.org/wiki/Binary_number",
    quote='The value of a binary number is the sum of the powers of 2 represented by each "1" bit. For example, the binary number '
    "100101 is converted to decimal form as follows: … 100101₂ = [ 1 × 32 ] + [ 0 × 16 ] + [ 0 × 8 ] + [ 1 × 4 ] + [ 0 × 2 ] + "
    "[ 1 × 1 ] 100101₂ = 37₁₀",
)
_LEIBNIZ = Source(
    cite="G. W. Leibniz, “Explication de l’arithmétique binaire”, Mémoires de l’Académie royale des sciences, 1703, p. 85–86",
    url="https://www.uniba.it/it/docenti/petrocelli-carla/attivita-didattica/explication-de-larithmetique-binaire-1.pdf",
    quote="… si on n’a qu’un de ces nombres de chaque degré, on en peut composer tous les autres nombres entiers au-dessous du "
    "double du plus haut degré. … Et que 1101 ou 13 est la somme de huit, quatre & un.",
)
_SUM = Source(
    cite="Wikipedia, “Power of two”, §Euclid’s Elements, Book IX",
    url="https://en.wikipedia.org/wiki/Power_of_two",
    quote="For example, the sum of the first 5 terms of the series 1 + 2 + 4 + 8 + 16 = 31, which is a prime number.",
)
_HALF = Source(
    cite="C. Cafiero, “A binary puzzle, demystified”, University of Vermont, CS 2210 (2025)",
    url="https://www.uvm.edu/~cbcafier/cs2210/content/00_introduction_overview/mystery_demystified.html",
    quote="Clearly the numbers range from one to 63, and each card has exactly 32 numbers on it.",
)
_COUNT = Source(
    cite="Wikipedia, “Power of two”, §Other properties",
    url="https://en.wikipedia.org/wiki/Power_of_two",
    quote="Each of these is in turn equal to the binomial coefficient indexed by n and the number of 1s being considered (for example, "
    "there are 10-choose-3 binary numbers with ten digits that include exactly three 1s).",
)

_PAGE = engine.Setup()
_THIRTEEN = engine.Setup(cards=4, number=13)
_FIVE = engine.Setup(cards=5, number=31)
_SLIP = engine.Setup(slip=4)


CASES: tuple[Case, ...] = (
    Case(
        key="places",
        unit="",
        # 100101 in twos: 37.
        expected=lambda: 1 * 32 + 0 * 16 + 0 * 8 + 1 * 4 + 0 * 2 + 1 * 1,
        measured=lambda: engine.figures(_PAGE).found,
        tolerance=1e-9,
        sources=(_PLACES,),
        setting=asdict(_PAGE),
    ),
    Case(
        key="leibniz",
        unit="",
        # Eight, four and one: 13.
        expected=lambda: 8 + 4 + 1,
        measured=lambda: engine.figures(_THIRTEEN).found,
        tolerance=1e-9,
        sources=(_LEIBNIZ,),
        setting=asdict(_THIRTEEN),
    ),
    Case(
        key="largest",
        unit="",
        # One less than the double of 16: 31.
        expected=lambda: 1 + 2 + 4 + 8 + 16,
        measured=lambda: engine.figures(_FIVE).largest,
        tolerance=1e-9,
        sources=(_SUM, _LEIBNIZ),
        setting=asdict(_FIVE),
    ),
    Case(
        key="half",
        unit="",
        # Half of the 64 numbers from 0 to 63: 32.
        expected=lambda: 64 / 2,
        measured=lambda: engine.figures(_PAGE).each,
        tolerance=1e-9,
        sources=(_HALF,),
        setting=asdict(_PAGE),
    ),
    Case(
        key="slip",
        unit="",
        # 32 + 1, the 4 forgotten: 33.
        expected=lambda: 37 - 4,
        measured=lambda: engine.figures(_SLIP).found,
        tolerance=1e-9,
        sources=(_PLACES,),
        derived=True,
        setting=asdict(_SLIP),
    ),
    Case(
        key="alike",
        unit="",
        # Three of six: 6·5·4 / (3·2·1) = 20.
        expected=lambda: 6 * 5 * 4 / (3 * 2 * 1),
        measured=lambda: engine.figures(_PAGE).alike,
        tolerance=1e-9,
        sources=(_COUNT,),
        derived=True,
        setting=asdict(_PAGE),
    ),
)
