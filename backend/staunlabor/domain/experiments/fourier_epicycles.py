"""Circles riding on circles: a closed line taken apart into turning circles, and drawn again by them.

A pen sits on the rim of a circle whose middle rides on the rim of another, and so on. Each circle turns evenly, a
whole number of times while the line is drawn once, one way or the other. How large they have to be and where they
start is what the line's Fourier series says.

**The line** (:func:`corners`, or one the reader draws). Every line is made of straight pieces from point to point and
closed by one more; the pen goes round it at an even pace. The four shapes are the page's own choice: a square and a
star, which have corners, a heart with two tips, and an eight without any corner (these two in 360 straight pieces, each
bend between them so slight that only much smaller circles than the page's 200 would show it).

**The circles** (:func:`circles_of`). ``c_n = ∫₀¹ z(t)·e^(−2πi·n·t) dt``, the coefficients of English Wikipedia's "Fourier
series" for the complex path ``z = x + iy`` and a round of 1. ``c_0`` is the line's middle, where the first circle
stands; every other ``c_n`` is a circle of radius ``|c_n|`` that turns ``n`` times a round, clockwise where ``n`` is below
naught. For a line of straight pieces the integral can be done (derived: twice by parts): with the length ``L``, the
corners at ``t_k`` and the pen's direction ``u`` before and after,
``c_n = L/(2πn)²·Σ (u_before − u_after)·e^(−2πi·n·t_k)``. So the corners make the circles, the sharper the larger, and
the circles shrink only as ``1/n²``. They are put in order of size: by Parseval's theorem (the same article) the mean
square distance left is the sum of the squares of the radii left out, so a given number of circles does best, in the
mean, if they are the largest.

**The square.** Its corners one from the middle, a square on its tip has a triangle wave as its width and another as its
height, whose series is ``8/π²·Σ ±sin(n·)/n²`` over odd ``n`` (Wikipedia's "Triangle wave"). Put together they are circles
that turn 1, −3, 5, −7 … times with radii ``8/(π²·n²)`` (derived). At a corner all those missing point the same way, so
``k`` circles miss it by about ``2/(π²·k)``: half as far takes twice as many.

**What it leaves out.** Any other pace along the line, which would need other circles. A line with a jump, which even pace
and the closing piece rule out. Circles that turn more than 400 times a round. A real machine's play and friction. The
planets: the page only tells that circles on circles once stood for their roads (Wikipedia's "Deferent and epicycle"),
and ``retrograde`` shows such a road.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The fastest circle looked at, turns a round, and the most circles kept, the largest.
FASTEST = 400
MOST_CIRCLES = 200
#: The points, at equal distances along the line, at which the pen is held against it.
PLACES = 480
#: "As good as drawn": the pen nowhere further off than this share of the reach.
CLOSE = 0.01
#: A line's most points, how far they may lie from naught, and the shortest line.
MOST_POINTS = 600
FURTHEST = 10.0
SHORTEST = 0.2
#: The star's inner corners, as a five-pointed star drawn in one go has them: 1/φ² of the outer ones.
STAR_INNER = (3 - math.sqrt(5)) / 2
#: The straight pieces the heart and the eight are made of.
PIECES = 360

SHAPES = ("square", "star", "heart", "eight")

Point = tuple[float, float]


@dataclass(frozen=True)
class Setup:
    """One of the page's lines, and how many of its circles are used, the largest first."""

    shape: str = "square"
    circles: int = 5


@dataclass(frozen=True)
class Circle:
    """How often it turns while the line is drawn once (below naught: clockwise), and its arm at the start."""

    turns: int
    x: float
    y: float
    radius: float


@dataclass(frozen=True)
class Drawing:
    """A line's middle, how far it reaches from there, its circles by size, and for the first one, two … of them the
    furthest and the root mean square distance left, as shares of the reach. The distance is that from where the pen
    should be at the moment; the line itself is often nearer."""

    middle: Point
    reach: float
    circles: tuple[Circle, ...]
    furthest: tuple[float, ...]
    typical: tuple[float, ...]


@dataclass(frozen=True)
class EpicycleFigures:
    """What the page shows: the furthest and the typical distance left, as shares of the reach, how many circles bring
    the furthest to a hundredth (``None``: more than are kept), and the radius of the first and the last circle used, as
    shares of the reach, and the last one's turns."""

    furthest: float
    typical: float
    needed: int | None
    first_radius: float
    last_radius: float
    last_turns: int


def corners(shape: str) -> tuple[Point, ...]:
    """The line's points before it is closed, no further than 1 from naught."""
    if shape == "square":
        side = math.sqrt(0.5)
        return ((side, side), (-side, side), (-side, -side), (side, -side))
    if shape == "star":
        turn = math.pi / 5
        radii = [1.0 if k % 2 == 0 else STAR_INNER for k in range(10)]
        return tuple((-r * math.sin(k * turn), r * math.cos(k * turn)) for k, r in enumerate(radii))
    angles = [2 * math.pi * k / PIECES for k in range(PIECES)]
    if shape == "heart":
        return tuple(
            (
                -16 * math.sin(a) ** 3 / 17,
                (13 * math.cos(a) - 5 * math.cos(2 * a) - 2 * math.cos(3 * a) - math.cos(4 * a)) / 17,
            )
            for a in angles
        )
    if shape == "eight":
        return tuple((math.sin(a), math.sin(2 * a) / 2) for a in angles)
    raise ValueError(f"the shapes are {', '.join(SHAPES)}")


