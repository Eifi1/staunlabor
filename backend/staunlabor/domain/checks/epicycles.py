"""Circles on circles, checked: the square's first circle against the triangle wave's series, its second's turns and what
five and any number of circles leave at a corner against the same series put together for width and height (derived),
the star's second circle against the definition of a Fourier coefficient, summed in small steps, and what one circle
leaves of the square in the mean against Parseval's theorem (derived).

The task's references were written from memory; the page asks for the Fourier series of a line drawn at an even pace and
not for the discrete transform the task names, since the integral can be done for straight pieces. The expected values
are worked from the sources' series by hand, never by the engine's formula for the corners.
"""

from __future__ import annotations

import cmath
import itertools
import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import fourier_epicycles as engine

_SERIES = "https://en.wikipedia.org/wiki/Fourier_series"

_TRIANGLE = Source(
    cite="Wikipedia, “Triangle wave”, §Harmonics",
    url="https://en.wikipedia.org/wiki/Triangle_wave",
    quote="It is possible to approximate a triangle wave with additive synthesis by summing odd harmonics of the "
    "fundamental while multiplying every odd harmonic by −1 (or, equivalently, changing its phase by π) and dividing "
    "the amplitude of the harmonics by the square of their mode number, n … x_triangle(t) = 8/π² Σ_{i=0}^{N−1} "
    "(−1)^i/n² sin(2πf₀nt), where N is the number of harmonics to include in the approximation … n = 2i + 1.",
)
_COEFFICIENT = Source(
    cite="Wikipedia, “Fourier series”, §Definition",
    url=_SERIES,
    quote="The Fourier series of a complex-valued P-periodic function s(x), integrable over the interval [0,P] on the "
    "real line, is defined as a trigonometric series of the form Σ_{n=−∞}^{∞} c_n e^{i2π(n/P)x}, such that the Fourier "
    "coefficients c_n are complex numbers defined by the integral c_n = 1/P ∫_0^P s(x) e^{−i2π(n/P)x} dx.",
)
_PARSEVAL = Source(
    cite="Wikipedia, “Fourier series”, §Parseval's theorem",
    url=_SERIES,
    quote="If s belongs to L²(P) (periodic over an interval of length P) then: 1/P ∫_P |s(x)|² dx = "
    "Σ_{n=−∞}^{∞} |S[n]|².",
)
_EPICYCLES = Source(
    cite="Wikipedia, “Deferent and epicycle”, §Mathematical formalism",
    url="https://en.wikipedia.org/wiki/Deferent_and_epicycle",
    quote="Any path—periodic or not, closed or open—can be represented with an infinite number of epicycles. This is "
    "because epicycles can be represented as a complex Fourier series; therefore, with a large number of epicycles, "
    "very complex paths can be represented in the complex plane.",
)

_SQUARE = engine.drawing(engine.corners("square"))
_STAR = engine.drawing(engine.corners("star"))


def _corner_left(circles: int) -> float:
    """What the first ``circles`` odd terms leave of the triangle wave at its tip, where every term is ``+1/n²``."""
    return 1 - 8 / math.pi**2 * sum(1 / (2 * i + 1) ** 2 for i in range(circles))


def _second_turns() -> float:
    """The width ``Σ cos(n·a)/n²`` and the height ``Σ (−1)^i·sin(n·a)/n²`` of a square on its tip, the term ``n = 3``: the
    way its point ``(cos 3a, −sin 3a)`` goes round, in turns while ``a`` goes round once."""
    steps = 60
    path = [complex(math.cos(3 * a), -math.sin(3 * a)) for a in (2 * math.pi * k / steps for k in range(steps + 1))]
    return sum(cmath.phase(q / p) for p, q in itertools.pairwise(path)) / (2 * math.pi)


def _by_the_integral(turns: int) -> float:
    """``|∫₀¹ z(t)·e^(−2πi·n·t) dt|`` of the star, by 20 000 points at an even pace: its ten sides are equally long."""
    inner = ((math.sqrt(5) - 1) / 2) ** 2
    tips = [cmath.rect(1.0 if k % 2 == 0 else inner, math.pi / 2 + k * math.pi / 5) for k in range(10)]
    each = 2000
    total = 0j
    for k in range(10):
        for j in range(each):
            z = tips[k] + (tips[(k + 1) % 10] - tips[k]) * (j / each)
            total += z * cmath.exp(-2j * math.pi * turns * (k + j / each) / 10)
    return abs(total) / (10 * each)


def _setting(shape: str, circles: int) -> dict[str, float | str]:
    """What the page's "Set it up" sets: one of its lines and the number of circles."""
    return {"shape": shape, "circles": float(circles)}


CASES: tuple[Case, ...] = (
    Case(
        key="first",
        unit="",
        # 8/π² = 0.8106 of the way from the middle to a corner.
        expected=lambda: 8 / math.pi**2,
        measured=lambda: engine.figures(_SQUARE, 1).first_radius,
        # The same number by another way: rounding only.
        tolerance=1e-9,
        sources=(_TRIANGLE, _EPICYCLES),
        setting=_setting("square", 1),
    ),
    Case(
        key="turns",
        unit="",
        # The height's second term has the other sign: three turns, the other way round.
        expected=_second_turns,
        measured=lambda: float(engine.figures(_SQUARE, 2).last_turns),
        tolerance=1e-9,
        sources=(_TRIANGLE,),
        derived=True,
        setting=_setting("square", 2),
    ),
    Case(
        key="corner",
        unit="",
        # 1 − 8/π²·(1 + 1/9 + 1/25 + 1/49 + 1/81) = 0.0404.
        expected=lambda: _corner_left(5),
        measured=lambda: engine.figures(_SQUARE, 5).furthest,
        # The same sum by another way: rounding only.
        tolerance=1e-9,
        sources=(_TRIANGLE,),
        derived=True,
        setting=_setting("square", 5),
    ),
    Case(
        key="needed",
        unit="",
        # The sum again, term by term, until it leaves a hundredth: 1.013 % after 20, 0.965 % after 21.
        expected=lambda: float(next(k for k in range(1, 100) if _corner_left(k) <= 0.01)),
        measured=lambda: float(engine.figures(_SQUARE, 21).needed or 0),
        tolerance=1e-9,
        sources=(_TRIANGLE,),
        derived=True,
        setting=_setting("square", 21),
    ),
    Case(
        key="mean",
        unit="",
        # A square's mean square distance from its middle is 2/3 (corners at 1); less (8/π²)², its root: 0.0982.
        expected=lambda: math.sqrt(2 / 3 - (8 / math.pi**2) ** 2),
        measured=lambda: engine.figures(_SQUARE, 1).typical,
        # A small difference of two numbers near 0.66: rounding, some 1e-14.
        tolerance=1e-9,
        sources=(_PARSEVAL, _TRIANGLE),
        derived=True,
        setting=_setting("square", 1),
    ),
    Case(
        key="star",
        unit="",
        # The integral by 20 000 steps: 0.177 for the circle that turns four times the other way.
        expected=lambda: _by_the_integral(-4),
        measured=lambda: engine.figures(_STAR, 2).last_radius,
        # Sums in place of the integral: at 20 000 points they are off by some 1e-7 of it.
        tolerance=1e-6,
        sources=(_COEFFICIENT,),
        setting=_setting("star", 2),
    ),
)
