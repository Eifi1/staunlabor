"""Why a brilliant sparkles (the page ``cutdiamond``): light in the section of a cut stone, how much of it comes back out at the front, how
much is lost through the bottom, and how far its colours part.

**The stone** (:func:`facets`). The section Marcel Tolkowsky drew (*Diamond Design*, 1919; web edition edited by J. Paulsen, 2001): a flat table
53 % as wide as the stone, on each side of it a crown facet sloping at 34.5°, below them two pavilion facets that meet in a point. Their angle is
the reader's; Tolkowsky's is 40° 45'. Without a girdle and with a sharp point, as his. Lengths are in the stone's width.

**A ray** (:func:`trace`). Snell's law bends it into the stone; at every facet it meets from inside, Fresnel's formulas say how much leaves,
separately for the light swinging in the section's plane and across it. Beyond the critical angle ``arcsin(1/n)`` nothing leaves. The section is
convex, so what has left never comes back, and one reflected ray is all there is to follow.

**The light** (:func:`figures`). A lamp far away lights the crown evenly; :data:`PLACES` rays on each lit facet stand for it, each with the light
its share of the facet catches. Counted is only what falls on the crown: the bottom is taken to be in shadow, as in a setting.

**The curve** (:func:`mean_front`) takes lamps of equal strength up to 20° beside the vertical, an assumption: with one lamp the curve has steps,
and with light from every side the cuts differ far less.

**The colours.** The index follows Cauchy's two terms through its value at the sodium line and its spread between Fraunhofer's lines B and G, as
gemology gives it: diamond 2.417 and 0.044, crown glass 1.52 and 0.019 (the spreads Tolkowsky's), cubic zirconia 2.15 and 0.060 (Wikipedia: 2.15
to 2.18, 0.058 to 0.066).

**What it leaves out.** The third dimension: a brilliant has 57 or 58 facets and the light runs round the section; the girdle and a blunted
point; the light the stone swallows; light on the pavilion from outside; where the viewer stands and that his head shades the stone; dirt and
grease on the back, which let light out.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Tolkowsky's section: the table's width as a share of the stone's, the crown's angle.
TABLE = 0.53
CROWN_DEG = 34.5
#: The materials: the index at the sodium line, the spread between the lines B and G.
STONES: dict[str, tuple[float, float]] = {"diamond": (2.417, 0.044), "zirconia": (2.15, 0.060), "glass": (1.52, 0.019)}
#: The sodium line and Fraunhofer's lines B, red, and G, violet, nm.
SODIUM_NM = 589.3
RED_NM = 686.7
VIOLET_NM = 430.8

#: Rays on each lit facet for the shares; a ray is followed until this little of it is left, or for so many hits.
PLACES = 40
LEAST = 1e-4
MOST_HITS = 60
#: Where the marked ray enters the table, in the stone's width from its middle.
MARK_X = -0.05
#: The lamps of the curve, degrees from the vertical; each but the first stands on both sides.
LAMPS_DEG = (0.0, 4.0, 8.0, 12.0, 16.0, 20.0)

PAVILION_DEG = (30.0, 55.0)
LIGHT_DEG = (-50.0, 50.0)


@dataclass(frozen=True)
class Setup:
    """The pavilion's angle to the horizontal; the lamp's from the vertical, to the right positive; what the stone is of."""

    pavilion_deg: float = 40.75
    light_deg: float = 0.0
    stone: str = "diamond"

    def __post_init__(self) -> None:
        for name, value, (least, most) in (
            ("the pavilion's angle", self.pavilion_deg, PAVILION_DEG),
            ("the lamp's angle", self.light_deg, LIGHT_DEG),
        ):
            if not (math.isfinite(value) and least <= value <= most):
                raise ValueError(f"{name} must be {least:g} to {most:g} degrees")
        if self.stone not in STONES:
            raise ValueError(f"the stone must be one of {', '.join(STONES)}")


@dataclass(frozen=True)
class Facet:
    """A side of the section from (x1, y1) to (x2, y2), its outward normal, and that normal's product with any of its points."""

    x1: float
    y1: float
    x2: float
    y2: float
    nx: float
    ny: float
    offset: float


