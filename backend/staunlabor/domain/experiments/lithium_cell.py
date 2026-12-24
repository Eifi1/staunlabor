"""The battery as a rocking chair: the lithium of a phone's cell goes across to
the graphite on charging and comes back in use (the page ``lithium``).

**The two shelves.** A sheet-like cobalt oxide and graphite, both with room for
lithium between their layers: ``LiCoO2 <=> CoO2 + Li+ + e-`` and ``C6 + Li+ + e-
<=> LiC6`` (Wikipedia's "Lithium-ion battery"). The ions pass through the
electrolyte, the electrons through the wire, one for one; "as the lithium ions
"rock" back and forth between the two electrodes, these batteries are also known
as "rocking-chair batteries"" (ibid.).

**Faraday's law** (:func:`capacity_mah_g`, :func:`lithium_g`). An electron for
each ion: ``Q/F`` moles for a charge ``Q``, so a gram of a material of ``M`` g/mol
that takes one ion a formula holds ``F/(3.6·M)`` mAh: graphite, six carbons an
ion, 372; cobalt oxide 274. Of the cobalt oxide's lithium only about half goes in
practice (Li et al., *Chem. Soc. Rev.* 54, 3441, 2025: 140 mAh/g).

**The cell** (:func:`open_v`). 4 Ah, as a phone's; its size is assumed. On the
way from empty to full the cobalt oxide's places go from 95 to 45 per cent taken
(just half its lithium) and the graphite's from 2 to 87: assumed ends, inside
which both fits below hold, and with which the cell at rest is just at its
charging limit when full. The voltage at rest is the cobalt oxide's less the
graphite's, ``U+(y) - U-(x)``, each a fit to measurements in Newman's Dualfoil
code, as Marquis et al. (arXiv:1905.12553)
use them and PyBaMM's parameter set "Marquis2019" prints them, with that cell's
limit of 4.1 V. (Many cells go to 4.2 V.)

**Charging and use** (:func:`course`). A single resistance ``R`` stands for all
that a current costs: ``V = U + I·R`` on charging, ``U - I·R`` in use. The charger
gives its current until ``V`` is at the limit, then holds ``V``, so that ``I = (U_max
- U)/R`` falls by itself; it stops at 3 per cent of the first current. In use the
current is constant until the cell is empty or its voltage under 3 V, which is
assumed (the cell of the fits stops at 3.105 V). The part at
a steady current is exact; the part at a steady voltage goes in Runge-Kutta steps
of 10 s.

**What is lost** (:func:`left_after`). If each round leaves out the same share
``e`` of the lithium, ``(1 - e)^N`` is left after ``N``.

**What it leaves out.** How long the lithium takes to spread inside the grains
and in the electrolyte, which makes a real cell reach its limit sooner than one
resistance does; heat and cold; the resistance's own change with the level; a
phone's control of its charger; every cause of ageing. The resistance is assumed,
not measured.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The Faraday constant, C/mol (CODATA 2022) and the elementary charge, C (exact).
F_C_MOL = 96_485.33212
E_C = 1.602176634e-19
#: Molar masses, g/mol: lithium, the six carbons that hold one, the cobalt oxide full of lithium.
LI_G_MOL = 6.94
C6_G_MOL = 6 * 12.011
LCO_G_MOL = 97.87

#: The phone's cell, Ah (assumed), and the share of places taken, empty and full.
CAPACITY_AH = 4.0
COBALT_EMPTY = 0.95
COBALT_FULL = 0.45
GRAPHITE_EMPTY = 0.02
GRAPHITE_FULL = 0.87
#: The voltage the charger holds, the one the phone stops at (assumed), and the share of the first current
#: at which charging ends.
LIMIT_V = 4.1
LOW_V = 3.0
END_SHARE = 0.03
#: The time step at a steady voltage, s, and the most of them.
STEP_S = 10.0
MOST_STEPS = 100_000

MODES = ("charge", "use")
#: The bounds: the current, A; the resistance, ohms; the level at the start.
CURRENT_A = (0.2, 10.0)
RESISTANCE_OHM = (0.01, 0.2)
START = (0.0, 1.0)


@dataclass(frozen=True)
class Phone:
    #: "charge" or "use".
    mode: str = "charge"
    #: The charger's current, or the phone's.
    current_a: float = 4.0
    #: All that a current costs, as one resistance.
    resistance_ohm: float = 0.05
    #: The level at the start, naught to one.
    start: float = 0.1

    def __post_init__(self) -> None:
        if self.mode not in MODES:
            raise ValueError("the battery is charged or used")
        if not _within(self.current_a, CURRENT_A):
            raise ValueError("the current is 0.2 to 10 A")
        if not _within(self.resistance_ohm, RESISTANCE_OHM):
            raise ValueError("the resistance is 10 to 200 milliohms")
        if not _within(self.start, START):
            raise ValueError("the level is naught to one")


def _within(x: float, bounds: tuple[float, float]) -> bool:
    return math.isfinite(x) and bounds[0] <= x <= bounds[1]


def capacity_mah_g(molar_g: float) -> float:
    """``F/(3.6·M)``: what a gram holds that takes one ion a formula."""
    if not (math.isfinite(molar_g) and molar_g > 0):
        raise ValueError("a molar mass is more than naught")
    return F_C_MOL / (3.6 * molar_g)


def lithium_g(charge_ah: float) -> float:
    """``Q·M/F``: the lithium that goes across with a charge."""
    if not (math.isfinite(charge_ah) and charge_ah >= 0):
        raise ValueError("a charge is naught or more")
    return charge_ah * 3600 / F_C_MOL * LI_G_MOL


def graphite_v(x: float) -> float:
    """``U-(x)``: the graphite against lithium metal, a share ``x`` of its places taken."""
    return (
        0.194
        + 1.5 * math.exp(-120.0 * x)
        + 0.0351 * math.tanh((x - 0.286) / 0.083)
        - 0.0045 * math.tanh((x - 0.849) / 0.119)
        - 0.035 * math.tanh((x - 0.9233) / 0.05)
        - 0.0147 * math.tanh((x - 0.5) / 0.034)
        - 0.102 * math.tanh((x - 0.194) / 0.142)
        - 0.022 * math.tanh((x - 0.9) / 0.0164)
        - 0.011 * math.tanh((x - 0.124) / 0.0226)
        + 0.0155 * math.tanh((x - 0.105) / 0.029)
    )


def cobalt_v(y: float) -> float:
    """``U+(y)``: the cobalt oxide against lithium metal, a share ``y`` of its places taken."""
    s = 1.062 * y
    return (
        2.16216
        + 0.07645 * math.tanh(30.834 - 54.4806 * s)
        + 2.1581 * math.tanh(52.294 - 50.294 * s)
        - 0.14169 * math.tanh(11.0923 - 19.8543 * s)
        + 0.2051 * math.tanh(1.4684 - 5.4888 * s)
        + 0.2531 * math.tanh((-s + 0.56478) / 0.1316)
        - 0.02167 * math.tanh((s - 0.525) / 0.006)
    )


def cobalt_taken(level: float) -> float:
    """``y``: the share of the cobalt oxide's places with lithium in them."""
    return COBALT_EMPTY - (COBALT_EMPTY - COBALT_FULL) * level


