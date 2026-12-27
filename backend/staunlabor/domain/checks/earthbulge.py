"""The flattened ball's checks: Clairaut's two answers for the Earth, Maclaurin's formula at its fastest and where the
ball would rather stretch, the weight at pole and equator, and the share in Saturn's middle.

The expected values are worked out here from the sources' own formulas and figures, not by the engine's functions."""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import earth_bulge as engine

_TODHUNTER = "https://archive.org/details/cu31924007369162"
_CITE_TODHUNTER = (
    "I. Todhunter, A History of the Mathematical Theories of Attraction and the Figure of the Earth (London 1873), "
    "vol. I, art. 297"
)
_MACLAURIN = "https://en.wikipedia.org/wiki/Maclaurin_spheroid"

_CENTRE = Source(
    cite=_CITE_TODHUNTER,
    url=_TODHUNTER,
    quote="The Cartesians, according to Clairaut, enlightened by Newton held that all bodies were attracted to the "
    "centre of the Earth by a force which varied inversely as the square of the distance; from this Clairaut infers "
    "that the ratio of the axes of the Earth would be that of 576 to 577",
)
_EVEN = Source(
    cite=_CITE_TODHUNTER,
    url=_TODHUNTER,
    quote="Clairaut states the result which is demonstrated in the work, that considering the earth a homogeneous "
    "fluid in relative equilibrium the ratio of the axes will be that of 230 to 231",
)
_FORMULA = Source(
    cite="Wikipedia, “Maclaurin spheroid”, §Maclaurin formula",
    url=_MACLAURIN,
    quote="Ω²/(πGρ) = 2√(1 − e²)/e³ · (3 − 2e²) sin⁻¹e − 6/e² · (1 − e²), e² = 1 − c²/a²",
)
_FASTEST = Source(
    cite="Wikipedia, “Maclaurin spheroid”, §Maclaurin formula",
    url=_MACLAURIN,
    quote="The maximum angular velocity occurs at eccentricity e = 0.92996 and its value is Ω²/(πGρ) = 0.449331, so "
    "that above this speed, no equilibrium figures exist.",
)
_STRETCH = Source(
    cite="Wikipedia, “Maclaurin spheroid”, §Stability",
    url=_MACLAURIN,
    quote="For a Maclaurin spheroid of eccentricity greater than 0.812670, a Jacobi ellipsoid of the same angular "
    "momentum has lower total energy.",
)
_EARTH = Source(
    cite="NASA, Earth Fact Sheet (NSSDCA), Bulk parameters and Orbital parameters",
    url="https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html",
    quote="Volumetric mean radius (km) 6371.000 … Mean density (kg/m3) 5513 … Sidereal rotation period (hrs) 23.9345",
)
_WGS = Source(
    cite="Wikipedia, “Equatorial bulge”, §On Earth",
    url="https://en.wikipedia.org/wiki/Equatorial_bulge",
    quote="a difference of 21.3846858 km between the radii or 42.7693716 km between the diameters, and a relative "
    "flattening of 1/298.257223563",
)
_WEIGHT = Source(
    cite="Wikipedia, “Equatorial bulge”, §Effect on gravitational acceleration",
    url="https://en.wikipedia.org/wiki/Equatorial_bulge",
    quote="At the equator, the effective gravitational acceleration is 9.7805 m/s². … At the poles, the gravitational "
    "acceleration is 9.8322 m/s².",
)
_SATURN = Source(
    cite="NASA, Saturn Fact Sheet (NSSDCA), Bulk parameters and Orbital parameters",
    url="https://nssdc.gsfc.nasa.gov/planetary/factsheet/saturnfact.html",
    quote="Volumetric mean radius (km) 58,232 … Ellipticity (Flattening) 0.09796 … Mean density (kg/m3) 687 … "
    "Sidereal rotation period (hrs) 10.656",
)

#: The sources' figures, written out again, not taken from the engine.
_G = 6.6743e-11
_EARTH_BALL = {"radius_km": 6371.0, "density": 5513.0, "day_h": 23.9345}
_SATURN_BALL = {"radius_km": 58_232.0, "density": 687.0, "day_h": 10.656}


def _maclaurin(e2: float) -> float:
    """The source's formula at the square of the eccentricity."""
    e = math.sqrt(e2)
    return 2 * math.sqrt(1 - e2) / e**3 * (3 - 2 * e2) * math.asin(e) - 6 / e2 * (1 - e2)


