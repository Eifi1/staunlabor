"""Does old window glass flow? A pane standing on its foot, its viscosity from a
furnace's heat down to a room's cold, and what its own weight does to it.

Old panes are sometimes thicker at the foot, and the tale is that the glass has
run down. The page lets a pane stand for an hour or for the age of the universe,
at any temperature, and looks at its foot.

**The liquid** (:func:`log_viscosity` above 537.5 °C). The Vogel-Fulcher-Tammann
equation with the constants of the German Glass Society's soda-lime-silica
Standard Glass 1, "close to flat glass in Europe around 1970" (its data sheet,
https://hvg-dgg.de/fileadmin/Standard_Glass_1_DGG.pdf):
``log₁₀ η = −1.5835 + 4331.63/(ϑ − 247.639)``, η in dPa·s, measured by the
Physikalisch-Technische Bundesanstalt between 500 and 1400 °C. One dPa·s is a
tenth of a Pa·s.

**The glass** (below). Cooled past its transformation temperature, 537.5 °C on the
same sheet, the structure no longer keeps up and stays as it was, and the
viscosity climbs much more slowly than the liquid's equation, which runs to
infinity at 247.6 °C. What it comes to in a room was worked out for a medieval glass
of Westminster Abbey: "on the order of 10²⁴ to 10²⁵ Pa·s" (Gulbiten, Mauro, Guo
and Boratav, J. Am. Ceram. Soc. 101, 2018, 5; the abstract). The page takes the
lower end, which gives the tale its best chance. **Between the two ends the
engine draws a straight line of log η over 1/T**, one fixed barrier: an
interpolation of ours, between two different glasses, and no measurement.

**The pane** (:func:`figures`). A slice at the height ``h`` carries the weight
``W`` above it, and that never changes. Pressed along one direction a viscous
body answers with three times its viscosity (Trouton's ratio), ``ρgW/(A·3η)`` a
second, and what it loses in height it gains in area: ``dA/dt = ρgW/(3η)``. So
the area grows evenly, ``A = A₀(1 + k)`` with ``k = ρ g W t/(3 η A₀)``, and the
thickness, one of its two sides, as ``√(1 + k)``. The height is what is left of
the slices, ``∫dh/(1 + k)``. Derived here.

**Left out:** that a hot pane bends and topples long before it runs, that it
sticks to its frame, its surface tension, and how it spreads once the foot has
doubled: there the figures stop.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Standard Glass 1: the equation's three numbers, for dPa·s and °C.
VFT_A = -1.5835
VFT_B_C = 4331.63
VFT_C_C = 247.639
#: Its transformation temperature, °C, and its density, kg/m³.
SETTLED_C = 537.5
DENSITY_KG_M3 = 2485.0
#: The medieval glass in a room: the lower end of 10²⁴ to 10²⁵ Pa·s. The abstract says "room temperature"; 20 °C is ours.
ROOM_LOG = 24.0
ROOM_C = 20.0
ZERO_C = 273.15
G_M_S2 = 9.81

#: How long the pane stands, s: an hour, a year, 800 and a billion years, and the age of the universe, 13.8 billion.
YEAR_S = 31_557_600.0
SPANS_S = {
    "hour": 3600.0,
    "year": YEAR_S,
    "cathedral": 800 * YEAR_S,
    "billion": 1e9 * YEAR_S,
    "universe": 13.8e9 * YEAR_S,
}
#: The pane as it was cut: its thickness at the head and at the foot, mm. Ours, 4 mm in the middle.
CUTS_MM = {"even": (4.0, 4.0), "foot": (3.0, 5.0), "head": (5.0, 3.0)}

#: What the page's sliders span.
TEMPERATURES_C = (20.0, 800.0)
HEIGHTS_M = (0.2, 3.0)
#: A foot thicker by this share is what one would notice; at this one, twice its thickness, the pane has run down.
NOTICED = 0.1
RUN_DOWN = 1.0
#: Slices of the pane, for its height, and every how manyth of them the page draws.
SLICES = 200
DRAWN = 10


@dataclass(frozen=True)
class Pane:
    temperature_c: float = 20.0
    span: str = "cathedral"
    height_m: float = 1.0
    cut: str = "even"

    def __post_init__(self) -> None:
        if self.span not in SPANS_S:
            raise ValueError(f"the time is one of {', '.join(SPANS_S)}")
        if self.cut not in CUTS_MM:
            raise ValueError(f"the cut is one of {', '.join(CUTS_MM)}")
        for name, value, (low, high) in (
            ("the temperature, °C,", self.temperature_c, TEMPERATURES_C),
            ("the height, m,", self.height_m, HEIGHTS_M),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} is {low:g} to {high:g}")


@dataclass(frozen=True)
class PaneFigures:
    #: The power of ten of the viscosity in Pa·s, and whether the structure is frozen.
    log_viscosity: float
    frozen: bool
    #: What the pane's weight presses on its foot with, Pa.
    pressure_pa: float
    #: How much thicker the foot has got, and how much lower the pane, m; None once it has run down.
    gain_m: float | None
    lost_m: float | None
    #: How long until the foot is a tenth thicker, s; and the temperature at which that takes the time chosen, °C.
    noticed_s: float
    noticed_c: float
    #: The pane's side view from the head down: the height above the foot, m, and the thickness, mm. Empty once run down.
    outline: list[tuple[float, float]]


def liquid_log(temperature_c: float) -> float:
    """The power of ten of the liquid's viscosity in Pa·s, above 247.639 °C."""
    return VFT_A - 1 + VFT_B_C / (temperature_c - VFT_C_C)


