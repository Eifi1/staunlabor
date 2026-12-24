"""What the little rotor at the back is for (the page ``helicopter``): a light helicopter hovers, its engine turns the
rotor one way, and so the rotor turns the cabin the other way, until something holds it.

**The helicopter** is the Hughes OH-6A, because its numbers are public. Radius, chord, the tail rotor's place, the mass
and the moments of inertia: R. K. Heffley and others, NASA CR-3144 (1979), tables II-1 and II-3 and figure II-3. The
blade tips' speeds and the readings in free hover (:data:`MEASURED`): F. Robinson, NASA CR-114761 (1973), table II.

**The power of a rotor** (:func:`rotor_power_w`) has two parts. Holding ``T`` up by throwing air down costs at least
``√(T³/(2ρA))`` (momentum theory); a real rotor needs ``κ`` times that. Dragging the blades through the air costs
``σ·c/8·ρ·A·u³``. ``κ`` and ``c`` are from C. N. Keys, NASA CR-3083 (1979), §§1.3 and 1.4, worked out there for another,
larger helicopter: 1.08 to 1.22 for the main rotor by its load, the middle taken, and 1.4 for the tail rotor; a drag
coefficient of 0.008, and 0.0027 more for the small blades. Nothing is fitted to the readings.

**The torque** on the cabin is the rotor's power over its rate. A push at the tail times its lever arm turns the other
way; :func:`hold_n` is the push at which nothing is left over.

**The turn** (:func:`step`): what is left over, over the moment of inertia, speeds the cabin up. A tail rotor that runs
also brakes, by 0.8645 a second (``N′r`` in hover, table II-3, the maker's own estimate for small motions); one that
stands still does not. The step is exact, so its length does not matter. A positive turn is the nose to the right, as
for a rotor that turns to the left seen from above.

**Two rotors on one mast** (``pair``) share the same blades and the same disc, one turning each way: the same power in
this model, and no torque. Without the engine (``drive`` ``none``) the air turns the rotor, and the torque is gone.

Left out: the ground 2 m below in the readings, the wind of the main rotor on the fuselage, losses in the gears and the
wind over a cabin that spins; that a longer boom weighs more and is harder to turn; the way the pair's rotors disturb
each other; the helicopter's sinking when the engine is off, and how fast its rotor then turns.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

G_M_S2 = 9.80665
AIR_KG_M3 = 1.225
FOOT_M = 0.3048
INCH_M = 0.0254


@dataclass(frozen=True)
class Rotor:
    """A rotor: its radius, how much of its disc is blade, its tips' speed, how many times the least power its push
    costs, and its blades' drag coefficient."""

    radius_m: float
    solidity: float
    tip_m_s: float
    kappa: float
    drag: float


#: Four blades 17.1 cm deep, 666 ft/s at the tips.
MAIN = Rotor(4.013, 4 * 0.171 / (math.pi * 4.013), 666 * FOOT_M, 1.15, 0.008)
#: Two blades 12 cm deep, 692 ft/s at the tips.
TAIL = Rotor(0.648, 2 * 0.12 / (math.pi * 0.648), 692 * FOOT_M, 1.4, 0.0107)

#: The tail rotor's hub at station 282 inches, the mast at 100.
ARM_M = (282 - 100) * INCH_M
#: The mass at which the push was read, 2400 lb.
MASS_KG = 1089.0
#: Two loadings, kg, and their moments of inertia about the upright axis, kg·m²; between and beyond them a straight line.
LOADINGS = ((998.0, 934.0), (1157.0, 979.0))
#: What a running tail rotor takes off the turn each second.
BRAKE_PER_S = 0.8645
#: In free hover at 666 ft/s: the rotor's push, lb, the engine's power, hp, the tail rotor's push, lb, and power, hp.
MEASURED = (
    (2800.0, 263.0, 158.0, 27.5),
    (2400.0, 215.0, 130.0, 20.9),
    (2000.0, 177.0, 112.0, 15.8),
    (1700.0, 151.0, 93.0, 13.1),
)

LAYOUTS = ("tail", "stopped", "pair")
DRIVES = ("engine", "none")


def ideal_power_w(thrust_n: float, radius_m: float) -> float:
    """The least power that holds a thrust, by throwing air through a disc."""
    return math.sqrt(thrust_n**3 / (2 * AIR_KG_M3 * math.pi * radius_m**2))


