"""How long the coffee lasts (the page ``dose``): the caffeine of a day's cups in
the blood, hour by hour, and what is left of it at bedtime.

**The model** is the textbook one compartment with a first-order uptake. The
caffeine of a cup waits in the gut and goes over into the body's water at the
rate ``ka``; from the body it is broken down at the rate ``ke``, in proportion
to what is there (Wikipedia, "Pharmacokinetics": ``dC/dt = −k_el·C``, and the
Panel's "The kinetics of caffeine have been reported to be linear in the dose
range up to 10 mg/kg"). Two first-order equations in a row give the same two
exponentials as a decay chain's middle link (Wikipedia, "Bateman equation"):

    C(t) = (F·D/V)·ka/(ka − ke)·(e^(−ke·t) − e^(−ka·t))

with ``F`` what reaches the blood, ``D`` the cup's milligrams and ``V`` the body's
water. Several cups add up, each from its own hour on; the level of the whole day
is their sum, in closed form, without time steps. Where the same day repeats, each
cup's two exponentials become geometric series, ``1/(1 − e^(−24·k))``.

**Its numbers.** ``V`` is 0.671 L/kg of body mass (Abernethy and Todd 1985, through
EFSA's opinion on the safety of caffeine), the half-life 4 h with a range of 2 to 8
(EFSA; 3.5 h for a smoker, 6 h for a non-smoker, and up to 11.5 h at the end of a
pregnancy), ``F`` 0.99 (Liu and Xu 2026). ``ka`` is not measured here: it is fitted
so that one cup's peak falls at 45 min, the middle of the 30 to 120 min that EFSA
reports for it; the reported rate of 0.33 a minute would put the peak at 14 min,
before that window. A cup of 90 mg is EFSA's 445 mg a litre of coffee in a cup of
200 ml.

**What it leaves out.** Everything the caffeine does: it models the amount, not
being awake, and a milligram in the blood is no measure of how alert a person is.
The metabolites (paraxanthine and the two others) are not followed, though they
work too. The uptake is one rate for everybody: a full stomach, the kind of drink
and how fast it is drunk all change it. The body's water is one pot: there is no
brain, no liver, no run-up while the caffeine spreads. ``ke`` does not change with
the amount (EFSA's linearity holds to 10 mg/kg, some 700 mg for an adult). Children,
newborns (whose half-life runs to 100 h) and the ill are not modelled, and the page
gives no advice on medicines, on how much anyone should drink, or on sleeping.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The body's water a kilogram, litres (Abernethy and Todd 1985, through EFSA).
VOLUME_L_PER_KG = 0.671
#: The share of a cup's caffeine that reaches the blood (Liu and Xu 2026).
REACHES = 0.99
#: EFSA's mean half-life, hours, and the rate of uptake fitted to its peak at 45 min.
HALF_LIFE_H = 4.0
ABSORB_PER_H = 4.52
#: The single dose that may, close to bedtime, lengthen the way into sleep in some
#: adults (EFSA), milligrams: a cup to measure the body's content by, no threshold of it.
WAKEFUL_MG = 100.0
#: A day repeats after this many hours, and the hours the day is followed over.
DAY_H = 24.0
MOST_H = 72.0


@dataclass(frozen=True)
class Day:
    """A drinker and the day's cups: all times are hours after midnight."""

    #: The body: its mass, how fast the caffeine goes, the water it spreads in.
    mass_kg: float = 70.0
    half_life_h: float = HALF_LIFE_H
    volume_l_per_kg: float = VOLUME_L_PER_KG
    #: How fast a cup goes over from the gut into the blood, a share an hour.
    absorb_per_h: float = ABSORB_PER_H
    #: The cups: how many, the first one's hour, the hours between them, their caffeine.
    cups: int = 3
    first_h: float = 7.0
    every_h: float = 6.0
    mg: float = 90.0
    #: When the drinker goes to bed.
    bed_h: float = 23.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.mass_kg) and 30 <= self.mass_kg <= 200):
            raise ValueError("the body's mass is 30 to 200 kg")
        if not (math.isfinite(self.half_life_h) and 1.5 <= self.half_life_h <= 16):
            raise ValueError("the half-life is 1.5 to 16 h")
        if not (math.isfinite(self.volume_l_per_kg) and 0.3 <= self.volume_l_per_kg <= 1.2):
            raise ValueError("the body's water is 0.3 to 1.2 L a kilogram")
        if not (math.isfinite(self.absorb_per_h) and 0.5 <= self.absorb_per_h <= 30):
            raise ValueError("a cup goes over at 0.5 to 30 a share an hour")
        if not (isinstance(self.cups, int) and 0 <= self.cups <= 8):
            raise ValueError("naught to 8 cups are drunk")
        if not (math.isfinite(self.first_h) and 0 <= self.first_h <= DAY_H):
            raise ValueError("the first cup is drunk at hour 0 to 24")
        if not (math.isfinite(self.every_h) and 0.5 <= self.every_h <= 12):
            raise ValueError("the cups are 0.5 to 12 h apart")
        if not (math.isfinite(self.mg) and 0 <= self.mg <= 400):
            raise ValueError("a cup holds naught to 400 mg of caffeine")
        if not (math.isfinite(self.bed_h) and 12 <= self.bed_h <= 30):
            raise ValueError("bedtime is at hour 12 to 30")


