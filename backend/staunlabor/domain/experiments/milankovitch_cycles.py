"""The beat of the ice ages: how the earth's axis and path set the summers of the far north.

The page is ``iceage``. Three things about the earth change slowly: how far its axis is
tilted, how far its path is from a circle, and in which season it comes nearest to the sun.
Together they decide how much light the far north gets at midsummer, and so how much of the
winter's snow is left in autumn. Milankovitch emphasised 65° north, where there is much land.

**Axis and path** (:func:`path_at`). Berger's sums of sines (:mod:`milankovitch_series`, its
source and what is cut there), ``t`` in years from 1950: the tilt ``ε = ε* + Σ Aᵢ cos(fᵢt + δᵢ)``;
the eccentricity ``e`` and the direction ``π`` of the nearest point against the stars from
``e·sin π = Σ Mᵢ sin(gᵢt + βᵢ)`` and ``e·cos π = Σ Mᵢ cos(gᵢt + βᵢ)``; and the same direction
against the seasons, ``ϖ = π + ψ + 180°``, ``ψ = ψ̄t + ζ + Σ Fᵢ sin(fᵢ't + δᵢ')`` being the turning
of the axis. ``ϖ`` is counted from the March equinox as Wikipedia's "Solar irradiance" counts it:
90° puts the nearest point at the June solstice; Berger's own angle is 180° less. The algorithm
is "valid only to 1,000,000 years past or hence" (the comment in the code read); the page goes
from 800,000 years back to 100,000 ahead.

**The light** (:func:`light_w_m2`). The day's mean at the top of the air at the June solstice,
where the sun's declination is the tilt: ``Q = (S/π)·(R₀/R)²·[H sin φ sin ε + cos φ cos ε sin H]``,
``cos H = −tan φ tan ε`` (no night past ±1), ``R₀/R = (1 + e sin ϖ)/(1 − e²)`` (Wikipedia, "Solar
irradiance"; ``seasons`` has the same formula for today's year). ``S`` is 1361 W/m².

**One change alone** (:class:`Setup`'s ``moves``). "tilt", "turn" (the season of the nearest
point) or "shape" (the eccentricity) lets one run and leaves the others as in 1950: a thought
experiment, for in nature none stands still.

**The mud** (:func:`mud_at`). δ18O of shells from the sea floor, the LR04 stack, a straight line
between two values: high where much ice lay on land and the deep sea was cold. It is a
measurement, not a result of this model, and there is none for the future. Its ages were set
partly by a simple ice model driven by the very light reckoned here ("tuning"), so that the two
curves keep step proves nothing by itself.

**The beats** (:func:`beat`). The strength of one period in a record of equal steps: the mean
taken off, the ends faded out (Hann's window), times a cosine and a sine of that period.

**What it leaves out.** Everything between the light and the ice: how sheets grow, sink and
flow, the air's carbon dioxide, the sea. The page draws the ice's record beside the light and
computes no ice. The sun's own changes; the terms Berger's sums lack.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.milankovitch_series import MUD, MUD_STEP_KA, ORBIT_TERMS, TILT_TERMS, TURN_TERMS

#: The sun's light at the mean distance, W/m² (the IAU's nominal value), and that distance, million km.
SUN_W_M2 = 1361.0
MEAN_DISTANCE_GM = 149.597_870_7
#: ε*: the tilt's middle, degrees; ψ̄: the axis's mean turning, arcseconds a year; ζ, degrees.
TILT_MIDDLE_DEG = 23.320_556
TURN_ARCSEC = 50.439_273
TURN_FROM_DEG = 3.392_506
#: The slider's ends, thousands of years from 1950, and the page's start.
FIRST_KA = -800.0
LAST_KA = 100.0
START_KA = -240.0
#: Where Milankovitch looked: 65° north.
START_LAT_DEG = 65.0
#: What may change: all three, or one with the others as in 1950.
MOVES = ("all", "tilt", "turn", "shape")
#: Shares of the way from the mud's lowest value to its highest: above, much ice; below, little.
MUCH_ICE = 2 / 3
LITTLE_ICE = 1 / 3
#: The beats' chart: periods from 1/65 to 1/5 of a million years, in equal steps of their number a million years.
FEWEST_A_MA = 5.0
MOST_A_MA = 65.0
BEAT_STEP_A_MA = 0.25


@dataclass(frozen=True)
class Setup:
    #: Thousands of years from 1950; the past is negative.
    at_ka: float = START_KA
    #: φ: the latitude whose midsummer is reckoned, degrees north.
    lat_deg: float = START_LAT_DEG
    #: What changes: "all", or one alone.
    moves: str = "all"

    def __post_init__(self) -> None:
        if not (math.isfinite(self.at_ka) and FIRST_KA <= self.at_ka <= LAST_KA):
            raise ValueError("the time runs from 800,000 years back to 100,000 ahead")
        if not (math.isfinite(self.lat_deg) and 0 <= self.lat_deg <= 90):
            raise ValueError("the latitude is from the equator to the north pole")
        if self.moves not in MOVES:
            raise ValueError(f"what changes is one of {MOVES}")


@dataclass(frozen=True)
class Path:
    #: e: the eccentricity, 0 for a circle.
    eccentricity: float
    #: ε: the tilt of the axis, degrees.
    tilt_deg: float
    #: ϖ: the nearest point's place among the seasons, degrees on from the March equinox.
    nearest_deg: float


@dataclass(frozen=True)
class Figures:
    path: Path
    #: Q: the day's mean light at midsummer, W/m², and how far it is over that of 1950, percent.
    light_w_m2: float
    over_today_pct: float
    #: The earth's distance from the sun at the June solstice, million km.
    june_gm: float
    #: The mud's δ18O, per mil, and where it lies between the record's lowest (0) and highest (1); none ahead.
    mud: float | None
    ice: float | None
    #: "much", "between", "little" or "none" (no record).
    ice_word: str


def _angle(term: tuple[float, float, float], years: float) -> float:
    return math.radians(term[1] / 3600 * years + term[2])


def path_at(at_ka: float) -> Path:
    """The tilt, the eccentricity and the nearest point's season ``at_ka`` thousand years from 1950."""
    years = 1000 * at_ka
    tilt = TILT_MIDDLE_DEG + sum(term[0] * math.cos(_angle(term, years)) for term in TILT_TERMS) / 3600
    across = sum(term[0] * math.sin(_angle(term, years)) for term in ORBIT_TERMS)
    along = sum(term[0] * math.cos(_angle(term, years)) for term in ORBIT_TERMS)
    turned = TURN_ARCSEC / 3600 * years + TURN_FROM_DEG
    turned += sum(term[0] * math.sin(_angle(term, years)) for term in TURN_TERMS) / 3600
    nearest = math.degrees(math.atan2(across, along)) + turned + 180
    return Path(math.hypot(across, along), tilt, nearest % 360)


