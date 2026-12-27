"""The electric fence (the page ``electricfence``): thousands of volts on a wire, a pulse a second, and why the jolt is over
before it has carried much charge through whoever touches it.

**The energizer** (:func:`figures`, :func:`current_a`). A capacitor is charged and emptied into the fence, about once a second,
through a transformer (German Wikipedia, "Elektrozaun"). Seen from the fence it is taken as one capacitor charged to the voltage the wire
has while nobody touches it, ``C = 2E/U₀²``, behind one resistance ``R_i``. Whoever touches the wire and stands on the ground closes
the circuit with ``R``: ``I = U₀/(R_i + R)·e^(−t/τ)``, ``τ = (R_i + R)·C``. What flows in all is ``Q = C·U₀ = 2E/U₀``, whatever ``R``.
A real pulse rises less abruptly, and its shape depends on the transformer.

``R_i`` = 500 Ω is this page's choice: it halves the wire's voltage at 500 Ω. The guide "Sichere Weidezäune" (aid infodienst, table 2) has
7 to 15 kV at most on the fences of 12-volt energizers and 3.5 to 5 kV at 500 Ω, with 1 to 8 J stored. 500 Ω is the body in the
standard's test (IEC 60335-2-76, read in India's edition, IS 302-2-76:1999), whose limits are 5 J a pulse in it and one pulse a second;
the pulse's duration is there the shortest time that holds 95 % of its energy (:func:`figures`, ``duration_ms``).

**The line** (:func:`line_mc`). For short shocks the charge counts, not the current. Panescu, Kroll, Andrews and Pratt (2015) put
together from animal work and other published studies from which charge through the chest ventricular fibrillation set in: 1 mC at 1 µs, growing
with the duration by Weiss's law, about 100 mC from 10 ms to 5 s, 38 mA of alternating current for longer. The slope, 0.494 mC a
millisecond, is not in the abstract; it is taken from Maytum's slides on IEC TS 60479-2 (2018), who has the first stretch end at 100 ms
rather than 10. Joined here: Weiss's line up to the 100 mC, these up to the 38 mA; both joints are ours. It is a model's
line, no border between harmless and deadly: other limits for short pulses are 2.5 mC (New Zealand's, by US patent 5,767,592) and 4 mC (proposed,
by Kroll and others 2020).

**The socket** beside it: 230 V, effective value, through 1000 Ω, both constant, as at :mod:`residual_current`.

**What it leaves out.** The skin and the shoes, apart from ``R``; the way through the body; the moment in the heartbeat; the wire's own
resistance and capacity and the grass that leans on it; what a pulse feels like.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The sliders' ends: the wire's voltage untouched, the energy stored, the body's resistance.
VOLTAGE_KV = (5.0, 10.0)
ENERGY_J = (1.0, 5.0)
BODY_OHM = (400.0, 2000.0)
#: R_i: what stands for the energizer's transformer, the wire and the ground rod. Ours.
INSIDE_OHM = 500.0
#: From one pulse to the next.
PERIOD_S = 1.0
#: The share of a pulse's energy that its duration holds.
SHARE = 0.95
#: The line: Weiss's charge, mC, and its slope, mC a millisecond; the plateau, mC; the current for long shocks, mA.
WEISS_MC = 1.0
WEISS_SLOPE = 0.494
PLATEAU_MC = 100.0
LONG_MA = 38.0
#: The mains beside it: its effective voltage and the body it goes through.
SOCKET_V = 230.0
SOCKET_OHM = 1000.0


@dataclass(frozen=True)
class Fence:
    #: U₀: the pulse's voltage on the wire while nobody touches it.
    voltage_kv: float = 8.0
    #: E: what the capacitor holds.
    energy_j: float = 3.0
    #: R: from the hand to the ground.
    body_ohm: float = 500.0

    def __post_init__(self) -> None:
        if not VOLTAGE_KV[0] <= self.voltage_kv <= VOLTAGE_KV[1]:
            raise ValueError("the wire has 5 to 10 kV")
        if not ENERGY_J[0] <= self.energy_j <= ENERGY_J[1]:
            raise ValueError("the capacitor holds 1 to 5 J")
        if not BODY_OHM[0] <= self.body_ohm <= BODY_OHM[1]:
            raise ValueError("the body has 400 to 2000 Ω")


def _time(t_ms: float) -> None:
    if not (math.isfinite(t_ms) and t_ms >= 0):
        raise ValueError("a time after the start is naught or more")


def tau_ms(f: Fence) -> float:
    """``(R_i + R)·2E/U₀²``: how long until the current has fallen to 1/e."""
    return (INSIDE_OHM + f.body_ohm) * 2 * f.energy_j / (1000 * f.voltage_kv) ** 2 * 1000


def current_a(f: Fence, t_ms: float) -> float:
    """``U₀/(R_i + R)·e^(−t/τ)``: the current through the body ``t_ms`` after the pulse began."""
    _time(t_ms)
    return 1000 * f.voltage_kv / (INSIDE_OHM + f.body_ohm) * math.exp(-t_ms / tau_ms(f))


def charge_mc(f: Fence, t_ms: float) -> float:
    """``2E/U₀·(1 − e^(−t/τ))``: what has flowed through the body by then."""
    _time(t_ms)
    return -2 * f.energy_j / f.voltage_kv * math.expm1(-t_ms / tau_ms(f))


def socket_mc(t_ms: float) -> float:
    """What the mains have driven through their body by then: the effective current times the time."""
    _time(t_ms)
    return SOCKET_V / SOCKET_OHM * t_ms


def line_mc(t_ms: float) -> float:
    """The charge from which fibrillation sets in, in the model, for a shock ``t_ms`` long."""
    _time(t_ms)
    return max(min(WEISS_MC + WEISS_SLOPE * t_ms, PLATEAU_MC), LONG_MA * t_ms / 1000)


def nearest_ms(f: Fence) -> float:
    """When the charge comes nearest to the line, as a share of it: where ``(1 + c + c·x)·e^(−x) = c`` with ``x = t/τ`` and
    ``c`` the line's growth in ``τ``; the left side only falls, so halving finds it."""
    c = WEISS_SLOPE * tau_ms(f) / WEISS_MC
    low, high = 0.0, 50.0
    for _ in range(80):
        middle = (low + high) / 2
        if (1 + c + c * middle) * math.exp(-middle) > c:
            low = middle
        else:
            high = middle
    return low * tau_ms(f)


