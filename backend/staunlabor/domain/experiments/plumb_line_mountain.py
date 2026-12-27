"""The mountain pulls the plumb line (the page ``plumbline``): two plumb lines on opposite flanks of a mountain, how far each hangs
towards it, and how dense the Earth must be for the lean that was measured at Schiehallion in 1774.

**The lean** (:func:`lean_arcsec`). The Earth pulls the bob down with ``4/3·π·G·ρ_E·R``, a round, still Earth of the mean density ``ρ_E``;
the mountain pulls it sideways with ``G·ρ·s``. The line hangs along the sum: ``tan θ = ρ·s/(4/3·π·ρ_E·R)`` (Wikipedia, "Schiehallion
experiment", §Mathematical procedure, for a mountain gathered in one point). The constant ``G`` falls out: a lean gives a ratio of
densities and nothing else.

**The mountain's sideways pull** (:func:`pull_m`) is worked out as Hutton did it (Poynting 1894, p. 17): the land is cut into upright
columns by rings round the station and by lines from it. A column that stands ``h`` above the station's level, or lies ``h`` below it,
``r`` away and ``φ`` from the way to the mountain's middle, pulls with ``h/√(r² + h²)·cos φ`` for each metre of ring and radian. The sum
over all of them is a length, ``s``. The flat land round the mountain is below the station alike on every side and adds nothing.

**The three mountains.** A cone, a square pyramid with the stations on the middle lines of two opposite faces, and a half ball, each on
endless flat land and of one density. The page's cone stands for Schiehallion: its stations lie as far below the top and as far apart
as the real ones (1450 and 1180 feet below the ridge; 42.94 arc seconds of latitude apart), and **its height above the plain is fitted**,
so that the two lines lean by what Hutton found from the survey for a mountain as dense as the Earth, one part in 9933. The real ridge
has another shape, and other hills stand round it.

**Weighing the Earth** (:func:`matching_kg_m3`): the Earth's density with which the two lines lean by the measured 11.6 arc seconds.

**The best place** (:func:`best_place`): how far up the line leans most, by golden sections. Hutton gave about a quarter of the height.

**What it leaves out.** The Earth's turning and its bulge (Hutton allowed for the first: 17 804 in place of 17 781), the hills round about,
layers of different rock, the mountain's own pull upwards or downwards on the bob, and the Earth's roundness under the mountain.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace
from typing import Literal

Shape = Literal["cone", "pyramid", "dome"]

#: The Earth's mean radius, m, and the arc seconds in a radian.
EARTH_M = 6_371_000.0
ARCSEC = 648_000 / math.pi
#: What the two lines at Schiehallion leaned together, and the plumb line of Maskelyne's 10-foot sector, m.
MEASURED_ARCSEC = 11.6
LINE_M = 3.048
#: The sum's rings round the station and its directions over half a turn (the other half is the mirror image).
RINGS = 160
WAYS = 90
#: The golden section's share, and how closely it closes in on the best place.
GOLDEN = (math.sqrt(5) - 1) / 2
CLOSE = 1e-4
#: What the page's sliders reach: the height, m, the slope, degrees, and the two densities, kg/m³.
HEIGHT_M = (50.0, 5000.0)
SLOPE_DEG = (10.0, 60.0)
ROCK_KG_M3 = (1000.0, 6000.0)
EARTH_KG_M3 = (1000.0, 12_000.0)


@dataclass(frozen=True)
class Setup:
    """The mountain, how far up the stations stand (a share of its height), and the two densities. The start is Schiehallion's stand-in
    on an Earth as light as the mountain's rock."""

    shape: Shape = "cone"
    height_m: float = 587.0
    #: The flanks' slope; a half ball has none and does not read it.
    slope_deg: float = 31.2
    share: float = 0.317
    rock_kg_m3: float = 2500.0
    earth_kg_m3: float = 2500.0

    def __post_init__(self) -> None:
        if self.shape not in ("cone", "pyramid", "dome"):
            raise ValueError("the mountain is a cone, a pyramid or a dome")
        _within(self.height_m, HEIGHT_M, "the mountain is 50 to 5000 m high")
        _within(self.slope_deg, SLOPE_DEG, "the flanks slope 10 to 60 degrees")
        _within(self.share, (0.0, 1.0), "the stations stand between the foot and the top")
        _within(self.rock_kg_m3, ROCK_KG_M3, "the rock has 1000 to 6000 kg/m³")
        _within(self.earth_kg_m3, EARTH_KG_M3, "the Earth has 1000 to 12000 kg/m³")


def _within(value: float, ends: tuple[float, float], says: str) -> None:
    if not (math.isfinite(value) and ends[0] <= value <= ends[1]):
        raise ValueError(says)


