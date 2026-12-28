"""The jump off a small world, checked: the escape speeds of the Earth and of Deimos; John Young's jump on the Moon, timed from the
television picture; the asteroid of a textbook problem; and the height and the time of the page's jump on Deimos.

Nobody has jumped off an asteroid, so the one real jump here is Young's. His 1.17 m/s was itself reckoned from the 1.45 s in the air; the
case tests that the Moon's size and density give the same back. The textbook's own answer to its problem was not found printed, only the
way to it, so that case is derived.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import escape_velocity as engine

_ESCAPE_URL = "https://en.wikipedia.org/wiki/Escape_velocity"
_RADIAL_URL = "https://en.wikipedia.org/wiki/Radial_trajectory"

_TABLE = Source(
    cite="Wikipedia, “Escape velocity”, List of escape velocities",
    url=_ESCAPE_URL,
    quote="On Earth | Earth's gravity | 11.186",
)
_EARTH = Source(
    cite="Wikipedia, “Earth”, infobox",
    url="https://en.wikipedia.org/wiki/Earth",
    quote="Mean radius 6371.0 km; Mean density 5513 kg/m³",
)
_DEIMOS = Source(
    cite="Wikipedia, “Deimos (moon)”, infobox",
    url="https://en.wikipedia.org/wiki/Deimos_(moon)",
    quote="Mean radius 6.27±0.07 km; Mean density 1.395±0.048 g/cm³ (calculated); Escape velocity 5.556 m/s (20 km/h)",
)
_YOUNG = Source(
    cite="Apollo Lunar Surface Journal, Apollo 16, 120:25:42, as quoted by Lunar Pioneer, “Forty years ago, a ‘big ole Navy salute’”",
    url="https://lunarnetworks.blogspot.com/2012/04/forty-years-ago-big-ol-navy-salute.html",
    quote="He is off the ground about 1.45 seconds which, in the lunar gravity field, means that he launched himself at a velocity of "
    "about 1.17 m/s and reached a maximum height of 0.42 m.",
)
_MOON = Source(
    cite="Wikipedia, “Moon”, infobox",
    url="https://en.wikipedia.org/wiki/Moon",
    quote="Mean radius 1737.1513 km; Mean density 3.344 g/cm³",
)
_KNIGHT = Source(
    cite="R. Knight, Physics for Scientists and Engineers, 5th edition, chapter 13, problem 45, as set on Pearson+",
    url="https://www.pearson.com/channels//physics/asset/2adb61fe/suppose-that-on-earth-you-can-jump-straight-up-a-distance-of-45-cm-asteroids-are",
    quote="Suppose that on earth you can jump straight up a distance of 45 cm. Asteroids are made of material with mass density 2800 "
    "kg/m³. What is the maximum diameter of a spherical asteroid from which you could escape by jumping?",
)
_DENSITY = Source(
    cite="Wikipedia, “Escape velocity”, From the surface of a body",
    url=_ESCAPE_URL,
    quote="the escape velocity vₑ from the surface is proportional to the radius, assuming constant density, and proportional to the square "
    "root of the average density ρ: vₑ = K r √ρ, where K = √(8/3 π G) ≈ 2.364 × 10⁻⁵ m^1.5·kg^−0.5·s^−1.",
)
_FURTHEST = Source(
    cite="Wikipedia, “Radial trajectory”, Classification",
    url=_RADIAL_URL,
    quote="w = 1/x − v²/(2μ) … For elliptic trajectories, w is positive. It is the inverse of the apoapsis distance (maximum distance).",
)
_KEPLER = Source(
    cite="Wikipedia, “Radial trajectory”, Time as a function of distance, Elliptic trajectory",
    url=_RADIAL_URL,
    quote="t(x, w) = (arcsin(√(w x)) − √(w x (1 − w x))) / √(2μ w³) where t is the time from or until the time at which the two masses, if "
    "they were point masses, would coincide, and x is the separation.",
)

#: By hand, not from the engine.
_G0 = 9.80665
_NEWTON = 6.6743e-11
_PAGE = engine.Leap()
_ON_EARTH = engine.Leap(12_742_000.0, 5513.0)
#: 1.17 m/s off the ground: on Earth that lifts a body by 1.17²/(2·9.80665) = 0.0698 m.
_SALUTE = engine.Leap(3_474_302.6, 3344.0, 1.17**2 / (2 * _G0))
_TEXTBOOK = engine.Leap(4000.0, 2800.0, 0.45)

_R = 6270.0
_MU = 4 / 3 * math.pi * _NEWTON * 1395 * _R**3
_W = 1 / _R - 2 * _G0 * 0.45 / (2 * _MU)


def _back() -> float:
    """Twice the way from the ground to the top, by the source's formula: at the top ``w·x`` is one."""
    ground = math.asin(math.sqrt(_W * _R)) - math.sqrt(_W * _R * (1 - _W * _R))
    return 2 * (math.pi / 2 - ground) / math.sqrt(2 * _MU * _W**3)


def _landed() -> float:
    """When the page's jumper stands on the ground again, found between half an hour and two hours in the way it moves on the page."""
    early, late = 1800.0, 7200.0
    for _ in range(50):
        middle = (early + late) / 2
        if engine.height_m(_PAGE, middle) > 0:
            early = middle
        else:
            late = middle
    return late


def _setting(leap: engine.Leap) -> dict[str, float | str]:
    return {"diameter_m": leap.diameter_m, "density": leap.density, "jump_m": leap.jump_m}


CASES: tuple[Case, ...] = (
    Case(
        key="earth",
        unit="m/s",
        expected=lambda: 11_186.0,
        measured=lambda: engine.figures(_ON_EARTH).escape_m_s,
        tolerance=1e-4,
        sources=(_TABLE, _EARTH),
        setting=_setting(_ON_EARTH),
    ),
    Case(
        key="deimos",
        unit="m/s",
        expected=lambda: 5.556,
        measured=lambda: engine.figures(_PAGE).escape_m_s,
        # The source's speed is older than its size and density, which are uncertain by one and by three per cent.
        tolerance=0.005,
        sources=(_DEIMOS,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="salute",
        unit="s",
        expected=lambda: 1.45,
        measured=lambda: engine.figures(_SALUTE).air_s or 0.0,
        # Both of the source's numbers are rounded to a hundredth.
        tolerance=0.01,
        sources=(_YOUNG, _MOON),
        setting=_setting(_SALUTE),
    ),
    Case(
        key="textbook",
        unit="m",
        # 2 · 2.971 / (2.3646·10⁻⁵ · √2800) = 4749 m.
        expected=lambda: 2 * math.sqrt(2 * _G0 * 0.45) / math.sqrt(8 / 3 * math.pi * _NEWTON * 2800),
        measured=lambda: engine.figures(_TEXTBOOK).widest_m,
        tolerance=1e-9,
        sources=(_KNIGHT, _DENSITY),
        derived=True,
        setting=_setting(_TEXTBOOK),
    ),
    Case(
        key="top",
        unit="m",
        # The furthest distance from the middle is 1/w, 8804 m; less the radius, 2534 m.
        expected=lambda: 1 / _W - _R,
        measured=lambda: engine.height_m(_PAGE, _back() / 2),
        tolerance=1e-9,
        sources=(_FURTHEST,),
        derived=True,
        setting=_setting(_PAGE),
    ),
    Case(
        key="back",
        unit="s",
        # 3840 s, 64 minutes.
        expected=_back,
        measured=_landed,
        tolerance=1e-9,
        sources=(_KEPLER,),
        derived=True,
        setting=_setting(_PAGE),
    ),
)
