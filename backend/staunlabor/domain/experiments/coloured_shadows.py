"""Coloured shadows: a red, a green and a blue lamp light a white wall white, and a hand before it throws shadows of six colours.

The exhibit: three lamps side by side, a red, a green and a blue one, light a
white wall, and together it is white. Hold a hand in front of it and it throws
three shadows, one for each lamp, none of them black: where the hand keeps the
blue lamp's light off, the red and the green still reach the wall, and the
shadow is yellow; the red lamp's shadow is cyan, the green's magenta. Where two
shadows overlap only one lamp is left, and the wall there is red, green or
blue; where all three overlap it is black.

**The light adds** (Grassmann's laws). What the eye makes of a mixture of
lights is the sum of what it makes of each: in the CIE's numbers ``X, Y, Z``
the tristimulus values of two lights on one patch add up. So a patch's light
is each lamp's light that still reaches it, summed.

**The model.** Everything is placed in metres: the wall the plane ``y = 0``,
``x`` along it from its middle (to the right as one faces it), ``z`` the
height; the lamps and the object's middle at :data:`LAMP_HEIGHT_M`. A lamp
stands ``L`` before the wall, at ``x_L``; it is a round glowing disc ``D``
across, facing the wall (``D = 0``, a point). The object is flat and parallel
to the wall, ``d`` before it: an outline (:data:`HAND`, :data:`ROD`) about its
middle at ``x_O``. Seen from a point ``P`` of the wall, a lamp's disc is hidden
where the object stands before it. A ray from ``P`` to a point of the lamp
crosses the object's plane ``d/L`` of the way, so the object hides exactly the
part of the lamp whose picture, shrunk towards ``P`` by ``d/L``, falls inside
the outline: the share of the lamp hidden (:func:`blocked`) is the area of a
disc of radius ``(D/2)·d/L`` round where the ray to the lamp's middle crosses
that plane, inside the outline, over the disc's area — exact, a disc against a
polygon by its edges' triangles. From a point lamp the shadow is the outline
cast from the lamp onto the wall, every point moved out from the lamp's foot by
``L/(L − d)`` (:func:`cast`, similar triangles); a lamp ``D`` across blurs each
edge over ``D·d/(L − d)`` (:func:`penumbra_m`), the half-shadow, light from part
of the lamp; and where the object is narrower than ``D·d/L`` no point is hidden
from the whole lamp.

**The colours.** The lamps are taken as the screen's own three: sRGB's red,
green and blue primaries (IEC 61966-2-1), each lamp lighting one of the
screen's channels, in linear light, its full light 1. So the lit wall is the
screen's white (D65) and every mixture on it is a colour the screen can show
as it is; a lamp's brightness (0 to 1) scales its light. A patch is shown
through sRGB's curve (:func:`encode`); its brightness and its chromaticity
``x, y`` come from the standard's matrix to ``X, Y, Z`` (:data:`TO_XYZ`), the
lit wall's ``Y`` being 1.

**What it leaves out.** Real lamps' colours: a red, a green or a blue lamp is
more saturated than the screen's primaries (a green LED's colour lies outside
the screen's triangle), and their sum is white only if they are balanced; the
model takes the screen's own, so that every colour it computes is the colour
it shows. The light falling off away from each lamp and with the angle it
meets the wall: here each lamp lights the wall evenly. Light thrown back by
the room and by the hand, which brightens a shadow a little. A hand's depth:
the outline is flat and parallel to the wall. And what the eye makes of a
colour beside another, the contrast that makes a shadow look more coloured
than it measures.
"""

from __future__ import annotations

import itertools
import math
from collections.abc import Sequence
from dataclasses import dataclass

#: The lamps' and the object's middle height above the floor, m: the shadows
#: are cast in the view from above at this height.
LAMP_HEIGHT_M = 1.2
#: The lamps, in the order the page names them; each lights one of the
#: screen's channels.
LAMPS = ("red", "green", "blue")
#: The objects the page offers.
SHAPES = ("hand", "rod")

