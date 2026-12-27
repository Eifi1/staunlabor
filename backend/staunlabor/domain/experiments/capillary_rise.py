"""Water that climbs by itself (the page ``papertowel``): a thin glass tube and a strip of paper stand in the same water, and it
rises in both, in the tube to a fixed height, in the paper ever more slowly.

The page is about one idea: **a narrow gap pulls harder and lets less through.** How high water can get and how fast it gets there
are two questions, and the gap's width answers them in opposite ways.

**The pull** (:func:`ceiling_m`). Where water wets the wall, its surface is hollow and hangs in the tube with ``2·γ·cos θ/r``; it
lifts a column until that column's weight equals it: Jurin's law, ``H = 2γ·cos θ/(ρ·g·r)`` (Wikipedia, "Jurin's law").

**The climb** (:func:`tube_pace` and :func:`height_m`). Water dragged through a tube rubs the more the longer the wet part is
(Poiseuille's law). Washburn's equation (Wikipedia, "Washburn's equation") for an upright tube without slip and without inertia
reads here ``h·dh/dt = a − b·h − c·h²``, with ``a = γ·r·cos θ/(4η)`` the pull, ``b = a/H`` the weight and ``c`` the drying. With
``b = c = 0`` it is the square-root law ``h² = 2a·t``. The time to a height (:func:`time_s`) has a closed form by partial
fractions; the height at a time is found from it by halving.

**The paper** is a laboratory's, Whatman grade 1, not a kitchen towel, for which no such set of figures was found. It is the
bundle of equal tubes the equation was made for, but its pull and its pace are taken apart. The pull comes from the capillary radius
of 64 µm that R. S. Chandra Murthy and N. Kumar fitted to ethanol climbing in it (arXiv 2407.20776). The pace is the maker's "linear
flow rate" of the chromatography paper of the same grade and thickness, 130 mm in 30 minutes for water (Espinosa and others,
*Talanta Open* 6, 100142, 2022), read as the square-root law alone, without weight and drying. That pace, as the square of the
height over the time, is 248 times lower than in a smooth tube of 64 µm: the ways through a paper are wound and pinched. A contact
angle lowers the paper's pull and pace by the same cosine as the tube's.

**The drying** (:func:`drying`). Each side of the wet strip gives off the same share of water everywhere, ``c = e/(ρ·φ·d)`` with
``e`` the rate, ``φ·d`` the water in a square metre of paper (0.48 of 180 µm, their table 1). It is the constant-evaporation model
of Fries and others as Murthy and Kumar write it (their equation 24 with λ = 0); they report that it put the height in Fries's own
experiment some 35 % too high. The rate itself is the reader's; 50 g a square metre and hour at the start is chosen, not measured.

**The best tube** (:func:`best_width_mm`). For a given time a wide tube is long done and low, a narrow one still far down. In
between, the highest water stands in the tube that has done 64.5 % of its own ceiling (:data:`BEST_SHARE`, the root of
``3·(−y − ln(1 − y))·(1 − y) = y²``); that height grows with the cube root of the time (derived).

**What it leaves out.** Inertia: by our own estimate (friction ``8η/(ρ·r²)`` against the column's swing near its height) water
overshoots in tubes wider than 0.95 mm, which is why the page stops at 0.9 mm. Paper whose larger gaps stay empty higher up, that swells, that differs along and across its fibres; drying that
depends on place, damp and draught, and that cools the strip. The tube's own drying. Water is taken at 20 °C.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Water at 20 °C and gravity as Wikipedia's "Jurin's law" takes them: N/m, kg/m³, m/s²; the viscosity from "Viscosity", Pa·s.
TENSION_N_M = 0.0728
WATER_KG_M3 = 1000.0
GRAVITY = 9.81
VISCOSITY_PA_S = 1.0016e-3

#: The paper: its capillary radius and thickness, m, its share of gaps, and how far water gets in it in how long, m and s.
PAPER_RADIUS_M = 64e-6
PAPER_THICK_M = 180e-6
PAPER_GAPS = 0.48
FLOW_M = 0.130
FLOW_S = 1800.0

#: The bounds the page's sliders keep: tube width, mm, contact angle, degrees, drying a side, g/(m²·h), time, min.
WIDTH_MM = (0.03, 0.9)
ANGLE_DEG = (0.0, 90.0)
DRYING_G = (0.0, 200.0)
TIME_MIN = (0.0, 120.0)

#: How much of its ceiling the highest of all tubes has done, whatever the time: the root of 3·(−y − ln(1 − y))·(1 − y) = y².
BEST_SHARE = 0.6450074513345845
#: How often the height at a time is halved in.
HALVINGS = 50


@dataclass(frozen=True)
class Race:
    #: The tube's inner width, mm.
    width_mm: float = 0.1
    #: How the water meets the wall, in the glass and in the paper: 0 wets it wholly, 90 not at all.
    angle_deg: float = 0.0
    #: What each side of the wet paper gives off, g/(m²·h).
    drying_g: float = 50.0
    #: The time since both touched the water, min.
    time_min: float = 10.0

    def __post_init__(self) -> None:
        if not WIDTH_MM[0] <= self.width_mm <= WIDTH_MM[1]:
            raise ValueError("the tube is 0.03 to 0.9 mm wide")
        if not ANGLE_DEG[0] <= self.angle_deg <= ANGLE_DEG[1]:
            raise ValueError("the contact angle is 0 to 90 degrees")
        if not DRYING_G[0] <= self.drying_g <= DRYING_G[1]:
            raise ValueError("the paper gives off 0 to 200 g a square metre and hour")
        if not TIME_MIN[0] <= self.time_min <= TIME_MIN[1]:
            raise ValueError("the page looks at 0 to 120 minutes")


@dataclass(frozen=True)
class Pace:
    """``h·dh/dt = a − b·h − c·h²``: the pull, the weight and the drying."""

    a: float
    b: float
    c: float


def wetting(angle_deg: float) -> float:
    """``cos θ``, exactly naught at a right angle."""
    return 0.0 if angle_deg >= ANGLE_DEG[1] else math.cos(math.radians(angle_deg))


def ceiling_m(radius_m: float, wet: float) -> float:
    """``H = 2γ·cos θ/(ρ·g·r)``: Jurin's height."""
    return 2 * TENSION_N_M * wet / (WATER_KG_M3 * GRAVITY * radius_m)


