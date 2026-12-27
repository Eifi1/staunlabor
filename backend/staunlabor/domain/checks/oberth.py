"""The push deep down, checked: Jupiter's example and the escape speed above the Earth, against Wikipedia's figures; how far
the probe has climbed after two hours, against Barker's equation solved for the angle; what a kilogram gains, against the
energy left over in "Oberth effect"; what the gas loses (derived: the jet cut into small puffs, each reckoned by itself); and
how far the probe fired at the closest point has come by then (derived: Newton's law stepped through the flight).

Blanco and Mungan's paper on the subject (The Physics Teacher 57, 2019) was not read; what the gas has
to do with it is taken from Adams and Richardson of NASA.

The page draws the browser port (``simulate/oberth.ts``), held to this engine by ``simulate/cases``. The expected values are
the sources' formulas worked by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import oberth_effect as engine

_OBERTH = "https://en.wikipedia.org/wiki/Oberth_effect"
_JUPITER = Source(
    cite="Wikipedia, “Oberth effect”, section “Parabolic example”",
    url=_OBERTH,
    quote="So if a spacecraft is on a parabolic flyby of Jupiter with a periapsis velocity of 50 km/s and performs a 5 km/s "
    "burn, it turns out that the final velocity change at great distance is 22.9 km/s, giving a multiplication of the burn "
    "by 4.58 times.",
)
_HOHMANN = Source(
    cite="Wikipedia, “Hohmann transfer orbit” (300 km above the Earth's surface)",
    url="https://en.wikipedia.org/wiki/Hohmann_transfer_orbit",
    quote="This is obtained by adding to the specific kinetic energy the square of the escape velocity (10.93 km/s) from this "
    "height.",
)
_BARKER = Source(
    cite="Wikipedia, “Parabolic trajectory”, section “Barker's equation”",
    url="https://en.wikipedia.org/wiki/Parabolic_trajectory",
    quote="Unlike Kepler's equation, which is used to solve for true anomalies in elliptical and hyperbolic trajectories, the "
    "true anomaly in Barker's equation can be solved directly for t.",
)
_FACTS = Source(
    cite="NASA NSSDCA, “Jupiter Fact Sheet”, GM, 10⁶ km³/s²: Jupiter, the Earth, their ratio",
    url="https://nssdc.gsfc.nasa.gov/planetary/factsheet/jupiterfact.html",
    quote="126.687 | 0.39860 | 317.83",
)
_KEPT = Source(
    cite="Wikipedia, “Oberth effect”, section “Parabolic example”",
    url=_OBERTH,
    quote="If the vehicle travels at velocity v at the start of a burn that changes the velocity by Δv, then the change in "
    "specific orbital energy (SOE) due to the new orbit is v Δv + ½(Δv)².",
)
_GAS = Source(
    cite="R. B. Adams and G. A. Richardson, “Using the Two-Burn Escape Maneuver for Fast Transfers in the Solar System and "
    "Beyond”, NASA Marshall Space Flight Center, 2010",
    url="https://ntrs.nasa.gov/api/citations/20100033146/downloads/20100033146.pdf",
    quote="The additional energy gained by the spacecraft is represented by the additional loss in specific energy by the "
    "propellant expended at the periapse burn.",
)
_JET = Source(
    cite="Wikipedia, “Specific impulse”",
    url="https://en.wikipedia.org/wiki/Specific_impulse",
    quote="An example of a specific impulse measured in time is 453 seconds, which is equivalent to an effective exhaust "
    "velocity of 4.440 km/s",
)
_PULL = Source(
    cite="R. B. Adams and G. A. Richardson, “Using the Two-Burn Escape Maneuver …”, NASA, 2010, before equation 1",
    url="https://ntrs.nasa.gov/api/citations/20100033146/downloads/20100033146.pdf",
    quote="From the above equation the gravitational force is a function of the inverse square of this radius vector.",
)

#: The sources' numbers, written out again by hand, not taken from the engine: the Earth's GM, km³/s², its radius and the
#: closest distance, km.
_GM = 398_600.4418
_RADIUS = 6378.1
_CLOSEST = 6678.1


def _setting(planet: str, wait_min: float, push_km_s: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {"planet": planet, "wait_min": wait_min, "push_km_s": push_km_s}


def _figures(planet: str, wait_min: float, push_km_s: float) -> engine.OberthFigures:
    return engine.figures(engine.Setup(planet, wait_min, push_km_s))


def _climbed() -> float:
    """The article's A, B and ν = 2·arctan(B − 1/B) for two hours, then r = 2q/(1 + cos ν): 6.23 radii."""
    a = 1.5 * math.sqrt(_GM / (2 * _CLOSEST**3)) * 7200
    b = math.cbrt(a + math.sqrt(a * a + 1))
    angle = 2 * math.atan(b - 1 / b)
    return 2 * _CLOSEST / (1 + math.cos(angle)) / _RADIUS


