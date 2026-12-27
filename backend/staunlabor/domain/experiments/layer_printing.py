"""The hollow ball from a 3D printer (the page ``layerprint``): a ball cut into flat layers, each laid as a thread of plastic on the
one beneath, and where the thread finds nothing beneath it.

**The layers.** A ball ``D`` across with a wall ``t`` thick, sliced ``h`` high. Every layer is a ring as wide as the ball and its
hollow are at the layer's middle: ``r = √(R² − z²)``. The height is rounded to whole layers, the same number above and below the
middle.

**What holds.** A layer whose rim reaches further than the one beneath lets its outermost thread overhang by
``Δ = h·tan α``, ``α`` the surface's slope from the vertical. A thread is taken to hold if at least half its width ``w`` lies on the
thread beneath, the test that Livesu et al. (*From 3D Models to 3D Prints*, arXiv:1705.03811, section 3.3.1) report from another
work; so the steepest slope is ``tan α = w/(2h)``. The outside of the ball leans out below its middle, the ceiling of the hollow
closes in above it, and both grow flat, so each has a zone that does not hold. Prusa's guide has 45 to 60° "depending on your nozzle
diameter and settings", and up to 75° with strong cooling. The rule is a model of the geometry alone: at the start's 48° a well cooled printer does better,
and with layers of 0.05 mm the model's 77° go beyond what the maker states.

**Supports** stand under those zones, from the plate or from the hollow's floor, printed loosely: ``FILL`` of their room is plastic,
a value chosen here. What stands inside a ball printed whole stays there; two halves are open, with the cut on the plate
(``domes``) or on top (``bowls``).

**Thread and time.** The thread is a rectangle with half circles for ends (Slic3r's manual, "Flow Math"), laid at ``SPEED_MM_S``, a
value chosen here. The surface's steps, square to it, are ``h·|cos θ|`` high (Livesu et al., equation 1).

Left out: bridges (short spans a thread crosses in the air), infill, the first layer's squeeze, travel without printing, slowing
down in curves, warping, layer heights that change on the way. No route: the page asks the port (``simulate/layerprint.ts``).
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

Way = Literal["whole", "domes", "bowls"]
Support = Literal["on", "off"]

WAYS: tuple[Way, ...] = ("whole", "domes", "bowls")
DIAMETER_MM = (20.0, 100.0)
WALL_MM = (1.0, 5.0)
LAYER_MM = (0.05, 0.3)
WIDTH_MM = (0.4, 0.8)
#: The filament on the spool: its diameter, and PLA's density in g/cm³.
FILAMENT_MM = 1.75
DENSITY = 1.24
#: Chosen for the page: how fast the thread is laid, and how much of a support's room is plastic.
SPEED_MM_S = 60.0
FILL = 0.2
#: A step this much over half a thread is still half a thread: rounding, in mm.
_HAIR = 1e-9


@dataclass(frozen=True)
class Setup:
    """How the ball is printed, its diameter and wall, the layers' height and the thread's width, in mm, whether supports are
    printed, and how far the print has come, in percent of its layers."""

    way: Way = "whole"
    diameter_mm: float = 40.0
    wall_mm: float = 2.0
    layer_mm: float = 0.2
    width_mm: float = 0.45
    support: Support = "on"
    done_pct: float = 0.0

    def __post_init__(self) -> None:
        if self.way not in WAYS:
            raise ValueError("the ball is printed whole, as two domes or as two bowls")
        if not DIAMETER_MM[0] <= self.diameter_mm <= DIAMETER_MM[1]:
            raise ValueError("the ball is 20 to 100 mm across")
        if not WALL_MM[0] <= self.wall_mm <= WALL_MM[1]:
            raise ValueError("the wall is 1 to 5 mm thick")
        if not LAYER_MM[0] <= self.layer_mm <= LAYER_MM[1]:
            raise ValueError("a layer is 0.05 to 0.3 mm high")
        if not WIDTH_MM[0] <= self.width_mm <= WIDTH_MM[1]:
            raise ValueError("a thread is 0.4 to 0.8 mm wide")
        if self.support not in ("on", "off"):
            raise ValueError("supports are on or off")
        if not 0 <= self.done_pct <= 100:
            raise ValueError("0 to 100 percent are printed")


@dataclass(frozen=True)
class Rim:
    """One layer: its height above the ball's middle, its outer and inner radius, and how far it reaches past the layer beneath,
    outwards and into the hollow, in mm."""

    z_mm: float
    outer_mm: float
    inner_mm: float
    out_mm: float
    in_mm: float


@dataclass(frozen=True)
class Figures:
    #: The layers of one piece, and how many are printed.
    layers: int
    printed: int
    #: The steepest slope that holds, from the vertical.
    limit_deg: float
    #: How many layers of a piece reach out over more than half a thread, and how many of those are printed.
    hanging: int
    hung: int
    #: How far the supports reach: outside, from the axis to where they end; inside, the same. 0 without any.
    outside_mm: float
    inside_mm: float
    #: The plastic of the wall and of the supports outside and inside, all pieces together; the filament and the time for it all.
    wall_g: float
    outside_g: float
    inside_g: float
    filament_m: float
    minutes: float
    #: The last layer printed: how far it reaches past the one beneath, the share of its outermost thread that lies on it, and the
    #: height of the step on the ball's outside, square to the surface. None before the first.
    step_mm: float | None
    held: float | None
    ridge_mm: float | None


def _radius(ball_mm: float, z_mm: float) -> float:
    return math.sqrt(max(0.0, ball_mm**2 - z_mm**2))


def rims(setup: Setup) -> tuple[Rim, ...]:
    """The layers of one piece, from the plate up."""
    radius = setup.diameter_mm / 2
    hollow = radius - setup.wall_mm
    half = math.floor(radius / setup.layer_mm + 0.5)
    first = 0 if setup.way == "domes" else -half
    last = 0 if setup.way == "bowls" else half
    found: list[Rim] = []
    for k in range(first, last):
        z = (k + 0.5) * setup.layer_mm
        outer, inner = _radius(radius, z), _radius(hollow, z)
        below = found[-1] if found else None
        out = max(0.0, outer - below.outer_mm) if below else 0.0
        closing = max(0.0, below.inner_mm - inner) if below else 0.0
        found.append(Rim(z, outer, inner, out, closing))
    return tuple(found)


def thread_mm2(layer_mm: float, width_mm: float) -> float:
    """The thread's cross-section: a rectangle with half circles for ends."""
    return layer_mm * (width_mm - layer_mm) + math.pi * layer_mm**2 / 4


