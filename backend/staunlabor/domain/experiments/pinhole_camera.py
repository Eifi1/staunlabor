"""The spot of light that is a Sun (the page ``pinhole``): sunlight through a hole, near it and far from it.

**The rays.** The Sun is not a point: it stands ``θ = 0.533°`` wide in the sky (J. Grebe-Ellis and T. Quick, *Am. J. Phys.* 94, 106,
2026). Every point of the hole throws a picture of the Sun on the screen, ``s = θ·L`` wide at the distance ``L``, turned upside
down, and all of them lie on top of each other, side by side by as much as the points of the hole. So the spot is the hole's shape
smeared with the Sun's, ``s + d`` from edge to edge (their ``h_id + d_geom``). Near the hole its shape wins, far away the Sun's;
both are equally wide at ``L = d/θ``, some 107 hole widths off.

:func:`picture` reckons it the other way round: a point of the screen is as bright as the part of the Sun it sees through the hole.
Every shape here is met by a level line in one piece, so each strip of that part is exact, and the strips are summed.

**The wave.** Behind a small hole light spreads to an Airy disc ``a = 2.44·λ·L/d`` wide. The picture is blurred with a bell of
``σ = 0.42·λ·L/d`` (Wikipedia, "Airy disk": ``exp(−2q²/ω²)`` with ``ω = 0.84·λN``, so ``σ = ω/2``), and the two widths are added as
squares, ``b = √(d² + a²)``, a rule of thumb. It is smallest where both are equal, ``d = √(2.44·λ·L)``, Young's best pinhole
(Wikipedia, "Pinhole camera").

**The eclipse.** The Moon, taken as wide as the Sun, comes from straight above and covers the share ``m`` of the Sun's width.

**What it leaves out.** The screen faces the Sun; on level ground the spots are drawn out to ellipses. The Sun is equally bright all
over (its rim is really darker), its light one green. The Airy disc holds far behind a small round hole and is used for all three
shapes; close behind a wide hole the edges carry fine fringes some ``√(λL)`` wide instead. The hole's sheet has no thickness, and no
other light falls on the screen.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

#: The Sun's mean width in the sky.
SUN_DEG = 0.533
#: Green light, mm (Wikipedia, "Pinhole camera": 550 nm).
WAVE_MM = 550e-6
#: The Airy disc's width and the matching bell's spread, in λ·L/d.
AIRY = 2.44
BELL = 0.42
#: So many times as wide as its blur, the Sun's picture counts as one.
CLEAR = 3.0
#: So many times as wide as the Sun's picture, the hole shows its own shape.
OWN_SHAPE = 1.5
#: The picture's points along each side, and the strips each is summed from.
CELLS = 80
STRIPS = 24
#: The bounds.
HOLE_MM = (0.1, 30.0)
DISTANCE_M = (0.1, 60.0)
COVERED = (0.0, 0.95)

Shape = Literal["triangle", "square", "round"]
#: What the spot shows: a wash of spread light, the hole, both mixed, a Sun softened by the light's spreading, or the Sun.
Shows = Literal["washed", "hole", "soft", "mixed", "sun"]
SHAPES: tuple[Shape, ...] = ("triangle", "square", "round")


@dataclass(frozen=True)
class Setup:
    """The hole, the screen behind it and the Sun."""

    shape: Shape = "triangle"
    #: d: the triangle's and the square's side, the round hole's diameter.
    hole_mm: float = 10.0
    #: L, from the hole to the screen.
    distance_m: float = 0.5
    #: m, the share of the Sun's width the Moon covers.
    covered: float = 0.0

    def __post_init__(self) -> None:
        if self.shape not in SHAPES:
            raise ValueError("the hole is a triangle, a square or round")
        _within("the hole's width", self.hole_mm, HOLE_MM)
        _within("the distance", self.distance_m, DISTANCE_M)
        _within("the covered share", self.covered, COVERED)


@dataclass(frozen=True)
class PinholeFigures:
    #: The Sun's picture, the light's spreading behind the hole, and the blur of both hole and spreading.
    sun_mm: float
    spread_mm: float
    blur_mm: float
    #: The spot from edge to edge, by rays.
    spot_mm: float
    #: How many blurs side by side span the Sun's picture.
    details: float
    #: Where hole and Sun's picture are equally wide, and the hole that blurs least at this distance.
    even_m: float
    best_mm: float
    #: The finer of the two parts of the Sun's picture, the dark and the bright one; the share of the Sun's face still shining.
    finest_mm: float
    shining: float
    shows: Shows


@dataclass(frozen=True)
class Picture:
    """The spot on the screen: a square field, row by row from the top, in shares of full sunlight."""

    half_mm: float
    light: tuple[float, ...]
    peak: float


def _within(name: str, value: float, bounds: tuple[float, float]) -> None:
    low, high = bounds
    if not low <= value <= high:
        raise ValueError(f"{name} is from {low:g} to {high:g}")


def _shows(hole: float, sun: float, spread: float, details: float) -> Shows:
    if spread > sun:
        return "washed"
    if hole > OWN_SHAPE * sun:
        return "hole"
    if details >= CLEAR:
        return "sun"
    return "soft" if spread > hole else "mixed"


def figures(setup: Setup) -> PinholeFigures:
    """The widths on the screen and what they make of the spot."""
    hole, away = setup.hole_mm, 1000 * setup.distance_m
    sun = math.radians(SUN_DEG) * away
    spread = AIRY * WAVE_MM * away / hole
    blur = math.hypot(hole, spread)
    # Two equal discs whose middles are 1 − m of their width apart share this much of either's face.
    apart = 1 - setup.covered
    shared = 2 / math.pi * (math.acos(apart) - apart * math.sqrt(1 - apart * apart))
    return PinholeFigures(
        sun_mm=sun,
        spread_mm=spread,
        blur_mm=blur,
        spot_mm=sun + hole,
        details=sun / blur,
        even_m=hole / math.radians(SUN_DEG) / 1000,
        best_mm=math.sqrt(AIRY * WAVE_MM * away),
        finest_mm=min(setup.covered, apart) * sun,
        shining=1 - shared,
        shows=_shows(hole, sun, spread, sun / blur),
    )


def _hole_ends(shape: Shape, hole: float) -> tuple[float, float]:
    """The hole's lowest and highest point about its middle (the triangle's: its centre of gravity)."""
    if shape == "triangle":
        return -hole / (2 * math.sqrt(3)), hole / math.sqrt(3)
    return -hole / 2, hole / 2


def _hole_half(shape: Shape, hole: float, y: float) -> float:
    """Half the hole's width at the height ``y``."""
    if shape == "triangle":
        return max(0.0, hole / math.sqrt(3) - y) / math.sqrt(3)
    if shape == "square":
        return hole / 2
    return _chord(hole / 2, y)