#: Where the page lets a lamp stand: along the wall and before it, m.
LAMP_X_MAX_M = 1.5
LAMP_DISTANCE_MIN_M = 0.5
LAMP_DISTANCE_MAX_M = 3.0
#: The largest lamp the page offers, m across.
LAMP_MAX_M = 0.2
#: Where the object may stand: along the wall, and at least this far from the
#: wall and this far before every lamp, m.
OBJECT_X_MAX_M = 0.5
OBJECT_DISTANCE_MIN_M = 0.1
OBJECT_GAP_M = 0.2

#: sRGB's curve, from linear light ``C`` to the number a screen is given
#: (IEC 61966-2-1, as Wikipedia's "sRGB" quotes it): ``12.92·C`` up to
#: ``0.0031308``, above ``1.055·C^(1/2.4) − 0.055``.
SRGB_SLOPE = 12.92
SRGB_KNEE = 0.0031308
SRGB_SCALE = 1.055
SRGB_OFFSET = 0.055
SRGB_GAMMA = 2.4

#: From the screen's linear red, green and blue to the CIE's ``X, Y, Z`` (D65,
#: the white's ``Y`` 1): the sRGB standard's matrix, its four digits exact.
TO_XYZ: tuple[tuple[float, float, float], ...] = (
    (0.4124, 0.3576, 0.1805),
    (0.2126, 0.7152, 0.0722),
    (0.0193, 0.1192, 0.9505),
)

#: The rod: 4 cm across and 1.2 m long, held upright, its middle at the
#: lamps' height; ``(u, v)`` from its middle, m.
ROD: tuple[tuple[float, float], ...] = ((-0.02, -0.6), (0.02, -0.6), (0.02, 0.6), (-0.02, 0.6))

#: An open right hand held up, its back to the lamps, the fingers spread, the
#: forearm down past the picture: ``(u, v)`` from the middle of the palm, m,
#: counter-clockwise. About 19 cm from the wrist to the middle finger's tip and
#: 17 cm from the thumb to the little finger.
HAND: tuple[tuple[float, float], ...] = (
    (-0.032, -0.4),
    (0.034, -0.4),
    (0.038, -0.09),
    (0.048, -0.06),
    (0.056, -0.02),
    (0.06, 0.012),
    (0.076, 0.072),
    (0.075, 0.084),
    (0.066, 0.088),
    (0.058, 0.08),
    (0.042, 0.03),
    (0.039, 0.033),
    (0.043, 0.103),
    (0.038, 0.114),
    (0.028, 0.115),
    (0.022, 0.106),
    (0.017, 0.038),
    (0.012, 0.04),
    (0.011, 0.118),
    (0.005, 0.128),
    (-0.006, 0.128),
    (-0.012, 0.118),
    (-0.009, 0.04),
    (-0.015, 0.036),
    (-0.027, 0.104),
    (-0.035, 0.111),
    (-0.044, 0.107),
    (-0.045, 0.096),
    (-0.036, 0.026),
    (-0.041, 0.006),
    (-0.064, 0.024),
    (-0.089, 0.046),
    (-0.097, 0.042),
    (-0.096, 0.031),
    (-0.072, -0.004),
    (-0.048, -0.046),
    (-0.038, -0.09),
)

OUTLINES: dict[str, tuple[tuple[float, float], ...]] = {"hand": HAND, "rod": ROD}


def _box(outline: Sequence[tuple[float, float]]) -> tuple[float, float, float, float]:
    us = [u for u, _ in outline]
    vs = [v for _, v in outline]
    return min(us), min(vs), max(us), max(vs)


#: Each outline's box, ``(u_min, v_min, u_max, v_max)``: a wall point whose ray
#: to a lamp misses it by more than the lamp's picture is lit at once.
BOXES: dict[str, tuple[float, float, float, float]] = {name: _box(o) for name, o in OUTLINES.items()}


