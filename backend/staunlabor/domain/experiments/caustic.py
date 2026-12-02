"""The heart in the coffee cup: light reflected inside a ring draws a bright
curve with a point, the caustic.

The exhibit is any cup, or a ring lying on a table, in sunlight or under a lamp.
On the coffee, or on the table inside the ring, a bright curve appears, bent
like a heart's upper half, with a sharp point in the middle, pointing away from
the light.

**Why a curve.** The cup's wall is a round mirror. A ray meeting it is thrown
back at the angle it came in (``r = d − 2(d·n)n``, ``n`` the wall's normal);
rays meeting it a little further round are thrown back a little more steeply,
and two neighbours cross. Where all the neighbours cross, the light piles up:
the curve every reflected ray touches, the envelope of the rays. For a ray
meeting the wall at ``θ`` from its normal, it lies ``s′`` along the reflected
ray, where ``1/s + 1/s′ = 2/(R·cos θ)`` (Coddington's equation for a round
mirror, in the plane of the rays), ``s`` the distance back to where the rays
come from: infinite for the sun, so ``s′ = R·cos θ/2``; the lamp's distance
for a lamp; and after a second reflection, the rest of the chord from the
first curve. Sunlight gives the nephroid, its point ``R/2`` from the middle;
a lamp on the rim, the cardioid, its point ``R/3`` from the middle.

**The model.** A cup of radius 1 (every length in the cup's radius), seen from
above, and the light in the plane of the coffee: parallel rays from the sun, or
rays from a lamp at a given distance from the middle, evenly over the angles
that meet the cup. Each ray is followed with vectors from where it crosses the
rim, reflected once or twice at the wall, and stopped where it meets the wall
next. The light on the coffee is each ray's length in a cell of a grid, times
the share of the light it carries, over the cell's area.

**What it leaves out.** The third dimension: in a cup the light comes in from
above over the rim. The wall is upright, so it turns the light's way across the
cup as here and leaves its slant alone, and the curve seen from above is this
one; but the near wall's shadow covers part of the coffee, and with the sun
high, light reflected low on the wall reaches the coffee before the curve. The
wall reflects all the light, at every angle (glaze reflects only part, a
polished ring most); after the last reflection followed the light is taken
out. The sun's size (half a degree, which blurs the point a little) and the
light's colours.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import dataclass
from typing import Literal

LightKind = Literal["sun", "lamp"]

#: The reflections a ray may be followed through: the first curve and the second.
MAX_REFLECTIONS = 2
#: How far the lamp may be from the cup's middle, in its radius: on the rim
#: (``1``) to so far that its light is nearly the sun's.
LAMP_NEAREST = 1.0
LAMP_FARTHEST = 1000.0
#: The points a curve is drawn and measured with, evenly over the angle the
#: rays meet the wall at.
CURVE_POINTS = 2001
#: The most rays and grid cells a picture of the light may have.
MOST_RAYS = 5000
MOST_CELLS = 600

Vec = tuple[float, float]


@dataclass(frozen=True)
class Caustic:
    #: ``"sun"``: parallel light; ``"lamp"``: light from one point.
    light: LightKind = "sun"
    #: Where the light comes from, seen from the cup's middle: degrees
    #: anticlockwise from the right.
    from_deg: float = 180.0
    #: The lamp's distance from the cup's middle, in the cup's radius; the sun's
    #: is infinite and this is not read.
    distance: float = 1.0
    #: How often each ray is followed off the wall: once or twice.
    reflections: int = 1

    def __post_init__(self) -> None:
        if self.light not in ("sun", "lamp"):
            raise ValueError("the light is the sun or a lamp")
        if not -360 <= self.from_deg <= 360:
            raise ValueError("the light's direction is an angle from −360° to 360°")
        if not LAMP_NEAREST <= self.distance <= LAMP_FARTHEST:
            raise ValueError("the lamp stands on the rim or outside it, up to a thousand radii away")
        if self.reflections not in range(1, MAX_REFLECTIONS + 1):
            raise ValueError("a ray is followed through one reflection or two")


def toward(setup: Caustic) -> Vec:
    """The unit vector from the cup's middle toward the light."""
    a = math.radians(setup.from_deg)
    return math.cos(a), math.sin(a)


def _dot(p: Vec, q: Vec) -> float:
    return p[0] * q[0] + p[1] * q[1]


def widest(setup: Caustic) -> float:
    """The widest angle a lamp's ray may make with the line to the middle and
    still meet the cup, rad: ``asin(1/d)``, a right angle on the rim."""
    return math.asin(1 / setup.distance)


