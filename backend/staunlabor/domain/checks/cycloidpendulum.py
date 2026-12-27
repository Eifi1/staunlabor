"""The pendulum that always takes the same time, checked: the free pendulum's period at 10 degrees, against Wikipedia's
worked 2.0102 s; what a swing of 4 degrees loses a day on one of 3, against Wikipedia's "Escapement"; the wide swing's
period between Huygens' cheeks, against Wikipedia's "Cycloid" and "Tautochrone curve" and Huygens' own words; where the bob
hangs between them, against the cycloid of the same article; where it is a quarter of a second after it was let go; and the
period between cheeks a tenth too small, against Newton's law stepped along the path (derived).

Huygens' *Horologium oscillatorium* was read in Ian Bruce's transcription with his translation; quoted is the Latin.

The page draws the browser port (``simulate/cycloidpendulum.ts``), held to this engine by ``simulate/cases``. The expected
values are the sources' formulas worked by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import cycloidal_pendulum as engine

_URL_CYCLOID = "https://en.wikipedia.org/wiki/Cycloid"

_EXACT = Source(
    cite="Wikipedia, “Pendulum (mechanics)”, §Arbitrary-amplitude period",
    url="https://en.wikipedia.org/wiki/Pendulum_(mechanics)",
    quote="consider the period of a pendulum of length 1 m on Earth (g = 9.80665 m/s²) at an initial angle of 10 degrees "
    "is … ≈ 2.0102 s. The linear approximation gives … ≈ 2.0064 s.",
)
_ESCAPEMENT = Source(
    cite="Wikipedia, “Escapement”",
    url="https://en.wikipedia.org/wiki/Escapement",
    quote="If the amplitude changes from 4° to 3°, the period of the pendulum will decrease by about 0.013 percent, which "
    "translates into a gain of about 12 seconds per day.",
)
_CHEEKS = Source(
    cite="Wikipedia, “Cycloid”, §Cycloidal pendulum",
    url=_URL_CYCLOID,
    quote="If a simple pendulum is suspended from the cusp of an inverted cycloid, such that the string is constrained to be "
    "tangent to one of its arches, and the pendulum's length L is equal to that of half the arc length of the cycloid "
    "(i.e., twice the diameter of the generating circle, L = 4r), the bob of the pendulum also traces a cycloid path. Such "
    "a pendulum is isochronous, with equal-time swings regardless of amplitude.",
)
_MOTION = Source(
    cite="Wikipedia, “Cycloid”, §Cycloidal pendulum, the equation of motion",
    url=_URL_CYCLOID,
    quote="x = r[2θ(t) + sin 2θ(t)], y = r[−3 − cos 2θ(t)], where θ is the angle that the straight part of the string makes "
    "with the vertical axis, and is given by sin θ(t) = A cos(ωt), ω² = g/L = g/4r",
)
_TAUTOCHRONE = Source(
    cite="Wikipedia, “Tautochrone curve”",
    url="https://en.wikipedia.org/wiki/Tautochrone_curve",
    quote="The curve is a cycloid, and the time is equal to π times the square root of the radius of the circle which "
    "generates the cycloid, divided by the square root of the acceleration of gravity.",
)
_HUYGENS = Source(
    cite="C. Huygens, Horologium oscillatorium (Paris 1673), pars prima, p. 11, transcribed by I. Bruce",
    url="https://www.17centurymaths.com/contents/huygens/horologiumpart1.pdf",
    quote="inter quas suspensum agitatumque Pendulum KNP, diametri circuli genitoris duplum, cujuscunque amplitudinis "
    "oscillationes, usque ad maximam omnium per arcum MPI, iisdem temporibus confecturum sit",
)

_G = 9.80665
_TEN = engine.Setup(wide_deg=10.0, narrow_deg=1.0)
_CLOCK = engine.Setup(wide_deg=4.0, narrow_deg=3.0)
_WIDEST = engine.Setup(cheeks=1.0, wide_deg=70.0)
_SIXTY = engine.Setup(cheeks=1.0, wide_deg=60.0)
_SMALL = engine.Setup(cheeks=0.9)
_MOMENT_S = 0.25


def _setting(setup: engine.Setup, seconds: float = 0.0) -> dict[str, float | str]:
    return {
        "length_m": setup.length_m,
        "cheeks": setup.cheeks,
        "wide_deg": setup.wide_deg,
        "narrow_deg": setup.narrow_deg,
        "seconds": seconds,
    }


def _stepped_period(length: float, cheeks: float, start_deg: float) -> float:
    """``s'' = −g·sin θ`` along the path in steps of a tenth of a millisecond, ``θ`` found from the way ``s`` by Newton's
    method, from rest until the bob passes its lowest point: a quarter of a swing, taken four times."""

    def angle(way: float, guess: float) -> float:
        for _ in range(4):
            miss = length * ((1 - cheeks) * guess + cheeks * math.sin(guess)) - way
            guess -= miss / (length * (1 - cheeks + cheeks * math.cos(guess)))
        return guess

    theta = math.radians(start_deg)
    way, speed, t, dt = length * ((1 - cheeks) * theta + cheeks * math.sin(theta)), 0.0, 0.0, 1e-4
    pull = -_G * math.sin(theta)
    while True:
        # Velocity Verlet, then the last step's share by a straight line: the speed hardly changes at the bottom.
        after = way + speed * dt + pull * dt * dt / 2
        if after <= 0:
            return 4 * (t + dt * way / (way - after))
        theta = angle(after, theta)
        pushed = -_G * math.sin(theta)
        way, speed, pull, t = after, speed + (pull + pushed) * dt / 2, pushed, t + dt


CASES: tuple[Case, ...] = (
    Case(
        key="free",
        unit="s",
        expected=lambda: 2.0102,
        measured=lambda: engine.figures(_TEN, 0.0).wide.period_s,
        # The source gives five digits.
        tolerance=3e-5,
        sources=(_EXACT,),
        setting=_setting(_TEN),
    ),
    Case(
        key="four_to_three",
        unit="s/d",
        expected=lambda: 12.0,
        measured=lambda: engine.figures(_CLOCK, 0.0).narrow.rate_s_day - engine.figures(_CLOCK, 0.0).wide.rate_s_day,
        # "About 12" of 11.5.
        tolerance=0.05,
        sources=(_ESCAPEMENT,),
        setting=_setting(_CLOCK),
    ),
    Case(
        key="same_time",
        unit="s",
        # Four descents of π·√(r/g), r a quarter of the string: 2.00641 s.
        expected=lambda: 4 * math.pi * math.sqrt(0.25 / _G),
        measured=lambda: engine.figures(_WIDEST, 0.0).wide.period_s,
        tolerance=1e-9,
        sources=(_CHEEKS, _TAUTOCHRONE, _HUYGENS),
        setting=_setting(_WIDEST),
    ),
    Case(
        key="path",
        unit="m",
        # 0.25 · (2·π/3 + sin 120°) = 0.7401 m.
        expected=lambda: 0.25 * (2 * math.pi / 3 + math.sin(2 * math.pi / 3)),
        measured=lambda: engine.place(_SIXTY, 60.0).bob_x,
        tolerance=1e-9,
        sources=(_MOTION, _CHEEKS),
        setting=_setting(_SIXTY),
    ),
    Case(
        key="moment",
        unit="°",
        # sin θ = sin 60° · cos(3.1316 · 0.25).
        expected=lambda: math.degrees(math.asin(math.sin(math.pi / 3) * math.cos(math.sqrt(_G) * 0.25))),
        measured=lambda: engine.angle_deg(_SIXTY, 60.0, _MOMENT_S),
        tolerance=1e-8,
        sources=(_MOTION,),
        setting=_setting(_SIXTY, _MOMENT_S),
    ),
    Case(
        key="too_small",
        unit="s",
        expected=lambda: _stepped_period(1.0, 0.9, 50.0),
        measured=lambda: engine.figures(_SMALL, 0.0).wide.period_s,
        # The steps' own error, some 1e-9.
        tolerance=1e-7,
        sources=(_CHEEKS, _MOTION),
        derived=True,
        setting=_setting(_SMALL),
    ),
)