@dataclass(frozen=True)
class Lamp:
    """One lamp, as the view from above places it, and how bright it is."""

    #: Along the wall, from its middle, to the right as one faces the wall, m.
    x_m: float
    #: From the wall, m.
    distance_m: float
    #: Its light, a share of its full light.
    brightness: float = 1.0

    def __post_init__(self) -> None:
        if not -LAMP_X_MAX_M <= self.x_m <= LAMP_X_MAX_M:
            raise ValueError(f"a lamp stands within {LAMP_X_MAX_M} m of the wall's middle")
        if not LAMP_DISTANCE_MIN_M <= self.distance_m <= LAMP_DISTANCE_MAX_M:
            raise ValueError(f"a lamp stands {LAMP_DISTANCE_MIN_M} to {LAMP_DISTANCE_MAX_M} m before the wall")
        if not 0 <= self.brightness <= 1:
            raise ValueError("a lamp's brightness is 0 to 1 of its full light")


@dataclass(frozen=True)
class Scene:
    """The three lamps, how large they are, and the object before the wall."""

    red: Lamp = Lamp(x_m=-0.2, distance_m=2.0)
    green: Lamp = Lamp(x_m=0.0, distance_m=2.0)
    blue: Lamp = Lamp(x_m=0.2, distance_m=2.0)
    #: Each lamp's glowing disc, across, m; naught for points.
    lamp_m: float = 0.02
    shape: str = "hand"
    #: The object's middle along the wall, and its distance from the wall, m.
    object_x_m: float = 0.0
    object_distance_m: float = 0.35

    def __post_init__(self) -> None:
        if not 0 <= self.lamp_m <= LAMP_MAX_M:
            raise ValueError(f"a lamp is 0 to {100 * LAMP_MAX_M:.0f} cm across")
        if self.shape not in SHAPES:
            raise ValueError("the object is a hand or a rod")
        if not -OBJECT_X_MAX_M <= self.object_x_m <= OBJECT_X_MAX_M:
            raise ValueError(f"the object stands within {OBJECT_X_MAX_M} m of the wall's middle")
        nearest = min(lamp.distance_m for lamp in self.lamps)
        if not OBJECT_DISTANCE_MIN_M <= self.object_distance_m <= nearest - OBJECT_GAP_M:
            raise ValueError(
                f"the object stands at least {OBJECT_DISTANCE_MIN_M} m from the wall "
                f"and {OBJECT_GAP_M} m before every lamp"
            )

    @property
    def lamps(self) -> tuple[Lamp, Lamp, Lamp]:
        return (self.red, self.green, self.blue)


# ── the shadows ──────────────────────────────────────────────────────────────


def scale(lamp: Lamp, object_distance_m: float) -> float:
    """How much larger than the object its shadow from a point lamp is:
    ``L/(L − d)``, by similar triangles."""
    return lamp.distance_m / (lamp.distance_m - object_distance_m)


def cast(lamp: Lamp, object_distance_m: float, x_m: float, z_m: float) -> tuple[float, float]:
    """Where a point of the object, at ``x_m`` and the height ``z_m`` in its
    plane, throws its shadow from the lamp's middle: moved out from the lamp's
    foot on the wall by :func:`scale`."""
    k = scale(lamp, object_distance_m)
    return lamp.x_m + (x_m - lamp.x_m) * k, LAMP_HEIGHT_M + (z_m - LAMP_HEIGHT_M) * k


def span(scene: Scene, index: int) -> tuple[float, float]:
    """The object's shadow from lamp ``index``'s middle in the view from above:
    where the rays past the outline's outermost sides meet the wall, m."""
    u_min, _, u_max, _ = BOXES[scene.shape]
    lamp, d = scene.lamps[index], scene.object_distance_m
    left = cast(lamp, d, scene.object_x_m + u_min, LAMP_HEIGHT_M)[0]
    right = cast(lamp, d, scene.object_x_m + u_max, LAMP_HEIGHT_M)[0]
    return left, right


