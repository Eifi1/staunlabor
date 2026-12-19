"""Thrown or made up?, checked: Schilling's own worked count, 208 of the 256
rows of eight tosses without a head run longer than three; a hundred tosses
without a run of six, from his recursion in whole numbers, the chance Varga's
rule calls a thrown row made up; the longest run's mean in two hundred
tosses against his asymptotic formula; his printed thrown row, whose longest
run is eight heads; a person who switches six times in ten (Falk and
Konold's rate) and still writes a run of six in 45.6 % of rows (derived, by
another count); and a thousand rows thrown by the page against the exact
chance, held to three of their standard errors.

The task's references were written from memory. Schilling's paper was read in
full (the JSTOR copy a course page keeps; cited by its DOI); its two rows were
read off the page twice, by the PDF's text and by the letters' strokes in a
600 dpi picture, and agree. Révész's paper (ICM Helsinki 1978, pp. 749–754)
was read: the classroom experiment the task called his is T. Varga's, as he
tells it. Falk and Konold (1997) were read in full; Bar-Hillel and Wagenaar
(1991) only in their abstract, the publisher's site refusing the text.

The expected values are the sources' formulas worked here in whole numbers or
fractions; the measured side is the engine as the page asks it.
"""

from __future__ import annotations

import math
from fractions import Fraction

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import coin_runs as engine

_SCHILLING = "M. F. Schilling, “The Longest Run of Heads”, The College Mathematics Journal 21 (1990), no. 3, 196–207"
_SCHILLING_URL = "https://doi.org/10.1080/07468342.1990.11973306"
_FALK = (
    "R. Falk and C. Konold, “Making Sense of Randomness: Implicit Encoding as a Basis for Judgment”, "
    "Psychological Review 104 (1997), no. 2, 301–318"
)
_FALK_URL = "https://doi.org/10.1037/0033-295X.104.2.301"

