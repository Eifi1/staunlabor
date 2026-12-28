"""Why cooling lava cracks into columns with about six corners (the page ``basaltcolumns``): a network of cracks that climbs through the
rock, one short advance after another, and how wide its columns are for the pace of the cooling.

**The start.** The first cracks run through, later ones meet them at right angles: T-junctions (L. Goehring, "Evolving fracture patterns:
columnar joints, mud cracks, and polygonal terrain", arXiv:1211.6762). :func:`course` breaks a square of ground so: six cracks across, the
others from one crack to the next, always through the largest piece, near its middle. What leaves the square on one side comes in on the
opposite one, so the ground has no edge and Euler's formula holds exactly: three cracks at every junction make two junctions and six
neighbours for every piece.

**The climb.** Every advance leaves one band, a stria, on the columns' sides, and may leave the old path a little. Where a crack ends on another
one, its junction drifts towards it; with three equal angles it rests. The model's law for that, ours and in no source: a junction moves by
``PULL`` times the sum of the three unit vectors along its cracks. Goehring also reports a strong tendency towards equal areas; here every
piece presses on its junctions as its area is above or below the mean, with ``EVEN``, which only slows the large ones' growth and the small
ones' shrinking: the pieces are of similar size from the ground on, as real ones are not. Lengths are in units in which the mean piece has the area
one. ``PULL`` is chosen so that the pattern is ordered after five to ten column widths, as Goehring found it in lava and starch, ``EVEN`` so
that the areas scatter as at the Giant's Causeway.

**The width** (L. Goehring and S. W. Morris, "The scaling of columnar joints in basalt", J. Geophys. Res. 113, B10203, 2008; for starch with
Z. Lin, arXiv:cond-mat/0606221). Front speed times column radius over diffusivity, the Péclet number, is about the same for all columns:
:func:`front` turns a width into a speed. The striae are 0.14 of a column's side high.

**What it leaves out**: the stress itself and the order in which the cracks at a junction advance, whose changes are what lets it move; cracks that
end, columns that merge or begin, junctions that swap places; the quicker cooling and the lower striae near the ground.

The draws are Mulberry32's, as elsewhere on the site, written again here so that a change there unchecks nothing here.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import dataclass

Point = tuple[float, float]

MATERIALS = ("lava", "starch")
#: How wide the columns may be, m, for each material: the diameter of a circle of the same area.
WIDTHS_M = {"lava": (0.1, 2.0), "starch": (0.001, 0.01)}
#: How fast heat spreads in basalt and, near the crack front, water in drying starch, m²/s.
DIFFUSIVITY = {"lava": 6.5e-7, "starch": 1e-9}
#: Front speed times column radius over that diffusivity.
PECLET = {"lava": 0.3, "starch": 0.2}
#: A stria's height as a share of the column's side.
STRIA = 0.14
#: The most advances the page goes: some ten column widths.
MOST_STRIAE = 130
MOST_SEED = 0xFFFFFFFF

#: How many pieces the square of ground has, its side in units of the mean piece's, and the first cracks' rows and pieces in a row.
PIECES = 48
SIDE = math.sqrt(PIECES)
ROWS = 6
ROW_PIECES = 4
#: A later crack's place in its piece: a share of its length between these, the clearest of so many tries.
PLACE = (0.35, 0.65)
TRIES = 8
#: How far a junction drifts in one advance for a pull of one, and how strongly areas even out against that pull.
PULL = 0.005
EVEN = 0.5
#: Cracks shorter than this pull less, down to nothing.
SHORT = 0.05
#: A junction is a piece's corner if its angle there is below this, halfway between 120° and straight on, degrees.
CORNER_DEG = 150.0
#: The angles that count as a Y-junction's, degrees, as Goehring and Morris count them.
Y_DEG = (105.0, 135.0)
#: Mulberry32's step, added to the state for every draw.
_STEP = 0x6D2B79F5
_DAY_S = 86400.0


@dataclass(frozen=True)
class Setup:
    """The rock or the paste, how wide its columns are, m, how often the cracks have advanced, and by which draw the ground first broke."""

    material: str = "lava"
    width_m: float = 0.5
    striae: int = 0
    seed: int = 89

    def __post_init__(self) -> None:
        if self.material not in MATERIALS:
            raise ValueError(f"the material is one of {', '.join(MATERIALS)}")
        least, most = WIDTHS_M[self.material]
        if not least <= self.width_m <= most:
            raise ValueError(f"columns of {self.material} are {least} to {most} m wide")
        if not isinstance(self.striae, int) or not 0 <= self.striae <= MOST_STRIAE:
            raise ValueError(f"the cracks advance 0 to {MOST_STRIAE} times, a whole number")
        if not isinstance(self.seed, int) or not 0 <= self.seed <= MOST_SEED:
            raise ValueError("the seed is a whole number from 0 to 4294967295")


@dataclass(frozen=True)
class Course:
    """The junctions around every piece, counterclockwise, and where every junction is after each advance."""

    pieces: tuple[tuple[int, ...], ...]
    steps: tuple[tuple[Point, ...], ...]


@dataclass(frozen=True)
class Piece:
    """A piece's outline, its area and its angle at every junction, degrees."""

    outline: tuple[Point, ...]
    area: float
    angles: tuple[float, ...]


