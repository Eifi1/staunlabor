"""The machine that learns from its mistakes, checked: the weights Raschka's
program finds for a hundred irises; how many colourings of four corners and of six
dots it can learn at all; a pair of dots on which it makes every mistake Novikoff's
theorem allows; what one mistake changes; and the second layer that solves the
exclusive or.

The task's references were written from memory; all quoted here were read on
2026-12-22. Rosenblatt's paper of 1958 is behind a paywall: the rule is quoted from
Wikipedia and from Raschka. Raschka's second pair of irises, which no line parts, is
no case: his 43 wrong flowers of 100 hang on the last digits of his computer's
numbers, the page's whole parts give 47.

Two cases are derived: the pair of dots, whose margin is read off a drawing, and the
change by one mistake, from the rule itself.
"""

from __future__ import annotations

import math
from itertools import product

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import perceptron as engine

_URL = "https://en.wikipedia.org/wiki/Perceptron"
_URL_SEPARABLE = "https://en.wikipedia.org/wiki/Linear_separability"
_URL_RASCHKA = "https://sebastianraschka.com/Articles/2015_singlelayer_neurons.html"

_WEIGHTS = Source(
    cite="S. Raschka, “Single-Layer Neural Networks and Gradient Descent” (2015), §Implementing the Perceptron Rule",
    url=_URL_RASCHKA,
    quote="ppn = Perceptron(epochs=10, eta=0.1) … Weights: [-0.4  -0.68  1.82] As we can see, the perceptron "
    "converges after the 6th iteration and separates the two flower classes perfectly.",
)
_STEP = Source(
    cite="S. Raschka, as before, §The Perceptron Learning Rule",
    url=_URL_RASCHKA,
    quote="However, in case of a wrong prediction, the weights are being “pushed” towards the direction of the "
    "positive or negative target class, respectively: Δw_j = η(1 − −1) x_j = η(2) x_j",
)
_FLOWERS = Source(
    cite="R. A. Fisher (1936), Iris, UCI Machine Learning Repository, iris.names",
    url="https://archive.ics.uci.edu/ml/machine-learning-databases/iris/iris.names",
    quote="The data set contains 3 classes of 50 instances each, where each class refers to a type of iris plant. "
    "One class is linearly separable from the other 2; the latter are NOT linearly separable from each other.",
)
_BOOLEAN = Source(
    cite="Wikipedia, “Linear separability”, §Linear separability of Boolean functions in n variables, the table",
    url=_URL_SEPARABLE,
    quote="Number of variables | Boolean functions | Linearly separable Boolean functions … 2 | 16 | 14",
)
_COUNT = Source(
    cite="Wikipedia, “Linear separability”, §Number of linear separations",
    url=_URL_SEPARABLE,
    quote="Let T(N, K) be the number of ways to linearly separate N points (in general position) in K dimensions, "
    "then T(N, K) = 2^N for K ≥ N, 2 Σ_{k=0}^{K−1} (N−1 choose k) for K < N",
)
_NOVIKOFF = Source(
    cite="Wikipedia, “Perceptron”, §Convergence of one perceptron on a linearly separable dataset",
    url=_URL,
    quote="Then the perceptron 0-1 learning algorithm converges after making at most (R/γ)² mistakes, for any "
    "learning rate, and any method of sampling from the dataset.",
)
_COLLINS = Source(
    cite="M. Collins, “Convergence Proof for the Perceptron Algorithm”, Columbia University, figure 1",
    url="https://www.cs.columbia.edu/~mcollins/courses/6998-2012/notes/perc.converge.pdf",
    quote="Definition: sign(z) = 1 if z ≥ 0, −1 otherwise. … If y′ ≠ y_t Then θ = θ + y_t x_t, Else leave θ unchanged",
)
_XOR = Source(
    cite="Wikipedia (de), «Perzeptron», §XOR-Problem",
    url="https://de.wikipedia.org/wiki/Perzeptron",
    quote="Frank Rosenblatt hatte zwar gezeigt, dass der logische Operator XOR durch die Verwendung eines "
    "mehrlagigen Perzeptrons beschrieben werden kann, was sich aus der Äquivalenz zur folgenden Kombination der "
    "Operatoren OR, AND und NOT ergibt: (A ∨ B) ∧ ¬(A ∧ B).",
)

