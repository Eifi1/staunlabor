"""The plank, flat and on edge: a plank across a gap, a load on it, how far it
sags and what it takes to break it; laid flat, stood on its edge, or its wood
made into an I-beam or a tube.

The exhibit is a plank resting on two supports. Laid flat, a weight of 30 kg in
the middle bends it visibly; stood on its edge, the same plank under the same
weight hardly gives. Where it bends, its top is squeezed and its bottom
stretched, and a line between them keeps its length.

**The bending** (:func:`sag_m`). Euler–Bernoulli beam theory: a slender plank
bends as ``EI·w'' = −M(x)``, its curvature the bending moment over its flexural
rigidity (Wikipedia, "Deflection (engineering)", "Euler–Bernoulli beam
theory"). Resting on two supports (free to turn, not to sink), a load ``F`` at
``a`` from the left support and ``b = L − a`` from the right sags it by
``F·b·x·(L² − b² − x²)/(6·L·E·I)`` left of the load, and by the mirrored formula
right of it; in the middle, a load there sags it by ``F·L³/(48·E·I)``. Its own
weight, ``q = ρ·g·A`` along it, adds ``q·x·(L³ − 2L·x² + x³)/(24·E·I)``, in the
middle ``5·q·L⁴/(384·E·I)``; the two add (superposition, as the articles say).
The deepest point is where the slope is level: the slope falls all along the
span (the moment is nowhere negative), so halving the span 60 times finds it
(:func:`deepest`).

**The section** (:func:`shape`). The second moment of area of a rectangle ``b``
wide and ``h`` high, about its middle line, is ``b·h³/12`` (Wikipedia, "Second
moment of area"): laid flat the plank's thickness is its height, on its edge its
width, and the ratio of the two is ``(b/h)²``. The same wood, ``A = b·h``, can
be an I as tall as the plank is wide, its flanges half as wide, flanges and web
equally thick: ``I = (B·H³ − (B − t)·(H − 2t)³)/12``, the hollow rectangle's
formula (Wikipedia, "List of second moments of area"), the two side pockets
together as wide as ``B − t``; or a round tube as wide as the plank,
``I = π·(D⁴ − d⁴)/64`` ("annulus"). Their wall thickness follows from the area
(derived).

**The stress** (:func:`most_moment`). A fibre ``z`` from the middle line is
pressed or pulled with ``σ = M·z/I`` (Wikipedia, "Euler–Bernoulli beam
theory", "Stress"): nothing on the line, most at the edges, squeezed above and
stretched below. The moment is largest under the load, or, where the plank's
weight outweighs it, where the shear changes sign, at ``L/2 + F·b/(q·L)`` from
the left support (left of the load); there the moment is ``q·x²/2`` (derived).

**Breaking** (:func:`break_n`). The plank breaks (wood) or starts to yield
(steel) once the edge's stress reaches the material's strength in bending: the
modulus of rupture, "the maximum stress at the outer surface of a specimen at
the moment of failure" (Wikipedia, "Flexural strength"), for a load in the
middle of a rectangular bar ``σ = 3FL/(2bd²)``. The load that breaks it solves
``max M = σ·I/c`` in closed form (derived). Galileo (*Two New Sciences*, 1638,
the second day, Proposition II) found the plank on edge stronger "in the ratio
of the width to the thickness", and a load off the middle harder to break "in
the inverse ratio of the rectangles" of the two distances to the ends: both
hold here.

**The materials** (:data:`MATERIALS`). Spruce and oak from German Wikipedia's
"Holz", its table "Eigenschaften ausgewählter Holzarten" (after Niemz 1993 and
Rijsdijk and Laming 1994): spruce 470 kg/m³, 68 N/mm² in bending, a modulus of
10 000 N/mm²; oak 670, 95 and 13 000. Steel is English Wikipedia's "A36 steel":
7.8 g/cm³, 200 GPa, a yield strength of 36 ksi (250 MPa), where it begins to
bend for good. The woods' values are for clear wood without knots, along the
grain; a sawn plank with knots breaks sooner.

**The exhibit's plank** (:class:`Plank`). Spruce, 200 mm wide and 30 mm thick,
across a gap of 3 m, 30 kg in the middle, its own weight on. Flat it sags 4.3
cm; on edge 1.0 mm, 44 times stiffer; it breaks flat under 273 kg.

**What it leaves out.** A plank on edge tips over sideways and twists under a
load unless held upright (lateral-torsional buckling); the I's thin flange can
crumple. Shear, which bends a short, deep beam further (Timoshenko's theory);
the beam theory holds for slender beams, more than ten times as long as high,
and sags under a tenth of the span, within 5 % ("Deflection (engineering)"):
:func:`figures` says when a plank is outside. Wood's knots, grain and moisture;
its creep under a load that stays; the plastic bending of steel past the yield
strength; how a load stands on a narrow edge; supports that hold the ends
fast.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

#: Standard gravity: a kilogram's weight, N.
G0 = 9.80665

#: Each material: Young's modulus along the plank (Pa), its strength in bending
#: (wood's bending strength, steel's yield strength, Pa) and its density (kg/m³).
MATERIALS: dict[str, tuple[float, float, float]] = {
    "spruce": (10_000e6, 68e6, 470.0),
    "oak": (13_000e6, 95e6, 670.0),
    "steel": (200e9, 250e6, 7800.0),
}
#: The plank laid flat, on its edge, its wood as an I-beam or a tube.
SECTIONS = ("flat", "edge", "ibeam", "tube")

#: Where the beam theory holds within 5 %: more than ten times as long as high,
#: sagging less than a tenth of the span (Wikipedia, "Deflection (engineering)").
SLENDER = 10.0
SMALL = 0.1
#: The halvings that find the deepest point: 60 halve the span to 10⁻¹⁸ of it.
HALVINGS = 60
#: The heaviest load the engine takes, kg.
MOST_KG = 10_000.0


@dataclass(frozen=True)
class Plank:
    #: L: from support to support.
    span_m: float = 3.0
    #: b and h: the plank's width and thickness.
    width_m: float = 0.2
    thickness_m: float = 0.03
    #: Laid flat, on its edge, or its wood as an I-beam or a tube.
    section: str = "flat"
    #: Spruce, oak or steel.
    material: str = "spruce"
    #: The load's mass, kg, and where it stands: the share of the span from the left support.
    load_kg: float = 30.0
    at: float = 0.5
    #: Whether the plank's own weight bends it too.
    own_weight: bool = True

    def __post_init__(self) -> None:
        _check_size(self)
        _check_load(self)


def _check_size(p: Plank) -> None:
    if not (math.isfinite(p.span_m) and 0.2 <= p.span_m <= 20):
        raise ValueError("the span is 0.2 to 20 m")
    if not (math.isfinite(p.width_m) and 0.01 <= p.width_m <= 1):
        raise ValueError("the plank is 1 cm to 1 m wide")
    if not (math.isfinite(p.thickness_m) and 0.001 <= p.thickness_m <= p.width_m / 2):
        raise ValueError("the plank is 1 mm thick to half its width")
    if p.section not in SECTIONS:
        raise ValueError("the plank lies flat, stands on edge, or is an I-beam or a tube")
    if p.material not in MATERIALS:
        raise ValueError("the plank is spruce, oak or steel")


def _check_load(p: Plank) -> None:
    if not (math.isfinite(p.load_kg) and 0 <= p.load_kg <= MOST_KG):
        raise ValueError(f"the load is naught to {MOST_KG:g} kg")
    if not (math.isfinite(p.at) and 0 <= p.at <= 1):
        raise ValueError("the load stands between the two supports")
    if not isinstance(p.own_weight, bool):
        raise ValueError("the plank's own weight is on or off")


@dataclass(frozen=True)
class Shape:
    #: H: across the section in the load's direction; c = H/2 to the edge.
    height_m: float
    #: Across the section at right angles to the load.
    width_m: float
    #: A: the plank's wood, the same in every section.
    area_m2: float
    #: I: the second moment of area about the middle line.
    i_m4: float
    #: The I's flanges and web, the tube's wall; naught for the solid plank.
    wall_m: float


def shape(p: Plank) -> Shape:
    """The section: the plank flat (``b·h³/12``) or on edge (``h·b³/12``), or its
    wood as an I as tall as the plank is wide, flanges half as wide, or a round
    tube as wide as the plank."""
    b, h = p.width_m, p.thickness_m
    area = b * h
    if p.section == "flat":
        return Shape(h, b, area, b * h * h * h / 12, 0.0)
    if p.section == "edge":
        return Shape(b, h, area, h * b * b * b / 12, 0.0)
    if p.section == "ibeam":
        # 2·(b/2)·t + (b − 2t)·t = A, so t = (b − √(b² − 2A))/2, written without the cancellation.
        t = area / (b + math.sqrt(b * b - 2 * area))
        flange, web = b / 2, b - 2 * t
        return Shape(b, flange, area, (flange * b * b * b - (flange - t) * web * web * web) / 12, t)
    # π·(D² − d²)/4 = A, so π·(D⁴ − d⁴)/64 = A·(D² + d²)/16, and the wall is (D − d)/2.
    inner = math.sqrt(b * b - 4 * area / math.pi)
    return Shape(b, b, area, area * (b * b + inner * inner) / 16, 2 * area / (math.pi * (b + inner)))


def material(p: Plank) -> tuple[float, float, float]:
    """``(E, strength, ρ)`` of the plank's material."""
    return MATERIALS[p.material]


