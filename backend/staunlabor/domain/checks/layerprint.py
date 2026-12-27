"""The hollow ball from a 3D printer, checked: the thread's cross-section, the wall's weight, the spool's length and the height of the
steps against the sources' formulas; and, worked out from them, the slope at which half a thread still rests and the plastic that
the supports leave inside the ball.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import layer_printing as engine

_LIVESU = "https://arxiv.org/abs/1705.03811"
_LIVESU_CITE = (
    "Livesu, Ellero, Martínez, Lefebvre, Attene, “From 3D Models to 3D Prints: an Overview of the Processing Pipeline”"
)

_HALF_WIDTH = Source(
    cite=f"{_LIVESU_CITE}, section 3.3.1",
    url=_LIVESU,
    quote="verifying whether each deposited segment is supported by at least half its width from below.",
)
_SUPPORT = Source(
    cite=f"{_LIVESU_CITE}, section 3.3.1",
    url=_LIVESU,
    quote="for filament printers the traditional approach consists in extruding the mesh facets requiring support downward, thus "
    "defining a large support volume. The support volume is usually printed with a weak infill pattern",
)
_CUSP = Source(
    cite=f"{_LIVESU_CITE}, section 2.2.1, equation (1)",
    url=_LIVESU,
    quote="the maximum distance between the manufactured part’s surface and the design surface [AAD98]. It depends on the layer "
    "thickness l and the angle θ between the local surface orientation and the build direction (Figure 2b), namely h = l |cos θ|",
)
_PRUSA = Source(
    cite="Prusa Research, Help, “Modeling with 3D printing in mind”",
    url="https://help.prusa3d.com/article/modeling-with-3d-printing-in-mind_164135",
    quote="A 3D printer can cleanly print overhanging structures with an angle between 45 and 60 degrees, depending on your nozzle "
    "diameter and settings.",
)
_THREAD = Source(
    cite="Slic3r Manual, “Flow Math”",
    url="https://manual.slic3r.org/advanced/flow-math",
    quote="Slic3r assumes that the cross-sectional shape of an extrusion is a rectangle with semicircular ends.",
)
_SHELL = Source(
    cite="Wikipedia, “Spherical shell”, Volume",
    url="https://en.wikipedia.org/wiki/Spherical_shell",
    quote="The volume of a spherical shell is the difference between the enclosed volume of the outer sphere and the enclosed volume "
    "of the inner sphere: V = 4/3 π R^3 − 4/3 π r^3",
)
_SPOOL = Source(
    cite="MatterHackers, “How long is a spool of filament?” (its table has 1.24 g/cm³ for PLA)",
    url="https://help.matterhackers.com/article/16-how-long-is-a-spool-of-filament",
    quote="Length (m) = ( Mass (g) / Density (g/cm3) ) / ( π (3.14159) * (Diameter (mm) / 2)2 )",
)


def _setting(**changed: float | str) -> dict[str, float | str]:
    start: dict[str, float | str] = {
        "way": "whole",
        "diameter_mm": 40.0,
        "wall_mm": 2.0,
        "layer_mm": 0.2,
        "width_mm": 0.45,
    }
    return {**start, "support": "on", "done_pct": 100.0, **changed}


def _figures(layer_mm: float = 0.2, width_mm: float = 0.45, done_pct: float = 100.0) -> engine.Figures:
    return engine.figures(engine.Setup(layer_mm=layer_mm, width_mm=width_mm, done_pct=done_pct))


def _metres_a_kilogram() -> float:
    found = _figures()
    return 1000 * found.filament_m / (found.wall_g + found.outside_g + found.inside_g)


#: The sine of the steepest slope that holds at the page's start, by hand: a right triangle 0.225 wide and 0.2 high.
_SINE = 0.225 / math.hypot(0.225, 0.2)

CASES: tuple[Case, ...] = (
    Case(
        key="slope",
        unit="°",
        expected=lambda: 45.0,
        measured=lambda: _figures(0.25, 0.5).limit_deg,
        tolerance=1e-6,
        sources=(_HALF_WIDTH, _PRUSA),
        derived=True,
        setting=_setting(layer_mm=0.25, width_mm=0.5),
    ),
    Case(
        key="thread",
        unit="mm²",
        expected=lambda: 0.2 * 0.25 + math.pi * 0.1**2,
        measured=lambda: engine.thread_mm2(0.2, 0.45),
        tolerance=1e-6,
        sources=(_THREAD,),
        setting=_setting(),
    ),
    Case(
        key="wall",
        unit="g",
        expected=lambda: 4 / 3 * math.pi * (2.0**3 - 1.8**3) * 1.24,
        measured=lambda: _figures().wall_g,
        # The layers' rings, each as wide as the ball at its middle, hold a little more than the round shell.
        tolerance=1e-4,
        sources=(_SHELL, _SPOOL),
        setting=_setting(),
    ),
    Case(
        key="spool",
        unit="m",
        expected=lambda: 1000 / 1.24 / (math.pi * (1.75 / 2) ** 2),
        measured=_metres_a_kilogram,
        tolerance=1e-6,
        sources=(_SPOOL,),
        setting=_setting(),
    ),
    Case(
        key="ridge",
        unit="mm",
        expected=lambda: 0.2 * 14.1 / 20,
        # Layer 171 of 200: its middle is 14.1 mm above the ball's.
        measured=lambda: _figures(done_pct=85.5).ridge_mm or math.nan,
        tolerance=1e-6,
        sources=(_CUSP,),
        setting=_setting(done_pct=85.5),
    ),
    Case(
        key="inside",
        unit="g",
        expected=lambda: 0.2 * 1.24 * 4 / 3 * math.pi * 1.8**3 * (1 - _SINE**3),
        measured=lambda: _figures().inside_g,
        # The zone's edge falls between two layers: less than a layer's worth of the support's outer ring.
        tolerance=0.02,
        sources=(_SUPPORT, _HALF_WIDTH),
        derived=True,
        setting=_setting(),
    ),
)