@dataclass(frozen=True)
class Hit:
    """Where the ray meets a facet from inside, at what angle to its normal, and what leaves there: how much, which way (naught if none)."""

    facet: int
    x: float
    y: float
    angle_deg: float
    leaves: float
    out_x: float
    out_y: float


@dataclass(frozen=True)
class Path:
    """One ray of strength 1: where it enters, how much the surface throws back, and its hits."""

    x: float
    y: float
    gloss: float
    hits: list[Hit]


@dataclass(frozen=True)
class CutFigures:
    """The stone's height, % of its width; the critical angle; of the light on the crown the shares that come out at the front, are lost
    through the bottom and never get in; and the marked ray: its first two hits' angles, the hit where most of it leaves (counted from 1),
    whether that is at the front, how much of the ray leaves there, at what angle, and how far apart red and violet are then (None if one of
    them does not leave there)."""

    height_pct: float
    critical_deg: float
    front: float
    bottom: float
    gloss: float
    first_deg: float
    second_deg: float
    exit_hit: int
    exit_front: bool
    exit_share: float
    out_deg: float
    spread_deg: float | None


def index_at(stone: str, nm: float) -> float:
    """``n_D + B·(1/λ² − 1/λ_D²)``, ``B`` from the spread between the lines B and G."""
    n, spread = STONES[stone]
    b = spread / (1 / VIOLET_NM**2 - 1 / RED_NM**2)
    return n + b * (1 / nm**2 - 1 / SODIUM_NM**2)


def facets(pavilion_deg: float) -> list[Facet]:
    """The table, the right and the left crown facet, the right and the left pavilion facet; the girdle's plane is y = 0."""
    crown, pavilion = math.radians(CROWN_DEG), math.radians(pavilion_deg)
    half, up = TABLE / 2, (0.5 - TABLE / 2) * math.tan(crown)
    down = -0.5 * math.tan(pavilion)
    cx, cy, px, py = math.sin(crown), math.cos(crown), math.sin(pavilion), -math.cos(pavilion)
    return [
        Facet(-half, up, half, up, 0.0, 1.0, up),
        Facet(half, up, 0.5, 0.0, cx, cy, 0.5 * cx),
        Facet(-0.5, 0.0, -half, up, -cx, cy, 0.5 * cx),
        Facet(0.0, down, 0.5, 0.0, px, py, 0.5 * px),
        Facet(-0.5, 0.0, 0.0, down, -px, py, 0.5 * px),
    ]


def _surface(ratio: float, cos_in: float) -> tuple[float, float, float]:
    """Fresnel's shares thrown back, across the plane and in it, and the cosine behind the surface; ``ratio`` is the index before it over the
    one behind it."""
    sin_out = ratio * math.sqrt(max(0.0, 1 - cos_in * cos_in))
    if sin_out >= 1:
        return 1.0, 1.0, 0.0
    cos_out = math.sqrt(1 - sin_out * sin_out)
    across = (ratio * cos_in - cos_out) / (ratio * cos_in + cos_out)
    within = (cos_in - ratio * cos_out) / (cos_in + ratio * cos_out)
    return across * across, within * within, cos_out


def _between_deg(ax: float, ay: float, bx: float, by: float) -> float:
    """The angle between two directions; by the arc tangent, which stays exact where they are nearly the same."""
    return math.degrees(math.atan2(abs(ax * by - ay * bx), ax * bx + ay * by))


