"""Efron's dice, checked: A against B and D against A, two of the circle's
four, against the two thirds the sources state; C against A across the circle
against its 5/9; B against D against their even chances; two dice each, B's
against A's, against the 5/9 James Grime counted; and a thousand seeded games
of D against A against the two thirds, within three standard errors.

The chances here from the faces by hand, as fractions: the share of a die's
faces showing one number times the other die's; the engine counts every pair
of faces (or of sums) there. A share counted from random games is allowed
three of its standard errors, and the case's words say why.
"""

from __future__ import annotations

import math
from fractions import Fraction

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import dice as engine

_EFRON = Source(
    cite="Wikipedia, “Intransitive dice”, §Variations, Efron's dice",
    url="https://en.wikipedia.org/wiki/Intransitive_dice",
    quote="The four dice A, B, C, D have the following numbers on their six faces: A: 4, 4, 4, 4, 0, 0; "
    "B: 3, 3, 3, 3, 3, 3; C: 6, 6, 2, 2, 2, 2; D: 5, 5, 5, 1, 1, 1. Each die is beaten by the previous die in the "
    "list with wraparound, with probability 2/3. C beats A with probability 5/9, and B and D have equal chances of "
    "beating the other.",
)
_MATHWORLD = Source(
    cite="E. W. Weisstein, “Efron's Dice”, MathWorld (citing M. Gardner, “Mathematical Games”, Scientific American "
    "223, December 1970)",
    url="https://mathworld.wolfram.com/EfronsDice.html",
    quote="Efron's dice are a set of four nontransitive dice such that the probabilities of A winning against B, B "
    "against C, C against D, and D against A are all the same. […] The images above depict two different sets of "
    "Efron's dice having 2:1 odds for winning pairs.",
)
_GRIME = Source(
    cite="J. Grime, “Non-transitive Dice”, §Efron Dice and footnote 6",
    url="https://singingbanana.com/dice/article.htm",
    quote="Each die has values: Blue: 3 3 3 3 3 3 Magenta: 2 2 2 2 6 6 Olive: 1 1 1 5 5 5 Red: 0 0 4 4 4 4 As "
    "before, the dice form a "
    "circle where the Blue die beats the Magenta die, the Magenta die beats the Olive die, the Olive die beats the "
    "Red die, and the Red die beats the Blue die, and they each do so with a probability of 2/3. […] [6] Efron "
    "Dice: P(Blue > Magenta) = 2/3, P(Magenta > Olive) = 2/3, P(Olive > Red) = 2/3, P(Red > Blue) = 2/3, "
    "P(Blue > Olive) = 1/2 and P(Magenta > Red) = 5/9",
)
_GRIME_TWO = Source(
    cite="J. Grime, “Non-transitive Dice”, §Efron Dice and footnote 7",
    url="https://singingbanana.com/dice/article.htm",
    quote="Also, this chain does not display the remarkable property of flipping when you double the number of "
    "dice [7]. […] [7] The probabilities for two sets of Efron Dice are: P(Blue > Red) = 5/9, P(Magenta > Blue) "
    "= 5/9, P(Magenta > Olive) = 5/9, P(Olive > Red) = 5/9, […] There is no chain like before.",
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


#: The four dice as the sources list them, written again here: the cases'
#: values come from these, so a die changed in the engine fails them.
_FACES = {
    "A": (4, 4, 4, 4, 0, 0),
    "B": (3, 3, 3, 3, 3, 3),
    "C": (6, 6, 2, 2, 2, 2),
    "D": (5, 5, 5, 1, 1, 1),
}


def _share(die: str, face: int) -> Fraction:
    """The share of ``die``'s six faces showing ``face``."""
    faces = _FACES[die]
    return Fraction(faces.count(face), len(faces))


def _a_beats_b() -> Fraction:
    """B shows 3 on every face, so A wins whenever it shows its 4."""
    return _share("A", 4)


def _d_beats_a() -> Fraction:
    """D's 5 beats every face of A; its 1 beats only A's 0."""
    return _share("D", 5) + _share("D", 1) * _share("A", 0)


def _c_beats_a() -> Fraction:
    """C's 6 beats every face of A; its 2 beats only A's 0."""
    return _share("C", 6) + _share("C", 2) * _share("A", 0)


def _b_beats_d() -> Fraction:
    """B's 3 beats D's 1 and loses to its 5."""
    return _share("D", 1)


def _two_b_beat_two_a() -> Fraction:
    """Two B always add up to 6; two A to 0 (both 0), 4 (one 4) or 8: B wins
    unless both A show their 4."""
    return 1 - _share("A", 4) ** 2


def _setting(first: str, second: str, **more: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the reader's die, the die played
    against it and, for a run, its games and seed, or the dice each."""
    return {"die": first, "against": second, **more}


#: The run: the exhibit's die against its counter, the most games the page plays.
_RUN = (engine.EXHIBIT_DIE, engine.counter(engine.EXHIBIT_DIE))


def _run_share() -> float:
    run = engine.duel(*_RUN, engine.MOST_GAMES, engine.EXHIBIT_SEED)
    return run.won[-1] / engine.MOST_GAMES


def _run_tolerance() -> float:
    """Three standard errors of the share of a thousand games, √(p·(1 − p)/N)
    with p = 2/3, over p: a run strays further about three times in a
    thousand."""
    p = 2 / 3
    return 3 * math.sqrt(p * (1 - p) / engine.MOST_GAMES) / p


CASES: tuple[Case, ...] = (
    Case(
        key="a_beats_b",
        unit="",
        expected=lambda: float(_a_beats_b()),
        measured=lambda: engine.chance("A", "B"),
        # 24 pairs of 36, divided once: rounding only.
        tolerance=1e-12,
        sources=(_EFRON, _MATHWORLD, _GRIME),
        setting=_setting("B", "A"),
    ),
    Case(
        key="d_beats_a",
        unit="",
        expected=lambda: float(_d_beats_a()),
        measured=lambda: engine.chance("D", "A"),
        tolerance=1e-12,
        sources=(_EFRON, _MATHWORLD, _GRIME),
        setting=_setting("A", "D"),
    ),
    Case(
        key="c_beats_a",
        unit="",
        expected=lambda: float(_c_beats_a()),
        measured=lambda: engine.chance("C", "A"),
        tolerance=1e-12,
        sources=(_EFRON, _GRIME),
        setting=_setting("A", "C"),
    ),
    Case(
        key="b_against_d",
        unit="",
        expected=lambda: float(_b_beats_d()),
        measured=lambda: engine.chance("B", "D"),
        tolerance=1e-12,
        sources=(_EFRON, _GRIME),
        setting=_setting("D", "B"),
    ),
    Case(
        key="two_dice",
        unit="",
        expected=lambda: float(_two_b_beat_two_a()),
        measured=lambda: engine.chance("B", "A", 2),
        # 720 pairs of sums of 1296: rounding only.
        tolerance=1e-12,
        sources=(_GRIME_TWO,),
        setting=_setting("A", "B", dice=2),
    ),
    Case(
        key="seeded_run",
        unit="",
        expected=lambda: 2 / 3,
        measured=_run_share,
        tolerance=_run_tolerance(),
        sources=(_MOMENTS, _STANDARD_ERROR),
        derived=True,
        setting=_setting(*_RUN, games=engine.MOST_GAMES, seed=engine.EXHIBIT_SEED),
    ),
)