def rotor_power_w(rotor: Rotor, thrust_n: float) -> float:
    """What the rotor takes for its thrust, and for its blades' drag."""
    disc = AIR_KG_M3 * math.pi * rotor.radius_m**2
    blades = rotor.solidity * rotor.drag / 8 * disc * rotor.tip_m_s**3
    return rotor.kappa * ideal_power_w(thrust_n, rotor.radius_m) + blades


def torque_nm(mass_kg: float) -> float:
    """What the driven rotor turns the cabin with, in hover: its power over its rate."""
    return rotor_power_w(MAIN, mass_kg * G_M_S2) * MAIN.radius_m / MAIN.tip_m_s


def hold_n(mass_kg: float, arm_m: float) -> float:
    """The push at the tail that holds the cabin still."""
    return torque_nm(mass_kg) / arm_m


def inertia_kg_m2(mass_kg: float) -> float:
    """How hard the cabin is to turn, on the line through the two loadings."""
    (light, small), (heavy, large) = LOADINGS
    return small + (mass_kg - light) * (large - small) / (heavy - light)


@dataclass(frozen=True)
class Setup:
    """The page's start: the tail rotor running and pushing just enough, the engine on."""

    layout: str = "tail"
    drive: str = "engine"
    mass_kg: float = MASS_KG
    arm_m: float = ARM_M
    push_n: float = hold_n(MASS_KG, ARM_M)

    def __post_init__(self) -> None:
        if self.layout not in LAYOUTS:
            raise ValueError("the layout is tail, stopped or pair")
        if self.drive not in DRIVES:
            raise ValueError("the drive is engine or none")
        if not 600 <= self.mass_kg <= 1270:
            raise ValueError("the mass is 600 to 1270 kg")
        if not 4 <= self.arm_m <= 7:
            raise ValueError("the lever arm is 4 to 7 m")
        if not 0 <= self.push_n <= 1200:
            raise ValueError("the push is 0 to 1200 N")


@dataclass(frozen=True)
class HelicopterFigures:
    main_w: float
    #: What the engine turns the cabin with, and what the tail turns it back with.
    torque_nm: float
    back_nm: float
    #: The push that would hold the cabin, and what the tail rotor would then take.
    hold_n: float
    held_w: float
    tail_w: float
    #: The tail rotor's part of the engine's power, naught without the engine.
    share: float
    inertia_kg_m2: float
    accel_rad_s2: float
    #: What the running tail rotor's brake lets the turn settle at; naught where nothing brakes.
    settle_rad_s: float
    #: From rest to the first whole turn, with the tail rotor standing still; naught otherwise.
    first_turn_s: float


def figures(s: Setup) -> HelicopterFigures:
    """All the page says of a setup, apart from the turn as it runs."""
    driven = s.drive == "engine"
    main = rotor_power_w(MAIN, s.mass_kg * G_M_S2) if driven else 0.0
    torque = torque_nm(s.mass_kg) if driven and s.layout != "pair" else 0.0
    runs = s.layout == "tail"
    back = s.push_n * s.arm_m if runs else 0.0
    tail = rotor_power_w(TAIL, s.push_n) if runs else 0.0
    inertia = inertia_kg_m2(s.mass_kg)
    accel = (torque - back) / inertia
    hold = torque / s.arm_m
    return HelicopterFigures(
        main_w=main,
        torque_nm=torque,
        back_nm=back,
        hold_n=hold,
        held_w=rotor_power_w(TAIL, hold),
        tail_w=tail,
        share=tail / (main + tail) if driven else 0.0,
        inertia_kg_m2=inertia,
        accel_rad_s2=accel,
        settle_rad_s=accel / BRAKE_PER_S if runs else 0.0,
        first_turn_s=math.sqrt(4 * math.pi / accel) if s.layout == "stopped" and driven else 0.0,
    )


@dataclass(frozen=True)
class Turn:
    """How the cabin turns: its rate and how far it has come, the nose to the right positive."""

    rate_rad_s: float = 0.0
    angle_rad: float = 0.0


def step(s: Setup, turn: Turn, dt: float) -> Turn:
    """The turn ``dt`` seconds later, exact for a setup that does not change meanwhile."""
    accel = figures(s).accel_rad_s2
    if s.layout != "tail":
        rate = turn.rate_rad_s + accel * dt
        return Turn(rate, turn.angle_rad + (turn.rate_rad_s + rate) / 2 * dt)
    settled = accel / BRAKE_PER_S
    left = math.exp(-BRAKE_PER_S * dt)
    over = turn.rate_rad_s - settled
    return Turn(settled + over * left, turn.angle_rad + settled * dt + over * (1 - left) / BRAKE_PER_S)