def drying(drying_g: float) -> float:
    """``c = e/(ρ·φ·d)``: what a side gives off over what the strip holds, 1/s."""
    return drying_g / 1000 / 3600 / (WATER_KG_M3 * PAPER_GAPS * PAPER_THICK_M)


def tube_pace(radius_m: float, wet: float) -> Pace:
    """The tube: Poiseuille's friction against its own pull, no drying."""
    free = TENSION_N_M * radius_m / (4 * VISCOSITY_PA_S)
    return Pace(free * wet, free / ceiling_m(radius_m, 1.0), 0.0)


def paper_pace(wet: float, drying_g: float) -> Pace:
    """The paper: the maker's pace, the pull of its capillary radius, the drying."""
    free = FLOW_M**2 / (2 * FLOW_S)
    return Pace(free * wet, free / ceiling_m(PAPER_RADIUS_M, 1.0), drying(drying_g))


def end_m(pace: Pace) -> float:
    """The height at which pull, weight and drying balance: the positive root of ``a − b·h − c·h² = 0``."""
    return 2 * pace.a / (pace.b + math.sqrt(pace.b**2 + 4 * pace.a * pace.c))


def time_s(pace: Pace, height: float) -> float:
    """How long the water takes to ``height``, below :func:`end_m`: the closed form by partial fractions."""
    end = end_m(pace)
    # The other root's part, −h₂·ln(1 + h/h₂), is −h where nothing dries.
    other = height
    if pace.c > 0:
        second = pace.a / (pace.c * end)
        other = second * math.log1p(height / second)
    return (-end * math.log1p(-height / end) - other) / math.sqrt(pace.b**2 + 4 * pace.a * pace.c)


def height_m(pace: Pace, seconds: float) -> float:
    """How high the water stands after ``seconds``."""
    if pace.a == 0 or seconds == 0:
        return 0.0
    low, high = 0.0, end_m(pace)
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if time_s(pace, middle) < seconds:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def best_width_mm(seconds: float, wet: float) -> float:
    """The width of the tube in which the water stands highest after ``seconds``."""
    done = -BEST_SHARE - math.log1p(-BEST_SHARE)
    # t = 2H²/W·done with H = A/r and W = B·r, solved for r.
    lift = 2 * TENSION_N_M * wet / (WATER_KG_M3 * GRAVITY)
    speed = TENSION_N_M * wet / (2 * VISCOSITY_PA_S)
    return 2000 * (2 * lift**2 * done / (speed * seconds)) ** (1 / 3)


@dataclass(frozen=True)
class RaceFigures:
    #: The tube: its ceiling, where the water stands, and when nine tenths are done; ``None`` where nothing rises.
    tube_end_cm: float
    tube_cm: float
    tube_most_min: float | None
    #: The paper: what its pull could carry, where drying ends the climb, where the water stands.
    paper_lift_cm: float
    paper_end_cm: float
    paper_cm: float
    #: The square-root law alone, without weight and drying.
    root_cm: float
    #: How fast the water in the paper climbs now, mm/min; ``None`` at the start, where the law has no speed.
    speed_mm_min: float | None
    #: The tube that is ahead of all others now, and how high; ``None`` at the start and where nothing rises.
    best_mm: float | None
    best_cm: float | None


def figures(race: Race) -> RaceFigures:
    """The page's numbers for ``race``."""
    wet, seconds = wetting(race.angle_deg), 60 * race.time_min
    tube, paper = tube_pace(race.width_mm / 2000, wet), paper_pace(wet, race.drying_g)
    here = height_m(paper, seconds)
    moves = wet > 0 and seconds > 0
    best = best_width_mm(seconds, wet) if moves else None
    return RaceFigures(
        tube_end_cm=100 * end_m(tube),
        tube_cm=100 * height_m(tube, seconds),
        tube_most_min=time_s(tube, 0.9 * end_m(tube)) / 60 if wet > 0 else None,
        paper_lift_cm=100 * ceiling_m(PAPER_RADIUS_M, wet),
        paper_end_cm=100 * end_m(paper),
        paper_cm=100 * here,
        root_cm=100 * math.sqrt(2 * paper.a * seconds),
        speed_mm_min=max(0.0, 60_000 * (paper.a / here - paper.b - paper.c * here)) if moves else None,
        best_mm=best,
        best_cm=100 * BEST_SHARE * ceiling_m(best / 2000, wet) if best else None,
    )
