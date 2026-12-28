"""The board that roars (the page ``bullroarer``): a flat slat on a cord, whirled in a circle, is turned about its long axis by the air
it is dragged through; each half-turn it stands broadside on once and pushes one wave of pressure, so the tone is twice its turning.

**From measurements.** N. H. Fletcher, A. Z. Tarnopolsky and J. C. S. Lai, "Rotational aerophones", J. Acoust. Soc. Am. 111 (2002),
1189-1196 (doi 10.1121/1.1446053), whirled aluminium slats 335 mm long and 40 to 100 mm wide by hand on 70 cm of string. The slat's
turning follows their eq. (2), ``f = 1.6·F/W − 5``, with the arm's turns a second ``F`` and the width ``W``, a line through all the
points of their Fig. 6 (:func:`turns_hz`). The level at 4 m was 60 dB at 72 and 72 dB at 120 turns of the arm a minute whatever the
width, and the power went as ``F^5.4`` (:func:`level_db`).

**From their theory.** The air's torque on a turning slat (their eqs. 5 and 7) is ``α·ρ·W⁴·ω·(ω₀ − ω)`` per metre: none at rest,
driving below the steady turning ``ω₀``, braking above; here ``ω₀`` is the measured one. The cord, twisted as the slat turns, pulls
back like a spring, ``κ·θ``. That is the whole equation of motion (:func:`run`): the air winds the cord up until it can hold it no
longer, the cord flings the slat the other way round, and it begins again.

**Their eqs. (1) and (3) are not used.** Eq. (3) turns eq. (2) into the speed through the air as ``ω = 1.1·V/W − 30``; but with
``V = L·Ω`` and L = 0.7 m the 1.6 has to be divided by L, not multiplied: 2.3. Eq. (1), too, gives about half the turnings of their own Figs. 5 and 6.
With the figures' values the slat's edge runs nearly as fast as the wind, not at the "about half" the paper takes from its eq. (3).

**The page's own choices, no source's:** ``α`` (the paper leaves it open), the cord's stiffness, set so that the turning reverses after a
few seconds, as the paper reports, and the slat's weight. None of the three enters the steady tone; they decide how far the cord is wound
and how long that takes. That the level falls with the fourth power of the turning while the slat slows is the paper's dipole, eq. (14).

**How far** (:func:`reach_m`): the level falls by 6 dB each time the distance doubles, down to the threshold of hearing of ISO 226, as
``equal_loudness`` has it, interpolated over the logarithm of the pitch. A still, open field without any other sound.

Left out: the uneven arm, which makes the roar pulsate at the arm's rhythm; the Doppler shift round the circle; the slat's profile; the
cone its path describes; a cord that stiffens as it is wound; wind, ground and noise on the sound's way.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.equal_loudness import HZ, THRESHOLD_DB

#: The paper's eq. (2): the slat's turns a second from the arm's over the width in metres.
SLOPE_M = 1.6
OFFSET_HZ = -5.0
#: Level measured at this distance, m, at this many turns of the arm a minute, dB, and the exponent of the power.
MEASURED_M = 4.0
MEASURED_RPM = 120.0
MEASURED_DB = 72.0
POWER = 5.4
#: The radius of the slat's path in rapid whirling, m, and the slat's length, m.
PATH_M = 0.8
SLAT_M = 0.335
#: Air, kg/m³.
AIR_KG_M3 = 1.2
#: The page's choices: the air's torque, no unit; the slat's mass per area, kg/m² (7 mm of wood at 600 kg/m³); the cord's stiffness,
#: N·m/rad, at the thickness, mm, it belongs to; the turns the cord is wound up by before the start.
TORQUE = 0.1
SLAT_KG_M2 = 4.2
CORD_NM = 2.5e-5
CORD_MM = 2.5
WOUND_TURNS = 5.0
#: The run: its length, s, the solver's step, s, and every which step is kept.
RUN_S = 30.0
STEP_S = 0.005
KEPT = 2
#: The bounds of the arm's turns a minute, the width and the cord's thickness in mm.
ARM_RPM = (60.0, 120.0)
WIDTH_MM = (40.0, 100.0)
CORDS_MM = (2.0, 4.0)


@dataclass(frozen=True)
class Roarer:
    """The arm's turns a minute, the slat's width and the cord's thickness."""

    arm_rpm: float = 90.0
    width_mm: float = 60.0
    cord_mm: float = 2.5

    def __post_init__(self) -> None:
        bounds = {"arm_rpm": ARM_RPM, "width_mm": WIDTH_MM, "cord_mm": CORDS_MM}
        for name, (low, high) in bounds.items():
            if not low <= getattr(self, name) <= high:
                raise ValueError(f"{name} must be {low:g} to {high:g}")


@dataclass(frozen=True)
class Moment:
    """One moment of the run: the cord's twist, turns, signed; the slat's turns a second, signed; the waves sent out so far; the level at
    4 m, dB, never below naught."""

    t: float
    twist_turns: float
    spin_hz: float
    waves: float
    level_db: float


