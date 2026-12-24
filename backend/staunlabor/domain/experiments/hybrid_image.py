"""The picture that changes with distance (the page ``hybrid``): two drawings in one, the
broad patches of the one and the fine lines of the other, and an eye that sees neither the
broadest nor the finest stripes well.

**The picture** (Oliva, Torralba and Schyns, "Hybrid images", ACM Trans. Graph. 25, 2006):
"``H = I1 · G1 + I2 · (1 − G2)``, the operations are defined in the Fourier domain", with
"gaussian filters (G1 and G2)" and "the cut-off frequency of each filter as the frequency for
with the amplitude gain of the filter is 1/2". So ``G(k) = 2^(−(k/k_c)²)`` (:func:`gain`),
``k`` the waves across the picture. The drawings are the page's own (:mod:`hybrid_pictures`).

**The distance.** A picture ``S`` wide fills the angle ``V = 2·arctan(S/(2D))`` at the distance
``D``, and ``k`` waves across it are ``k/V`` waves to a degree: stepping back makes every wave
finer for the eye. How well the eye sees stripes of ``f`` waves to a degree is Mannos and
Sakrison's curve of 1974, ``A(f) = 2.6·(0.0192 + 0.114·f)·e^(−(0.114·f)^1.1)``, as Matković's
thesis (TU Wien, 1998) prints it (:func:`sensitivity`); the paper of 1974 was not read. The curve
is relative, its peak about 1 near 8 waves a degree. Others put the peak at 4 (Campbell and
Robson, as Wikipedia has them) or 2 to 5: with a peak at half the frequency everything here
happens at half the distance.

**Which picture wins** is this module's own measure, no source's: each layer's contrast (the
root mean square about the paper's grey) with every wave weighted by ``A``, and the layer with
the larger one wins. The paper says that the distance of the change "can be fully determined
as a function of the image size and the cut-off frequencies"; here it follows from one angle
(:func:`swap_deg`), the same for every size.

A wave across the picture and down it counts by its length, to the nearest whole number of
waves (a ring of the transform), in the figures and in the pictures alike.

**What it leaves out.** What a brain makes of lines and patches (the paper: grouping decides
whether the losing picture reads as noise), the threshold under which nothing is seen, the
place in the field of view, light, age and glasses, and colour.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import dataclass
from functools import lru_cache

from staunlabor.domain.experiments.echo_tube import inverse_fft
from staunlabor.domain.experiments.hybrid_pictures import PAIRS, SIDE, Shape

#: Mannos and Sakrison's four numbers: the height, the foot, the scale (degrees) and the power.
EYE = (2.6, 0.0192, 0.114, 1.1)
#: What of the picture is shown: both layers, or one alone.
SHOWS = ("both", "far", "near")
#: Bounds: the distance in metres, the width in centimetres, the two cut-offs in waves across the picture.
DISTANCES_M = (0.5, 20.0)
WIDTHS_CM = (4.0, 40.0)
LOW_CUTS = (4.0, 32.0)
HIGH_CUTS = (8.0, 64.0)
#: From here the picture fills its place on the page; from further off it is drawn as much smaller.
SCREEN_M = 0.5
#: The picture made small is first blurred, half at this many waves times its scale, so no points flicker.
SCREEN_CUT = 160.0
#: The change is searched for from this angle on, degrees, each angle so many times the one before.
SEARCH_DEG = 0.1
SEARCH_STEP = 1.1
#: The rings of the transform: the corner's is the last.
RINGS = round(math.sqrt(2) * SIDE / 2) + 1


@dataclass(frozen=True, slots=True)
class Setup:
    """Which pair, from how far, how wide the picture is, and where each layer is cut."""

    pair: str = "fish_cat"
    distance_m: float = 0.5
    width_cm: float = 8.0
    low_cut: float = 8.0
    high_cut: float = 24.0
    show: str = "both"

    def __post_init__(self) -> None:
        if self.pair not in PAIRS:
            raise ValueError(f"the pair is one of {', '.join(PAIRS)}")
        if self.show not in SHOWS:
            raise ValueError(f"what is shown is one of {', '.join(SHOWS)}")
        for name, value, (low, high) in (
            ("the distance in metres", self.distance_m, DISTANCES_M),
            ("the width in centimetres", self.width_cm, WIDTHS_CM),
            ("the far picture's cut", self.low_cut, LOW_CUTS),
            ("the near picture's cut", self.high_cut, HIGH_CUTS),
        ):
            if not low <= value <= high:
                raise ValueError(f"{name} is {low:g} to {high:g}")


@dataclass(frozen=True, slots=True)
class HybridFigures:
    """The angle the picture fills, the two cut-offs as the eye meets them (waves to a degree) with the eye's
    sensitivity there, each layer's contrast as seen, the near one's share of the two, and where they are equal."""

    angle_deg: float
    low_cpd: float
    high_cpd: float
    low_sensitivity: float
    high_sensitivity: float
    contrast_far: float
    contrast_near: float
    near_share: float
    swap_deg: float
    swap_m: float


def gain(waves: float, cut: float) -> float:
    """What the blur leaves of a wave: half at the cut."""
    return 2.0 ** -((waves / cut) ** 2)


def sensitivity(cpd: float) -> float:
    """The eye's relative sensitivity to stripes, ``cpd`` waves to a degree (Mannos and Sakrison)."""
    height, foot, scale, power = EYE
    return height * (foot + scale * cpd) * math.exp(-((scale * cpd) ** power))


