"""Full in seconds, empty in minutes (the page ``supercapacitor``): a supercapacitor and a lithium-ion battery of nearly the
same weight are filled from one charger, or drive one load, and the question is how long each of them takes.

**The capacitor** is one cell of Maxwell's data sheet BCAP3000 (2021): 3000 F, 0.23 mΩ, 2.7 V, 475 g, the values the maker
guarantees. A capacitor's voltage falls with its charge, ``U = Q/C``, so it holds ``½·C·U²`` and gives three quarters of it
on the way to half the voltage; there the page calls it empty, as the data sheet's cycle does ("from VR to 1/2VR").

**A steady power** (:func:`_primitive`). With the resistance ``R`` in series the load gets ``P = (U − I·R)·I``, the charger
gives ``P = (U + I·R)·I``. Each is a quadratic for the current, and ``C·dU = ∓I·dt`` is then summed in closed form over the
voltage: no step in time. The voltage at a given moment is found by halving. The load stops when the cell's terminals are at
half the voltage. The charger gives its power until the terminals are at 2.7 V, holds them there, and counts the cell as full
at :data:`FULL` of the voltage, 99 % of the energy.

**The battery** is ten cells of Molicel's data sheet INR-18650-P28A side by side, 460 g: 2.8 Ah and 10.3 Wh each, 20 mΩ, at
most 35 A out and 8.4 A in. It has one voltage, energy over charge, from full to empty, and its resistance in series; the
charger's power goes in up to the greatest charging current, and a load that asks for more than the greatest current gets
nothing.

**Left out:** a real battery's voltage falls too, from 4.2 to 2.5 V, and its last part goes in ever more slowly
(the data sheet has 1.5 hours at 2.8 A, this model one); the capacitor's own discharge, which empties it in weeks; heat and
cold, ageing, and the electronics that make a steady voltage of a falling one. Nor is the capacitor held to its own limits of
current: its sheet allows 170 A (15 K of warming) to 280 A (40 K) for good, and up to 1481 A flow here (2000 W at half the
voltage). Single fillings of seconds are meant.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

#: The capacitor cell: F, Ω, V (Maxwell, the guaranteed values).
FARAD = 3000.0
CAP_OHM = 0.00023
CAP_V = 2.7
#: Where the page calls it empty and full: the share of the voltage.
EMPTY = 0.5
FULL = 0.995
#: The battery: how many cells, and each cell's Ah, Wh, Ω and greatest currents out and in, A (Molicel).
CELLS = 10
CELL_AH = 2.8
CELL_WH = 10.3
CELL_OHM = 0.020
CELL_OUT_A = 35.0
CELL_IN_A = 8.4
#: The settings' ends: the power, W.
LEAST_W = 10.0
MOST_W = 2000.0

_HOUR = 3600.0
_BATTERY_V = CELL_WH / CELL_AH
_BATTERY_OHM = CELL_OHM / CELLS


@dataclass(frozen=True)
class Setup:
    #: Whether a charger fills both or a load empties both.
    task: Literal["fill", "drain"] = "fill"
    #: What the charger gives, or the load asks for, W.
    power_w: float = 1000.0

    def __post_init__(self) -> None:
        if self.task not in ("fill", "drain"):
            raise ValueError("the stores are filled or drained")
        if not (math.isfinite(self.power_w) and LEAST_W <= self.power_w <= MOST_W):
            raise ValueError(f"the power is {LEAST_W:g} to {MOST_W:g} W")


def _root(setup: Setup, volt: float) -> float:
    """``√(U² ∓ 4·R·P)``: twice the terminals' voltage less the inner one."""
    sign = 1 if setup.task == "fill" else -1
    return math.sqrt(volt * volt + sign * 4 * CAP_OHM * setup.power_w)


def _primitive(setup: Setup, volt: float) -> float:
    """What the time at a steady power is a difference of: ``1/I = (U + √(U² ∓ 4RP))/(2P)``, summed over ``C·U``, s."""
    root = _root(setup, volt)
    sign = 1 if setup.task == "fill" else -1
    bent = volt * root + sign * 4 * CAP_OHM * setup.power_w * math.log(volt + root)
    return FARAD / (4 * setup.power_w) * (volt * volt + bent)


def _ends(setup: Setup) -> tuple[float, float]:
    """The capacitor's inner voltage at the start and where the steady power ends, V."""
    if setup.task == "fill":
        return EMPTY * CAP_V, min(FULL * CAP_V, CAP_V - CAP_OHM * setup.power_w / CAP_V)
    low = EMPTY * CAP_V
    return CAP_V, low + CAP_OHM * setup.power_w / low


def _steady_s(setup: Setup) -> float:
    start, end = _ends(setup)
    return abs(_primitive(setup, end) - _primitive(setup, start))


