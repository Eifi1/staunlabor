"""The lens in steps (the page ``lighthouse``): a round glass lens before a lighthouse's lamp, whole or cut into steps, what it
weighs, and how much brighter than the bare flame its beam is.

**The glass.** The lamp stands at the focus, the distance ``f`` before the lens's flat face; the other face is so shaped that every
ray from the focus leaves level. A ray at the angle ``u`` to the axis meets the flat face at ``h = f·tan u``, runs on in the glass
at ``v`` (Snell's law, ``sin u = n·sin v``) and must leave through a face leaning by ``δ``, ``tan δ = n·sin v/(n·cos v − 1)``: the
direction alone decides, not how thick the glass is. This is the rule by which A. Fresnel reckoned his rings, as A. Stevenson gives
it (*Account of the Skerryvore Lighthouse*, 1848; there ``sin α = μ·sin ε/√(μ² − 2μ·cos ε + 1)``). Equal optical paths make it a
surface: a face that would be ``T`` thick on the axis is ``z(u) = ((n − 1)·T − f·(1/cos u − 1))/(n/cos v − 1)`` thick at the ray
``u`` (:func:`ray`).

**The steps** (:func:`rings`). The whole lens has at its rim the thickness ``e`` the joint needs, which sets its ``T``. Cut into
``N`` steps, the thickness ``T − e`` is shared out in ``N`` equal parts, and every ring has the least of them that still leaves ``e``
at its own outer edge. The rises between the rings lie along the ray that passes there, so no light from the focus meets one.

**The weight** is the glass between the flat face and the surface, summed up ray by ray (Simpson's rule), times its density.

**The beam** (:func:`figures`). A lens cannot make a flame brighter, only make it look larger: from far away, on the axis, the
whole face shines as brightly as the flame, less what the glass takes. So the beam is as many times as bright as the bare flame as
the shining face is larger than the flame (Stevenson: "the quotient of the surface of the lens divided by the surface of the
flame"). Each face throws some light back (Fresnel's formulas, unpolarized light), and the glass swallows some on the way.

**The start** is after the lens of the first order in Stevenson's Plate XII: 920 mm to the flame, a disc and ten rings out to
553 mm, 8 mm of glass at the outer edges (from the plate's radii and centres). The flame's 83 mm follow from its beam, 5° 9′ wide.
Of the glass, 4 cm swallow 22 %: Stevenson lost "somewhat less than 2/7" in such a plate, and its two faces throw back 8 %.
The plate was "an average specimen" of English crown glass, which he calls inferior; the lenses were of the purer French glass.

**Chosen:** the lens is round (the lighthouse's were square panels or drums), the steps are equally deep (Fresnel's were not quite,
and their faces were arcs of circles), the flame is an evenly bright disc and the lamp shines equally in all directions. **Left out:**
the prisms above and below the lens, colours (one refractive index), the frame, the cement in the joints, the lantern's panes and
the air.
"""

from __future__ import annotations

import math
from dataclasses import asdict, dataclass

#: The crown glass Fresnel reckoned with (Stevenson 1848; the Encyclopaedia Britannica of 1911 has the same mean value).
INDEX = 1.51
#: Soda-lime glass for windows, kg/m³ (Wikipedia, "Soda–lime glass"): the old crown glass was of this kind.
DENSITY_KG_M3 = 2530.0
#: How much glass the swallowed share is stated for, mm: the thickness of Stevenson's sample.
SAMPLE_MM = 40.0
#: Simpson's panels in one ring, and the halvings that find a ring's edge.
PANELS = 32
HALVINGS = 60
MAX_STEPS = 40

#: What the sliders allow.
RANGES: dict[str, tuple[float, float]] = {
    "steps": (1, MAX_STEPS),
    "angle_deg": (20, 80),
    "focal_mm": (150, 1330),
    "edge_mm": (3, 20),
    "murk_percent": (0, 30),
    "flame_mm": (10, 100),
}


@dataclass(frozen=True)
class Look:
    """A lens of ``steps`` steps (1: whole), seen from the lamp under ``angle_deg``, at ``focal_mm``, ``edge_mm`` thick at each
    ring's outer edge; 4 cm of its glass swallow ``murk_percent`` of the light; the flame is ``flame_mm`` wide."""

    steps: int = 11
    angle_deg: float = 62.0
    focal_mm: float = 920.0
    edge_mm: float = 8.0
    murk_percent: float = 22.0
    flame_mm: float = 83.0


@dataclass(frozen=True)
class Ring:
    """One ring (the first is the disc in the middle): the angles of its inner and outer ray, the thickness on the axis its face
    would have, and where its shining face begins and ends, seen along the axis."""

    from_rad: float
    to_rad: float
    axis_mm: float
    from_mm: float
    to_mm: float


@dataclass(frozen=True)
class Figures:
    """What the page reads: the lens cut into steps beside the whole one."""

    width_mm: float
    kg: float
    whole_kg: float
    saved_percent: float
    thickest_mm: float
    whole_mm: float
    gain: float
    whole_gain: float
    lost_percent: float
    slope_deg: float
    beam_deg: float
    caught_percent: float


def _check(look: Look) -> None:
    for key, value in asdict(look).items():
        low, high = RANGES[key]
        if not low <= value <= high:
            raise ValueError(f"{key} must be {low:g} to {high:g}")
    if look.steps != int(look.steps):
        raise ValueError("steps must be a whole number")