def angle_deg(width_m: float, distance_m: float) -> float:
    """The angle a width fills, looked at straight on."""
    return math.degrees(2 * math.atan(width_m / (2 * distance_m)))


def _box(shape: Shape) -> tuple[float, float, float, float]:
    """The rectangle a shape lies in: left, top, right, bottom."""
    numbers = [float(v) for v in shape[1:]]
    if shape[0] == "oval":
        cx, cy, rx, ry = numbers[:4]
        return cx - rx, cy - ry, cx + rx, cy + ry
    around, at = (0.0, numbers[1:]) if shape[0] == "patch" else (numbers[0], numbers[2:])
    return min(at[::2]) - around, min(at[1::2]) - around, max(at[::2]) + around, max(at[1::2]) + around


def _inside(shape: Shape, x: float, y: float) -> float:
    """How far a point lies inside a shape's edge (outside: below naught)."""
    numbers = [float(v) for v in shape[1:]]
    if shape[0] == "oval":
        cx, cy, rx, ry = numbers[:4]
        return (1 - math.sqrt(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2)) * min(rx, ry)
    at = numbers[1:] if shape[0] == "patch" else numbers[2:]
    corners = list(zip(at[::2], at[1::2], strict=True))
    if shape[0] == "patch":
        return min(
            ((x2 - x1) * (y - y1) - (y2 - y1) * (x - x1)) / math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2)
            for (x1, y1), (x2, y2) in zip(corners, corners[1:] + corners[:1], strict=True)
        )
    nearest = math.inf
    for (x1, y1), (x2, y2) in itertools.pairwise(corners):
        dx, dy = x2 - x1, y2 - y1
        along = min(1.0, max(0.0, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy)))
        nearest = min(nearest, math.sqrt((x - x1 - along * dx) ** 2 + (y - y1 - along * dy) ** 2))
    return numbers[0] - nearest


def drawing(shapes: tuple[Shape, ...]) -> list[float]:
    """A drawing's points row by row, each shape painted over the ones before it."""
    out = [0.0] * (SIDE * SIDE)
    point = 2 / SIDE

    def first(edge: float) -> int:
        return max(0, min(SIDE, math.floor((edge + 1) / point)))

    for shape in shapes:
        tone = float(shape[{"oval": 5, "patch": 1, "line": 2}[str(shape[0])]])
        left, top, right, bottom = _box(shape)
        for row in range(first(top), min(SIDE, first(bottom) + 2)):
            for column in range(first(left), min(SIDE, first(right) + 2)):
                depth = _inside(shape, (column + 0.5) * point - 1, (row + 0.5) * point - 1)
                cover = min(1.0, max(0.0, 0.5 + depth / point))
                at = row * SIDE + column
                out[at] += cover * (tone - out[at])
    return out


def _transform(values: list[complex]) -> list[complex]:
    """The two-dimensional transform of a picture, rows then columns, unscaled."""
    rows = [inverse_fft(values[i * SIDE : (i + 1) * SIDE]) for i in range(SIDE)]
    columns = [inverse_fft([row[j] for row in rows]) for j in range(SIDE)]
    return [columns[j][i] for i in range(SIDE) for j in range(SIDE)]


def _ring(row: int, column: int) -> int:
    """How many waves a place in the transform stands for, to the nearest whole number."""
    down, across = min(row, SIDE - row), min(column, SIDE - column)
    return math.floor(math.sqrt(down * down + across * across) + 0.5)


