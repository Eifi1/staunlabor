"""Nine numbers draw the outlines (the page ``edgedetect``): a grid of 3 × 3 numbers, a kernel, is laid over every pixel of a small
grey picture; each number is multiplied by the pixel under it, the nine products are added and divided. Depending on the numbers the
picture is blurred, sharpened or turned into outlines.

**The answer** (:func:`answer`). ``g(x, y) = (1/d)·Σ w(i, j)·f(x + i, y + j)`` over the nine places (Wikipedia, "Kernel (image
processing)"). The grid lies on the picture as it stands; a mathematician's convolution turns it half round first, which changes
nothing for a symmetric grid and only the sign for the two edge grids. Beyond the picture's border its outermost pixels go on
(there: "Extend").

**The grids** (:data:`KERNELS`). Copy, box blur, sharpen and the outlines with 8 in the middle from the same article; the upright and
level edges are Sobel's and Feldman's of 1968 (Wikipedia, "Sobel operator"), divided by 4 here so that a straight edge
between two even areas answers with the very step in brightness (derived: 1 + 2 + 1); a soft edge answers with less.

**What is drawn** (:func:`drawn`). If the weights add up to nought the answer is no brightness but a difference, drawn as its size
without its sign, black for none; otherwise the answer is a brightness. Either way it stops at 0 and 255. The rule is ours.

**Every direction** (:func:`edge`). ``G = √(Gx² + Gy²)`` from the two edge grids (Wikipedia, "Sobel operator").

**The grain** (:func:`gain`). Independent noise of spread σ on every pixel leaves σ·√(Σw²)/d in the answer (derived, the rule for the
variance of a sum); the drawn noise is random normal, its seed fixed, rounded and kept within 0 to 255, so near black and white it is
a little less.

**The pictures** (:func:`picture`) are drawn by numbers here: a house, a disc, and the two rows of seven pixels with which Wikipedia,
"Edge detection", shows a clear and a doubtful edge.

Left out: colour, larger grids, and all that turns bright pixels into lines and lines into things (thresholds, thinning, linking).
Closed sums, the standard library; the normals are :mod:`brownian`'s.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from functools import lru_cache

from staunlabor.domain.experiments.brownian import normals

__all__ = ["KERNELS", "Edge", "Figures", "Picture", "Setup", "drawn", "edge", "figures", "filtered", "picture"]

#: The brightest a pixel can be; the darkest is 0.
WHITE = 255
#: The largest weight either way, the largest divisor, and the most noise, in steps of brightness.
MOST_WEIGHT = 9
MOST_DIVISOR = 16
MOST_NOISE = 40.0
#: The noise is always the same draw, only stronger or weaker.
SEED = 795

#: The grids to choose from: nine weights, row by row from the top left, and what their sum is divided by.
KERNELS: dict[str, tuple[tuple[int, ...], int]] = {
    "copy": ((0, 0, 0, 0, 1, 0, 0, 0, 0), 1),
    "blur": ((1, 1, 1, 1, 1, 1, 1, 1, 1), 9),
    "sharpen": ((0, -1, 0, -1, 5, -1, 0, -1, 0), 1),
    "outline": ((-1, -1, -1, -1, 8, -1, -1, -1, -1), 1),
    "upright": ((-1, 0, 1, -2, 0, 2, -1, 0, 1), 4),
    "level": ((-1, -2, -1, 0, 0, 0, 1, 2, 1), 4),
}

#: Width and height of each picture in pixels.
SIZES: dict[str, tuple[int, int]] = {"house": (48, 36), "disc": (25, 25), "sharp": (7, 5), "soft": (7, 5)}
#: Every row of the two pictures of stripes.
STRIPES: dict[str, tuple[int, ...]] = {"sharp": (5, 7, 6, 4, 152, 148, 149), "soft": (5, 7, 6, 61, 113, 148, 149)}
#: The disc: its radius in pixels, the brightness around it and its own.
DISC = (8, 60, 200)


@dataclass(frozen=True)
class Setup:
    """The picture, the noise on it, the nine weights and the divisor, and the pixel looked at, counted from 0."""

    picture: str = "house"
    noise: float = 0.0
    weights: tuple[int, ...] = KERNELS["upright"][0]
    divisor: int = KERNELS["upright"][1]
    x: int = 10
    y: int = 22

    def __post_init__(self) -> None:
        if self.picture not in SIZES:
            raise ValueError("there is no such picture")
        if not 0 <= self.noise <= MOST_NOISE:
            raise ValueError(f"the noise is 0 to {MOST_NOISE:.0f}")
        if len(self.weights) != 9:
            raise ValueError("the grid has nine numbers")
        if any(w != int(w) or abs(w) > MOST_WEIGHT for w in self.weights):
            raise ValueError(f"a weight is a whole number from -{MOST_WEIGHT} to {MOST_WEIGHT}")
        if self.divisor != int(self.divisor) or not 1 <= self.divisor <= MOST_DIVISOR:
            raise ValueError(f"the divisor is a whole number from 1 to {MOST_DIVISOR}")
        width, height = SIZES[self.picture]
        if self.x != int(self.x) or self.y != int(self.y) or not (0 <= self.x < width and 0 <= self.y < height):
            raise ValueError("the pixel is not in the picture")


@dataclass(frozen=True)
class Picture:
    """Its size and its greys, 0 to 255, row by row."""

    width: int
    height: int
    greys: tuple[int, ...]


@dataclass(frozen=True)
class Edge:
    """The answers of the upright and the level grid at a pixel, and the strength of the edge from both."""

    across: float
    down: float
    strength: float


@dataclass(frozen=True)
class Figures:
    """At the pixel looked at: the nine greys under the grid, the answer, what is drawn for it, and the edge from both edge grids. Of
    the grid: what its weights add up to after dividing, and what it makes of the noise."""

    patch: tuple[int, ...]
    answer: float
    drawn: int
    edge: Edge
    balance: float
    gain: float


def _house(x: int, y: int) -> int:
    """Sky, sun, meadow, tree, and the house with its roof, door and window."""
    if 10 <= x <= 29 and 16 <= y <= 28:
        if 14 <= x <= 17 and y >= 21:
            return 70
        window = 21 <= x <= 25 and 19 <= y <= 23 and x != 23 and y != 21
        return 40 if window else 205
    if 5 <= y <= 15 and 24 - y <= x <= 15 + y:
        return 60
    if 37 <= x <= 38 and 22 <= y <= 28:
        return 70
    if (2 * x - 75) ** 2 + (2 * y - 38) ** 2 <= 100:
        return 100
    if y >= 27:
        return 90 + 4 * (y - 27)
    return 245 if (x - 38) ** 2 + (y - 7) ** 2 <= 20 else 150


def _grey(name: str, x: int, y: int) -> int:
    if name == "house":
        return _house(x, y)
    if name == "disc":
        radius, around, inside = DISC
        middle = SIZES["disc"][0] // 2
        return inside if (x - middle) ** 2 + (y - middle) ** 2 <= radius**2 else around
    return STRIPES[name][x]


def _whole(value: float) -> int:
    """Rounded to a grey, halves upwards, and kept within black and white."""
    return min(WHITE, max(0, math.floor(value + 0.5)))


@lru_cache(maxsize=8)
def picture(name: str, noise: float = 0.0) -> Picture:
    """The picture, with that much noise on every pixel."""
    width, height = SIZES[name]
    greys = [_grey(name, x, y) for y in range(height) for x in range(width)]
    if noise > 0:
        grain = [one for pair in normals(SEED, (len(greys) + 1) // 2) for one in pair]
        greys = [_whole(grey + noise * one) for grey, one in zip(greys, grain, strict=False)]
    return Picture(width, height, tuple(greys))


def _patch(image: Picture, x: int, y: int) -> tuple[int, ...]:
    """The nine greys around a pixel; beyond the border the outermost pixels go on."""
    columns = [min(image.width - 1, max(0, x + i)) for i in (-1, 0, 1)]
    rows = [min(image.height - 1, max(0, y + j)) for j in (-1, 0, 1)]
    return tuple(image.greys[row * image.width + column] for row in rows for column in columns)


def answer(patch: tuple[int, ...], weights: tuple[int, ...], divisor: int) -> float:
    """Each weight times the grey under it, added up and divided."""
    return sum(w * grey for w, grey in zip(weights, patch, strict=True)) / divisor


def drawn(value: float, weights: tuple[int, ...]) -> int:
    """The grey an answer is drawn in: its size if the weights add up to nought, else the answer itself."""
    return _whole(abs(value) if sum(weights) == 0 else value)


def edge(image: Picture, x: int, y: int) -> Edge:
    """How strong the edge is at a pixel, whichever way it runs."""
    patch = _patch(image, x, y)
    across, down = (answer(patch, *KERNELS[name]) for name in ("upright", "level"))
    return Edge(across, down, math.sqrt(across * across + down * down))


def filtered(s: Setup) -> tuple[float, ...]:
    """The answer at every pixel, row by row."""
    image = picture(s.picture, s.noise)
    return tuple(
        answer(_patch(image, x, y), s.weights, s.divisor) for y in range(image.height) for x in range(image.width)
    )


def gain(weights: tuple[int, ...], divisor: int) -> float:
    """What is left in the answer of a noise of 1 on every pixel."""
    return math.sqrt(sum(w * w for w in weights)) / divisor


def figures(s: Setup) -> Figures:
    """Everything at the pixel looked at."""
    image = picture(s.picture, s.noise)
    patch = _patch(image, s.x, s.y)
    value = answer(patch, s.weights, s.divisor)
    return Figures(
        patch=patch,
        answer=value,
        drawn=drawn(value, s.weights),
        edge=edge(image, s.x, s.y),
        balance=sum(s.weights) / s.divisor,
        gain=gain(s.weights, s.divisor),
    )
