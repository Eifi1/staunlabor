"""Two squares fill a third (the page ``pythagoras``): three flat boxes on the sides of a triangle, water in two of them, and a half turn.

**The boxes.** The triangle has the sides ``a`` and ``b`` and the angle γ between them; the third side follows from the law of cosines,
``c² = a² + b² − 2ab·cos γ`` (Wikipedia, "Law of cosines"). On each side stands a box as wide as the side and 3 cm deep: a square, an
equilateral triangle, or a strip that is 20 cm high whatever its side. The first two are similar figures, so their areas go with the square
of the side; the strip is not, its area goes with the side itself.

**The water.** It fills the boxes on ``a`` and ``b``. Whether it fills the one on ``c`` is a matter of areas alone (:func:`figures`): for
squares it misses the brim by ``c² − a² − b² = −2ab·cos γ``, naught at the right angle only.

**The pouring** (:func:`pour`). The box on ``c`` meets each of the other two at a corner of the triangle, and there each pair has its
passage. Water runs through it from the higher level to the lower, by Torricelli's law, ``v = √(2·g·h)``, as communicating vessels do; a
level below the passage stands still. When the box on ``c`` is full, the other two even out through it. The passages' 4 cm² are the page's
choice, not measured on any wheel: they set how long the pouring takes and nothing else.

**The proof seen** (:func:`sheared`). Each small square is sheared, pushed down by ``c`` and sheared again; no step changes its area, and at
the end the two lie side by side in the square on ``c`` (Euclid's proof I.47 in motion; Wikipedia, "Shear mapping").

**What it leaves out.** The walls' thickness and the passages' own room; the air, which must get out of a box as the water comes in; the
water's swing and splash; its skin, which holds a little back in every corner.

The limits keep every box emptying through its passage: with sides of 20 to 40 cm and 60 to 120° the angles at ``c`` never pass 90°.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

Point = tuple[float, float]
Polygon = tuple[Point, ...]
Shape = Literal["square", "triangle", "strip"]

#: The boxes' depth, front to back, and the strip's height, cm.
DEPTH_CM = 3.0
STRIP_CM = 20.0
#: What a passage lets through, cm² (chosen), and gravity, cm/s².
PASSAGE_CM2 = 4.0
GRAVITY = 981.0
#: The pouring's step, s, and the least difference of level that still drives water, cm.
STEP_S = 0.01
STILL_CM = 1e-9

SIDE_CM = (20.0, 40.0)
ANGLE_DEG = (60.0, 120.0)


@dataclass(frozen=True)
class Setup:
    """Two sides, cm, the angle between them, °, and what stands on the sides."""

    a_cm: float = 30.0
    b_cm: float = 40.0
    angle_deg: float = 90.0
    shape: Shape = "square"

    def __post_init__(self) -> None:
        for name, value, (least, most) in (
            ("the side a, cm,", self.a_cm, SIDE_CM),
            ("the side b, cm,", self.b_cm, SIDE_CM),
            ("the angle, °,", self.angle_deg, ANGLE_DEG),
        ):
            if not least <= value <= most:
                raise ValueError(f"{name} must be {least:g} to {most:g}")
        if self.shape not in ("square", "triangle", "strip"):
            raise ValueError("the boxes are squares, triangles or strips")


@dataclass(frozen=True)
class PythagorasFigures:
    """The third side, cm; the three boxes' areas, cm²; what the boxes on ``a`` and ``b`` hold, both together and the room on ``c``, L; what is missing to the brim there, L
    (less than naught: what does not fit); and the water as a share of that room, %."""

    c_cm: float
    area_a_cm2: float
    area_b_cm2: float
    area_c_cm2: float
    a_l: float
    b_l: float
    water_l: float
    room_l: float
    missing_l: float
    share_percent: float


@dataclass(frozen=True)
class Water:
    """The water in the three boxes, L, and what runs through the two passages into the box on ``c``, L/s (less than naught: out of it)."""

    a_l: float
    b_l: float
    c_l: float
    from_a_l_s: float
    from_b_l_s: float


def _third(setup: Setup) -> float:
    a, b = setup.a_cm, setup.b_cm
    return math.sqrt(a * a + b * b - 2 * a * b * math.sin(math.radians(90 - setup.angle_deg)))


def _area(side: float, shape: Shape) -> float:
    if shape == "strip":
        return side * STRIP_CM
    return side * side * (1.0 if shape == "square" else math.sqrt(3) / 4)


def figures(setup: Setup) -> PythagorasFigures:
    """The areas and what they say about the water."""
    c = _third(setup)
    area_a, area_b, area_c = (_area(side, setup.shape) for side in (setup.a_cm, setup.b_cm, c))
    litres = DEPTH_CM / 1000
    # Not the difference of the areas, which rounding keeps from naught at the right angle.
    beyond = -2 * setup.a_cm * setup.b_cm * math.sin(math.radians(90 - setup.angle_deg))
    missing = (c - setup.a_cm - setup.b_cm) * STRIP_CM if setup.shape == "strip" else _area(1.0, setup.shape) * beyond
    return PythagorasFigures(
        c_cm=c,
        area_a_cm2=area_a,
        area_b_cm2=area_b,
        area_c_cm2=area_c,
        a_l=area_a * litres,
        b_l=area_b * litres,
        water_l=(area_a + area_b) * litres,
        room_l=area_c * litres,
        missing_l=missing * litres,
        share_percent=100 * (area_a + area_b) / area_c,
    )


def _box(p: Point, q: Point, shape: Shape) -> Polygon:
    """What stands on the side from ``p`` to ``q``, on that side's right."""
    dx, dy = q[0] - p[0], q[1] - p[1]
    side = math.hypot(dx, dy)
    if shape == "triangle":
        high = math.sqrt(3) / 2
        return (p, q, ((p[0] + q[0]) / 2 + high * dy, (p[1] + q[1]) / 2 - high * dx))
    high = STRIP_CM / side if shape == "strip" else 1.0
    return (p, q, (q[0] + high * dy, q[1] - high * dx), (p[0] + high * dy, p[1] - high * dx))


