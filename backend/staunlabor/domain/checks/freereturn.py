"""Round the Moon and home, checked: how long a free return takes, against Schwaniger's report of 1963; the speed the ship starts with, against the end of
Apollo 13's burn for the Moon, carried down to the model's start by the conservation of energy; the push that brings it home, against the one the lander's engine
gave 61 hours and a half into the flight; the time to the Earth after it, against the 152 hours for which that push was reckoned; the speed at the edge of the
air, against the capsule's; and the time the same start would take without a Moon, against Kepler's third law (derived).

The times in the reports run from the launch; the model's from the end of the burn, 2 h 41 min 47 s later (NASA SP-4029's table).
Schwaniger's own speeds at the start (his figure 9, and from it Wikipedia's "between 10.84 and 10.92 km/s") are left out: at his 6555 km from the
Earth's centre, 10.88 km/s reach only some 240,000 km up, not the Moon.

There is no route: the page draws the browser port (``simulate/freereturn.ts``), held to this engine by ``simulate/cases``; what is measured here
is :func:`figures`, the numbers the page shows.
"""

from __future__ import annotations

import math
from functools import cache

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import circumlunar_flight as engine

_URL_REPORT = "https://ntrs.nasa.gov/api/citations/19710003598/downloads/19710003598.pdf"
_CITE_REPORT = "NASA, Apollo 13 Mission Report, MSC-02680 (1970)"
_URL_DATA = "https://www.nasa.gov/wp-content/uploads/static/history/SP-4029"
_CITE_DATA = "R. W. Orloff, Apollo by the Numbers, NASA SP-4029"

_SCHWANIGER = Source(
    cite="A. J. Schwaniger, Trajectories in the Earth-Moon Space with Symmetrical Free Return Properties, NASA TN D-1833 (1963), §IV",
    url="https://ntrs.nasa.gov/api/citations/19630007117/downloads/19630007117.pdf",
    quote="For periselenum radius within a few hundred kilometers of the moon's radius, the transit time for circumlunar flights is about 138 to 140 hours",
)
_START = Source(
    cite=f"{_CITE_DATA}, “Apollo 13 Translunar Phase”",
    url=f"{_URL_DATA}/Apollo_13f_Translunar_Phase.htm",
    quote="Event, GET (hhh:mm:ss), Altitude (n mi), Space Fixed Velocity (ft/sec) … Translunar injection 002:41:47.15 182.445 35,538.4",
)
_VIS_VIVA = Source(
    cite="Wikipedia, “Vis-viva equation”, §Formulation",
    url="https://en.wikipedia.org/wiki/Vis-viva_equation",
    quote="v² = GM (2/r − 1/a)",
)
_PUSH = Source(
    cite=f"{_CITE_REPORT}, §4",
    url=_URL_REPORT,
    quote="However, because of the oxygen tank incident, a 38-ft/sec midcourse maneuver was performed at 61:29:44 using the descent engine to return the "
    "spacecraft to a free-return trajectory. This maneuver alone would have caused the command module to nominally land in the Indian Ocean south of "
    "Mauritius Island at approximately 152 hours.",
)
_PUSH_TABLE = Source(
    cite=f"{_CITE_DATA}, “Apollo 13 Translunar Phase”",
    url=f"{_URL_DATA}/Apollo_13f_Translunar_Phase.htm",
    quote="Midcourse correction cutoff 061:30:17.72 … Event Duration (sec) 34.23, Velocity Change (ft/sec) 37.8",
)
_AIR = Source(
    cite=f"{_CITE_DATA}, “Apollo 13 Summary”",
    url=f"{_URL_DATA}/Apollo_13a_Summary.htm",
    quote="The command module reentered the Earth's atmosphere (400,000 feet altitude) at 142:40:45.7 at a velocity of 36,210.6 ft/sec, following a "
    "transearth coast of 63 hours 8 minutes 42.9 seconds.",
)
_KEPLER = Source(
    cite="Wikipedia, “Orbital period”, §Small body orbiting a central body",
    url="https://en.wikipedia.org/wiki/Orbital_period",
    quote="T = 2π √(a³/GM)",
)

