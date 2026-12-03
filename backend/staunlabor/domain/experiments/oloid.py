"""The oloid: a body that touches the floor with every point of its skin as it rolls.

Two equal circles of radius ``r`` stand in perpendicular planes, each through
the other's centre; the oloid (Paul Schatz, 1929) is their convex hull, the
skin stretched tight round them. The skin is made of straight segments, each
joining a point of one circle to a point of the other where one plane touches
both (Dirnböck & Stachel, *J. Geom. Graph.* 1, 105 (1997)). Lying on the
floor, the body touches it along one such segment; rolling, it lays one
segment after the other on the floor, and in a whole round every one of them.
The skin is developable, so it rolls without slipping and the floor receives
it as it is: the traces it leaves are its skin rolled flat.

**The circles** (in radii, the body's own frame): ``A(t) = (−cos t, sin t, 0)``
about the origin and ``B(u) = (D + cos u, 0, sin u)`` about ``(D, 0, 0)``,
``t`` and ``u`` measured from each circle's point farthest from the other's
centre; ``D = 1`` for the oloid. A plane touches both at ``A(t)`` and ``B(u)``
where their tangents lie in one plane: ``cos t + cos u + D·cos t·cos u = 0``
(Dirnböck & Stachel's ``cos u = −cos t/(1 + cos t)`` for ``D = 1``). Each
circle takes part in the skin over ``|t| ≤ θ``, ``cos θ = −1/(1 + D)``: 120°
either way for the oloid, the rest of it lies inside. The plane's outward
normal is ``(cos u, (1 + D·cos u)·sin t, sin u)``, never naught.

**The two-circle roller** (Stewart, *Am. J. Phys.* 34, 166 (1966)) is the same
with the centres ``D = √2`` radii apart. Its centre of mass, midway between the
circles' centres, stays ``r/√2`` above the floor; the oloid's goes from
``r/√2`` up to ``3r/4``.

**A round.** The segments form four congruent quarters of the skin, met in
turn: the contact runs from the end of A's arc and the middle of B's (``t = θ,
u = 0``) to the middle of A's and the end of B's (``t = 0, u = θ``), and on
round the other three, both contacts swinging to and fro along their arcs.
The rolling's progress ``σ`` runs ``π`` a quarter, ``4π`` a round: in a
quarter's first half it is how far the contact on B has come, ``u``, in its
second how far the contact on A has still to go, ``π − t``. Both are smooth
where the other contact stands still at its arc's end, and neither stands
still in its own half.

**The rolling.** The floor holds the segment's direction ``φ`` and the point
``a`` where it meets circle A. Rolling without slipping turns the body about
the segment it lies on, so the floor receives each strip of skin as it is:
``dφ/dσ = (v_B − v_A)·m/ℓ`` and ``da/dσ = (v_A·e)·E + (v_A·m)·M``, with ``e``
along the segment, ``m = e × n`` square to it in the skin, the way it moves on,
``v`` the contacts' speeds along their circles, ``ℓ`` the segment's length, and
``E``, ``M`` the floor's images of ``e`` and ``m``. The strip it sweeps has
the area ``½ℓ·(v_A + v_B)·m`` (Dirnböck & Stachel's eq. 29), and each strip is
the foot of a pyramid with the centre at its tip, of volume ``h/3`` times the
strip's area (their eq. 32), ``h`` the centre's height over the floor.
Classical Runge–Kutta integrates these over ``σ`` in :data:`STEPS` steps per
half quarter, never across one's end. Nothing here is a closed form of the
paper's: its development of the circles, its area ``4πr²``, its volume and its
centre's heights are the checks the integration is held to.

**Where it rolls.** It starts with A's contact at the end of its arc, circle A
upright with the segment in its plane, lying across the way, and the centre
above the floor's origin. The body's mirror symmetry in that plane keeps the
way square to it: on average the body rolls straight along ``x``, meandering
either side.

**What it leaves out.** Everything but the geometry: the slope, the forces
and the speed, slipping, and the wobble's own dynamics. The page rolls it at
a steady pace along its progress, or as the hand drags it. The body is ideal
and rigid, the skin a thin hull over two circles (real oloids are cut from a
block, or folded from sheet).
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The bodies the page offers: the oloid and the two-circle roller.
SHAPES = ("oloid", "two_circle")

#: How far apart the circles' centres are, in radii: one for the oloid, each
#: circle through the other's centre; √2 for the two-circle roller.
SPACING = {"oloid": 1.0, "two_circle": math.sqrt(2.0)}

#: The progress over one quarter of the skin, and over a whole round.
QUARTER = math.pi
ROUND = 4 * math.pi

#: Runge–Kutta steps per half quarter for the page's track: the area comes
#: out within 2·10⁻⁹ of the paper's, the volume within 2·10⁻⁹.
STEPS = 64


@dataclass(frozen=True)
class Body:
    #: One of :data:`SHAPES`.
    shape: str = "oloid"
    #: ``r``: the two circles' radius.
    radius_m: float = 0.10

    def __post_init__(self) -> None:
        if self.shape not in SHAPES:
            raise ValueError(f"a body is one of {', '.join(SHAPES)}")
        if not 0.01 <= self.radius_m <= 1.0:
            raise ValueError("the circles' radius is between 1 cm and 1 m")


def spacing_m(b: Body) -> float:
    """``d``: from one circle's centre to the other's."""
    return SPACING[b.shape] * b.radius_m


def reach_rad(b: Body) -> float:
    """``θ``: how far either way from its far point each circle's arc of the
    skin reaches, ``cos θ = −1/(1 + D)``: 120° for the oloid."""
    return math.acos(-1.0 / (1.0 + SPACING[b.shape]))


def partner_rad(b: Body, angle: float) -> float:
    """Where the segment from one circle at ``angle`` meets the other, from
    its far point, on the side away from naught: ``cos t + cos u + D·cos t·cos u = 0``,
    the same rule both ways."""
    q = math.cos(angle)
    return math.acos(max(-1.0, min(1.0, -q / (1.0 + SPACING[b.shape] * q))))


@dataclass(frozen=True)
class Contact:
    #: ``t``: where the floor's segment meets circle A, from its far point.
    a_rad: float
    #: ``u``: where it meets circle B.
    b_rad: float
    #: How fast each moves along its circle as the progress goes on.
    a_rate: float
    b_rate: float


def contact(b: Body, progress: float) -> Contact:
    """The segment on the floor at ``progress`` (``σ``, ``π`` a quarter), and
    how fast its ends run along their circles. The first quarter runs from
    ``(θ, 0)`` to ``(0, θ)``; the others are its images under the body's
    symmetries: ``(t, u) → (−u, t)``, ``(−t, −u)``, ``(u, −t)``."""
    d = SPACING[b.shape]
    quarter = math.floor(progress / QUARTER)
    s = progress - quarter * QUARTER
    if s <= QUARTER / 2:
        # B's contact leads: u is the progress, A's lags behind it.
        u = s
        t = partner_rad(b, u)
        p, q = math.cos(t), math.cos(u)
        dt, du = -(1 + d * p) * math.sin(u) / ((1 + d * q) * math.sin(t)), 1.0
    else:
        # A's contact leads, from the quarter's middle to its far point.
        t = QUARTER - s
        u = partner_rad(b, t)
        p, q = math.cos(t), math.cos(u)
        dt, du = -1.0, (1 + d * q) * math.sin(t) / ((1 + d * p) * math.sin(u))
    k = quarter % 4
    if k == 0:
        return Contact(t, u, dt, du)
    if k == 1:
        return Contact(-u, t, -du, dt)
    if k == 2:
        return Contact(-t, -u, -dt, -du)
    return Contact(u, -t, du, -dt)


Vec = tuple[float, float, float]


def _dot(x: Vec, y: Vec) -> float:
    return x[0] * y[0] + x[1] * y[1] + x[2] * y[2]


def _cross(x: Vec, y: Vec) -> Vec:
    return (x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0])


def _unit(x: Vec) -> Vec:
    size = math.sqrt(_dot(x, x))
    return (x[0] / size, x[1] / size, x[2] / size)


def normal(b: Body, a_rad: float, b_rad: float) -> Vec:
    """The outward normal of the skin along the segment from ``A(t)`` to
    ``B(u)``: ``(cos u, (1 + D·cos u)·sin t, sin u)``, made a unit."""
    q = math.cos(b_rad)
    return _unit((q, (1 + SPACING[b.shape] * q) * math.sin(a_rad), math.sin(b_rad)))


def _circles(d: float, t: float, u: float) -> tuple[Vec, Vec]:
    """``A(t)`` and ``B(u)``, in radii."""
    return (-math.cos(t), math.sin(t), 0.0), (d + math.cos(u), 0.0, math.sin(u))


@dataclass(frozen=True)
class _Strip:
    """The segment at a progress, in radii, and what the floor makes of it."""

    a: Vec
    e: Vec
    m: Vec
    n: Vec
    length: float
    #: ``v_A·e``, ``v_A·m``, ``v_B·m``: the contacts' speeds along and across it.
    a_along: float
    a_across: float
    b_across: float


def _strip(b: Body, progress: float) -> _Strip:
    d = SPACING[b.shape]
    c = contact(b, progress)
    a, bb = _circles(d, c.a_rad, c.b_rad)
    va = (math.sin(c.a_rad) * c.a_rate, math.cos(c.a_rad) * c.a_rate, 0.0)
    vb = (-math.sin(c.b_rad) * c.b_rate, 0.0, math.cos(c.b_rad) * c.b_rate)
    n = normal(b, c.a_rad, c.b_rad)
    joined = (bb[0] - a[0], bb[1] - a[1], bb[2] - a[2])
    length = math.sqrt(_dot(joined, joined))
    e = (joined[0] / length, joined[1] / length, joined[2] / length)
    # Square to the segment in the skin, the way it moves on: the contacts
    # both run that way along their circles.
    m = _cross(e, n)
    return _Strip(a, e, m, n, length, _dot(va, e), _dot(va, m), _dot(vb, m))


def _height(b: Body, s: _Strip) -> float:
    """The centre's height over the floor, in radii: ``(A − G)·n``."""
    g = SPACING[b.shape] / 2
    return (s.a[0] - g) * s.n[0] + s.a[1] * s.n[1] + s.a[2] * s.n[2]


