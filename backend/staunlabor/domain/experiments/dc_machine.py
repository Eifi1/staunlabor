"""A permanent-magnet direct-current machine: the one model shared by a
generator turned by a person and a small motor turned by a current.

The machine is three numbers. Its constant ``k``, which is both the voltage it
makes per angular speed and the torque it needs (or gives) per ampere: in SI
units the two are one number (Wikipedia, "Motor constants": "1 N·m/A = 1 J·s/C
= 1 V·s (same units as back EMF constant)"; ``K_e = 1/K_v`` and
``K_T = 1/K_v(SI)``). The resistance ``R`` of its winding. And a friction
torque ``τ_f`` of its brushes and bearings, the same at every speed while it
turns.

**Turned at ω** it makes the electromotive force ``E = k·ω`` (the back EMF, "a
running motor generates a back-EMF proportional to the speed", ibid.). A
current ``I`` through the winding loses ``I·R`` of it inside, as Joule heat
``I²·R`` (Wikipedia, "Joule heating": ``P = IV = I²R = V²/R``), and pulls on the
shaft with ``k·I`` (``K_T = τ/I_a``, ibid.), against the turn of a generator,
with the turn of a motor.

**As a generator on a resistance** ``R_L`` (:func:`current_a`): ``I = E/(R +
R_L)``, the terminals at ``V = E − I·R`` (:func:`terminal_v`), the shaft needs
``τ = k·I + τ_f`` (:func:`shaft_nm`), and what goes in, ``τ·ω``, comes out as
``V·I`` in the load, ``I²·R`` in the winding and ``τ_f·ω`` in the bearings. With
nothing connected no current flows, and only the friction brakes. Asked for a
shaft power instead of a speed, :func:`speed_for` solves
``k²·ω²/(R + R_L) + τ_f·ω = P`` for ω.

**As a motor** the same relations hold the other way round: a source of ``V``
drives ``I = (V − k·ω)/R`` (:func:`motor_current_a`; Wikipedia, "Brushed DC
electric motor": "I = (V_applied − V_cemf)/R_armature"), so a motor turning at
ω and carrying ``I`` needs ``V = k·ω + I·R`` at its terminals (:func:`motor_v`,
the article's voltage balance ``V_m = E_b + R_m·I_a``), and its shaft gives its
load ``k·I − τ_f`` (:func:`motor_shaft_nm`). The solar cells' motor
(``solar_cell.py``) runs it so. This module holds what the exhibits built on it
use; a page that needs more adds its functions here, from the same three
numbers.

**What it leaves out.** The winding's inductance: the current follows the speed
at once (the electrical time constant of a small machine is milliseconds, the
pedals' turn a second). The commutator's ripple, the voltage dropped at the
brushes, the iron's losses, a friction that grows with speed, the winding
warming up.

Imported by more than one exhibit: a change here unchecks every one of them
(``domain/checks``, the fingerprint), so nothing an exhibit tunes lives here;
its machine's numbers are its own module's.
"""

from __future__ import annotations

import math
from dataclasses import dataclass


@dataclass(frozen=True)
class DcMachine:
    #: k: volts per radian a second, newton-metres per ampere.
    k_v_s: float
    #: R: the winding's resistance.
    resistance_ohm: float
    #: τ_f: the friction torque while it turns.
    friction_nm: float = 0.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.k_v_s) and self.k_v_s > 0):
            raise ValueError("a machine's constant is more than naught")
        if not (math.isfinite(self.resistance_ohm) and self.resistance_ohm > 0):
            raise ValueError("a winding's resistance is more than naught")
        if not (math.isfinite(self.friction_nm) and self.friction_nm >= 0):
            raise ValueError("a friction torque is naught or more")


def _speed(speed_rad_s: float) -> None:
    if not (math.isfinite(speed_rad_s) and speed_rad_s >= 0):
        raise ValueError("the machine turns forwards, at naught or more")


def _load(load_ohm: float | None) -> None:
    if load_ohm is not None and not (math.isfinite(load_ohm) and load_ohm > 0):
        raise ValueError("a load is a resistance of more than naught, or none")


def emf_v(m: DcMachine, speed_rad_s: float) -> float:
    """``E = k·ω``: the voltage the turning machine makes."""
    _speed(speed_rad_s)
    return m.k_v_s * speed_rad_s


def current_a(m: DcMachine, speed_rad_s: float, load_ohm: float | None) -> float:
    """``I = E/(R + R_L)``: the current a generator drives through a load;
    naught with nothing connected (``None``)."""
    _load(load_ohm)
    e = emf_v(m, speed_rad_s)
    return 0.0 if load_ohm is None else e / (m.resistance_ohm + load_ohm)


def terminal_v(m: DcMachine, speed_rad_s: float, current: float) -> float:
    """``V = E − I·R``: the generator's terminals, the winding's drop taken off."""
    return emf_v(m, speed_rad_s) - current * m.resistance_ohm


def shaft_nm(m: DcMachine, speed_rad_s: float, current: float) -> float:
    """``τ = k·I + τ_f``: the torque a generator's shaft needs to keep turning;
    the friction only while it turns."""
    _speed(speed_rad_s)
    return m.k_v_s * current + (m.friction_nm if speed_rad_s > 0 else 0.0)


def speed_for(m: DcMachine, load_ohm: float | None, shaft_w: float) -> float:
    """The speed at which a generator on ``load_ohm`` takes ``shaft_w`` at its
    shaft: the root of ``k²·ω²/(R + R_L) + τ_f·ω = P``. With nothing connected
    only the friction takes power, ``ω = P/τ_f``; without friction either,
    nothing takes it, and the speed is unbounded (``math.inf``)."""
    _load(load_ohm)
    if not (math.isfinite(shaft_w) and shaft_w >= 0):
        raise ValueError("a shaft's power is naught or more")
    tf = m.friction_nm
    if shaft_w == 0:
        return 0.0
    if load_ohm is None:
        return shaft_w / tf if tf > 0 else math.inf
    a = m.k_v_s**2 / (m.resistance_ohm + load_ohm)
    # The root written so it does not lose its digits to the cancellation of
    # −τ_f and the square root when the friction dominates (a small power).
    return 2 * shaft_w / (tf + math.sqrt(tf * tf + 4 * a * shaft_w))


def motor_current_a(m: DcMachine, volts: float, speed_rad_s: float) -> float:
    """``I = (V − k·ω)/R``: the current a source of ``volts`` drives through the
    motor turning at ``speed_rad_s``; backwards (below naught) where the motor's
    own EMF is the larger."""
    if not math.isfinite(volts):
        raise ValueError("a voltage is a finite number")
    return (volts - emf_v(m, speed_rad_s)) / m.resistance_ohm


def motor_v(m: DcMachine, speed_rad_s: float, current: float) -> float:
    """``V = k·ω + I·R``: the voltage at the terminals of a motor turning at
    ``speed_rad_s`` with ``current`` through it, its EMF and its winding's drop."""
    return emf_v(m, speed_rad_s) + current * m.resistance_ohm


def motor_shaft_nm(m: DcMachine, current: float) -> float:
    """``τ = k·I − τ_f``: the torque a motor carrying ``current`` gives its load
    while it turns; at or below naught the friction holds it still."""
    if not math.isfinite(current):
        raise ValueError("a current is a finite number")
    return m.k_v_s * current - m.friction_nm
