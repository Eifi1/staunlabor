"""Twelve volts make a spark (the page ``ignition``): the coil of a petrol engine's ignition, whose current is broken off, and
why that gives tens of thousands of volts out of a car battery's twelve.

**Filling** (:func:`grown_a`). The battery drives a current through the primary winding, ``I = U/R₁·(1 − e^(−t/τ))``, ``τ = L/R₁``
(OpenStax, *University Physics* 2, section 14.4), and the field in the iron then holds ``E = ½·L·I²``. While it grows the secondary
winding has ``n·U·e^(−t/τ)`` (:func:`filling_v`), at most ``n`` times the battery: no spark.

**Breaking** (:func:`broken_v`). The current in the coil cannot stop at once. What the switch no longer lets through flows into the
capacitor beside it and into the secondary's own small capacitance, which counts ``n²`` times seen from the primary:
``C = C₁ + n²·(C₂ + C_p)``. With the switch's current falling evenly to naught in ``T``, ``L·i′ = −v`` and ``C·v′ = i − I·(1 − t/T)``
give, ``ω = 1/√(LC)`` (derived), ``v = (L·I/T)·(1 − cos ωt)`` up to ``T`` and ``v = (2L·I/T)·sin(ωT/2)·sin(ω(t − T/2))`` after it. A
slow break thus reaches twice ``L·I/T``, the coil's law ``v = L·di/dt``; a quick one ``I·√(L/C)``, at which the capacitance holds all of
the coil's energy and beyond which no haste helps. The secondary has ``n`` times ``v``.

**The numbers** are those of one Bosch coil for 12 volts, "K12V" (German Wikipedia, "Zündspule"): 9.7 mH, 3.1 Ω, 1 to 80 turns,
22 pF. The capacitor is that article's usual 0.22 µF; plug and lead count 50 pF, as ISO 6518-2 has it by the same article. **The gap** is
one in open air between two balls and breaks down at 3 kV/mm, the constant of the pages ``kelvin``, ``spark`` and ``piezolighter``;
between points, whose field is uneven, a lower voltage does.

**Chosen here**: the start's 4 ms, 10 µs, and 6 mm; that the current through the switch falls evenly; that only ``n`` changes when
the turns are changed, not the secondary's capacitance.

**What it leaves out.** The losses in iron and winding during the break, the stray field (the coupling of such coils is about 0.9), the
battery's 12 V beside the hundreds: a real coil stays below these voltages. The arc at the opening contacts, for which ``T`` stands; the
iron's saturation; the compressed gas in a cylinder, where a gap of the same width needs more; what the spark does once it burns.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The sliders' ends: how long the switch is closed, how long the break takes, turns of the secondary for one of the primary, the gap.
CLOSED_MS = (0.5, 15.0)
BREAK_US = (1.0, 10_000.0)
TURNS = (1.0, 200.0)
GAP_MM = (1.0, 15.0)
#: The battery and the coil "K12V": U, L and R₁; the secondary's own capacitance.
BATTERY_V = 12.0
HENRY = 9.7e-3
OHM = 3.1
OWN_PF = 22.0
#: The capacitor beside the switch, and plug with lead.
CAPACITOR_UF = 0.22
PLUG_PF = 50.0
#: Air at normal pressure breaks down at about this between rounded electrodes; between points at less.
AIR_KV_MM = 3.0


@dataclass(frozen=True)
class Setup:
    #: How long the switch was closed.
    closed_ms: float = 4.0
    #: T: how long the current through the switch takes to fall to naught.
    break_us: float = 10.0
    #: n: the secondary's turns for one of the primary.
    turns: float = 80.0
    #: The spark gap, in open air.
    gap_mm: float = 6.0

    def __post_init__(self) -> None:
        if not CLOSED_MS[0] <= self.closed_ms <= CLOSED_MS[1]:
            raise ValueError("the switch is closed for 0.5 to 15 ms")
        if not BREAK_US[0] <= self.break_us <= BREAK_US[1]:
            raise ValueError("the break takes 1 to 10,000 µs")
        if not TURNS[0] <= self.turns <= TURNS[1]:
            raise ValueError("the secondary has 1 to 200 turns for one of the primary")
        if not GAP_MM[0] <= self.gap_mm <= GAP_MM[1]:
            raise ValueError("the gap is 1 to 15 mm wide")


def _time(t: float) -> None:
    if not (math.isfinite(t) and t >= 0):
        raise ValueError("a time is naught or more")


def grown_a(t_ms: float, henry: float = HENRY, ohm: float = OHM) -> float:
    """``U/R₁·(1 − e^(−R₁t/L))``: the current ``t_ms`` after a coil was put to the battery."""
    _time(t_ms)
    return -BATTERY_V / ohm * math.expm1(-ohm * t_ms / 1000 / henry)


def filling_v(turns: float, t_ms: float) -> float:
    """``n·U·e^(−t/τ)``: the secondary's voltage while the current grows."""
    _time(t_ms)
    return turns * BATTERY_V * math.exp(-OHM * t_ms / 1000 / HENRY)


