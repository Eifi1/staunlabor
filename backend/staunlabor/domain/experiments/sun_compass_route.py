"""The bird that keeps its home clock (the page ``migrationbird``): a wheatear flies from the far north to Africa, night
after night 200 km, on the same course by the stars, at the same angle to the sunset, or by a sun compass whose clock
still runs on the time of home.

**The model** is that of R. Muheim, H. Schmaljohann and T. Alerstam, "Feasibility of sun and magnetic compass mechanisms
in avian long-distance migration", Movement Ecology 6, 8 (2018), https://doi.org/10.1186/s40462-018-0126-4: a course
set at sunset, kept for a night of :data:`STEP_KM`, from 1 August on; its places too (Greenland's in its table 1,
Alaska's of the first bird's way back in spring in its table 2, flown here the other way round, where the western
longitude is printed as an eastern one; its autumn row, 66 north and 145 west to 13 north and 37 east, lies close by).

**The course** (:func:`sight`). A compass gives the course ``α₀ + A − A_home``: ``A`` where the sun sets, ``A_home``
where the bird takes it to stand. By the stars nothing is taken from the sun. With a fixed angle to the sunset
``A_home`` is the sunset of the first evening. With the clock of home it is where the sun would stand at home, on the
day of departure, at the hour the bird's clock shows; every 15 degrees flown east its clock is an hour late. Close to
sunset the sun moves along the horizon by ``15°·sin φ`` an hour, so the course turns by about ``Δλ·sin φ``, as the great
circle's does (Alerstam and Pettersson 1991, quoted by the paper above and by J. D. McLaren, H. Schmaljohann and
B. Blasius, Communications Biology 5, 1058 (2022)).

**The night** (:func:`route`): a stretch of constant course on a ball of :data:`EARTH_KM`, straight on Mercator's map,
and the wind's push added to it. The flight ends at the goal's latitude, at the pole, or after :data:`MOST_NIGHTS`.

**The sun**: its declination from an even walk round the ecliptic, right within a degree or so; it sets when its middle
is 0.833 degrees below the horizon; where it does not set, the lowest place counts, as in the paper.

**Left out**: the magnetic compass, whose route hangs on the map of the declination; landmarks, smells and learning;
rests, clouds and errors; that a wind changes; the ground's height and where a bird can feed. Birds carry several
compasses and set one by another; which one leads is not settled.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace
from typing import Literal

Journey = Literal["greenland", "alaska"]
Compass = Literal["stars", "sunset", "home_clock"]
End = Literal["arrived", "pole", "lost"]
#: Degrees east and north. A flight's longitude runs on past 180.
Place = tuple[float, float]

JOURNEYS: dict[Journey, tuple[Place, Place]] = {
    "greenland": ((-54.0, 70.0), (-15.0, 15.0)),
    "alaska": ((-145.4, 65.5), (40.0, 12.0)),
}
COMPASSES: tuple[Compass, ...] = ("stars", "sunset", "home_clock")
EARTH_KM = 6371.0
STEP_KM = 200.0
MOST_NIGHTS = 100
#: 1 August, the 213th day.
FIRST_DAY = 213
#: The day of the spring equinox, the days of a year, the tilt of the earth's axis.
EQUINOX_DAY = 80.0
YEAR_DAYS = 365.25
TILT_DEG = 23.44
#: The height of the sun's middle at sunset: its half width and the air's bending.
SUNSET_DEG = -0.833
#: As close to the pole as the model goes.
POLE_DEG = 89.9
#: How far the wind may carry a bird in a night, to either side.
MOST_WIND_KM = 60.0


@dataclass(frozen=True)
class Setup:
    """The journey, the compass, the first evening's course from north through east, and the wind."""

    journey: Journey = "greenland"
    compass: Compass = "stars"
    course_deg: float = 135.4
    #: How far a steady wind from the west carries the bird east in a night, km; negative from the east.
    wind_km: float = 0.0

    def __post_init__(self) -> None:
        if self.journey not in JOURNEYS:
            raise ValueError("the journey starts in Greenland or in Alaska")
        if self.compass not in COMPASSES:
            raise ValueError("the compass is the stars, the sunset or the sun with the clock of home")
        if not (math.isfinite(self.course_deg) and 0 <= self.course_deg <= 360):
            raise ValueError("the course is 0 to 360 degrees")
        if not (math.isfinite(self.wind_km) and abs(self.wind_km) <= MOST_WIND_KM):
            raise ValueError(f"the wind carries the bird at most {MOST_WIND_KM:.0f} km a night")