#: The track's state: ``φ``, ``a`` along x and y, area and volume laid down, in radii.
State = tuple[float, float, float, float, float]


def _rates(b: Body, progress: float, state: State) -> State:
    s = _strip(b, progress)
    phi = state[0]
    cos_phi, sin_phi = math.cos(phi), math.sin(phi)
    # The floor's images of e and m: E = (cos φ, sin φ) and M = (−sin φ, cos φ),
    # the skin's outward normal pointing down into the floor.
    area = 0.5 * s.length * (s.a_across + s.b_across)
    return (
        (s.b_across - s.a_across) / s.length,
        s.a_along * cos_phi - s.a_across * sin_phi,
        s.a_along * sin_phi + s.a_across * cos_phi,
        area,
        _height(b, s) * area / 3,
    )


def _on(state: State, rate: State, h: float) -> State:
    """``state + h·rate``."""
    return (
        state[0] + h * rate[0],
        state[1] + h * rate[1],
        state[2] + h * rate[2],
        state[3] + h * rate[3],
        state[4] + h * rate[4],
    )


def _step(b: Body, progress: float, state: State, h: float) -> State:
    """One classical Runge–Kutta step of ``h`` from ``progress``."""
    k1 = _rates(b, progress, state)
    k2 = _rates(b, progress + h / 2, _on(state, k1, h / 2))
    k3 = _rates(b, progress + h / 2, _on(state, k2, h / 2))
    k4 = _rates(b, progress + h, _on(state, k3, h))
    mean = (
        (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]) / 6,
        (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]) / 6,
        (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]) / 6,
        (k1[3] + 2 * k2[3] + 2 * k3[3] + k4[3]) / 6,
        (k1[4] + 2 * k2[4] + 2 * k3[4] + k4[4]) / 6,
    )
    return _on(state, mean, h)


