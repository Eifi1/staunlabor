"""Braking until the tank is empty, checked: what 16 more seconds in the air cost Apollo 11's plan in speed and what 32
cost it in propellant; the propellant of a slow descent by the rocket equation; the fall with the engine off; and, derived,
the last height at which the engine may be lit (the thrust's work against the energy) and the crash of a tank that ran
empty (the engine's work shared out over the time).

Read on 2026-12-25: NASA's scans of TN D-6846 and SP-238, their tables; Wikipedia's articles as they stood that day.
Meditch's paper of 1964 was not open, only its abstract, which :mod:`powered_descent` quotes; no case rests on it.

There is no time loop: the flight's legs are closed forms, and what is measured is what the page's flight comes to.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import powered_descent as engine

_BENNETT = (
    "F. V. Bennett, Apollo Experience Report: Mission Planning for Lunar Module Descent and Ascent, NASA TN D-6846"
)
_URL_BENNETT = "https://ntrs.nasa.gov/citations/19720018205"
_URL_ROCKET = "https://en.wikipedia.org/wiki/Tsiolkovsky_rocket_equation"

_FLYING = Source(
    cite=f"{_BENNETT} (1972), p. 11",
    url=_URL_BENNETT,
    quote="In addition, 85 fps is added to assure 2 minutes of flying time in the landing phase, that is, below an "
    "altitude of 500 feet. The automatic guidance required only 104 seconds of flying time for the landing phase.",
)
_MARGIN = Source(
    cite=f"{_BENNETT} (1972), p. 12",
    url=_URL_BENNETT,
    quote="the ΔV and propellant requirements are satisfied by a positive margin of 301 pounds. This margin can be "
    "converted to an additional hover or translation time of 32 seconds.",
)
_GRAVITY = Source(
    cite="Wikipedia, “Gravitation of the Moon”",
    url="https://en.wikipedia.org/wiki/Gravitation_of_the_Moon",
    quote="The acceleration due to gravity on the surface of the Moon is approximately 1.625 m/s², about 16.6% that on "
    "Earth's surface",
)
_LOSS = Source(
    cite="Wikipedia, “Gravity loss”, §Example",
    url="https://en.wikipedia.org/wiki/Gravity_loss",
    quote="Over a time t the change in speed of the spacecraft is (a-g)t, whereas the delta-v expended is at. The "
    "gravity loss is the difference between these figures, which is gt.",
)
_ROCKET = Source(
    cite="Wikipedia, “Tsiolkovsky rocket equation”",
    url=_URL_ROCKET,
    quote="Δv = vₑ ln(m₀/m_f) = I_sp g₀ ln(m₀/m_f)",
)
_IMPULSE = Source(
    cite="Apollo Experience Report: Descent Propulsion System, NASA TN D-7143 (1973), basic design requirements",
    url="https://ntrs.nasa.gov/citations/19730011150",
    quote="Specific impulse (end of duty cycle): 305 lbf-sec/lbm",
)
_SUVAT = Source(
    cite="Wikipedia, “Equations of motion”, §Constant translational acceleration in a straight line",
    url="https://en.wikipedia.org/wiki/Equations_of_motion",
    quote="v² = u² + 2as [4]",
)
_WORK = Source(
    cite="Wikipedia, “Work (physics)”, §Work–energy principle",
    url="https://en.wikipedia.org/wiki/Work_(physics)",
    quote="the work done by all forces acting on a particle (the work of the resultant force) equals the change in the "
    "kinetic energy of the particle",
)

#: The sources' numbers written out again: the Moon's pull, the exhaust's speed, the lander with 400 kg and without.
_G, _VE, _M0, _M1 = 1.625, 305 * 9.80665, 7420.0, 7020.0
_FT, _LB = 0.3048, 0.45359237
_PAGE = engine.Lander()


def _emptied() -> float:
    """The speed at the ground of a flight that brakes at once from 5 to 1 m/s and sinks until 400 kg are burnt."""
    paid = _VE * math.log(_M0 / _M1)
    pull = 43_600 / _M0 - _G
    braking = (5 - 1) / pull
    sinking = (paid - (5 - 1)) / _G - braking
    left = 150 - (5 + 1) / 2 * braking - sinking * 1
    return math.sqrt(1 + 2 * _G * left)


def _setting(**changed: float) -> dict[str, float | str]:
    """What "Set it up" sets: the page's lander and what the case changes."""
    out: dict[str, float | str] = {
        "height_m": 150.0,
        "speed_m_s": 5.0,
        "thrust_kn": 43.6,
        "fuel_kg": 400.0,
        "ignition_m": 100.0,
    }
    out.update(changed)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="seconds",
        unit="m/s",
        expected=lambda: 85 * _FT,
        measured=lambda: engine.planned(engine.Lander(16.0, 1.0), 16.0).paid_m_s,
        # A two-hundredth: the report gives whole feet a second.
        tolerance=0.005,
        sources=(_FLYING, _LOSS, _GRAVITY),
        setting=_setting(height_m=16.0, speed_m_s=1.0, ignition_m=16.0),
    ),
    Case(
        key="margin",
        unit="kg",
        expected=lambda: 301 * _LB,
        measured=lambda: engine.planned(engine.Lander(32.0, 1.0), 32.0).used_kg,
        # A tenth: the real engine burns more for the same push when throttled down, the model's does not.
        tolerance=0.1,
        sources=(_MARGIN, _IMPULSE),
        setting=_setting(height_m=32.0, speed_m_s=1.0, ignition_m=32.0),
    ),
    Case(
        key="rocket",
        unit="kg",
        # 100 m at 1 m/s are 100 s: Δv = 162.5 m/s.
        expected=lambda: _M0 * (1 - math.exp(-_G * 100 / _VE)),
        measured=lambda: engine.planned(engine.Lander(100.0, 1.0), 100.0).used_kg,
        tolerance=1e-6,
        sources=(_ROCKET, _LOSS, _IMPULSE),
        setting=_setting(height_m=100.0, speed_m_s=1.0, ignition_m=100.0),
    ),
    Case(
        key="fall",
        unit="m/s",
        expected=lambda: math.sqrt(5**2 + 2 * _G * 150),
        measured=lambda: engine.planned(_PAGE, 0.0).touch_m_s,
        tolerance=1e-9,
        sources=(_SUVAT, _GRAVITY),
        setting=_setting(ignition_m=0.0),
    ),
    Case(
        key="latest",
        unit="m",
        # (150 m · 1.625 m/s² + (5² − 1²)/2 m²/s²) over 43 600 N / 7420 kg.
        expected=lambda: (_G * 150 + (5**2 - 1**2) / 2) * _M0 / 43_600,
        measured=lambda: engine.figures(_PAGE).latest_m or math.inf,
        # A two-hundredth: by hand the lander keeps its mass; it loses under one in a hundred of it on the way.
        tolerance=0.005,
        sources=(_WORK,),
        derived=True,
        setting=_setting(ignition_m=43.4),
    ),
    Case(
        key="empty",
        unit="m/s",
        expected=_emptied,
        measured=lambda: engine.planned(_PAGE, 150.0).touch_m_s,
        # A thousandth: by hand the mass is kept for the one second of braking.
        tolerance=1e-3,
        sources=(_ROCKET, _LOSS, _SUVAT),
        derived=True,
        setting=_setting(ignition_m=150.0),
    ),
)
