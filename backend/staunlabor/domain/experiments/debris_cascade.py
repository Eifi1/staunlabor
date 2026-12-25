"""Junk that makes junk (the page ``spacejunk``): how many satellites a height can hold before the pieces of their
collisions breed faster than the thin air clears them away.

**The box** is Kessler and Anz-Meador's "two-particle in a box" (Third European Conference on Space Debris, 2001; ESA
SP-473), a band :data:`BAND_KM` thick over the height ``h``. In it are ``N`` intact objects, satellites and burnt-out
rocket stages, kept at that number by replacement, and ``F`` fragments heavy enough to break one of them up. Things in
it meet as the molecules of a gas do, at the mean speed :data:`SPEED_M_S`: per second ``σ_i·N²·V/U`` breakups among the
intact (two at each collision) and ``σ_f·N·F·V/U`` by fragments, ``U`` the band's volume. Every breakup sets free ``N₀``
new fragments. Drag brings a fragment down through the band in the mean time ``τ`` (their equations 4 and 5), so

    dF/dt = N₀·V/U·(σ_i·N² + σ_f·N·F) − F/τ.

It is linear in ``F`` and solved in closed form (:func:`fragments_after`). The fragments settle at a ceiling as long as
``N`` is under :func:`critical`, the authors' "runaway threshold" (their equation 7; the band's thickness drops out).
Over it there is no ceiling. ``F`` at the start, and so any single crash, stands in neither.

**The figures of the objects** (:data:`FLEETS`) are the authors' own for 1999, with and without rocket stages, and those
of Lewis and Kessler (Ninth European Conference on Space Debris, 2025) for the objects of 2025.

**The air** is Table I of the U.S. Standard Atmosphere, 1976, whose outermost temperature, 1000 K, is near the 980 K the
authors reckoned with for a mean Sun; between its rows the logarithm is interpolated.

**What it leaves out**: the Sun's cycle, which swells and shrinks the air; evasive manoeuvres; pieces that come down from
bands above or fly off into others; those too light to break a satellite up, which still damage it; that satellites
differ in size and course; and that a smashed satellite is not always replaced. Collisions are counted by their mean, not
drawn by chance; only :func:`figures`' chance of one within ten years takes them one by one.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

Fleet = Literal["all_1999", "payloads_1999", "all_2025"]


@dataclass(frozen=True)
class Objects:
    """What the sources give for one stock of objects: the fragments of a breakup heavy enough to break up another, the
    fragments' mean mass over area, kg/m², and the collision cross-sections with a fragment and with one another, m²."""

    pieces: float
    load_kg_m2: float
    hit_m2: float
    meet_m2: float


FLEETS: dict[str, Objects] = {
    "all_1999": Objects(90.0, 125.0, 14.0, 53.0),
    "payloads_1999": Objects(90.0, 125.0, 4.9, 18.6),
    "all_2025": Objects(112.0, 102.0, 18.0, 60.0),
}
#: The mean closing speed "that transforms spatial density into flux", m/s, the drag coefficient, and the weight the
#: authors give the fragments' slightly oval orbits.
SPEED_M_S = 7500.0
DRAG = 2.2
OVAL = 1.1
#: The Earth's mean radius, m, and its gravity, m³/s²; a year of 365.25 days, s.
EARTH_M = 6.371e6
MU = 3.986004e14
YEAR_S = 365.25 * 86400.0
#: The band's thickness, km, as in the authors' own run.
BAND_KM = 100.0
#: The air's density, kg/m³, every 50 km from 500 to 1000 (U.S. Standard Atmosphere, 1976, Table I).
AIR_FROM_KM = 500.0
AIR_STEP_KM = 50.0
AIR_KG_M3 = (
    5.215e-13,
    2.384e-13,
    1.137e-13,
    5.712e-14,
    3.070e-14,
    1.788e-14,
    1.136e-14,
    7.824e-15,
    5.759e-15,
    4.453e-15,
    3.561e-15,
)
#: The sliders' ends: the band's lower edge, km; the intact objects in it; the fragments at the start.
ALTITUDE_KM = (500.0, 1000.0)
SATELLITES = (0, 20_000)
FRAGMENTS = (0.0, 2000.0)
#: How far the page runs, years, and the span the chance of a collision is given for.
YEARS = 1000.0
CHANCE_YEARS = 10.0


@dataclass(frozen=True)
class Shell:
    """The band's lower edge, km, the intact objects kept in it, the fragments in it now, and which objects they are."""

    altitude_km: float = 900.0
    satellites: int = 200
    fragments: float = 200.0
    fleet: Fleet = "all_1999"

    def __post_init__(self) -> None:
        if not ALTITUDE_KM[0] <= self.altitude_km <= ALTITUDE_KM[1]:
            raise ValueError("the band lies 500 to 1000 km up")
        if not SATELLITES[0] <= self.satellites <= SATELLITES[1]:
            raise ValueError("the band holds 0 to 20000 satellites")
        # No upper end: a shell that runs away has passed the slider's long ago.
        if not (math.isfinite(self.fragments) and self.fragments >= 0):
            raise ValueError("the fragments are a number, naught or more")
        if self.fleet not in FLEETS:
            raise ValueError("the objects are those of 1999, with or without rocket stages, or of 2025")


