"""Two nails, and one is not enough, checked: the two-nail hanging of Demaine and others, which falls from either nail;
their three-nail and four-nail hangings that fall from any one; the longer one nail by nail; the hanging that needs two of
three nails gone; and the one that falls from the first nail or from both others.

The task's references were written from memory. The paper (arXiv:1203.3602v2) was read whole and holds. Every expected
number is worked out here by hand from its statements, never by the engine's word reduction. The two cases that count sets
of nails are derived: the paper says which pulls fell the picture, the count is one step on.
"""

from __future__ import annotations

from collections.abc import Callable

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import picture_hanging as engine

_URL = "https://arxiv.org/abs/1203.3602"
_CITE = "E. D. Demaine, M. L. Demaine, Y. N. Minsky, J. S. B. Mitchell, R. L. Rivest, M. Pătraşcu, “Picture-Hanging Puzzles”"

_TWO = Source(
    cite=f"{_CITE}, §3.2",
    url=_URL,
    quote="Thus the original weaving x₁x₂x₁⁻¹x₂⁻¹ is nontrivially linked with the nails because nothing simplifies; but "
    "if we remove either nail, everything cancels and we are left with the empty sequence, which represents the trivial "
    "weaving that is not linked with the nails (i.e., the picture falls).",
)
_LONG = Source(
    cite=f"{_CITE}, §3.3, “Exponential construction”",
    url=_URL,
    quote="More precisely, the number of symbols in Sₙ is 2ⁿ + 2ⁿ⁻¹ − 2.",
)
_THREE = Source(
    cite=f"{_CITE}, §3.3, “Exponential construction”",
    url=_URL,
    quote="Therefore, no matter which nail we remove, the picture falls.",
)
_FOUR = Source(
    cite=f"{_CITE}, §3.3, “Polynomial construction”",
    url=_URL,
    quote="This sequence has 16 symbols compared to the 22 from S(4) above.",
)
_PUZZLE_2 = Source(
    cite=f"{_CITE}, §2, Puzzle 2",
    url=_URL,
    quote="Hang a picture on three nails so that removing any two nails fells the picture, but removing any one nail "
    "leaves the picture hanging.",
)
_PUZZLE_3 = Source(
    cite=f"{_CITE}, §2, Puzzle 3",
    url=_URL,
    quote="Hang a picture on three nails so that removing the first nail fells the picture, as does removing both the "
    "second and third nails, but removing just the second or just the third nail leaves the picture hanging.",
)
_SOLUTIONS = Source(
    cite=f"{_CITE}, appendix A",
    url=_URL,
    quote="Puzzle 2: x₁x₂x₃x₁⁻¹x₂⁻¹x₃⁻¹. Puzzle 3: [x₁, x₂x₃] = x₁x₂x₃x₁⁻¹x₃⁻¹x₂⁻¹, where the nails are ordered from left "
    "to right.",
)

#: The paper's words, written out by hand from its text.
_WORDS = {
    "trick": "abAB",
    "three": "abABcbaBAC",
    "four_long": "abABcbaBACdcabABCbaBAD",
    "four_short": "abABcdCDbaBAdcDC",
    "two_of_three": "abcABC",
    "mixed": "abcACB",
}


def _singles(nails: int, word: str) -> float:
    """How many single nails fell the picture."""
    felled = engine.figures(engine.Hanging(nails, word)).felled
    return float(sum(len(some) == 1 for some in felled))


def _sets(word: str) -> Callable[[], float]:
    """How many of the seven sets of three nails fell the picture."""
    return lambda: float(len(engine.figures(engine.Hanging(3, word)).felled))


def _turns(nails: int, way: str, word: str) -> float:
    """The page's table's turns for ``nails`` nails; naught if the hanging set up has not as many, or does not fall from
    any one nail."""
    row = next(row for row in engine.table() if row["nails"] == nails)
    shown = engine.figures(engine.Hanging(nails, word))
    return float(row[way]) if shown.any_one and shown.turns == row[way] else 0.0


CASES: tuple[Case, ...] = (
    Case(
        key="trick",
        unit="",
        # Either of the two nails.
        expected=lambda: 2.0,
        measured=lambda: _singles(2, _WORDS["trick"]),
        tolerance=0.0,
        sources=(_TWO,),
        setting={"nails": 2, "word": _WORDS["trick"]},
    ),
    Case(
        key="three",
        unit="",
        # 2³ + 2² − 2 = 10.
        expected=lambda: 2.0**3 + 2**2 - 2,
        measured=lambda: _turns(3, "nail_by_nail", _WORDS["three"]),
        tolerance=0.0,
        sources=(_LONG, _THREE),
        setting={"nails": 3, "word": _WORDS["three"]},
    ),
    Case(
        key="four_long",
        unit="",
        # 2⁴ + 2³ − 2 = 22.
        expected=lambda: 2.0**4 + 2**3 - 2,
        measured=lambda: _turns(4, "nail_by_nail", _WORDS["four_long"]),
        tolerance=0.0,
        sources=(_LONG, _FOUR),
        setting={"nails": 4, "word": _WORDS["four_long"]},
    ),
    Case(
        key="four_short",
        unit="",
        expected=lambda: 16.0,
        measured=lambda: _turns(4, "by_halves", _WORDS["four_short"]),
        tolerance=0.0,
        sources=(_FOUR,),
        setting={"nails": 4, "word": _WORDS["four_short"]},
    ),
    Case(
        key="two_of_three",
        unit="",
        # The three pairs, and all three nails at once.
        expected=lambda: 3.0 + 1,
        measured=_sets(_WORDS["two_of_three"]),
        tolerance=0.0,
        sources=(_PUZZLE_2, _SOLUTIONS),
        derived=True,
        setting={"nails": 3, "word": _WORDS["two_of_three"]},
    ),
    Case(
        key="mixed",
        unit="",
        # Every set with the first nail, four of them, and the second and third together.
        expected=lambda: 4.0 + 1,
        measured=_sets(_WORDS["mixed"]),
        tolerance=0.0,
        sources=(_PUZZLE_3, _SOLUTIONS),
        derived=True,
        setting={"nails": 3, "word": _WORDS["mixed"]},
    ),
)
