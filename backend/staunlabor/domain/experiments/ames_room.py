"""The distorted room (the page ``room``): through a peephole an ordinary
rectangular room, in which a child in one corner looks taller than an adult in
the other.

The exhibit is a room seen with one eye through a peephole in its front wall.
From there it looks rectangular: a straight back wall square on the line of
sight, square windows, a level floor. But its back wall runs away at a slant,
the far corner about twice as far from the peephole as the near one, and its
floor, ceiling and windows are built so that every point of the room lies on
the same line of sight as the matching point of a rectangular room (the Ames
room; Ames, after Helmholtz). The eye cannot tell the two apart: they give one
picture. A person standing in the far corner is farther away than the eye
takes them to be, so they look small; in the near corner, large.

**The model.** A pinhole eye at the peephole, looking straight into the room,
``x`` to the right, ``y`` up (0 at the eye), ``z`` away from the peephole's
wall. The rectangular room the eye believes (:class:`AmesRoom`) is ``W`` wide,
its back wall ``D`` away, ``H`` high, the eye ``e`` above its floor. The real
room is that room with every point ``P`` slid along its line of sight,
``P' = λ·P``, by ``λ = 1/(1 + a·x)`` (:func:`scale`): one projective map that
keeps every line through the eye, so planes stay planes, walls stay walls and
the picture stays the same. ``λ = 1`` on the middle line: the real back wall
crosses the believed one there. The slant ``a`` comes from the ratio ``ρ`` of
the far corner's distance from the peephole to the near corner's,
``a = (2/W)·(ρ − 1)/(ρ + 1)`` (:func:`slant_per_m`), so the far corner (left)
lies ``λ = (ρ + 1)/2`` times as far as the believed one and the near corner
(right) ``(ρ + 1)/(2ρ)`` times. The back wall then runs away at a slant, the
floor drops and the ceiling rises towards the far corner, both tilted
sideways only, and the side walls stay square on the front wall, the left one
longer and taller.

A person ``h`` tall standing at the back wall (:class:`Person`, placed by where
the eye sees them along it) is ``z' = λ·D`` deep in the real room; their
picture on a pane ``f`` before the eye is ``f·h/z'`` tall (central projection,
similar triangles). The eye takes them to stand at the believed back wall,
``D`` away, so it reads them as ``h_s = (f·h/z')·D/f = h/λ`` tall
(:func:`seen`): the height a person at that place in the rectangular room would
need to give the same picture. For two people in the corners the ratio of the
heights they seem to have is their true ratio times ``ρ``. Closed forms
throughout, no time loop.

**What it leaves out.** The second eye and a moving head, which see the true
distances (the peephole is there to stop both), and the eye's focusing, which
differs between the near and the far corner; the lighting, which a real room
keeps even; the pupil, a point here. People as upright lines standing against
the back wall: a real person stands in front of it and has a width, so their
feet are a little nearer. How large people then really seem to an onlooker,
which also depends on how well the onlooker knows them: the model gives the
picture and the height the rectangular room makes of it.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The pane the picture is drawn on, m before the eye: picture sizes scale with
#: it, the heights read off the picture do not.
PANE_M = 1.0
#: The floor's square tiles in the rectangular room, m.
TILE_M = 0.5
#: The back wall's two square windows in the rectangular room: their middles a
#: quarter of the width either side of the middle line, their side this share
#: of the width, halfway up the wall.
WINDOW_SHARE = 0.225
#: How far into the wall's width each window's middle stands, as a share of it.
WINDOW_AT = 0.25

Vec = tuple[float, float, float]


@dataclass(frozen=True)
class AmesRoom:
    #: The rectangular room the eye sees: its width, m.
    width_m: float = 4.0
    #: From the peephole's wall to its back wall, m.
    depth_m: float = 3.0
    #: Floor to ceiling, m.
    height_m: float = 3.0
    #: The peephole above its floor, m.
    eye_m: float = 1.5
    #: The far corner's distance from the peephole over the near corner's: 1 is
    #: a rectangular room.
    ratio: float = 2.0

    def __post_init__(self) -> None:
        if not 2 <= self.width_m <= 8:
            raise ValueError("the room is 2 to 8 m wide")
        if not 1.5 <= self.depth_m <= 8:
            raise ValueError("the back wall is 1.5 to 8 m from the peephole")
        if not 2 <= self.height_m <= 5:
            raise ValueError("the room is 2 to 5 m high")
        if not 0 < self.eye_m < self.height_m:
            raise ValueError("the peephole is above the floor and below the ceiling")
        if not 1 <= self.ratio <= 4:
            raise ValueError("the far corner is once to four times as far from the peephole as the near one")


@dataclass(frozen=True)
class Person:
    #: Where along the back wall the eye sees them: sideways from the middle
    #: line, m; ``−W/2`` the far corner (left), ``W/2`` the near one (right).
    along_m: float
    #: How tall they are, m.
    height_m: float


#: The page's two people: an adult in the far corner, a child in the near one.
ADULT = Person(along_m=-2.0, height_m=1.80)
CHILD = Person(along_m=2.0, height_m=1.20)


def slant_per_m(room: AmesRoom) -> float:
    """``a = (2/W)·(ρ − 1)/(ρ + 1)``: with ``λ = 1/(1 + a·x)`` the far corner
    (``x = −W/2``) lies ``ρ`` times as far along its line of sight as the near
    one (``x = W/2``), the two the same distance from the eye in the
    rectangular room."""
    return 2 / room.width_m * (room.ratio - 1) / (room.ratio + 1)


def scale(room: AmesRoom, x_m: float) -> float:
    """``λ = 1/(1 + a·x)``: how far along its line of sight the real room's
    point lies, as a multiple of the rectangular room's, for a point ``x_m``
    sideways of the middle line in the rectangular room."""
    if abs(x_m) > room.width_m / 2 + 1e-9:
        raise ValueError("the point is outside the room")
    return 1 / (1 + slant_per_m(room) * x_m)


def real_point(room: AmesRoom, point: Vec) -> Vec:
    """The real room's point on the line of sight through ``point`` of the
    rectangular room: ``P' = λ·P``, the eye at the origin."""
    k = scale(room, point[0])
    return (k * point[0], k * point[1], k * point[2])


