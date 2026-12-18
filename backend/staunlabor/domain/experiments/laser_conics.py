"""Conic sections of light (the page ``conics``): a laser beam circling round a
cone, caught on a flat screen, draws a circle, an ellipse, a parabola or one
branch of a hyperbola, by the screen's tilt alone.

The exhibit is a laser whose beam sweeps round the surface of a cone, and a
screen in its way that the visitor turns and moves. Upright across the beam's
axis the screen shows a circle; tilted, an ellipse; tilted until it is parallel
to the beam on its far side, a parabola; further, a hyperbola's branch.

**The beam** (:func:`spot`). The laser sits at the cone's apex, its beam at the
half-angle ``α`` from the axis, turned round it by the angle ``φ`` (``φ = 0``
towards the screen's far end): the direction ``(sin α·cos φ, sin α·sin φ,
cos α)``. Light runs straight, and only forwards: the beam is a half-line, the
cone one nappe (Wikipedia's double cone has two; the second matters only for
the hyperbola's second focus, below). The screen turns about an upright axle
that crosses the axis ``D`` from the laser, at the angle ``β`` to the axis (90°
across it); ``u`` runs along the screen from the axle, away from the laser,
``v`` up it. The beam meets the screen's plane where
``s = D·sin β/(sin β·cos α − cos β·sin α·cos φ)`` is positive, at
``u = s·(sin α·sin β·cos φ + cos α·cos β) − D·cos β`` and ``v = s·sin α·sin φ``;
where the denominator is naught or less the beam never reaches the plane.

**The curve** (:func:`eccentricity`, :func:`vertices`). The German Wikipedia's
"Kegelschnitt" derives it straight from the cone (§Direkte Herleitung): with
``s_z = D·sin β`` the apex's distance from the plane, the vertex equation
``y² = (ε² − 1)·x′² + 2p·x′``, ``ε = cos β/cos α``, ``p = s_z·tan α``. A circle
at ``β = 90°``, an ellipse for ``β > α``, a parabola at ``β = α``, a hyperbola
for ``β < α`` (the English article's ``e = cos α/cos β`` names the angles the
other way round). The vertices are the beams at ``φ = π`` and ``φ = 0``:
``u₁ = −D·sin α/sin(α + β)`` and ``u₂ = D·sin α/sin(β − α)``, the second on
the cone's other nappe for a hyperbola, none for a parabola.

**Dandelin's spheres** (:func:`spheres`). The spheres inside the cone that
touch the screen: centred on the axis at ``z = D·sin β/(sin β ± sin α)``,
radius ``|z|·sin α``; one for a parabola, two on the same nappe for an
ellipse, on opposite nappes for a hyperbola. Each touches the screen at a
focus, ``u_F = (z − D)·cos β``, and the cone along a ring at ``z·cos²α``,
whose plane cuts the screen in a directrix, ``u_d = (z·cos²α − D)/cos β``
(Wikipedia's "Dandelin spheres"). For a point ``P`` of the curve, the tangents
from ``P`` to a sphere are equally long, so ``|PF₁| + |PF₂|`` (ellipse) or
``||PF₁| − |PF₂||`` (hyperbola) is the length of a generator between the two
rings, ``|z₂ − z₁|·cos α`` = ``2a``, and ``|PF| = ε·|Pl|`` (:func:`at_spot`).

**The screen** (:class:`SpotFigures`). 2.4 m square, its axle up its middle: a
spot past its edge misses it (the curve's plane goes on for ever, the screen
does not).

**What it leaves out.** The beam's width and the spot's size; how the exhibit
turns its beam (a turning mirror is assumed) and how fast; light scattered or
dimmed on its way; a screen through the laser itself (the degenerate
sections), which the bounds keep out.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The page's start: a cone of 30° about the axis, the screen at 60° to the
#: axis, its axle 1 m from the laser: an ellipse.
HALF_ANGLE_DEG = 30.0
TILT_DEG = 60.0
DISTANCE_M = 1.0

#: The bounds: a cone of 10° to 60°, a screen from 10° to the axis to straight
#: across it, its axle 0.3 to 1.5 m from the laser.
LEAST_HALF_ANGLE_DEG = 10.0
MOST_HALF_ANGLE_DEG = 60.0
LEAST_TILT_DEG = 10.0
MOST_TILT_DEG = 90.0
LEAST_DISTANCE_M = 0.3
MOST_DISTANCE_M = 1.5

#: The screen: 2.4 m square, from its axle 1.2 m to each side, up and down.
SCREEN_HALF_M = 1.2

CIRCLE = "circle"
ELLIPSE = "ellipse"
PARABOLA = "parabola"
HYPERBOLA = "hyperbola"


@dataclass(frozen=True)
class Setup:
    #: α: the beam's angle from the cone's axis.
    half_angle_deg: float = HALF_ANGLE_DEG
    #: β: the screen's angle to the axis, 90° straight across it.
    tilt_deg: float = TILT_DEG
    #: D: from the laser along the axis to the screen's axle.
    distance_m: float = DISTANCE_M

    def __post_init__(self) -> None:
        if not (
            math.isfinite(self.half_angle_deg) and LEAST_HALF_ANGLE_DEG <= self.half_angle_deg <= MOST_HALF_ANGLE_DEG
        ):
            raise ValueError("the beam is 10° to 60° from the axis")
        if not (math.isfinite(self.tilt_deg) and LEAST_TILT_DEG <= self.tilt_deg <= MOST_TILT_DEG):
            raise ValueError("the screen stands at 10° to 90° to the axis")
        if not (math.isfinite(self.distance_m) and LEAST_DISTANCE_M <= self.distance_m <= MOST_DISTANCE_M):
            raise ValueError("the screen's axle is 0.3 to 1.5 m from the laser")


def _angles(setup: Setup) -> tuple[float, float, float, float]:
    """``sin α, cos α, sin β, cos β``; ``cos β`` naught exactly for a screen
    straight across the axis, where ``cos(π/2)`` would leave 6·10⁻¹⁷ and a
    circle with a focus off its centre."""
    a = math.radians(setup.half_angle_deg)
    b = math.radians(setup.tilt_deg)
    cos_b = 0.0 if setup.tilt_deg == MOST_TILT_DEG else math.cos(b)
    return math.sin(a), math.cos(a), math.sin(b), cos_b


def kind(setup: Setup) -> str:
    """The curve, by the two angles: a circle straight across, an ellipse for
    a screen steeper to the axis than the beam, a parabola parallel to it, a
    hyperbola flatter."""
    if setup.tilt_deg == MOST_TILT_DEG:
        return CIRCLE
    if setup.tilt_deg > setup.half_angle_deg:
        return ELLIPSE
    return PARABOLA if setup.tilt_deg == setup.half_angle_deg else HYPERBOLA


def eccentricity(setup: Setup) -> float:
    """``ε = cos β/cos α``."""
    _, cos_a, _, cos_b = _angles(setup)
    return cos_b / cos_a


def semi_latus_m(setup: Setup) -> float:
    """``p = s_z·tan α``, ``s_z = D·sin β``: half the curve's width across its
    focus."""
    sin_a, cos_a, sin_b, _ = _angles(setup)
    return setup.distance_m * sin_b * sin_a / cos_a


def form(setup: Setup) -> tuple[float, float]:
    """The eigenvalues of the curve's quadratic part in the screen's axes,
    ``cos²α − cos²β`` along ``u`` and ``cos²α`` along ``v``: both positive for
    an ellipse, the first naught for a parabola, negative for a hyperbola."""
    _, cos_a, _, cos_b = _angles(setup)
    return cos_a * cos_a - cos_b * cos_b, cos_a * cos_a


def spot(setup: Setup, phi: float) -> tuple[float, float] | None:
    """Where the beam turned by ``φ`` (radians, naught towards the screen's far
    end) meets the screen's plane, ``(u, v)`` in metres from the axle; ``None``
    where it never does."""
    if not math.isfinite(phi):
        raise ValueError("the beam's turn is a finite angle")
    sin_a, cos_a, sin_b, cos_b = _angles(setup)
    cos_p = math.cos(phi)
    towards = sin_b * cos_a - cos_b * sin_a * cos_p
    if towards <= 0:
        return None
    s = setup.distance_m * sin_b / towards
    return s * (sin_a * sin_b * cos_p + cos_a * cos_b) - setup.distance_m * cos_b, s * sin_a * math.sin(phi)


def vertices(setup: Setup) -> tuple[float, float | None]:
    """``u₁ = −D·sin α/sin(α + β)``, where the beam nearest the laser lands, and
    ``u₂ = D·sin α/sin(β − α)``, where the farthest does (an ellipse's far end,
    a hyperbola's other branch on the cone's other nappe); none for a parabola."""
    sin_a = math.sin(math.radians(setup.half_angle_deg))
    d = setup.distance_m
    near = -d * sin_a / math.sin(math.radians(setup.half_angle_deg + setup.tilt_deg))
    if kind(setup) == PARABOLA:
        return near, None
    return near, d * sin_a / math.sin(math.radians(setup.tilt_deg - setup.half_angle_deg))


@dataclass(frozen=True)
class Sphere:
    #: z: its centre on the axis, from the laser (behind it: below naught).
    center_m: float
    radius_m: float
    #: u_F: where it touches the screen, a focus.
    focus_m: float
    #: u_d: the directrix, where the plane of its ring cuts the screen; none for a circle.
    directrix_m: float | None
    #: Where it touches the cone: the ring's plane on the axis, its radius.
    ring_m: float
    ring_radius_m: float


def _sphere(setup: Setup, z: float) -> Sphere:
    sin_a, cos_a, _, cos_b = _angles(setup)
    d = setup.distance_m
    ring = z * cos_a * cos_a
    return Sphere(
        center_m=z,
        radius_m=abs(z) * sin_a,
        focus_m=(z - d) * cos_b,
        directrix_m=None if cos_b == 0 else (ring - d) / cos_b,
        ring_m=ring,
        ring_radius_m=abs(z) * cos_a * sin_a,
    )


def spheres(setup: Setup) -> tuple[Sphere, ...]:
    """Dandelin's spheres, the one between the laser and the screen first:
    centred at ``z = D·sin β/(sin β ± sin α)``, one alone for a parabola."""
    sin_a, _, sin_b, _ = _angles(setup)
    d = setup.distance_m
    first = _sphere(setup, d * sin_b / (sin_b + sin_a))
    if kind(setup) == PARABOLA:
        return (first,)
    return first, _sphere(setup, d * sin_b / (sin_b - sin_a))


def plane_share(setup: Setup) -> float:
    """How much of its turn the beam meets the screen's plane: all of it but
    for a hyperbola, where it does while ``tan α·cos φ < tan β``,
    ``1 − arccos(tan β/tan α)/π`` of the turn."""
    if kind(setup) != HYPERBOLA:
        return 1.0
    sin_a, cos_a, sin_b, cos_b = _angles(setup)
    return 1 - math.acos((sin_b / cos_b) / (sin_a / cos_a)) / math.pi


@dataclass(frozen=True)
class SpotFigures:
    u_m: float
    v_m: float
    #: |PF| to each focus, the first sphere's first.
    to_foci_m: tuple[float, ...]
    #: |Pl|: to the first sphere's directrix, and |PF₁|/|Pl|; none for a circle.
    to_directrix_m: float | None
    ratio: float | None
    #: |PF₁| + |PF₂| for an ellipse or a circle, ||PF₁| − |PF₂|| for a hyperbola.
    focal_m: float | None
    #: Whether it lands on the screen itself, within SCREEN_HALF_M of the axle both ways.
    on_screen: bool


def at_spot(setup: Setup, phi: float) -> SpotFigures | None:
    """The spot of the beam turned by ``φ``, and its distances to the foci and
    to the first directrix; ``None`` where the beam misses the plane, though
    a spot on the plane may miss the screen (``on_screen``)."""
    point = spot(setup, phi)
    if point is None:
        return None
    u, v = point
    found = spheres(setup)
    to_foci = tuple(math.hypot(u - s.focus_m, v) for s in found)
    directrix = found[0].directrix_m
    to_line = None if directrix is None else abs(u - directrix)
    focal: float | None = None
    if len(to_foci) == 2:
        focal = abs(to_foci[0] - to_foci[1]) if kind(setup) == HYPERBOLA else to_foci[0] + to_foci[1]
    return SpotFigures(
        u_m=u,
        v_m=v,
        to_foci_m=to_foci,
        to_directrix_m=to_line,
        ratio=None if to_line is None else to_foci[0] / to_line,
        focal_m=focal,
        on_screen=abs(u) <= SCREEN_HALF_M and abs(v) <= SCREEN_HALF_M,
    )


@dataclass(frozen=True)
class ConicsFigures:
    kind: str
    #: ε = cos β/cos α, and p = s_z·tan α.
    eccentricity: float
    semi_latus_m: float
    #: u₁ and u₂, the vertices; u₂ none for a parabola.
    near_vertex_m: float
    far_vertex_m: float | None
    #: The centre, a and b (along u and v); none for a parabola.
    center_m: float | None
    semi_major_m: float | None
    semi_minor_m: float | None
    #: The foci along u, the first sphere's first.
    foci_m: tuple[float, ...]
    #: The quadratic part's eigenvalues along u and v.
    form: tuple[float, float]
    plane_share: float


def figures(setup: Setup) -> ConicsFigures:
    """The page's numbers for ``setup``."""
    e = eccentricity(setup)
    near, far = vertices(setup)
    center = semi_major = semi_minor = None
    if far is not None:
        center = (near + far) / 2
        semi_major = abs(far - near) / 2
        semi_minor = semi_major * math.sqrt(abs(1 - e * e))
    return ConicsFigures(
        kind=kind(setup),
        eccentricity=e,
        semi_latus_m=semi_latus_m(setup),
        near_vertex_m=near,
        far_vertex_m=far,
        center_m=center,
        semi_major_m=semi_major,
        semi_minor_m=semi_minor,
        foci_m=tuple(s.focus_m for s in spheres(setup)),
        form=form(setup),
        plane_share=plane_share(setup),
    )
