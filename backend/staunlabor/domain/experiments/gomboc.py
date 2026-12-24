"""The body with one rest: a slice and a solid laid on a table, how many ways
each can lie still, and how it rolls there.

**The question** (:func:`rests`). A convex body lies still on a level table
where its centre of mass stands straight above the point it touches: at the
points of its skin where the distance to the centre of mass neither grows nor
falls. A low of that distance is a rest it comes back to (stable), a high one
it falls off (unstable), a saddle one it leaves sideways (Várkonyi and Domokos,
"Mono-monostatic bodies: the answer to Arnold's question", *The Mathematical
Intelligencer* 28(4), 2006: "non-degenerate stable/unstable equilibria of the
body correspond to local minima/maxima of R"). For solids the numbers obey
``S + U − D = 2`` (Poincaré and Hopf, the same paper).

**The slice** is a homogeneous flat plate standing on its edge, its rim
``R³ = 1 + 3(a·cos 2φ + b·cos 3φ)``. Its centre of mass is ``∫R³·e^{iφ}dφ``, and
that is naught for every ``a`` and ``b``: the rim is measured from the centre of
mass itself. Domokos, Papadopulos and Ruina (*J. Elasticity* 36, 1994, as
quoted by the paper above) proved that no such plate has fewer than two lows. A
point mass stuck on the rim at ``φ = 0``, ``w`` of the whole mass, moves the centre
to ``w·R(0)``; then one low is possible: the roly-poly toy.

**The solid** is M. L. Sloan's ("An Analytical Gomboc", arXiv:2306.14914, 2023,
his equation 16): ``r⁴ = 1 + 4ε·sin θ·cos(φ − P)``, ``P = (3π/2)·τ·(z − z³/3)``,
``z = cos θ``. To first order it is a ball cut into thin level slices, each pushed
aside by ``ε``, the direction turning from slice to slice, ``τ`` turns from the
bottom to the top; his body has ``τ = 1``. The volume in a slice makes the pushes
add up to ``∫(1 − z²)·e^{iP}dz``, a circle's arc that closes at a whole turn, so
the centre of mass is the ball's own (:func:`centre_off`, for any ``τ``:
``ε·(4π/3)·sin(πτ)/(πτ)`` over the volume, derived here). At ``τ = 1`` the
distance has one low and one high and nothing else.

**How deep** (:func:`push_most`). Sloan writes that ``ε = 0.17`` or smaller
"should suffice" for a convex body. It does not: at the low, along the meridian,
the skin is hollow as soon as ``ε·(1 + k²) > 1 − 4ε``, ``k = 3πτ/2``, so ``ε`` must
stay under ``1/(5 + k²)``, 0.0368 for a whole turn (derived; found when this
engine was checked). In a slanting direction the same place turns hollow sooner,
from ``1/(4 + λ)`` on, ``λ`` the larger root of ``λ² − (2 + k²)·λ + 1 = 0``: 0.0355 for
a whole turn, 97 % of the bound (derived). At nine tenths of it, the most this
engine takes, the curvature is positive everywhere (checked on a grid by the tests). A hollow body would rest on its rims.

**The rolling** (:func:`step`). The table's normal in the body's frame is ``n``;
the height of the centre of mass over the table is ``h(n)``, and its gradient is
the way from the centre's foot to the point of contact, on which the weight has
its moment. With the rolling so heavily damped that inertia does not count, the
body turns the way that moment points, and ``n`` runs down the height by the
steepest way: ``dn/dt = −v·∇h/√(|∇h|² + (qΔh)²)``, with ``Δh`` the height between the
highest and the lowest rest. The way is the shape's; the clock is the page's
own, since ``v`` and ``q`` are chosen so that a steep fall can be followed and a
shallow one ends. Classical Runge-Kutta, 1/1200 s a step.

**What it leaves out.** Inertia: the real thing swings to and fro past its rest
before it settles. Rolling resistance, which lets a body stop short of its rest
where body and table give a little; slipping. The made Gömböc of 2006 has another shape, with edges and
flatter sides; its surface is not published as a formula, and this solid is not
it but another of the same class. Every length is in radii of the ball or disc
the shape comes from, drawn as :data:`RADIUS_MM`.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass

#: The ball's or disc's radius the page draws, millimetres (chosen: it lies in a hand).
RADIUS_MM = 50.0
#: The bounds of the slice's two waves, of the weight's share, of the turn and of the push.
OVAL_MOST = 0.1
EGG_MOST = 0.04
WEIGHT_MOST = 0.6
TURN_LEAST = 0.5
TURN_MOST = 1.5
DEPTH_LEAST = 0.2
DEPTH_MOST = 0.9
#: The drawn rolling: its fastest turning, rad/s; the slope at which it comes to
#: 0.71 of that, as a share of the drop; and its step.
FASTEST = 0.8
EASY = 0.06
STEP_S = 1 / 1200
#: Várkonyi and Domokos's first solid: its parameter d "must be very small (d < 5·10⁻⁵)".
FIRST_PUSH = 5e-5
#: Below this height between the highest and the lowest rest (radii) a shape is a disc: it lies anywhere.
FLAT = 1e-9
#: Places a rim and a meridian are searched at, and the quadrature's panels.
RIM_PLACES = 720
LEVELS = 200
PANELS = 64

Vec = tuple[float, float, float]


@dataclass(frozen=True)
class Shape:
    #: "slice": the flat plate; "body": the solid.
    figure: str = "body"
    #: a and b: the slice's oval and its egg, shares of the radius.
    oval: float = 0.1
    egg: float = 0.03
    #: w: the point mass on the slice's rim, a share of the whole mass.
    weight: float = 0.0
    #: τ: how often the pushes of the solid's slices turn from bottom to top.
    turn: float = 1.0
    #: ε as a share of the push at which the low turns hollow.
    depth: float = 0.9

    def __post_init__(self) -> None:
        if self.figure not in ("slice", "body"):
            raise ValueError("the figure is a slice or a body")
        for name, value, low, high in (
            ("oval", self.oval, 0.0, OVAL_MOST),
            ("egg", self.egg, 0.0, EGG_MOST),
            ("weight", self.weight, 0.0, WEIGHT_MOST),
            ("turn", self.turn, TURN_LEAST, TURN_MOST),
            ("depth", self.depth, DEPTH_LEAST, DEPTH_MOST),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"the {name} is from {low:g} to {high:g}")


@dataclass(frozen=True)
class Rest:
    #: "low", "high" or "saddle".
    kind: str
    #: Where on the skin: the angle φ, and z = cos θ (naught on the slice).
    angle: float
    z: float
    #: The centre of mass's distance from there, millimetres.
    height_mm: float


@dataclass(frozen=True)
class GombocFigures:
    lows: int
    highs: int
    saddles: int
    #: Whether every place is a rest (a round disc without a weight).
    anywhere: bool
    lowest_mm: float
    highest_mm: float
    #: The height between the two.
    drop_mm: float
    #: The centre of mass from the disc's or ball's middle.
    off_mm: float
    #: ε and the most that is not hollow at the low; naught for the slice.
    push: float
    push_most: float


# ── the slice ────────────────────────────────────────────────────────────────


def rim(s: Shape, angle: float) -> tuple[float, float, float]:
    """``R`` at ``angle`` and its first two derivatives."""
    cube = 1 + 3 * (s.oval * math.cos(2 * angle) + s.egg * math.cos(3 * angle))
    first = -3 * (2 * s.oval * math.sin(2 * angle) + 3 * s.egg * math.sin(3 * angle))
    second = -3 * (4 * s.oval * math.cos(2 * angle) + 9 * s.egg * math.cos(3 * angle))
    r = cube ** (1 / 3)
    r1 = first / (3 * r * r)
    return r, r1, second / (3 * r * r) - 2 * r1 * r1 / r


def _rim_rests(s: Shape, off: float) -> list[Rest]:
    """The rests of the slice: the sign changes of ``½·d(distance²)/dφ`` round
    the rim, each closed in on by bisection."""

    def slope(angle: float) -> float:
        r, r1, _ = rim(s, angle)
        return r * r1 - off * (r1 * math.cos(angle) - r * math.sin(angle))

    turn = 2 * math.pi / RIM_PLACES
    found = []
    # Half a place off, so that a rest at 0 or 180 degrees lies between two places, not on one.
    for i in range(RIM_PLACES):
        a, b = (i - 0.5) * turn, (i + 0.5) * turn
        left, right = slope(a), slope(b)
        if (left < 0) == (right < 0):
            continue
        for _ in range(40):
            mid = (a + b) / 2
            if (slope(mid) < 0) == (left < 0):
                a = mid
            else:
                b = mid
        angle = (a + b) / 2
        r = rim(s, angle)[0]
        height = math.sqrt(r * r - 2 * r * off * math.cos(angle) + off * off)
        found.append(Rest("low" if left < 0 else "high", angle, 0.0, RADIUS_MM * height))
    return found


# ── the solid ────────────────────────────────────────────────────────────────


def winding(s: Shape) -> float:
    """``k = 3πτ/2``: how fast the push turns at the solid's middle."""
    return 1.5 * math.pi * s.turn