def picture(point: Vec) -> tuple[float, float]:
    """Where ``point`` lands on the pane ``f`` before the eye: ``(f·x/z, f·y/z)``,
    central projection."""
    if point[2] <= 0:
        raise ValueError("the point is not in front of the eye")
    return PANE_M * point[0] / point[2], PANE_M * point[1] / point[2]


def windows(room: AmesRoom) -> tuple[tuple[float, float, float, float], ...]:
    """The back wall's windows in the rectangular room: each its left and right
    side sideways from the middle line and its sill and top above the floor, m;
    squares, halfway up the wall."""
    side = WINDOW_SHARE * room.width_m
    sill = (room.height_m - side) / 2
    return tuple(
        (middle - side / 2, middle + side / 2, sill, sill + side)
        for middle in (-WINDOW_AT * room.width_m, WINDOW_AT * room.width_m)
    )


@dataclass(frozen=True)
class Corner:
    """One corner of the room, seen from above, as the eye takes it and as it is."""

    #: In the rectangular room: sideways and away from the peephole's wall, m.
    x_m: float
    z_m: float
    #: In the real room, m.
    real_x_m: float
    real_z_m: float
    #: The real floor and ceiling there, from the eye's height, m (the floor below, negative).
    floor_m: float
    ceiling_m: float
    #: From the peephole, seen from above, m.
    distance_m: float


