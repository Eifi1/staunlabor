"""The discus against the wind, checked: the best throw with the wind behind and in still air against two three-dimensional
models' own; the tail wind that carries least and the tilt of the best throw as a review of the literature gives them; the
stream past the disc and the parabola without air, worked out again.

C. Frohlich's 8.2 m between a head wind and a tail wind of 10 m/s is **not** a case: the best throws here differ by 13.4 m. His
paper itself was not read (only its abstract, at Crossref), so why is open; the page gives both figures.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import discus_flight as engine

_REVIEW = "A. V. Maheras, “Basic Aerodynamics and Flight Characteristics in Discus Throwing”, Techniques (2016)"
_REVIEW_URL = (
    "https://coachesinsider.com/track-x-country/"
    "long-distance-basic-aerodynamics-and-flight-characteristics-in-discus-throwing-article/"
)

_TAIL = Source(
    cite="F. Hildebrand, A. Schüler, J. Waldmann, “Optimization of Discus Flight”, ISBS Conference (2009), results, figure 1",
    url="https://ojs.ub.uni-konstanz.de/cpa/article/view/3294/3095",
    quote="It turns out that optimal wind is head wind from the right (northeast); tail wind is worst. The maximal range in "
    "these cases differs by 10 m (r1=74.60 m and r2= 65.30 m).",
)
_STILL = Source(
    cite=f"{_REVIEW}, citing M. Hubbard and K. B. Cheng (2007)",
    url=_REVIEW_URL,
    quote="Hubbard & Cheng (2007) reported a maximum range of 69.39 meters with a men's discus released at windless "
    "conditions with a release speed of 25 m/sec.",
)
_WORST = Source(
    cite=f"{_REVIEW}, citing C. Frohlich (1981)",
    url=_REVIEW_URL,
    quote="The worst possible conditions to obtain long throws is to throw in a tail wind of 7.5 m/sec.",
)
_TILT = Source(
    cite=f"{_REVIEW}, release angle",
    url=_REVIEW_URL,
    quote="Results from optimization studies that assumed a 0° angle of tilt, indicate that for elite throwers the discus "
    "should be thrown at release angles between 35-37°, inclination angles of 26-27°, and attack angles between -9 and -10°.",
)
_STREAM = Source(
    cite="F. Hildebrand, “Modelling of Discus-Flight”, ISBS Symposium (2001), methods",
    url="https://ojs.ub.uni-konstanz.de/cpa/article/view/3932/3649",
    quote="Excepting gravitation the required forces FW (aerodynamic drag) and FA (lift) are expressed as follows, if w "
    "describes the vector of incoming flow including wind",
)
_FALL = Source(
    cite="Wikipedia, “Projectile motion”, §Time of flight or total time of the whole journey",
    url="https://en.wikipedia.org/wiki/Projectile_motion",
    quote="If the starting point is at height y0 with respect to the point of impact, the time of flight is: t = d/(v cos θ) = "
    "(v sin θ + √((v sin θ)² + 2gy0))/g",
)

_SPEED = 25.0


def _setting(wind: float, release: float, tilt: float) -> dict[str, float | str]:
    return {"wind_m_s": wind, "speed_m_s": _SPEED, "release_deg": release, "tilt_deg": tilt}


def _stream_m_s() -> float:
    """25 m/s at 35° and 5 m/s of wind from ahead, added along the ground."""
    along = _SPEED * math.cos(math.radians(35)) + 5
    up = _SPEED * math.sin(math.radians(35))
    return math.sqrt(along**2 + up**2)


def _parabola_m() -> float:
    """From 1.6 m up, 25 m/s at 35°: the time to the ground times the speed ahead."""
    up = _SPEED * math.sin(math.radians(35))
    return _SPEED * math.cos(math.radians(35)) * (up + math.sqrt(up**2 + 2 * 9.81 * 1.6)) / 9.81


def _worst_wind() -> float:
    """The tail wind in which even the best throw goes least far, among the chart's whole metres a second."""
    best = engine.best_by_wind(_SPEED)
    return -min(zip(engine.winds(), best, strict=True), key=lambda pair: pair[1].range_m)[0]


CASES: tuple[Case, ...] = (
    Case(
        key="tail",
        unit="m",
        expected=lambda: 65.3,
        measured=lambda: engine.best_throw(_SPEED, -5.0).range_m,
        # Another model, in three dimensions and with other coefficients: that they lie this close is partly luck.
        tolerance=0.02,
        sources=(_TAIL,),
        setting=_setting(-5, 42, 33),
    ),
    Case(
        key="still",
        unit="m",
        expected=lambda: 69.39,
        measured=lambda: engine.best_throw(_SPEED, 0.0).range_m,
        # Theirs leaves the hand tilted to the side and rolls upright on its way; this page's cannot.
        tolerance=0.04,
        sources=(_STILL,),
        setting=_setting(0, 38, 26),
    ),
    Case(
        key="worst",
        unit="m/s",
        expected=lambda: 7.5,
        measured=_worst_wind,
        # The chart's winds are whole metres a second; at 7 and at 8 the range is the same to a millimetre.
        tolerance=0.07,
        sources=(_WORST,),
        setting=_setting(-7, 43, 37),
    ),
    Case(
        key="tilt",
        unit="°",
        expected=lambda: 26.5,
        measured=lambda: engine.best_throw(_SPEED, 0.0).tilt_deg,
        # The source gives 26° to 27°, the page whole degrees.
        tolerance=0.02,
        sources=(_TILT,),
        setting=_setting(0, 38, 26),
    ),
    Case(
        key="stream",
        unit="m/s",
        # 20.48 + 5 along, 14.34 up: 29.24 m/s.
        expected=_stream_m_s,
        measured=lambda: engine.figures(engine.Throw()).airspeed_m_s,
        # The same sum by another hand.
        tolerance=1e-9,
        sources=(_STREAM,),
        derived=True,
        setting=_setting(5, 35, 25),
    ),
    Case(
        key="parabola",
        unit="m",
        # 20.48 m/s ahead for 3.03 s: 62.07 m.
        expected=_parabola_m,
        measured=lambda: engine.figures(engine.Throw()).vacuum_m,
        # The same formula by another hand.
        tolerance=1e-9,
        sources=(_FALL,),
        derived=True,
        setting=_setting(5, 35, 25),
    ),
)