def push_most(s: Shape) -> float:
    """``1/(5 + k²)``: the push at which the solid turns hollow at its low."""
    k = winding(s)
    return 1 / (5 + k * k)


def push(s: Shape) -> float:
    """``ε``: how far each slice is pushed aside."""
    return s.depth * push_most(s)


def volume(eps: float) -> float:
    """The solid's volume, ``∫f^(3/4)/3 dφ dz``. The pushes' directions do not
    count: a level's part is the same whichever way it was pushed."""
    total = 0.0
    for i in range(PANELS + 1):
        z = -1 + 2 * i / PANELS
        out = 4 * eps * math.sqrt(max(0.0, 1 - z * z))
        ring = sum((1 + out * math.cos(2 * math.pi * j / PANELS)) ** 0.75 for j in range(PANELS)) / PANELS
        total += ring * (1 if i in (0, PANELS) else 4 if i % 2 else 2)
    return 2 * math.pi / 3 * total * 2 / (3 * PANELS)


def centre_off(s: Shape) -> float:
    """The centre of mass from the middle, in radii: the slice's weight on its
    lever, or what the solid's pushes leave over when they do not close."""
    if s.figure == "slice":
        return s.weight * rim(s, 0.0)[0]
    whole = math.pi * s.turn
    eps = push(s)
    return eps * 4 * math.pi / 3 * math.sin(whole) / whole / volume(eps)


