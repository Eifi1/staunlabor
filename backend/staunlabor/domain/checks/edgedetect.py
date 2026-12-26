"""Nine numbers draw the outlines, checked: the place of an edge in a row of pixels, an even area and the average brightness against
the sources; and, worked out from the sources' own numbers, a straight and a slanting edge and what a blur leaves of the noise."""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import convolution_filter as engine

_SIGNAL = Source(
    cite="Wikipedia, “Edge detection”, Difficulty (the pixels 5, 7, 6, 4, 152, 148, 149)",
    url="https://en.wikipedia.org/wiki/Edge_detection",
    quote="For example, in the following one-dimensional signal, most would intuitively say there is an edge between the 4th and 5th "
    "pixels",
)
_EVEN = Source(
    cite="Wikipedia, “Prewitt operator”, Simplified description",
    url="https://en.wikipedia.org/wiki/Prewitt_operator",
    quote="This implies that the result of the Prewitt operator at an image point which is in a region of constant image intensity is "
    "a zero vector",
)
_NORMAL = Source(
    cite="Wikipedia, “Kernel (image processing)”, Normalization",
    url="https://en.wikipedia.org/wiki/Kernel_(image_processing)",
    quote="This will ensure the average pixel in the modified image is as bright as the average pixel in the original image.",
)
_SOBEL = Source(
    cite="Wikipedia, “Sobel operator”, Extension to other dimensions",
    url="https://en.wikipedia.org/wiki/Sobel_operator",
    quote="Smoothing perpendicular to the derivative direction with a triangle filter",
)
_BOTH = Source(
    cite="Wikipedia, “Sobel operator”, Formulation",
    url="https://en.wikipedia.org/wiki/Sobel_operator",
    quote="At each point in the image, the resulting gradient approximations can be combined to give the gradient magnitude, using "
    "Pythagorean addition",
)
_MEAN = Source(
    cite="Wikipedia, “Standard error”",
    url="https://en.wikipedia.org/wiki/Standard_error",
    quote="for a given sample size, the standard error of the mean equals the standard deviation divided by the square root of the "
    "sample size.",
)

#: Prewitt's upright grid, as the article prints it.
_PREWITT = (1, 0, -1, 1, 0, -1, 1, 0, -1)


def _with(kernel: str, picture: str = "house", x: int = 10, y: int = 22) -> engine.Setup:
    weights, divisor = engine.KERNELS[kernel]
    return engine.Setup(picture=picture, weights=weights, divisor=divisor, x=x, y=y)


def _setting(s: engine.Setup) -> dict[str, float | str]:
    weights = " ".join(str(w) for w in s.weights)
    return {"picture": s.picture, "weights": weights, "divisor": s.divisor, "x": s.x, "y": s.y}


_ROW = _with("upright", "sharp", 3, 2)
_SKY = engine.Setup(weights=_PREWITT, divisor=1, x=4, y=4)
_BLUR = _with("blur")
_WALL = _with("upright")
_ROOF = _with("upright", x=14, y=10)


def _place() -> float:
    """The middle between the two strongest answers in the middle row, the pixels counted from 1."""
    width, _ = engine.SIZES["sharp"]
    row = [abs(value) for value in engine.filtered(_ROW)[2 * width : 3 * width]]
    first, second = sorted(range(width), key=lambda n: -row[n])[:2]
    return (first + second) / 2 + 1


def _average() -> float:
    values = engine.filtered(_BLUR)
    return sum(values) / len(values)


CASES: tuple[Case, ...] = (
    Case(
        key="place",
        unit="",
        expected=lambda: 4.5,
        measured=_place,
        tolerance=1e-6,
        sources=(_SIGNAL,),
        setting=_setting(_ROW),
    ),
    Case(
        key="even",
        unit="",
        expected=lambda: 0.0,
        measured=lambda: engine.figures(_SKY).answer,
        tolerance=1e-6,
        sources=(_EVEN,),
        setting=_setting(_SKY),
    ),
    Case(
        key="average",
        unit="",
        expected=lambda: sum(engine.picture("house").greys) / len(engine.picture("house").greys),
        measured=_average,
        tolerance=1e-6,
        sources=(_NORMAL,),
        setting=_setting(_BLUR),
    ),
    Case(
        key="step",
        unit="",
        expected=lambda: (1 + 2 + 1) * (205 - 150) / 4,
        measured=lambda: engine.figures(_WALL).answer,
        tolerance=1e-6,
        sources=(_SOBEL,),
        derived=True,
        setting=_setting(_WALL),
    ),
    Case(
        key="slant",
        unit="",
        expected=lambda: math.sqrt(2) * 3 * (150 - 60) / 4,
        measured=lambda: engine.figures(_ROOF).edge.strength,
        tolerance=1e-6,
        sources=(_BOTH,),
        derived=True,
        setting=_setting(_ROOF),
    ),
    Case(
        key="noise",
        unit="",
        expected=lambda: 1 / math.sqrt(9),
        measured=lambda: engine.figures(_BLUR).gain,
        tolerance=1e-6,
        sources=(_MEAN,),
        derived=True,
        setting=_setting(_BLUR),
    ),
)