@dataclass(frozen=True)
class Sight:
    """An evening's look at the sun, all degrees from north through east."""

    #: Where the sun sets.
    sun_deg: float
    #: Where the bird takes it to stand.
    meant_deg: float
    #: The course it flies on.
    course_deg: float


@dataclass(frozen=True)
class Route:
    #: Where every night began, and where the last one ended.
    places: list[Place]
    #: The course of every night.
    courses: list[float]
    end: End
    #: The nights flown, the last one in parts.
    nights: float
    flown_km: float


@dataclass(frozen=True)
class Figures:
    shortest_km: float
    #: The course the shortest way starts on.
    shortest_course_deg: float
    flown_km: float
    nights: float
    end: End
    #: How far from the goal the bird crosses its latitude: east of it positive. ``None`` if it never does.
    beside_km: float | None
    #: How far the course has turned from the first night to the last, clockwise positive, degrees.
    turned_deg: float


def _bearing(p: Place, q: Place) -> tuple[float, float]:
    """The great circle from one place to another: its length, radians, and its first course."""
    lam, phi1, phi2 = math.radians(q[0] - p[0]), math.radians(p[1]), math.radians(q[1])
    east = math.cos(phi2) * math.sin(lam)
    north = math.cos(phi1) * math.sin(phi2) - math.sin(phi1) * math.cos(phi2) * math.cos(lam)
    up = math.sin(phi1) * math.sin(phi2) + math.cos(phi1) * math.cos(phi2) * math.cos(lam)
    return math.atan2(math.hypot(east, north), up), math.atan2(east, north)


def great_circle(journey: Journey, steps: int) -> list[Place]:
    """The shortest way in equal steps."""
    if journey not in JOURNEYS or not 1 <= steps <= 1000:
        raise ValueError("the shortest way of a journey is drawn in 1 to 1000 steps")
    home, goal = JOURNEYS[journey]
    arc, course = _bearing(home, goal)
    phi0 = math.radians(home[1])
    places = []
    for i in range(steps + 1):
        far = arc * i / steps
        up = math.sin(phi0) * math.cos(far) + math.cos(phi0) * math.sin(far) * math.cos(course)
        aside = math.sin(far) * math.sin(course)
        ahead = math.cos(phi0) * math.cos(far) - math.sin(phi0) * math.sin(far) * math.cos(course)
        places.append((home[0] + math.degrees(math.atan2(aside, ahead)), math.degrees(math.asin(up))))
    return places


def _declination(night: int) -> float:
    """``sin δ = sin ε·sin L``, ``L`` growing evenly from the spring equinox on. Radians."""
    along = 2 * math.pi * (FIRST_DAY + night - EQUINOX_DAY) / YEAR_DAYS
    return math.asin(math.sin(math.radians(TILT_DEG)) * math.sin(along))


def _sunset_hour(phi: float, dec: float) -> float:
    """How far the sun has turned since noon as it sets, radians; half a turn where it does not set."""
    level = math.sin(math.radians(SUNSET_DEG)) - math.sin(phi) * math.sin(dec)
    return math.acos(max(-1.0, min(1.0, level / (math.cos(phi) * math.cos(dec)))))


def _azimuth(phi: float, dec: float, hour: float) -> float:
    """Where the sun stands an angle ``hour`` after noon, from north through east, radians."""
    west = math.cos(dec) * math.sin(hour)
    south = math.cos(dec) * math.cos(hour) * math.sin(phi) - math.sin(dec) * math.cos(phi)
    return math.pi + math.atan2(west, south)