def _level_rest(eps: float, k: float, off: float, z: float, side: int) -> tuple[float, float]:
    """The furthest (``side`` 1) or nearest (−1) point of the level ``z`` from the
    centre of mass: its angle by Newton's method, and its distance squared."""
    p = k * (z - z**3 / 3)
    sin = math.sqrt(1 - z * z)
    angle = math.atan2(math.sin(p), math.cos(p) - off / eps) + (0.0 if side > 0 else math.pi)
    r = 1.0
    for _ in range(8):
        r = (1 + 4 * eps * sin * math.cos(angle - p)) ** 0.25
        r1 = -eps * sin * math.sin(angle - p) / r**3
        r2 = -eps * sin * math.cos(angle - p) / r**3 - 3 * r1 * r1 / r
        ca, sa = math.cos(angle), math.sin(angle)
        first = r * r1 - off * sin * (r1 * ca - r * sa)
        second = r1 * r1 + r * r2 - off * sin * (r2 * ca - 2 * r1 * sa - r * ca)
        angle -= first / second
    r = (1 + 4 * eps * sin * math.cos(angle - p)) ** 0.25
    return angle, r * r - 2 * r * off * sin * math.cos(angle) + off * off


def _peak(value: Callable[[float], float], a: float, b: float) -> float:
    """Where ``value`` is greatest between ``a`` and ``b`` (golden section)."""
    g = (math.sqrt(5) - 1) / 2
    for _ in range(40):
        c, d = b - g * (b - a), a + g * (b - a)
        if value(c) > value(d):
            b = d
        else:
            a = c
    return (a + b) / 2