@lru_cache(maxsize=len(PAIRS))
def _waves(pair: str) -> tuple[list[complex], list[complex]]:
    """The waves of a pair's two drawings: both real, so one transform does for both."""
    far, near = (drawing(shapes) for shapes in PAIRS[pair])
    # The conjugate in and out turns the inverse transform into the forward one.
    turned = _transform([complex(a, -b) for a, b in zip(far, near, strict=True)])
    both = [z.conjugate() / (SIDE * SIDE) for z in turned]
    first, second = [], []
    for row in range(SIDE):
        for column in range(SIDE):
            here = both[row * SIDE + column]
            there = both[(-row % SIDE) * SIDE + (-column % SIDE)].conjugate()
            first.append((here + there) / 2)
            second.append((here - there) / 2j)
    return first, second


@lru_cache(maxsize=len(PAIRS))
def powers(pair: str) -> tuple[list[float], list[float]]:
    """Each drawing's squared contrast, ring by ring: summed over the rings from 1 on, its mean square."""
    out: tuple[list[float], list[float]] = ([0.0] * RINGS, [0.0] * RINGS)
    for sums, waves in zip(out, _waves(pair), strict=True):
        for at, wave in enumerate(waves):
            sums[_ring(at // SIDE, at % SIDE)] += wave.real * wave.real + wave.imag * wave.imag
    return out


def contrasts(setup: Setup, angle: float) -> tuple[float, float]:
    """Each layer's contrast as the eye sees it when the picture fills ``angle`` degrees: the far one, the near one."""
    far, near = powers(setup.pair)
    sums = [0.0, 0.0]
    for k in range(1, RINGS):
        eye = sensitivity(k / angle)
        sums[0] += far[k] * (gain(k, setup.low_cut) * eye) ** 2
        sums[1] += near[k] * ((1 - gain(k, setup.high_cut)) * eye) ** 2
    return math.sqrt(sums[0]), math.sqrt(sums[1])


def swap_deg(setup: Setup) -> float:
    """The angle at which the picture changes: coming from afar, the first at which the near layer has as much
    contrast as the far one. Every pair has one between any two cut-offs within the bounds (the test tries the
    corners), and at larger angles the near layer stays ahead."""

    def near_wins(angle: float) -> bool:
        far, near = contrasts(setup, angle)
        return near >= far

    high = SEARCH_DEG
    while not near_wins(high):
        high *= SEARCH_STEP
    low = high / SEARCH_STEP
    for _ in range(50):
        middle = (low + high) / 2
        low, high = (low, middle) if near_wins(middle) else (middle, high)
    return high


def figures(setup: Setup) -> HybridFigures:
    """The numbers the page shows."""
    width = setup.width_cm / 100
    angle = angle_deg(width, setup.distance_m)
    far, near = contrasts(setup, angle)
    swap = swap_deg(setup)
    return HybridFigures(
        angle_deg=angle,
        low_cpd=setup.low_cut / angle,
        high_cpd=setup.high_cut / angle,
        low_sensitivity=sensitivity(setup.low_cut / angle),
        high_sensitivity=sensitivity(setup.high_cut / angle),
        contrast_far=far,
        contrast_near=near,
        near_share=near / (far + near),
        swap_deg=swap,
        swap_m=width / (2 * math.tan(math.radians(swap) / 2)),
    )


def pictures(setup: Setup) -> tuple[list[float], list[float]]:
    """The picture as the page draws it small, blurred for its points, and what the eye's curve leaves of it
    (about its mean), both as contrasts, point by point, row by row."""
    angle = angle_deg(setup.width_cm / 100, setup.distance_m)
    cut = SCREEN_CUT * SCREEN_M / setup.distance_m
    far, near = _waves(setup.pair)
    weights = []
    for k in range(RINGS):
        layers = (
            0.0 if setup.show == "near" else gain(k, setup.low_cut),
            0.0 if setup.show == "far" else 1 - gain(k, setup.high_cut),
        )
        # The screen's picture in the real part, the eye's in the imaginary: one transform for both.
        views = complex(gain(k, cut), sensitivity(k / angle) if k else 0.0)
        weights.append((layers[0] * views, layers[1] * views))
    mixed = []
    for at, (a, b) in enumerate(zip(far, near, strict=True)):
        first, second = weights[_ring(at // SIDE, at % SIDE)]
        mixed.append(a * first + b * second)
    both = _transform(mixed)
    return [z.real for z in both], [z.imag for z in both]