def load_n(p: Plank) -> float:
    """``F = m·g``: the load's weight."""
    return p.load_kg * G0


def weight_n_m(p: Plank) -> float:
    """``q = ρ·g·A``: the plank's own weight along it, naught where it is left out."""
    return material(p)[2] * G0 * shape(p).area_m2 if p.own_weight else 0.0


def place_m(p: Plank) -> float:
    """``a``: the load's distance from the left support."""
    return p.at * p.span_m


def _along(p: Plank, x: float) -> None:
    if not (math.isfinite(x) and 0 <= x <= p.span_m):
        raise ValueError("a point of the plank lies between its supports")


def _point_sag(force: float, a: float, span: float, x: float) -> float:
    """``F·b·x·(L² − b² − x²)/(6L)`` left of the load, mirrored right of it; over EI."""
    if x <= a:
        rest = span - a
        return force * rest * x * (span * span - rest * rest - x * x) / (6 * span)
    y = span - x
    return force * a * y * (span * span - a * a - y * y) / (6 * span)


def _point_slope(force: float, a: float, span: float, x: float) -> float:
    """The point load's slope, ``F·b·(L² − b² − 3x²)/(6L)`` left of it; over EI."""
    if x <= a:
        rest = span - a
        return force * rest * (span * span - rest * rest - 3 * x * x) / (6 * span)
    y = span - x
    return -force * a * (span * span - a * a - 3 * y * y) / (6 * span)