_RECURSION = Source(
    cite=f"{_SCHILLING}, p. 198, eq. (1)",
    url=_SCHILLING_URL,
    quote="Let A_n(x) be the number of sequences of length n in which the longest run of heads does not exceed x. "
    "Clearly, F_n(x) = 2^−n A_n(x) […] For n > 3, each favorable sequence begins with either T, HT, HHT, or HHHT and "
    "is followed by a string having no more than three consecutive heads. Thus A_n(3) = A_{n−1}(3) + A_{n−2}(3) + "
    "A_{n−3}(3) + A_{n−4}(3) for n > 3. […] Thus for, say, n = 8 tosses of a fair coin, the probability is 208/2^8 = "
    "0.8125 that the longest head run has length no greater than 3. In the general case we obtain A_n(x) = "
    "Σ_{j=0}^{x} A_{n−1−j}(x) for n > x; 2^n for n ≤ x. (1)",
)
_EITHER = Source(
    cite=f"{_SCHILLING}, pp. 198–199, eq. (2)",
    url=_SCHILLING_URL,
    quote="Let R′_n be the length of the longest such run and let B_n(x) be the number of strings of length n for "
    "which R′_n is less than or equal to x. We then have B_n(0) = 0 and B_n(x) = 2A_{n−1}(x − 1) for x ≥ 1. (2) […] "
    "Letting F′_n(x) = P(R′_n ≤ x), we obtain easily from (2) that F′_n(x) = F_{n−1}(x − 1).",
)
_VARGA = Source(
    cite="P. Révész, “Strong Theorems on Coin Tossing”, Proceedings of the International Congress of "
    "Mathematicians, Helsinki 1978, vol. 2, 749–754, §1.1",
    url="https://www.mathunion.org/fileadmin/ICM/Proceedings/ICM1978.2/ICM1978.2.ocr.pdf",
    quote="A teaching experiment of T. Varga originated a new attack on this problem. […] His secret is that he had "
    "observed that in a randomly produced sequence of length two hundred, there are, say, head-runs of length "
    "seven. On the other hand, he had also observed that most of those children who were to write down an "
    "imaginary random sequence are usually afraid of writing down runs of longer than four. Hence, in order to "
    "find the slips coming from the coin tossing group, he simply selects the ones which contain runs longer than "
    "five.",
)
_MEAN = Source(
    cite=f"{_SCHILLING}, p. 202, eq. (5) and after",
    url=_SCHILLING_URL,
    quote="ER_n = log_{1/p}(nq) + γ/ln(1/p) − 1/2 + r_1(n) + ε_1(n), (5) […] where γ = 0.577… is Euler's constant, "
    "r_1(n) and r_2(n) are very small (e.g., |r_1(n)| < 0.000016, |r_2(n)| < 0.00006 for all n when p = 1/2) "
    "periodic functions of log_{1/p} n, and ε_1(n) and ε_2(n) tend to zero as n → ∞. […] Applying this to n = 200 "
    "we find that the expected length of the longest run of heads is approximately seven, while from (2) the "
    "expectation for the longest run of either pure heads or pure tails is about eight.",
)
_ROWS = Source(
    cite=f"{_SCHILLING}, p. 196",
    url=_SCHILLING_URL,
    quote="The two sequences shown below each purportedly represent the results of 200 tosses of a fair coin. One "
    "of these is an actual sequence obtained from coin tossing, while the other sequence is artificial. […] The "
    "real coin tossing sequence above is #1, which has a longest run of eight heads (twice), while the longest run "
    "found in Sequence #2 is only five heads long.",
)
_ALTERNATION = Source(
    cite=f"{_FALK}, p. 302 and Table 1, p. 304",
    url=_FALK_URL,
    quote="There are n − 1 transitions between successive symbols, and the number of actual changes of symbol is "
    "r − 1. We characterize every sequence by its probability of alternation, P(A), which is computed as (r − 1)/"
    "(n − 1). […] As can be seen, the preferred subjective P(A) of about .6 is stable over many studies and "
    "experimental variations. […] Table 1, Generation: Bakan (1960), sequence, 300, .59; […] Rapoport & Budescu "
    "(1992), sequence, 150, .59",
)

#: The page's row, Schilling's two hundred, his example's eight, and a person's
#: share of switches, written out again from the sources.
_ROW = 100
_LONG_ROW = 200
_EIGHT = 8
_PERSON = Fraction(3, 5)
_SIX = 6
_ROWS_THROWN = 1000
_SCHILLING_LONGEST = 8


def _heads_rows(n: int, x: int) -> int:
    """Schilling's ``A_n(x)``, in whole numbers by his recursion (1)."""
    a: list[int] = []
    for k in range(n + 1):
        a.append(2**k if k <= x else sum(a[k - 1 - j] for j in range(x + 1)))
    return a[n]


def _either_below(n: int, x: int) -> Fraction:
    """``P(R′_n ≤ x) = F_{n−1}(x − 1) = A_{n−1}(x − 1)/2^{n−1}``, by (2)."""
    return Fraction(_heads_rows(n - 1, x - 1), 2 ** (n - 1))


def _person_six(n: int, switch: Fraction) -> Fraction:
    """A row of ``n`` that switches with ``switch`` at every pair holds a run of
    six or more: counted toss by toss over the run then going, in fractions,
    not by Schilling's partition the engine uses."""
    going = [Fraction(0)] * _SIX
    going[1] = Fraction(1)
    for _ in range(n - 1):
        step = [Fraction(0)] * _SIX
        for run, chance in enumerate(going):
            if not chance:
                continue
            step[1] += chance * switch
            if run + 1 < _SIX:
                step[run + 1] += chance * (1 - switch)
        going = step
    return 1 - sum(going)