def _cap_s(setup: Setup) -> float:
    """How long the capacitor takes, s: at the steady power, and on filling the rest at the steady voltage."""
    steady = _steady_s(setup)
    if setup.task == "drain":
        return steady
    return steady + CAP_OHM * FARAD * math.log((CAP_V - _ends(setup)[1]) / (CAP_V * (1 - FULL)))


def _cap_wh(setup: Setup) -> float:
    """What goes through the capacitor's terminals, Wh."""
    joule = setup.power_w * _steady_s(setup)
    if setup.task == "fill":
        joule += CAP_V * FARAD * (FULL * CAP_V - _ends(setup)[1])
    return joule / _HOUR


def _battery_most(setup: Setup) -> tuple[float, float]:
    """The greatest current the battery may take or give, A, and the power at its terminals then, W."""
    if setup.task == "fill":
        amps = CELLS * CELL_IN_A
        return amps, amps * (_BATTERY_V + amps * _BATTERY_OHM)
    amps = CELLS * CELL_OUT_A
    return amps, amps * (_BATTERY_V - amps * _BATTERY_OHM)


def _battery_a(setup: Setup) -> float:
    """The battery's current, A: held at its limit on filling, naught where the load asks for more than it may give."""
    amps, watt = _battery_most(setup)
    if setup.power_w > watt:
        return amps if setup.task == "fill" else 0.0
    sign = 1 if setup.task == "fill" else -1
    root = math.sqrt(_BATTERY_V**2 + sign * 4 * _BATTERY_OHM * setup.power_w)
    return sign * (root - _BATTERY_V) / (2 * _BATTERY_OHM)


def _battery_v(setup: Setup) -> float:
    """The voltage at the battery's terminals, V."""
    return _BATTERY_V + (1 if setup.task == "fill" else -1) * _battery_a(setup) * _BATTERY_OHM


def _held_wh(volt: float) -> float:
    return FARAD * volt * volt / 2 / _HOUR


@dataclass(frozen=True)
class SupercapacitorFigures:
    #: What each holds in all, and what the capacitor gives down to half its voltage, Wh.
    cap_holds_wh: float
    cap_usable_wh: float
    battery_holds_wh: float
    #: How long each takes, s; ``None`` where the battery may not give so much.
    cap_s: float
    battery_s: float | None
    #: What goes through each one's terminals from start to end, Wh.
    cap_wh: float
    battery_wh: float
    #: The power that really goes into the battery or out of it, and the most that may, W.
    battery_w: float
    battery_most_w: float
    #: The most the full capacitor could give for a moment, half of it lost inside, W.
    matched_w: float


def figures(setup: Setup) -> SupercapacitorFigures:
    amps, volt = _battery_a(setup), _battery_v(setup)
    return SupercapacitorFigures(
        cap_holds_wh=_held_wh(CAP_V),
        cap_usable_wh=_held_wh(CAP_V) - _held_wh(EMPTY * CAP_V),
        battery_holds_wh=CELLS * CELL_WH,
        cap_s=_cap_s(setup),
        battery_s=CELLS * CELL_AH * _HOUR / amps if amps else None,
        cap_wh=_cap_wh(setup),
        battery_wh=CELLS * CELL_AH * volt if amps else 0.0,
        battery_w=amps * volt,
        battery_most_w=_battery_most(setup)[1],
        matched_w=CAP_V * CAP_V / (4 * CAP_OHM),
    )


@dataclass(frozen=True)
class Moment:
    #: The share of what can be used that is in each, 0 to 1.
    cap_level: float
    battery_level: float
    #: The voltage at each one's terminals, V.
    cap_v: float
    battery_v: float


def _inside_v(setup: Setup, seconds: float) -> float:
    """The capacitor's inner voltage so long after the start, V."""
    start, end = _ends(setup)
    steady = _steady_s(setup)
    if seconds >= steady:
        if setup.task == "drain":
            return end
        past = min(seconds, _cap_s(setup)) - steady
        return CAP_V - (CAP_V - end) * math.exp(-past / (CAP_OHM * FARAD))
    begun = _primitive(setup, start)
    low, high = 0.0, 1.0
    for _ in range(50):
        middle = (low + high) / 2
        if abs(_primitive(setup, start + (end - start) * middle) - begun) < seconds:
            low = middle
        else:
            high = middle
    return start + (end - start) * (low + high) / 2


def moment(setup: Setup, seconds: float) -> Moment:
    """How full each is so long after the start, and its voltage; each stands still once it is done."""
    if not (math.isfinite(seconds) and seconds >= 0):
        raise ValueError("the time is naught or more")
    volt = _inside_v(setup, seconds)
    low = _held_wh(EMPTY * CAP_V)
    done = seconds * _battery_a(setup) / (CELLS * CELL_AH * _HOUR)
    return Moment(
        cap_level=(_held_wh(volt) - low) / (_held_wh(CAP_V) - low),
        battery_level=min(1.0, done) if setup.task == "fill" else max(0.0, 1 - done),
        cap_v=min(CAP_V, (volt + _root(setup, volt)) / 2),
        battery_v=_battery_v(setup),
    )
