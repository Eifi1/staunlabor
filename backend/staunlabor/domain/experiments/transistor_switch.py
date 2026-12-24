"""A tap for the current: a field-effect transistor, alone with a lamp and as a pair.

The exhibit is a transistor cut open (the page ``transistor``): a plate, the gate, lies
on a layer of glass over a strip of silicon. No current goes through the glass. A
positive voltage on the gate draws electrons under it; from the threshold on they form a
channel from source to drain, and a current can flow. Nothing moves but the electrons.

**The law** (:func:`current_a`). At the place ``y`` of a channel of length ``L`` the gate
draws charge in proportion to ``V_GS − V_T − V(y)``, where ``V(y)`` is the voltage the
channel itself has there, and the charge drifts with the field:
``I·dy = k'·W·(V_GS − V_T − V)·dV``. Summed from source to drain (MIT 6.012, fall 2005,
lecture 9, "gradual channel"): ``I = K·((V_GS − V_T)·V_DS − V_DS²/2)`` up to
``V_DS = V_GS − V_T``; there the channel is pinched off at the drain, and beyond it the
current stays ``K/2·(V_GS − V_T)²``. Below the threshold this law has no current at all.

**The part** is the 2N7000, a common single transistor. Its data sheet (onsemi, rev. 11,
March 2025, typical values): threshold 2.1 V, transconductance 320 mS at 200 mA. In the
law ``g = √(2·K·I)``, so ``K = g²/(2·I) = 0.256 A/V²``. The part strays: the sheet allows
a threshold from 0.8 to 3 V. Fully open the real one has more resistance than the law's
channel, and at 5 V on the gate the sheet's curves end near 0.8 A where the law says 1.08;
the page keeps the lamp's current under the sheet's 200 mA, where the two are close.

**The lamp** (:func:`figures`) is a fixed resistance between the supply and the drain, so
the current the lamp lets through and the one the transistor lets through must agree:
where the load line meets the curve, a quadratic.

**The pair** (:func:`pair`): two transistors on one input, the lower drawn open by a high
voltage, the upper, of the other kind, by a low one (CMOS). The upper is taken as the
lower's mirror image. MIT 6.012, fall 2009, lecture 15 works out the output in five
stretches. At exactly half the supply both are saturated and the law leaves the output
open between two values; the engine gives the middle. With the input at either end one of
the two is always shut: no current at rest.

**Not quite shut** (:func:`left_share`). Below the threshold the current of a real one
falls tenfold with every ``ln 10·kT/q`` at best, 59.5 mV at 300 K (Wikipedia,
"Subthreshold slope"), typically some 70 mV.

**What it leaves out.** The slope of the curves beyond pinch-off, the resistance of the
leads, warming (the threshold falls), the diode between drain and source, the time a
switching takes, and in chips of today carriers that are at their top speed, so that the
current grows in proportion to the gate voltage and not with its square.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The 2N7000's typical threshold, and its transconductance at a drain current.
THRESHOLD_V = 2.1
GM_S = 0.32
GM_AT_A = 0.2
#: K of the law, from the two: ``g = √(2KI)``.
K_A_V2 = GM_S**2 / (2 * GM_AT_A)
#: The least and the most threshold the sheet allows a single part.
THRESHOLD_LEAST_V, THRESHOLD_MOST_V = 0.8, 3.0
#: Where the sheet's curve for 5 V on the gate ends, read off its figure 1.
SHEET_AT_5V_A = 0.8
#: The sheet's continuous rating of the 2N7000 and the most its gate leaks, at 15 V.
MOST_A = 0.2
GATE_LEAK_A = 1e-8
GATE_LEAK_AT_V = 15.0
#: The sheet's typical gate capacitance; the pair drives the two gates of a next one.
GATE_F = 20e-12
#: The page's bounds: the gate, the supply, the lamp.
MOST_GATE_V = 5.0
SUPPLY_V = (1.0, 8.0)
LOAD_OHM = (50.0, 500.0)
#: The pair's supply.
PAIR_V = 5.0
#: Boltzmann's constant over the electron's charge, V/K, and room temperature.
K_OVER_Q = 8.617333262e-5
ROOM_K = 300.0
#: A typical swing of a small transistor, and a low threshold of today's chips.
TYPICAL_SWING_V = 0.07
LOW_THRESHOLD_V = 0.2
#: Transistors in the first microprocessor (Intel 4004, 1971) and in a phone's chip (Apple A17 Pro, 2023).
FIRST_CHIP = 2_300
PHONE_CHIP = 19_000_000_000


@dataclass(frozen=True)
class Setup:
    #: "one": a transistor with a lamp; "pair": two on one input.
    kind: str = "one"
    #: The voltage between gate and source; the pair's input.
    gate_v: float = 2.6
    #: The supply of the one with the lamp, and the lamp's resistance.
    supply_v: float = 5.0
    load_ohm: float = 50.0

    def __post_init__(self) -> None:
        if self.kind not in ("one", "pair"):
            raise ValueError("one transistor or a pair")
        if not (math.isfinite(self.gate_v) and 0 <= self.gate_v <= MOST_GATE_V):
            raise ValueError(f"the gate has 0 to {MOST_GATE_V:g} V")
        if not (math.isfinite(self.supply_v) and SUPPLY_V[0] <= self.supply_v <= SUPPLY_V[1]):
            raise ValueError(f"the supply gives {SUPPLY_V[0]:g} to {SUPPLY_V[1]:g} V")
        if not (math.isfinite(self.load_ohm) and LOAD_OHM[0] <= self.load_ohm <= LOAD_OHM[1]):
            raise ValueError(f"the lamp has {LOAD_OHM[0]:g} to {LOAD_OHM[1]:g} ohm")


@dataclass(frozen=True)
class Figures:
    #: "off", "linear" (the channel reaches the drain) or "saturated" (pinched off).
    region: str
    current_a: float
    #: The voltage left between drain and source.
    drain_v: float
    #: The heat in the transistor and in the lamp.
    tap_w: float
    lamp_w: float
    #: How much the drain's voltage changes for a small change at the gate.
    gain: float
    #: Below the threshold, the share of the current at the threshold that is left at best.
    left: float | None


@dataclass(frozen=True)
class Pair:
    #: "high" (upper open, lower shut), "both" (both part open) or "low".
    region: str
    out_v: float
    #: The current straight through both.
    through_a: float
    #: What a full turn of the output, up and down, takes from the supply.
    energy_j: float


def current_a(gate_v: float, drain_v: float) -> float:
    """The law of the gradual channel: off, linear or saturated."""
    if not (math.isfinite(gate_v) and math.isfinite(drain_v) and drain_v >= 0):
        raise ValueError("the drain is at the source's voltage or above")
    over = gate_v - THRESHOLD_V
    if over <= 0:
        return 0.0
    reach = min(drain_v, over)
    return K_A_V2 * (over * reach - reach**2 / 2)


def channel_v(over_v: float, drain_v: float, place: float) -> float:
    """``V_GS − V_T − V(y)``: how strongly the gate still draws at ``place`` of the way from
    source to drain, and so how many electrons are there. From the current being the same
    at every place: its square falls evenly along the channel."""
    if not 0 <= place <= 1:
        raise ValueError("a place in the channel is 0 to 1")
    if over_v <= 0:
        return 0.0
    end = over_v - min(drain_v, over_v)
    return math.sqrt(over_v**2 - place * (over_v**2 - end**2))


def carrier_place(over_v: float, drain_v: float, share: float) -> float:
    """Where in the channel ``share`` of its electrons lie behind: dots set out evenly in
    ``share`` stand as dense as the electrons do, and moved evenly in it they drift faster
    where the channel is thin."""
    if not (0 <= share <= 1 and over_v > 0):
        raise ValueError("a share is 0 to 1, in an open channel")
    end = over_v - min(drain_v, over_v)
    if over_v - end < 1e-6 * over_v:
        return share
    # Rounding may leave the last electron's cube a hair below naught, whose root is no real number.
    square = max(0.0, over_v**3 - share * (over_v**3 - end**3)) ** (2 / 3)
    return min(1.0, max(0.0, (over_v**2 - square) / (over_v**2 - end**2)))


def swing_v(kelvin: float) -> float:
    """``ln 10·kT/q``: the least voltage at the gate for a tenth of the current."""
    if not (math.isfinite(kelvin) and kelvin > 0):
        raise ValueError("a temperature is above naught")
    return math.log(10) * K_OVER_Q * kelvin


def left_share(below_v: float, swing: float) -> float:
    """``10^(−ΔV/S)``: what is left of the threshold's current ``below_v`` under it."""
    if not (math.isfinite(below_v) and below_v >= 0 and swing > 0):
        raise ValueError("the gate is at the threshold or below")
    return 10 ** (-below_v / swing)