def _mean_by_formula(n: int) -> float:
    """Schilling's (5) at ``p = 1/2`` for the heads in ``n − 1`` tosses, one
    more for either face by (2): ``log₂((n − 1)/2) + γ/ln 2 − 1/2 + 1``."""
    euler_gamma = 0.5772156649015329
    return math.log2((n - 1) / 2) + euler_gamma / math.log(2) - 0.5 + 1


def _thousand_share() -> float:
    counts = engine.tally(engine.EXHIBIT_SEED, _ROWS_THROWN, _ROW).longest
    return sum(counts[_SIX:]) / _ROWS_THROWN


def _setting(tosses: int, **more: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the rows' length, the thrown row's
    seed, and where a case asks for them, the rows themselves or the thrown
    rows' count."""
    return {"tosses": float(tosses), "seed": float(engine.EXHIBIT_SEED), **more}


CASES: tuple[Case, ...] = (
    Case(
        key="eight",
        unit="",
        # A_8(3) = 208 of 2⁸ = 256; either face in nine tosses is heads in eight, by (2).
        expected=lambda: float(_either_below(_EIGHT + 1, 4)),
        measured=lambda: engine.longest_below(_EIGHT + 1, 4),
        # Whole numbers against a recursion in floats: rounding only.
        tolerance=1e-12,
        sources=(_RECURSION, _EITHER),
        setting=_setting(_EIGHT + 1),
    ),
    Case(
        key="no_six",
        unit="",
        # A_99(4)/2⁹⁹ = 0.193179…: a fifth of thrown rows of a hundred hold no run of six.
        expected=lambda: float(_either_below(_ROW, _SIX - 1)),
        measured=lambda: engine.longest_below(_ROW, _SIX - 1),
        # As above, over 99 pairs.
        tolerance=1e-12,
        sources=(_RECURSION, _EITHER, _VARGA),
        setting=_setting(_ROW),
    ),
    Case(
        key="typical",
        unit="",
        # log₂ 99.5 + γ/ln 2 − 1/2 + 1 = 7.9693 against the exact 7.9770.
        expected=lambda: _mean_by_formula(_LONG_ROW),
        measured=lambda: engine.mean_longest(_LONG_ROW),
        # Schilling's ε₁(n) tends to naught but is not given for n = 200: the
        # exact mean is 0.1 % above it, and 1 % is a twelfth of a toss.
        tolerance=0.01,
        sources=(_MEAN, _EITHER),
        setting=_setting(_LONG_ROW),
    ),
    Case(
        key="schilling",
        unit="",
        expected=lambda: float(_SCHILLING_LONGEST),
        measured=lambda: float(engine.measure(engine.SCHILLING_THROWN).longest),
        # A count: one toss read wrong would make it seven or nine.
        tolerance=1e-12,
        sources=(_ROWS,),
        setting=_setting(_LONG_ROW, mine=engine.SCHILLING_MADE_UP, thrown=engine.SCHILLING_THROWN),
    ),
    Case(
        key="person",
        unit="",
        # 1 − P(no run of six) at a switch share of 3/5 over 99 pairs = 0.455621.
        expected=lambda: float(_person_six(_ROW, _PERSON)),
        measured=lambda: 1.0 - engine.longest_below(_ROW, _SIX - 1, engine.PEOPLE_SWITCH),
        # Fractions on one side, Schilling's partition in floats on the other.
        tolerance=1e-12,
        sources=(_ALTERNATION, _RECURSION),
        derived=True,
        setting=_setting(_ROW),
    ),
    Case(
        key="thousand",
        unit="",
        expected=lambda: float(1 - _either_below(_ROW, _SIX - 1)),
        measured=_thousand_share,
        # The share of a thousand rows spreads by √(0.807 · 0.193/1000) =
        # 0.0125: three of those are 4.6 % of 0.807, and five per cent allows them.
        tolerance=0.05,
        sources=(_RECURSION, _EITHER),
        setting=_setting(_ROW, rows=float(_ROWS_THROWN)),
    ),
)
