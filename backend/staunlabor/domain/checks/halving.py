"""A million in twenty questions, checked: the twenty by doubling; the mean over all
numbers by Knuth's formula for a search that ends in a gap; the look one after another;
a cut at a quarter by the bits an answer carries; the answerer who dodges, who holds out
as long as the counting says; and the twenty-five questions against one lie.

The task's figures held. For the lie, Pelc's article of 1987 answers with a refusal (403)
and was not read; his theorem and the 25 are quoted from Osthus and Watkinson, who prove
the 25 again.

The page runs the browser port (``simulate/halving.ts``), held to this engine by
``engine-cases.json``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import binary_search as engine

MILLION = 1_000_000
BILLION = 1_000_000_000

_TWENTY = Source(
    cite="Wikipedia, “Twenty questions”, §Computers, scientific method, and situation puzzles",
    url="https://en.wikipedia.org/wiki/Twenty_questions",
    quote="Mathematically, if each question is structured to eliminate half the objects, 20 questions allow the "
    "questioner to distinguish between 2²⁰ = 1,048,576 objects.",
)
_GAPS = Source(
    cite="Wikipedia, “Binary search”, §Performance (after Knuth, The Art of Computer Programming 3, §6.2.1)",
    url="https://en.wikipedia.org/wiki/Binary_search",
    quote="When the target element is not in the array, binary search makes "
    "⌊log₂(n)⌋ + 2 − 2^(⌊log₂(n)⌋ + 1)/(n + 1) iterations on average, assuming that the range between and outside "
    "elements is equally likely to be searched.",
)
_LINEAR = Source(
    cite="Wikipedia, “Linear search”",
    url="https://en.wikipedia.org/wiki/Linear_search",
    quote="If each element is equally likely to be searched, then linear search has an average case of (n+1)/2 comparisons",
)
_ENTROPY = Source(
    cite="Wikipedia, “Binary entropy function”",
    url="https://en.wikipedia.org/wiki/Binary_entropy_function",
    quote="H(X) = −p log₂ p − (1 − p) log₂ (1 − p).",
)
_DODGE = Source(
    cite="D. Osthus and R. Watkinson, A simple solution to Ulam's liar game with one lie (2007), p. 2",
    url="https://arxiv.org/abs/0705.1220",
    quote="it is convenient to allow the responder to play an adversarial strategy, i.e. the responder does not have "
    "to think of the integer x in advance",
)
_LIE = Source(
    cite="D. Osthus and R. Watkinson, A simple solution to Ulam's liar game with one lie (2007), Abstract and Theorem 1",
    url="https://arxiv.org/abs/0705.1220",
    quote="Pelc showed that the number of questions required is 25. […] For even n ∈ N, q₁(n) is the smallest integer q "
    "which satisfies n ≤ 2^q/(q + 1).",
)


def _setting(numbers: int, share: int = 50, who: str = "reader", until: str = "start") -> dict[str, float | str]:
    return {"numbers": float(numbers), "share": float(share), "who": who, "until": until}


def _doublings(numbers: int) -> float:
    told_apart, questions = 1, 0
    while told_apart < numbers:
        told_apart, questions = 2 * told_apart, questions + 1
    return float(questions)


def _mean_over_the_gaps() -> float:
    # A list of 999,999 entries has a million gaps, one for each number.
    entries = MILLION - 1
    whole = math.floor(math.log2(entries))
    return whole + 2 - 2.0 ** (whole + 1) / (entries + 1)


def _bits(p: float) -> float:
    return -p * math.log2(p) - (1 - p) * math.log2(1 - p)


def _held_out(numbers: int) -> float:
    """Halving against the answerer who dodges, until one number is left."""
    span, asked = engine.Span(1, numbers), 0
    while span.size > 1:
        cut = engine.middle(span)
        span, asked = engine.answered(span, cut, engine.dodged(span, cut)), asked + 1
    return float(asked)


CASES: tuple[Case, ...] = (
    Case(
        key="million",
        unit="",
        expected=lambda: _doublings(MILLION),
        measured=lambda: float(engine.effort(MILLION).most),
        tolerance=0.0,
        sources=(_TWENTY,),
        setting=_setting(MILLION),
    ),
    Case(
        key="average",
        unit="",
        expected=_mean_over_the_gaps,
        measured=lambda: engine.effort(MILLION).average,
        tolerance=1e-12,
        sources=(_GAPS,),
        setting=_setting(MILLION),
    ),
    Case(
        key="one",
        unit="",
        expected=lambda: (MILLION + 1) / 2,
        measured=lambda: engine.one_by_one(MILLION),
        tolerance=0.0,
        sources=(_LINEAR,),
        setting=_setting(MILLION),
    ),
    Case(
        key="quarter",
        unit="",
        expected=lambda: math.log2(MILLION) / _bits(0.25),
        measured=lambda: engine.effort(MILLION, 25).average,
        tolerance=0.02,
        sources=(_ENTROPY,),
        setting=_setting(MILLION, share=25),
        derived=True,
    ),
    Case(
        key="dodge",
        unit="",
        expected=lambda: _doublings(BILLION),
        measured=lambda: _held_out(BILLION),
        tolerance=0.0,
        sources=(_DODGE, _TWENTY),
        setting=_setting(BILLION, who="dodge", until="end"),
        derived=True,
    ),
    Case(
        key="lie",
        unit="",
        expected=lambda: 25.0,
        measured=lambda: float(engine.with_a_lie(MILLION)),
        tolerance=0.0,
        sources=(_LIE,),
        setting=_setting(MILLION),
    ),
)
