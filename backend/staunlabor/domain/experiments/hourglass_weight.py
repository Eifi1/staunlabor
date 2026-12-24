"""Does falling sand weigh? An hourglass on a scale (the page ``hourglass``).

While an hourglass runs, some of its sand is in the air and presses on nothing. The
scale still shows nearly the same: the grains that land push harder than the ones
that lie. What is left over is a dip while the first grains fall, a hair too much
while the sand runs, and a bump while the last grains fall.

**The rule.** Two forces act on the sand, its weight and what the scale's pan (through the
glass) holds against it, so the scale shows ``N = M·g − dP/dt`` with ``P`` the sand's
momentum downwards: the centre of mass's acceleration, as Shen and Scott argued in
1985 (told so by V. Becker and T. Pöschel, "Hourglass of constant weight", Granular
Matter 10, 231 (2008), arXiv:cond-mat/0701776) and as A. Sack and T. Pöschel measured
("Weight of an hourglass", Am. J. Phys. 85, 98 (2017), doi:10.1119/1.4973527, CC BY).

**The model** (:func:`moment`). Two upright cylinders of the same section ``A``, the
lower one ``H`` high, a hole between them. The sand runs out at the constant rate
``F = M/T`` whatever its depth (Beverloo's law), leaves the hole at ``v₀``, falls
freely and lies still where it lands; both surfaces stay flat. Above the hole the
sand sinks at ``w = F/(ρA)``. The sand that has left ``x`` higher up arrives at
``u = √(v₀² + 2gx)``, and as the lower surface rises to meet it,
``u(t) = w + √((v₀ − w)² + 2g(H − wt))``: the quadratic Sack and Pöschel solve for
their filling level, here in the speed. The surface rises at ``w·u/(u − w)``.
Three forces make the difference to the weight: the sand in the air is missing with
``−F(u − v₀)``, speeding the sand up to the hole takes ``−F(v₀ − w)`` off, and what
lands adds ``F(u + h′)``. In full flow ``F(w + h′)`` is left, about ``2F²/(ρA)``.

**The hole** (:func:`hole_m2`). Its area follows from the rate by the law as Sack and
Pöschel write it, ``F = C·√g·ρ·a^(5/4)``. They give no ``C``; it is taken from their
own apparatus, 0.69 kg/s through a hole of 1 cm radius: 1.01. The grains' size, which
Beverloo's own form subtracts from the hole's, is left out.

**The glasses.** :data:`LAB`, the start, is Sack and Pöschel's in round numbers: bronze
powder of 5230 kg/m³ in tubes of 2.75 cm radius, 21.5 cm of fall, 0.80 kg in 1.16 s.
Their upper tube ends in a funnel, this one is flat. :data:`TIMER` is a kitchen glass
of three minutes; its measures are assumed. Dry sand is taken as 1600 kg/m³, between
the loose and the dense uniform sand of the Coastal Engineering Manual (1430, 1750).

**What it leaves out.** That the flow needs a moment to start and thins out at the end:
the model sets the sand above the hole moving in no time, a jolt of ``M·w``
(:attr:`Figures.kick_ns`) that a real scale spreads. The heap and the hollow, the
grains' bouncing, the air, the scale's own swinging, the glass itself.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

#: Standard gravity: a scale that shows grams divides a force by it.
G0 = 9.80665

#: Sack and Pöschel's apparatus: the rate their theory takes, the hole's radius, the
#: powder's density, the tubes' radius, the way from the hole to the floor, the sand.
RIG_KG_S = 0.69
RIG_HOLE_M = 0.01
BRONZE_KG_M3 = 5230.0
RIG_RADIUS_M = 0.0275
RIG_FALL_M = 0.215
RIG_SAND_KG = 0.8
#: What their scale showed too much in full flow, newtons, as printed in their figure 3, and
#: too little at its lowest, read by eye off their figure 14.
RIG_MEASURED_FLOW_N = 0.087
RIG_MEASURED_DIP_N = 1.35

#: Dry sand as it lies.
SAND_KG_M3 = 1600.0

#: The hole's law with their numbers in it: ``C = F/(√g·ρ·a^(5/4))``.
HOLE_C = RIG_KG_S / (math.sqrt(G0) * BRONZE_KG_M3 * (math.pi * RIG_HOLE_M**2) ** 1.25)

#: What the engine takes.
RADIUS_LEAST, RADIUS_MOST = 0.01, 0.1
HEIGHT_LEAST, HEIGHT_MOST = 0.03, 0.5
FILL_LEAST, FILL_MOST = 0.05, 0.9
DENSITY_LEAST, DENSITY_MOST = 500.0, 10_000.0
RUN_LEAST, RUN_MOST = 1.0, 3600.0

Stage = Literal["start", "flow", "end", "rest"]


@dataclass(frozen=True)
class Glass:
    """An hourglass: both chambers' radius and height, how much of the lower one the
    sand fills in the end, the sand's density as it lies, how long the upper one runs."""

    radius_m: float = RIG_RADIUS_M
    height_m: float = RIG_FALL_M
    fill: float = 0.3
    density: float = BRONZE_KG_M3
    run_s: float = 1.16

    def __post_init__(self) -> None:
        if not (math.isfinite(self.radius_m) and RADIUS_LEAST <= self.radius_m <= RADIUS_MOST):
            raise ValueError("a chamber's radius is 0.01 to 0.1 metres")
        if not (math.isfinite(self.height_m) and HEIGHT_LEAST <= self.height_m <= HEIGHT_MOST):
            raise ValueError("a chamber is 0.03 to 0.5 metres high")
        if not (math.isfinite(self.fill) and FILL_LEAST <= self.fill <= FILL_MOST):
            raise ValueError("the sand fills 0.05 to 0.9 of a chamber")
        if not (math.isfinite(self.density) and DENSITY_LEAST <= self.density <= DENSITY_MOST):
            raise ValueError("the sand has 500 to 10000 kilograms a cubic metre")
        if not (math.isfinite(self.run_s) and RUN_LEAST <= self.run_s <= RUN_MOST):
            raise ValueError("the glass runs for 1 to 3600 seconds")
        if hole_m2(self) >= math.pi * self.radius_m**2:
            raise ValueError("the hole is as wide as the chamber")


