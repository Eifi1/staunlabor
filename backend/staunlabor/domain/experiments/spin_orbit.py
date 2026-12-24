"""A day longer than the year (the page ``mercury``): how long it takes on a planet from one noon to the next,
and why the sun stops, goes back and goes on in Mercury's sky.

**The day** (:func:`day_years`). The sky turns over a place once for every turn ``n`` of the planet against the stars,
and once back for every lap round the sun. In a year of ``T`` days there are ``|n − 1|`` days, each ``T/|n − 1|``
long. Mercury turns three times in two laps (Pettengill and Dyce 1965, Colombo 1965), so its day is two of its
years. Venus turns the other way round (``n`` below naught); a planet with ``n = 1`` has no day at all.

**The sun in the sky** (:func:`sun_angle_deg`). The planet turns evenly, but goes round the sun faster where it is
nearer: by the true anomaly ``ν`` out of Kepler's equation (solved by :mod:`kepler_areas`). The sun's angle from
the highest point, west positive, is the turn less the way round the sun, both counted from the nearest point.

**Where it stands still** (:func:`figures`). There the two turn equally fast. The line to the sun sweeps equal areas,
``r²·ν̇ = 2π·a·b/T``, so ``ν̇ = 2π·n/T`` at the distance ``r = √(a·b/n)`` (derived). On Mercury that is 4.05 days before
and after the nearest point, and in between the sun goes back by 1.11°.

**The numbers** are those of NASA's planetary fact sheets.

**Left out**: the tilt of the axis (0.034° on Mercury, but 23.4° on the earth and 25.2° on Mars), so the sun runs through
the highest point of the sky, as on Mercury's equator; the slow turning of the orbit itself; Mercury's small swinging
about its even turn; and why it turns so: the turning is set, not worked out from the sun's pull.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.kepler_areas import helper_angle

SUN_RADIUS_KM = 695_700.0
AU_KM = 149_597_870.7


@dataclass(frozen=True)
class Planet:
    """A year, days; turns against the stars in it, below naught the other way round; how long drawn the orbit
    is; and half its long axis, au."""

    year_d: float
    turns: float
    e: float
    a_au: float


#: NASA's fact sheets: the year, the turn in hours, the eccentricity, the orbit's half axis. Mercury's 1407.6
#: hours are two thirds of its year; the ratio is taken as exact, since the planet is locked in it.
PLANETS: dict[str, Planet] = {
    "mercury": Planet(87.969, 1.5, 0.2056, 0.3871),
    "venus": Planet(224.701, -224.701 * 24 / 5832.6, 0.0068, 0.7233),
    "earth": Planet(365.256, 365.256 * 24 / 23.9345, 0.0167, 1.0),
    "mars": Planet(686.980, 686.980 * 24 / 24.6229, 0.0935, 1.5237),
}
#: The orbits the page draws; the earth and Mars turn too often in a year to be watched.
BODIES = ("mercury", "venus")
#: Where one stands, by the sun's angle from the highest point as the planet is nearest to it the first
#: time. Half a degree beside the horizon's own places the sun rises, or sets, twice on Mercury.
PLACES: dict[str, float] = {"noon": 0.0, "east": -90.5, "west": 90.5}

TURNS = (-2.0, 4.0)
MOST_E = 0.4
LAPS = 2.0
#: Halvings of the search for the sun's third passage: down to the last digit.
HALVINGS = 60


@dataclass(frozen=True)
class Setup:
    """What the visitor sets: whose year and distance; turns in a year; how long drawn the orbit is; where one
    stands; and the laps gone since the farthest point."""

    body: str = "mercury"
    turns: float = PLANETS["mercury"].turns
    e: float = PLANETS["mercury"].e
    place: str = "noon"
    laps: float = 0.0

    def __post_init__(self) -> None:
        if self.body not in BODIES:
            raise ValueError("the orbit is Mercury's or Venus's")
        if self.place not in PLACES:
            raise ValueError("one stands where the sun is high, in the east or in the west")
        if not (math.isfinite(self.turns) and TURNS[0] <= self.turns <= TURNS[1]):
            raise ValueError("the planet turns -2 to 4 times a year")
        if not (math.isfinite(self.e) and 0 <= self.e <= MOST_E):
            raise ValueError("the eccentricity is 0 to 0.4")
        if not (math.isfinite(self.laps) and 0 <= self.laps <= LAPS):
            raise ValueError("the time is 0 to 2 laps")


@dataclass(frozen=True)
class MercuryFigures:
    """The day in years and in days, and one turn in days, ``None`` where there is none.

    ``way``: the sun always goes west, always east, turns back once a lap (``loop``), swings to and fro
    (``swing``) or stands (``still``). ``still_d``: how long before and after the nearest point it stands still;
    ``loop_deg`` and ``loop_d``: how far and how long it goes against its usual way (in a swing: from end
    to end); ``thrice_d``: from its first passage of the highest point to its third; ``twice``: whether it rises twice
    at ``east``. The sun's width nearest, farthest and now; its angle now from the highest point, west
    positive, -180 to 180; the planet's place now, in half long axes from the sun, the nearest point to the
    right; and which way the reader's place looks out into space.
    """

    day_years: float | None
    day_d: float | None
    turn_d: float | None
    way: str
    still_d: float | None
    loop_deg: float | None
    loop_d: float | None
    thrice_d: float | None
    twice: bool
    near_deg: float
    far_deg: float
    width_deg: float
    angle_deg: float
    x: float
    y: float
    looks_deg: float


def day_years(turns: float) -> float | None:
    """From noon to noon, in years of the planet; ``None`` if it turns once a year."""
    return None if turns == 1 else 1 / abs(turns - 1)


def _true_anomaly(e: float, angle: float) -> float:
    """The direction from the sun, counted from the nearest point, out of Kepler's helper angle."""
    return 2 * math.atan2(math.sqrt(1 + e) * math.sin(angle / 2), math.sqrt(1 - e) * math.cos(angle / 2))