def sag_m(p: Plank, x: float) -> float:
    """``w(x)``: how far the plank sags ``x`` from the left support, downwards
    positive; the load's and the plank's weight added."""
    _along(p, x)
    span, q = p.span_m, weight_n_m(p)
    uniform = q * x * (span * span * span - 2 * span * x * x + x * x * x) / 24
    point = _point_sag(load_n(p), place_m(p), span, x)
    return (point + uniform) / (material(p)[0] * shape(p).i_m4)


def slope(p: Plank, x: float) -> float:
    """``w'(x)``: the plank's slope, downwards positive towards the right."""
    _along(p, x)
    span, q = p.span_m, weight_n_m(p)
    uniform = q * (span * span * span - 6 * span * x * x + 4 * x * x * x) / 24
    point = _point_slope(load_n(p), place_m(p), span, x)
    return (point + uniform) / (material(p)[0] * shape(p).i_m4)


def moment_nm(p: Plank, x: float) -> float:
    """``M(x)``: the bending moment, ``F·b·x/L`` left of the load and
    ``F·a·(L − x)/L`` right of it, plus ``q·x·(L − x)/2``."""
    _along(p, x)
    span, a, force = p.span_m, place_m(p), load_n(p)
    point = force * (span - a) * x / span if x <= a else force * a * (span - x) / span
    return point + weight_n_m(p) * x * (span - x) / 2


def deepest(p: Plank) -> tuple[float, float]:
    """``(x, w)``: where the plank sags most and how far. The slope falls along
    the whole span, so its zero is found by halving; the middle where nothing
    bends it."""
    if load_n(p) == 0 and weight_n_m(p) == 0:
        return p.span_m / 2, 0.0
    low, high = 0.0, p.span_m
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if slope(p, middle) > 0:
            low = middle
        else:
            high = middle
    x = (low + high) / 2
    return x, sag_m(p, x)


