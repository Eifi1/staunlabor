"""Venus as a crescent (the page ``venusphases``): how large Venus is in the telescope and how much of her is lit, on every day of one round of
584 days, in three pictures of the world: her circle around the sun, below the sun, and beyond the sun.

**The circle** (:func:`moment`). Lengths are in distances from the earth to the sun. Venus goes evenly round a circle whose centre always stands in
the sun's direction, ``D`` away; its radius is ``D·a``, with ``a`` her distance from the sun over the earth's (NASA, "Venus Fact Sheet"). With
``D = 1`` the centre is the sun: Copernicus's picture, and Tycho Brahe's, which cannot be told apart by it. With another ``D`` it is Ptolemy's
epicycle: the direction in which Venus stands and the ratio of her largest to her smallest disc stay the same, whatever ``D``. Only where the
sunlight comes from is different. Ptolemy's own radius, 43;10 for a distance of 60 (D. Duke, "The Ancient Values of the Planetary Parameters of
Venus and Mercury"), is 0.719, the ``a`` of today to half a per cent.

**The lit share** of the disc is ``k = (1 + cos i)/2``, ``i`` the angle at Venus between the sun and the earth ("Phase angle (astronomy)" on
Wikipedia names the angle). It is more than a half outside the circle that has the line from the earth to the sun for its diameter, and less than a half inside it
(Thales). An epicycle below the sun lies inside it, one beyond the sun outside.

**The brightest day** (:func:`brightest_day`): the lit area in the sky, ``k`` times the disc's, is greatest where ``Δ = √(a² + 3) − 2a``.

**Ours:** how far below or beyond the sun the old pictures' circle stands (:data:`CENTRE`), chosen so that it just clears the sun's; no source gives
it, and Ptolemy's *Almagest* leaves the scale open. The disc's size is set to be the same in all three.

**What it leaves out.** The real orbits are ellipses, tilted by 3.4°: at her nearest the disc is up to 66″ across, here always 60″, and Venus
mostly passes above or below the sun. Ptolemy's circle was off its centre and moved unevenly. The lit area is not quite the brightness: Venus's clouds throw the light unevenly, and
she is measured brightest at 22 % lit (Mallama & Hilton 2018), here 27 %.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

#: NASA's fact sheet: the two distances from the sun, millions of km, the two years, days, and Venus's radius, km.
VENUS_GM = 108.210
EARTH_GM = 149.598
VENUS_YEAR_D = 224.701
EARTH_YEAR_D = 365.256
RADIUS_KM = 6051.8
#: The radius of Venus's circle over its centre's distance.
RATIO = VENUS_GM / EARTH_GM
#: From one passage between the earth and the sun to the next, days.
SYNODIC_D = 1 / (1 / VENUS_YEAR_D - 1 / EARTH_YEAR_D)

World = Literal["around", "below", "beyond"]
#: How far the centre of Venus's circle is, in distances of the sun: the sun itself, or an epicycle that ends below it or begins beyond it.
CENTRE: dict[World, float] = {"around": 1.0, "below": 0.55, "beyond": 4.0}
#: The days the page offers, from the day on which Venus is nearest.
DAY = (-292.0, 292.0)


@dataclass(frozen=True)
class Setup:
    """The day, counted from the one on which Venus is nearest to the earth, and the picture of the world."""

    day: float = -200.0
    world: World = "around"

    def __post_init__(self) -> None:
        if not DAY[0] <= self.day <= DAY[1]:
            raise ValueError(f"the day is {DAY[0]:g} to {DAY[1]:g}")
        if self.world not in CENTRE:
            raise ValueError("the circle is around, below or beyond the sun")


@dataclass(frozen=True)
class Sighting:
    """Venus on one day. Her place seen from the earth, ``ahead`` towards the sun and ``east`` of it, and her distance, all in distances of the
    sun; the lit share of her disc, %; the disc's diameter, arcseconds; the angle between her and the sun, degrees; and the lit area in the sky, square
    arcseconds."""

    ahead: float
    east: float
    distance: float
    lit_pct: float
    diameter_as: float
    from_sun_deg: float
    area_as2: float


def moment(setup: Setup) -> Sighting:
    """Venus on that day in that picture of the world."""
    centre = CENTRE[setup.world]
    angle = 2 * math.pi * setup.day / SYNODIC_D
    ahead = centre * (1 - RATIO * math.cos(angle))
    # Before she is nearest she stands east of the sun and is the evening star.
    east = -centre * RATIO * math.sin(angle)
    distance = math.hypot(ahead, east)
    to_sun = math.hypot(1 - ahead, east)
    lit = (1 + (east**2 - ahead * (1 - ahead)) / (distance * to_sun)) / 2
    # The same disc in every picture: what is seen does not depend on the scale.
    diameter = math.degrees(2 * RADIUS_KM / (distance / centre * EARTH_GM * 1e6)) * 3600
    return Sighting(
        ahead=ahead,
        east=east,
        distance=distance,
        lit_pct=100 * lit,
        diameter_as=diameter,
        from_sun_deg=math.degrees(math.atan2(abs(east), ahead)),
        area_as2=lit * math.pi / 4 * diameter**2,
    )


def widest_day() -> float:
    """So many days before and after her nearest Venus stands farthest from the sun in the sky, in every picture of the world."""
    return math.acos(RATIO) / (2 * math.pi) * SYNODIC_D


def brightest_day() -> float:
    """So many days before and after her nearest the lit area is greatest, on a circle around the sun."""
    distance = math.sqrt(RATIO**2 + 3) - 2 * RATIO
    return math.acos((1 + RATIO**2 - distance**2) / (2 * RATIO)) / (2 * math.pi) * SYNODIC_D