def graphite_taken(level: float) -> float:
    """``x``: the share of the graphite's places with lithium in them."""
    return GRAPHITE_EMPTY + (GRAPHITE_FULL - GRAPHITE_EMPTY) * level


def open_v(level: float) -> float:
    """``U = U+(y) - U-(x)``: the cell at rest, naught to one full."""
    return cobalt_v(cobalt_taken(level)) - graphite_v(graphite_taken(level))


def level_at(volts: float) -> float:
    """The level at which the cell at rest shows ``volts``, by halving; it only
    rises with the level. Naught or one outside its range."""
    low, high = 0.0, 1.0
    if volts <= open_v(low):
        return low
    if volts >= open_v(high):
        return high
    for _ in range(60):
        middle = (low + high) / 2
        if open_v(middle) < volts:
            low = middle
        else:
            high = middle
    return (low + high) / 2


@dataclass(frozen=True)
class Course:
    #: The times, s, and levels the course goes through, straight between them.
    points: tuple[tuple[float, float], ...]
    #: When the charger's voltage is at its limit; None in use, or where charging ends before.
    limit_s: float | None
    end_s: float
    end_level: float
    #: "full", "empty", or "low": the voltage under 3 V with lithium still across.
    ended: str


def _rate(phone: Phone, level: float) -> float:
    """How fast the level rises at the held voltage, 1/s."""
    return (LIMIT_V - open_v(level)) / phone.resistance_ohm / (CAPACITY_AH * 3600)


def _held(phone: Phone, t: float, level: float) -> list[tuple[float, float]]:
    """The course at the held voltage from ``level`` at ``t``, to 3 % of the first current."""
    last = level_at(LIMIT_V - END_SHARE * phone.current_a * phone.resistance_ohm)
    points: list[tuple[float, float]] = []
    h = STEP_S
    while level < last and len(points) < MOST_STEPS:
        a = _rate(phone, level)
        b = _rate(phone, level + h / 2 * a)
        c = _rate(phone, level + h / 2 * b)
        d = _rate(phone, level + h * c)
        gain = h / 6 * (a + 2 * b + 2 * c + d)
        if level + gain >= last:
            points.append((t + h * (last - level) / gain, last))
            break
        t, level = t + h, level + gain
        points.append((t, level))
    return points


