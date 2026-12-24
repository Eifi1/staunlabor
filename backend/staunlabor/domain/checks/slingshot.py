"""A boost from Jupiter, checked: the closest point of Voyager 2's hyperbola,
against JPL's Horizons system; the angle the path is turned by, against
Wikipedia's formula with the impact parameter; Voyager 2's speed round the Sun a
month before and after, against Horizons; the flight in front of Jupiter that is
turned straight against its motion (derived); and what Jupiter loses to a tonne,
against Wikipedia's "Gravity assist".

The task's references were written from memory. "Some 10⁻²⁵ m/s" for Jupiter's
loss does not hold: Wikipedia has 5·10⁻²⁵ **km/s** for every km/s a tonne gains,
so 5·10⁻²² m/s, and Voyager's flight comes to 6·10⁻²¹ m/s for a tonne. NASA's
pages name no speeds for Voyager 2; they are read from Horizons, whose numbers
follow the measured flight with the Sun's pull, which the model leaves out. The
model's speeds hold far from Jupiter, Horizons' 30 days off, where Jupiter still
pulls: hence the 5 % on the two speeds.

There is no time loop: the page draws the browser port (``simulate/slingshot.ts``),
held to this engine by ``engine-cases.json``. The expected values are the sources'
numbers and formulas worked by hand, never the engine's closed forms.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import gravity_assist as engine

_HORIZONS = "https://ssd.jpl.nasa.gov/horizons/app.html"

_ELEMENTS = Source(
    cite="JPL Horizons, osculating elements of Voyager 2 (−32) about Jupiter's centre (500@599), read 23 December 2026",
    url=_HORIZONS,
    quote="Keplerian GM : 1.2668653190037040E+08 km^3/s^2 … Center radii : 71492.0, 71492.0, 66854.0 km … "
    "2444064.436805556, A.D. 1979-Jul-09 22:29:00.0000, [EC] 1.330266996009582E+00, [QR] 7.213754634303373E+05, … "
    "[A] -2.184219047456400E+06",
)
_BEFORE = Source(
    cite="JPL Horizons, state vectors of Voyager 2 (−32) about the Sun's centre (500@10), read 23 December 2026",
    url=_HORIZONS,
    quote="A.D. 1979-Jun-10 00:00:00.0000, … [VX] -9.934795227964001E+00, [VY] -4.336748995231254E-01, "
    "[VZ] -5.730039717891942E-01",
)
_AFTER = Source(
    cite="JPL Horizons, state vectors of Voyager 2 (−32) about the Sun's centre (500@10), read 23 December 2026",
    url=_HORIZONS,
    quote="A.D. 1979-Aug-09 00:00:00.0000, … [VX] -1.664200352480906E+01, [VY] -1.093030322050622E+01, "
    "[VZ] 9.071013205344660E-01",
)
_PLANET = Source(
    cite="JPL Horizons, state vectors of Jupiter (599) about the Sun's centre (500@10), read 23 December 2026",
    url=_HORIZONS,
    quote="A.D. 1979-Jul-09 22:29:00.0000, … [VX] -8.971612038903601E+00, [VY] -9.055335664085193E+00, "
    "[VZ] 2.381806349935158E-01",
)
_IMPACT = Source(
    cite="Wikipedia, “Hyperbolic trajectory”, §Impact parameter and the distance of closest approach",
    url="https://en.wikipedia.org/wiki/Hyperbolic_trajectory",
    quote="μ = b v∞² tan δ/2 where δ = 2θ∞ − π is the angle the smaller body is deflected from a straight line in "
    "its course.",
)
_BEHIND = Source(
    cite="NASA, “Basics of Space Flight”, chapter 4: Trajectories, §Gravity Assist Trajectories",
    url="https://science.nasa.gov/learn/basics-of-space-flight/chapter4-1/",
    quote="However, Voyager's arrival at Jupiter was carefully timed so that it would pass behind Jupiter in its "
    "orbit around the Sun.",
)
_FRONT = Source(
    cite="NASA, “Basics of Space Flight”, chapter 4: Trajectories, §Gravity Assist Trajectories",
    url="https://science.nasa.gov/learn/basics-of-space-flight/chapter4-1/",
    quote="Gravity assists can be also used to decelerate a spacecraft, by flying in front of a body in its orbit, "
    "donating some of the spacecraft's angular momentum to the body.",
)
_LOSS = Source(
    cite="Wikipedia, “Gravity assist”, §Explanation",
    url="https://en.wikipedia.org/wiki/Gravity_assist",
    quote="Therefore, a one-ton spacecraft passing Jupiter will theoretically cause the planet to lose approximately "
    "5 × 10−25 km/s (1.6 x 10−8 μm/year) of orbital velocity for every km/s of velocity relative to the Sun gained "
    "by the spacecraft.",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_GM = 1.2668653190037040e8
_E = 1.330266996009582
_Q_KM = 7.213754634303373e5
_A_KM = 2.184219047456400e6
_U = math.hypot(8.971612038903601, 9.055335664085193, 0.2381806349935158)

#: Voyager 2's hyperbola in the page's own inputs: v = √(GM/a), B = a·√(e² − 1); the angle
#: between its way in and Jupiter's motion, from the same state vectors.
_VOYAGER = engine.Flyby(
    aim_mkm=_A_KM * math.sqrt(_E**2 - 1) / 1e6,
    speed_km_s=math.sqrt(_GM / _A_KM),
    angle_deg=131.4588,
)
_START = engine.Flyby()
#: In front of Jupiter, turned by the 49° that are left to 180°: B = a·cot(24.5°).
_FRONT_MKM = -_GM / 7.6**2 / math.tan(math.radians(24.5)) / 1e6
_AGAINST = engine.Flyby(aim_mkm=_FRONT_MKM)


def _setting(f: engine.Flyby) -> dict[str, float | str]:
    return {"aim_mkm": f.aim_mkm, "speed_km_s": f.speed_km_s, "angle_deg": f.angle_deg}


def _after(f: engine.Flyby) -> float:
    speed = engine.figures(f).after_km_s
    if speed is None:
        raise ValueError("the probe hits Jupiter")
    return speed


CASES: tuple[Case, ...] = (
    Case(
        key="closest",
        unit="km",
        expected=lambda: _Q_KM,
        measured=lambda: engine.figures(_VOYAGER).nearest_km,
        # The same hyperbola from its speed and aim instead of its axis and eccentricity: rounding only.
        tolerance=1e-9,
        sources=(_ELEMENTS,),
        setting=_setting(_VOYAGER),
    ),
    Case(
        key="turn",
        unit="°",
        # 2·atan(126 686 532/(1.92·10⁶ · 7.6²)) = 2·atan(1.1424) = 97.60°.
        expected=lambda: math.degrees(2 * math.atan(_GM / (1.92e6 * 7.6**2))),
        measured=lambda: engine.figures(_START).turn_deg,
        tolerance=1e-9,
        sources=(_IMPACT, _ELEMENTS),
        setting=_setting(_START),
    ),
    Case(
        key="before",
        unit="km/s",
        # √(9.935² + 0.434² + 0.573²) = 9.961.
        expected=lambda: math.hypot(9.934795227964001, 0.4336748995231254, 0.5730039717891942),
        measured=lambda: engine.figures(_VOYAGER).before_km_s,
        # The Sun's pull over the month and Jupiter's pull at 24 million km, both left out: 3.7 %.
        tolerance=0.05,
        sources=(_BEFORE, _PLANET, _ELEMENTS),
        setting=_setting(_VOYAGER),
    ),
    Case(
        key="after",
        unit="km/s",
        # √(16.642² + 10.930² + 0.907²) = 19.931.
        expected=lambda: math.hypot(16.64200352480906, 10.93030322050622, 0.9071013205344660),
        measured=lambda: _after(_VOYAGER),
        # The model's speed far away against Voyager's after 30 days, when Jupiter, 24 million km off, still
        # pulled and made it faster; the Sun's pull, left out too, works the other way: 2.0 %.
        tolerance=0.05,
        sources=(_AFTER, _PLANET, _ELEMENTS, _BEHIND),
        setting=_setting(_VOYAGER),
    ),
    Case(
        key="in_front",
        unit="km/s",
        # Turned by 49° the probe flies straight against Jupiter's motion: 12.749 − 7.6 = 5.149.
        expected=lambda: _U - 7.6,
        measured=lambda: _after(_AGAINST),
        # The engine takes Jupiter's 12.7493 km/s as 12.749.
        tolerance=1e-3,
        sources=(_FRONT, _IMPACT, _PLANET),
        derived=True,
        setting=_setting(_AGAINST),
    ),
    Case(
        key="loss",
        unit="m/s",
        # 5·10⁻²⁵ km/s for each of the 11.33 km/s the tonne gains along Jupiter's way: 5.7·10⁻²¹ m/s.
        expected=lambda: 5e-25 * 1000 * 7.6 * (math.cos(math.radians(131 - 97.603)) - math.cos(math.radians(131))),
        measured=lambda: engine.figures(_START).planet_loss_m_s,
        # The source says "approximately 5"; its own numbers give 5.3.
        tolerance=0.06,
        sources=(_LOSS, _IMPACT),
        setting=_setting(_START),
    ),
)
