"""How radioactive a banana is: the potassium in it, the potassium in whoever eats it, and what the eating adds.

Every potassium carries a little potassium-40, so a banana ticks, and so does a person, some three hundred times as
fast. The page's question is whether a banana is radioactive; its answer is yes, and that eating one hardly matters,
because the body holds its potassium level and lets the surplus go within hours.

**The activity** (:data:`BQ_PER_G`). ``A = ln 2/T·N``: a gram of potassium decays 31.5 times a second, from the
half-life and the abundance LNHB's table gives (X. Mougeot et al., Metrologia 63 (2026) 019001), and the atomic weight
of the CIAAW. The flesh of a banana has 358 mg in 100 g (USDA FoodData Central, food 173944; its 45 samples run from
308 to 426). An adult is 0.18 % potassium (UNSCEAR 2008, annex B, paragraph 95).

**The dose.** Potassium-40 spread evenly in the body gives 0.003 mSv a year for every becquerel per kilogram (UNSCEAR,
the same paragraph, "rounded"). It holds for the eaten potassium as for the body's own, if both are spread alike.

**The surplus** (:func:`excess_bq`). What is eaten is taken up whole and leaves with one half-time: ``E = E₀·2^(−t/τ)``.
The page starts at 5 hours, the middle of the "first 4–6 h" in which half of a load of potassium appears in the urine
(J. H. Youn, Semin. Nephrol. 33 (2013) 248). With 30 days, how long potassium-40 atoms themselves take to be swapped
for others, the model gives the dose per becquerel that the usual "banana dose" rests on, 5.1 nSv against the EPA's 5.02.
So the page's dose for one banana is some two hundred times smaller than the usual one, and the whole difference is the
time assumed. The surplus's decays are ``E₀·τ/ln 2``, and the body's own potassium has as many in ``t = (E₀/A)·τ/ln 2``: the dose's
factor drops out of that time.

**The clock** (:func:`decays`). Atoms that know nothing of each other: each wait is ``−ln(1 − u)/A``, drawn from a seed
(Mulberry32). A minute of the banana, and of a hundredth of the person, is drawn on the page.

**What it leaves out.** Carbon-14 and the rest of what a body holds, the traces of other radioactive atoms in a banana,
the part of the gamma rays that leaves the body, the way through stomach and gut, and that the body stows a part of the
surplus in its cells for hours before it goes. Children, whose share of potassium and dose are others.
"""

from __future__ import annotations

import math
from collections.abc import Iterator
from dataclasses import dataclass

#: Potassium-40: its half-life in years and its share of all potassium atoms (LNHB), its mass and potassium's (CIAAW).
HALF_LIFE_A = 1.2522e9
SHARE = 0.00011668
K40_G_MOL = 39.9639982
K_G_MOL = 39.0983
AVOGADRO = 6.02214076e23
YEAR_S = 365.25 * 86400
#: Decays a second in a gram of potassium as nature mixes it.
BQ_PER_G = math.log(2) / (HALF_LIFE_A * YEAR_S) * AVOGADRO * SHARE / K_G_MOL

#: Potassium in a gram of banana, g (USDA), and in a gram of an adult (UNSCEAR).
IN_BANANA = 0.00358
IN_BODY = 0.0018
#: UNSCEAR's rounded factor: µSv a year for every becquerel of potassium-40 per kilogram of body.
USV_A_PER_BQ_KG = 3.0

#: Doses to set beside it, µSv: the "banana dose" as usually given (US EPA); a dental X-ray, a transatlantic flight, a CT
#: of the head and the level from which changes in the blood can be readily observed (UK Health Security Agency); a year
#: in Switzerland from all sources (Federal Office of Public Health).
DOSES_USV = {
    "usual": 0.1,
    "dental": 5.0,
    "flight": 80.0,
    "head_ct": 1400.0,
    "swiss_year": 6000.0,
    "blood": 100_000.0,
}

#: The sliders' ends: a banana's flesh, g; how many; the person, kg; the surplus's half-time, h (30 days at most).
MASS_G = (80.0, 200.0)
COUNT = (1, 6)
PERSON_KG = (40.0, 120.0)
HALF_H = (1.0, 720.0)

