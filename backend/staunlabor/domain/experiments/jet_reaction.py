"""What a jet engine pushes against (the page ``jetengine``): the air that goes through it, and nothing else.

**The push** is what the air gains in momentum each second, ``T = ṁ·(v_out − v_in)`` (NASA Glenn, "Thrust Equation":
``F = (ṁv)_e − (ṁv)_0``, the term for the pressure at the nozzle left out, as the page itself calls it small). Seen from the
engine the air comes in at the flight speed.

**The engine** is the CFM56-5A1 of the first Airbus A320, by L. R. Jenkinson and others, *Civil Jet Aircraft Design*, "Engine
Data File": at take-off 25 000 lbf from 852 lb of air a second, six parts round the core for one through it, 0.33 lb of fuel
an hour for each pound of push. Two things follow and are kept for every setting: the core's air (:data:`CORE_KG_S`), and
how much energy of motion a kilogram of fuel gives the air (:data:`JET_J_PER_KG`), some 36 % of the 43.15 MJ of heat
Wikipedia's "Aviation fuel" gives Jet A-1. That is the one number fitted here, to one engine standing still.

**The fan** spreads that same power over more air. All air leaves at one speed, as Wikipedia's "Turbofan" compares bypass
ratios ("Considering a constant core …, core and bypass jet velocities equal"):
``½·ṁ·(v_out² − v_in²) = P``. The other twenty engines of the same file (:data:`ENGINES`) test it: their fuel for each newton
at take-off is met within 11 %.

**What becomes of the power**: ``T·v_in`` moves the aircraft, ``½·ṁ·(v_out − v_in)²`` stays behind in the air. The first
part's share is ``2/(1 + v_out/v_in)``, the propulsive efficiency.

Left out: the fuel's own mass in the jet, at most a few parts in a hundred; that the core takes in less air at height and at
low power; that oncoming air, already pressed together, and the cold of the heights let the engine turn more of the heat
into motion (the model asks for 17 % too much fuel in cruise); the losses in the fan and its turbine; a big fan's weight and
drag; and the sound barrier, short of which the page stops.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

POUND_KG = 0.45359237
G_M_S2 = 9.80665

#: The page's engine at take-off: its push, lbf, all its air, lb/s, its bypass ratio, its fuel, lb an hour for each lbf.
THRUST_LBF = 25_000.0
AIR_LB_S = 852.0
BYPASS = 6.0
SFC_LB = 0.33
#: The air through the core and the fuel, kg/s, and the energy of motion a kilogram of fuel gives the air.
CORE_KG_S = AIR_LB_S * POUND_KG / (1 + BYPASS)
FUEL_KG_S = SFC_LB * THRUST_LBF * POUND_KG / 3600
JET_J_PER_KG = (THRUST_LBF * POUND_KG * G_M_S2) ** 2 / (2 * AIR_LB_S * POUND_KG * FUEL_KG_S)

#: Every engine of the data file with at least 10 000 lbf that has both numbers, the page's first: bypass ratio, fuel at
#: take-off, lb an hour for each lbf. Without the RB211-524H and -535E4, whose number for take-off there is the one for
#: cruise, but for 2 %: a slip of the file, it seems.
ENGINES = (
    ("CFM56-5A1", 6.00, 0.33),
    ("CFM56-3C1", 4.80, 0.33),
    ("CFM56-5C2", 6.40, 0.32),
    ("V2500-A1", 5.40, 0.35),
    ("V2522-A5", 5.00, 0.34),
    ("V2533-A5", 4.60, 0.37),
    ("V2525-D5", 4.80, 0.36),
    ("CF6-80A2", 4.66, 0.35),
    ("CF6-80C2-A5", 5.05, 0.34),
    ("CF6-80C2-B1F", 5.15, 0.32),
    ("CF6-80C2-B2", 5.31, 0.32),
    ("CF6-80E1A2", 5.30, 0.33),
    ("JT8D-219", 1.77, 0.519),
    ("PW2037", 6.00, 0.330),
    ("PW4052", 4.85, 0.351),
    ("PW4056", 4.85, 0.359),
    ("PW4152", 4.85, 0.348),
    ("Tay 611", 3.04, 0.430),
    ("Tay 651", 3.07, 0.450),
    ("BR710", 4.00, 0.39),
    ("BR715-55", 4.70, 0.37),
)


@dataclass(frozen=True)
class Setup:
    """The page's start: the engine at full power on an aircraft that still stands."""

    bypass: float = BYPASS
    speed_km_h: float = 0.0
    fuel_kg_s: float = FUEL_KG_S

    def __post_init__(self) -> None:
        if not 0 <= self.bypass <= 15:
            raise ValueError("the bypass ratio is 0 to 15")
        if not 0 <= self.speed_km_h <= 1000:
            raise ValueError("the speed is 0 to 1000 km/h")
        if not 0.2 <= self.fuel_kg_s <= 1.2:
            raise ValueError("the fuel is 0.2 to 1.2 kg/s")


@dataclass(frozen=True)
class JetFigures:
    #: All the air through the engine.
    air_kg_s: float
    #: How fast the air comes in and leaves, seen from the engine.
    in_m_s: float
    out_m_s: float
    thrust_n: float
    #: What the air gains in energy of motion each second; its part that moves the aircraft; its part left in the air.
    jet_w: float
    push_w: float
    wake_w: float
    #: The propulsive efficiency, naught standing still.
    share: float
    #: Fuel for the push, grams for each kilonewton and second.
    sfc_g_kn_s: float
    #: The push of the same core with the same fuel and no fan.
    bare_n: float


def _out_m_s(air_kg_s: float, in_m_s: float, jet_w: float) -> float:
    """How fast air leaves that has been given a power."""
    return math.sqrt(in_m_s**2 + 2 * jet_w / air_kg_s)


def figures(s: Setup) -> JetFigures:
    """All the page says of a setup."""
    speed = s.speed_km_h / 3.6
    jet = s.fuel_kg_s * JET_J_PER_KG
    air = CORE_KG_S * (1 + s.bypass)
    out = _out_m_s(air, speed, jet)
    thrust = air * (out - speed)
    push = thrust * speed
    return JetFigures(
        air_kg_s=air,
        in_m_s=speed,
        out_m_s=out,
        thrust_n=thrust,
        jet_w=jet,
        push_w=push,
        wake_w=air * (out - speed) ** 2 / 2,
        share=push / jet,
        sfc_g_kn_s=s.fuel_kg_s / thrust * 1e6,
        bare_n=CORE_KG_S * (_out_m_s(CORE_KG_S, speed, jet) - speed),
    )