def _chord(radius: float, y: float) -> float:
    return math.sqrt(max(0.0, radius * radius - y * y))


def _strips(setup: Setup, sun_mm: float, height: float) -> list[tuple[float, float, float, float]]:
    """What a point ``height`` above the middle sees through the hole, strip by strip: its thickness, and half the width of the hole,
    of the Sun and of the Moon before it. The strips are thin at both ends, where round shapes close."""
    radius = sun_mm / 2
    low, high = _hole_ends(setup.shape, setup.hole_mm)
    low, high = max(low, height - radius), min(high, height + radius)
    if low >= high:
        return []
    middle, half = (low + high) / 2, (high - low) / 2
    moon = height + sun_mm * (1 - setup.covered)
    found = []
    for k in range(STRIPS):
        turn = math.pi * ((k + 0.5) / STRIPS - 0.5)
        y = middle + half * math.sin(turn)
        face = _chord(radius, y - height)
        found.append(
            (
                half * math.cos(turn) * math.pi / STRIPS,
                _hole_half(setup.shape, setup.hole_mm, y),
                face,
                min(face, _chord(radius, y - moon)),
            )
        )
    return found


def _overlap(half: float, x: float, other: float) -> float:
    """How much of ``x ± other`` lies within ``±half``."""
    return max(0.0, min(half, x + other) - max(-half, x - other))


def _blurred(rows: list[list[float]], spread_cells: float) -> list[list[float]]:
    """Each row smeared with a bell, and the result turned on its side: twice of it smears both ways."""
    reach = math.ceil(3 * spread_cells)
    bell = [math.exp(-((k / spread_cells) ** 2) / 2) for k in range(-reach, reach + 1)]
    whole = sum(bell)
    smeared = [
        [
            sum(row[i + k] * bell[k + reach] for k in range(max(-reach, -i), min(reach, CELLS - 1 - i) + 1)) / whole
            for i in range(CELLS)
        ]
        for row in rows
    ]
    return [list(column) for column in zip(*smeared, strict=True)]


def picture(setup: Setup) -> Picture:
    """The spot on the screen: the share of the Sun each point sees through the hole, blurred by the light's spreading."""
    sun = figures(setup).sun_mm
    sigma = BELL * WAVE_MM * 1000 * setup.distance_m / setup.hole_mm
    half = 0.54 * sun + 0.62 * setup.hole_mm + 2.5 * sigma
    cell = 2 * half / CELLS
    face = math.pi * sun * sun / 4
    places = [(i + 0.5) * cell - half for i in range(CELLS)]
    rows = []
    for height in reversed(places):
        strips = _strips(setup, sun, height)
        rows.append(
            [
                sum(thick * (_overlap(hole, x, disc) - _overlap(hole, x, moon)) for thick, hole, disc, moon in strips)
                / face
                for x in places
            ]
        )
    light = [value for row in _blurred(_blurred(rows, sigma / cell), sigma / cell) for value in row]
    return Picture(half_mm=half, light=tuple(light), peak=max(light))