def _barrier_k() -> float:
    """The frozen glass's line: powers of ten for each 1/K."""
    return (ROOM_LOG - liquid_log(SETTLED_C)) / (1 / (ROOM_C + ZERO_C) - 1 / (SETTLED_C + ZERO_C))


def log_viscosity(temperature_c: float) -> float:
    """The power of ten of the viscosity in Pa·s: the liquid's equation, and the frozen glass's line below 537.5 °C."""
    if temperature_c >= SETTLED_C:
        return liquid_log(temperature_c)
    colder = 1 / (temperature_c + ZERO_C) - 1 / (SETTLED_C + ZERO_C)
    return liquid_log(SETTLED_C) + _barrier_k() * colder


def _temperature_at(log_eta: float) -> float:
    """Where the viscosity has this power of ten, °C: :func:`log_viscosity` turned round."""
    settled = liquid_log(SETTLED_C)
    if log_eta <= settled:
        return VFT_C_C + VFT_B_C / (log_eta - VFT_A + 1)
    return 1 / ((log_eta - settled) / _barrier_k() + 1 / (SETTLED_C + ZERO_C)) - ZERO_C


def pressure_pa(cut: str, height_m: float, depth_m: float) -> float:
    """What presses on the slice ``depth_m`` below the head of a pane ``height_m`` tall: the glass above it, over its area."""
    head, foot = CUTS_MM[cut]
    slope = (foot - head) / height_m
    above = head * depth_m + slope * depth_m * depth_m / 2
    return DENSITY_KG_M3 * G_M_S2 * above / (head + slope * depth_m)


def _slices(pane: Pane, per_pa: float) -> tuple[float, list[tuple[float, float]]]:
    """How much lower the pane has got, m, and its side view, slice by slice from the head down; ``per_pa`` is the
    stretch of time over three times the viscosity, 1/Pa."""
    head, foot = CUTS_MM[pane.cut]
    slice_m = pane.height_m / SLICES
    lost = 0.0
    #: Per slice's edge: its depth at the start, what was lost above it, its thickness now.
    edges: list[tuple[float, float, float]] = []
    for i in range(SLICES + 1):
        depth = i * slice_m
        if i % DRAWN == 0:
            k = pressure_pa(pane.cut, pane.height_m, depth) * per_pa
            thick = (head + (foot - head) * i / SLICES) * math.sqrt(1 + k)
            edges.append((depth, lost, thick))
        if i < SLICES:
            k = pressure_pa(pane.cut, pane.height_m, depth + slice_m / 2) * per_pa
            lost += slice_m * k / (1 + k)
    standing = pane.height_m - lost
    return lost, [(standing - depth + above, thick) for depth, above, thick in edges]


def figures(pane: Pane) -> PaneFigures:
    """Everything the page shows of one pane after its time."""
    log_eta = log_viscosity(pane.temperature_c)
    span = SPANS_S[pane.span]
    tough = 3 * 10**log_eta
    foot = pressure_pa(pane.cut, pane.height_m, pane.height_m)
    # √(1 + k) − 1, without losing the last digits of a k of 1e-10.
    grown = math.expm1(math.log1p(foot * span / tough) / 2)
    #: The k at which the foot is a tenth thicker.
    noticed = (1 + NOTICED) ** 2 - 1
    gain = lost = None
    outline: list[tuple[float, float]] = []
    if grown < RUN_DOWN:
        gain = grown * CUTS_MM[pane.cut][1] / 1000
        lost, outline = _slices(pane, span / tough)
    return PaneFigures(
        log_viscosity=log_eta,
        frozen=pane.temperature_c < SETTLED_C,
        pressure_pa=foot,
        gain_m=gain,
        lost_m=lost,
        noticed_s=noticed * tough / foot,
        noticed_c=_temperature_at(math.log10(foot * span / (3 * noticed))),
        outline=outline,
    )