def _reaches(setup: Setup, layers: tuple[Rim, ...]) -> tuple[float, float]:
    """From the axis to the supports' edge, outside and inside."""
    most = setup.width_mm / 2 + _HAIR
    outside = max((rim.outer_mm for rim in layers if rim.out_mm > most), default=0.0)
    inside = max((rim.inner_mm + rim.in_mm for rim in layers if rim.in_mm > most), default=0.0)
    return outside, inside


def figures(setup: Setup) -> Figures:
    """The page's numbers."""
    layers = rims(setup)
    printed = math.floor(len(layers) * setup.done_pct / 100 + 0.5)
    most = setup.width_mm / 2 + _HAIR
    hangs = [max(rim.out_mm, rim.in_mm) > most for rim in layers]
    outside, inside = _reaches(setup, layers) if setup.support == "on" else (0.0, 0.0)
    # Grams a square millimetre of a layer, over all pieces; the areas below leave out their π.
    grams = math.pi * setup.layer_mm * DENSITY / 1000 * (1 if setup.way == "whole" else 2)
    wall_g = grams * sum(rim.outer_mm**2 - rim.inner_mm**2 for rim in layers)
    # Below the zone that leans out, the support fills the ring between the ball and the zone's edge.
    outside_g = grams * FILL * sum(max(0.0, outside**2 - rim.outer_mm**2) for rim in layers if rim.z_mm < 0)
    inside_g = grams * FILL * sum(min(inside, rim.inner_mm) ** 2 for rim in layers)
    plastic_mm3 = (wall_g + outside_g + inside_g) / DENSITY * 1000
    step = held = ridge = None
    if printed > 0:
        top = layers[printed - 1]
        step = max(top.out_mm, top.in_mm)
        held = max(0.0, 1 - step / setup.width_mm)
        ridge = setup.layer_mm * min(1.0, abs(top.z_mm) / (setup.diameter_mm / 2))
    return Figures(
        layers=len(layers),
        printed=printed,
        limit_deg=math.degrees(math.atan(setup.width_mm / (2 * setup.layer_mm))),
        hanging=sum(hangs),
        hung=sum(hangs[:printed]),
        outside_mm=outside,
        inside_mm=inside,
        wall_g=wall_g,
        outside_g=outside_g,
        inside_g=inside_g,
        filament_m=plastic_mm3 / (math.pi * FILAMENT_MM**2 / 4) / 1000,
        minutes=plastic_mm3 / thread_mm2(setup.layer_mm, setup.width_mm) / SPEED_MM_S / 60,
        step_mm=step,
        held=held,
        ridge_mm=ridge,
    )
