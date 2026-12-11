"""The distorted room, checked: the picture of a person in the far corner by
central projection, the 30 mm disc that needs 60 mm in a corner twice as far
away, the child who seems taller than the adult, every point of the real room
on the line of sight of the rectangular room's, and the back wall's slant.

What is measured is what the page computes through its port
(``simulate/room.ts``): a person's picture and the height read off it,
:func:`seen`; the real room's points, :func:`real_point`; the back wall's
slant, :func:`figures`. The expected values are the sources' statements, or
worked here by hand from them and from the room's build (the far corner ``ρ``
times as far along its line of sight as the near one, the straight back wall
crossing the rectangular room's on the middle line), never through the
engine's ``λ = 1/(1 + a·x)``.

The sources were fetched on 2026-12-10: Wikipedia's articles from their
wikitext, the Exploratorium's exhibit page, the blog post that reports
Gehringer & Engel's measurement, and Ittelson's book as archive.org's text of
the scan.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import ames_room as engine

_PINHOLE = Source(
    cite="Wikipedia, “Pinhole camera model”, §Formulation and §Rotated image and the virtual image plane",
    url="https://en.wikipedia.org/wiki/Pinhole_camera_model",
    quote="the relative size of projected objects depends on their distance to the focal point … In both cases, the "
    "resulting mapping from 3D coordinates to 2D image coordinates is given by the expression above, but without the "
    "negation, thus (y_1, y_2) = (f / x_3) (x_1, x_2)",
)
_AMES_ROOM = Source(
    cite="Wikipedia, “Ames room”, §Usage and effect",
    url="https://en.wikipedia.org/wiki/Ames_room",
    quote="An Ames room is viewed with one eye through a peephole. … The observer will see that an adult standing in "
    "one corner of the room along the back wall appears to be a giant, while another adult standing in the other "
    "corner along the back wall appears to be a dwarf.",
)
_SAME_IMAGE = Source(
    cite="Wikipedia, “Ames room”, §Explanation",
    url="https://en.wikipedia.org/wiki/Ames_room",
    quote="The geometry of the room is carefully designed, using perspective, so that, from the peephole, the image "
    "projected onto the retina of the observer's eye is the same as that of an ordinary room.",
)
_DISC = Source(
    cite="A. Wilson, “Runeson, the Ames Room and the Irrelevance of Equivalent Configurations”, Notes from Two "
    "Scientific Psychologists (2010), on W. Gehringer & E. Engel, J. Exp. Psychol.: Hum. Percept. Perform. 12 (1986) "
    "181",
    url="https://psychsciencenotes.blogspot.com/2010/10/runeson-ames-room-and-irrelevance-of.html",
    quote="The far corner was twice the distance of the near one, so a disc at A should be actually 60mm diameter to "
    "look like the 30mm disc at B.",
)
_RECEDES = Source(
    cite="Exploratorium, “Distorted Room”, exhibit cross reference",
    url="https://annex.exploratorium.edu/xref/exhibits/distorted_room.html",
    quote="The DISTORTED ROOM is a full-sized room which is viewed with one eye through a viewing hole outside one "
    "window. The wall far from the view hole is not parallel to the nearby wall, but recedes from it. The tiles on "
    "the floor, the window frames, the ceiling moldings, etc. are all proportioned so that the far wall looks as if it "
    "were the opposite wall of a cube.",
)
_CONFIGURATIONS = Source(
    cite="W. H. Ittelson, The Ames Demonstrations in Perception (Princeton UP, 1952), Ch. 13 “The Distorted Room "
    "Demonstrations”, p. 39",
    url="https://archive.org/details/amesdemonstratio00itte",
    quote="Their design is based on the principle that any particular pattern of retinal stimulation, whether "
    "monocular or binocular, can be provided by an infinite number of external configurations.",
)

#: The page's room as it starts: 4 m wide, its back wall 3 m away, 3 m high,
#: the far corner twice as far from the peephole as the near one.
_PAGE = engine.AmesRoom()
#: The slider's end: the far corner three times as far.
_STEEP = engine.AmesRoom(ratio=3.0)
#: The disc of Gehringer & Engel's measurement, m: 30 mm.
_DISC_M = 0.030


def _far_and_near(room: engine.AmesRoom) -> tuple[tuple[float, float], tuple[float, float]]:
    """The far and the near corner from above, ``(x, z)``, worked by hand. In
    the rectangular room both stand ``D`` deep, ``W/2`` either side. The far
    one slides along its line of sight by ``μ``, the near one by ``μ/ρ``, so it
    ends ``ρ`` times as far away; the straight back wall between them crosses
    the rectangular room's on the middle line, ``D`` away. Where it crosses
    ``x = 0``, a share ``ρ/(ρ + 1)`` of the way from the far corner, it is
    ``μ·D·2/(ρ + 1)`` deep, so ``μ = (ρ + 1)/2``."""
    half, depth, rho = room.width_m / 2, room.depth_m, room.ratio
    far = (rho + 1) / 2
    near = far / rho
    return (-far * half, far * depth), (near * half, near * depth)


def _picture_by_hand(room: engine.AmesRoom, height_m: float) -> float:
    """A person ``h`` tall in the far corner: feet and head both at its depth
    ``z``, so on the pane ``f`` before the eye they are ``f·h/z`` apart."""
    f = 1.0
    (_, z), _ = _far_and_near(room)
    return f * height_m / z


def _person(room: engine.AmesRoom, corner: str, height_m: float) -> engine.Seen:
    half = room.width_m / 2
    return engine.seen(room, engine.Person(along_m=-half if corner == "far" else half, height_m=height_m))


def _disc_mm() -> float:
    """How large a disc in the far corner must be to give the picture of the
    30 mm disc in the near one: the engine's two pictures."""
    near = _person(_PAGE, "near", _DISC_M).picture_m
    far = _person(_PAGE, "far", _DISC_M).picture_m
    return 1000 * _DISC_M * near / far


