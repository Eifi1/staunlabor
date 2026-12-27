"""The spy hole in a door (the page ``doorviewer``): a telescope the wrong way round.

Outside sits a strongly hollow lens, inside a weakly bulging one, the foci of both in one place:
Galilei's telescope, turned round. Seen from the inside everything shrinks some five times, and so
the whole hallway fits into a small round picture; seen from the outside the same lenses enlarge a
patch of the room a few centimetres wide.

**The lenses** (:data:`BUILDS`) are the two of T. Hayashi and T. Nakahara's patent (US 4,082,434,
1978): radii, thicknesses, openings and the glass (1.51633) as printed, the front group two hollow
lenses in contact. The patent says that the eyepiece stands where its focus "substantially
coincides" with the front group's; the engine puts it there exactly (:func:`_build`), 19.9 mm from
the front lens where the patent has 19.4 ± 1.0, and 20.9 mm where it has 19 ± 1 in the second. The
patent also gives the eyepiece a focal length of 17.2 mm, which its own radii and glass do not have
(24.3 mm, the lens equation); the radii are kept. Its description once calls the front lens's outer face
"concave"; its other passages and its claims have "convex", as here. The third lens-less build is the bare hole, a tube
as long as the first viewer and as wide as its eyepiece.

**The rays** (:func:`sight`). A line of sight starts in the middle of the eye's pupil and is
followed forwards through every surface: the spheres met exactly, Snell's law in full, no small
angles. It ends where it misses a lens's opening or is totally reflected. The steepest that gets
through (:func:`edge_deg`, a bisection) is the edge of the picture. For an eye close to the glass that
edge is total reflection at the second lens's hollow: from the other side, light that grazes it; from some
2.5 cm on a lens's opening cuts the view sooner. So
nearly half the space before the door is let in, as under water in Snell's window.

**From the outside** the middle of the pupil alone would tell too little: its few lines of sight cross in
the room. So there every line from any height of a pupil 4 mm wide is followed (:func:`_patch`, a
grid), and what they reach 3 m behind the door is the patch, good to a few per cent.

**What it leaves out.** Colour fringes, the light lost at each surface (all of it at the very edge),
from the inside the width of the pupil (its rim sees a little past the edge given here), lines of
sight off the plane through the axis, and how sharp the picture is off the middle. That the foci
coincide exactly, the pupil's 4 mm, how far away people stand and what they look like are the page's own.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The patent's glass, and air.
GLASS = 1.51633
AIR = 1.0
BUILDS = ("wide", "slim", "hole")
SIDES = ("inside", "outside")
#: The bounds: the eye before the glass, mm; the visitor beside the door and before it, m.
EYE_MM = (10.0, 100.0)
ASIDE_M = (0.0, 3.0)
AWAY_M = (0.3, 2.0)
#: Whom the eye looks at straight ahead: a visitor so far before the door, someone so far behind it, m.
VISITOR_M = 1.0
ROOM_M = 3.0
#: No line of sight is steeper than this, degrees; the bisections' steps.
STEEPEST_DEG = 60.0
HALVINGS = 50
#: The pupil by day, mm across; the grid of the patch: heights in half a pupil, aims across half a front glass.
PUPIL_MM = 4.0
PUPIL_STEPS = 5
AIM_STEPS = 200


@dataclass(frozen=True)
class Shape:
    """A viewer's lenses as the patent prints them, mm: radii, thicknesses, the hollows' depths, half openings."""

    front_r: float
    front_thick: float
    front_half: float
    hollow_r: float
    hollow_deep: float
    second_r: float
    second_deep: float
    second_thick: float
    second_half: float
    eyepiece_r: float
    eyepiece_thick: float
    eyepiece_half: float


SHAPES = {
    "wide": Shape(25.0, 4.3, 10.0, 4.5, 3.0, 6.0, 1.5, 2.5, 5.5, 24.8, 1.8, 4.8),
    "slim": Shape(25.0, 3.6, 7.5, 4.5, 3.0, 4.5, 1.5, 2.0, 4.8, 25.0, 1.8, 3.35),
}


@dataclass(frozen=True)
class Surface:
    """One surface on the axis: where, its radius (its middle at ``at + r``; None is flat), the
    refractive index before and behind it, and how far from the axis it lets light through, mm."""

    at: float
    r: float | None
    before: float
    behind: float
    half: float


@dataclass(frozen=True)
class Look:
    #: "wide" and "slim", the patent's two viewers, or "hole", none at all.
    build: str = "wide"
    #: Which side of the door the eye is on.
    side: str = "inside"
    #: From the pupil to the nearest glass, mm.
    eye_mm: float = 15.0
    #: The visitor: so far beside the spy hole and so far before the door, m.
    aside_m: float = 1.2
    away_m: float = 0.6

    def __post_init__(self) -> None:
        if self.build not in BUILDS:
            raise ValueError("the door has a wide viewer, a slim one or a hole")
        if self.side not in SIDES:
            raise ValueError("the eye is inside or outside")
        if not (math.isfinite(self.eye_mm) and EYE_MM[0] <= self.eye_mm <= EYE_MM[1]):
            raise ValueError("the eye is 10 to 100 mm from the glass")
        if not (math.isfinite(self.aside_m) and ASIDE_M[0] <= self.aside_m <= ASIDE_M[1]):
            raise ValueError("the visitor stands 0 to 3 m beside the door")
        if not (math.isfinite(self.away_m) and AWAY_M[0] <= self.away_m <= AWAY_M[1]):
            raise ValueError("the visitor stands 0.3 to 2 m before the door")


def _opening(r: float, deep: float) -> float:
    """How wide a hollow of radius ``r`` and depth ``deep`` opens, half of it."""
    return math.sqrt(r * r - (r - deep) ** 2)


def _paraxial(surfaces: tuple[Surface, ...], y: float, u: float) -> tuple[float, float]:
    """A ray close to the axis: its height at the last surface and its slope behind it."""
    at = surfaces[0].at
    for s in surfaces:
        y += u * (s.at - at)
        at = s.at
        bend = 0.0 if s.r is None else (s.behind - s.before) / s.r * y
        u = (s.before * u - bend) / s.behind
    return y, u


@dataclass(frozen=True)
class Build:
    """A viewer put together: its surfaces from the outside in, both focal lengths (None for the hole),
    from the front lens's back to the eyepiece's middle, and the whole length, mm."""

    surfaces: tuple[Surface, ...]
    front_f: float | None
    back_f: float | None
    apart_mm: float | None
    length_mm: float


def _build(kind: str) -> Build:
    """The viewer ``kind``: the eyepiece where its focus and the front group's coincide."""
    if kind == "hole":
        whole = _build("wide").length_mm
        half = SHAPES["wide"].eyepiece_half
        ends = (Surface(0.0, None, AIR, AIR, half), Surface(whole, None, AIR, AIR, half))
        return Build(ends, None, None, None, whole)
    p = SHAPES[kind]
    front = (
        Surface(0.0, p.front_r, AIR, GLASS, p.front_half),
        Surface(p.front_thick - p.hollow_deep, p.hollow_r, GLASS, AIR, _opening(p.hollow_r, p.hollow_deep)),
        Surface(p.front_thick + p.second_deep, -p.second_r, AIR, GLASS, _opening(p.second_r, p.second_deep)),
        Surface(p.front_thick + p.second_thick, None, GLASS, AIR, p.second_half),
    )
    y, u = _paraxial(front, 1.0, 0.0)
    focus = front[-1].at - y / u
    back_y, back_u = _paraxial(_eyepiece(p, 0.0), 1.0, 0.0)
    # The eyepiece is the same from both sides: its focus lies as far before it as behind.
    first = focus - back_y / back_u
    return Build(
        (*front, *_eyepiece(p, first)),
        -1 / u,
        -1 / back_u,
        first + p.eyepiece_thick / 2 - p.front_thick,
        first + p.eyepiece_thick,
    )