def sight(setup: Setup, place: Place, night: int) -> Sight:
    """What the bird sees at a place on an evening, ``night`` days after the first, and the course it takes."""
    if not (math.isfinite(place[0]) and abs(place[1]) <= POLE_DEG and 0 <= night <= MOST_NIGHTS):
        raise ValueError("an evening of the flight, at a place that is not a pole")
    phi, dec = math.radians(place[1]), _declination(night)
    hour = _sunset_hour(phi, dec)
    sun = meant = _azimuth(phi, dec, hour)
    lon0, lat0 = JOURNEYS[setup.journey][0]
    phi0, dec0 = math.radians(lat0), _declination(0)
    if setup.compass == "sunset":
        meant = _azimuth(phi0, dec0, _sunset_hour(phi0, dec0))
    elif setup.compass == "home_clock":
        # East of home the sun sets earlier by the clock of home: there it would still stand further east.
        meant = _azimuth(phi0, dec0, hour - math.radians(place[0] - lon0))
    course = setup.course_deg + math.degrees(sun - meant)
    return Sight(sun_deg=math.degrees(sun) % 360, meant_deg=math.degrees(meant) % 360, course_deg=course % 360)


def _mercator(phi: float) -> float:
    return math.asinh(math.tan(phi))


def route(setup: Setup) -> Route:
    """The flight, night by night."""
    home, goal = JOURNEYS[setup.journey]
    lon, lat = home
    places, courses, flown = [home], [], 0.0
    for night in range(MOST_NIGHTS):
        course = sight(setup, (lon, lat), night).course_deg
        courses.append(course)
        north = STEP_KM * math.cos(math.radians(course)) / EARTH_KM
        east = (STEP_KM * math.sin(math.radians(course)) + setup.wind_km) / EARTH_KM
        phi, end = math.radians(lat), math.radians(goal[1])
        share = min(1.0, (end - phi) / north) if north < 0 else 1.0
        north, east = share * north, share * east
        if phi + north >= math.radians(POLE_DEG):
            return Route(places, courses, "pole", float(night), flown)
        # A stretch of one course: its part to the east is spread over the mean circle of latitude on the way.
        flat = abs(north) < 1e-9
        circle = math.cos(phi) if flat else north / (_mercator(phi + north) - _mercator(phi))
        lon, lat = lon + math.degrees(east / circle), math.degrees(phi + north)
        flown += EARTH_KM * math.hypot(north, east)
        places.append((lon, lat))
        if share < 1:
            return Route(places, courses, "arrived", night + share, flown)
    return Route(places, courses, "lost", float(MOST_NIGHTS), flown)


def _aside_deg(goal: Place, lon: float) -> float:
    """How many degrees east of the goal, at most half way round."""
    return (lon - goal[0] + 180) % 360 - 180


def figures(setup: Setup) -> Figures:
    home, goal = JOURNEYS[setup.journey]
    arc, course = _bearing(home, goal)
    way = route(setup)
    beside = None
    if way.end == "arrived":
        aside = _aside_deg(goal, way.places[-1][0])
        beside = math.copysign(EARTH_KM * _bearing(goal, (goal[0] + aside, goal[1]))[0], aside)
    # Small turns added up, so that a course that passes north does not jump.
    turns = (_aside_deg((a, 0.0), b) for a, b in zip(way.courses, way.courses[1:], strict=False))
    return Figures(
        shortest_km=arc * EARTH_KM,
        shortest_course_deg=math.degrees(course) % 360,
        flown_km=way.flown_km,
        nights=way.nights,
        end=way.end,
        beside_km=beside,
        turned_deg=sum(turns),
    )


def best_course(journey: Journey, compass: Compass) -> float:
    """The first evening's course that leads to the goal on the shortest flight without wind, to a tenth of a degree."""
    setup = Setup(journey, compass, 0.0)
    goal = JOURNEYS[journey][1]

    def aside(course: float) -> tuple[float, float] | None:
        way = route(replace(setup, course_deg=course))
        return (_aside_deg(goal, way.places[-1][0]), way.flown_km) if way.end == "arrived" else None

    whole = [aside(float(course)) for course in range(361)]
    found: list[tuple[float, float]] = []
    for course in range(360):
        one, two = whole[course], whole[course + 1]
        # A goal passed on the far side of the globe changes the sign too, by a jump.
        if one and two and one[0] * two[0] <= 0 and abs(one[0] - two[0]) < 90:
            found.append((one[1], float(course)))
    low = min(found)[1]
    high, east = low + 1, (whole[int(low)] or (0.0, 0.0))[0] > 0
    for _ in range(12):
        middle = (low + high) / 2
        there = aside(middle)
        if there is not None and (there[0] > 0) == east:
            low = middle
        else:
            high = middle
    return math.floor(10 * low + 0.5) / 10