def _body_rests(s: Shape, off: float) -> list[Rest]:
    """The rests of the solid. On every level the distance has one high and one
    low round the axis; followed from level to level, a peak of the highs is a
    high, a dip of the lows a low, and what turns the other way a saddle. The
    solid is its own image turned half round the axis ``φ = 0``, so half the
    levels are searched and a rest off the middle has a twin."""
    eps, k = push(s), winding(s)
    found = []
    for side in (1, -1):
        # The highs' distance, or the lows' turned over: a peak of either is a true rest, a dip a saddle.
        def value(z: float, side: int = side) -> float:
            return side * _level_rest(eps, k, off, abs(z), side)[1]

        rows = [value(i / LEVELS) for i in range(LEVELS)]
        for i in range(LEVELS - 1):
            before, here, after = rows[abs(i - 1)], rows[i], rows[i + 1]
            if (here > before) != (here > after):
                continue
            peak = here > after
            sign = 1 if peak else -1
            z = 0.0 if i == 0 else _peak(lambda v, sign=sign: sign * value(v), (i - 1) / LEVELS, (i + 1) / LEVELS)
            angle, square = _level_rest(eps, k, off, z, side)
            kind = "saddle" if not peak else "high" if side > 0 else "low"
            height = RADIUS_MM * math.sqrt(square)
            found.append(Rest(kind, angle, z, height))
            if i > 0:
                found.append(Rest(kind, -angle, -z, height))
    return found


# ── both ─────────────────────────────────────────────────────────────────────


def rests(s: Shape) -> list[Rest]:
    """Every way the shape can lie still; none told for a round disc, which can lie on any point."""
    off = centre_off(s)
    if s.figure == "slice":
        return [] if s.oval == s.egg == off == 0 else _rim_rests(s, off)
    return _body_rests(s, off)


def figures(s: Shape) -> GombocFigures:
    """Everything the page shows of a shape."""
    found = rests(s)
    heights = [r.height_mm for r in found] or [RADIUS_MM]
    body = s.figure == "body"
    return GombocFigures(
        lows=sum(r.kind == "low" for r in found),
        highs=sum(r.kind == "high" for r in found),
        saddles=sum(r.kind == "saddle" for r in found),
        anywhere=not found,
        lowest_mm=min(heights),
        highest_mm=max(heights),
        drop_mm=max(heights) - min(heights),
        off_mm=RADIUS_MM * centre_off(s),
        push=push(s) if body else 0.0,
        push_most=push_most(s) if body else 0.0,
    )


# ── the rolling ──────────────────────────────────────────────────────────────


def _dot(a: Vec, b: Vec) -> float:
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def _cross(a: Vec, b: Vec) -> Vec:
    return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])


def _unit(a: Vec) -> Vec:
    n = math.sqrt(_dot(a, a))
    return (a[0] / n, a[1] / n, a[2] / n)


def _along(a: Vec, t: float, b: Vec) -> Vec:
    return (a[0] + t * b[0], a[1] + t * b[1], a[2] + t * b[2])


def skin(s: Shape, u: Vec) -> tuple[float, Vec]:
    """The skin in the direction ``u`` from the middle: its distance and its
    outward normal, ``u − ∇ ln r`` made a unit. The slice's lies in ``z = 0``."""
    x, y, z = u
    if s.figure == "slice":
        r, r1, _ = rim(s, math.atan2(y, x))
        return r, _unit((x + r1 / r * y, y - r1 / r * x, 0.0))
    eps, k = push(s), winding(s)
    p = k * (z - z**3 / 3)
    ca, sa = math.cos(p), math.sin(p)
    f = 1 + 4 * eps * (x * ca + y * sa)
    grad = (ca, sa, k * (1 - z * z) * (y * ca - x * sa))
    level = _along(grad, -_dot(grad, u), u)
    return f**0.25, _unit(_along(u, -eps / f, level))


def _tangents(n: Vec) -> tuple[Vec, Vec]:
    e = _unit(_cross(n, (0.0, 0.0, 1.0) if abs(n[2]) < 0.7 else (1.0, 0.0, 0.0)))
    return e, _cross(n, e)


