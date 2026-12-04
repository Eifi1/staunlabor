"""The mirror angle: two mirrors hinged along one edge multiply what stands
between them, the more the further they are closed.

The exhibit is two upright mirrors hinged along one vertical edge, standing on
a protractor, with a coloured block between them. Opened to 90°, the block is
seen three times besides itself; at 60° five times, at 45° seven, at 30°
eleven, the images standing round the hinge on one circle and making a
regular figure with the block.

**Where the images stand.** A mirror through the hinge maps a point to its
mirror image across the mirror's line: at the same distance from the hinge,
the angle ``φ`` from the first mirror going to ``−φ`` in the first mirror and to
``2α − φ`` in the second, ``α`` the angle between them. Every image is one of
those reflections applied in turn, so all stand on the circle round the hinge
through the block, and two reflections are a turn by twice the angle between
the mirrors: the images stand at ``2kα ± θ``, ``θ`` the block's angle from the
first mirror, an even number of reflections giving ``+θ`` (the block turned
round the hinge), an odd number ``−θ`` (the block turned over, its left its
right).

**Which images there are.** Laid out flat, each mirror's world is a copy of
the wedge between the mirrors, turned over into the next place round the
hinge, the copies after it past it in turn (the wedge "unfolded"); the image
in the ``j``-th copy past a mirror is the one the light reaches the eye from
after ``|j|`` reflections, the last in that mirror. An image is there while
the copy it lies in is still in front of the mirror it is seen in: less than
half a turn past it. So the images are the copies of the block at less than
180° past the first mirror (below ``0``) or past the second (above ``α``),
and those that land on the same place round the hinge are one. Where
``360°/α = m`` is whole and even, the copies close up after a full turn and
the last pair, straight behind the hinge, is one image, seen through both
mirrors at once: ``m − 1`` images wherever the block stands. Where ``m`` is
odd, ``m`` images, but ``m − 1`` with the block on the middle line, where two
copies meet at the edge of the half turn. Otherwise the count is one of two
neighbours, which one depending on where the block stands.

**What the eye sees.** The eye stands at the mirrors' front edges, looking in.
An image is seen along the straight line from the eye to where it stands in
the unfolded picture; that line crosses the copies' edges, and each crossing
is a reflection on the mirror the edge is a copy of. The light runs from the
block to the eye along that line folded back into the wedge, as long as the
straight one, and the eye sees the image only while the line goes less than
half a turn round the hinge: an image near the edge of the half turn past one
mirror is seen from near that mirror only. At half a turn exactly the line
runs through the hinge, and the image is seen in the seam between the
mirrors, as the one straight behind the hinge is from the middle line. The mirrors reach as far out as
the eye stands, so every reflection a sight line asks for falls on a mirror.

**What it leaves out.** The third dimension: everything is seen from above,
the block and the eye at one height; a real block has a height and the eye
looks down at it. The block is a point (a real one has a size, and near a
mirror or straight behind the hinge its images touch and overlap). The mirrors
are perfect and thin: no light lost at a reflection (a mirror takes some
percent each time, so the images further round are dimmer), no glass in
front of the silver, and the hinge has no width. Geometry only; no time loop.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import dataclass

#: How far the mirrors may be closed and opened: from 10°, some 35 images, to
#: 180°, the two in one plane, one flat mirror and one image.
ANGLE_LEAST_DEG = 10.0
ANGLE_MOST_DEG = 180.0
#: The mirrors' width, from the hinge to the front edge, m; the eye stands at
#: the front edges, as far from the hinge.
MIRROR_M = 0.40
#: Two places round the hinge closer than this are one, degrees: where
#: ``360°/α`` is whole, copies of the block land on each other, and their
#: angles, sums of the same steps in another order, differ by a rounding.
SAME_DEG = 1e-9


@dataclass(frozen=True)
class Hinge:
    #: ``α``: the angle between the mirrors.
    angle_deg: float = 60.0
    #: ``θ``: the block's angle from the first mirror, round the hinge.
    block_deg: float = 20.0
    #: ``r``: the block's distance from the hinge.
    block_m: float = 0.20
    #: The eye's angle from the first mirror; it stands at the mirrors' front edges.
    eye_deg: float = 30.0

    def __post_init__(self) -> None:
        if not ANGLE_LEAST_DEG <= self.angle_deg <= ANGLE_MOST_DEG:
            raise ValueError("the mirrors stand between 10° and 180° apart")
        if not 0 < self.block_deg < self.angle_deg:
            raise ValueError("the block stands between the mirrors")
        if not 0 < self.block_m <= MIRROR_M:
            raise ValueError("the block stands in front of the mirrors, no further from the hinge than they reach")
        if not 0 < self.eye_deg < self.angle_deg:
            raise ValueError("the eye looks in between the mirrors' front edges")


@dataclass(frozen=True)
class Image:
    #: How often the light from the block is reflected on its way to the eye.
    reflections: int
    #: Where it stands round the hinge: degrees from the first mirror, anticlockwise, 0 to 360.
    at_deg: float
    x_m: float
    y_m: float
    #: Its place in the unfolded picture, one for each way it is seen: below
    #: 0° past the first mirror, the last reflection in it; above ``α`` past
    #: the second. The image straight behind the hinge, where ``360°/α`` is
    #: whole and even, is seen through both and has two.
    ways_deg: tuple[float, ...]
    #: Turned over, its left its right: an odd number of reflections.
    turned: bool


@dataclass(frozen=True)
class Sight:
    #: The image's place in :func:`images`' list.
    image: int
    reflections: int
    #: The light's way from the eye back to the block: the eye, each
    #: reflection's point, the block.
    xs_m: tuple[float, ...]
    ys_m: tuple[float, ...]
    #: The mirror each reflection is in, from the eye's end: 1 the first, 2 the second.
    mirrors: tuple[int, ...]
    #: The light's way from the block to the eye, m: as long as the straight
    #: line from the eye to the image.
    length_m: float


@dataclass(frozen=True)
class KaleidoscopeFigures:
    #: How many images there are, the block itself not counted.
    images: int
    #: How many of them the eye sees from where it stands.
    seen: int
    #: ``360°/α``: how many times the angle goes into a full turn.
    parts: float
    #: The most reflections any image is seen after.
    most_reflections: int


def parts(angle_deg: float) -> float:
    """``360°/α``."""
    return 360.0 / angle_deg


def whole_parts(angle_deg: float) -> int | None:
    """``360°/α`` where it is whole, else ``None``."""
    m = parts(angle_deg)
    k = round(m)
    return k if abs(m - k) < 1e-9 else None


def copy_deg(angle_deg: float, block_deg: float, j: int) -> float:
    """The block's copy in the ``j``-th copy of the wedge round the hinge,
    unfolded (``j`` below zero past the first mirror, above past the second;
    ``0`` the block itself): ``jα + θ`` for even ``j``, ``(j + 1)α − θ`` for odd,
    each a step of ``2α`` from the block or from its mirror image ``−θ``."""
    if j % 2 == 0:
        return j * angle_deg + block_deg
    return (j + 1) * angle_deg - block_deg


def _there(angle_deg: float, j: int, at: float) -> bool:
    """Whether the copy at ``at`` is an image: less than half a turn past the
    mirror it is seen in. A copy on the edge lies on a mirror's line, behind
    the hinge, and is its own mirror image there, one with a copy inside."""
    if j < 0:
        return at > -180.0 + SAME_DEG
    return at < angle_deg + 180.0 - SAME_DEG


def _around(deg: float) -> float:
    """An angle round the hinge, from 0 to 360."""
    out = deg % 360.0
    return 0.0 if out >= 360.0 - SAME_DEG else out


def _copies(angle_deg: float, block_deg: float) -> list[tuple[int, float]]:
    """Every copy that is an image, as ``(j, unfolded angle)``: the ``j`` from
    the nearest copies outwards, first past the first mirror, then past the
    second."""
    out = []
    for side in (-1, 1):
        j = side
        while True:
            at = copy_deg(angle_deg, block_deg, j)
            if not _there(angle_deg, j, at):
                break
            out.append((j, at))
            j += side
    return out


def _merged(angle_deg: float, block_deg: float) -> list[tuple[int, float, tuple[float, ...]]]:
    """The images as ``(reflections, place round the hinge, ways)``: copies on
    one place round the hinge are one image, with the fewer reflections and
    both ways, sorted by reflections, the first mirror's side first."""
    found: list[tuple[int, float, list[float]]] = []
    for j, at in _copies(angle_deg, block_deg):
        place = _around(at)
        for k, (reflections, there, ways) in enumerate(found):
            gap = abs(place - there)
            if min(gap, 360.0 - gap) < SAME_DEG:
                ways.append(at)
                found[k] = (min(reflections, abs(j)), there, ways)
                break
        else:
            found.append((abs(j), place, [at]))
    order = sorted(range(len(found)), key=lambda k: (found[k][0], found[k][2][0] > 0))
    return [(found[k][0], found[k][1], tuple(found[k][2])) for k in order]