@dataclass(frozen=True)
class FenceFigures:
    #: C, seen from the fence, and τ.
    capacitance_nf: float
    tau_ms: float
    #: I at the start, and the voltage then left on the wire.
    peak_a: float
    touched_kv: float
    #: The shortest time that holds 95 % of the pulse's energy.
    duration_ms: float
    #: Q, and what of the energy the body gets.
    charge_mc: float
    body_j: float
    #: A pulse a second, spread over that second: the mean current.
    mean_ma: float
    #: The most the charge ever is of the line, when, and how much charge that is.
    nearest: float
    nearest_ms: float
    #: The mains' current, and when their charge reaches the line.
    socket_ma: float
    socket_ms: float


def figures(f: Fence) -> FenceFigures:
    """The page's numbers for ``f``."""
    tau, peak, charge, near = tau_ms(f), current_a(f, 0.0), 2 * f.energy_j / f.voltage_kv, nearest_ms(f)
    return FenceFigures(
        capacitance_nf=2000 * f.energy_j / f.voltage_kv**2,
        tau_ms=tau,
        peak_a=peak,
        touched_kv=peak * f.body_ohm / 1000,
        duration_ms=-math.log(1 - SHARE) / 2 * tau,
        charge_mc=charge,
        body_j=f.energy_j * f.body_ohm / (INSIDE_OHM + f.body_ohm),
        mean_ma=charge / PERIOD_S,
        nearest=charge_mc(f, near) / line_mc(near),
        nearest_ms=near,
        socket_ma=1000 * SOCKET_V / SOCKET_OHM,
        socket_ms=PLATEAU_MC * SOCKET_OHM / SOCKET_V,
    )