def most_moment(p: Plank) -> tuple[float, float]:
    """``(x, M)``: where the bending moment is largest, and how large: under the
    load, or where the shear changes sign beside it, ``L/2 + F·b/(q·L)`` left of
    it or ``L/2 − F·a/(q·L)`` right of it."""
    span, a, force, q = p.span_m, place_m(p), load_n(p), weight_n_m(p)
    if q > 0:
        left = span / 2 + force * (span - a) / (q * span)
        if left < a:
            return left, moment_nm(p, left)
        right = span / 2 - force * a / (q * span)
        if right > a:
            return right, moment_nm(p, right)
    return a, moment_nm(p, a)


def resisting_nm(p: Plank) -> float:
    """``σ·I/c``: the moment at which the edge's stress reaches the strength."""
    s = shape(p)
    return material(p)[1] * s.i_m4 / (s.height_m / 2)


def break_n(p: Plank) -> float | None:
    """The load at the plank's place that brings the edge's stress to the
    strength: naught where the plank's own weight already does, ``None`` where
    the load stands on a support and no load does. Where the largest moment lies
    beside the load, at ``x`` from a support, it is ``q·x²/2``, so ``x = √(2M/q)``."""
    span, a, q = p.span_m, place_m(p), weight_n_m(p)
    rest, resist = span - a, resisting_nm(p)
    if q * span * span / 8 >= resist:
        return 0.0
    if a <= 0 or rest <= 0:
        return None
    if q > 0:
        reach = math.sqrt(2 * resist / q)
        if reach < a:
            return (reach - span / 2) * q * span / rest
        if reach < rest:
            return (reach - span / 2) * q * span / a
    return (resist - q * a * rest / 2) * span / (a * rest)


@dataclass(frozen=True)
class GirderFigures:
    #: The section: its height, width, area, second moment and wall.
    height_m: float
    width_m: float
    area_m2: float
    i_m4: float
    wall_m: float
    #: EI, the flexural rigidity.
    rigidity_n_m2: float
    #: The plank's mass and its weight along it; the load's weight and place.
    mass_kg: float
    weight_n_m: float
    load_n: float
    place_m: float
    #: The sag in the middle, the deepest and where it lies.
    sag_mid_m: float
    sag_most_m: float
    sag_most_at_m: float
    #: The same plank laid flat, under the same loads: its sag in the middle.
    flat_sag_mid_m: float
    #: The largest moment, where, and the stress it gives at the edges.
    moment_most_nm: float
    moment_most_at_m: float
    stress_most_pa: float
    #: The material's strength, the share of it reached, and whether it is passed.
    strength_pa: float
    share: float
    breaks: bool
    #: The load at its place that breaks it (naught: its own weight does; None: on a support).
    break_n: float | None
    break_kg: float | None
    #: Stiffer and stronger than the same plank laid flat: I/I_flat, (I/c)/(I/c)_flat.
    stiffer: float
    stronger: float
    #: L/H, and whether the beam theory holds (slender, small sag).
    slender: float
    within: bool


def figures(p: Plank) -> GirderFigures:
    """The page's numbers for ``p``."""
    s = shape(p)
    young, strength, rho = material(p)
    flat = replace(p, section="flat")
    flat_shape = shape(flat)
    at, most = deepest(p)
    where, moment = most_moment(p)
    stress = moment * (s.height_m / 2) / s.i_m4
    breaking = break_n(p)
    return GirderFigures(
        height_m=s.height_m,
        width_m=s.width_m,
        area_m2=s.area_m2,
        i_m4=s.i_m4,
        wall_m=s.wall_m,
        rigidity_n_m2=young * s.i_m4,
        mass_kg=rho * s.area_m2 * p.span_m,
        weight_n_m=weight_n_m(p),
        load_n=load_n(p),
        place_m=place_m(p),
        sag_mid_m=sag_m(p, p.span_m / 2),
        sag_most_m=most,
        sag_most_at_m=at,
        flat_sag_mid_m=sag_m(flat, p.span_m / 2),
        moment_most_nm=moment,
        moment_most_at_m=where,
        stress_most_pa=stress,
        strength_pa=strength,
        share=stress / strength,
        breaks=stress > strength,
        break_n=breaking,
        break_kg=None if breaking is None else breaking / G0,
        stiffer=s.i_m4 / flat_shape.i_m4,
        stronger=resisting_nm(p) / resisting_nm(flat),
        slender=p.span_m / s.height_m,
        within=p.span_m / s.height_m > SLENDER and most < SMALL * p.span_m,
    )