def penumbra_m(scene: Scene, index: int) -> float:
    """How wide the half-shadow along each of the shadow's edges is: the
    lamp's disc cast through the edge, ``D·d/(L − d)``."""
    lamp, d = scene.lamps[index], scene.object_distance_m
    return scene.lamp_m * d / (lamp.distance_m - d)


def _inside(outline: Sequence[tuple[float, float]], u: float, v: float) -> bool:
    """Whether ``(u, v)`` is inside the outline: the edges crossed by a ray to
    the right, counted."""
    inside = False
    for k in range(len(outline)):
        (u1, v1), (u2, v2) = outline[k], outline[k - 1]
        if (v1 > v) != (v2 > v) and u < u1 + (v - v1) * (u2 - u1) / (v2 - v1):
            inside = not inside
    return inside


def _reach2(ax: float, ay: float, bx: float, by: float) -> float:
    """The square of the distance from the origin to the edge from ``a`` to
    ``b``: squared, so that a wall's thousands of points need no root."""
    dx, dy = bx - ax, by - ay
    qa = dx * dx + dy * dy
    t = 0.0 if qa <= 0 else min(1.0, max(0.0, -(ax * dx + ay * dy) / qa))
    px, py = ax + t * dx, ay + t * dy
    return px * px + py * py


def _edges(outline: Sequence[tuple[float, float]], u: float, v: float) -> list[tuple[float, float, float, float]]:
    """The outline's edges from ``(u, v)``: each from the corner before to
    its own."""
    return [
        (outline[k - 1][0] - u, outline[k - 1][1] - v, outline[k][0] - u, outline[k][1] - v)
        for k in range(len(outline))
    ]


def _sweep(ax: float, ay: float, bx: float, by: float) -> float:
    """The angle the edge from ``a`` to ``b`` sweeps round the origin, signed,
    counter-clockwise positive."""
    return math.atan2(ax * by - ay * bx, ax * bx + ay * by)


def _turn(outline: Sequence[tuple[float, float]]) -> float:
    """A whole turn, signed as the outline runs: its edges' angles round a
    point inside it add up to this."""
    twice = sum(outline[k - 1][0] * outline[k][1] - outline[k][0] * outline[k - 1][1] for k in range(len(outline)))
    return math.tau if twice > 0 else -math.tau


def _piece(px: float, py: float, qx: float, qy: float, r: float, inside: bool) -> float:
    """A piece of an edge from ``p`` to ``q``, seen from the origin: its
    triangle if it lies inside the circle of radius ``r``, else the circle's
    sector over it; signed, positive counter-clockwise."""
    cross = px * qy - py * qx
    return cross / 2 if inside else r * r * math.atan2(cross, px * qx + py * qy) / 2


def _wedge(ax: float, ay: float, bx: float, by: float, r: float) -> float:
    """The signed area of the triangle from the origin to ``a`` and ``b``
    inside the circle of radius ``r`` round the origin: the edge cut where its
    line crosses the circle, at ``t₁ < t₂`` along it, and a piece counted inside
    when it lies between the two. Decided by the parameters, not by a point's
    distance: an edge touching the circle, its middle on it to the last bit,
    was counted inside as a whole triangle (a rod's side as wide from the
    lamp's picture as its radius lit the half-shadow black)."""
    dx, dy = bx - ax, by - ay
    qa, qb, qc = dx * dx + dy * dy, ax * dx + ay * dy, ax * ax + ay * ay - r * r
    root = qb * qb - qa * qc
    if qa <= 0 or root <= 0:
        # The line misses the circle or touches it: the edge is outside.
        return _piece(ax, ay, bx, by, r, inside=False)
    root = math.sqrt(root)
    t1, t2 = (-qb - root) / qa, (-qb + root) / qa
    cuts = [0.0, *(t for t in (t1, t2) if 0 < t < 1), 1.0]
    area = 0.0
    for s0, s1 in itertools.pairwise(cuts):
        inside = t1 < (s0 + s1) / 2 < t2
        area += _piece(ax + s0 * dx, ay + s0 * dy, ax + s1 * dx, ay + s1 * dy, r, inside)
    return area