@dataclass(frozen=True)
class RoarerFigures:
    """The page's figures: the slat's steady turns a second, the tone, twice that; the speed of the slat through the air and its edge's
    share of it; the level at 4 m; how far it is heard, None if not even there; the most turns of the cord the air can hold; between
    the run's last two reversals the time, and the cord's twist at the last one, None if the run is too short."""

    turns_hz: float
    tone_hz: float
    air_m_s: float
    edge_share: float
    level_db: float
    reach_m: float | None
    hold_turns: float
    every_s: float | None
    wound_turns: float | None


def turns_hz(roarer: Roarer) -> float:
    """How often a second the slat turns about its long axis while the cord leaves it alone."""
    return SLOPE_M * (roarer.arm_rpm / 60) / (roarer.width_mm / 1000) + OFFSET_HZ


def level_db(roarer: Roarer) -> float:
    """The level at 4 m, dB, the slat turning steadily."""
    return MEASURED_DB + 10 * POWER * math.log10(roarer.arm_rpm / MEASURED_RPM)


def threshold_db(hz: float) -> float:
    """The faintest tone of this pitch that is heard, dB; the pitch between 20 and 200 Hz here."""
    i = max(k for k, pitch in enumerate(HZ) if pitch <= hz)
    share = math.log(hz / HZ[i]) / math.log(HZ[i + 1] / HZ[i])
    return THRESHOLD_DB[i] + share * (THRESHOLD_DB[i + 1] - THRESHOLD_DB[i])


def reach_m(roarer: Roarer) -> float | None:
    """How far off the steady tone sinks below the threshold, m; None if that is nearer than the 4 m it was measured at."""
    over = level_db(roarer) - threshold_db(2 * turns_hz(roarer))
    return MEASURED_M * 10 ** (over / 20) if over >= 0 else None


def _rates(roarer: Roarer) -> tuple[float, float, float]:
    """The steady turning, rad/s; the air's torque and the cord's over the slat's moment of inertia, 1/rad and 1/s²."""
    width = roarer.width_mm / 1000
    inertia = SLAT_KG_M2 * SLAT_M * width**3 / 12
    cord = CORD_NM * (roarer.cord_mm / CORD_MM) ** 4
    return 2 * math.pi * turns_hz(roarer), TORQUE * AIR_KG_M3 * SLAT_M * width**4 / inertia, cord / inertia


def run(roarer: Roarer) -> tuple[list[Moment], list[tuple[float, float]]]:
    """Half a minute from rest, the cord wound up by hand: its moments, and at every reversal the time and the cord's twist in turns.
    Runge-Kutta of the fourth order."""
    steady, air, cord = _rates(roarer)
    loud = level_db(roarer)

    def pull(twist: float, spin: float) -> float:
        return air * spin * (steady - abs(spin)) - cord * twist

    twist, spin, waves, h = 2 * math.pi * WOUND_TURNS, 0.0, 0.0, STEP_S
    moments = [Moment(0.0, WOUND_TURNS, 0.0, 0.0, 0.0)]
    reversals: list[tuple[float, float]] = []
    for k in range(1, round(RUN_S / h) + 1):
        a = pull(twist, spin)
        s2 = spin + h / 2 * a
        b = pull(twist + h / 2 * spin, s2)
        s3 = spin + h / 2 * b
        c = pull(twist + h / 2 * s2, s3)
        s4 = spin + h * c
        d = pull(twist + h * s3, s4)
        next_twist = twist + h / 6 * (spin + 2 * s2 + 2 * s3 + s4)
        next_spin = spin + h / 6 * (a + 2 * b + 2 * c + d)
        if spin * next_spin < 0:
            share = spin / (spin - next_spin)
            reversals.append(((k - 1 + share) * h, abs(next_twist) / (2 * math.pi)))
        waves += h * (abs(spin) + abs(next_spin)) / (2 * math.pi)
        twist, spin = next_twist, next_spin
        if k % KEPT == 0:
            turning = abs(spin) / steady
            level = max(0.0, loud + 40 * math.log10(turning)) if turning > 0 else 0.0
            moments.append(Moment(k * h, twist / (2 * math.pi), spin / (2 * math.pi), waves, level))
    return moments, reversals


def figures(roarer: Roarer) -> RoarerFigures:
    """What the page shows of this slat, arm and cord."""
    turns = turns_hz(roarer)
    air_m_s = 2 * math.pi * roarer.arm_rpm / 60 * PATH_M
    steady, air, cord = _rates(roarer)
    _, reversals = run(roarer)
    return RoarerFigures(
        turns_hz=turns,
        tone_hz=2 * turns,
        air_m_s=air_m_s,
        edge_share=steady * roarer.width_mm / 2000 / air_m_s,
        level_db=level_db(roarer),
        reach_m=reach_m(roarer),
        hold_turns=air * steady**2 / (4 * cord) / (2 * math.pi),
        every_s=reversals[-1][0] - reversals[-2][0] if len(reversals) > 1 else None,
        wound_turns=reversals[-1][1] if reversals else None,
    )