@dataclass(frozen=True)
class ShellFigures:
    """The air at the band's lower edge, mg in a cubic kilometre; the mean time a fragment stays in the band, years; the
    number of satellites from which there is no ceiling, and how many new fragments each one makes before it comes
    down; the fragments' change now, a year; their ceiling, None where they have none; the mean number of collisions a year now,
    and the chance of at least one within :data:`CHANCE_YEARS`; the years until the fragments have doubled, None where
    they never do; and how many there are after :data:`YEARS`, the satellites kept at their number."""

    air_mg_km3: float
    lifetime_years: float
    critical: float
    offspring: float
    change_per_year: float
    ceiling: float | None
    collisions_per_year: float
    chance: float
    double_years: float | None
    in_1000_years: float


def air_kg_m3(altitude_km: float) -> float:
    """The air's density at a height, its logarithm interpolated between the table's rows."""
    place = (altitude_km - AIR_FROM_KM) / AIR_STEP_KM
    row = min(int(place), len(AIR_KG_M3) - 2)
    share = place - row
    return AIR_KG_M3[row] ** (1 - share) * AIR_KG_M3[row + 1] ** share


def lifetime_s(altitude_km: float, objects: Objects) -> float:
    """The mean time a fragment stays in the band: its thickness over the speed at which drag brings it down."""
    a = EARTH_M + 1000 * altitude_km
    sinking = a * air_kg_m3(altitude_km) * DRAG * math.sqrt(MU / a) / objects.load_kg_m2
    return OVAL * 1000 * BAND_KM / sinking


def _sweep(altitude_km: float) -> float:
    """The mean closing speed over the band's volume, 1/(m²·s)."""
    a = EARTH_M + 1000 * altitude_km
    return SPEED_M_S / (4 * math.pi * a * a * 1000 * BAND_KM)


def critical(altitude_km: float, fleet: Fleet) -> float:
    """The runaway threshold: so many intact objects that each fragment, before it comes down, makes one more."""
    objects = FLEETS[fleet]
    return 1 / (objects.pieces * _sweep(altitude_km) * objects.hit_m2 * lifetime_s(altitude_km, objects))


def _rates(shell: Shell) -> tuple[float, float]:
    """The equation's two numbers, by the year: the fragments that come from the intact objects alone, and the rate at
    which the fragments breed less the one at which they come down."""
    objects = FLEETS[shell.fleet]
    yearly = objects.pieces * _sweep(shell.altitude_km) * YEAR_S
    source = yearly * objects.meet_m2 * shell.satellites**2
    growth = yearly * objects.hit_m2 * shell.satellites - YEAR_S / lifetime_s(shell.altitude_km, objects)
    return source, growth


def fragments_after(shell: Shell, years: float) -> float:
    """The fragments in the band so many years on, the satellites kept at their number."""
    if not 0 <= years <= YEARS:
        raise ValueError("the page runs 0 to 1000 years")
    source, growth = _rates(shell)
    # (e^(kt) − 1)/k, which is t where breeding and coming down are equal.
    gained = math.expm1(growth * years) / growth if growth != 0 else years
    return shell.fragments * math.exp(growth * years) + source * gained


def _double_years(shell: Shell, change: float) -> float | None:
    """The years until there are twice as many fragments, None if they never get there."""
    source, growth = _rates(shell)
    if shell.fragments == 0 or change <= 0:
        return None
    if growth == 0:
        return shell.fragments / source
    # At the time t the change is change·e^(kt); its sum up to t is as much as there is now.
    ratio = 1 + growth * shell.fragments / change
    return math.log(ratio) / growth if ratio > 0 else None


def figures(shell: Shell) -> ShellFigures:
    """What the page shows of a band as it is now."""
    objects = FLEETS[shell.fleet]
    source, growth = _rates(shell)
    change = source + growth * shell.fragments
    n = shell.satellites
    met = objects.meet_m2 * n * n / 2 + objects.hit_m2 * n * shell.fragments
    collisions = _sweep(shell.altitude_km) * YEAR_S * met
    most = critical(shell.altitude_km, shell.fleet)
    return ShellFigures(
        # A cubic kilometre is 1e9 m³, a kilogram 1e6 mg.
        air_mg_km3=air_kg_m3(shell.altitude_km) * 1e15,
        lifetime_years=lifetime_s(shell.altitude_km, objects) / YEAR_S,
        critical=most,
        offspring=n / most,
        change_per_year=change,
        ceiling=-source / growth if growth < 0 else None,
        collisions_per_year=collisions,
        chance=-math.expm1(-collisions * CHANCE_YEARS),
        double_years=_double_years(shell, change),
        in_1000_years=fragments_after(shell, YEARS),
    )