#: The clock on the page runs a minute, from this seed first.
MINUTE_S = 60.0
SEED = 40
#: The fastest ticking :func:`decays` draws, a second.
FASTEST_S = 1000.0
_MASK = 0xFFFFFFFF


@dataclass(frozen=True)
class Meal:
    #: The flesh of one banana, without its skin; USDA's medium one.
    mass_g: float = 118.0
    count: int = 1
    person_kg: float = 70.0
    #: τ: when half of the surplus has left the body.
    half_h: float = 5.0

    def __post_init__(self) -> None:
        for name, value, (low, high) in (
            ("a banana's flesh in g", self.mass_g, MASS_G),
            ("the person in kg", self.person_kg, PERSON_KG),
            ("the surplus's half-time in h", self.half_h, HALF_H),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} is {low:g} to {high:g}")
        if isinstance(self.count, bool) or not isinstance(self.count, int) or not COUNT[0] <= self.count <= COUNT[1]:
            raise ValueError(f"a whole number of bananas, {COUNT[0]} to {COUNT[1]}")


@dataclass(frozen=True)
class BananaFigures:
    #: Potassium on the plate and in the person, g; the potassium-40 in the person, mg.
    plate_g: float
    body_g: float
    body_k40_mg: float
    #: Decays a second on the plate and in the person.
    plate_bq: float
    body_bq: float
    #: The body's own potassium: its dose in a day and in a year, µSv.
    own_day_usv: float
    own_year_usv: float
    #: What the meal adds until its surplus is gone, µSv; the time in which the body's own potassium gives as much, s.
    extra_usv: float
    like_own_s: float


def excess_bq(meal: Meal, hours: float) -> float:
    """``E = E₀·2^(−t/τ)``: the surplus still in the body so many hours after the meal, Bq."""
    if not (math.isfinite(hours) and hours >= 0):
        raise ValueError("the hours since the meal are naught or more")
    return _plate_g(meal) * BQ_PER_G * 2 ** (-hours / meal.half_h)


def figures(meal: Meal) -> BananaFigures:
    """The page's numbers for one meal."""
    plate_bq = _plate_g(meal) * BQ_PER_G
    body_g = meal.person_kg * 1000 * IN_BODY
    body_bq = body_g * BQ_PER_G
    own_year = USV_A_PER_BQ_KG * body_bq / meal.person_kg
    # The surplus's mean stay, τ/ln 2, in seconds.
    stay_s = meal.half_h * 3600 / math.log(2)
    like_own_s = plate_bq / body_bq * stay_s
    return BananaFigures(
        plate_g=_plate_g(meal),
        body_g=body_g,
        body_k40_mg=body_g * SHARE * K40_G_MOL / K_G_MOL * 1000,
        plate_bq=plate_bq,
        body_bq=body_bq,
        own_day_usv=own_year / 365.25,
        own_year_usv=own_year,
        extra_usv=own_year * like_own_s / YEAR_S,
        like_own_s=like_own_s,
    )


def decays(rate_s: float, seed: int = SEED) -> tuple[float, ...]:
    """When atoms decay within a minute at a mean ``rate_s`` a second: each wait is ``−ln(1 − u)/rate``."""
    if not (math.isfinite(rate_s) and 0 < rate_s <= FASTEST_S):
        raise ValueError(f"the decays a second are above 0 and at most {FASTEST_S:g}")
    if isinstance(seed, bool) or not isinstance(seed, int) or not 0 <= seed <= _MASK:
        raise ValueError("a seed is a whole number from 0 to 2³² − 1")
    out: list[float] = []
    now = 0.0
    for u in _draws(seed):
        now -= math.log(1 - u) / rate_s
        if now > MINUTE_S:
            break
        out.append(now)
    return tuple(out)


def _plate_g(meal: Meal) -> float:
    return meal.count * meal.mass_g * IN_BANANA


def _draws(seed: int) -> Iterator[float]:
    """Mulberry32 from ``seed``, draws in ``[0, 1)``: the browser's bit for bit."""
    state = seed
    while True:
        state = (state + 0x6D2B79F5) & _MASK
        t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
        t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK
        yield ((t ^ (t >> 14)) & _MASK) / 4294967296
