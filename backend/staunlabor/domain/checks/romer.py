"""The moon that comes late, checked: the lateness when the earth is furthest from
Jupiter, against Wikipedia's 8 minutes 19 seconds from the sun to the earth; the speed
that Rømer's 22 minutes give with today's orbit, against Wikipedia's 226,663 km/s; the time
between two eclipses a week after an opposition, against Rømer's own four rounds of March
1672; the ten minutes foretold for 16 November 1676; and, derived, the time from one
passage through the shadow to the next and the lateness when Jupiter stands at a right
angle to the sun.

The task's references hold: Wikipedia's articles and Bobis and Lequeux (2008), read in full
at the ADS. Rømer's report of December 1676 and his list of observations were not read, only
what these two and Huygens's treatise say of them. Two things did not hold. The
quarter of an hour that Wikipedia lets the light add up to in spring 1672 is, in this
model, under three minutes of light; the rest is an error of the first readings or what the
model leaves out, so no case uses it. And the ten minutes of November 1676 agree with
today's speed, not with Rømer's own 22 minutes, which would here give almost 15.

There is no route: what is measured is the engine's :func:`figures`, which the browser port
(``simulate/romer.ts``) is held to.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import roemer_light as engine

_URL = "https://en.wikipedia.org/wiki/R%C3%B8mer%27s_determination_of_the_speed_of_light"
_LIGHT = "https://en.wikipedia.org/wiki/Speed_of_light"
_JUPITER = "https://en.wikipedia.org/wiki/Jupiter"
_CITE = "Wikipedia, “Rømer's determination of the speed of light”"

_MODERN = Source(
    cite="Wikipedia, “Speed of light”, §First measurement attempts",
    url=_LIGHT,
    quote="gave a value of “seven or eight minutes” for the time taken for light to travel from the Sun to the Earth "
    "(the modern value is 8 minutes 19 seconds)",
)
_CLAIM = Source(
    cite=_CITE,
    url=_URL,
    quote="Rømer estimated that light would take about 22 minutes to travel a distance equal to the diameter of Earth's "
    "orbit around the Sun. Using modern orbits, this would imply a speed of light of 226,663 kilometres per second, "
    "24.4% lower than the true value of 299,792 km/s.",
)
_AU = Source(
    cite="Wikipedia, “Astronomical unit”",
    url="https://en.wikipedia.org/wiki/Astronomical_unit",
    quote="The astronomical unit (symbol: au or AU) is a unit of length defined as 149597870700 metres",
)
_MARCH = Source(
    cite=f"{_CITE}, §Cumulative effect",
    url=_URL,
    quote="Jupiter was in opposition on 2 March 1672: the first observations of emergences were on 7 March (at 07:58:25) "
    "and 14 March (at 09:52:30). Between the two observations, Io had completed four orbits of Jupiter, giving an "
    "orbital period of 42 hours 28 minutes 31¼ seconds.",
)
_ERROR = Source(
    cite=f"{_CITE}, §Cumulative effect",
    url=_URL,
    quote="The only alternative explanation was that the observations on 7 and 14 March were wrong by two minutes.",
)
_NOVEMBER = Source(
    cite="L. Bobis, J. Lequeux, “Cassini, Rømer and the velocity of light”, Journal of Astronomical History and "
    "Heritage 11 (2008) 97–105, §3 (after J.-B. Du Hamel, 1698)",
    url="https://articles.adsabs.harvard.edu/pdf/2008JAHH...11...97B",
    quote="For example, the emersion of the first satellite on 16 November occurs about 10 minutes later than according "
    "to the calculation based on emersions observed immediately after the opposition of Jupiter.",
)
_AUGUST = Source(
    cite=f"{_CITE}, §Prediction",
    url=_URL,
    quote="The opposition of Jupiter to the Sun occurred on or around 8 July 1676. Rømer's aide-mémoire lists two "
    "observation of emergences of Io after this opposition but before Cassini's announcement: on 7 August at 09:44:50 "
    "and on 14 August at 11:45:55.",
)
_IO = Source(
    cite="Wikipedia, “Io (moon)”, infobox",
    url="https://en.wikipedia.org/wiki/Io_(moon)",
    quote="period = 1.769 d (42.459 h)",
)
_YEAR = Source(
    cite="Wikipedia, “Jupiter”, infobox",
    url=_JUPITER,
    quote="semimajor = 778.479e6 km … period = 11.862 yr, 4,332.59 days … synodic_period = 398.88 days",
)
_SYNODIC = Source(
    cite="Wikipedia, “Orbital period”, §Synodic period",
    url="https://en.wikipedia.org/wiki/Orbital_period",
    quote="If the orbital periods of the two bodies around the third are called T1 and T2, so that T1 < T2, their "
    "synodic period is given by: 1/Tsyn = 1/T1 − 1/T2",
)
_QUADRATURE = Source(
    cite=f"{_CITE}, §Order of magnitude",
    url=_URL,
    quote="The point L on the diagram represents the second quadrature of Jupiter, when the angle between Jupiter and "
    "the Sun (as seen from Earth) is 90°.",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_R = 149_597_870_700.0
_A = 778.479e9
_C = 299_792_458.0
_S = 398.88
#: The days: the earth furthest from Jupiter; halfway between 7 and 14 March 1672, 5 and 12 days after the
#: opposition; 14 August and 16 November 1676, 37 and 131 days after 8 July; the right angle at the earth,
#: where ``cos φ = R/a``.
_FAR = _S / 2
_SPRING = 8.5
_AUGUST_DAY, _NOVEMBER_DAY = 37.0, 131.0
_RIGHT_ANGLE = _S * math.acos(_R / _A) / (2 * math.pi)


def _seen(day: float, minutes: float = 0.0) -> engine.RoemerFigures:
    return engine.figures(engine.Setup(day, minutes))


def _setting(day: float, minutes: float = 0.0) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {"day": day, "minutes": minutes}


CASES: tuple[Case, ...] = (
    Case(
        key="crossing",
        unit="s",
        # Twice 8 min 19 s: 998 s, 16.6 min.
        expected=lambda: 2 * (8 * 60 + 19.0),
        measured=lambda: _seen(_FAR).late_s,
        # The source rounds to a second, half a second in 499.
        tolerance=1e-3,
        sources=(_MODERN,),
        setting=_setting(_FAR),
    ),
    Case(
        key="roemer",
        unit="m/s",
        # 2 · 149,597,870.7 km in 1320 s: 226,663 km/s.
        expected=lambda: 226_663e3,
        measured=lambda: _seen(120.0, 22.0).speed_m_s or 0.0,
        # The source rounds to a kilometre a second.
        tolerance=1e-5,
        sources=(_CLAIM, _AU),
        setting=_setting(120.0, 22.0),
    ),
    Case(
        key="march",
        unit="h",
        # 42 h 28 min 31¼ s, seen; the page says 42 h 28 min 37 s for the middle of that week.
        expected=lambda: 42 + 28 / 60 + 31.25 / 3600,
        measured=lambda: _seen(_SPRING).seen_h,
        # The two minutes the source grants the readings, over four rounds: 30 s in 152,911 s.
        tolerance=2e-4,
        sources=(_MARCH, _ERROR),
        setting=_setting(_SPRING),
    ),
    Case(
        key="november",
        unit="s",
        expected=lambda: 10 * 60.0,
        measured=lambda: _seen(_NOVEMBER_DAY).late_s - _seen(_AUGUST_DAY).late_s,
        # "About 10 minutes", from an opposition the source dates "on or around" 8 July, on circular orbits.
        tolerance=0.15,
        sources=(_NOVEMBER, _AUGUST),
        setting=_setting(_NOVEMBER_DAY),
    ),
    Case(
        key="shadow",
        unit="h",
        # Io's round and Jupiter's year in the synodic formula: 42.4763 h.
        expected=lambda: 1 / (1 / 42.459 - 1 / (24 * 4332.59)),
        measured=lambda: _seen(0.0).interval_h,
        # The same formula by another hand.
        tolerance=1e-9,
        sources=(_IO, _YEAR, _SYNODIC),
        derived=True,
        setting=_setting(0.0),
    ),
    Case(
        key="quadrature",
        unit="s",
        # Pythagoras with the right angle at the earth: (√(a² − R²) − (a − R))/c = 450.6 s.
        expected=lambda: (math.sqrt(_A**2 - _R**2) - (_A - _R)) / _C,
        measured=lambda: _seen(_RIGHT_ANGLE).late_s,
        # Exact but for rounding.
        tolerance=1e-9,
        sources=(_QUADRATURE, _YEAR, _AU),
        derived=True,
        setting=_setting(_RIGHT_ANGLE),
    ),
)
