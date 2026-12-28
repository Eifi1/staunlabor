"""The propeller as a disc (the page ``propeller``): what a thrust costs at least, whatever the blades look like, for a disc of any size, at
rest or under way, in air or in water.

The exhibit is a propeller seen from the side with the stream of air or water that goes through it. The visitor changes the disc its
blades sweep, the thrust, the speed of travel and the medium.

**The model** is the momentum theory of Rankine and Froude (Wikipedia, "Disk loading"; J. G. Leishman, *Introduction to Aerospace Flight
Vehicles*, "Propellers"). The propeller is an infinitely thin disc of area ``A`` that pushes evenly on what flows through it. Far ahead the
medium comes on with the speed of travel ``V``; through the disc it goes with ``V + v``, far behind with ``V + 2v``. So

    ṁ = ρ·A·(V + v)          what goes through in a second
    T = ṁ·2v                 the thrust: its momentum
    P = T·(V + v)            the power: the thrust times the speed through the disc

and from the first two ``v = ½·(√(V² + 2T/(ρA)) − V)``. ``T·V`` of the power moves the vehicle, ``T·v`` stays behind in the jet, and the
share that moves it is ``V/(V + v)``. **At rest** ``P = √(T³/(2ρA))``: four times the disc, half the power.

**The page's start** (:class:`Propeller`) is ours: a disc 2 m across, 1000 N, at rest, air at sea level (1.225 kg/m³).

**What it leaves out**, so that every real propeller needs more: the drag of the blades, the spin of the jet, the losses at the blades' tips,
a medium that gives way (air near the speed of sound) or boils (cavitation in water), the ground close under a rotor, which helps it, and
the ship's hull, in whose wake its propeller turns. Nothing here says how fast the propeller turns.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The bounds: the disc's diameter, the thrust, the speed of travel, the medium's density.
DIAMETER_M = (0.1, 50.0)
THRUST_N = (1.0, 1e6)
SPEED_M_S = (0.0, 100.0)
DENSITY = (0.5, 1100.0)


@dataclass(frozen=True)
class Propeller:
    #: The circle the blades sweep, across.
    diameter_m: float = 2.0
    thrust_n: float = 1000.0
    #: V: the speed of travel; naught is a hover, or a ship made fast.
    speed_m_s: float = 0.0
    #: ρ, kg/m³: air at sea level.
    density: float = 1.225

    def __post_init__(self) -> None:
        for name, (least, most) in (
            ("diameter_m", DIAMETER_M),
            ("thrust_n", THRUST_N),
            ("speed_m_s", SPEED_M_S),
            ("density", DENSITY),
        ):
            if not least <= getattr(self, name) <= most:
                raise ValueError(f"{name} must be {least:g} to {most:g}")


@dataclass(frozen=True)
class PropellerFigures:
    #: A: the disc.
    area_m2: float
    #: V + v: through the disc.
    disc_m_s: float
    #: V + 2v: far behind it.
    jet_m_s: float
    #: ṁ: what goes through in a second.
    flow_kg_s: float
    #: P: the least power.
    power_w: float
    #: How much of it moves the vehicle, in per cent; naught at rest.
    useful_pct: float
    #: P with four times the disc, all else the same.
    fourfold_w: float


def _added(propeller: Propeller, area_m2: float) -> float:
    """v: what the disc adds to the speed of the medium until it is through."""
    square = 2 * propeller.thrust_n / (propeller.density * area_m2)
    # ½·(√(V² + s) − V), written so that nothing is lost where V is large.
    return square / (2 * (propeller.speed_m_s + math.sqrt(propeller.speed_m_s**2 + square)))


def figures(propeller: Propeller) -> PropellerFigures:
    """The page's numbers for ``propeller``."""
    area = math.pi * propeller.diameter_m**2 / 4
    added = _added(propeller, area)
    disc = propeller.speed_m_s + added
    return PropellerFigures(
        area_m2=area,
        disc_m_s=disc,
        jet_m_s=disc + added,
        flow_kg_s=propeller.density * area * disc,
        power_w=propeller.thrust_n * disc,
        useful_pct=100 * propeller.speed_m_s / disc,
        fourfold_w=propeller.thrust_n * (propeller.speed_m_s + _added(propeller, 4 * area)),
    )
