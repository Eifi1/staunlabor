"""A pendulum clock carried to another place: set right at one latitude and height, and how much it gains or loses a day at
another, because gravity there is not the same.

**The clock.** A pendulum's small swing takes ``T = 2π*sqrt(l/g)``. Set right at home, the clock gains
``86400*(sqrt(g/g0 * l0/l) - 1)`` seconds a day at the new place; below nought it loses. Its rod is steel and
``6.4e-6`` longer per degree Fahrenheit (*Encyclopædia Britannica*, 11th ed., "Clock").

**Gravity** after the National Imagery and Mapping Agency, "Gravity station data format & anomaly computations", 1999
(https://pubs.usgs.gov/of/2006/1204/Gravity/computations.pdf): WGS 84's normal gravity on the ellipsoid by latitude, the
earth's turning included; its fall with the height by the first and second order terms; and the pull of a wide flat plate
of rock as thick as the height, ``2πGρh`` with 2670 kg/m³. The reader sets how much of that plate counts, from none (a
balloon) to all (a wide plateau): a mountain is no plate, and the rock under it is not the crust's mean.

**The measured mountain**: absolute gravity at three stations by the Zugspitze (Timmen et al., *Remote Sensing* 13, 918,
2021, https://doi.org/10.3390/rs13050918).

**Left out:** the air, which carries a little of the bob and grows thinner with the height; the width of the swing and the
escapement's push; the difference between the height above the sea and above the ellipsoid; local rock.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

DAY_S = 86400.0
#: WGS 84 (the agency's sheet): normal gravity at the equator, m/s², Somigliana's constant, the first eccentricity squared,
#: the semimajor axis, m, the flattening, and ``ω²a²b/GM``.
EQUATOR_M_S2 = 9.7803253359
SOMIGLIANA = 0.00193185265241
ECCENTRICITY_SQ = 0.00669437999014
AXIS_M = 6378137.0
FLATTENING = 0.00335281066474
TURNING = 0.00344978650684
#: The gravitational constant (CODATA 2018), m³/(kg s²), and the crust's customary density, kg/m³.
G_M3_KG_S2 = 6.6743e-11
ROCK_KG_M3 = 2670.0
#: Steel's stretch, 0.0000064 a degree Fahrenheit, per °C.
STEEL_PER_C = 6.4e-6 * 1.8
#: The bounds of :class:`Trip`.
LATITUDE_DEG = (0.0, 90.0)
HEIGHT_M = (0.0, 9000.0)
ROCK_PCT = (0.0, 100.0)
WARMER_C = (-40.0, 40.0)
#: Absolute gravity by the Zugspitze, height, m, and m/s²: the foot and the top of the Wank's cable car and the
#: Zugspitze's summit station, each the last value published.
STATIONS = ((735.29, 9.805844271), (1738.03, 9.803733470), (2940.96, 9.800621216))


@dataclass(frozen=True)
class Trip:
    """Where the clock was set right and where it goes: latitudes, degrees (north or south, all one), heights above the sea,
    m; how much of a wide plate of rock counts as the ground under both, %; how much warmer the new place is, °C."""

    home_deg: float = 47.5
    home_m: float = 735.0
    there_deg: float = 47.42
    there_m: float = 2941.0
    rock_pct: float = 67.0
    warmer_c: float = 0.0

    def __post_init__(self) -> None:
        bounds = (
            (self.home_deg, LATITUDE_DEG, "a latitude is 0 to 90 degrees"),
            (self.there_deg, LATITUDE_DEG, "a latitude is 0 to 90 degrees"),
            (self.home_m, HEIGHT_M, "a height is 0 to 9000 m"),
            (self.there_m, HEIGHT_M, "a height is 0 to 9000 m"),
            (self.rock_pct, ROCK_PCT, "the rock counts 0 to 100 %"),
            (self.warmer_c, WARMER_C, "the new place is up to 40 °C warmer or colder"),
        )
        for value, (low, high), words in bounds:
            if not low <= value <= high:
                raise ValueError(words)


@dataclass(frozen=True)
class Figures:
    """Gravity at home and at the new place, m/s²; what the clock gains there a day, s (below nought it loses), and the four
    parts that make it up: the latitude, the height, the rock, the warmth; how much longer its pendulum, one that swings
    once a second, has to be made there, mm (below nought shorter); and what a spring scale set at home shows for a
    kilogram, g."""

    home_g: float
    there_g: float
    gain_s: float
    latitude_s: float
    height_s: float
    rock_s: float
    warmth_s: float
    screw_mm: float
    kilo_g: float


def _gravity(latitude_deg: float, height_m: float, rock_m: float) -> float:
    """Gravity, m/s², at a height, over a wide plate of rock ``rock_m`` thick."""
    square = math.sin(math.radians(latitude_deg)) ** 2
    ground = EQUATOR_M_S2 * (1 + SOMIGLIANA * square) / math.sqrt(1 - ECCENTRICITY_SQ * square)
    up = height_m / AXIS_M
    fall = 1 - 2 * (1 + FLATTENING + TURNING - 2 * FLATTENING * square) * up + 3 * up**2
    return ground * fall + 2 * math.pi * G_M3_KG_S2 * ROCK_KG_M3 * rock_m


def _gain(ratio: float) -> float:
    """What a clock gains a day, s, where ``g/l`` is ``ratio`` times what it was set right with."""
    return DAY_S * (math.sqrt(ratio) - 1)


def figures(trip: Trip) -> Figures:
    """What the page's readouts say of the clock. The parts are taken one after another, in this order, so they add up."""
    share = trip.rock_pct / 100
    under = share * trip.home_m
    home = _gravity(trip.home_deg, trip.home_m, under)
    moved = _gravity(trip.there_deg, trip.home_m, under)
    lifted = _gravity(trip.there_deg, trip.there_m, under)
    there = _gravity(trip.there_deg, trip.there_m, share * trip.there_m)
    longer = 1 + STEEL_PER_C * trip.warmer_c
    steps = [_gain(g / home) for g in (home, moved, lifted, there)] + [_gain(there / home / longer)]
    return Figures(
        home_g=home,
        there_g=there,
        gain_s=steps[4],
        latitude_s=steps[1],
        height_s=steps[2] - steps[1],
        rock_s=steps[3] - steps[2],
        warmth_s=steps[4] - steps[3],
        screw_mm=1000 * (there - home * longer) / math.pi**2,
        kilo_g=1000 * there / home,
    )


def measured() -> list[tuple[float, float]]:
    """The three stations: the height, m, and what a clock set right at the lowest gains a day, s, by the gravity measured."""
    foot = STATIONS[0][1]
    return [(height, _gain(g / foot)) for height, g in STATIONS]