def rounds(e: float, laps: float) -> float:
    """How often the planet has gone round the sun, by its direction, ``laps`` years after the farthest point."""
    whole = math.floor(laps - 0.5)
    share = laps - 0.5 - whole
    return whole + 0.5 + _true_anomaly(e, helper_angle(e, share)) / math.tau


def sun_angle_deg(turns: float, e: float, place: str, laps: float) -> float:
    """The sun's angle from the highest point, west positive, not wound back to one round."""
    return PLACES[place] + 360 * (turns * (laps - 0.5) - (rounds(e, laps) - 0.5))


def sun_width_deg(body: str, r: float) -> float:
    """How wide the sun looks from ``r`` half long axes."""
    return 2 * math.degrees(math.asin(SUN_RADIUS_KM / (r * PLANETS[body].a_au * AU_KM)))


def _still(turns: float, e: float) -> float | None:
    """Kepler's helper angle where the planet goes round as fast as it turns, if it ever does."""
    if turns <= 0 or e == 0:
        return None
    cosine = (1 - math.sqrt(math.sqrt(1 - e * e) / turns)) / e
    return math.acos(cosine) if -1 < cosine < 1 else None


def _way(turns: float, e: float, still: float | None) -> str:
    if turns == 1:
        return "still" if e == 0 else "swing"
    if still is not None:
        return "loop"
    return "west" if turns > 1 else "east"


def _third_passage(turns: float, e: float, still_share: float) -> float:
    """The share of a year after the nearest point at which the sun is back where it was at it."""
    low, high = still_share, 0.5
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if turns * middle < rounds(e, 0.5 + middle) - 0.5:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def figures(s: Setup) -> MercuryFigures:
    """Everything the page shows for one setup and moment."""
    planet = PLANETS[s.body]
    day = day_years(s.turns)
    still = _still(s.turns, s.e)
    still_share = loop_deg = loop_share = thrice = None
    twice = False
    if still is not None:
        still_share = (still - s.e * math.sin(still)) / math.tau
        near = 720 * (_true_anomaly(s.e, still) / math.tau - s.turns * still_share)
        # Against the usual way: backwards near the sun, or, if the planet turns less than once a year, far from it.
        loop_deg = near if s.turns >= 1 else near + 360 * (s.turns - 1)
        loop_share = 2 * still_share if s.turns >= 1 else 1 - 2 * still_share
        if s.turns > 1:
            thrice = 2 * _third_passage(s.turns, s.e, still_share) * planet.year_d
            half = sun_width_deg(s.body, 1 - s.e * math.cos(still)) / 2
            below = PLACES["west"] - 90
            twice = near / 2 + half > below > half - near / 2
    helper = helper_angle(s.e, s.laps - 0.5 - math.floor(s.laps - 0.5))
    angle = sun_angle_deg(s.turns, s.e, s.place, s.laps)
    return MercuryFigures(
        day_years=day,
        day_d=None if day is None else day * planet.year_d,
        turn_d=None if s.turns == 0 else planet.year_d / abs(s.turns),
        way=_way(s.turns, s.e, still),
        still_d=None if still_share is None else still_share * planet.year_d,
        loop_deg=loop_deg,
        loop_d=None if loop_share is None else loop_share * planet.year_d,
        thrice_d=thrice,
        twice=twice,
        near_deg=sun_width_deg(s.body, 1 - s.e),
        far_deg=sun_width_deg(s.body, 1 + s.e),
        width_deg=sun_width_deg(s.body, 1 - s.e * math.cos(helper)),
        angle_deg=angle - 360 * math.floor((angle + 180) / 360),
        x=math.cos(helper) - s.e,
        y=math.sqrt(1 - s.e**2) * math.sin(helper),
        # The sun stands opposite to the planet's own direction; the place has turned past it by its angle.
        looks_deg=(360 * rounds(s.e, s.laps) + angle) % 360,
    )