@dataclass(frozen=True)
class Figures:
    #: M, F, and the hole's diameter.
    sand_kg: float
    flow_kg_s: float
    hole_m: float
    #: w: how fast the upper surface sinks; v₀; how fast the first grain lands.
    sink_m_s: float
    leave_m_s: float
    land_m_s: float
    #: When the first grain lands, when the upper chamber is empty, when the last grain lies.
    first_s: float
    empty_s: float
    over_s: float
    #: The most sand in the air at once, as the first grain lands.
    air_kg: float
    #: The scale's difference to the weight at rest: at its lowest, midway through the flow, at its highest.
    dip_n: float
    flow_n: float
    peak_n: float
    #: Difference times time, all as positive numbers: the jolt at the opening, the dip; the flow, the bump.
    kick_ns: float
    dip_ns: float
    flow_ns: float
    peak_ns: float


@dataclass(frozen=True)
class Moment:
    stage: Stage
    #: What the scale shows more than at rest, and its three parts: the sand in the air
    #: that does not press, the sand that is speeded up to the hole, the sand that lands.
    excess_n: float
    air_n: float
    neck_n: float
    land_n: float
    #: The sand above the hole, in the air and below.
    upper_kg: float
    air_kg: float
    lower_kg: float
    #: How deep it lies above the hole and on the floor.
    upper_m: float
    lower_m: float
    #: How far below the hole the stream begins and ends.
    top_m: float
    foot_m: float


def section_m2(glass: Glass) -> float:
    """``A = π·R²``."""
    return math.pi * glass.radius_m**2


def sand_kg(glass: Glass) -> float:
    """``M = ρ·A·d``, with ``d`` the depth in the end."""
    return glass.density * section_m2(glass) * glass.fill * glass.height_m


def hole_m2(glass: Glass) -> float:
    """``a = (F/(C·√g·ρ))^(4/5)``: the hole that lets the sand through in ``run_s``."""
    return (sand_kg(glass) / glass.run_s / (HOLE_C * math.sqrt(G0) * glass.density)) ** 0.8


def _speeds(glass: Glass) -> tuple[float, float, float]:
    """``F``, ``w`` and ``v₀``."""
    flow = sand_kg(glass) / glass.run_s
    return flow, glass.fill * glass.height_m / glass.run_s, flow / (glass.density * hole_m2(glass))


