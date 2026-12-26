"""King minus man plus woman, checked: likenesses counted out by hand from the page's own text (the king's with the queen's, with no
word in common, and with the pawn's once he stands in four lines of chess), the reckoning's with the queen, the same with three
lines of chess, where it falls to two thirds, and a length on the drawing's sheet.

What is measured is the engine's :func:`reckon`, which the browser port (``simulate/wordvectors.ts``) is held to.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import word_vectors as engine

_COSINE = Source(
    cite="Wikipedia, “Cosine similarity”",
    url="https://en.wikipedia.org/wiki/Cosine_similarity",
    quote="Cosine similarity is the cosine of the angle between the vectors; that is, it is the dot product of the vectors divided by "
    "the product of their lengths.",
)
_ORTHOGONAL = Source(
    cite="Wikipedia, “Cosine similarity”",
    url="https://en.wikipedia.org/wiki/Cosine_similarity",
    quote="two orthogonal vectors have a similarity of 0",
)
_OFFSET = Source(
    cite="T. Mikolov, W. Yih, G. Zweig, “Linguistic Regularities in Continuous Space Word Representations”, NAACL-HLT 2013, §5",
    url="https://aclanthology.org/N13-1090.pdf",
    quote="compute y = x_b − x_a + x_c. y is the continuous space representation of the word we expect to be the best answer.",
)
_DISTANCE = Source(
    cite="Wikipedia, “Euclidean distance”, §Higher dimensions",
    url="https://en.wikipedia.org/wiki/Euclidean_distance",
    quote="In general, for points given by Cartesian coordinates in n-dimensional Euclidean space, the distance is d(p, q) = "
    "√((p₁ − q₁)² + (p₂ − q₂)² + ⋯ + (pₙ − qₙ)²).",
)


def _alike(word: str, chess: int, rule: engine.Rule) -> float:
    found = engine.reckon(engine.Setup(chess=chess, rule=rule))
    return found.likeness[engine.WORDS.index(word)]


def _king_on_sheet() -> float:
    x, y, _ = engine.reckon(engine.Setup()).sheet[engine.WORDS.index("king")]
    return math.hypot(x, y)


def _setting(chess: int, rule: engine.Rule) -> dict[str, float | str]:
    return {"a": "king", "b": "man", "c": "woman", "chess": chess, "rule": rule}


CASES: tuple[Case, ...] = (
    Case(
        key="royal",
        unit="",
        # In common: crown 3 · 3, throne 3 · 2, castle 2 · 3, together 21; the squares of either row add up to 28.
        expected=lambda: (3 * 3 + 3 * 2 + 2 * 3) / math.sqrt(28 * 28),
        measured=lambda: _alike("queen", 0, "alone"),
        tolerance=1e-9,
        sources=(_COSINE,),
        setting=_setting(0, "alone"),
    ),
    Case(
        key="nothing",
        unit="",
        # The king without chess and the pawn have no neighbour in common.
        expected=lambda: 0.0,
        measured=lambda: _alike("pawn", 0, "alone"),
        tolerance=1e-9,
        sources=(_ORTHOGONAL,),
        setting=_setting(0, "alone"),
    ),
    Case(
        key="chess",
        unit="",
        # Chess 4 · 4, board 4 · 4, game 4 · 3, together 44; the squares: 28 + 3 · 4² and 4² + 4² + 3² + 1².
        expected=lambda: (4 * 4 + 4 * 4 + 4 * 3) / math.sqrt((28 + 48) * 42),
        measured=lambda: _alike("pawn", 4, "alone"),
        tolerance=1e-9,
        sources=(_COSINE,),
        setting=_setting(4, "alone"),
    ),
    Case(
        key="queen",
        unit="",
        # The row reckoned: crown 3, throne 3, castle 2, father −1, mother 3, sister 1, work −1, bread 1, school 1; squares 36.
        # With the queen's: 9 + 6 + 6 + 6 + 1 = 28.
        expected=lambda: (3 * 3 + 3 * 2 + 2 * 3 + 3 * 2 + 1 * 1) / math.sqrt(36 * 28),
        measured=lambda: _alike("queen", 0, "usual"),
        tolerance=1e-9,
        sources=(_OFFSET, _COSINE),
        setting=_setting(0, "usual"),
    ),
    Case(
        key="flip",
        unit="",
        # The queen has no neighbour from chess: 28 on top stays, below the root 36 becomes 36 + 3 · 3² = 63.
        expected=lambda: 28 / math.sqrt((36 + 3 * 3**2) * 28),
        measured=lambda: _alike("queen", 3, "usual"),
        tolerance=1e-9,
        sources=(_OFFSET, _COSINE),
        setting=_setting(3, "usual"),
        derived=True,
    ),
    Case(
        key="sheet",
        unit="",
        # King less man: crown 3, throne 3, castle 2, father −1, house −3, work −3, bread −2, school 1; squares 46.
        expected=lambda: math.sqrt(3**2 + 3**2 + 2**2 + 1 + 3**2 + 3**2 + 2**2 + 1),
        measured=_king_on_sheet,
        tolerance=1e-9,
        sources=(_DISTANCE,),
        setting=_setting(0, "usual"),
        derived=True,
    ),
)