def _day_h(ratio: float, density: float) -> float:
    """The day at which ``Ω²/(πGρ)`` is ``ratio``."""
    return 2 * math.pi / math.sqrt(ratio * math.pi * _G * density) / 3600


def _share(flattening: float, density: float, day_h: float) -> float:
    """Where between the even ball's ``Ω²`` and the middle point's, ``πGρ·8f/3``, the turning measured lies."""
    ratio = (2 * math.pi / (day_h * 3600)) ** 2 / (math.pi * _G * density)
    even, middle = _maclaurin(flattening * (2 - flattening)), 8 * flattening / 3
    return (ratio - even) / (middle - even)


_EARTH_SHARE = _share(1 / 298.257223563, 5513.0, 23.9345)
_STRETCH_DAY = _day_h(_maclaurin(0.812670**2), 5513.0)


def _shown(ball: dict[str, float], core: float = 0.0, **change: float) -> engine.BulgeFigures:
    return engine.figures(engine.Ball(**{**ball, "core": core, **change}))


def _setting(ball: dict[str, float], core: float = 0.0, **change: float) -> dict[str, float | str]:
    return {**ball, "core": core, **change}


CASES: tuple[Case, ...] = (
    Case(
        key="even",
        unit="",
        # 1/231 = 0.004329; the page 1/231.67 = 0.004317.
        expected=lambda: 1 / 231,
        measured=lambda: _shown(_EARTH_BALL).flattening,
        # The source's axes are whole numbers: 230 to 231 stands for 1/230.5 to 1/231.5, and Clairaut's Earth was not weighed.
        tolerance=0.005,
        sources=(_EVEN, _EARTH),
        setting=_setting(_EARTH_BALL),
    ),
    Case(
        key="centre",
        unit="",
        # 1/577 = 0.001733; the page 1/579.7 = 0.001725.
        expected=lambda: 1 / 577,
        measured=lambda: _shown(_EARTH_BALL, 1.0).flattening,
        # 1/577 is half of some 1/288, the push outwards over the weight; today's figures give 1/290 here.
        tolerance=0.01,
        sources=(_CENTRE, _EARTH),
        setting=_setting(_EARTH_BALL, 1.0),
    ),
    Case(
        key="fastest",
        unit="h",
        # 2π/√(0.449331·π·G·5513) = 8718 s = 2.4217 h.
        expected=lambda: _day_h(0.449331, 5513.0),
        measured=lambda: _shown(_EARTH_BALL, day_h=2.5).limit_day_h,
        # The source's six digits, halved by the root.
        tolerance=2e-6,
        sources=(_FASTEST, _EARTH),
        setting=_setting(_EARTH_BALL, day_h=2.5),
    ),
    Case(
        key="stretch",
        unit="",
        # e = 0.812670: 1 − √(1 − e²) = 0.41728, at the day Maclaurin's formula gives there.
        expected=lambda: 1 - math.sqrt(1 - 0.812670**2),
        measured=lambda: _shown(_EARTH_BALL, day_h=_STRETCH_DAY).flattening,
        # The formula turned round by bisection.
        tolerance=1e-9,
        sources=(_FORMULA, _STRETCH, _EARTH),
        setting=_setting(_EARTH_BALL, day_h=_STRETCH_DAY),
    ),
    Case(
        key="weight",
        unit="",
        # 1 − 9.7805/9.8322 = 0.00526; the page 0.00528.
        expected=lambda: 1 - 9.7805 / 9.8322,
        measured=lambda: _shown(_EARTH_BALL, _EARTH_SHARE).lighter,
        # The source's fourth decimals: 0.0002 m/s² are 0.4 % of the difference. Not the Earth's layers: for a small bulge
        # the difference follows from flattening and spin alone (Clairaut's theorem), so it does not test the middle.
        tolerance=0.01,
        sources=(_WEIGHT, _WGS, _EARTH),
        setting=_setting(_EARTH_BALL, _EARTH_SHARE),
    ),
    Case(
        key="saturn",
        unit="",
        # Ω²/(πGρ) = 0.18623 lies between 0.1020 (even) and 0.2612 (all in the middle): 0.529 of the way.
        expected=lambda: _share(0.09796, 687.0, 10.656),
        measured=lambda: engine.core_for(engine.Ball(**_SATURN_BALL), 0.09796),
        # The same formula by another hand.
        tolerance=1e-9,
        sources=(_FORMULA, _CENTRE, _SATURN),
        derived=True,
        setting=_setting(_SATURN_BALL, _share(0.09796, 687.0, 10.656)),
    ),
)