def path_of(setup: Setup) -> Path:
    """The path at the setup's time, with only what may change changed."""
    then = path_at(setup.at_ka)
    if setup.moves == "all":
        return then
    today = path_at(0.0)
    return Path(
        then.eccentricity if setup.moves == "shape" else today.eccentricity,
        then.tilt_deg if setup.moves == "tilt" else today.tilt_deg,
        then.nearest_deg if setup.moves == "turn" else today.nearest_deg,
    )


def nearness(path: Path) -> float:
    """``R₀/R = (1 + e sin ϖ)/(1 − e²)``: the mean distance over the one at the June solstice."""
    e = path.eccentricity
    return (1 + e * math.sin(math.radians(path.nearest_deg))) / (1 - e * e)


def light_w_m2(path: Path, lat_deg: float) -> float:
    """``Q``: the day's mean light on a level square metre at the top of the air, at the June solstice."""
    lat, tilt = math.radians(lat_deg), math.radians(path.tilt_deg)
    # Past ±1 the sun does not set; at the pole the tangent is huge, not infinite.
    set_at = math.acos(max(-1.0, min(1.0, -math.tan(lat) * math.tan(tilt))))
    height = set_at * math.sin(lat) * math.sin(tilt) + math.cos(lat) * math.cos(tilt) * math.sin(set_at)
    return SUN_W_M2 / math.pi * nearness(path) ** 2 * height