def course(phone: Phone) -> Course:
    """From the start's level to the end of the charge, or of the phone's day."""
    speed = phone.current_a / (CAPACITY_AH * 3600)
    drop = phone.current_a * phone.resistance_ohm
    first = (0.0, phone.start)
    if phone.mode == "use":
        last = min(phone.start, level_at(LOW_V + drop))
        end = (phone.start - last) / speed
        return Course((first, (end, last)), None, end, last, "empty" if last == 0 else "low")
    turn = max(phone.start, level_at(LIMIT_V - drop))
    limit = (turn - phone.start) / speed
    points = [first, *([(limit, turn)] if limit > 0 else [])]
    points += _held(phone, limit, turn)
    end, last = points[-1]
    return Course(tuple(points), limit, end, last, "full")


def level_after(way: Course, t_s: float) -> float:
    """The level ``t_s`` after the start, straight between the course's points."""
    if not (math.isfinite(t_s) and t_s >= 0):
        raise ValueError("a time is naught or more")
    points = way.points
    if t_s >= way.end_s:
        return way.end_level
    low, high = 0, len(points) - 1
    while high - low > 1:
        middle = (low + high) // 2
        if points[middle][0] <= t_s:
            low = middle
        else:
            high = middle
    (t0, a), (t1, b) = points[low], points[high]
    return a + (b - a) * (t_s - t0) / (t1 - t0)


def time_to(way: Course, level: float) -> float | None:
    """When a charge first reaches ``level``; None where it starts above it or ends below."""
    before = way.points[0]
    if level < before[1] or level > way.end_level:
        return None
    for after in way.points[1:]:
        if after[1] >= level:
            return before[0] + (after[0] - before[0]) * (level - before[1]) / (after[1] - before[1])
        before = after
    return before[0]


@dataclass(frozen=True)
class Moment:
    level: float
    #: The voltage at the terminals and at rest, and the current that flows.
    volts: float
    rest_v: float
    current_a: float
    #: The lithium in the graphite that came across, mg, and the ions a second.
    lithium_mg: float
    ions_per_s: float


def moment(phone: Phone, way: Course, t_s: float) -> Moment:
    """The cell ``t_s`` after the start; at the end the current is off."""
    level = level_after(way, t_s)
    rest = open_v(level)
    over = t_s >= way.end_s
    if phone.mode == "use":
        current = 0.0 if over else phone.current_a
        volts = rest - current * phone.resistance_ohm
    else:
        current = 0.0 if over else max(0.0, min(phone.current_a, (LIMIT_V - rest) / phone.resistance_ohm))
        volts = rest + current * phone.resistance_ohm
    return Moment(
        level=level,
        volts=volts,
        rest_v=rest,
        current_a=current,
        lithium_mg=1000 * lithium_g(CAPACITY_AH * level),
        ions_per_s=current / E_C,
    )


def stored_wh(level: float) -> float:
    """``Q·∫U dz``: what the cell can give at rest from ``level`` down, by Simpson's rule."""
    if not _within(level, START):
        raise ValueError("the level is naught to one")
    n = 400
    h = level / n
    inner = sum((4 if k % 2 else 2) * open_v(k * h) for k in range(1, n))
    return CAPACITY_AH * h / 3 * (open_v(0.0) + inner + open_v(level))


def cobalt_g() -> float:
    """The cobalt oxide the cell needs: only half its lithium goes across."""
    return CAPACITY_AH * 1000 / (capacity_mah_g(LCO_G_MOL) * (COBALT_EMPTY - COBALT_FULL))


def graphite_g() -> float:
    """The graphite the cell needs."""
    return CAPACITY_AH * 1000 / (capacity_mah_g(C6_G_MOL) * (GRAPHITE_FULL - GRAPHITE_EMPTY))


def left_after(share: float, rounds: int) -> float:
    """``(1 - e)^N``: what is left of the lithium that goes to and fro."""
    if not _within(share, (0.0, 1.0)):
        raise ValueError("a share is naught to one")
    if rounds < 0:
        raise ValueError("the rounds are naught or more")
    return (1 - share) ** rounds


def share_lost(left: float, rounds: int) -> float:
    """``1 - c^(1/N)``: the share lost each round, if ``left`` remains after ``rounds``."""
    if not (_within(left, (0.0, 1.0)) and rounds > 0):
        raise ValueError("a share is naught to one, and the rounds are more than naught")
    return 1 - left ** (1 / rounds)


@dataclass(frozen=True)
class LithiumFigures:
    #: When the level is 80 %, when the voltage is at its limit, when it ends, s.
    eighty_s: float | None
    limit_s: float | None
    end_s: float
    end_level: float
    ended: str
    #: The energy at the course's fuller end, at rest, Wh.
    stored_wh: float


def figures(phone: Phone, way: Course) -> LithiumFigures:
    """The page's numbers for a whole course."""
    return LithiumFigures(
        eighty_s=time_to(way, 0.8) if phone.mode == "charge" else None,
        limit_s=way.limit_s,
        end_s=way.end_s,
        end_level=way.end_level,
        ended=way.ended,
        stored_wh=stored_wh(max(phone.start, way.end_level)),
    )