#: The sources' numbers, written out again by hand: the foot and the nautical mile in km, the Earth's pull, km³/s², and radius, km.
_FT = 0.3048e-3
_NMI = 1.852
_GM = 398_600.4418
_EARTH = 6378.137
#: The end of the burn for the Moon, hours after the launch.
_BURNT_H = 2 + 41 / 60 + 47.15 / 3600
#: The push home, rounded as the page's field shows it.
_PUSH_M_S = 12.05


def _start_speed() -> float:
    """Apollo 13's speed at the end of the burn, 182.445 nautical miles up, as it would be 6555 km from the Earth's centre: the same energy."""
    up, speed = _EARTH + 182.445 * _NMI, 35_538.4 * _FT
    return math.sqrt(speed**2 + 2 * _GM * (1 / 6555 - 1 / up))


def _alone_h() -> float:
    """The ellipse of the page's start round the Earth alone: its half long axis from the vis-viva equation, its time from Kepler's third law."""
    speed = _page().launch_km_s
    half = 1 / (2 / 6555 - speed**2 / _GM)
    return 2 * math.pi * math.sqrt(half**3 / _GM) / 3600


@cache
def _page(**changes: float | str) -> engine.Figures:
    return engine.figures(engine.Setup(**changes))  # type: ignore[arg-type]


def _speed_at_air() -> float:
    speed = _page(push_m_s=_PUSH_M_S).flight.entry_km_s
    return math.nan if speed is None else speed


def _needed() -> float:
    push = _page().needed_m_s
    return math.nan if push is None else push


def _setting(**changes: float | str) -> dict[str, float | str]:
    """The page's start, the landing course without a push home, and what the case changes."""
    return {"course": "landing", "distance_km": 404_400.0, "aim_km": 770.0, "push_m_s": 0.0, "push_h": 58.8, **changes}


CASES: tuple[Case, ...] = (
    Case(
        key="transit",
        unit="h",
        # The middle of the source's 138 to 140 hours, for the Moon at its mean distance.
        expected=lambda: 139.0,
        measured=lambda: _page(course="free", distance_km=384_400.0, aim_km=200.0).flight.home_h,
        # The source's own spread, an hour either way.
        tolerance=1 / 139,
        sources=(_SCHWANIGER,),
        setting=_setting(course="free", distance_km=384_400.0, aim_km=200.0),
    ),
    Case(
        key="start_speed",
        unit="km/s",
        # 10.832 km/s at 6716 km from the centre are 10.966 km/s at 6555 km.
        expected=_start_speed,
        measured=lambda: _page().launch_km_s,
        # Its true height over the flattened Earth and its slanted path differ a little: 10 km are 9 m/s.
        tolerance=1e-3,
        sources=(_START, _VIS_VIVA),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="rescue",
        unit="m/s",
        # 37.8 ft/s = 11.52 m/s.
        expected=lambda: 37.8 * _FT * 1000,
        measured=_needed,
        # The real push turned the way out of the plane, too, and led closer round the Moon.
        tolerance=0.06,
        sources=(_PUSH, _PUSH_TABLE),
        setting=_setting(),
    ),
    Case(
        key="coast_home",
        unit="h",
        # 152 h less the 2.70 h to the end of the burn: 149.3 h.
        expected=lambda: 152 - _BURNT_H,
        measured=lambda: _page(push_m_s=_PUSH_M_S).flight.home_h,
        # A round orbit and a wider way round the Moon: the model is five hours late.
        tolerance=0.05,
        sources=(_PUSH, _START),
        setting=_setting(push_m_s=_PUSH_M_S),
    ),
    Case(
        key="air_speed",
        unit="km/s",
        # 36,210.6 ft/s = 11.037 km/s.
        expected=lambda: 36_210.6 * _FT,
        measured=_speed_at_air,
        # The real ship had been pushed on once more behind the Moon, by 262 m/s.
        tolerance=5e-3,
        sources=(_AIR,),
        setting=_setting(push_m_s=_PUSH_M_S),
    ),
    Case(
        key="no_moon",
        unit="h",
        # a = 269,200 km, T = 386.1 h: 16 days.
        expected=_alone_h,
        measured=lambda: _page().without_moon_h,
        # The same two formulas by another hand; the start is level at 6555 km to within a rounding.
        tolerance=1e-6,
        sources=(_VIS_VIVA, _KEPLER),
        derived=True,
        setting=_setting(),
    ),
)
