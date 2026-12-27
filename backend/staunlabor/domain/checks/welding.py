"""The seam of liquid steel, checked: the heat a millimetre of seam gets, against the formula welders use; how deep a thick
plate melts, against Rosenthal's equation solved by hand; the same against a weld measured at Lehigh University in 1962; how
broad a thin plate melts, against his other equation, for a line through the plate; the strip of liquid that its skin holds
up (derived); and the fastest pace that still goes through 5 mm, against the same heat reckoned as waves across the plate
instead of mirrored arcs (derived).

Rosenthal's papers are sold and were not read: both equations are taken from Fuerschbach and Eisler, who fitted them to
welds and so found the steel's two values. The task's article "Heat-affected zone" of Wikipedia has the formula for the
heat; the efficiency is TWI's, which that article cites.

The page draws the browser port (``simulate/welding.ts``), held to this engine by ``simulate/cases``. The expected values
are the sources' formulas worked by hand, never the engine's.
"""

from __future__ import annotations

import math
from collections.abc import Callable

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import arc_welding as engine

_HEAT = Source(
    cite="Wikipedia, “Heat-affected zone” (after TWI, “What is the difference between heat input and arc energy?”)",
    url="https://en.wikipedia.org/wiki/Heat-affected_zone",
    quote="where Q = heat input (kJ/mm), V = voltage (V), I = current (A), and S = welding speed (mm/min). The efficiency is "
    "dependent on the welding process used, with gas tungsten arc welding having a value of 0.6, shielded metal arc "
    "welding and gas metal arc welding having a value of 0.8, and submerged arc welding 1.0.",
)
_SANDIA = (
    "P. W. Fuerschbach and G. R. Eisler, “Determination of Material Properties for Welding Models by Means of Arc Weld "
)
_ROSENTHAL = Source(
    cite=_SANDIA
    + "Experiments”, 6th Intl. Trends in Welding Research, 2002 (Sandia National Laboratories), equations 1 and 2",
    url="https://smartweld.sourceforge.net/Pdf_docs/Trends02.pdf",
    quote="Effective values of thermal conductivity (k) and thermal diffusivity (α) were calculated using Rosenthal's "
    "moving heat source solutions (1) and (2) to the conduction heat flow theory, where T is the melting temperature (for "
    "the melt contour), r is the resultant distance to a point on the melt contour from the origin",
)
_STEEL = Source(
    cite=_SANDIA
    + "Experiments”, 2002, table 1 (liquidus °C, diffusivity mm²/s, conductivity W/mK, enthalpy of melting J/mm³)",
    url="https://smartweld.sourceforge.net/Pdf_docs/Trends02.pdf",
    quote="HY 80 steel ref. 4. 1503 6.2 44 10.4 ref. 6.",
)
_GUREV = Source(
    cite="H. S. Gurev, “Solidification Phenomena in Steel Weld Metal”, dissertation, Lehigh University, 1962, table III, weld A-8 (amps, volts, inches "
    "a minute, penetration and width in inches; a plate one inch thick)",
    url="https://preserve.lehigh.edu/system/files/derivatives/coverpage/427227.pdf",
    quote="A-8 300 24 15 0.207 0.534",
)
_MIRROR = Source(
    cite="A. C. Nunes and B. Coan, “Stability of Full Penetration, Flat Position Weld Pools”, NASA Marshall Space Flight Center",
    url="https://ntrs.nasa.gov/api/citations/20000004381/downloads/20000004381.pdf",
    quote="A plate with a bottom can be approximated by linear array of point sources spaced at twice the thickness of the "
    "plate. Two planes of symmetry perpendicular to the linear array model the plate surfaces.",
)
_HELD = Source(
    cite="A. C. Nunes and B. Coan, “Stability of Full Penetration, Flat Position Weld Pools”, NASA Marshall Space Flight Center",
    url="https://ntrs.nasa.gov/api/citations/20000004381/downloads/20000004381.pdf",
    quote="The liquid metal of a fully penetrating weld pool in the flat position is held in place by the surface tension of "
    "the liquid on the root surface of the pool.",
)
_SKIN = Source(
    cite="J. J. Blecher, T. A. Palmer and T. DebRoy, “Mitigation of Root Defect in Laser and Hybrid Laser-Arc Welding”, "
    "Welding Journal 94(3), 2015, 73-s to 82-s, appendix A",
    url="https://modeling.matse.psu.edu/research_files/papers/2015WJ_Blecher.pdf",
    quote="For those welds made on plates containing oxide scale on the bottom surface, the surface tension was taken as "
    "0.88 N/m (Ref. 21), a value consistent with oxygen impurities in iron.",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_K = 44.0
_A = 6.2e-6
_TOP = 1503.0 - 23.0


def _setting(plate_mm: float, current_a: float, speed_mm_s: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the plate, the current and the pace."""
    return {"plate_mm": plate_mm, "current_a": current_a, "speed_mm_s": speed_mm_s}


def _figures(plate_mm: float, current_a: float, speed_mm_s: float) -> engine.WeldingFigures:
    return engine.figures(engine.Setup(plate_mm, current_a, speed_mm_s))


def _most(f: Callable[[float], float], low: float, high: float) -> float:
    """The largest value of a function with one summit, by thirds."""
    for _ in range(80):
        a, b = low + (high - low) / 3, high - (high - low) / 3
        low, high = (a, high) if f(a) < f(b) else (low, b)
    return f((low + high) / 2)


def _k0(x: float) -> float:
    """The Bessel function K₀ from its integral, ∫ e^(−x·cosh t) dt from naught on, by the trapezoid rule."""
    step = 0.05
    return step * (math.exp(-x) / 2 + sum(math.exp(-x * math.cosh(i * step)) for i in range(1, 280)))


def _thick() -> float:
    """r is given, ξ follows from the equation, and the aside √(r² − ξ²) is largest at the pool's edge: 3.40 mm."""
    c, at_one = 0.010 / (2 * _A), 0.8 * 24 * 300 / (2 * math.pi * _K * _TOP)

    def aside(r: float) -> float:
        xi = math.log(at_one / r) / c - r
        return math.sqrt(max(0.0, r * r - xi * xi))

    return 1000 * _most(aside, at_one * 1e-3, at_one)


def _thin() -> float:
    """The same with a line through the plate, e^(−cξ)·K₀(c·r) in place of e^(−c(ξ + r))/r: the whole breadth, mm."""
    c, at_one = 0.010 / (2 * _A), 0.8 * 24 * 200 / (2 * math.pi * _K * 0.002 * _TOP)

    def aside(r: float) -> float:
        xi = math.log(at_one * _k0(c * r)) / c
        return math.sqrt(max(0.0, r * r - xi * xi))

    return 2000 * _most(aside, 1e-3, 1.5e-2)


def _waves() -> float:
    """The pace at which the underside of 5 mm, 200 A over it, just melts: the heat as a mean over the thickness and twelve
    cosine waves across it, each dying away behind the arc with its own K₀; the pace by halving, mm/s."""
    d, power = 0.005, 0.8 * 24 * 200

    def hottest(v: float) -> float:
        c = v / (2 * _A)

        def under(back: float) -> float:
            waves = sum((-1) ** n * _k0(back * math.hypot(c, n * math.pi / d)) for n in range(1, 13))
            return power / (2 * math.pi * _K * d) * math.exp(c * back) * (_k0(c * back) + 2 * waves)

        a, b = 0.002, 0.03
        for _ in range(26):
            one, two = a + (b - a) / 3, b - (b - a) / 3
            a, b = (one, b) if under(one) < under(two) else (a, two)
        return under((a + b) / 2)

    low, high = 0.004, 0.009
    for _ in range(26):
        middle = (low + high) / 2
        low, high = (middle, high) if hottest(middle) > _TOP else (low, middle)
    return 1000 * low


CASES: tuple[Case, ...] = (
    Case(
        key="heat",
        unit="kJ/mm",
        # 24 V · 200 A · 60 / (330 mm/min · 1000) · 0.8.
        expected=lambda: 24 * 200 * 60 / (330 * 1000) * 0.8,
        measured=lambda: _figures(5.0, 200.0, 5.5).energy_kj_mm,
        tolerance=1e-9,
        sources=(_HEAT,),
        setting=_setting(5.0, 200.0, 5.5),
    ),
    Case(
        key="thick",
        unit="mm",
        expected=_thick,
        measured=lambda: _figures(12.0, 300.0, 10.0).depth_mm,
        # The equation knows no underside; that of a 12 mm plate hardly counts at this pace.
        tolerance=1e-4,
        sources=(_ROSENTHAL, _STEEL),
        setting=_setting(12.0, 300.0, 10.0),
    ),
    Case(
        key="measured",
        unit="mm",
        expected=lambda: 0.207 * 25.4,
        measured=lambda: _figures(12.0, 300.0, 6.35).depth_mm,
        # A real pool flows and the arc presses into it; the plate was 25.4 mm thick.
        tolerance=0.25,
        sources=(_GUREV,),
        setting=_setting(12.0, 300.0, 6.35),
    ),
    Case(
        key="thin",
        unit="mm",
        expected=_thin,
        measured=lambda: _figures(2.0, 200.0, 10.0).top_mm,
        # A line heats the plate evenly from top to underside, an arc a little more at the top.
        tolerance=0.01,
        sources=(_ROSENTHAL, _STEEL),
        setting=_setting(2.0, 200.0, 10.0),
    ),
    Case(
        key="skin",
        unit="mm",
        # 2 · 0.88 / (7030 · 9.80665 · 0.005) = 5.11 mm.
        expected=lambda: 1000 * 2 * 0.88 / (7030 * 9.80665 * 0.005),
        measured=lambda: _figures(5.0, 200.0, 4.5).bears_mm,
        tolerance=1e-9,
        sources=(_HELD, _SKIN),
        derived=True,
        setting=_setting(5.0, 200.0, 4.5),
    ),
    Case(
        key="pace",
        unit="mm/s",
        expected=_waves,
        measured=lambda: _figures(5.0, 200.0, 6.0).most_mm_s,
        tolerance=1e-6,
        sources=(_MIRROR, _ROSENTHAL),
        derived=True,
        setting=_setting(5.0, 200.0, 6.0),
    ),
)