@dataclass(frozen=True)
class RayPath:
    """One ray through the cup: where it comes from, where it crosses the rim,
    where it meets the wall (each reflection, then where it stops), and on each
    reflected stretch the point where it touches the bright curve."""

    #: The lamp, or for the sun the point where the ray crosses the rim.
    start: Vec
    entry: Vec
    #: Each reflection's point, then the point it stops at.
    walls: tuple[Vec, ...]
    #: The point of the bright curve on each reflected stretch.
    touches: tuple[Vec, ...]
    #: The angle it meets the wall at, from the wall's normal, rad, signed.
    incidence: float


def _focus(s: float, c: float) -> float:
    """``s′`` from ``1/s + 1/s′ = 2/c``, ``c = R·cos θ`` with ``R = 1``: where
    the reflected rays from a source ``s`` back along the ray touch their curve.
    The sun's ``s`` is infinite: ``s′ = c/2``."""
    if c == 0:
        return 0.0
    if math.isinf(s):
        return c / 2
    return s * c / (2 * s - c)


def trace(setup: Caustic, incidence: float) -> RayPath:
    """The ray that meets the wall at ``incidence`` from its normal (rad,
    −π/2 to π/2; its sign says to which side of the middle line), followed
    with vectors through ``setup.reflections`` reflections."""
    if not -math.pi / 2 <= incidence <= math.pi / 2:
        raise ValueError("a ray meets the wall at an angle from −90° to 90°")
    u = toward(setup)
    # The light's way across the cup, and the side the angle counts toward.
    along = (-u[0], -u[1])
    side = (-along[1], along[0])
    if setup.light == "sun":
        b = math.sin(incidence)
        half = math.sqrt(max(0.0, 1 - b * b))
        entry = (b * side[0] - half * along[0], b * side[1] - half * along[1])
        hit = (b * side[0] + half * along[0], b * side[1] + half * along[1])
        start = entry
        way = along
        source = math.inf
    else:
        d = setup.distance
        # The ray's angle from the line to the middle: d·sin α = sin θ.
        a = math.asin(math.sin(incidence) / d)
        way = (
            along[0] * math.cos(a) + side[0] * math.sin(a),
            along[1] * math.cos(a) + side[1] * math.sin(a),
        )
        start = (d * u[0], d * u[1])
        root = math.sqrt(max(0.0, 1 - (d * math.sin(a)) ** 2))
        near, far = d * math.cos(a) - root, d * math.cos(a) + root
        entry = (start[0] + near * way[0], start[1] + near * way[1])
        hit = (start[0] + far * way[0], start[1] + far * way[1])
        source = far
    c = math.cos(incidence)
    walls = [hit]
    touches = []
    for _ in range(setup.reflections):
        p = walls[-1]
        along_n = _dot(way, p)
        way = (way[0] - 2 * along_n * p[0], way[1] - 2 * along_n * p[1])
        chord = -2 * _dot(p, way)
        reach = _focus(source, c)
        touches.append((p[0] + reach * way[0], p[1] + reach * way[1]))
        walls.append((p[0] + chord * way[0], p[1] + chord * way[1]))
        # The next reflection's source: the curve's point, the rest of the chord back.
        source = chord - reach
    return RayPath(start=start, entry=entry, walls=tuple(walls), touches=tuple(touches), incidence=incidence)


def fan(setup: Caustic, count: int) -> list[float]:
    """The angles ``count`` rays meet the wall at, each carrying an equal share
    of the light: the sun's evenly across the cup's width, the lamp's evenly
    over the angles it shines into the cup at."""
    if not 1 <= count <= MOST_RAYS:
        raise ValueError(f"a fan has one to {MOST_RAYS} rays")
    out = []
    for k in range(count):
        share = -1 + (2 * k + 1) / count
        if setup.light == "sun":
            out.append(math.asin(share))
        else:
            out.append(math.asin(setup.distance * math.sin(share * widest(setup))))
    return out


def curve(setup: Caustic, reflection: int, points: int = CURVE_POINTS) -> list[Vec]:
    """The bright curve after ``reflection`` reflections: each ray's point of
    it, the rays evenly over the angle they meet the wall at, edge to edge."""
    if not 1 <= reflection <= setup.reflections:
        raise ValueError("a curve for each reflection followed")
    if points < 2:
        raise ValueError("a curve has two points or more")
    return [trace(setup, -math.pi / 2 + math.pi * i / (points - 1)).touches[reflection - 1] for i in range(points)]