def _start(b: Body) -> State:
    """The segment across the way (``φ = −90°``) and the centre above the origin."""
    s = _strip(b, 0.0)
    phi = -math.pi / 2
    g = (SPACING[b.shape] / 2 - s.a[0], -s.a[1], -s.a[2])
    along, across = _dot(g, s.e), _dot(g, s.m)
    cos_phi, sin_phi = math.cos(phi), math.sin(phi)
    return (phi, -(along * cos_phi - across * sin_phi), -(along * sin_phi + across * cos_phi), 0.0, 0.0)


@dataclass(frozen=True)
class Track:
    """The rolling over one round, at the nodes the page steps from."""

    body: Body
    #: Runge–Kutta steps per half quarter.
    steps: int
    #: At each node, ``k·π/(2·steps)`` for ``k`` from naught to ``8·steps``:
    #: ``φ``, ``a`` (x and y), and the area and volume laid down, in radii.
    states: tuple[State, ...]


def track(b: Body, steps: int = STEPS) -> Track:
    """The rolling over a whole round, ``8·steps`` Runge–Kutta steps."""
    if not 2 <= steps <= 4096:
        raise ValueError("between 2 and 4096 steps per half quarter")
    h = QUARTER / 2 / steps
    state = _start(b)
    states = [state]
    for k in range(8 * steps):
        state = _step(b, k * h, state, h)
        states.append(state)
    return Track(b, steps, tuple(states))