def _pieces(line: tuple[Point, ...]) -> tuple[list[tuple[Point, float, Point]], float]:
    """The closed line's straight pieces, each with its start, its length and its direction, and the whole length;
    points that repeat the one before are passed over."""
    if not 2 <= len(line) <= MOST_POINTS:
        raise ValueError(f"a line has 2 to {MOST_POINTS} points")
    if not all(math.isfinite(v) and abs(v) <= FURTHEST for p in line for v in p):
        raise ValueError(f"a line's points lie within {FURTHEST:g} of naught")
    out: list[tuple[Point, float, Point]] = []
    whole = 0.0
    for (x0, y0), (x1, y1) in zip(line, line[1:] + line[:1], strict=True):
        length = math.hypot(x1 - x0, y1 - y0)
        if length > 0:
            out.append(((x0, y0), length, ((x1 - x0) / length, (y1 - y0) / length)))
            whole += length
    if whole < SHORTEST:
        raise ValueError(f"a line is at least {SHORTEST:g} long")
    return out, whole


def points_along(line: tuple[Point, ...]) -> tuple[Point, ...]:
    """480 points at equal distances along the line, closed from its last point to its first."""
    pieces, whole = _pieces(line)
    out: list[Point] = []
    at, before = 0, 0.0
    for j in range(PLACES):
        gone = whole * j / PLACES
        while at < len(pieces) - 1 and before + pieces[at][1] <= gone:
            before += pieces[at][1]
            at += 1
        (x, y), _, (ux, uy) = pieces[at]
        out.append((x + (gone - before) * ux, y + (gone - before) * uy))
    return tuple(out)


def _moments(line: tuple[Point, ...]) -> tuple[Point, float]:
    """The line's middle, ``c_0``, and its mean square distance from there, both along the line."""
    pieces, whole = _pieces(line)
    mx = sum(length * (x + length * ux / 2) for (x, _), length, (ux, _) in pieces) / whole
    my = sum(length * (y + length * uy / 2) for (_, y), length, (_, uy) in pieces) / whole
    square = 0.0
    for (x, y), length, (ux, uy) in pieces:
        px, py = x + length * ux / 2 - mx, y + length * uy / 2 - my
        square += length * (px * px + py * py + length * length / 12)
    return (mx, my), square / whole


def circles_of(line: tuple[Point, ...]) -> tuple[Circle, ...]:
    """The 200 largest circles, the largest first. Two of one size (to a billionth, for rounding would else decide) go
    by how slowly they turn, anticlockwise first."""
    pieces, whole = _pieces(line)
    bends: list[tuple[float, float, float]] = []
    before = 0.0
    for k, (_, length, (ux, uy)) in enumerate(pieces):
        _, _, (vx, vy) = pieces[k - 1]
        bends.append((before / whole, vx - ux, vy - uy))
        before += length
    found = []
    for n in range(-FASTEST, FASTEST + 1):
        if n == 0:
            continue
        x = y = 0.0
        for t, bx, by in bends:
            a = 2 * math.pi * n * t
            c, s = math.cos(a), math.sin(a)
            x += bx * c + by * s
            y += by * c - bx * s
        scale = whole / (2 * math.pi * n) ** 2
        found.append(Circle(n, scale * x, scale * y, scale * math.hypot(x, y)))
    found.sort(key=lambda c: (-math.floor(c.radius * 1e9 + 0.5), abs(c.turns), -c.turns))
    return tuple(found[:MOST_CIRCLES])


def arm(circle: Circle, share: float) -> Point:
    """A circle's arm after ``share`` of a round. The pen is at the line's middle and every arm, end to end."""
    a = 2 * math.pi * circle.turns * share
    c, s = math.cos(a), math.sin(a)
    return circle.x * c - circle.y * s, circle.x * s + circle.y * c


def misses(line: tuple[Point, ...], circles: tuple[Circle, ...]) -> tuple[list[float], list[float]]:
    """For the first one, two … circles: the furthest the pen is from where it should be at the 480 points, and the root mean square along
    the whole line, by Parseval's theorem the root of the mean square less the squares of the radii used."""
    (mx, my), square = _moments(line)
    left = [(x - mx, y - my) for x, y in points_along(line)]
    furthest: list[float] = []
    typical: list[float] = []
    for circle in circles:
        for j, (x, y) in enumerate(left):
            ax, ay = arm(circle, j / PLACES)
            left[j] = (x - ax, y - ay)
        furthest.append(max(math.hypot(x, y) for x, y in left))
        square -= circle.radius**2
        typical.append(math.sqrt(max(0.0, square)))
    return furthest, typical


def drawing(line: tuple[Point, ...]) -> Drawing:
    """A line taken apart: all the page needs to draw it again."""
    middle, _ = _moments(line)
    reach = max(math.hypot(x - middle[0], y - middle[1]) for x, y in line)
    circles = circles_of(line)
    furthest, typical = misses(line, circles)
    return Drawing(middle, reach, circles, tuple(f / reach for f in furthest), tuple(t / reach for t in typical))


def figures(d: Drawing, circles: int) -> EpicycleFigures:
    """What ``circles`` of a line's circles do, the largest first."""
    if isinstance(circles, bool) or not isinstance(circles, int) or not 1 <= circles <= MOST_CIRCLES:
        raise ValueError(f"the circles are 1 to {MOST_CIRCLES}")
    first, last = d.circles[0], d.circles[circles - 1]
    return EpicycleFigures(
        furthest=d.furthest[circles - 1],
        typical=d.typical[circles - 1],
        needed=next((k + 1 for k, f in enumerate(d.furthest) if f <= CLOSE), None),
        first_radius=first.radius / d.reach,
        last_radius=last.radius / d.reach,
        last_turns=last.turns,
    )
