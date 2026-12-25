"""How a switch notices that current is going astray (the page ``rcd``): it compares what flows out with what comes back.

**The ring.** Both wires of a circuit pass through one iron ring. What drives a magnetic field round the ring is the sum of the
currents through its hole, ``i_out(t) − i_back(t)``. As long as all current comes back it is naught, however large the load. A path to the
ground lets ``I = U/R`` past the ring, and this alone is left over. ``U`` is 230 V, ``R`` the whole path's resistance, taken as constant.

**The times** (:func:`limit_ms`). A device of rated residual current ``I_Δn`` without a delay must cut off within 300 ms at ``I_Δn``, 150 ms
at twice and 40 ms at five times as much; up to half of ``I_Δn`` it must not trip; between half and the whole it may. The three
steps are EN 61008-1's as German Wikipedia ("Fehlerstrom-Schutzschalter") has them; BEAMA's RCD Handbook (2025) has the first and the last.
Between two steps the longer time holds here. These are the longest times allowed, not a device's own.

**The curve** (:func:`curve_ms`). Curve c1 of IEC 479-1 (1984), below which ventricular fibrillation "is unlikely to occur", for alternating current
from the left hand to the feet, read in India's edition of the text, IS 8437-1:1993. Clause 4.3 gives 500 mA at 10 ms, 400 mA at 100 ms, 50 mA at 1 s and
40 mA from 3 s on. Between 100 ms and 1 s it says only "a smooth curve"; the three points there are read off its figure 5, to about a tenth.
Straight lines on two logarithmic scales join them; that is ours. BEAMA draws the same curve from the later editions.

**What it leaves out.** The skin, whose resistance falls while the current flows; the moment in the heartbeat; what trips the switch, a relay or
electronics; direct current, which such a ring does not see; the small currents that leak in every installation; the arc between the contacts.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

#: The mains, effective value, and its frequency.
VOLTS = 230.0
HERTZ = 50.0
LOAD_A = (0.0, 16.0)
PATH_KOHM = (1.0, 100.0)
#: The devices to choose from, by rated residual current, mA.
RATED_MA = (10.0, 30.0, 100.0, 300.0)
#: Up to this share of the rated current a device must not trip.
QUIET = 0.5
#: From how many times the rated current on it must have cut off, ms.
LIMITS = ((5.0, 40.0), (2.0, 150.0), (1.0, 300.0))
#: The circuit breaker beside it: its rated current, and how many times that it must carry for an hour (IEC 60898-1, through
#: German Wikipedia, "Leitungsschutzschalter").
BREAKER_A = 16.0
BREAKER_HOLDS = 1.13
#: Curve c1: ms, mA. The first two and the last two by clause 4.3, the three between read off figure 5.
CURVE = ((10.0, 500.0), (100.0, 400.0), (200.0, 365.0), (350.0, 200.0), (500.0, 100.0), (1000.0, 50.0), (3000.0, 40.0))


@dataclass(frozen=True)
class Circuit:
    #: What the appliance draws, effective value.
    load_a: float = 10.0
    #: R: the whole of the other path.
    path_kohm: float = 1.0
    #: I_Δn: the device's rated residual current.
    rated_ma: float = 30.0
    #: Where the other path leads: past the ring to the ground, or from one wire to the other.
    path: Literal["ground", "wires"] = "ground"

    def __post_init__(self) -> None:
        if not LOAD_A[0] <= self.load_a <= LOAD_A[1]:
            raise ValueError("the appliance draws 0 to 16 A")
        if not PATH_KOHM[0] <= self.path_kohm <= PATH_KOHM[1]:
            raise ValueError("the path has 1 to 100 kΩ")
        if self.rated_ma not in RATED_MA:
            raise ValueError("the device is rated at 10, 30, 100 or 300 mA")
        if self.path not in ("ground", "wires"):
            raise ValueError("the path leads to the ground or to the other wire")


@dataclass(frozen=True)
class CircuitFigures:
    #: Through the other path, and what of it does not come back through the ring.
    astray_ma: float
    missing_ma: float
    #: Through the ring, out and back, effective values.
    out_a: float
    back_a: float
    #: The missing part of what flows out, %.
    missing_pct: float
    #: What flows out, of the current a 16 A circuit breaker must carry for an hour, %.
    breaker_pct: float
    #: Whether the device must, may or must not trip.
    answer: Literal["must", "may", "not"]
    #: The longest it may take, if it must trip.
    limit_ms: float | None
    #: How long the current may last before it reaches curve c1; none if it never does.
    curve_ms: float | None


@dataclass(frozen=True)
class Moment:
    #: At one instant through the ring: out, back, and the sum.
    out_a: float
    back_a: float
    missing_ma: float
    on: bool


def limit_ms(missing_ma: float, rated_ma: float) -> float | None:
    """The longest time a device may take to cut off; none if it need not."""
    return next((ms for times, ms in LIMITS if missing_ma >= times * rated_ma), None)


def curve_ms(current_ma: float) -> float | None:
    """How long a current may last before it reaches curve c1; none if it never does. At most what the page's path lets through."""
    if current_ma <= CURVE[-1][1]:
        return None
    at = next(k for k in range(1, len(CURVE)) if current_ma >= CURVE[k][1])
    (soon, more), (late, less) = CURVE[at - 1], CURVE[at]
    return soon * (late / soon) ** (math.log(more / current_ma) / math.log(more / less))


def figures(circuit: Circuit) -> CircuitFigures:
    """What the ring is left with, and what the device makes of it."""
    astray = VOLTS / circuit.path_kohm
    missing = astray if circuit.path == "ground" else 0.0
    out = circuit.load_a + astray / 1000
    limit = limit_ms(missing, circuit.rated_ma)
    return CircuitFigures(
        astray_ma=astray,
        missing_ma=missing,
        out_a=out,
        back_a=circuit.load_a if circuit.path == "ground" else out,
        missing_pct=100 * missing / 1000 / out,
        breaker_pct=100 * out / (BREAKER_A * BREAKER_HOLDS),
        answer="must" if limit is not None else "may" if missing > QUIET * circuit.rated_ma else "not",
        limit_ms=limit,
        curve_ms=curve_ms(astray),
    )


def moment(circuit: Circuit, ms: float) -> Moment:
    """The currents through the ring ``ms`` after the other path has closed, before it if negative. A device that must trip takes the
    longest time allowed."""
    if not math.isfinite(ms):
        raise ValueError("the time is a number")
    f = figures(circuit)
    if f.limit_ms is not None and ms >= f.limit_ms:
        return Moment(0.0, 0.0, 0.0, False)
    swing = math.sqrt(2) * math.sin(2 * math.pi * HERTZ * ms / 1000)
    if ms < 0:
        return Moment(swing * circuit.load_a, swing * circuit.load_a, 0.0, True)
    return Moment(swing * f.out_a, swing * f.back_a, swing * f.missing_ma, True)