def _inside(u: float) -> float:
    """The ray's angle in the glass."""
    return math.asin(math.sin(u) / INDEX)


def _axis_mm(look: Look, u: float) -> float:
    """How thick on the axis a face must be that is ``edge_mm`` thick where the ray ``u`` leaves."""
    lead = look.focal_mm * (1 / math.cos(u) - 1)
    return (look.edge_mm * (INDEX / math.cos(_inside(u)) - 1) + lead) / (INDEX - 1)


def ray(look: Look, axis_mm: float, u: float) -> tuple[float, float]:
    """Where the ray ``u`` leaves a face ``axis_mm`` thick on the axis: the glass's thickness there, and how far from the axis."""
    v = _inside(u)
    depth = ((INDEX - 1) * axis_mm - look.focal_mm * (1 / math.cos(u) - 1)) / (INDEX / math.cos(v) - 1)
    return depth, look.focal_mm * math.tan(u) + depth * math.tan(v)


def _edge(look: Look, axis_mm: float, outermost: float) -> float:
    """The ray at whose exit a face ``axis_mm`` thick on the axis is down to ``edge_mm``."""
    low, high = 0.0, outermost
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if _axis_mm(look, middle) < axis_mm:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def rings(look: Look) -> list[Ring]:
    """The lens's rings from the middle outwards."""
    _check(look)
    outermost = math.radians(look.angle_deg) / 2
    rise = (_axis_mm(look, outermost) - look.edge_mm) / look.steps
    found: list[Ring] = []
    start = 0.0
    for number in range(1, int(look.steps) + 1):
        axis = look.edge_mm + number * rise
        end = outermost if number == look.steps else _edge(look, axis, outermost)
        found.append(Ring(start, end, axis, ray(look, axis, start)[1], ray(look, axis, end)[1]))
        start = end
    return found


def _through(look: Look, u: float, depth: float) -> float:
    """The share of the light that comes through along the ray ``u``: past both faces and ``depth`` of glass."""
    v = _inside(u)
    slope = math.atan2(INDEX * math.sin(v), INDEX * math.cos(v) - 1)
    share = (1 - look.murk_percent / 100) ** (depth / math.cos(v) / SAMPLE_MM)
    for outside, inside in ((u, v), (slope, slope - v)):
        near, far = math.cos(outside), math.cos(inside)
        across = ((near - INDEX * far) / (near + INDEX * far)) ** 2
        along = ((INDEX * near - far) / (INDEX * near + far)) ** 2
        share *= 1 - (across + along) / 2
    return share


def _sums(look: Look) -> tuple[float, float, float]:
    """Glass, mm³; the shining face, mm²; and that face with every bit weighed by the light that comes through it, mm²."""
    glass = face = bright = 0.0
    for ring in rings(look):
        step = (ring.to_rad - ring.from_rad) / PANELS
        for i in range(PANELS + 1):
            u = ring.from_rad + i * step
            v = _inside(u)
            depth, out = ray(look, ring.axis_mm, u)
            weight = step / 3 * (1 if i in (0, PANELS) else 4 if i % 2 else 2)
            height, height_u = look.focal_mm * math.tan(u), look.focal_mm / math.cos(u) ** 2
            lean = math.tan(v)
            lean_u = math.cos(u) / (INDEX * math.cos(v) ** 3)
            slope = INDEX * math.sin(v) / (INDEX * math.cos(v) - 1)
            # How the exit moves with the ray: along the face, which leans by `slope`.
            out_u = (height_u + depth * lean_u) / (1 + slope * lean)
            glass += (
                weight
                * math.tau
                * (
                    height * height_u * depth
                    + (height * lean_u + lean * height_u) * depth**2 / 2
                    + lean * lean_u * depth**3 / 3
                )
            )
            face += weight * math.tau * out * out_u
            bright += weight * math.tau * out * out_u * _through(look, u, depth)
    return glass, face, bright


def figures(look: Look) -> Figures:
    """The lens in steps and the whole one: glass, beam and what is lost."""
    whole = Look(**{**asdict(look), "steps": 1})
    cut, solid = rings(look), rings(whole)
    glass, face, bright = _sums(look)
    whole_glass, _, whole_bright = _sums(whole)
    half = math.radians(look.angle_deg) / 2
    v = _inside(half)
    flame = math.pi * look.flame_mm**2 / 4
    return Figures(
        width_mm=2 * cut[-1].to_mm,
        kg=glass * 1e-9 * DENSITY_KG_M3,
        whole_kg=whole_glass * 1e-9 * DENSITY_KG_M3,
        saved_percent=100 * (1 - glass / whole_glass),
        thickest_mm=cut[0].axis_mm,
        whole_mm=solid[0].axis_mm,
        gain=bright / flame,
        whole_gain=whole_bright / flame,
        lost_percent=100 * (1 - bright / face),
        slope_deg=math.degrees(math.atan2(INDEX * math.sin(v), INDEX * math.cos(v) - 1)),
        beam_deg=2 * math.degrees(math.asin(look.flame_mm / 2 / look.focal_mm)),
        caught_percent=50 * (1 - math.cos(half)),
    )