def corners(room: AmesRoom) -> tuple[Corner, Corner, Corner, Corner]:
    """The front left, the back left (the far corner), the back right (the near
    corner) and the front right corner: each slid along its line of sight."""
    half = room.width_m / 2
    out = []
    for x, z in ((-half, 0.0), (-half, room.depth_m), (half, room.depth_m), (half, 0.0)):
        k = scale(room, x)
        out.append(
            Corner(
                x_m=x,
                z_m=z,
                real_x_m=k * x,
                real_z_m=k * z,
                floor_m=-k * room.eye_m,
                ceiling_m=k * (room.height_m - room.eye_m),
                distance_m=k * math.hypot(x, z),
            )
        )
    return out[0], out[1], out[2], out[3]


@dataclass(frozen=True)
class Seen:
    """A person at the back wall: where they really stand, their picture, and
    how tall the rectangular room makes them."""

    #: Where they stand, seen from above, m; and the real floor there, from the eye's height.
    x_m: float
    z_m: float
    floor_m: float
    #: From the peephole, seen from above, m.
    distance_m: float
    #: ``λ``: how many times as far as the eye takes them to be.
    scale: float
    #: Their picture on the pane: its place sideways, their feet and their head, m.
    u_m: float
    feet_m: float
    head_m: float
    #: The picture's height, ``f·h/z'``, m.
    picture_m: float
    #: The height a person at the rectangular room's back wall would need for
    #: the same picture: the height the eye sees, m.
    apparent_m: float
    #: From their head to the real ceiling, m.
    headroom_m: float


def seen(room: AmesRoom, person: Person) -> Seen:
    """``person`` at the back wall: their feet on the real floor where the eye
    sees them, slid along that line of sight; their picture by central
    projection; read against the rectangular room's back wall, ``D`` away."""
    if person.height_m <= 0:
        raise ValueError("a person has a height")
    k = scale(room, person.along_m)
    x, z = k * person.along_m, k * room.depth_m
    floor = -k * room.eye_m
    headroom = k * (room.height_m - room.eye_m) - (floor + person.height_m)
    if headroom < 0:
        raise ValueError("the person does not fit under the ceiling there")
    u, feet = picture((x, floor, z))
    _, head = picture((x, floor + person.height_m, z))
    return Seen(
        x_m=x,
        z_m=z,
        floor_m=floor,
        distance_m=math.hypot(x, z),
        scale=k,
        u_m=u,
        feet_m=feet,
        head_m=head,
        picture_m=head - feet,
        apparent_m=(head - feet) * room.depth_m / PANE_M,
        headroom_m=headroom,
    )


@dataclass(frozen=True)
class RoomFigures:
    #: ``a``, 1/m.
    slant_per_m: float
    #: ``λ`` at the far corner and at the near corner.
    far_scale: float
    near_scale: float
    #: The far and the near corner from the peephole, seen from above, m.
    far_distance_m: float
    near_distance_m: float
    #: The back wall's slant from square on the line of sight, degrees.
    wall_deg: float
    #: How steeply the floor drops and the ceiling rises towards the far
    #: corner, sideways, degrees.
    floor_deg: float
    ceiling_deg: float
    #: Floor to ceiling in the far corner and in the near corner, m.
    far_height_m: float
    near_height_m: float


def figures(room: AmesRoom) -> RoomFigures:
    """The real room, from its corners: the real floor ``y' = −e·(1 − a·x')``
    and ceiling ``y' = (H − e)·(1 − a·x')`` are planes tilted sideways only."""
    _, far, near, _ = corners(room)
    a = slant_per_m(room)
    return RoomFigures(
        slant_per_m=a,
        far_scale=scale(room, far.x_m),
        near_scale=scale(room, near.x_m),
        far_distance_m=far.distance_m,
        near_distance_m=near.distance_m,
        wall_deg=math.degrees(math.atan2(far.real_z_m - near.real_z_m, near.real_x_m - far.real_x_m)),
        floor_deg=math.degrees(math.atan(a * room.eye_m)),
        ceiling_deg=math.degrees(math.atan(a * (room.height_m - room.eye_m))),
        far_height_m=far.ceiling_m - far.floor_m,
        near_height_m=near.ceiling_m - near.floor_m,
    )
