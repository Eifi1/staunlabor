"""The triangle that cannot be, built all the same (the page ``impossible``): three
straight beams, each at right angles to the next, whose two loose ends lie one behind
the other for an eye on one line.

**Why it cannot be.** The tribar (Oscar Reutersvärd 1934; L. S. and R. Penrose, "Impossible
objects: a special type of visual illusion", *Br. J. Psychol.* 49 (1958) 31-33, known here
by its record alone) shows "three straight beams of square cross-section that meet
pairwise at right angles at the vertices of the triangle they form" (Wikipedia, "Penrose
triangle"). Three beams that meet in pairs lie in one plane, and a flat triangle's angles
make 180°, not 270°.

**What can be built** (:func:`scene`). Richard Gregory's object of 1968 is "really just
three struts of conjoined wood" and looks closed "when, and only when, viewed from one
position in space" (The Illusions Index, "Impossible Triangle"). The geometry here is
derived: three edges of a cube of side ``L`` = 1 m, one after another,

    ``P = (0, 0, 0) → (L, 0, 0) → (L, L, 0) → Q = (L, L, L)``,

so the two places that shall look like one corner are the cube's opposite corners, ``√3·L``
apart. An eye on the line through both, the space diagonal ``n = (1, 1, 1)/√3``, sees them
on one spot, and the three beams' pictures close into a triangle of 60° corners (the
isometric view). The third beam's end is cut along the planes ``z = L − s + max(x − L, y − L)``,
which lie along that diagonal: seen from the spot the cut shows edge on, and the first beam
stands before the third as the drawing has it.

**The picture** (:func:`gap_m`, derived). The eye stands ``D`` from the middle ``C`` of
``P`` and ``Q``, in the direction ``u``, at the angle ``θ`` to ``n``: ``cos θ = cos(tilt)·cos(turn)``.
On the plane through ``C`` square to ``u`` a point ``C + r`` is seen at ``r_⊥·D/(D − r·u)``.
``P`` and ``Q`` are ``C ∓ h·n``, ``h = √3·L/2``, so they come apart by

    ``g = 2h·sin θ·D²/(D² − h²·cos²θ)``, from far away ``√3·L·sin θ``,

naught for ``θ = 0`` and, from behind, 180°. ``Q`` is nearer than ``P``, so its beam looks
thicker by ``(D + h)/(D − h)`` on the line: with straight beams the picture is exact only
from far away.

**Which part covers which** (:func:`scene`). The body is cut into four convex blocks held
apart by the planes ``y = s/2``, ``z = s/2`` and ``x = y``. The block on the eye's side of a
plane is drawn after the one behind it, so nothing has to be compared or guessed.

**What it leaves out.** The pupil, the second eye and light and shadow, which all give the
depth away; perspective beams that taper so that the ends match from near by; the closed
and twisted builds other artists have made; and what the brain does with the picture,
which the page tells in words.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

Vec2 = tuple[float, float]
Vec3 = tuple[float, float, float]

RAD = math.pi / 180
DEG = 180 / math.pi
#: A beam's length between the middles of its corners, m; the model's one size.
BEAM_M = 1.0
#: Half the way from the one loose end to the other, m: half a cube's space diagonal.
HALF_M = math.sqrt(3) * BEAM_M / 2
#: The sliders' ends, which the engine keeps too.
TURN_MOST_DEG = 180.0
TILT_MOST_DEG = 45.0
THICK_CM = (6.0, 20.0)
DISTANCE_M = (4.0, 60.0)
#: The two loose ends count as one spot nearer to the line than this.
ON_LINE_DEG = 0.25
#: Halvings to find how far aside the eye may go.
HALVINGS = 60

_R2, _R3, _R6 = math.sqrt(2), math.sqrt(3), math.sqrt(6)
#: The eye's place at the spot, and there the picture's right and up: the triangle stands on its second beam.
SPOT: Vec3 = (1 / _R3, 1 / _R3, 1 / _R3)
RIGHT: Vec3 = (-1 / _R6, 2 / _R6, -1 / _R6)
UP: Vec3 = (-1 / _R2, 0.0, 1 / _R2)
#: The middle between the two loose ends, which the eye looks at.
MIDDLE: Vec3 = (BEAM_M / 2, BEAM_M / 2, BEAM_M / 2)
#: The four corners of the beams' middle lines, from the one loose end to the other.
CORNERS: tuple[Vec3, ...] = ((0.0, 0.0, 0.0), (BEAM_M, 0.0, 0.0), (BEAM_M, BEAM_M, 0.0), (BEAM_M, BEAM_M, BEAM_M))


@dataclass(frozen=True)
class View:
    """The eye, turned to the side and up from the spot, and the beams it looks at."""

    turn_deg: float = 0.0
    tilt_deg: float = 0.0
    thick_cm: float = 12.0
    distance_m: float = 60.0

    def __post_init__(self) -> None:
        bounds = (
            ("turn_deg", -TURN_MOST_DEG, TURN_MOST_DEG),
            ("tilt_deg", -TILT_MOST_DEG, TILT_MOST_DEG),
            ("thick_cm", *THICK_CM),
            ("distance_m", *DISTANCE_M),
        )
        for name, low, high in bounds:
            value = getattr(self, name)
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} is from {low:g} to {high:g}")


@dataclass(frozen=True)
class ImpossibleFigures:
    #: θ, the eye's direction off the line through both ends, degrees.
    off_deg: float
    #: How far apart the two ends look, in the plane through their middle, m.
    gap_m: float
    #: How far apart they are, m.
    apart_m: float
    #: How much thicker the nearer end looks than the farther, a share.
    thicker: float
    #: How far beside the line the eye may stand until the gap is as wide as a beam is thick, m.
    room_m: float
    #: The first real corner's angle in the picture, degrees: 90° in space.
    corner_deg: float


@dataclass(frozen=True)
class Face:
    """One visible face in the picture: which way it looks, its outline and those of its
    sides that are edges of the body, not seams between two blocks."""

    tone: str
    outline: tuple[Vec2, ...]
    edges: tuple[tuple[Vec2, Vec2], ...]


def _dot(a: Vec3, b: Vec3) -> float:
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def _mix(a: float, p: Vec3, b: float, q: Vec3) -> Vec3:
    return (a * p[0] + b * q[0], a * p[1] + b * q[1], a * p[2] + b * q[2])


def frame(view: View) -> tuple[Vec3, Vec3, Vec3]:
    """The picture's right and up, and the way to the eye."""
    turn, tilt = view.turn_deg * RAD, view.tilt_deg * RAD
    level = _mix(math.cos(turn), SPOT, math.sin(turn), RIGHT)
    right = _mix(math.cos(turn), RIGHT, -math.sin(turn), SPOT)
    return right, _mix(math.cos(tilt), UP, -math.sin(tilt), level), _mix(math.cos(tilt), level, math.sin(tilt), UP)


