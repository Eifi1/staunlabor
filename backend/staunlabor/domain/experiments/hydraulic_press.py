"""A finger lifts a car: a hydraulic press, the page ``press``.

The exhibit is a hand pump beside a car lift: oil in a narrow and in a wide
cylinder, joined by a pipe, with a tank and two valves that let the oil pass
only from the tank to the pump and from the pump to the lift. The visitor pushes
the narrow piston down, stroke after stroke, sets both widths and the load, and
lets air into the pump.

**The force** (:func:`pressure_pa`, :func:`force_n`). Pascal's principle: "A
change in pressure applied to an enclosed fluid is transmitted undiminished to
all portions of the fluid and to the walls of its container" (OpenStax, *College
Physics 2e*, 11.5), so ``F₁/A₁ = F₂/A₂``. The load ``m·g`` on the wide piston
asks for the pressure ``p = m·g/A₂`` (over the air's), and the finger for
``F₁ = p·A₁``. Pascal gave the machine himself, with a wide opening a hundred
times the narrow one: a man at the narrow piston equals a hundred at the wide
one, "le chemin est augmenté en mesme proportion que la force" (*Traité de
l'équilibre des liqueurs*, 1663, chapter II).

**The way** (:func:`lift_m`). The oil a stroke ``s`` moves, ``A₁·s``, spreads
under the wide piston: ``h = s·A₁/A₂``. What is gained in force is paid in way;
the work is the same.

**The oil gives a little** (:data:`BULK_PA`). Mineral oil loses 0.4 to 0.5 % of
its volume per 1000 psi, up to 4000 psi (B. Casey, *Machinery Lubrication*); the
model takes the middle, 0.45 %, so ``K = 1000 psi/0.0045 = 1.53 GPa``, and the
share ``p/K`` of the oil pumped is lost as lift. The middle is this module's
choice.

**Air gives a lot** (:func:`lost_ml`). Air ``Vₐ`` (its volume at the air
pressure ``p₀``) in the pump is squeezed first, to ``Vₐ·p₀/(p₀ + p)`` by Boyle's
law, before the pressure is high enough to open the valve to the lift; on the
way back it swells again and takes the room that fresh oil should fill. So every
stroke loses ``Vₐ·p/(p₀ + p)`` (derived). If that is the whole stroke or more,
the car does not rise at all: the finger pumps a spring. The same happens in a
car's brakes with air in the line. The dead space below the piston is taken as
just the room the squeezed air needs, which makes the account exact.

**The finger's way down** (:func:`push_n`, :func:`down_j`). The push over the
stroke: with air it climbs along Boyle's curve to ``F₁``, then stays; the area
under it is the finger's work.

**The exhibit's press** (:class:`Press`). OpenStax's problem has a 2000 kg car on
a cylinder 24 cm wide and a pump 2 cm wide, 136 N; the page starts with a pump
1 cm wide, so 34 N, and a stroke of 10 cm (both this module's choice).

**What it leaves out.** Friction of the seals and of the oil in the pipe; the
weight of the pistons; the oil's own column (20 cm of it add less than half a
per cent of the page's pressure); the give of the cylinders and hoses; the
squeezing of the oil in the chart of the push; the heating of the air
(isothermal, a slow push); air that dissolves or is carried along to the lift.
A real jack has a hand lever before the pump, which multiplies the push once
more, and a far thinner lift cylinder under a far higher pressure.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

G0 = 9.80665
#: The air's pressure, the standard atmosphere's.
AIR_PA = 101_325.0
#: 1000 pounds-force a square inch: 0.45359237 kg under standard gravity on (0.0254 m)².
KPSI_PA = 1000 * 0.45359237 * G0 / 0.0254**2
#: What mineral oil gives per 1000 psi: 0.4 to 0.5 %, here the middle; and its bulk modulus.
GIVE_PER_KPSI = 0.0045
BULK_PA = KPSI_PA / GIVE_PER_KPSI
#: The source gives the oil's give up to 4000 psi.
MOST_PA = 4 * KPSI_PA
#: How far the lift goes.
TOP_M = 0.2
MOST_STROKES = 1_000_000


@dataclass(frozen=True)
class Press:
    #: d₁ and d₂: the pump's piston and the lift's, across.
    narrow_m: float = 0.01
    wide_m: float = 0.24
    #: s: the pump's stroke.
    stroke_m: float = 0.1
    #: m: what stands on the lift.
    load_kg: float = 2000.0
    #: Vₐ: the air in the pump, its volume at the air's pressure, in millilitres.
    air_ml: float = 0.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.narrow_m) and 0.002 <= self.narrow_m <= 0.1):
            raise ValueError("the pump's piston is 2 mm to 10 cm wide")
        if not (math.isfinite(self.wide_m) and self.narrow_m <= self.wide_m <= 1):
            raise ValueError("the lift's piston is as wide as the pump's or wider, to 1 m")
        if not (math.isfinite(self.stroke_m) and 0.01 <= self.stroke_m <= 1):
            raise ValueError("a stroke is 1 cm to 1 m")
        if not (math.isfinite(self.load_kg) and 1 <= self.load_kg <= 100_000):
            raise ValueError("the load is 1 kg to 100 t")
        if not (math.isfinite(self.air_ml) and 0 <= self.air_ml <= 1000):
            raise ValueError("the air is naught to a litre")
        if self.load_kg * G0 / _circle(self.wide_m) > MOST_PA:
            raise ValueError("the oil's give is known up to 4000 psi")


def _circle(diameter_m: float) -> float:
    return math.pi * diameter_m**2 / 4


def ratio(p: Press) -> float:
    """``A₂/A₁``: how many times the force, and how many times less the way."""
    return (p.wide_m / p.narrow_m) ** 2


def pressure_pa(p: Press) -> float:
    """``p = m·g/A₂``: the pressure, over the air's, that carries the load."""
    return p.load_kg * G0 / _circle(p.wide_m)


