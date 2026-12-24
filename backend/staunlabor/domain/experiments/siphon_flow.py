"""Uphill first, then down: a hose full of water over the rim of a tank.

The exhibit (the page ``siphon``) is a small tank and a 12 mm hose that climbs
over its rim and hangs down outside. Filled once, it empties the tank by itself:
the water climbs above its own surface and runs out below it.

**What drives it** (:func:`speed_m_s`). Bernoulli's equation from the tank's
surface to the outlet, both at the air's pressure: ``v = √(2·g·h)`` with ``h``
the outlet's depth below the surface, whatever the crest's height (Wikipedia's
"Siphon", §Explanation using Bernoulli's equation). A hose metres long and 12 mm
wide brakes the water far below that, so the Darcy–Weisbach friction is counted:
``g·h = ½·v²·(1 + f·L/D)``, ``f = 64/Re`` where the flow is smooth and Blasius'
``0.3164·Re^(−1/4)`` where it is turbulent, the larger of the two at every ``Re``
(they meet at 1187; between there and some 2300 the flow may still be smooth,
and the model then brakes it too much).

**The crest** (:func:`figures`). There the pressure is lowest,
``p = p₀ − ρ·g·H − ½·ρ·v²·(1 + f·L₁/D)``, ``H`` the crest's height above the
surface and ``L₁`` the hose up to it; Hughes and Gurung (*Sci. Rep.* 4, 4741,
2014) write it without the friction. Where it falls to the vapour pressure ``p_v``
the water boils there. Two borders follow:

* at rest the air carries ``(p₀ − p_v)/(ρ·g)`` of water, 10.04 m at the sea. A
  crest higher than that (:data:`PARTS`) parts the water into two columns, two
  barometers back to back;
* below it, but with the running water's crest at ``p_v`` (:data:`BOILS`), only
  as much water comes over as the air can lift to the crest through the rising
  hose, ``½·v²·(1 + f·L₁/D) = (p₀ − p_v)/ρ − g·H``, and beyond the crest it falls
  through vapour into the pool standing in the other leg. Hughes and Gurung saw
  such a waterfall; this reckoning of its flow is this module's own.

**The air** (:func:`air_pa`). The U.S. Standard Atmosphere's two lowest layers:
to 11 km the Magdeburg hemispheres' formula (:mod:`magdeburg`), above it a layer
of 216.65 K.

**The tank** (:func:`later`). 200 cm² of water, the hose's inlet 20 cm under the
full surface: 4 litres. Its level falls by what the hose lets out, each moment
taken as steady. It ends when the surface is level with the outlet or has fallen
to the inlet, where the hose draws air.

**What it leaves out.** Water without dissolved air in a clean hose, which hangs
together by itself: Boatwright, Hughes and Barry (*Sci. Rep.* 5, 16790, 2015) ran
a siphon 15 m high. Air that comes out of ordinary water in the crest and breaks
the siphon earlier. The loss at the inlet and in the bends, the walls'
roughness, the moment of starting, the filling itself. The hose is taken as
straight up and straight down. The water stays at 25 °C, as in Hughes'
chamber.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.magdeburg import G0, GAS_J_KMOL_K, MOLAR_KG_KMOL, TOP_M, outside_pa

#: Water at 25 °C: its density, viscosity and vapour pressure (Wikipedia's "Water
#: (data page)" and "Vapor pressure of water").
RHO_KG_M3 = 997.0479
VISCOSITY_PA_S = 0.8937e-3
VAPOUR_PA = 3169.93
#: The hose's bore, Hughes and Gurung's 12 mm.
BORE_M = 0.012
#: The tank: its water's surface, and how deep under the full surface the inlet is.
TANK_M2 = 0.02
INLET_M = 0.2
#: The standard atmosphere's second layer, from 11 km: its temperature.
COLD_K = 216.65
#: The friction factors: smooth flow's 64/Re, Blasius' for turbulent flow.
SMOOTH = 64.0
BLASIUS = 0.3164
#: Surface and outlet this close count as level.
LEVEL_M = 0.0005
#: The run's step.
STEP_S = 0.05

RUNS, BOILS, PARTS, LEVEL, BACK, DRY = "runs", "boils", "parts", "level", "back", "dry"

#: The sliders' and the engine's ends.
CREST_M = (0.2, 12.0)
FALL_M = (-0.1, 2.0)
ALTITUDE_M = (0.0, 12_500.0)


@dataclass(frozen=True)
class Hose:
    #: The crest's height above the full tank's surface.
    crest_m: float = 0.5
    #: The outlet's depth below the full tank's surface; negative above it.
    fall_m: float = 0.4
    #: The height above the sea, which sets the air's pressure.
    altitude_m: float = 0.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.crest_m) and CREST_M[0] <= self.crest_m <= CREST_M[1]):
            raise ValueError("the crest is 0.2 to 12 m above the water")
        if not (math.isfinite(self.fall_m) and FALL_M[0] <= self.fall_m <= FALL_M[1]):
            raise ValueError("the outlet is 0.1 m above to 2 m below the water")
        if not (math.isfinite(self.altitude_m) and ALTITUDE_M[0] <= self.altitude_m <= ALTITUDE_M[1]):
            raise ValueError("the tank stands from the sea to 12500 m up")


def air_pa(altitude_m: float) -> float:
    """The standard atmosphere's pressure, to 12.5 km."""
    if not (math.isfinite(altitude_m) and ALTITUDE_M[0] <= altitude_m <= ALTITUDE_M[1]):
        raise ValueError("the tank stands from the sea to 12500 m up")
    if altitude_m <= TOP_M:
        return outside_pa(altitude_m)
    return outside_pa(TOP_M) * math.exp(-G0 * MOLAR_KG_KMOL * (altitude_m - TOP_M) / (GAS_J_KMOL_K * COLD_K))