@dataclass(frozen=True)
class Pose:
    progress: float
    #: The floor's segment: its direction from the x axis, where it meets
    #: circle A and circle B, and its length.
    turn_rad: float
    a_x_m: float
    a_y_m: float
    b_x_m: float
    b_y_m: float
    line_m: float
    #: The centre of mass over the floor, and its height.
    centre_x_m: float
    centre_y_m: float
    centre_m: float
    #: The skin laid on the floor so far, and the volume its pyramids hold.
    area_m2: float
    volume_m3: float
    #: Where the body stands: a point ``P`` of its own frame (metres) is at
    #: ``R·P + shift`` in the room, ``R`` row by row.
    rotation: tuple[float, ...]
    shift_m: Vec


def pose(t: Track, progress: float) -> Pose:
    """The body on the floor at ``progress``: one Runge–Kutta step on from
    the track's node below it."""
    if not 0.0 <= progress <= ROUND * (1 + 1e-12):
        raise ValueError("the progress runs over one round, from naught to 4π")
    # The track's last node, k·h summed, may lie a last bit past 4π.
    progress = min(progress, ROUND)
    b, r = t.body, t.body.radius_m
    h = QUARTER / 2 / t.steps
    k = min(math.floor(progress / h), 8 * t.steps - 1)
    state = _step(b, k * h, t.states[k], progress - k * h)
    phi, ax, ay, area, volume = state
    s = _strip(b, progress)
    big_e = (math.cos(phi), math.sin(phi), 0.0)
    big_m = (-math.sin(phi), math.cos(phi), 0.0)
    # R = E·eᵀ + M·mᵀ − z·nᵀ: e, m, n of the body onto E, M and straight down.
    rows = tuple(
        tuple(big_e[i] * s.e[j] + big_m[i] * s.m[j] - (1.0 if i == 2 else 0.0) * s.n[j] for j in range(3))
        for i in range(3)
    )
    turned_a = tuple(_dot(rows[i], s.a) for i in range(3))
    shift = ((ax - turned_a[0]) * r, (ay - turned_a[1]) * r, -turned_a[2] * r)
    g = SPACING[b.shape] / 2
    return Pose(
        progress=progress,
        turn_rad=phi,
        a_x_m=ax * r,
        a_y_m=ay * r,
        b_x_m=(ax + s.length * big_e[0]) * r,
        b_y_m=(ay + s.length * big_e[1]) * r,
        line_m=s.length * r,
        centre_x_m=rows[0][0] * g * r + shift[0],
        centre_y_m=rows[1][0] * g * r + shift[1],
        centre_m=rows[2][0] * g * r + shift[2],
        area_m2=area * r * r,
        volume_m3=volume * r * r * r,
        rotation=tuple(x for row in rows for x in row),
        shift_m=shift,
    )


def placed(p: Pose, points: tuple[Vec, ...]) -> tuple[Vec, ...]:
    """Points of the body's own frame (metres) where they stand in the room."""
    m, s = p.rotation, p.shift_m
    return tuple(
        (
            m[0] * x + m[1] * y + m[2] * z + s[0],
            m[3] * x + m[4] * y + m[5] * z + s[1],
            m[6] * x + m[7] * y + m[8] * z + s[2],
        )
        for x, y, z in points
    )


