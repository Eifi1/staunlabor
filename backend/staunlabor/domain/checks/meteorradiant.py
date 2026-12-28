"""Shooting stars from one point, checked: two paths traced back in the picture, whose crossing must stand as high as the radiant (derived
from the vanishing point and the formula for a star's height); the radiant's height at solar midnight, from the International Meteor
Organization's place for it (derived); Wikipedia's two worked examples of the zenithal hourly rate, a radiant 30 degrees high and a sky one
magnitude brighter; the length of a path in the glowing layer and the time it takes (derived); and how far from the radiant one sees a place
a thousand kilometres back along a path (derived).

Checked is what the page shows: the engine's :func:`figures`, :func:`streaks` and :func:`apart_deg`. The expected values are the sources'
formulas worked by hand. The IMO's calendar was read on 2026-12-28.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import meteor_radiant as engine

_RADIANT = "https://en.wikipedia.org/wiki/Radiant_(meteor_shower)"
_RATE = "https://en.wikipedia.org/wiki/Zenithal_hourly_rate"
_IMO = "https://www.imo.net/files/meteor-shower/cal2027.pdf"
_FRAMES = "https://en.wikipedia.org/wiki/Astronomical_coordinate_systems"

_PARALLEL = Source(
    cite="Wikipedia, “Radiant (meteor shower)”, introduction",
    url=_RADIANT,
    quote="The radiant is the vanishing point of the meteor paths, which are parallel lines in three-dimensional space, as seen from the "
    "perspective of the observer, who views a two-dimensional projection against the sky.",
)
_TRACED = Source(
    cite="International Meteor Organization, 2027 Meteor Shower Calendar, §7 (R. Arlt)",
    url=_IMO,
    quote="With meteors plotted on gnomonic maps, you can trace them back to their radiants by extending their straight line paths.",
)
_PERSEIDS = Source(
    cite="International Meteor Organization, 2027 Meteor Shower Calendar, Perseids (007 PER)",
    url=_IMO,
    quote="Active: July 17–August 24; Maximum: August 13, 08h to 10h UT (node at λ⊙ = 140°.0 − 140°.1); ZHR = 110+ (details about timing "
    "and rates see text); Radiant: α = 48°, δ = +58°; Radiant drift: see Table 6; V∞ = 59 km/s; r = 2.2.",
)
_HEIGHT = Source(
    cite="Wikipedia, “Astronomical coordinate systems”, §Equatorial ↔ horizontal",
    url=_FRAMES,
    quote="sin(a) = sin(ϕo) sin(δ) + cos(ϕo) cos(δ) cos(h)",
)
_SUN = Source(
    cite="Wikipedia, “Astronomical coordinate systems”, §Equatorial ↔ ecliptic",
    url=_FRAMES,
    quote="tan(α) = (sin(λ) cos(ε) − tan(β) sin(ε)) / cos(λ)",
)
_SINE = Source(
    cite="Wikipedia, “Zenithal hourly rate”, §Calculation",
    url=_RATE,
    quote="Example: If the radiant was at an average altitude of 30° during the observation period, the observer's hourly rate will need to "
    "be divided by 0.5 (sin 30°) to know how many meteors they would have seen if the radiant was at the zenith.",
)
_FAINT = Source(
    cite="Wikipedia, “Zenithal hourly rate”, §Calculation",
    url=_RATE,
    quote="For every change of 1 magnitude in the limiting magnitude of the observer, the number of meteors observed changes by a factor of r.",
)
_LAYER = Source(
    cite="NASA, Watch the Skies, “How low can they go?”, 12 August 2010",
    url="https://www.nasa.gov/blogs/watch-the-skies/2010/08/12/how-low-can-they-go/",
    quote="Looking at the plot, it is apparent that most large Perseids burn up at about 56 miles (90 km) altitude. Some ablate as high as "
    "65 miles (104 km), whereas others may get as low as 47 miles (76 km) altitude.",
)

#: The sources' numbers, written out again: the place's latitude, the radiant, the Sun's longitude and the axis's tilt, degrees; the speed.
_LAT, _RA, _DEC = (math.radians(v) for v in (47.0, 48.0, 58.0))
_LONGITUDE, _TILT = math.radians(140.0), math.radians(23.4)
_SPEED = 59.0
#: Degrees the sky turns in an hour: a whole turn in 23.9344696 h.
_TURN = 360 / 23.9344696


def _height(hours: float) -> float:
    """``sin a = sin φ·sin δ + cos φ·cos δ·cos h``: the radiant's height, radians, with the stars opposite the Sun in the south at midnight."""
    sun = math.pi + math.atan(math.tan(_LONGITUDE) * math.cos(_TILT))
    angle = sun + math.pi + math.radians(_TURN * hours) - _RA
    return math.asin(math.sin(_LAT) * math.sin(_DEC) + math.cos(_LAT) * math.cos(_DEC) * math.cos(angle))


