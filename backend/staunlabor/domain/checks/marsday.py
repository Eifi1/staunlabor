"""A day 40 minutes longer, checked: the time at Mars's prime meridian when Spirit landed, against NASA's own worked example; the same
when Curiosity landed, against Wikipedia's 05:53; 73 sols, against its "approximately 73 sols pass for every 75 Earth days"; the
shift's way round the clock, against the "about 5 weeks" of K. Herkenhoff, who worked it; sol 26, when he wrote that the clocks at Gale and
in Pasadena agreed; and the sol, against Mars's turning past the stars and its year (derived).

The task's reference was Wikipedia's article; Mars24's algorithm is its source and was read too. Wikipedia prints two times for
Curiosity's landing that do not fit each other: 14:53 on the rover's clock and 05:53 at the prime meridian, which is 9 h 10 min behind it. The
second is what NASA's formula gives (15:03 on the rover's clock), so that one is taken.

There is no time loop: the page draws the browser port (``simulate/marsday.ts``), held to this engine by ``simulate/cases``.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import mars_time as engine

_WIKI = "https://en.wikipedia.org/wiki/Timekeeping_on_Mars"
_GISS = "https://www.giss.nasa.gov/tools/mars24/help/algorithm.html"
_FORMULA = Source(
    cite="NASA Goddard Institute for Space Studies, “Mars24 Sunclock: Algorithm and Worked Examples”, equation C-2",
    url=_GISS,
    quote="MST = mod24 { 24 h × ( [(JDTT - 2451549.5) / 1.0274912517] + 44796.0 - 0.0009626 ) }",
)
_SPIRIT = Source(
    cite="NASA Goddard Institute for Space Studies, “Mars24 Sunclock: Algorithm and Worked Examples”, the landing of MER-A Spirit",
    url=_GISS,
    quote="A-1 millis 1073137591000 ms … C-2 MST mod24 (1109173.16537 h) = 13.16537 h = 13:09:55",
)
_LANDED = Source(
    cite="Wikipedia, “Timekeeping on Mars”, §Curiosity",
    url=_WIKI,
    quote="the landing occurred around 14:53 LMST (05:53 AMT)",
)
_WHEN = Source(
    cite="Wikipedia, “Curiosity (rover)”",
    url="https://en.wikipedia.org/wiki/Curiosity_(rover)",
    quote="landed on Aeolis Palus inside Gale crater on Mars on August 6, 2012, 05:17:57 UTC",
)
_PACE = Source(
    cite="Wikipedia, “Timekeeping on Mars”, §Time of day",
    url=_WIKI,
    quote="Mars's solar day is only about 2.75% longer than Earth's; approximately 73 sols pass for every 75 Earth days.",
)
_ROUND = Source(
    cite="K. Herkenhoff (USGS), “Sol 12 Update on Curiosity: Mars Time”, NASA Science, 18 August 2012",
    url="https://science.nasa.gov/blog/msl-update-1990/",
    quote="So the start time of the tactical shifts can vary by up to a couple hours from day to day, but overall slips later and "
    "later, cycling through 24 hours on Earth in about 5 weeks.",
)
_ALIKE = Source(
    cite="K. Herkenhoff (USGS), “Sol 26 Update on Curiosity: Mars Time”, NASA Science, 1 September 2012",
    url="https://science.nasa.gov/blog/msl-update-2003/",
    quote='Today "Mars time" at Gale crater is about the same as "Earth time" (PDT). The tactical team\'s workday always starts in the '
    "afternoon at Gale, when the rover sends data to the orbiters as they fly overhead.",
)
_TURNING = Source(
    cite="Wikipedia, “Timekeeping on Mars”, §Time of day",
    url=_WIKI,
    quote="The average length of a Martian sidereal day is 24 h 37 m 22.663 s (88,642.663 seconds based on SI units)",
)
_YEAR = Source(
    cite="Wikipedia, “Timekeeping on Mars”, §Definition of year and seasons",
    url=_WIKI,
    quote="The length of time for Mars to complete one orbit around the Sun in respect to the stars, its sidereal year, is about "
    "686.98 Earth solar days (≈ 1.88 Earth years), or 668.5991 sols.",
)

#: The two landings as Unix time: 2004-01-03 13:46:31 UTC and 2012-08-06 05:17:57 UTC.
_SPIRIT_UNIX = 1_073_137_591.0
_CURIOSITY_UNIX = 1_344_230_277.0


def _setting(sol: float = 26.0, **more: float) -> dict[str, float | str]:
    return {"sol": sol, "shift_h": 16.0, "length_h": 8.0, "zone_h": -7.0, **more}


CASES: tuple[Case, ...] = (
    Case(
        key="spirit",
        unit="h",
        expected=lambda: 13.16537,
        measured=lambda: engine.lander_clock(_SPIRIT_UNIX, engine.LANDERS["prime"]).hour,
        # The source prints five places.
        tolerance=1e-6,
        sources=(_FORMULA, _SPIRIT),
        setting=_setting(unix_s=_SPIRIT_UNIX),
    ),
    Case(
        key="landing",
        unit="h",
        expected=lambda: 5 + 53 / 60,
        measured=lambda: engine.lander_clock(_CURIOSITY_UNIX, engine.LANDERS["prime"]).hour,
        # The source gives the minute: a minute in 5 h 53 min.
        tolerance=0.0029,
        sources=(_LANDED, _WHEN),
        setting=_setting(unix_s=_CURIOSITY_UNIX),
    ),
    Case(
        key="pace",
        unit="d",
        expected=lambda: 75,
        measured=lambda: engine.figures(engine.Setup(sol=73)).days,
        # "Approximately": 75.007.
        tolerance=2e-4,
        sources=(_PACE,),
        setting=_setting(73.0),
    ),
    Case(
        key="round",
        unit="d",
        expected=lambda: 5 * 7,
        measured=lambda: engine.figures(engine.Setup()).turn_days,
        # "About 5 weeks" for 5.3.
        tolerance=0.08,
        sources=(_ROUND,),
        setting=_setting(62.0),
    ),
    Case(
        key="alike",
        unit="h",
        expected=lambda: 0,
        measured=lambda: engine.figures(engine.Setup()).gap_h,
        # "About the same": half an hour. As sol 26 begins, at midnight, the page's clocks are a minute apart, at 16:00 26.
        tolerance=0.5,
        sources=(_ALIKE,),
        setting=_setting(),
    ),
    Case(
        key="sol",
        unit="min",
        expected=lambda: (88_642.663 * (668.5991 + 1) / 668.5991 - 86_400) / 60,
        measured=lambda: engine.figures(engine.Setup()).drift_min,
        # The turning is given to a thousandth of a second.
        tolerance=1e-6,
        sources=(_TURNING, _YEAR),
        setting=_setting(),
        derived=True,
    ),
)