def segment(b: Body, progress: float) -> tuple[Vec, Vec, Vec]:
    """The segment of the skin that lies on the floor at ``progress``, in the
    body's own frame (metres): its ends on A and on B, and its outward normal."""
    c = contact(b, progress)
    a, bb = _circles(SPACING[b.shape], c.a_rad, c.b_rad)
    r = b.radius_m
    return (
        (a[0] * r, a[1] * r, a[2] * r),
        (bb[0] * r, bb[1] * r, bb[2] * r),
        normal(b, c.a_rad, c.b_rad),
    )


@dataclass(frozen=True)
class EdgePoint:
    """A point of a circle's arc of the skin, in the body's own frame
    (metres), and the outward normals of the skin on its two sides: it is
    seen where either faces the eye."""

    point: Vec
    normals: tuple[Vec, Vec]


def edges(b: Body, points: int) -> tuple[tuple[EdgePoint, ...], tuple[EdgePoint, ...]]:
    """``points`` points of each circle's arc of the skin, end to end: A's,
    then B's."""
    if points < 3:
        raise ValueError("an arc needs at least 3 points")
    d, r, reach = SPACING[b.shape], b.radius_m, reach_rad(b)
    out_a, out_b = [], []
    for i in range(points):
        angle = -reach + 2 * reach * i / (points - 1)
        other = partner_rad(b, angle)
        a, _ = _circles(d, angle, 0.0)
        _, bb = _circles(d, 0.0, angle)
        out_a.append(EdgePoint((a[0] * r, a[1] * r, 0.0), (normal(b, angle, other), normal(b, angle, -other))))
        out_b.append(EdgePoint((bb[0] * r, 0.0, bb[2] * r), (normal(b, other, angle), normal(b, -other, angle))))
    return tuple(out_a), tuple(out_b)


@dataclass(frozen=True)
class OloidFigures:
    radius_m: float
    spacing_m: float
    #: How far either way each circle's arc of the skin reaches.
    reach_deg: float
    #: The skin laid down in a round, and a sphere's of the same radius.
    area_m2: float
    sphere_area_m2: float
    #: The volume inside, and a sphere's.
    volume_m3: float
    sphere_volume_m3: float
    #: The floor's segment: shortest and longest.
    line_low_m: float
    line_high_m: float
    #: The centre's height over a round: lowest, highest, and their difference.
    centre_low_m: float
    centre_high_m: float
    centre_bob_m: float
    #: How far the centre comes forward in a round, and how far it strays
    #: either side, from its leftmost place to its rightmost.
    advance_m: float
    meander_m: float
    #: How far the floor's segment turns either way from across the way.
    swing_deg: float


def figures(b: Body, t: Track | None = None) -> OloidFigures:
    """The body's figures from its track: every node is a pose, and the
    nodes include each quarter's ends and middle, where the centre is
    highest and lowest."""
    t = track(b) if t is None else t
    h = QUARTER / 2 / t.steps
    poses = [pose(t, k * h) for k in range(len(t.states))]
    r = b.radius_m
    heights = [p.centre_m for p in poses]
    lines = [p.line_m for p in poses]
    sideways = [p.centre_y_m for p in poses]
    start = t.states[0][0]
    return OloidFigures(
        radius_m=r,
        spacing_m=spacing_m(b),
        reach_deg=math.degrees(reach_rad(b)),
        area_m2=poses[-1].area_m2,
        sphere_area_m2=4 * math.pi * r * r,
        volume_m3=poses[-1].volume_m3,
        sphere_volume_m3=4 / 3 * math.pi * r * r * r,
        line_low_m=min(lines),
        line_high_m=max(lines),
        centre_low_m=min(heights),
        centre_high_m=max(heights),
        centre_bob_m=max(heights) - min(heights),
        advance_m=poses[-1].centre_x_m - poses[0].centre_x_m,
        meander_m=max(sideways) - min(sideways),
        swing_deg=math.degrees(max(abs(state[0] - start) for state in t.states)),
    )