def boxes(setup: Setup, turn_deg: float) -> tuple[Polygon, Polygon, Polygon]:
    """The boxes on ``a``, ``b`` and ``c`` seen from the front, cm, upwards positive, the wheel's axle at naught in the triangle's middle.
    At a turn of 0° the box on ``c`` is on top, at 180° below. Each begins with its side of the triangle: ``a`` from ``c``'s far end up,
    ``b`` down to its near end, ``c`` from near to far."""
    a, b, c = setup.a_cm, setup.b_cm, _third(setup)
    along = (b * b + c * c - a * a) / (2 * c)
    high = math.sqrt(max(0.0, b * b - along * along))
    turn = math.radians(turn_deg - 180)
    cos, sin = math.cos(turn), math.sin(turn)
    mid_x, mid_y = (c + along) / 3, high / 3

    def placed(x: float, y: float) -> Point:
        x, y = x - mid_x, y - mid_y
        return (x * cos - y * sin, x * sin + y * cos)

    near, far, top = placed(0.0, 0.0), placed(c, 0.0), placed(along, high)
    return (_box(far, top, setup.shape), _box(top, near, setup.shape), _box(near, far, setup.shape))


def _below(box: Polygon, level: float) -> float:
    """The area of a box below a level."""
    twice = 0.0
    first: Point | None = None
    last: Point | None = None
    for i, (x, y) in enumerate(box):
        x0, y0 = box[i - 1]
        cut = []
        if (y0 < level) != (y < level):
            cut.append((x0 + (x - x0) * (level - y0) / (y - y0), level))
        if y < level:
            cut.append((x, y))
        for point in cut:
            if last is None:
                first = point
            else:
                twice += last[0] * point[1] - point[0] * last[1]
            last = point
    if first is None or last is None:
        return 0.0
    return abs(twice + last[0] * first[1] - first[0] * last[1]) / 2


def water_level(box: Polygon, area: float) -> float:
    """How high ``area`` cm² of water stand in a box, cm, by halving."""
    low, high = min(y for _, y in box), max(y for _, y in box)
    for _ in range(44):
        middle = (low + high) / 2
        if _below(box, middle) < area:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def _through(
    giver: tuple[Polygon, float], taker: tuple[Polygon, float, float], sill: float, passage: float, dt: float
) -> float:
    """The area of water that runs from one box to another over a sill in ``dt`` seconds: Torricelli's law, never past the point where the
    two levels meet. ``taker`` carries the most that it can still take."""
    (from_box, given), (to_box, taken, room) = giver, taker

    def head(moved: float) -> float:
        return max(water_level(from_box, given - moved), sill) - max(water_level(to_box, taken + moved), sill)

    drop = head(0.0)
    if drop < STILL_CM or room <= 0:
        return 0.0
    moved = min(given, room, passage * math.sqrt(2 * GRAVITY * drop) * dt / DEPTH_CM)
    if head(moved) >= 0:
        return moved
    low, high = 0.0, moved
    for _ in range(30):
        middle = (low + high) / 2
        if head(middle) >= 0:
            low = middle
        else:
            high = middle
    return low