def project(view: View, p: Vec3) -> Vec2:
    """Where a point is seen on the plane through the middle of the two ends, m right and up of it."""
    right, up, eye = frame(view)
    r = _mix(1, p, -1, MIDDLE)
    k = view.distance_m / (view.distance_m - _dot(r, eye))
    return (k * _dot(r, right), k * _dot(r, up))


def off_rad(view: View) -> float:
    """θ, the angle between the way to the eye and the line through both ends."""
    c = math.cos(view.tilt_deg * RAD) * math.cos(view.turn_deg * RAD)
    return math.acos(max(-1.0, min(1.0, c)))


def gap_m(theta: float, distance_m: float) -> float:
    """How far apart the two ends look from ``distance_m`` away, ``theta`` (rad) off their line."""
    along = HALF_M * math.cos(theta)
    return 2 * HALF_M * math.sin(theta) * distance_m**2 / (distance_m**2 - along**2)


def room_m(view: View) -> float:
    """How far beside the line the eye may stand, at its distance, until the gap is a beam's thickness."""
    low, high = 0.0, math.pi / 2
    for _ in range(HALVINGS):
        mid = (low + high) / 2
        low, high = (mid, high) if gap_m(mid, view.distance_m) < view.thick_cm / 100 else (low, mid)
    return view.distance_m * math.sin(low)


def _corner_deg(view: View) -> float:
    a, b, c = (project(view, p) for p in CORNERS[:3])
    one, two = (a[0] - b[0], a[1] - b[1]), (c[0] - b[0], c[1] - b[1])
    return abs(math.atan2(one[0] * two[1] - one[1] * two[0], one[0] * two[0] + one[1] * two[1])) * DEG


def figures(view: View) -> ImpossibleFigures:
    theta = off_rad(view)
    along = abs(HALF_M * math.cos(theta))
    return ImpossibleFigures(
        off_deg=theta * DEG,
        gap_m=gap_m(theta, view.distance_m),
        apart_m=2 * HALF_M,
        thicker=(view.distance_m + along) / (view.distance_m - along) - 1,
        room_m=room_m(view),
        corner_deg=_corner_deg(view),
    )