@dataclass(frozen=True)
class Pattern:
    """Every piece's corners and neighbours, the means of both, and the share of the pieces with six corners and of the angles that are a
    Y-junction's."""

    corners: tuple[int, ...]
    neighbours: tuple[int, ...]
    mean_corners: float
    mean_neighbours: float
    six_share: float
    y_share: float


@dataclass(frozen=True)
class Front:
    """How fast the cracks climb, m/s, how high one advance is, how high they stand, m, and since how many days."""

    speed_m_s: float
    stria_m: float
    height_m: float
    days: float


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in ``[0, 1)``."""
    state = (seed + (index + 1) * _STEP) & 0xFFFFFFFF
    t = ((state ^ (state >> 15)) * (state | 1)) & 0xFFFFFFFF
    t = ((t + (((t ^ (t >> 7)) * (t | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF) ^ t
    return ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296


def _length(x: float, y: float) -> float:
    # Not math.hypot: the browser's differs from it in the last digit.
    return math.sqrt(x * x + y * y)


def _outline(at: list[Point] | tuple[Point, ...], ring: list[int] | tuple[int, ...]) -> list[Point]:
    """The junctions of one piece in one place, though the piece may lie across the square's edge."""
    out = [at[ring[0]]]
    for a, b in itertools.pairwise(ring):
        dx, dy = at[b][0] - at[a][0], at[b][1] - at[a][1]
        dx -= SIDE * math.floor(dx / SIDE + 0.5)
        dy -= SIDE * math.floor(dy / SIDE + 0.5)
        out.append((out[-1][0] + dx, out[-1][1] + dy))
    return out


def _area(outline: list[Point]) -> float:
    total = 0.0
    for k, a in enumerate(outline):
        b = outline[(k + 1) % len(outline)]
        total += (a[0] * b[1] - b[0] * a[1]) / 2
    return total


def _first_cracks(seed: int) -> tuple[list[Point], list[list[int]]]:
    """Cracks that run through the whole ground, and the second ones that end on them: a wall of bricks."""
    at: list[Point] = []
    heights = [(row + 0.5 * (_draw(seed, row) - 0.5)) * SIDE / ROWS for row in range(ROWS)]
    along: list[list[int]] = [[] for _ in range(ROWS)]
    stems: list[list[tuple[int, int]]] = []
    for row in range(ROWS):
        stems.append([])
        for k in range(ROW_PIECES):
            shift = 0.5 * (_draw(seed, ROWS + row * ROW_PIECES + k) - 0.5) + 0.5 * (row % 2)
            x = (k + shift) * SIDE / ROW_PIECES
            above = (row + 1) % ROWS
            stems[row].append((len(at), len(at) + 1))
            along[row].append(len(at))
            along[above].append(len(at) + 1)
            at += [(x, heights[row]), (x, heights[above])]

    def between(line: list[int], a: int, b: int) -> list[int]:
        """The junctions on a crack from ``a`` rightwards to ``b``, both with them."""

        def right_of(v: int) -> float:
            return (at[v][0] - at[a][0]) % SIDE

        return sorted((v for v in line if right_of(v) <= right_of(b)), key=right_of)

    pieces = []
    for row in range(ROWS):
        for k in range(ROW_PIECES):
            (a, b), (c, d) = stems[row][k], stems[row][(k + 1) % ROW_PIECES]
            pieces.append(between(along[row], a, c) + between(along[(row + 1) % ROWS], b, d)[::-1])
    return at, pieces


def _crossings(outline: list[Point], axis: int, place: float) -> list[tuple[int, Point, float]]:
    """Where a crack straight across a piece meets its outline: after which junction, the point, and how far off the nearer junction is."""
    out = []
    for k, a in enumerate(outline):
        b = outline[(k + 1) % len(outline)]
        if (a[axis] - place) * (b[axis] - place) < 0:
            point = (place, a[1]) if axis == 0 else (a[0], place)
            out.append((k, point, min(abs(a[axis] - place), abs(b[axis] - place))))
    return out