def _check_hour(hour: float) -> None:
    if not (math.isfinite(hour) and 0 <= hour <= MOST_H):
        raise ValueError(f"the day is followed from hour 0 to {MOST_H:g}")


def break_down_per_h(d: Day) -> float:
    """``ke = ln 2/t½``: the share of what is in the body that goes in an hour."""
    return math.log(2) / d.half_life_h


def water_l(d: Day) -> float:
    """``V``: the water the caffeine spreads in, litres."""
    return d.mass_kg * d.volume_l_per_kg


def cup_hours(d: Day) -> tuple[float, ...]:
    """When the cups are drunk, in order; cups past the followed day are kept, so
    a late one still shows where it falls."""
    return tuple(d.first_h + k * d.every_h for k in range(d.cups))


def _shares(d: Day, waited: float, repeat: bool) -> tuple[float, float]:
    """What is left of one cup's two exponentials ``waited`` hours after it: the
    slow one (breaking down) and the fast one (still in the gut). Where the same
    day repeats, each is the sum over all the days before, a geometric series."""
    ke, ka = break_down_per_h(d), d.absorb_per_h
    slow, fast = math.exp(-ke * waited), math.exp(-ka * waited)
    if repeat:
        slow /= 1 - math.exp(-ke * DAY_H)
        fast /= 1 - math.exp(-ka * DAY_H)
    return slow, fast


def _sum_over_cups(d: Day, hour: float, weigh: tuple[float, float], repeat: bool) -> float:
    """``weigh`` × the two exponentials, added over every cup already drunk; where
    the day repeats, the hours are counted within the day, so every cup counts."""
    total = 0.0
    for drunk in cup_hours(d):
        waited = (hour - drunk) % DAY_H if repeat else hour - drunk
        if waited < 0:
            continue
        slow, fast = _shares(d, waited, repeat)
        total += weigh[0] * slow + weigh[1] * fast
    return total


def _blood_weights(d: Day) -> tuple[float, float]:
    """The Bateman form's two weights for the blood, mg/L a cup."""
    ke, ka = break_down_per_h(d), d.absorb_per_h
    share = REACHES * d.mg / water_l(d) * ka / (ka - ke)
    return share, -share


def _body_weights(d: Day) -> tuple[float, float]:
    """The same for the whole body, gut and blood together, mg a cup: ``e^(−ka·t)``
    counts the caffeine still waiting in the gut."""
    ke, ka = break_down_per_h(d), d.absorb_per_h
    share = REACHES * d.mg / (ka - ke)
    return share * ka, -share * ke


