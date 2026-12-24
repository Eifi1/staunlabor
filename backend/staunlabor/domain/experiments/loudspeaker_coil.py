"""A coil that sings (the page ``loudspeaker``): a real woofer in a closed box, driven by one tone at a time.

**The driver** is Visaton's W 170 S, 8 ohms, as its maker states it: resonance 36 Hz, ``Q_ms`` 2.43, ``Q_es`` 0.66, an
equivalent volume of 38 L, 5.9 ohms of wire, 129 cm² of cone, ±10 mm of travel. The small-signal figures are the
primary ones here (they are what a workshop measures); the spring, the moving mass, the losses and the force factor
``Bl`` follow from them by the formulas of Wikipedia's "Thiele/Small parameters". They come out at 12.1 g and
4.95 T·m where the sheet prints 13 g and 5.4 T·m: its figures do not agree with one another more closely than that.

**The model.** The current pushes the coil with ``Bl·i``. Cone and coil are one mass on a spring, the suspension's and
the air's in the box, ``ρc²S²/V``, with the suspension's losses. The moving coil is a generator too: it makes
``Bl·v`` against the amplifier, which brakes the cone like a damper of ``(Bl)²/R_e``. The steady motion under a sine
is written down in closed form; nothing is stepped. The sound at 1 m is that of a small piston in a large wall, with
nothing coming round from behind: ``p = ρ·S·a/(2πr)`` with the cone's acceleration ``a``. So the response is a high
pass of the second order with the box's resonance ``f_c`` and quality ``Q_tc``.

**What it leaves out.** The coil's inductance (1.2 mH by the sheet), which takes sound away towards the top of the
page's range; the cone bending instead of moving as one; the box's walls, edges, filling and leaks; the bass-reflex
opening; everything that is not proportional to the voltage: beyond some 4 mm less of the winding is in
the field, the suspension stiffens, the wire warms up. Beyond ``LIMIT_MM`` the figures are the straight continuation
of the model, and the page says that the coil would strike.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Air at 25 °C, as Wikipedia's page of the parameters takes it: density and speed of sound.
AIR_KG_M3 = 1.184
SOUND_M_S = 346.1

#: The driver, by its maker's page: resonance in free air, the two qualities, the equivalent volume, the wire, the cone.
FREE_HZ = 36.0
MECHANICAL_Q = 2.43
ELECTRICAL_Q = 0.66
SUSPENSION_L = 38.0
COIL_OHM = 5.9
CONE_M2 = 0.0129
#: The maker's "excursion limit", either way.
LIMIT_MM = 10.0

#: What follows: the suspension's stiffness, the moving mass, its losses and the force factor B·l.
SPRING_N_M = AIR_KG_M3 * SOUND_M_S**2 * CONE_M2**2 / (SUSPENSION_L / 1000)
MASS_KG = SPRING_N_M / (2 * math.pi * FREE_HZ) ** 2
LOSS_KG_S = 2 * math.pi * FREE_HZ * MASS_KG / MECHANICAL_Q
FORCE_FACTOR = math.sqrt(2 * math.pi * FREE_HZ * MASS_KG * COIL_OHM / ELECTRICAL_Q)

#: The quality of the flattest response without a hump (Butterworth's).
FLAT_Q = math.sqrt(0.5)
#: The quietest pressure of the decibel's scale, Pa.
QUIET_PA = 2e-5

#: The page's bounds: volts, hertz, litres, and the magnet against the driver's own.
LEAST_V, MOST_V = 0.5, 20.0
LOWEST_HZ, HIGHEST_HZ = 20.0, 500.0
SMALLEST_L, LARGEST_L = 5.0, 200.0
WEAKEST, STRONGEST = 0.4, 2.0
MOUNTS = ("box", "wall")


@dataclass(frozen=True)
class Setup:
    #: The amplifier's voltage, effective: 2.83 V are 1 W into 8 ohms.
    volts: float = 2.83
    tone_hz: float = 50.0
    #: In a closed box, or in a wall with a whole room behind it.
    mount: str = "box"
    box_l: float = 20.0
    #: The magnet's field against the driver's own.
    magnet: float = 1.0

    def __post_init__(self) -> None:
        if not LEAST_V <= self.volts <= MOST_V:
            raise ValueError(f"the amplifier gives {LEAST_V:g} to {MOST_V:g} volts")
        if not LOWEST_HZ <= self.tone_hz <= HIGHEST_HZ:
            raise ValueError(f"the tone lies between {LOWEST_HZ:g} and {HIGHEST_HZ:g} Hz")
        if self.mount not in MOUNTS:
            raise ValueError("the driver sits in a box or in a wall")
        if not SMALLEST_L <= self.box_l <= LARGEST_L:
            raise ValueError(f"the box holds {SMALLEST_L:g} to {LARGEST_L:g} litres")
        if not WEAKEST <= self.magnet <= STRONGEST:
            raise ValueError(f"the magnet has {WEAKEST:g} to {STRONGEST:g} times its field")


@dataclass(frozen=True)
class LoudspeakerFigures:
    #: The current's effective value, and how far it runs ahead of the voltage, rad.
    current_a: float
    current_phase: float
    #: The largest force on the coil, B·l·i.
    force_n: float
    #: How far the cone goes each way, how far that lags behind the voltage (rad, below naught), and whether it can.
    travel_mm: float
    travel_phase: float
    strikes: bool
    #: What the moving coil makes against the amplifier, effective.
    back_v: float
    #: Voltage over current.
    ohms: float
    #: Sound at 1 m, and against the same driver far above its resonance.
    level_db: float
    against_db: float
    #: The electrical power, and the share of it that becomes sound.
    power_w: float
    efficiency: float
    #: The resonance and the quality where it is mounted.
    resonance_hz: float
    quality: float
    #: Where the response has fallen by 3 dB, and how high its hump stands.
    corner_hz: float
    hump_db: float
    #: The box with no hump and the deepest corner, L; None where the magnet brakes too little for any.
    flat_box_l: float | None


def stiffness_n_m(setup: Setup) -> float:
    """``k = k_s + ρc²S²/V``: the suspension and the air shut up in the box, side by side."""
    if setup.mount == "wall":
        return SPRING_N_M
    return SPRING_N_M * (1 + SUSPENSION_L / setup.box_l)


def damping_kg_s(setup: Setup) -> float:
    """``R_ms + (Bl)²/R_e``: the suspension's losses and the brake of the coil's own voltage."""
    return LOSS_KG_S + (FORCE_FACTOR * setup.magnet) ** 2 / COIL_OHM


def flat_box_l(magnet: float) -> float | None:
    """``V = V_as/((Q_flat/Q_ts)² − 1)``: the box that brings the quality to 1/√2."""
    quality = math.sqrt(SPRING_N_M * MASS_KG) / damping_kg_s(Setup(magnet=magnet))
    over = (FLAT_Q / quality) ** 2 - 1
    return SUSPENSION_L / over if over > 0 else None


def corner_hz(resonance_hz: float, quality: float) -> float:
    """Where a high pass of the second order is 3 dB down."""
    a = (1 / quality**2 - 2) / 2
    return resonance_hz * math.sqrt(a + math.sqrt(a * a + 1))


def hump_db(quality: float) -> float:
    """How high the response stands over its plateau at the most: naught up to a quality of 1/√2."""
    if quality <= FLAT_Q:
        return 0.0
    return 20 * math.log10(quality**2 / math.sqrt(quality**2 - 0.25))


def figures(setup: Setup) -> LoudspeakerFigures:
    """The page's numbers for one steady tone."""
    omega = 2 * math.pi * setup.tone_hz
    bl = FORCE_FACTOR * setup.magnet
    stiffness, damping = stiffness_n_m(setup), damping_kg_s(setup)
    # The mass's and the spring's reactance: below the resonance the spring rules, above it the mass.
    reactance = omega * MASS_KG - stiffness / omega
    speed = bl * setup.volts / (COIL_OHM * math.hypot(damping, reactance))
    lag = math.atan2(reactance, damping)
    current = speed * math.hypot(LOSS_KG_S, reactance) / bl
    ahead = math.atan2(reactance, LOSS_KG_S) - lag
    travel_mm = 1000 * math.sqrt(2) * speed / omega
    pressure = AIR_KG_M3 * CONE_M2 * omega * speed / (2 * math.pi)
    plateau = AIR_KG_M3 * CONE_M2 * bl * setup.volts / (2 * math.pi * COIL_OHM * MASS_KG)
    power = setup.volts * current * math.cos(ahead)
    # Through a half sphere of 1 m round the cone.
    sound = 2 * math.pi * pressure**2 / (AIR_KG_M3 * SOUND_M_S)
    resonance = math.sqrt(stiffness / MASS_KG) / (2 * math.pi)
    quality = math.sqrt(stiffness * MASS_KG) / damping
    return LoudspeakerFigures(
        current_a=current,
        current_phase=ahead,
        force_n=math.sqrt(2) * bl * current,
        travel_mm=travel_mm,
        travel_phase=-lag - math.pi / 2,
        strikes=travel_mm > LIMIT_MM,
        back_v=bl * speed,
        ohms=setup.volts / current,
        level_db=20 * math.log10(pressure / QUIET_PA),
        against_db=20 * math.log10(pressure / plateau),
        power_w=power,
        efficiency=sound / power,
        resonance_hz=resonance,
        quality=quality,
        corner_hz=corner_hz(resonance, quality),
        hump_db=hump_db(quality),
        flat_box_l=flat_box_l(setup.magnet),
    )