def _child_by_hand(room: engine.AmesRoom) -> float:
    """The child (1.20 m) in the near corner over the adult (1.80 m) in the far
    one: each picture ``f·h/z``, read at the same believed distance, so the
    heights seen stand as ``(h_c/z_near)/(h_a/z_far) = (h_c/h_a)·ρ``, the
    corners lying at the same angle off the middle line."""
    return engine.CHILD.height_m / engine.ADULT.height_m * room.ratio


def _child_measured(room: engine.AmesRoom) -> float:
    return engine.seen(room, engine.CHILD).apparent_m / engine.seen(room, engine.ADULT).apparent_m


def _angle(p: engine.Vec, q: engine.Vec) -> float:
    """The angle at the eye between two points, radians, by ``atan2`` of the
    cross and dot products, exact for tiny angles."""
    cross = (p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0])
    return math.atan2(math.sqrt(sum(c * c for c in cross)), sum(a * b for a, b in zip(p, q, strict=True)))


def _points(room: engine.AmesRoom) -> list[engine.Vec]:
    """The rectangular room's points the page draws: its eight corners, the
    corners of the back wall's windows and of the floor's and the ceiling's
    tiles."""
    half, depth = room.width_m / 2, room.depth_m
    floor, ceiling = -room.eye_m, room.height_m - room.eye_m
    out: list[engine.Vec] = [(x, y, z) for x in (-half, half) for y in (floor, ceiling) for z in (0.0, depth)]
    for left, right, sill, top in engine.windows(room):
        out += [(x, floor + y, depth) for x in (left, right) for y in (sill, top)]
    across = round(room.width_m / engine.TILE_M)
    deep = round(depth / engine.TILE_M)
    for i in range(across + 1):
        for j in range(deep + 1):
            out += [(-half + i * engine.TILE_M, y, j * engine.TILE_M) for y in (floor, ceiling)]
    return out


def _off_sight_lines(room: engine.AmesRoom) -> float:
    """The largest angle at the eye, degrees, between a point of the real room
    and the rectangular room's point it stands for."""
    return max(math.degrees(_angle(p, engine.real_point(room, p))) for p in _points(room))


def _wall_by_hand(room: engine.AmesRoom) -> float:
    """The back wall's slant from square on the middle line, degrees: from the
    far corner to the near one, worked by hand."""
    (fx, fz), (nx, nz) = _far_and_near(room)
    return math.degrees(math.atan2(fz - nz, nx - fx))


def _setting(room: engine.AmesRoom) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the room distorted, its far corner this
    many times as far as the near one, the adult in the far corner and the
    child in the near one."""
    return {
        "ratio": room.ratio,
        "adult_along_m": -room.width_m / 2,
        "child_along_m": room.width_m / 2,
    }


CASES: tuple[Case, ...] = (
    Case(
        key="picture",
        unit="m",
        expected=lambda: _picture_by_hand(_PAGE, engine.ADULT.height_m),
        measured=lambda: _person(_PAGE, "far", engine.ADULT.height_m).picture_m,
        # The same quotient by two routes: rounding only.
        tolerance=1e-12,
        sources=(_PINHOLE,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="disc",
        unit="mm",
        expected=lambda: 60.0,
        measured=_disc_mm,
        # Two pictures' quotient: rounding only.
        tolerance=1e-12,
        sources=(_DISC, _PINHOLE),
        setting=_setting(_PAGE),
    ),
    Case(
        key="child",
        unit="",
        expected=lambda: _child_by_hand(_PAGE),
        measured=lambda: _child_measured(_PAGE),
        # Quotients of the same lengths: rounding only.
        tolerance=1e-12,
        sources=(_AMES_ROOM, _PINHOLE),
        derived=True,
        setting=_setting(_PAGE),
    ),
    Case(
        key="sight_lines",
        unit="°",
        expected=lambda: 0.0,
        measured=lambda: _off_sight_lines(_STEEP),
        # On its line of sight: no angle but the rounding of a product, some
        # 10⁻¹⁴ of a degree.
        tolerance=1e-12,
        sources=(_SAME_IMAGE, _CONFIGURATIONS, _RECEDES),
        derived=True,
        setting=_setting(_STEEP),
    ),
    Case(
        key="wall",
        unit="°",
        expected=lambda: _wall_by_hand(_STEEP),
        measured=lambda: engine.figures(_STEEP).wall_deg,
        # The same corners by two routes: rounding only.
        tolerance=1e-12,
        sources=(_RECEDES,),
        derived=True,
        setting=_setting(_STEEP),
    ),
)
