"""Sauerkraut (the page ``sauerkraut``): lactic bacteria turn the cabbage's sugar into acid, and the acid stops the other bacteria long
before it stops them.

**Who grows.** Three kinds, each the measured growth of one species: ``others`` is *Escherichia coli* M23, for all that would spoil the
cabbage (Presser, Ross and Ratkowsky, Appl. Environ. Microbiol. 64, 1773, 1998: equation 1 with its fixed constants; its pace from
"approximately 120 min" a generation at 15 °C); ``early`` is *Lactobacillus curvatus* (Wijtzes, thesis, Wageningen 1996, chapter 3,
equation 4 and table 2); ``late`` is *Lactobacillus plantarum*, its warmth from Zwietering (thesis, Wageningen 1993, table 8), its pH
and its limit of undissociated lactic acid from de J. C. Munanga et al. (Microorganisms 4, 44, 2016, table 1). All three grow
exponentially at a pace that warmth, salt and acid set; nothing else holds them back.

**The acid** follows from the growth: a cell of the early kind stands for 2.71e-9 mg of lactic acid (*L. brevis*), of the late kind for
8.5e-9 mg (*L. plantarum*, below pH 5), both from the same table. **The pH** follows from the acid: the dissociated share is what the
cabbage's juice has taken up, ``L/(1 + 10^(pK − pH)) = B·(pH₀ − pH)``.

**The salt** counts by the water activity it leaves, the straight line through the first and the last of Presser's mixtures (2 % NaCl
0.985, 7 % 0.955).

**Assumed**: fresh cabbage at pH 6 (the FDA's list has 5.20 to 6.80); ``B`` = 25 mmol/L for one step of pH, the mean of what the four
readings of a barrel give (Wolkers-Rooijackers et al., LWT 54, 383, 2013, table 3); one late cell for a hundred early ones at the
start; the late kind as sensitive to salt as the early one; Zwietering's growth measured at pH 6.5.

**Left out**: that bacteria die, and that they go on making acid once they no longer multiply (so the model ends near pH 4, real
sauerkraut at 3.4 to 3.7); the acetic acid, the carbon dioxide and the lack of air; the cabbage's own mustard oils; the slow start;
that sugar runs short; yeasts and moulds; bacteria that love the cold; the many other species.
"""

from __future__ import annotations

import math
from collections.abc import Iterator
from dataclasses import dataclass

#: The pH of fresh cabbage (assumed), the acid its juice takes up for a step of pH, mmol/L, and lactic acid's pK and molar mass, g/mol.
FRESH_PH = 6.0
BUFFER_MM = 25.0
PK = 3.86
LACTIC_G_MOL = 90.08
#: The water activity without salt, and what a per cent of salt takes from it: through 0.985 at 2 % and 0.955 at 7 %.
WATER = 0.997
WATER_PER_PCT = 0.006
#: The early kind, L. curvatus: 1/(h·°C²), the least warmth, °C, the least and the greatest pH, the least water activity.
EARLY_PACE = 2.35e-3
EARLY_COLDEST = -3.32
EARLY_PH = (4.23, 9.53)
EARLY_WATER = 0.926
#: The late kind, L. plantarum: Ratkowsky's four numbers, the pH where it stops, where it grows best and where it stops again, the
#: undissociated acid that stops it, mmol/L, and the pH its warmth was measured at (assumed).
LATE_PACE = 0.0410
LATE_COLDEST = 3.99
LATE_FALL = 0.161
LATE_HOTTEST = 43.7
LATE_PH = (3.2, 8.3, 9.2)
LATE_ACID_MM = 35.59
LATE_MEASURED_PH = 6.5
#: The others, E. coli: a generation at 15 °C without salt, min, the least warmth, °C, water activity and pH, and the undissociated and
#: dissociated lactic acid that stop them, mmol/L.
OTHERS_GENERATION_MIN = 120.0
OTHERS_COLDEST = 4.0
OTHERS_WATER = 0.934
OTHERS_PH = 3.90
OTHERS_ACID_MM = 10.7
OTHERS_LACTATE_MM = 823.4
#: The lactic acid that a cell more stands for, mg; as many early cells for one late one at the start (assumed).
EARLY_ACID_MG = 2.71e-9
LATE_ACID_MG = 8.5e-9
EARLY_PER_LATE = 100.0
#: What the sliders reach: °C, % of salt, the power of ten of the lactic bacteria in a millilitre at the start, days.
TEMP_C = (8.0, 28.0)
SALT_PCT = (0.0, 5.0)
START_LOG = (4.0, 6.0)
DAYS = (0.0, 14.0)
#: A step of the reckoning, h.
STEP_H = 0.5

_DOUBLINGS_A_DAY = 24 / math.log(2)
_OTHERS_PACE = 60 * math.log(2) / OTHERS_GENERATION_MIN / ((WATER - OTHERS_WATER) * (15 - OTHERS_COLDEST) ** 2)

Rates = tuple[float, float, float]


@dataclass(frozen=True)
class Crock:
    """How warm the crock stands, °C, the salt in the juice, %, the lactic bacteria at the start as a power of ten in a millilitre, and
    whether there are any at all."""

    temp_c: float = 18.0
    salt_pct: float = 2.0
    start_log: float = 5.0
    lactic: bool = True

    def __post_init__(self) -> None:
        for name, (low, high) in {"temp_c": TEMP_C, "salt_pct": SALT_PCT, "start_log": START_LOG}.items():
            # Written so that not-a-number is refused too.
            if not low <= getattr(self, name) <= high:
                raise ValueError(f"{name} must be {low:g} to {high:g}")