def blood_mg_per_l(d: Day, hour: float) -> float:
    """The caffeine in the blood at that hour of the day, mg a litre."""
    _check_hour(hour)
    return _sum_over_cups(d, hour, _blood_weights(d), repeat=False)


def body_mg(d: Day, hour: float) -> float:
    """The caffeine in the whole body at that hour, milligrams: what is in the
    blood and what still waits in the gut."""
    _check_hour(hour)
    return _sum_over_cups(d, hour, _body_weights(d), repeat=False)


def settled_mg_per_l(d: Day, hour: float) -> float:
    """The level at that hour once the same day has been drunk over and over."""
    _check_hour(hour)
    return _sum_over_cups(d, hour, _blood_weights(d), repeat=True)


def peak_after_cup(d: Day) -> float:
    """``t = ln(ka/ke)/(ka − ke)``: the hours from a cup to its own highest level.
    Derived: the Bateman form's derivative is naught there."""
    ke, ka = break_down_per_h(d), d.absorb_per_h
    return math.log(ka / ke) / (ka - ke)


def _highest(d: Day, hours: tuple[float, ...]) -> tuple[float, float]:
    """The day's highest level and the hour of it: every cup's own peak is a
    candidate, and the level there is read from the whole day's sum."""
    best_at = min(hours[0] + peak_after_cup(d), MOST_H)
    best = blood_mg_per_l(d, best_at)
    for drunk in hours[1:]:
        at = min(drunk + peak_after_cup(d), MOST_H)
        level = blood_mg_per_l(d, at)
        if level > best:
            best, best_at = level, at
    return best, best_at


def _falls_under(d: Day, mark: float, hours: tuple[float, ...]) -> float | None:
    """The hour the body's caffeine last falls under ``mark``: between two cups it
    only falls, so the hour is found in the latest stretch that crosses the mark,
    by halving it fifty times (the stretch's ends are read from the sum itself)."""
    ends = [min(h, MOST_H) for h in hours] + [MOST_H]
    for k in range(len(hours) - 1, -1, -1):
        low, high = ends[k], ends[k + 1]
        if body_mg(d, low) < mark or body_mg(d, high) >= mark:
            continue
        for _ in range(50):
            middle = (low + high) / 2
            if body_mg(d, middle) >= mark:
                low = middle
            else:
                high = middle
        return (low + high) / 2
    return None


@dataclass(frozen=True)
class DoseFigures:
    #: Hours from a cup to its own highest level, and the day's highest level.
    peak_h: float
    peak_mg_per_l: float
    peak_at_h: float
    #: At bedtime: the level and what is in the body.
    bed_mg_per_l: float
    bed_mg: float
    #: The share of the last cup still in the body at bedtime, and its hour.
    last_share: float | None
    #: When the body falls under the dose that lengthens the way into sleep.
    quiet_h: float | None
    #: What is in the body at bedtime once the same day is drunk over and over.
    settled_bed_mg_per_l: float


def figures(d: Day) -> DoseFigures:
    """Everything the page shows beside the curve."""
    hours = cup_hours(d)
    bed = min(d.bed_h, MOST_H)
    if not hours or d.mg == 0:
        return DoseFigures(peak_after_cup(d), 0.0, bed, 0.0, 0.0, None, None, 0.0)
    high, high_at = _highest(d, hours)
    waited = bed - hours[-1]
    return DoseFigures(
        peak_h=peak_after_cup(d),
        peak_mg_per_l=high,
        peak_at_h=high_at,
        bed_mg_per_l=blood_mg_per_l(d, bed),
        bed_mg=body_mg(d, bed),
        last_share=2 ** (-waited / d.half_life_h) if waited >= 0 else None,
        quiet_h=_falls_under(d, WAKEFUL_MG, hours),
        settled_bed_mg_per_l=settled_mg_per_l(d, bed),
    )