def _farad(turns: float) -> float:
    """``C₁ + n²·(C₂ + C_p)``, seen from the primary."""
    return CAPACITOR_UF * 1e-6 + turns**2 * (OWN_PF + PLUG_PF) * 1e-12


def _swing(turns: float) -> float:
    """``ω = 1/√(LC)``, per second."""
    return 1 / math.sqrt(HENRY * _farad(turns))


def broken_v(s: Setup, t_us: float) -> float:
    """The secondary's voltage ``t_us`` after the switch began to open, as long as no spark jumps."""
    _time(t_us)
    w, t, long = _swing(s.turns), t_us * 1e-6, s.break_us * 1e-6
    push = s.turns * HENRY * grown_a(s.closed_ms) / long
    if t <= long:
        return 2 * push * math.sin(w * t / 2) ** 2
    return 2 * push * math.sin(w * long / 2) * math.sin(w * (t - long / 2))


@dataclass(frozen=True)
class IgnitionFigures:
    #: I at the break and E = ½·L·I².
    amps: float
    energy_mj: float
    #: C, seen from the primary.
    capacitance_uf: float
    #: The highest voltage without a spark: on the primary, on the secondary, and when.
    primary_v: float
    peak_v: float
    peak_us: float
    #: When the first swing is over.
    swing_us: float
    #: What the gap needs, the widest gap the peak would jump, and when the spark jumps; none where it does not.
    needed_v: float
    reach_mm: float
    spark_us: float | None
    #: The secondary's voltage as the switch closes.
    closing_v: float


def _spark_us(s: Setup, peak_v: float, needed_v: float) -> float | None:
    """When the voltage first reaches what the gap needs, from the two halves of :func:`broken_v` turned round."""
    if peak_v < needed_v:
        return None
    w, long = _swing(s.turns), s.break_us * 1e-6
    push = s.turns * HENRY * grown_a(s.closed_ms) / long
    if broken_v(s, min(s.break_us, 1e6 * math.pi / w)) >= needed_v:
        return 2e6 / w * math.asin(math.sqrt(needed_v / (2 * push)))
    return s.break_us / 2 + 1e6 / w * math.asin(needed_v / peak_v)


def figures(s: Setup) -> IgnitionFigures:
    """The page's numbers for ``s``."""
    amps, half_us = grown_a(s.closed_ms), 1e6 * math.pi / _swing(s.turns)
    peak_us = min(half_us, (s.break_us + half_us) / 2)
    peak, needed = broken_v(s, peak_us), 1000 * AIR_KV_MM * s.gap_mm
    return IgnitionFigures(
        amps=amps,
        energy_mj=500 * HENRY * amps**2,
        capacitance_uf=1e6 * _farad(s.turns),
        primary_v=peak / s.turns,
        peak_v=peak,
        peak_us=peak_us,
        swing_us=min(2 * half_us, s.break_us / 2 + half_us),
        needed_v=needed,
        reach_mm=peak / 1000 / AIR_KV_MM,
        spark_us=_spark_us(s, peak, needed),
        closing_v=filling_v(s.turns, 0.0),
    )