def length(points: list[Vec]) -> float:
    """The length of the curve through ``points``, straight between them."""
    return sum(math.hypot(q[0] - p[0], q[1] - p[1]) for p, q in itertools.pairwise(points))


def crossing(setup: Caustic, incidence: float) -> float:
    """Where the once reflected ray crosses the line from the light through
    the middle: its distance from the middle, counted away from the light.
    The middle ray runs along that line; for it, the limit, its point of the
    curve."""
    if not -math.pi / 2 < incidence < math.pi / 2:
        raise ValueError("a ray grazing the wall is thrown back along it and crosses no line")
    path = trace(Caustic(setup.light, setup.from_deg, setup.distance, 1), incidence)
    u = toward(setup)
    side = (u[1], -u[0])
    p, q = path.walls[0], path.walls[1]
    way = (q[0] - p[0], q[1] - p[1])
    across = _dot(way, side)
    if abs(across) < 1e-12 * math.hypot(*way):
        return -_dot(path.touches[0], u)
    t = -_dot(p, side) / across
    return -_dot((p[0] + t * way[0], p[1] + t * way[1]), u)


def light(setup: Caustic, rays: int, cells: int) -> list[float]:
    """The light on the coffee, on a grid of ``cells`` by ``cells`` over the
    cup's square (row by row from the top, each row from the left): the rays'
    length in each cell, each ray carrying ``1/rays`` of the light, over the
    cell's area. Only inside the rim, from where each ray crosses it."""
    if not 1 <= cells <= MOST_CELLS:
        raise ValueError(f"a picture has one to {MOST_CELLS} cells a side")
    size = 2 / cells
    grid = [0.0] * (cells * cells)
    power = 1 / rays / (size * size)
    for incidence in fan(setup, rays):
        path = trace(setup, incidence)
        stops = (path.entry, *path.walls)
        for p, q in itertools.pairwise(stops):
            _deposit(grid, cells, size, p, q, power)
    return grid


def _cuts(start: float, step: float, size: float) -> list[float]:
    """Where ``start + t·step`` crosses a line of the grid (``−1 + k·size``),
    ``t`` rising: the lines between the stretch's two ends."""
    if step == 0:
        return []
    lo, hi = min(start, start + step), max(start, start + step)
    first = math.ceil((lo + 1) / size)
    last = math.floor((hi + 1) / size)
    ts = [((k * size - 1) - start) / step for k in range(first, last + 1)]
    return ts if step > 0 else ts[::-1]


def _deposit(grid: list[float], cells: int, size: float, p: Vec, q: Vec, power: float) -> None:
    """Adds ``power`` times the length of the stretch ``p``–``q`` in each cell
    it crosses: cut where it crosses the grid's lines (the two rising lists of
    cuts merged, not sorted: a picture's million pieces), each piece to the
    cell its middle lies in."""
    dx, dy = q[0] - p[0], q[1] - p[1]
    full = math.hypot(dx, dy)
    if full == 0:
        return
    xs, ys = _cuts(p[0], dx, size), _cuts(p[1], dy, size)
    i = j = 0
    last = 0.0
    while True:
        if i < len(xs) and (j >= len(ys) or xs[i] <= ys[j]):
            t = xs[i]
            i += 1
        elif j < len(ys):
            t = ys[j]
            j += 1
        else:
            t = 1.0
        # A cut a rounding outside the stretch, or on one already made, cuts nothing.
        t = min(t, 1.0)
        if t > last:
            mid = (last + t) / 2
            col = math.floor((p[0] + mid * dx + 1) / size)
            row = math.floor((1 - (p[1] + mid * dy)) / size)
            if 0 <= col < cells and 0 <= row < cells:
                grid[row * cells + col] += power * full * (t - last)
            last = t
        if t >= 1.0:
            return


@dataclass(frozen=True)
class CausticFigures:
    #: Where the middle rays meet after each reflection: the curve's point on
    #: the line through the light and the middle, its distance from the middle
    #: counted away from the light (below zero: on the light's side), in the
    #: cup's radius.
    meet: tuple[float, ...]
    #: The bright curve's length after each reflection, in the cup's radius.
    length: tuple[float, ...]


def meets(setup: Caustic) -> tuple[float, ...]:
    """Where the middle ray touches each curve: its distance from the middle,
    counted away from the light."""
    u = toward(setup)
    return tuple(-_dot(p, u) for p in trace(setup, 0.0).touches)


def figures(setup: Caustic) -> CausticFigures:
    return CausticFigures(
        meet=meets(setup),
        length=tuple(length(curve(setup, k)) for k in range(1, setup.reflections + 1)),
    )