def _hours_at(height_deg: float) -> float:
    """The same formula turned round: the hour before the radiant's highest place at which it stands ``height_deg`` high."""
    cos = (math.sin(math.radians(height_deg)) - math.sin(_LAT) * math.sin(_DEC)) / (math.cos(_LAT) * math.cos(_DEC))
    south = math.pi + math.atan(math.tan(_LONGITUDE) * math.cos(_TILT)) + math.pi
    return math.degrees(_RA - math.acos(cos) + 2 * math.pi - south) / _TURN


#: When the radiant is 30 degrees high: 1.59 h before solar midnight.
_AT_30 = _hours_at(30.0)


def _crossing_height(setup: engine.Setup) -> float:
    """The height at which the first streak and the one most across it cross when both are drawn on backwards: the crossing in the
    picture, turned back into a direction of the camera that looks 38 degrees high."""
    first, *others = engine.streaks(setup)

    def way(streak: engine.Streak) -> tuple[float, float]:
        return streak.start[0] - streak.end[0], streak.start[1] - streak.end[1]

    def across(streak: engine.Streak) -> float:
        (a, b), (c, d) = way(first), way(streak)
        return (a * d - b * c) / (math.hypot(a, b) * math.hypot(c, d))

    second = max(others, key=lambda streak: abs(across(streak)))
    (a, b), (c, d) = way(first), way(second)
    dx, dy = second.start[0] - first.start[0], second.start[1] - first.start[1]
    on = (dx * d - dy * c) / (a * d - b * c)
    x, y = first.start[0] + on * a, first.start[1] + on * b
    tilt = math.radians(38.0)
    return math.degrees(math.asin((math.sin(tilt) + y * math.cos(tilt)) / math.sqrt(1 + x * x + y * y)))


def _setting(**changed: float | str) -> dict[str, float | str]:
    return {"hours": 2.0, "look_deg": 50.0, "limit_mag": 6.5, "flight": "parallel"} | changed


CASES: tuple[Case, ...] = (
    Case(
        key="crossing",
        unit="°",
        # sin a = 0.7314·0.8480 + 0.6820·0.5299·cos(55.5°) = 0.8248: 55.57 degrees, two hours after solar midnight.
        expected=lambda: math.degrees(_height(2.0)),
        measured=lambda: _crossing_height(engine.Setup()),
        # The crossing of two short lines against a formula: rounding only.
        tolerance=1e-9,
        sources=(_PARALLEL, _TRACED, _PERSEIDS, _HEIGHT),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="midnight",
        unit="°",
        # The Sun at 142.40 degrees of right ascension, so 322.40 in the south; the radiant 85.6 degrees before it: 40.39 degrees high.
        expected=lambda: math.degrees(_height(0.0)),
        measured=lambda: engine.figures(engine.Setup(hours=0.0)).height_deg,
        tolerance=1e-9,
        sources=(_PERSEIDS, _SUN, _HEIGHT),
        derived=True,
        setting=_setting(hours=0.0),
    ),
    Case(
        key="thirty",
        unit="",
        # The source's 0.5, of the zenithal hourly rate of 100.
        expected=lambda: 0.5,
        measured=lambda: engine.figures(engine.Setup(hours=_AT_30)).rate_h / 100,
        tolerance=1e-9,
        sources=(_SINE,),
        setting=_setting(hours=_AT_30),
    ),
    Case(
        key="brighter",
        unit="",
        # One magnitude: the factor r, 2.2 for the Perseids.
        expected=lambda: 2.2,
        measured=lambda: engine.figures(engine.Setup()).rate_h / engine.figures(engine.Setup(limit_mag=5.5)).rate_h,
        tolerance=1e-9,
        sources=(_FAINT, _PERSEIDS),
        setting=_setting(limit_mag=5.5),
    ),
    Case(
        key="flight",
        unit="s",
        # 20 km of height at 55.57 degrees are 24.25 km of path, at 59 km/s 0.411 s.
        expected=lambda: (100 - 80) / math.sin(_height(2.0)) / _SPEED,
        measured=lambda: engine.figures(engine.Setup()).flight_s,
        tolerance=1e-9,
        sources=(_LAYER, _PERSEIDS, _HEIGHT),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="far_back",
        unit="°",
        # A right angle's sides of 100 and 1000 km: 5.71 degrees, by the series of the arctangent of a tenth.
        expected=lambda: math.degrees(sum((-1) ** n * 0.1 ** (2 * n + 1) / (2 * n + 1) for n in range(12))),
        measured=lambda: engine.apart_deg(100.0, 1000.0),
        tolerance=1e-9,
        sources=(_PARALLEL,),
        derived=True,
        setting=_setting(),
    ),
)