#: Raschka's η is 0.1 and his difference of target and output 2: a step of 0.2 here.
_RASCHKA_STEP = 0.2
#: Two dots of one colour, one unit left and right of the middle.
_PAIR: tuple[engine.Dot, ...] = ((20, 0, -1), (-20, 0, -1))
#: Looks after which a lesson that will end has ended, on every board here.
_ENOUGH = 20_000


def _taught(at: engine.Board) -> engine.Lesson:
    return engine.go_on(at, engine.order(len(at.dots), 0), engine.Lesson(), _ENOUGH)


def _learnable(at: engine.Board) -> float:
    """How many of all colourings of the board's dots it gets right in the end."""
    count = 0
    for colours in product((1, -1), repeat=len(at.dots)):
        dots = tuple((x, y, c) for (x, y, _), c in zip(at.dots, colours, strict=True))
        painted = engine.Board(at.per, dots)
        count += engine.done(painted, _taught(painted))
    return float(count)


def _petal_weight() -> float:
    at = engine.board("iris")
    return engine.shown(at, _taught(at).weights, _RASCHKA_STEP)[1]


def _push() -> float:
    """How far one mistake moves the first dot's sum, towards its colour."""
    at = engine.board("rule")
    x, y, colour = at.dots[0]
    after = engine.go_on(at, engine.order(len(at.dots), 0), engine.Lesson(), 1)
    moved = engine.score(at, after.weights, x, y) - engine.score(at, after.before, x, y)
    return colour * moved / at.per**2


def _pushed() -> float:
    x, y, _ = engine.board("rule").dots[0]
    return (x / 100) ** 2 + (y / 100) ** 2 + 1


def _layer() -> float:
    return float(sum(engine.layered(x, y)[2] == (x != y) for x, y in product((0, 1), repeat=2)))


CASES: tuple[Case, ...] = (
    Case(
        key="iris",
        unit="1/cm",
        expected=lambda: 1.82,
        measured=_petal_weight,
        # He prints two decimals; the sum itself has no more.
        tolerance=1e-9,
        sources=(_WEIGHTS, _STEP, _FLOWERS),
        setting={"board": "iris", "order": 0.0, "step": _RASCHKA_STEP, "looks": float(_ENOUGH)},
    ),
    Case(
        key="corners",
        unit="",
        expected=lambda: 14.0,
        measured=lambda: _learnable(engine.board("corners")),
        tolerance=1e-12,
        sources=(_BOOLEAN,),
        setting={"board": "corners", "order": 0.0, "looks": 100.0, "layers": "one"},
    ),
    Case(
        key="colourings",
        unit="",
        expected=lambda: 2.0 * sum(math.comb(5, k) for k in range(3)),
        measured=lambda: _learnable(engine.board("own")),
        tolerance=1e-12,
        sources=(_COUNT,),
        setting={"board": "own", "dots": "", "order": 0.0, "looks": float(_ENOUGH)},
    ),
    Case(
        key="pair",
        unit="",
        expected=lambda: (math.sqrt(1 + 1) / 1) ** 2,
        measured=lambda: float(_taught(engine.own(_PAIR)).mistakes),
        tolerance=1e-12,
        sources=(_NOVIKOFF, _COLLINS),
        setting={
            "board": "own",
            "dots": " ".join(",".join(map(str, dot)) for dot in _PAIR),
            "order": 0.0,
            "looks": float(_ENOUGH),
        },
        derived=True,
    ),
    Case(
        key="push",
        unit="",
        expected=_pushed,
        measured=_push,
        tolerance=1e-12,
        sources=(_COLLINS, _STEP),
        setting={
            "board": "rule",
            "n": float(engine.EXHIBIT_DOTS),
            "gap": engine.EXHIBIT_GAP,
            "seed": float(engine.EXHIBIT_SEED),
            "order": 0.0,
            "step": 1.0,
            "looks": 1.0,
        },
        derived=True,
    ),
    Case(
        key="layers",
        unit="",
        expected=lambda: 4.0,
        measured=_layer,
        tolerance=1e-12,
        sources=(_XOR,),
        setting={"board": "corners", "layers": "two"},
    ),
)
