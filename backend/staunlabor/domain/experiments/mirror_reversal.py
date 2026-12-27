"""What a mirror swaps: front and back, not left and right (the page ``mirrorswap``).

You stand before a mirror, your right arm held out. Directions are written as ``(x, y, z)``: ``x`` to your right, ``y`` up,
``z`` the way you look. At first your hand points along ``x``, your head along ``y``, your nose along ``z``.

**One mirror** turns round the one direction at right angles to it and leaves the other two (Wikipedia, "Mirror image": "the
image of this point … has coordinates (−x, y, z)", for a mirror in the y, z plane). With ``n`` that direction, one long, a
vector ``v`` becomes ``v − 2(v·n)n`` (Wikipedia, "Reflection (mathematics)"). The mirror on the wall in front has ``n`` along
``z``, the one on the floor along ``y``, the one at your side along ``x``.

**Two mirrors at a right angle** reflect one after the other; together that is a rotation by twice the angle between them,
half a turn round their joint. The joint can be turned by ``joint_deg`` from upright (0) to level (90).

**Taking the image's place.** To say what is swapped you compare the image with yourself as you would stand there: walked
round (a turn about the upright axis) or gone over head first (a turn about the axis from side to side). ``figures`` turns
you by ``angle_deg`` and gives the angles between your head, nose and hand and those of the image.

**The direction left over** (derived). ``A = M·Rᵀ`` takes the turned you to the image. For one mirror ``det A = −1`` whatever
the turn, so ``A`` has the eigenvalue −1: some direction always comes out reversed. Its projector is
``(A² − 2cosθ·A + 1)/(2 + 2cosθ)`` with ``cosθ = (tr A + 1)/2``. Before the wall mirror it moves away from the line of sight by
half the angle you have turned by.

**What it leaves out.** Light and its rays, the glass, the images that each single mirror of a pair shows beside the joint,
where the image stands, and the mind: why people speak of left and right is disputed among psychologists (Takano and
Tanaka 2007, doi:10.1080/17470210601137102). No time loop: matrices in closed form.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

Mirror = Literal["wall", "floor", "side", "corner"]
Turn = Literal["round", "over"]
Vector = tuple[float, float, float]
Matrix = tuple[Vector, Vector, Vector]

#: What the page's sliders reach, degrees: the joint of the two mirrors from upright to level, and how far you have turned.
JOINT_DEG = (0.0, 90.0)
ANGLE_DEG = (0.0, 180.0)

#: Where single mirrors reverse: the direction at right angles to them.
_NORMALS: dict[str, Vector] = {"wall": (0.0, 0.0, 1.0), "floor": (0.0, 1.0, 0.0), "side": (1.0, 0.0, 0.0)}


@dataclass(frozen=True)
class Pose:
    mirror: Mirror = "wall"
    joint_deg: float = 0.0
    turn: Turn = "round"
    angle_deg: float = 0.0

    def __post_init__(self) -> None:
        if self.mirror not in ("wall", "floor", "side", "corner"):
            raise ValueError("the mirror is on the wall, on the floor, at the side or a corner of two")
        if self.turn not in ("round", "over"):
            raise ValueError("you walk round or go over")
        for value, (low, high), says in (
            (self.joint_deg, JOINT_DEG, "the joint is 0 to 90 degrees from upright"),
            (self.angle_deg, ANGLE_DEG, "you turn by 0 to 180 degrees"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(says)


def _dot(a: Vector, b: Vector) -> float:
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def _cross(a: Vector, b: Vector) -> Vector:
    return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])


def _columns(m: Matrix) -> Matrix:
    """The columns of ``m``: where the hand, the head and the nose point."""
    return (
        (m[0][0], m[1][0], m[2][0]),
        (m[0][1], m[1][1], m[2][1]),
        (m[0][2], m[1][2], m[2][2]),
    )


def _times(a: Matrix, b: Matrix) -> Matrix:
    c = _columns(b)
    return (
        (_dot(a[0], c[0]), _dot(a[0], c[1]), _dot(a[0], c[2])),
        (_dot(a[1], c[0]), _dot(a[1], c[1]), _dot(a[1], c[2])),
        (_dot(a[2], c[0]), _dot(a[2], c[1]), _dot(a[2], c[2])),
    )


def _reflection(n: Vector) -> Matrix:
    """``v − 2(v·n)n`` as a matrix, for ``n`` one long."""
    x, y, z = n
    return (
        (1 - 2 * x * x, -2 * x * y, -2 * x * z),
        (-2 * y * x, 1 - 2 * y * y, -2 * y * z),
        (-2 * z * x, -2 * z * y, 1 - 2 * z * z),
    )


def _image(pose: Pose) -> Matrix:
    """What the mirror, or the two of them, makes of every direction."""
    if pose.mirror != "corner":
        return _reflection(_NORMALS[pose.mirror])
    # The two mirrors stand 45 degrees either side of the line of sight, their joint across it.
    joint = math.radians(pose.joint_deg)
    half = math.sqrt(0.5)
    across, up = half * math.cos(joint), -half * math.sin(joint)
    return _times(_reflection((-across, -up, half)), _reflection((across, up, half)))


def _turned(pose: Pose) -> Matrix:
    c, s = math.cos(math.radians(pose.angle_deg)), math.sin(math.radians(pose.angle_deg))
    if pose.turn == "round":
        return ((c, 0.0, s), (0.0, 1.0, 0.0), (-s, 0.0, c))
    return ((1.0, 0.0, 0.0), (0.0, c, s), (0.0, -s, c))


def _between_deg(a: Vector, b: Vector) -> float:
    """The angle between two directions; by the arc tangent, which stays exact at 0 and 180 degrees."""
    across = _cross(a, b)
    return math.degrees(math.atan2(math.sqrt(_dot(across, across)), _dot(a, b)))


def _reversed_line(a: Matrix) -> Vector | None:
    """The one direction ``a`` turns round, its first component that is not naught positive; None if ``a`` keeps the hands
    apart or turns round every direction."""
    if _dot(a[0], _cross(a[1], a[2])) > 0:
        return None
    cosine = (a[0][0] + a[1][1] + a[2][2] + 1) / 2
    if 1 + cosine < 1e-9:
        return None
    square = _times(a, a)
    # A row of the projector on that direction: the longest one.
    rows: list[Vector] = []
    for i in range(3):
        x, y, z = (square[i][j] - 2 * cosine * a[i][j] + (1.0 if i == j else 0.0) for j in range(3))
        rows.append((x, y, z))
    row = max(rows, key=lambda r: _dot(r, r))
    long = math.sqrt(_dot(row, row))
    if next(value for value in row if abs(value) > 1e-9 * long) < 0:
        long = -long
    return (row[0] / long, row[1] / long, row[2] / long)


@dataclass(frozen=True)
class PoseFigures:
    #: Where the image's hand, head and nose point: the matrix's columns. And yours, turned.
    image: Matrix
    turned: Matrix
    #: The angles between yours and the image's, degrees: 0 is the same way, 180 the opposite one.
    head_deg: float
    nose_deg: float
    hand_deg: float
    #: −1 if the image's right hand has become a left one, +1 if it is a right one still.
    determinant: float
    #: The one direction in which the image is you turned round, and its angle from the line of sight, degrees; None where the
    #: image is not reversed, or reversed in every direction.
    swapped: Vector | None
    sight_deg: float | None


def figures(pose: Pose) -> PoseFigures:
    """The page's numbers for ``pose``."""
    image, turned = _image(pose), _turned(pose)
    seen, own = _columns(image), _columns(turned)
    # A rotation's inverse is its columns written as rows.
    swapped = _reversed_line(_times(image, own))
    sight = None if swapped is None else math.degrees(math.atan2(math.hypot(swapped[0], swapped[1]), abs(swapped[2])))
    return PoseFigures(
        image=image,
        turned=turned,
        head_deg=_between_deg(seen[1], own[1]),
        nose_deg=_between_deg(seen[2], own[2]),
        hand_deg=_between_deg(seen[0], own[0]),
        determinant=_dot(image[0], _cross(image[1], image[2])),
        swapped=swapped,
        sight_deg=sight,
    )