def count(angle_deg: float, block_deg: float) -> int:
    """How many images there are with the mirrors ``α`` apart and the block
    ``θ`` from the first, the block itself not counted."""
    if not ANGLE_LEAST_DEG <= angle_deg <= ANGLE_MOST_DEG:
        raise ValueError("the mirrors stand between 10° and 180° apart")
    if not 0 < block_deg < angle_deg:
        raise ValueError("the block stands between the mirrors")
    return len(_merged(angle_deg, block_deg))


def images(h: Hinge) -> list[Image]:
    """Every image of the block, sorted by its reflections."""
    out = []
    for reflections, at, ways in _merged(h.angle_deg, h.block_deg):
        a = math.radians(at)
        out.append(
            Image(
                reflections=reflections,
                at_deg=at,
                x_m=h.block_m * math.cos(a),
                y_m=h.block_m * math.sin(a),
                ways_deg=ways,
                turned=reflections % 2 == 1,
            )
        )
    return out


def eye_xy(h: Hinge) -> tuple[float, float]:
    """Where the eye stands: at the mirrors' front edges, ``eye_deg`` round."""
    e = math.radians(h.eye_deg)
    return MIRROR_M * math.cos(e), MIRROR_M * math.sin(e)


def _edges(angle_deg: float, way_deg: float) -> list[float]:
    """The copies' edges the straight line from the eye to a copy at
    ``way_deg`` crosses, nearest the eye first: the mirrors' lines and their
    copies, ``0, −α, −2α, …`` past the first mirror, ``α, 2α, …`` past the second."""
    if way_deg < 0:
        out = []
        k = 0
        while -k * angle_deg > way_deg:
            out.append(-k * angle_deg)
            k += 1
        return out
    out = []
    k = 1
    while k * angle_deg < way_deg:
        out.append(k * angle_deg)
        k += 1
    return out