def _break(at: list[Point], pieces: list[list[int]], draw: float) -> None:
    """One more crack: straight through the largest piece, across its longer side, and into the neighbours' outlines."""
    outlines = [_outline(at, ring) for ring in pieces]
    areas = [_area(outline) for outline in outlines]
    j = areas.index(max(areas))
    ring, outline = pieces[j], outlines[j]
    lows = [min(p[axis] for p in outline) for axis in (0, 1)]
    spans = [max(p[axis] for p in outline) - lows[axis] for axis in (0, 1)]
    axis = 0 if spans[0] >= spans[1] else 1
    best: list[tuple[int, Point, float]] = []
    for k in range(TRIES):
        share = PLACE[0] + (PLACE[1] - PLACE[0]) * (k + draw) / TRIES
        found = _crossings(outline, axis, lows[axis] + share * spans[axis])
        if not best or min(c[2] for c in found) > min(c[2] for c in best):
            best = found
    first, second = best
    new = (len(at), len(at) + 1)
    at += [first[1], second[1]]
    for v, (k, _, _) in zip(new, best, strict=True):
        before, after = ring[k], ring[(k + 1) % len(ring)]
        for other in pieces:
            for m, u in enumerate(other):
                if other is not ring and u == after and other[(m + 1) % len(other)] == before:
                    other.insert(m + 1, v)
                    break
    pieces[j] = [new[0], *ring[first[0] + 1 : second[0] + 1], new[1]]
    pieces.append([new[1], *ring[second[0] + 1 :], *ring[: first[0] + 1], new[0]])


def _advance(at: tuple[Point, ...], pieces: tuple[tuple[int, ...], ...]) -> tuple[Point, ...]:
    """Every junction after one more advance of the cracks."""
    pull = [[0.0, 0.0] for _ in at]
    for ring in pieces:
        outline = _outline(at, ring)
        excess = EVEN * (_area(outline) - 1)
        for k, v in enumerate(ring):
            here, after, before = outline[k], outline[(k + 1) % len(ring)], outline[k - 1]
            # Every crack has a piece on either side: each of the two adds the crack at one of its ends.
            dx, dy = after[0] - here[0], after[1] - here[1]
            length = max(SHORT, _length(dx, dy))
            pull[v][0] += dx / length - excess * (after[1] - before[1]) / 2
            pull[v][1] += dy / length + excess * (after[0] - before[0]) / 2
    return tuple((x + PULL * px, y + PULL * py) for (x, y), (px, py) in zip(at, pull, strict=True))


def course(seed: int) -> Course:
    """The ground as it first breaks, and the junctions after every advance."""
    at, rings = _first_cracks(seed)
    draws = ROWS + ROWS * ROW_PIECES
    while len(rings) < PIECES:
        _break(at, rings, _draw(seed, draws))
        draws += 1
    pieces = tuple(tuple(ring) for ring in rings)
    steps = [tuple(at)]
    for _ in range(MOST_STRIAE):
        steps.append(_advance(steps[-1], pieces))
    return Course(pieces, tuple(steps))


def pieces_at(way: Course, striae: int) -> list[Piece]:
    """The pieces after so many advances: the cut one would stand on."""
    out = []
    for ring in way.pieces:
        outline = _outline(way.steps[striae], ring)
        angles = []
        for k, p in enumerate(outline):
            a, b = outline[(k + 1) % len(ring)], outline[k - 1]
            ax, ay, bx, by = a[0] - p[0], a[1] - p[1], b[0] - p[0], b[1] - p[1]
            angles.append(math.degrees(math.atan2(ax * by - ay * bx, ax * bx + ay * by)) % 360)
        out.append(Piece(tuple(outline), _area(outline), tuple(angles)))
    return out


def corners(piece: Piece) -> int:
    """How many junctions are corners of the piece: where a crack only ends on its side, it runs straight on."""
    return sum(1 for angle in piece.angles if angle < CORNER_DEG)


def pattern(pieces: list[Piece]) -> Pattern:
    """The pieces counted and measured."""
    counted = tuple(corners(piece) for piece in pieces)
    neighbours = tuple(len(piece.angles) for piece in pieces)
    angles = [angle for piece in pieces for angle in piece.angles]
    n = len(pieces)
    return Pattern(
        corners=counted,
        neighbours=neighbours,
        mean_corners=sum(counted) / n,
        mean_neighbours=sum(neighbours) / n,
        six_share=counted.count(6) / n,
        y_share=sum(1 for angle in angles if Y_DEG[0] <= angle <= Y_DEG[1]) / len(angles),
    )


def front(s: Setup) -> Front:
    """How the cracks climb for columns this wide."""
    radius = s.width_m / 2
    speed = PECLET[s.material] * DIFFUSIVITY[s.material] / radius
    # The side of the regular hexagon with the area of the circle.
    side = radius * math.sqrt(2 * math.pi / (3 * math.sqrt(3)))
    stria = STRIA * side
    height = s.striae * stria
    return Front(speed_m_s=speed, stria_m=stria, height_m=height, days=height / speed / _DAY_S)