def _eyepiece(p: Shape, first: float) -> tuple[Surface, Surface]:
    return (
        Surface(first, p.eyepiece_r, AIR, GLASS, p.eyepiece_half),
        Surface(first + p.eyepiece_thick, -p.eyepiece_r, GLASS, AIR, p.eyepiece_half),
    )


def _seen_from(build: Build, side: str) -> tuple[Surface, ...]:
    """The surfaces in the order a line of sight meets them, counted from the glass nearest the eye."""
    if side == "outside":
        return build.surfaces
    return tuple(
        Surface(build.length_mm - s.at, None if s.r is None else -s.r, s.behind, s.before, s.half)
        for s in reversed(build.surfaces)
    )


@dataclass(frozen=True)
class Sight:
    """A line of sight: where it meets each surface (mm from the nearest glass, mm from the axis), its
    direction behind the last (degrees from the axis), and whether it gets through at all."""

    points: tuple[tuple[float, float], ...]
    leaving_deg: float
    through: bool


def _meet(s: Surface, x: float, y: float, dx: float, dy: float) -> tuple[float, float, float, float] | None:
    """Where the line meets ``s`` and the surface's normal there, against the line; None past the sphere."""
    if s.r is None:
        way = (s.at - x) / dx
        return x + way * dx, y + way * dy, -1.0, 0.0
    middle = s.at + s.r
    along = (x - middle) * dx + y * dy
    rest = along * along - ((x - middle) ** 2 + y * y - s.r * s.r)
    if rest < 0:
        return None
    # Of the sphere's two sides the one at the surface: the near one if it bulges towards the eye.
    way = -along - math.copysign(math.sqrt(rest), s.r)
    x, y = x + way * dx, y + way * dy
    return x, y, (x - middle) / s.r, y / s.r