def half_width_m(setup: Setup) -> float:
    """From the middle of the mountain to its foot, on the stations' line."""
    if setup.shape == "dome":
        return setup.height_m
    return setup.height_m / math.tan(math.radians(setup.slope_deg))


def side_m(setup: Setup) -> float:
    """How far a station is from the line through the top."""
    if setup.shape == "dome":
        return setup.height_m * math.sqrt(1 - setup.share**2)
    return half_width_m(setup) * (1 - setup.share)


def land_m(setup: Setup, x: float, y: float) -> float:
    """How high the land is above the plain, ``x`` along the stations' line and ``y`` across it from the middle."""
    foot = half_width_m(setup)
    if setup.shape == "dome":
        return math.sqrt(max(0.0, foot * foot - x * x - y * y))
    out = max(abs(x), abs(y)) if setup.shape == "pyramid" else math.sqrt(x * x + y * y)
    return setup.height_m * max(0.0, 1 - out / foot)


def pull_m(setup: Setup) -> float:
    """``s = 2·ΣΣ cos φ·h/√(r² + h²)·Δr·Δφ``: the mountain's sideways pull at a station, over ``G`` and the rock's density."""
    if setup.share == 1:
        # On the very top every column has its like on the other side; summed, they would cancel only up to rounding.
        return 0.0
    station, level = side_m(setup), setup.share * setup.height_m
    # Far enough for every ring that cuts the mountain; a pyramid's far corners are the farthest, √5 half widths away.
    ring = (math.sqrt(5) if setup.shape == "pyramid" else 2.0) * half_width_m(setup) / RINGS
    total = 0.0
    for i in range(WAYS):
        way = math.pi * (i + 0.5) / WAYS
        towards, across = math.cos(way), math.sin(way)
        row = 0.0
        for j in range(RINGS):
            r = ring * (j + 0.5)
            h = land_m(setup, station - r * towards, r * across) - level
            row += h / math.sqrt(r * r + h * h)
        total += towards * row
    return 2 * total * ring * math.pi / WAYS


def _earth_m(earth_kg_m3: float) -> float:
    """The Earth's pull in the same measure: ``4/3·π·R·ρ_E``, over ``G``."""
    return 4 / 3 * math.pi * EARTH_M * earth_kg_m3


def lean_arcsec(setup: Setup) -> float:
    """``θ``: how far one line hangs towards the mountain, in arc seconds."""
    return math.atan(setup.rock_kg_m3 * pull_m(setup) / _earth_m(setup.earth_kg_m3)) * ARCSEC


def matching_kg_m3(setup: Setup) -> float:
    """The Earth's density with which the two lines of ``setup`` lean by the measured 11.6 arc seconds together."""
    return setup.rock_kg_m3 * pull_m(setup) / (_earth_m(1.0) * math.tan(MEASURED_ARCSEC / 2 / ARCSEC))


def best_place(setup: Setup) -> float:
    """How far up the mountain, as a share of its height, a line leans most: golden sections between the foot and the top."""
    low, high = 0.0, 1.0
    left, right = 1 - GOLDEN, GOLDEN
    at_left, at_right = (pull_m(replace(setup, share=share)) for share in (left, right))
    while high - low > CLOSE:
        if at_left > at_right:
            high, right, at_right = right, left, at_left
            left = high - GOLDEN * (high - low)
            at_left = pull_m(replace(setup, share=left))
        else:
            low, left, at_left = left, right, at_right
            right = low + GOLDEN * (high - low)
            at_right = pull_m(replace(setup, share=right))
    return (low + high) / 2


@dataclass(frozen=True)
class PlumblineFigures:
    #: One line's lean and both together, arc seconds.
    lean_arcsec: float
    sum_arcsec: float
    #: How far the bob of the 10-foot line hangs aside, mm.
    aside_mm: float
    #: How many times harder the Earth pulls the bob than the mountain does; None where the mountain does not pull it aside.
    earth_times: float | None
    #: A station's distance from the line through the top, m.
    side_m: float
    #: How far the two plumb lines would point apart on a round Earth without the mountain, and with it, arc seconds.
    round_arcsec: float
    stars_arcsec: float


def figures(setup: Setup) -> PlumblineFigures:
    """The page's numbers."""
    lean = lean_arcsec(setup)
    side = side_m(setup)
    apart = 2 * side / EARTH_M * ARCSEC
    slant = math.tan(lean / ARCSEC)
    return PlumblineFigures(
        lean_arcsec=lean,
        sum_arcsec=2 * lean,
        aside_mm=LINE_M * 1000 * math.sin(lean / ARCSEC),
        earth_times=1 / slant if slant > 0 else None,
        side_m=side,
        round_arcsec=apart,
        stars_arcsec=apart + 2 * lean,
    )