def _landing(glass: Glass, time_s: float) -> float:
    """``u = w + √((v₀ − w)² + 2g(H − wt))``: how fast the grains land that land at ``time_s``."""
    _, sink, leave = _speeds(glass)
    return sink + math.sqrt((leave - sink) ** 2 + 2 * G0 * (glass.height_m - sink * time_s))


def _times(glass: Glass) -> tuple[float, float]:
    """When the first and the last grain land: ``(√(v₀² + 2gx) − v₀)/g`` of fall."""
    leave = _speeds(glass)[2]
    first = (math.sqrt(leave**2 + 2 * G0 * glass.height_m) - leave) / G0
    left = glass.height_m * (1 - glass.fill)
    return first, glass.run_s + (math.sqrt(leave**2 + 2 * G0 * left) - leave) / G0


def moment(glass: Glass, time_s: float) -> Moment:
    """The sand and the scale ``time_s`` after the hole was opened."""
    if not (math.isfinite(time_s) and time_s >= 0):
        raise ValueError("time runs on from the opening")
    flow, sink, leave = _speeds(glass)
    first, over = _times(glass)
    whole = sand_kg(glass)
    if time_s >= over:
        depth = glass.fill * glass.height_m
        return Moment(
            "rest", 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, whole, 0.0, depth, glass.height_m - depth, glass.height_m - depth
        )
    running = time_s < glass.run_s
    # The stream's upper end: the hole, and after the last grain left it that grain.
    since = 0.0 if running else time_s - glass.run_s
    fastest_top = leave + G0 * since
    top = leave * since + G0 * since**2 / 2
    if time_s < first:
        speed, lower, land = leave + G0 * time_s, 0.0, 0.0
        foot = leave * time_s + G0 * time_s**2 / 2
    else:
        speed = _landing(glass, time_s)
        foot = (speed**2 - leave**2) / (2 * G0)
        lower = max(0.0, glass.height_m - foot)
        land = flow * (speed + sink * speed / (speed - sink))
    missing = -flow * (speed - fastest_top)
    neck = -flow * (leave - sink) if running else 0.0
    upper = whole - flow * time_s if running else 0.0
    air = -missing / G0
    return Moment(
        stage="start" if time_s < first else "flow" if running else "end",
        excess_n=missing + neck + land,
        air_n=missing,
        neck_n=neck,
        land_n=land,
        upper_kg=upper,
        air_kg=air,
        lower_kg=whole - upper - air,
        upper_m=sink * (glass.run_s - time_s) if running else 0.0,
        lower_m=lower,
        top_m=top,
        foot_m=foot,
    )


def figures(glass: Glass) -> Figures:
    """The page's numbers. The four impulses are the sand's momentum downwards at the changes of
    stage: ``M·w`` just after the opening, ``(M − Ft₁)·w + F·H`` as the first grain lands, ``F`` times
    the way left to fall when the upper chamber is empty, and naught in the end."""
    flow, sink, leave = _speeds(glass)
    first, over = _times(glass)
    whole = sand_kg(glass)
    land = _landing(glass, first)
    last = _landing(glass, over)
    kick = whole * sink
    landed = (whole - flow * first) * sink + flow * glass.height_m
    emptied = flow * (_landing(glass, glass.run_s) ** 2 - leave**2) / (2 * G0)
    return Figures(
        sand_kg=whole,
        flow_kg_s=flow,
        hole_m=2 * math.sqrt(hole_m2(glass) / math.pi),
        sink_m_s=sink,
        leave_m_s=leave,
        land_m_s=land,
        first_s=first,
        empty_s=glass.run_s,
        over_s=over,
        air_kg=flow * first,
        dip_n=-flow * (land - sink),
        flow_n=moment(glass, (first + glass.run_s) / 2).excess_n,
        # The last grain: nothing is in the air any more, and it lands at u.
        peak_n=flow * (last + sink * last / (last - sink)),
        kick_ns=kick,
        dip_ns=landed - kick,
        flow_ns=landed - emptied,
        peak_ns=emptied,
    )


#: The start: Sack and Pöschel's apparatus in round numbers.
LAB = Glass()
#: A kitchen glass of three minutes; its measures are assumed.
TIMER = Glass(radius_m=0.0125, height_m=0.05, fill=0.5, density=SAND_KG_M3, run_s=180.0)