def sight(h: Hinge, index: int) -> Sight | None:
    """How the eye sees the image ``index`` of :func:`images`: the light's way
    folded back into the wedge, or ``None`` when every way goes more than half
    a turn round the hinge from the eye and the eye does not see it. At half a
    turn the line runs through the hinge, every reflection's point on it: the
    image seen in the seam."""
    found = images(h)
    if not 0 <= index < len(found):
        raise ValueError("no such image")
    image = found[index]
    near = [w for w in image.ways_deg if abs(w - h.eye_deg) < 180.0 + SAME_DEG]
    if not near:
        return None
    way = min(near, key=lambda w: abs(w - h.eye_deg))
    ex, ey = eye_xy(h)
    a = math.radians(way)
    # The image where the unfolded picture has it: the same point, a copy
    # being where the block appears to stand.
    ix, iy = h.block_m * math.cos(a), h.block_m * math.sin(a)
    dx, dy = ix - ex, iy - ey
    xs, ys, mirrors = [ex], [ey], []
    for edge in _edges(h.angle_deg, way):
        b = math.radians(edge)
        ux, uy = math.cos(b), math.sin(b)
        # The line meets the edge's ray where its cross product with it is nought.
        t = -(ex * uy - ey * ux) / (dx * uy - dy * ux)
        rho = (ex + t * dx) * ux + (ey + t * dy) * uy
        # The edge is a copy of the first mirror's line for an even count of α, of the second's for an odd.
        steps = round(edge / h.angle_deg)
        mirror = 1 if steps % 2 == 0 else 2
        m = 0.0 if mirror == 1 else math.radians(h.angle_deg)
        xs.append(rho * math.cos(m))
        ys.append(rho * math.sin(m))
        mirrors.append(mirror)
    b = math.radians(h.block_deg)
    xs.append(h.block_m * math.cos(b))
    ys.append(h.block_m * math.sin(b))
    return Sight(
        image=index,
        reflections=image.reflections,
        xs_m=tuple(xs),
        ys_m=tuple(ys),
        mirrors=tuple(mirrors),
        length_m=math.hypot(dx, dy),
    )


def sights(h: Hinge) -> list[Sight]:
    """Every image the eye sees, and the light's way to it."""
    out = []
    for k in range(len(images(h))):
        s = sight(h, k)
        if s is not None:
            out.append(s)
    return out


def changes(angle_deg: float) -> list[float]:
    """Where the count changes as the block goes from the first mirror to the
    second: the block's angles at which a copy reaches the edge of the half
    turn, sorted. At each, the count is the edge's own (one copy fewer than
    beside it, or as many)."""
    if not ANGLE_LEAST_DEG <= angle_deg <= ANGLE_MOST_DEG:
        raise ValueError("the mirrors stand between 10° and 180° apart")
    reach = math.ceil(360.0 / angle_deg) + 2
    found = []
    for j in range(-reach, reach + 1):
        if j == 0:
            continue
        edge = -180.0 if j < 0 else angle_deg + 180.0
        # The copy's angle is jα + θ (j even) or (j + 1)α − θ (j odd): set it on the edge.
        block = edge - j * angle_deg if j % 2 == 0 else (j + 1) * angle_deg - edge
        if SAME_DEG < block < angle_deg - SAME_DEG:
            found.append(block)
    found.sort()
    out: list[float] = []
    for b in found:
        if not out or b - out[-1] > SAME_DEG:
            out.append(b)
    return out


def extremes(angle_deg: float) -> tuple[int, int]:
    """The fewest and the most images the block can have between the mirrors
    ``α`` apart: the count on each stretch between :func:`changes` and at each
    change."""
    edges = changes(angle_deg)
    points = [0.0, *edges, angle_deg]
    places = [(a + b) / 2 for a, b in itertools.pairwise(points)] + edges
    counts = [count(angle_deg, p) for p in places]
    return min(counts), max(counts)


def figures(h: Hinge) -> KaleidoscopeFigures:
    found = images(h)
    return KaleidoscopeFigures(
        images=len(found),
        seen=len(sights(h)),
        parts=parts(h.angle_deg),
        most_reflections=max((i.reflections for i in found), default=0),
    )