#: Nearer an edge than this share of the disc's radius, the middle is taken
#: as on it: the count of crossings that says inside or out may round wrong.
_ON_EDGE = 1e-9


def disc_inside(outline: Sequence[tuple[float, float]], u: float, v: float, r: float) -> float:
    """The area of the disc of radius ``r`` round ``(u, v)`` that lies inside
    the outline, exactly: the disc's part of the triangle from its middle to
    each edge, signed, summed. An edge nearer the middle than ``r`` is cut
    where it crosses the circle (:func:`_wedge`); every other edge lies outside
    it and adds the circle's sector over it, ``r²/2`` times the angle it sweeps.
    Those angles add up to a whole turn round a middle inside the outline, or
    to none round one outside, less the near edges' own: so only the near edges
    are measured one by one, a few of the hand's 37 (the wall is drawn from
    some 100 000 points, three lamps each). With the middle on an edge, or
    within rounding of it, inside or out cannot be told, and every far edge's
    angle is added."""
    edges = _edges(outline, u, v)
    near = [e for e in edges if _reach2(*e) < r * r]
    total = sum(_wedge(*e, r) for e in near)
    if any(_reach2(*e) < (_ON_EDGE * r) ** 2 for e in near):
        far = sum(_sweep(*e) for e in edges if _reach2(*e) >= r * r)
    else:
        far = (_turn(outline) if _inside(outline, u, v) else 0.0) - sum(_sweep(*e) for e in near)
    return abs(total + r * r * far / 2)


def blocked(scene: Scene, index: int, x_m: float, z_m: float) -> float:
    """The share of lamp ``index``'s light the object keeps off the wall at
    ``(x_m, z_m)``: 0 in its full light, 1 in the full shadow, between in the
    half-shadow."""
    lamp, d = scene.lamps[index], scene.object_distance_m
    f = d / lamp.distance_m
    # Where the ray from the wall point to the lamp's middle crosses the
    # object's plane, from the object's middle, and the lamp's picture there.
    u = x_m + (lamp.x_m - x_m) * f - scene.object_x_m
    v = (z_m - LAMP_HEIGHT_M) * (1 - f)
    r = scene.lamp_m / 2 * f
    u_min, v_min, u_max, v_max = BOXES[scene.shape]
    if u < u_min - r or u > u_max + r or v < v_min - r or v > v_max + r:
        return 0.0
    outline = OUTLINES[scene.shape]
    if r == 0 or min(_reach2(*e) for e in _edges(outline, u, v)) >= r * r:
        return 1.0 if _inside(outline, u, v) else 0.0
    return min(1.0, disc_inside(outline, u, v, r) / (math.pi * r * r))


def light(scene: Scene, x_m: float, z_m: float) -> tuple[float, float, float]:
    """The wall's light at ``(x_m, z_m)``, linear red, green and blue: each
    lamp's brightness times the share of it not hidden."""
    r, g, b = (lamp.brightness * (1 - blocked(scene, k, x_m, z_m)) for k, lamp in enumerate(scene.lamps))
    return r, g, b


# ── the colours ──────────────────────────────────────────────────────────────


def encode(c: float) -> float:
    """sRGB's curve: from linear light (0 to 1) to the number a screen is
    given (0 to 1): straight near black, then a power of ``1/2.4``."""
    if not 0 <= c <= 1:
        raise ValueError("a channel's light is 0 to 1")
    return SRGB_SLOPE * c if c <= SRGB_KNEE else SRGB_SCALE * c ** (1 / SRGB_GAMMA) - SRGB_OFFSET