@dataclass(frozen=True)
class Moment:
    """The crock at one time."""

    day: float
    ph: float
    #: The lactic acid, g/L, and how much of it is undissociated, mmol/L.
    acid_g_l: float
    undissociated_mm: float
    #: The early and the late lactic bacteria in a millilitre.
    early_ml: float
    late_ml: float
    #: How often each kind doubles in a day now.
    early_a_day: float
    late_a_day: float
    others_a_day: float
    #: How often the others have doubled since the start.
    others_doubled: float


@dataclass(frozen=True)
class Stop:
    """When the acid stops the others."""

    #: The day, and how often they had doubled by then.
    day: float
    doubled: float
    ph: float
    acid_g_l: float


def _ph(acid_mm: float) -> float:
    """The pH at which the juice has taken up the dissociated share of the acid, by halving."""
    low, high = 2.0, FRESH_PH
    for _ in range(44):
        middle = (low + high) / 2
        if acid_mm / (1 + 10 ** (PK - middle)) > BUFFER_MM * (FRESH_PH - middle):
            high = middle
        else:
            low = middle
    return high


def _undissociated(acid_mm: float, ph: float) -> float:
    return acid_mm / (1 + 10 ** (ph - PK))


def _late_ph(ph: float) -> float:
    """The late kind's pace by the pH, 1 where it grows best (Rosso's curve)."""
    low, best, high = LATE_PH
    fall = (ph - low) * (ph - high)
    return fall / (fall - (ph - best) ** 2)


def _rates(crock: Crock, acid_mm: float, ph: float) -> Rates:
    """How fast the early, the late and the others grow, 1/h."""
    t, water = crock.temp_c, WATER - WATER_PER_PCT * crock.salt_pct
    free = _undissociated(acid_mm, ph)
    early = (
        EARLY_PACE * (water - EARLY_WATER) * max(0.0, ph - EARLY_PH[0]) * (EARLY_PH[1] - ph) * (t - EARLY_COLDEST) ** 2
    )
    late = (
        (LATE_PACE * (t - LATE_COLDEST)) ** 2
        * (1 - math.exp(LATE_FALL * (t - LATE_HOTTEST)))
        * (_late_ph(ph) / _late_ph(LATE_MEASURED_PH))
        * max(0.0, 1 - free / LATE_ACID_MM)
        * ((water - EARLY_WATER) / (WATER - EARLY_WATER))
    )
    others = (
        _OTHERS_PACE
        * (water - OTHERS_WATER)
        * (t - OTHERS_COLDEST) ** 2
        * max(0.0, 1 - 10 ** (OTHERS_PH - ph))
        * max(0.0, 1 - free / OTHERS_ACID_MM)
        * (1 - (acid_mm - free) / OTHERS_LACTATE_MM)
    )
    return early, late, others


def _moments(crock: Crock) -> Iterator[Moment]:
    """The crock every half hour: the logarithms of the three growths, by Runge and Kutta."""
    early_0 = 10**crock.start_log if crock.lactic else 0.0
    late_0 = early_0 / EARLY_PER_LATE

    def acid(early: float, late: float) -> float:
        """mmol/L, from the cells that have come: mg/mL are g/L."""
        grams = EARLY_ACID_MG * early_0 * math.expm1(early) + LATE_ACID_MG * late_0 * math.expm1(late)
        return 1000 * grams / LACTIC_G_MOL

    def pace(early: float, late: float) -> Rates:
        now = acid(early, late)
        return _rates(crock, now, _ph(now))

    early = late = others = 0.0
    h = STEP_H
    for k in range(round(24 * DAYS[1] / h) + 1):
        now = acid(early, late)
        ph = _ph(now)
        a = _rates(crock, now, ph)
        yield Moment(
            day=k * h / 24,
            ph=ph,
            acid_g_l=now * LACTIC_G_MOL / 1000,
            undissociated_mm=_undissociated(now, ph),
            early_ml=early_0 * math.exp(early),
            late_ml=late_0 * math.exp(late),
            early_a_day=a[0] * _DOUBLINGS_A_DAY if crock.lactic else 0.0,
            late_a_day=a[1] * _DOUBLINGS_A_DAY if crock.lactic else 0.0,
            others_a_day=a[2] * _DOUBLINGS_A_DAY,
            others_doubled=others / math.log(2),
        )
        b = pace(early + h / 2 * a[0], late + h / 2 * a[1])
        c = pace(early + h / 2 * b[0], late + h / 2 * b[1])
        d = pace(early + h * c[0], late + h * c[1])
        early, late, others = (
            was + h / 6 * (a[i] + 2 * b[i] + 2 * c[i] + d[i]) for i, was in enumerate((early, late, others))
        )


def course(crock: Crock) -> tuple[Moment, ...]:
    """Two weeks, every half hour."""
    return tuple(_moments(crock))


def stop(crock: Crock) -> Stop | None:
    """The first moment at which the acid stops the others, between two half hours by proportion; none without lactic bacteria."""
    was: Moment | None = None
    for now in _moments(crock):
        if was and now.undissociated_mm >= OTHERS_ACID_MM:
            share = (OTHERS_ACID_MM - was.undissociated_mm) / (now.undissociated_mm - was.undissociated_mm)
            return Stop(
                day=was.day + share * (now.day - was.day),
                doubled=now.others_doubled,
                ph=was.ph + share * (now.ph - was.ph),
                acid_g_l=was.acid_g_l + share * (now.acid_g_l - was.acid_g_l),
            )
        was = now
    return None