def year_light(eccentricity: float) -> float:
    """``1/√(1 − e²)``: the whole earth's light in a year against a circle's of the same mean distance."""
    if not (math.isfinite(eccentricity) and 0 <= eccentricity < 1):
        raise ValueError("an eccentricity is from naught to under one")
    return 1 / math.sqrt(1 - eccentricity * eccentricity)


def mud_at(at_ka: float) -> float | None:
    """The shells' δ18O, per mil, on the straight line between two of the record's values; none ahead."""
    if at_ka > 0:
        return None
    place = -at_ka / MUD_STEP_KA
    k = min(int(place), len(MUD) - 2)
    return (MUD[k] + (place - k) * (MUD[k + 1] - MUD[k])) / 100


def ice_word(ice: float | None) -> str:
    if ice is None:
        return "none"
    return "much" if ice >= MUCH_ICE else "little" if ice <= LITTLE_ICE else "between"


def figures(setup: Setup) -> Figures:
    """The page's numbers."""
    path = path_of(setup)
    light = light_w_m2(path, setup.lat_deg)
    mud = mud_at(setup.at_ka)
    low, high = min(MUD) / 100, max(MUD) / 100
    ice = None if mud is None else (mud - low) / (high - low)
    return Figures(
        path=path,
        light_w_m2=light,
        over_today_pct=100 * (light / light_w_m2(path_at(0.0), setup.lat_deg) - 1),
        june_gm=MEAN_DISTANCE_GM / nearness(path),
        mud=mud,
        ice=ice,
        ice_word=ice_word(ice),
    )


def light_record(lat_deg: float, moves: str) -> tuple[float, ...]:
    """The light every thousand years, from the slider's first year to its last."""
    count = round(LAST_KA - FIRST_KA)
    return tuple(light_w_m2(path_of(Setup(FIRST_KA + k, lat_deg, moves)), lat_deg) for k in range(count + 1))


def beat(record: tuple[float, ...], step_ka: float, period_ka: float) -> float:
    """How strongly ``record``, one value every ``step_ka``, swings with ``period_ka``: the
    amplitude of the one swing under Hann's window, which fades the ends out."""
    if len(record) < 3 or not (step_ka > 0 and period_ka > 0):
        raise ValueError("a beat needs three values and a period")
    last = len(record) - 1
    mean = sum(record) / len(record)
    along = across = 0.0
    for k, value in enumerate(record):
        faded = (value - mean) * (1 - math.cos(2 * math.pi * k / last)) / 2
        angle = 2 * math.pi * k * step_ka / period_ka
        along += faded * math.cos(angle)
        across += faded * math.sin(angle)
    return 4 * math.hypot(along, across) / len(record)


@dataclass(frozen=True)
class Beats:
    #: The periods, thousands of years, from the longest on.
    periods_ka: tuple[float, ...]
    #: Each period's strength in the midsummer light and in the mud, against the strongest of its own.
    light: tuple[float, ...]
    mud: tuple[float, ...]


def beats() -> Beats:
    """The beats of the light at 65° north and of the mud, over the 800,000 years both cover."""
    count = round((MOST_A_MA - FEWEST_A_MA) / BEAT_STEP_A_MA)
    periods = tuple(1000 / (FEWEST_A_MA + k * BEAT_STEP_A_MA) for k in range(count + 1))
    then = tuple(light_w_m2(path_at(-float(MUD_STEP_KA * k)), START_LAT_DEG) for k in range(len(MUD)))
    mud = tuple(value / 100 for value in MUD)

    def against_most(record: tuple[float, ...]) -> tuple[float, ...]:
        found = [beat(record, MUD_STEP_KA, period) for period in periods]
        most = max(found)
        return tuple(value / most for value in found)

    return Beats(periods, against_most(then), against_most(mud))
