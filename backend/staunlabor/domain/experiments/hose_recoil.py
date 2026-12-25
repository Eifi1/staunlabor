"""The hose that takes three people: why the nozzle of a fire hose pushes back, and what it leaves for each hand.

The exhibit is a hose lying in a bend on the ground, a nozzle at its end held level, and one to three people behind it.
The reader sets the pressure where the hose meets the nozzle, the jet's and the hose's width, and opens or shuts the
nozzle.

**The push** (Chin, Sunderland and Jomaas, "Firefighter Nozzle Reaction", *Fire Technology* 53, 1907–1917, 2017). A bent
hose that slides on the ground without friction can hold no push along itself: its wall pulls with ``T = p·A₁ + ρ·Q²/A₁``
(their equation 5), whatever the bend, which cancels the water's pressure and its momentum there. What is left for the
hands is the jet's momentum a second, ``R = ρ·Q²/A₂ = ρ·Q·v`` (7), straight against the jet. With Bernoulli's equation
between hose and jet (9) the pressure gives the speed, ``v = √(2p/(ρ·(1 − (A₂/A₁)²)))``, and the push is
``R = 2·p·A₂/(1 − (A₂/A₁)²)`` (10): in a wide hose twice the pressure times the opening. Shut, no water leaves, and
nothing pushes at the hands, though the hose's wall still pulls with ``p·A₁``.

**The same water through another opening** (:func:`same_water`). At a given ``Q`` the push goes as ``1/A₂``.

**The hands.** ``R`` shared evenly by ``n`` people. Leaning against it at :data:`GRIP_M` above the ground, a person of
:data:`PERSON_KG` has to bring the weight ``x = (R/n)·h/(m·g)`` before the rear foot: moments about that foot. Both
numbers are assumed. :data:`ALONE_N` is what Chin et al. cite from Fornell's handbook (1991) as the most a typical
firefighter can handle alone, "although it is unknown how this was determined".

**What it leaves out.** The hose's stiffness and its friction on the ground, which carry part of the push in practice:
Nelson's six measured nozzles (2003, as cited there) pushed less, the formulas gave 1.67 times as much on average.
Losses in the nozzle and in the hose behind it, the jet's narrowing after the opening, the moment of opening, the
water's and the hose's weight, a nozzle not held level, the air. How far the jet flies is not worked out.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

#: Water, and standard gravity.
WATER_KG_M3 = 1000.0
G0 = 9.80665
BAR_PA = 1e5

#: What the reader may set: the gauge pressure at the nozzle, bar, the jet's and the hose's width, mm, and the people.
PRESSURES_BAR = (1.0, 10.0)
JETS_MM = (8.0, 30.0)
HOSES_MM = (42.0, 75.0)
MOST_PEOPLE = 3

#: The most push a typical firefighter can handle alone, as Chin et al. cite it.
ALONE_N = 334.0
#: The person who leans against the nozzle, and how high the nozzle is held: assumed.
PERSON_KG = 80.0
GRIP_M = 1.0


@dataclass(frozen=True)
class Nozzle:
    """The gauge pressure where the hose meets the nozzle, the jet's and the hose's width, how many hold it, whether it
    is open. The start: a German B nozzle without its tip, 22 mm, on a 75 mm hose at 5 bar."""

    pressure_bar: float = 5.0
    jet_mm: float = 22.0
    hose_mm: float = 75.0
    people: int = 1
    open: bool = True

    def __post_init__(self) -> None:
        for name, value, (low, high) in (
            ("pressure, bar,", self.pressure_bar, PRESSURES_BAR),
            ("jet, mm,", self.jet_mm, JETS_MM),
            ("hose, mm,", self.hose_mm, HOSES_MM),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"the {name} is {low:g} to {high:g}")
        if self.people not in range(1, MOST_PEOPLE + 1):
            raise ValueError(f"one to {MOST_PEOPLE} people hold the nozzle")


@dataclass(frozen=True)
class NozzleFigures:
    #: Q, the water a minute and a second, and v, the jet's speed.
    flow_l_min: float
    flow_kg_s: float
    speed_m_s: float
    #: R, the push on the hands, the mass that weighs as much, and p·A₂, the pressure times the opening.
    push_n: float
    push_kg: float
    plug_n: float
    #: T, the pull in the hose's wall.
    tension_n: float
    #: Each person's share, whether it is within what one handles alone, how many that takes, and how far each leans.
    each_n: float
    within: bool
    needed: int
    lean_m: float


@dataclass(frozen=True)
class SameWater:
    """The same water a second through another opening: the push, the jet's speed and the pressure it takes."""

    push_n: float
    speed_m_s: float
    pressure_bar: float


def area_m2(width_mm: float) -> float:
    """``A = π·d²/4``."""
    return math.pi * (width_mm / 1000) ** 2 / 4


def open_flow_m3_s(nozzle: Nozzle) -> float:
    """``Q = A₂·√(2p/(ρ·(1 − (A₂/A₁)²)))``: what the open nozzle lets out, whether it is open now or not."""
    jet, ratio = area_m2(nozzle.jet_mm), area_m2(nozzle.jet_mm) / area_m2(nozzle.hose_mm)
    return jet * math.sqrt(2 * nozzle.pressure_bar * BAR_PA / (WATER_KG_M3 * (1 - ratio**2)))


def same_water(nozzle: Nozzle, jet_mm: float) -> SameWater:
    """The open nozzle's water sent through an opening ``jet_mm`` wide on the same hose."""
    other = replace(nozzle, jet_mm=jet_mm)
    flow, jet, hose = open_flow_m3_s(nozzle), area_m2(other.jet_mm), area_m2(other.hose_mm)
    speed = flow / jet
    pressure = WATER_KG_M3 * (speed**2 - (flow / hose) ** 2) / 2
    return SameWater(push_n=WATER_KG_M3 * flow * speed, speed_m_s=speed, pressure_bar=pressure / BAR_PA)


def figures(nozzle: Nozzle) -> NozzleFigures:
    """The page's numbers for ``nozzle``."""
    flow = open_flow_m3_s(nozzle) if nozzle.open else 0.0
    jet, hose, pressure = area_m2(nozzle.jet_mm), area_m2(nozzle.hose_mm), nozzle.pressure_bar * BAR_PA
    push = WATER_KG_M3 * flow**2 / jet
    each = push / nozzle.people
    return NozzleFigures(
        flow_l_min=flow * 60_000,
        flow_kg_s=flow * WATER_KG_M3,
        speed_m_s=flow / jet,
        push_n=push,
        push_kg=push / G0,
        plug_n=pressure * jet,
        tension_n=pressure * hose + WATER_KG_M3 * flow**2 / hose,
        each_n=each,
        within=each <= ALONE_N,
        needed=math.ceil(push / ALONE_N),
        lean_m=each * GRIP_M / (PERSON_KG * G0),
    )