def limit_m(altitude_m: float) -> float:
    """``(p₀ − p_v)/(ρ·g)``: the highest column of resting water the air carries."""
    return (air_pa(altitude_m) - VAPOUR_PA) / (RHO_KG_M3 * G0)


def riser_m(hose: Hose) -> float:
    """The hose from its inlet up to the crest."""
    return hose.crest_m + INLET_M


def length_m(hose: Hose) -> float:
    """The whole hose: up to the crest and down to the outlet."""
    return riser_m(hose) + hose.crest_m + hose.fall_m


def friction(speed: float) -> float:
    """Darcy's friction factor at this speed: ``64/Re`` or Blasius', the larger."""
    re = RHO_KG_M3 * speed * BORE_M / VISCOSITY_PA_S
    return max(SMOOTH / re, BLASIUS * re**-0.25)


def head_for_m(speed: float, length: float) -> float:
    """``v²/2g·(1 + f·L/D)``: the head that drives water this fast through ``length`` of the hose."""
    return 0.0 if speed == 0 else speed**2 / (2 * G0) * (1 + friction(speed) * length / BORE_M)


def speed_m_s(head_m: float, length: float) -> float:
    """The speed at which the hose's friction and the water's motion use up ``head_m``, by bisection."""
    if head_m <= 0:
        return 0.0
    low, high = 0.0, math.sqrt(2 * G0 * head_m)
    for _ in range(50):
        middle = (low + high) / 2
        if head_for_m(middle, length) < head_m:
            low = middle
        else:
            high = middle
    return (low + high) / 2


@dataclass(frozen=True)
class SiphonFigures:
    regime: str
    #: The crest above, and the outlet below, the surface as it stands now.
    rise_m: float
    head_m: float
    #: The highest column the air carries at rest.
    limit_m: float
    #: ``√(2gh)``, what really flows, and the same in litres a minute.
    ideal_m_s: float
    speed_m_s: float
    flow_l_min: float
    #: The air's pressure, and the water's at the crest.
    air_pa: float
    crest_pa: float
    #: How high the water stands in the leg down, above the outlet.
    pool_m: float