def pour(setup: Setup, turn_deg: float, litres: tuple[float, float, float], seconds: float) -> Water:
    """The water some time later, the wheel held at ``turn_deg``."""
    if not (0 <= seconds <= 60 and 0 <= turn_deg <= 360):
        raise ValueError("pour for 0 to 60 s, the wheel turned by 0 to 360°")
    if not all(value >= 0 for value in litres):
        raise ValueError("a box holds naught or more")
    placed = boxes(setup, turn_deg)
    third = placed[2]
    full = _area(_third(setup), setup.shape)
    water = [value * 1000 / DEPTH_CM for value in litres]
    # The passages: at the far end of c into the box on a, at its near end into the box on b.
    sills = (third[1][1], third[0][1])
    runs = [0.0, 0.0]
    for _ in range(round(seconds / STEP_S)):
        for i in (0, 1):
            into = _through((placed[i], water[i]), (third, water[2], full - water[2]), sills[i], PASSAGE_CM2, STEP_S)
            out = 0.0
            if into == 0:
                side = setup.b_cm if i else setup.a_cm
                room = _area(side, setup.shape) - water[i]
                out = _through((third, water[2]), (placed[i], water[i], room), sills[i], PASSAGE_CM2, STEP_S)
            water[i] += out - into
            water[2] += into - out
            runs[i] = (into - out) * DEPTH_CM / 1000 / STEP_S
        if full - water[2] < STILL_CM:
            _even_out(placed, water, max(sills))
    # A box emptied but for rounding is empty.
    a, b, c = (value * DEPTH_CM / 1000 if value > STILL_CM else 0.0 for value in water)
    return Water(a, b, c, runs[0], runs[1])


def _even_out(placed: tuple[Polygon, Polygon, Polygon], water: list[float], sill: float) -> None:
    """One step of the boxes on ``a`` and ``b`` evening out through the full one: two passages one after the other."""
    levels = [water_level(placed[i], water[i]) for i in (0, 1)]
    giver = 0 if levels[0] > levels[1] else 1
    taker = 1 - giver
    moved = _through(
        (placed[giver], water[giver]), (placed[taker], water[taker], math.inf), sill, PASSAGE_CM2 / math.sqrt(2), STEP_S
    )
    water[giver] -= moved
    water[taker] += moved


def sheared(a: float, b: float, stage: float) -> tuple[Polygon, Polygon]:
    """The squares on the short sides of a right triangle on their way into the square on the long one, cm: ``stage`` 0 where they stand,
    1 sheared until their sides are upright, 2 pushed down by ``c``, 3 sheared again. The long side runs from (0, 0) to (c, 0); each
    outline begins with the square's side on the triangle, its lower end first, then goes round."""
    Setup(a, b)
    if not 0 <= stage <= 3:
        raise ValueError("the squares move in stages 0 to 3")
    c = math.sqrt(a * a + b * b)
    first, second, third = (min(1.0, max(0.0, stage - done)) for done in (0, 1, 2))
    foot, high = b * b / c, a * b / c
    down = c * second

    def outline(corner: float, sign: int, leg: float, other: float) -> Polygon:
        # From the corner on c up the leg; outwards, the square's other side, and along the leg as far as the shear has pushed it.
        up_x, up_y = sign * leg / c, other / c
        out_x, out_y = -sign * other / c, leg / c
        push = other * first
        side = (out_x * leg + up_x * push, out_y * leg + up_y * push)
        lower = (corner, -down)
        # The last shear lets the end at the right angle down until the top lies on the long side.
        upper = (foot, high - down - high * third)
        return (
            lower,
            upper,
            (upper[0] + side[0], upper[1] + side[1]),
            (lower[0] + side[0], lower[1] + side[1]),
        )

    return outline(c, -1, a, b), outline(0.0, 1, b, a)
