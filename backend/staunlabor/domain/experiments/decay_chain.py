"""The gas in the cellar (the page ``radon``): uranium in the ground turns step by
step into lead, one station on the way is a gas, and it creeps into the house.

**The chain.** Uranium-238 falls apart over fourteen decays into lead-206
(Wikipedia, "Decay chain", §Uranium series). On its main path every station but
one is a solid and stays in the stone: radon-222, a noble gas, half of it gone
after 3.82 days, long enough to find a crack in the cellar's floor. In the
cellar it goes on: polonium-218, lead-214, bismuth-214 and polonium-214, minutes
each, then lead-210, which stays for 22 years as dust. Half-lives are the
evaluated ones of the Laboratoire National Henri Becquerel (LNHB), whose tables
name one per decay (:data:`HALF_LIVES_H`).

**The cellar** (:class:`Cellar`, :func:`steady`). Its air is one well mixed box:
``dC/dt = S + v·C_out − (v + λ)·C``. ``S`` is what comes out of ground and walls,
in becquerels a cubic metre and hour, ``v`` the air changes an hour, ``C_out``
the outdoor air's radon, 10 Bq/m³ (UNSCEAR 2000, annex B, §121), ``λ`` radon's
decay. Spotar and others 2018 (doi:10.3390/ijerph15122826) write the same
balance with one rate for all that leaves. The page starts with UNSCEAR's
model masonry house, 56 Bq/(m³·h) in all at one air change an hour (tables 22
and 23), 10 of them with the outdoor air: ``S`` = 46. The level it ends at is
``(S + v·C_out)/(v + λ)``.

**The children** (:func:`after`). Each is made by the one before it, falls apart
and is aired out: in becquerels ``dA_i/dt = λ_i·A_{i−1} − (λ_i + v)·A_i``. That
is the system Bateman solved in 1910 (Wikipedia, "Bateman equation"), here with
an inflow and the airing: four rates ``λ_i + v``, each with its own fading part,
solved exactly, no steps. Polonium-214 lasts 0.16 ms, so it falls apart as often
as the bismuth before it. In a tight cellar all stand at the same activity after
some hours: that many atoms come and as many go, at every station.

**What it leaves out.** That the inflow changes with the weather and the heating,
and that an open window or a fan can draw more air out of the ground. That the
children stick to walls and furniture and so are fewer in the air than here:
weighted as UNSCEAR does (§122), they stand at 0.53 of the balance with one air
change an hour, where 0.4 is typical of measured rooms (§127). The children in the
outdoor air. Thoron, the radon of the thorium chain, a minute long. The rare side
branches (under 0.03 % each). Radon's way through the ground: ``S`` is given,
not worked out. Dose and health: the page quotes the Federal Office of Public
Health and works nothing out.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

#: Half-lives in hours, LNHB: radon-222 3.8232 d, polonium-218 3.071 min,
#: lead-214 26.916 min, bismuth-214 19.8 min.
HALF_LIVES_H = (3.8232 * 24, 3.071 / 60, 26.916 / 60, 19.8 / 60)
#: What radon there is out of doors, Bq/m³ (UNSCEAR 2000, annex B, §121).
OUTSIDE_BQ_M3 = 10.0
#: A window wide open for an hour: air changes an hour, the page's own number.
OPEN_PER_H = 10.0
#: The bounds: the inflow in Bq/(m³·h), the air changes an hour, the days.
INFLOW = (0.0, 1000.0)
AIR_PER_H = (0.0, 20.0)
DAYS = (0.0, 3650.0)

_RATES = tuple(math.log(2) / half for half in HALF_LIVES_H)

#: Radon, polonium-218, lead-214 and bismuth-214 in the air, each in Bq/m³.
Air = tuple[float, float, float, float]
#: Outdoor air, as the cellar starts: radon alone.
FRESH: Air = (OUTSIDE_BQ_M3, 0.0, 0.0, 0.0)


@dataclass(frozen=True)
class Cellar:
    """What comes in, how often the air changes, and the days since it was full of outdoor air."""

    inflow_bq_m3_h: float = 46.0
    air_per_h: float = 0.1
    days: float = 0.0

    def __post_init__(self) -> None:
        for value, (low, high), words in (
            (self.inflow_bq_m3_h, INFLOW, "the inflow is 0 to 1000 Bq/(m³·h)"),
            (self.air_per_h, AIR_PER_H, "the air changes 0 to 20 times an hour"),
            (self.days, DAYS, "the days are 0 to 3650"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(words)


@dataclass(frozen=True)
class CellarReading:
    """The air at one moment and where it is going."""

    #: The four in the air, Bq/m³.
    radon: float
    polonium: float
    lead: float
    bismuth: float
    #: The radon it ends at with this inflow and this airing, Bq/m³.
    final: float
    #: All decays in a cubic metre and second, polonium-214's among them.
    decays: float
    #: Radon atoms in a cubic metre.
    atoms_m3: float
    #: The share of the radon that falls apart in the cellar; the rest is aired out.
    decays_here: float
    #: After so many hours half the way to the end is done.
    half_way_h: float


def steady(cellar: Cellar) -> Air:
    """Where the air ends: as much comes as goes, at every station."""
    v = cellar.air_per_h
    level = (cellar.inflow_bq_m3_h + v * OUTSIDE_BQ_M3) / (v + _RATES[0])
    air = [level]
    for rate in _RATES[1:]:
        level = rate * level / (rate + v)
        air.append(level)
    return (air[0], air[1], air[2], air[3])


def after(cellar: Cellar, air: Air, hours: float) -> Air:
    """The air ``hours`` on, exactly: what is off the balance fades in four parts,
    one for each station, that go by ``e^(−(λ_m + v)·t)``."""
    if not (math.isfinite(hours) and hours >= 0):
        raise ValueError("the hours are not negative")
    end = steady(cellar)
    left = [now - then for now, then in zip(air, end, strict=True)]
    out = list(end)
    for m, own in enumerate(_RATES):
        # The part that fades at station m's own rate, and what it feeds further down.
        part = left[m]
        fade = math.exp(-(own + cellar.air_per_h) * hours)
        for i in range(m, len(_RATES)):
            if i > m:
                part *= _RATES[i] / (_RATES[i] - own)
                left[i] -= part
            out[i] += part * fade
    return (out[0], out[1], out[2], out[3])


def aired(cellar: Cellar, air: Air) -> Air:
    """``air`` after an hour with the window wide open."""
    return after(replace(cellar, air_per_h=OPEN_PER_H), air, 1.0)


def reading(cellar: Cellar, air: Air) -> CellarReading:
    """What the page shows of ``air`` in ``cellar``."""
    radon, polonium, lead, bismuth = air
    leaves = _RATES[0] + cellar.air_per_h
    return CellarReading(
        radon=radon,
        polonium=polonium,
        lead=lead,
        bismuth=bismuth,
        final=steady(cellar)[0],
        decays=radon + polonium + lead + 2 * bismuth,
        atoms_m3=radon * 3600 / _RATES[0],
        decays_here=_RATES[0] / leaves,
        half_way_h=math.log(2) / leaves,
    )


def figures(cellar: Cellar) -> CellarReading:
    """The cellar ``days`` after it was full of outdoor air."""
    return reading(cellar, after(cellar, FRESH, cellar.days * 24))
