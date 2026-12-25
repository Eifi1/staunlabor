"""The dune that hums: a grain falls over its neighbour some hundred times a second, and the dune sings if they fall in step.

**The beat.** In an avalanche each layer of grains slides over the one below, and every grain has to climb over the next
and drops behind it. How often it does so a second is the shear rate, ``f = 0.4·√(g/d)`` (:func:`beat`; Douady and others
2006, arXiv nlin/0412047, after experiments and theory they cite), ``d`` the grain's diameter: nothing else of the dune
stands in it. The shear is the same all through the layer, so its surface runs at ``U = f·H``, ``H`` the layer's thickness.

**In step.** Out of step the grains' ups and downs cancel. In step the whole surface goes up and down like a loudspeaker's
cone. On the dune at Tarfaya (Morocco) the sound stopped below a surface speed of 0.23 m/s (the same paper); the model
takes that for every grain size, though the paper says it differs from place to place. *Why* the grains fall in step is
disputed: a resonance in the sliding layer (Douady), surface waves (Andreotti 2004), neither (Dagois-Bohy and others 2010).

**The drawing's six layers** (:func:`turns`, :func:`surface`). A layer lies in the hollows of the one below, climbs until
grain stands on grain and falls into the next hollows: plain geometry of equal balls in a row, a rise of ``1 − √3/2`` of a
diameter. In step all six climb together; out of step they start a sixth of a beat apart. In mixed sand, the largest grain
twice as wide as the smallest, each layer has a grain size and so a beat of its own; that each layer is of one size is the
model's simplification.

**The other account** (:func:`layer_tone`; Vriend and others 2007, doi 10.1029/2007GL030276, equation 2). The dry sand on top
is a waveguide between the air and faster sand below; its depth sets the tone, whatever the grains. Sound's speeds in the
two sands are those of that paper's table for one place and day.

**What it leaves out.** Dampness and the grains' skin, which decide whether a sand sings at all; the plug that rides on a
thin sheared band in thick avalanches (seen by Andreotti's and Dagois-Bohy's groups), so that ``U = f·H`` holds for the
sheared part alone; the loudness; and how the falling in step comes about.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Gravity, m/s², and the shear rate of an avalanche over ``√(g/d)``.
GRAVITY = 9.81
BEAT = 0.4
#: The surface speed, m/s, below which the avalanche at Tarfaya fell silent.
SINGS_FROM_MS = 0.23
#: How many layers of grains are drawn and heard.
LAYERS = 6
#: The largest grain over the smallest in the mixed sand, and the six sizes' order from the bottom layer up.
MIXED = 2.0
ORDER = (3, 0, 5, 1, 4, 2)
#: Sound's speed in the dry layer and in the sand below it, m/s (Vriend and others 2007, table 1, 12 September, shot B, up).
DRY_MS = 230.0
BELOW_MS = 300.0
#: The sliders' ends: the grain, mm, the sliding layer, mm, and the dry layer, m.
GRAIN_MM = (0.15, 0.35)
FLOW_MM = (1.0, 8.0)
DRY_M = (1.0, 4.0)

#: Six dunes: the grain, mm, and the tone, Hz (Andreotti, Bonneau and Clément 2007, arXiv 0710.1815, table I).
DUNES = ((0.2, 92.8), (0.163, 103.0), (0.21, 87.0), (0.27, 75.0), (0.34, 63.0), (0.183, 90.0))
#: The big Dumont dune at twelve places and days: the tone calculated from the layer and the one measured, Hz, each with
#: its error (Vriend and others 2007, table 1).
DUMONT = (
    (90.0, 30.0, 92.0, 5.0),
    (93.0, 34.0, 92.0, 5.0),
    (71.0, 18.0, 92.0, 5.0),
    (60.0, 21.0, 92.0, 5.0),
    (94.0, 26.0, 86.0, 5.0),
    (101.0, 36.0, 84.0, 8.0),
    (136.0, 41.0, 84.0, 10.0),
    (70.0, 24.0, 82.0, 6.0),
    (92.0, 25.0, 81.0, 5.0),
    (105.0, 42.0, 83.0, 6.0),
    (111.0, 31.0, 84.0, 4.0),
    (60.0, 18.0, 85.0, 4.0),
)


@dataclass(frozen=True)
class Dune:
    """The slope: its ``sand``, ``even`` or ``mixed``, the grain's diameter, mm (the middle one's of a mixed sand), the
    thickness of the sliding layer, mm, and the depth of the dry sand under it, m, for the other account."""

    sand: str = "even"
    grain_mm: float = 0.16
    flow_mm: float = 5.0
    dry_m: float = 1.7

    def __post_init__(self) -> None:
        if self.sand not in ("even", "mixed"):
            raise ValueError("the sand is even or mixed")
        for value, (low, high), name in (
            (self.grain_mm, GRAIN_MM, "the grain in millimetres"),
            (self.flow_mm, FLOW_MM, "the sliding layer in millimetres"),
            (self.dry_m, DRY_M, "the dry sand in metres"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name}: {low:g} to {high:g}")


@dataclass(frozen=True)
class DuneFigures:
    """The page's figures: the beat of the (middle) grain, Hz, the slowest and the fastest layer's; how many grains thick
    the sliding layer is; its surface's speed, m/s, and the least thickness, mm, that falls in step; whether it does; and
    the tone of the other account, Hz."""

    tone_hz: float
    low_hz: float
    high_hz: float
    grains: float
    surface_ms: float
    least_mm: float
    in_step: bool
    layer_hz: float


def beat(grain_mm: float) -> float:
    """How often a grain falls over the next, Hz: ``0.4·√(g/d)``."""
    return BEAT * math.sqrt(GRAVITY / (grain_mm / 1000))


def sizes(dune: Dune) -> tuple[float, ...]:
    """The grain of each drawn layer, mm, from the bottom up: all alike, or spread evenly in ratio over ``MIXED``."""
    if dune.sand == "even":
        return (dune.grain_mm,) * LAYERS
    return tuple(dune.grain_mm * MIXED ** (0.5 - place / (LAYERS - 1)) for place in ORDER)


def layer_tone(dry_m: float) -> float:
    """The tone of a dry layer ``dry_m`` deep as a waveguide, Hz: ``c₁ / (2H·√(1 − (c₁/c₂)²))``."""
    return DRY_MS / (2 * dry_m * math.sqrt(1 - (DRY_MS / BELOW_MS) ** 2))


def figures(dune: Dune) -> DuneFigures:
    """The page's figures for ``dune``."""
    tone = beat(dune.grain_mm)
    beats = [beat(size) for size in sizes(dune)]
    surface = tone * dune.flow_mm / 1000
    return DuneFigures(
        tone_hz=tone,
        low_hz=min(beats),
        high_hz=max(beats),
        grains=dune.flow_mm / dune.grain_mm,
        surface_ms=surface,
        least_mm=1000 * SINGS_FROM_MS / tone,
        in_step=surface >= SINGS_FROM_MS,
        layer_hz=layer_tone(dune.dry_m),
    )


def turns(dune: Dune, seconds: float) -> tuple[float, ...]:
    """How many grains each drawn layer has fallen over since the start, from the bottom up; out of step they start apart."""
    apart = 0.0 if figures(dune).in_step else 1 / LAYERS
    return tuple(beat(size) * seconds + k * apart for k, size in enumerate(sizes(dune)))


def lift(turned: float) -> float:
    """How far a layer stands above its hollows, in grain diameters: nothing at a whole number, ``1 − √3/2`` half-way."""
    part = turned - math.floor(turned)
    aside = 0.5 - min(part, 1 - part)
    return math.sqrt(1 - aside**2) - math.sqrt(0.75)


def surface(dune: Dune, seconds: float) -> float:
    """How far the surface of the six drawn layers stands above its lowest, in grain diameters."""
    return sum(lift(turned) for turned in turns(dune, seconds))