def trace(sides: list[Facet], light_deg: float, n: float, facet: int, place: float) -> Path:
    """The ray that enters ``facet`` at ``place``, 0 to 1 from its left end."""
    side, tilt = sides[facet], math.radians(light_deg)
    x, y = side.x1 + place * (side.x2 - side.x1), side.y1 + place * (side.y2 - side.y1)
    dx, dy = -math.sin(tilt), -math.cos(tilt)
    cos_in = -(dx * side.nx + dy * side.ny)
    across, within, cos_out = _surface(1 / n, cos_in)
    path_x, path_y, gloss = x, y, (across + within) / 2
    s, p = (1 - across) / 2, (1 - within) / 2
    turn = cos_in / n - cos_out
    dx, dy = dx / n + turn * side.nx, dy / n + turn * side.ny
    hits: list[Hit] = []
    while s + p > LEAST and len(hits) < MOST_HITS:
        way, k = min(
            (max(0.0, (f.offset - x * f.nx - y * f.ny) / (dx * f.nx + dy * f.ny)), i)
            for i, f in enumerate(sides)
            if dx * f.nx + dy * f.ny > 1e-12
        )
        side = sides[k]
        x, y = x + way * dx, y + way * dy
        cos_in, turned = dx * side.nx + dy * side.ny, _between_deg(dx, dy, side.nx, side.ny)
        across, within, cos_out = _surface(n, cos_in)
        leaves = s * (1 - across) + p * (1 - within)
        turn = cos_out - n * cos_in
        out = (n * dx + turn * side.nx, n * dy + turn * side.ny) if leaves > 0 else (0.0, 0.0)
        hits.append(Hit(k, x, y, turned, leaves, *out))
        s, p = s * across, p * within
        dx, dy = dx - 2 * cos_in * side.nx, dy - 2 * cos_in * side.ny
    return Path(path_x, path_y, gloss, hits)


def _shares(sides: list[Facet], light_deg: float, n: float) -> tuple[float, float, float, float]:
    """The light on the crown, in the stone's width, and of it what leaves at the front, through the bottom, and never gets in."""
    tilt = math.radians(light_deg)
    falls = front = bottom = gloss = 0.0
    for k in range(3):
        side = sides[k]
        catches = (
            math.hypot(side.x2 - side.x1, side.y2 - side.y1)
            * (math.sin(tilt) * side.nx + math.cos(tilt) * side.ny)
            / PLACES
        )
        if catches <= 0:
            continue
        for i in range(PLACES):
            path = trace(sides, light_deg, n, k, (i + 0.5) / PLACES)
            falls += catches
            gloss += catches * path.gloss
            front += catches * sum(hit.leaves for hit in path.hits if hit.facet < 3)
            bottom += catches * sum(hit.leaves for hit in path.hits if hit.facet >= 3)
    return falls, front, bottom, gloss


def mean_front(stone: str, pavilion_deg: float) -> float:
    """The share that comes out at the front, all the lamps up to 20° beside the vertical together."""
    sides, n = facets(pavilion_deg), index_at(stone, SODIUM_NM)
    falls = front = 0.0
    for lamp in LAMPS_DEG:
        sent, back, _, _ = _shares(sides, lamp, n)
        both = 2 if lamp else 1
        falls += both * sent
        front += both * back
    return front / falls


def marked(setup: Setup, nm: float) -> Path:
    """The marked ray in one colour."""
    return trace(facets(setup.pavilion_deg), setup.light_deg, index_at(setup.stone, nm), 0, 0.5 + MARK_X / TABLE)


def _spread_deg(setup: Setup, at: int) -> float | None:
    """The angle between the red and the violet part of the marked ray that leave at hit ``at``; None if their ways differ before it."""
    red, violet = (marked(setup, nm).hits[: at + 1] for nm in (RED_NM, VIOLET_NM))
    if [hit.facet for hit in red] != [hit.facet for hit in violet] or not (
        red[-1].leaves > 0 and violet[-1].leaves > 0
    ):
        return None
    return _between_deg(red[-1].out_x, red[-1].out_y, violet[-1].out_x, violet[-1].out_y)


def figures(setup: Setup) -> CutFigures:
    """The page's numbers."""
    sides, n = facets(setup.pavilion_deg), index_at(setup.stone, SODIUM_NM)
    falls, front, bottom, gloss = _shares(sides, setup.light_deg, n)
    ray = marked(setup, SODIUM_NM)
    at = max(range(len(ray.hits)), key=lambda i: ray.hits[i].leaves)
    way = ray.hits[at]
    side = sides[way.facet]
    return CutFigures(
        height_pct=100 * (sides[0].y1 - sides[3].y1),
        critical_deg=math.degrees(math.asin(1 / n)),
        front=front / falls,
        bottom=bottom / falls,
        gloss=gloss / falls,
        first_deg=ray.hits[0].angle_deg,
        second_deg=ray.hits[1].angle_deg,
        exit_hit=at + 1,
        exit_front=way.facet < 3,
        exit_share=way.leaves,
        out_deg=_between_deg(way.out_x, way.out_y, side.nx, side.ny),
        spread_deg=_spread_deg(setup, at),
    )