def _puffs() -> float:
    """Twenty thousand puffs from the closest point on: each leaves 4.44 km/s slower than the probe is just then, and had
    the probe's first speed before. Their gain, for a kilogram that is left at the end: −24.9 MJ."""
    first, jet, count = math.sqrt(2 * _GM / _CLOSEST), 4.44, 20_000
    total = 0.0
    for i in range(count):
        gained = 2.7 * (i + 0.5) / count
        # What still flies then, kg, and the puff: dm = m·dv/u.
        flying = math.exp((2.7 - gained) / jet)
        puff = flying * (2.7 / count) / jet
        total += puff * ((first + gained - jet) ** 2 - first**2) / 2
    return total


def _stepped() -> float:
    """Newton's law stepped through two hours by Runge and Kutta, from the closest point, 2.7 km/s faster than the fall."""
    steps = 20_000
    h = 7200 / steps
    state = (_CLOSEST, 0.0, 0.0, math.sqrt(2 * _GM / _CLOSEST) + 2.7)

    def rate(s: tuple[float, ...]) -> tuple[float, ...]:
        cubed = math.hypot(s[0], s[1]) ** 3
        return s[2], s[3], -_GM * s[0] / cubed, -_GM * s[1] / cubed

    def moved(s: tuple[float, ...], k: tuple[float, ...], by: float) -> tuple[float, ...]:
        return tuple(a + by * b for a, b in zip(s, k, strict=True))

    for _ in range(steps):
        one = rate(state)
        two = rate(moved(state, one, h / 2))
        three = rate(moved(state, two, h / 2))
        four = rate(moved(state, three, h))
        slope = tuple((a + 2 * b + 2 * c + d) / 6 for a, b, c, d in zip(one, two, three, four, strict=True))
        state = moved(state, slope, h)
    return math.hypot(state[0], state[1]) / _RADIUS


CASES: tuple[Case, ...] = (
    Case(
        key="jupiter",
        unit="km/s",
        expected=lambda: 22.9,
        measured=lambda: _figures("jupiter", 0.0, 5.0).deep.far_km_s,
        # The source gives three figures.
        tolerance=0.002,
        sources=(_JUPITER, _FACTS),
        setting=_setting("jupiter", 0.0, 5.0),
    ),
    Case(
        key="escape",
        unit="km/s",
        expected=lambda: 10.93,
        measured=lambda: _figures("earth", 0.0, 2.7).deep.speed_km_s,
        # The source gives four figures.
        tolerance=0.0005,
        sources=(_HOHMANN,),
        setting=_setting("earth", 0.0, 2.7),
    ),
    Case(
        key="climbed",
        unit="R",
        expected=_climbed,
        measured=lambda: _figures("earth", 120.0, 2.7).burn_radii,
        tolerance=1e-9,
        sources=(_BARKER,),
        setting=_setting("earth", 120.0, 2.7),
    ),
    Case(
        key="gain",
        unit="MJ/kg",
        # 10.93 · 2.7 + ½ · 2.7².
        expected=lambda: 10.93 * 2.7 + 2.7**2 / 2,
        measured=lambda: _figures("earth", 0.0, 2.7).deep.probe_mj,
        # The escape speed as the source rounds it.
        tolerance=0.0005,
        sources=(_KEPT, _HOHMANN),
        setting=_setting("earth", 0.0, 2.7),
    ),
    Case(
        key="gas",
        unit="MJ/kg",
        expected=_puffs,
        measured=lambda: _figures("earth", 0.0, 2.7).deep.gas_mj,
        tolerance=1e-6,
        sources=(_GAS, _JET),
        derived=True,
        setting=_setting("earth", 0.0, 2.7),
    ),
    Case(
        key="ahead",
        unit="R",
        expected=_stepped,
        measured=lambda: _figures("earth", 120.0, 2.7).ahead_radii,
        tolerance=1e-6,
        sources=(_PULL,),
        derived=True,
        setting=_setting("earth", 120.0, 2.7),
    ),
)