def _velocity(s: Shape, u: Vec, off: float, drop: float) -> Vec:
    """How the point of contact, as a direction ``u`` in the body, moves while
    the table's normal runs down the height: the normal's own velocity put
    through the inverse of ``dn/du``, two differences a tangent."""
    r, n = skin(s, u)
    away = (r * u[0] - off, r * u[1], r * u[2])
    fall = _along(away, -_dot(away, n), n)
    pace = FASTEST / math.sqrt(_dot(fall, fall) + (EASY * drop) ** 2)
    if s.figure == "slice":
        turning: Vec = (-u[1], u[0], 0.0)
        r, r1, r2 = rim(s, math.atan2(u[1], u[0]))
        bend = (r * r + 2 * r1 * r1 - r * r2) / (r * r + r1 * r1)
        speed = -pace * _dot(fall, (-n[1], n[0], 0.0)) / bend
        return (speed * turning[0], speed * turning[1], 0.0)
    e, f = _tangents(u)
    a, b = _tangents(n)
    h = 1e-4
    ne, nf = (_along(skin(s, _unit(_along(u, h, d)))[1], -1, skin(s, _unit(_along(u, -h, d)))[1]) for d in (e, f))
    m = (_dot(ne, a) / (2 * h), _dot(nf, a) / (2 * h), _dot(ne, b) / (2 * h), _dot(nf, b) / (2 * h))
    want = (-pace * _dot(fall, a), -pace * _dot(fall, b))
    det = m[0] * m[3] - m[1] * m[2]
    ce = (want[0] * m[3] - m[1] * want[1]) / det
    cf = (m[0] * want[1] - m[2] * want[0]) / det
    return (ce * e[0] + cf * f[0], ce * e[1] + cf * f[1], ce * e[2] + cf * f[2])


def step(s: Shape, u: Vec, off: float, drop: float, dt: float = STEP_S) -> Vec:
    """The point of contact ``dt`` later (classical Runge-Kutta), a unit
    direction; ``off`` is :func:`centre_off`, ``drop`` the height between the highest and the lowest rest in
    radii. A shape without a drop stays where it lies."""
    if drop < FLAT:
        return u
    k1 = _velocity(s, u, off, drop)
    k2 = _velocity(s, _unit(_along(u, dt / 2, k1)), off, drop)
    k3 = _velocity(s, _unit(_along(u, dt / 2, k2)), off, drop)
    k4 = _velocity(s, _unit(_along(u, dt, k3)), off, drop)
    return _unit(
        (
            u[0] + dt / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]),
            u[1] + dt / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]),
            u[2] + dt / 6 * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]),
        )
    )


def place(angle: float, z: float) -> Vec:
    """The direction of a place on the skin: ``φ`` and ``z``."""
    if not (math.isfinite(angle) and math.isfinite(z) and -1 <= z <= 1):
        raise ValueError("a place is an angle and a z from -1 to 1")
    s = math.sqrt(1 - z * z)
    return (s * math.cos(angle), s * math.sin(angle), z)


def height_mm(s: Shape, u: Vec, off: float) -> float:
    """The centre of mass over the table while the shape touches it at ``u``."""
    r, n = skin(s, u)
    return RADIUS_MM * (r * _dot(u, n) - off * n[0])


def distance_mm(s: Shape, u: Vec, off: float) -> float:
    """From the centre of mass to the skin in the direction ``u``: the height its lows and highs are those of."""
    r = skin(s, u)[0]
    return RADIUS_MM * math.hypot(r * u[0] - off, r * u[1], r * u[2])


def rolled(s: Shape, u: Vec, seconds: float) -> Vec:
    """The point of contact ``seconds`` later."""
    if not (math.isfinite(seconds) and 0 <= seconds <= 120):
        raise ValueError("the rolling is followed for up to 120 s")
    off, drop = centre_off(s), figures(s).drop_mm / RADIUS_MM
    for _ in range(round(seconds / STEP_S)):
        u = step(s, u, off, drop)
    return u