def on_screen(rgb: Sequence[float]) -> tuple[float, float, float]:
    """A patch's light as the screen is given it, each channel encoded."""
    r, g, b = (encode(c) for c in rgb)
    return r, g, b


def tristimulus(rgb: Sequence[float]) -> tuple[float, float, float]:
    """``X, Y, Z`` of a patch's linear red, green and blue; ``Y`` its
    brightness, the lit wall's 1."""
    x, y, z = (row[0] * rgb[0] + row[1] * rgb[1] + row[2] * rgb[2] for row in TO_XYZ)
    return x, y, z


def chromaticity(rgb: Sequence[float]) -> tuple[float, float] | None:
    """A patch's chromaticity ``x, y`` (``X``, ``Y`` over ``X + Y + Z``);
    none for black, which has no colour."""
    x, y, z = tristimulus(rgb)
    total = x + y + z
    if total <= 0:
        return None
    return x / total, y / total


@dataclass(frozen=True)
class Mixture:
    """A patch reached by some of the lamps, whole."""

    #: Which lamps' light reaches it, red, green, blue.
    reach: tuple[bool, bool, bool]
    #: Its light, linear red, green and blue.
    rgb: tuple[float, float, float]
    #: As the screen is given it.
    screen: tuple[float, float, float]
    #: Its brightness, the lit wall's at full light 1.
    luminance: float
    #: Its chromaticity; none for black.
    xy: tuple[float, float] | None


def mixture(scene: Scene, reach: tuple[bool, bool, bool]) -> Mixture:
    """The patch reached whole by the lamps ``reach`` names, and by none of
    the others."""
    r, g, b = (lamp.brightness if on else 0.0 for lamp, on in zip(scene.lamps, reach, strict=True))
    rgb = (r, g, b)
    return Mixture(reach=reach, rgb=rgb, screen=on_screen(rgb), luminance=tristimulus(rgb)[1], xy=chromaticity(rgb))


#: The eight patches a wall can have: all three lamps, two (the shadows), one
#: (where two shadows overlap), none (all three).
REACHES: tuple[tuple[bool, bool, bool], ...] = (
    (True, True, True),
    (False, True, True),
    (True, False, True),
    (True, True, False),
    (True, False, False),
    (False, True, False),
    (False, False, True),
    (False, False, False),
)


def mixtures(scene: Scene) -> list[Mixture]:
    """The eight patches at the lamps' brightness, in :data:`REACHES`' order:
    the lit wall, the three shadows, the three overlaps of two, all three."""
    return [mixture(scene, reach) for reach in REACHES]


@dataclass(frozen=True)
class ShadowFigures:
    #: Each lamp's shadow, how many times the object, ``L/(L − d)``.
    scales: tuple[float, float, float]
    #: Where the object's middle falls on the wall from each lamp, m.
    centres_m: tuple[float, float, float]
    #: Each shadow's width at the lamps' height, from the lamp's middle, m.
    widths_m: tuple[float, float, float]
    #: The half-shadow along each edge, m.
    penumbrae_m: tuple[float, float, float]
    #: How far apart the red lamp's and the blue lamp's shadows lie, m.
    red_to_blue_m: float


def figures(scene: Scene) -> ShadowFigures:
    d = scene.object_distance_m
    spans = [span(scene, k) for k in range(3)]
    centres = [cast(lamp, d, scene.object_x_m, LAMP_HEIGHT_M)[0] for lamp in scene.lamps]
    return ShadowFigures(
        scales=(scale(scene.red, d), scale(scene.green, d), scale(scene.blue, d)),
        centres_m=(centres[0], centres[1], centres[2]),
        widths_m=(spans[0][1] - spans[0][0], spans[1][1] - spans[1][0], spans[2][1] - spans[2][0]),
        penumbrae_m=(penumbra_m(scene, 0), penumbra_m(scene, 1), penumbra_m(scene, 2)),
        red_to_blue_m=abs(centres[0] - centres[2]),
    )