def force_n(p: Press) -> float:
    """``F₁ = p·A₁``: the push on the narrow piston that moves the load."""
    return pressure_pa(p) * _circle(p.narrow_m)


def stroke_ml(p: Press) -> float:
    """``A₁·s``: the room the narrow piston sweeps."""
    return _circle(p.narrow_m) * p.stroke_m * 1e6


def lost_ml(p: Press) -> float:
    """``Vₐ·p/(p₀ + p)``, at most the stroke: what of a stroke only squeezes the air."""
    over = pressure_pa(p)
    return min(stroke_ml(p), p.air_ml * over / (AIR_PA + over))


def give(p: Press) -> float:
    """``p/K``: the share of its volume the oil loses under the load."""
    return pressure_pa(p) / BULK_PA


def lift_m(p: Press) -> float:
    """``(A₁·s − lost)·(1 − p/K)/A₂``: how far a stroke lifts the load."""
    return (stroke_ml(p) - lost_ml(p)) * 1e-6 * (1 - give(p)) / _circle(p.wide_m)


def strokes_to_top(p: Press) -> int | None:
    """The fewest strokes that lift the load by :data:`TOP_M`; ``None`` where a
    stroke lifts nothing or where it takes more than the engine counts."""
    lift = lift_m(p)
    if lift <= 0 or TOP_M / lift > MOST_STROKES:
        return None
    n = math.ceil(TOP_M / lift)
    return n - 1 if (n - 1) * lift >= TOP_M else n


def bubble_ml(p: Press, down_m: float) -> float:
    """The air's volume with the narrow piston ``down_m`` down: smaller by what the
    piston swept, no smaller than the load's pressure makes it."""
    if not (math.isfinite(down_m) and 0 <= down_m <= p.stroke_m):
        raise ValueError("the piston is between the top and the bottom of its stroke")
    swept = _circle(p.narrow_m) * down_m * 1e6
    return p.air_ml - min(swept, lost_ml(p))


def push_n(p: Press, down_m: float) -> float:
    """The push on the narrow piston on its way down, ``down_m`` from the top:
    the air's, by Boyle's law, until it is the load's."""
    air = bubble_ml(p, down_m)
    if p.air_ml == 0:
        return force_n(p) if down_m > 0 else 0.0
    over = AIR_PA * (p.air_ml / air - 1)
    return min(force_n(p), over * _circle(p.narrow_m))


def down_j(p: Press) -> float:
    """The finger's work in one stroke down: ``p₀·Vₐ·ln(Vₐ/V) − p₀·(Vₐ − V)``
    into the air (the air outside helps with the second part) and ``p`` times
    the oil that is pushed on."""
    into_air = 0.0
    if p.air_ml > 0:
        left = bubble_ml(p, p.stroke_m)
        into_air = AIR_PA * (p.air_ml * math.log(p.air_ml / left) - (p.air_ml - left))
    return (into_air + pressure_pa(p) * (stroke_ml(p) - lost_ml(p))) * 1e-6


@dataclass(frozen=True)
class PressFigures:
    ratio: float
    #: The pressure over the air's, the push it asks of the finger, the mass that weighs as much.
    pressure_pa: float
    force_n: float
    force_kg: float
    weight_n: float
    #: A stroke: what it sweeps, what the air takes of it, the oil's give, the lift.
    stroke_ml: float
    lost_ml: float
    lost_share: float
    give: float
    lift_m: float
    #: Whether a stroke lifts at all; the push at its end, less than force_n where it does not.
    lifts: bool
    end_push_n: float
    #: After the strokes pumped: how high the load stands and how far the finger pushed.
    height_m: float
    path_m: float
    top_strokes: int | None
    top_path_m: float | None
    #: The finger's work in a stroke down, and the load's gain.
    down_j: float
    gain_j: float


def figures(p: Press, strokes: int) -> PressFigures:
    """The page's numbers for ``p`` after ``strokes`` strokes."""
    if isinstance(strokes, bool) or not isinstance(strokes, int) or not 0 <= strokes <= MOST_STROKES:
        raise ValueError(f"naught to {MOST_STROKES} whole strokes")
    lift = lift_m(p)
    top = strokes_to_top(p)
    return PressFigures(
        ratio=ratio(p),
        pressure_pa=pressure_pa(p),
        force_n=force_n(p),
        force_kg=force_n(p) / G0,
        weight_n=p.load_kg * G0,
        stroke_ml=stroke_ml(p),
        lost_ml=lost_ml(p),
        lost_share=lost_ml(p) / stroke_ml(p),
        give=give(p),
        lift_m=lift,
        lifts=lift > 0,
        end_push_n=push_n(p, p.stroke_m),
        height_m=min(TOP_M, strokes * lift),
        path_m=strokes * p.stroke_m,
        top_strokes=top,
        top_path_m=None if top is None else top * p.stroke_m,
        down_j=down_j(p),
        gain_j=p.load_kg * G0 * lift,
    )