# ── the beams ────────────────────────────────────────────────────────────────

#: A face in space: its tone, the way it looks, its corners in turn, and for the side from each corner to the
#: next a 1 where it is an edge of the body, a 0 where it is a seam between two blocks.
_Solid = tuple[str, Vec3, tuple[Vec3, ...], str]


def _blocks(t: float) -> tuple[tuple[_Solid, ...], ...]:
    """The body in four convex blocks, ``t`` half a beam's thickness: the first beam with its corner, the
    second with its own, and the third in two halves, parted at ``x = y`` where its cut has its valley."""
    a, b, low = BEAM_M - t, BEAM_M + t, BEAM_M - 3 * t

    def level(z: float) -> tuple[Vec3, ...]:
        return ((-t, -t, z), (b, -t, z), (b, t, z), (a, t, z), (-t, t, z))

    first: tuple[_Solid, ...] = (
        ("x", (-1, 0, 0), ((-t, -t, -t), (-t, t, -t), (-t, t, t), (-t, -t, t)), "1111"),
        ("x", (1, 0, 0), ((b, -t, -t), (b, t, -t), (b, t, t), (b, -t, t)), "1011"),
        ("y", (0, -1, 0), ((-t, -t, -t), (b, -t, -t), (b, -t, t), (-t, -t, t)), "1111"),
        ("y", (0, 1, 0), ((-t, t, -t), (a, t, -t), (b, t, -t), (b, t, t), (a, t, t), (-t, t, t)), "100011"),
        ("z", (0, 0, -1), level(-t), "11011"),
        ("z", (0, 0, 1), level(t), "11011"),
    )
    second: tuple[_Solid, ...] = (
        ("x", (-1, 0, 0), ((a, t, -t), (a, b, -t), (a, b, t), (a, a, t), (a, t, t)), "11011"),
        ("x", (1, 0, 0), ((b, t, -t), (b, b, -t), (b, b, t), (b, a, t), (b, t, t)), "11010"),
        ("y", (0, 1, 0), ((a, b, -t), (b, b, -t), (b, b, t), (a, b, t)), "1101"),
        ("z", (0, 0, -1), ((a, t, -t), (b, t, -t), (b, b, -t), (a, b, -t)), "0111"),
        ("z", (0, 0, 1), ((a, t, t), (b, t, t), (b, a, t), (b, b, t), (a, b, t), (a, a, t)), "010001"),
    )
    third_x: tuple[_Solid, ...] = (
        ("y", (0, -1, 0), ((a, a, t), (b, a, t), (b, a, a), (a, a, low)), "1111"),
        ("x", (1, 0, 0), ((b, a, t), (b, b, t), (b, b, a), (b, a, a)), "0111"),
        ("cut", (-1, 0, 1), ((a, a, low), (b, a, a), (b, b, a)), "111"),
    )
    third_y: tuple[_Solid, ...] = (
        ("y", (0, 1, 0), ((a, b, t), (b, b, t), (b, b, a), (a, b, a)), "0111"),
        ("x", (-1, 0, 0), ((a, a, t), (a, b, t), (a, b, a), (a, a, low)), "0111"),
        ("cut", (0, -1, 1), ((a, a, low), (b, b, a), (a, b, a)), "111"),
    )
    return first, second, third_x, third_y


def scene(view: View) -> list[Face]:
    """The faces the eye sees, the farthest block's first, as they are to be drawn one over the other."""
    t = view.thick_cm / 200
    eye = _mix(1, MIDDLE, view.distance_m, frame(view)[2])
    first, second, third_x, third_y = _blocks(t)
    lower = (first, second) if eye[1] > t else (second, first)
    upper = (third_y, third_x) if eye[0] > eye[1] else (third_x, third_y)
    out = []
    for block in (*lower, *upper) if eye[2] > t else (*upper, *lower):
        for tone, normal, corners, sides in block:
            if _dot(_mix(1, eye, -1, corners[0]), normal) <= 0:
                continue
            seen = tuple(project(view, p) for p in corners)
            pairs = zip(seen, (*seen[1:], seen[0]), sides, strict=True)
            out.append(Face(tone, seen, tuple((p, q) for p, q, edge in pairs if edge == "1")))
    return out