def _drain_v(setup: Setup, over: float) -> float:
    """Where the load line meets the curve."""
    pinched = setup.supply_v - K_A_V2 / 2 * over**2 * setup.load_ohm
    if pinched >= over:
        return pinched
    # K·R/2·V² − (K·R·over + 1)·V + supply = 0, the smaller root, written so that nothing cancels.
    kr = K_A_V2 * setup.load_ohm
    half = over + 1 / kr
    part = 2 * setup.supply_v / kr
    return part / (half + math.sqrt(half**2 - part))


def figures(setup: Setup) -> Figures:
    """One transistor with its lamp."""
    over = setup.gate_v - THRESHOLD_V
    if over <= 0:
        left = left_share(-over, swing_v(ROOM_K))
        return Figures("off", 0.0, setup.supply_v, 0.0, 0.0, 0.0, left)
    drain = _drain_v(setup, over)
    current = current_a(setup.gate_v, drain)
    pinched = drain >= over
    gate_slope = K_A_V2 * min(drain, over)
    drain_slope = 0.0 if pinched else K_A_V2 * (over - drain)
    return Figures(
        region="saturated" if pinched else "linear",
        current_a=current,
        drain_v=drain,
        tap_w=current * drain,
        lamp_w=current**2 * setup.load_ohm,
        gain=-gate_slope / (1 / setup.load_ohm + drain_slope),
        left=None,
    )


def pair(in_v: float) -> Pair:
    """The pair at :data:`PAIR_V`: its output and the current straight through."""
    if not (math.isfinite(in_v) and 0 <= in_v <= PAIR_V):
        raise ValueError(f"the input has 0 to {PAIR_V:g} V")
    lower, upper = in_v - THRESHOLD_V, PAIR_V - in_v - THRESHOLD_V
    energy = 2 * GATE_F * PAIR_V**2
    if lower <= 0:
        return Pair("high", PAIR_V, 0.0, energy)
    if upper <= 0:
        return Pair("low", 0.0, 0.0, energy)
    # The weaker one is pinched off and sets the current; the other loses `lost` at it.
    weak, strong = min(lower, upper), max(lower, upper)
    lost = strong - math.sqrt(max(0.0, strong**2 - weak**2))
    if in_v == PAIR_V / 2:
        out = PAIR_V / 2
    elif in_v > PAIR_V / 2:
        out = lost
    else:
        out = PAIR_V - lost
    return Pair("both", out, K_A_V2 / 2 * weak**2, energy)