def _follow(surfaces: tuple[Surface, ...], eye_mm: float, angle_deg: float, height_mm: float = 0.0) -> Sight:
    """A line of sight from ``height_mm`` over the pupil's middle, through every surface."""
    x, y = -eye_mm, height_mm
    dx, dy = math.cos(math.radians(angle_deg)), math.sin(math.radians(angle_deg))
    points = [(x, y)]
    for s in surfaces:
        met = _meet(s, x, y, dx, dy)
        if met is None:
            return Sight(tuple(points), 0.0, False)
        x, y, nx, ny = met
        points.append((x, y))
        share = s.before / s.behind
        facing = -(dx * nx + dy * ny)
        left = 1 - share * share * (1 - facing * facing)
        if abs(y) > s.half or left < 0:
            return Sight(tuple(points), 0.0, False)
        turn = share * facing - math.sqrt(left)
        dx, dy = share * dx + turn * nx, share * dy + turn * ny
    return Sight(tuple(points), math.degrees(math.atan2(dy, dx)), True)


def sight(look: Look, angle_deg: float) -> Sight:
    """The line of sight that leaves the pupil at ``angle_deg`` from the axis."""
    if not (math.isfinite(angle_deg) and abs(angle_deg) <= STEEPEST_DEG):
        raise ValueError("a line of sight leaves the eye at 60 degrees at most")
    return _follow(_seen_from(_build(look.build), look.side), look.eye_mm, angle_deg)


def _edge(surfaces: tuple[Surface, ...], eye_mm: float) -> float:
    """The steepest line of sight that gets through, degrees from the axis."""
    low, high = 0.0, STEEPEST_DEG
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if _follow(surfaces, eye_mm, middle).through:
            low = middle
        else:
            high = middle
    return low


def _place(surfaces: tuple[Surface, ...], eye_mm: float, edge: float, angle_deg: float) -> float | None:
    """Where in the picture something at ``angle_deg`` outside is seen, degrees from its middle; None outside it."""
    if _follow(surfaces, eye_mm, edge).leaving_deg < angle_deg:
        return None
    low, high = 0.0, edge
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if _follow(surfaces, eye_mm, middle).leaving_deg < angle_deg:
            low = middle
        else:
            high = middle
    return high


def _patch(surfaces: tuple[Surface, ...], eye_mm: float) -> float:
    """How wide a patch, ``ROOM_M`` behind the last surface, sends any light into the pupil, m. The lower half of
    the pupil is enough: the upper sees the same, mirrored."""
    widest = 0.0
    for step in range(PUPIL_STEPS + 1):
        height = -PUPIL_MM / 2 * step / PUPIL_STEPS
        for aim in range(-AIM_STEPS, AIM_STEPS + 1):
            at = surfaces[0].half * aim / AIM_STEPS
            line = _follow(surfaces, eye_mm, math.degrees(math.atan2(at - height, eye_mm)), height)
            if line.through:
                far = line.points[-1][1] + 1000 * ROOM_M * math.tan(math.radians(line.leaving_deg))
                widest = max(widest, abs(far))
    return 2 * widest / 1000


@dataclass(frozen=True)
class DoorviewerFigures:
    #: Both focal lengths, mm, the front group's below naught; from the front lens's back to the eyepiece's middle.
    front_f_mm: float | None
    back_f_mm: float | None
    apart_mm: float | None
    #: From the first glass to the last, or the hole's length.
    length_mm: float
    #: How many times smaller the hallway looks from the inside, in the picture's middle.
    shrink: float
    #: The picture the eye gets, from edge to edge, degrees.
    picture_deg: float
    #: From the inside: how much of the hallway is in it, degrees; from the outside: how wide a patch of the room, m.
    field_deg: float | None
    patch_m: float | None
    #: How far off the picture of someone straight ahead stands, m: 1 m before the door, or 3 m behind it.
    focus_m: float
    #: The visitor's direction, and where in the picture he is, degrees; None where he is not in it.
    visitor_deg: float
    visitor_at_deg: float | None


def figures(look: Look) -> DoorviewerFigures:
    """The page's numbers for ``look``."""
    build = _build(look.build)
    surfaces = _seen_from(build, look.side)
    edge = _edge(surfaces, look.eye_mm)
    inside = look.side == "inside"
    # A point on the axis, backwards through the lenses: where its light seems to come from.
    away = 1000 * (VISITOR_M if inside else ROOM_M)
    back = _seen_from(build, "outside" if inside else "inside")
    y, u = _paraxial(back, away, 1.0)
    visitor = math.degrees(math.atan2(look.aside_m, look.away_m))
    return DoorviewerFigures(
        front_f_mm=build.front_f,
        back_f_mm=build.back_f,
        apart_mm=build.apart_mm,
        length_mm=build.length_mm,
        shrink=1.0 if build.front_f is None or build.back_f is None else -build.back_f / build.front_f,
        picture_deg=2 * edge,
        field_deg=2 * sight(look, edge).leaving_deg if inside else None,
        patch_m=None if inside else _patch(surfaces, look.eye_mm),
        focus_m=(look.eye_mm + y / u) / 1000,
        visitor_deg=visitor,
        visitor_at_deg=_place(surfaces, look.eye_mm, edge, visitor) if inside else None,
    )
