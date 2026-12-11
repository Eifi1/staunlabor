"""Mozart's dice game, checked: a 7 of two dice against the pairs of faces
listed by hand and the sum's distribution the source gives; the table's 176
bars against eleven rows of sixteen columns; the different waltzes counted
from the notes against the 2·11¹⁴ the source states; the likeliest waltz and
the chance two sets of throws give the same one, from the same structure by
hand; and a thousand seeded waltzes' sevens against 1/6, within three
standard errors.

The chances here by hand, as fractions: the 36 pairs of faces listed, and the
table's structure as the source states it (eleven different bars in fourteen
columns, one in the eighth, two in the sixteenth); the engine counts the
different bars from the notes there. The checks module is named after the
exhibit, ``mozart``, as the fingerprint walks it; the engine is
``mozart_dice``.
"""

from __future__ import annotations

import math
from fractions import Fraction

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import mozart_dice as engine

_DICE_SUM = Source(
    cite="Wikipedia, “Random variable”, §Examples, Discrete random variable, Dice roll",
    url="https://en.wikipedia.org/wiki/Random_variable",
    quote="The total number rolled (the sum of the numbers in each pair) is then a random variable X given by the "
    "function that maps the pair to the sum: X((n_1, n_2)) = n_1 + n_2 and (if the dice are fair) has a "
    "probability mass function f_X given by: f_X(S) = \\frac{\\min(S-1, 13-S)}{36}, \\text{ for } S \\in "
    "\\{2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12\\}",
)
_WALTZES = Source(
    cite="Wikipedia, “Musikalisches Würfelspiel”",
    url="https://en.wikipedia.org/wiki/Musikalisches_W%C3%BCrfelspiel",
    quote="All measures except 8 and 16 have different possibilities for each roll (i.e. 11 different versions), "
    "with measure 8 only having one possibility and measure 16 having two. This gives a total of 2×11¹⁴ = "
    "759,499,667,166,482 different yet similar waltzes. If the game is played with dice (as intended), then these "
    "different pieces are not equally likely due to the different probabilities for different dice sums.",
)
_BARS = Source(
    cite="Wikipedia, “Musikalisches Würfelspiel”",
    url="https://en.wikipedia.org/wiki/Musikalisches_W%C3%BCrfelspiel",
    quote="Mozart's manuscript, written in 1787, consisting of 176 one-bar fragments of music, appears to be some "
    "kind of game or system for constructing music out of two-bar fragments, but contains no instructions and there "
    "is no evidence that dice were involved.",
)
_MOMENTS = Source(
    cite="Wikipedia, “Binomial distribution”, §Properties, Expected value and variance",
    url="https://en.wikipedia.org/wiki/Binomial_distribution",
    quote="If X ~ B(n, p), that is, X is a binomially distributed random variable, n being the total number of "
    "experiments and p the probability of each experiment yielding a successful result, then the expected value "
    "of X is: \\operatorname{E}[X] = np. […] The variance is: \\operatorname{Var}(X) = npq = np(1 - p).",
)
_STANDARD_ERROR = Source(
    cite="Wikipedia, “Standard error”, §Standard error of the sample mean, Exact value",
    url="https://en.wikipedia.org/wiki/Standard_error",
    quote="The mean value calculated from the sample, \\bar{x}, will have an associated standard error on the mean, "
    "{\\sigma}_\\bar{x}, given by: {\\sigma}_\\bar{x} = \\frac{\\sigma}{\\sqrt{n}}.",
)

#: The table's shape and the sums two dice show, written again here.
_ROWS = 11
_COLUMNS = 16
_SUMS = range(2, 13)


def _pairs(total: int) -> int:
    """The pairs of faces of two dice adding up to ``total``, listed one by one."""
    return sum(1 for a in range(1, 7) for b in range(1, 7) if a + b == total)


def _p(total: int) -> Fraction:
    return Fraction(_pairs(total), 36)


def _seven() -> Fraction:
    return _p(7)


def _different() -> int:
    """Eleven different bars in fourteen columns, one in the eighth, two in
    the sixteenth, as the source states."""
    return 11**14 * 1 * 2


#: In the sixteenth column one sum's bar is not the other ten's, read off
#: the table: bar 78, at 11.
_ODD_SUM = 11


def _likeliest() -> Fraction:
    """A 7 in each of the fourteen columns of eleven bars; the eighth column
    always; in the sixteenth, any sum but the odd one."""
    return _p(7) ** 14 * 1 * (1 - _p(_ODD_SUM))


def _same() -> Fraction:
    """In a column of eleven different bars two waltzes agree with the chance
    ``Σ f(S)²``; in the eighth always; in the sixteenth when both took the ten
    or both the odd one."""
    eleven = sum(_p(s) ** 2 for s in _SUMS)
    sixteenth = (1 - _p(_ODD_SUM)) ** 2 + _p(_ODD_SUM) ** 2
    return eleven**14 * 1 * sixteenth


def _table_bars() -> float:
    """The different numbers in the engine's table that name a bar of its score."""
    return float(len({n for row in engine.TABLE for n in row} & set(engine.BARS)))


#: The run: the most waltzes the page throws, from its first seed.
_TALLY = (engine.EXHIBIT_SEED, engine.MOST_WALTZES)
_THROWN = 16 * engine.MOST_WALTZES


def _tally_share() -> float:
    return engine.tally(*_TALLY)[7 - 2] / _THROWN


def _tally_tolerance() -> float:
    """Three standard errors of the share of sevens in 16 000 throws,
    √(p·(1 − p)/N) with p = 1/6, over p."""
    p = 1 / 6
    return 3 * math.sqrt(p * (1 - p) / _THROWN) / p


CASES: tuple[Case, ...] = (
    Case(
        key="seven",
        unit="",
        expected=lambda: float(_seven()),
        measured=lambda: engine.chance(7),
        # 6 pairs of 36, divided once: rounding only.
        tolerance=1e-12,
        sources=(_DICE_SUM,),
        setting={"seed": engine.EXHIBIT_SEED, "waltzes": engine.MOST_WALTZES},
    ),
    Case(
        key="table_size",
        unit="",
        expected=lambda: float(_ROWS * _COLUMNS),
        measured=_table_bars,
        tolerance=0.0,
        sources=(_BARS,),
        setting={},
    ),
    Case(
        key="different_waltzes",
        unit="",
        expected=lambda: float(_different()),
        measured=lambda: float(engine.waltzes()),
        # Whole numbers below 2⁵³, exact as floats.
        tolerance=0.0,
        sources=(_WALTZES,),
        setting={},
    ),
    Case(
        key="likeliest",
        unit="",
        expected=lambda: float(_likeliest()),
        measured=lambda: engine.likeliest().chance,
        # Sixteen factors multiplied in floats: a few last bits.
        tolerance=1e-12,
        sources=(_DICE_SUM, _WALTZES),
        derived=True,
        setting={"sum": 7},
    ),
    Case(
        key="same_waltz",
        unit="",
        expected=lambda: float(_same()),
        measured=engine.same_chance,
        tolerance=1e-12,
        sources=(_DICE_SUM, _WALTZES),
        derived=True,
        setting={},
    ),
    Case(
        key="seeded_tally",
        unit="",
        expected=lambda: 1 / 6,
        measured=_tally_share,
        tolerance=_tally_tolerance(),
        sources=(_MOMENTS, _STANDARD_ERROR),
        derived=True,
        setting={"seed": engine.EXHIBIT_SEED, "waltzes": engine.MOST_WALTZES},
    ),
)