def figures(hose: Hose, drop_m: float) -> SiphonFigures:
    """The full hose once the tank's surface has fallen by ``drop_m``."""
    if not (math.isfinite(drop_m) and 0 <= drop_m <= INLET_M):
        raise ValueError("the surface falls no further than to the inlet")
    air = air_pa(hose.altitude_m)
    limit = limit_m(hose.altitude_m)
    rise, head = hose.crest_m + drop_m, hose.fall_m - drop_m
    down = hose.crest_m + hose.fall_m
    ideal = math.sqrt(2 * G0 * max(0.0, head))

    def told(regime: str, speed: float, crest: float, pool: float) -> SiphonFigures:
        flow = speed * math.pi * BORE_M**2 / 4 * 60_000
        return SiphonFigures(regime, rise, head, limit, ideal, speed, flow, air, crest, pool)

    if drop_m >= INLET_M:
        return told(DRY, 0.0, air, 0.0)
    if rise >= limit:
        return told(PARTS, 0.0, VAPOUR_PA, min(limit, down))
    if abs(head) <= LEVEL_M:
        return told(LEVEL, 0.0, air - RHO_KG_M3 * G0 * rise, down)
    if head < 0:
        return told(BACK, 0.0, air, 0.0)
    speed = speed_m_s(head, length_m(hose))
    crest = air - RHO_KG_M3 * G0 * (rise + head_for_m(speed, riser_m(hose)))
    if crest >= VAPOUR_PA:
        return told(RUNS, speed, crest, down)
    speed = speed_m_s(limit - rise, riser_m(hose))
    # The pool: from the vapour's pressure at its top to the air's at the outlet, its friction counted.
    braked = 0.0 if speed == 0 else friction(speed) * speed**2 / (2 * BORE_M)
    return told(BOILS, speed, VAPOUR_PA, min(down, limit * G0 / (G0 - braked)))


def profile(hose: Hose, drop_m: float) -> list[tuple[float, float]]:
    """The pressure along the full hose, as the corners of a broken line: metres from the inlet, Pa.
    Height and friction grow evenly along each leg, so between the corners it is straight."""
    now = figures(hose, drop_m)
    if now.regime in (BACK, DRY):
        return []
    up, whole = riser_m(hose), length_m(hose)
    inlet = now.air_pa + RHO_KG_M3 * (G0 * (INLET_M - drop_m) - now.speed_m_s**2 / 2)
    corners = [(0.0, inlet)]
    if now.regime == PARTS:
        corners.append((up - (now.rise_m - now.limit_m), VAPOUR_PA))
    else:
        corners.append((up, now.crest_pa))
    if now.regime in (PARTS, BOILS):
        corners.append((whole - now.pool_m, VAPOUR_PA))
    corners.append((whole, now.air_pa))
    return corners


def halves_pa(hose: Hose) -> tuple[float, float]:
    """A wall across the crest, the outlet open, the tank full: the resting water's pressure on it from
    the tank's side and from the outlet's. The air is in both; their difference is ``ρ·g·h``."""
    air = air_pa(hose.altitude_m)
    return (
        air - RHO_KG_M3 * G0 * hose.crest_m,
        air - RHO_KG_M3 * G0 * (hose.crest_m + hose.fall_m),
    )


def later(hose: Hose, drop_m: float, steps: int) -> float:
    """How far the surface has fallen ``steps`` steps on; the hose stays full while water runs."""
    if isinstance(steps, bool) or not isinstance(steps, int) or steps < 0:
        raise ValueError("a run is naught or more whole steps")
    drop = drop_m
    for _ in range(steps):
        speed = figures(hose, drop).speed_m_s
        if speed == 0:
            break
        drop = min(INLET_M, drop + speed * math.pi * BORE_M**2 / 4 / TANK_M2 * STEP_S)
    return drop
