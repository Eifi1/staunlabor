"""Weighing by swinging, checked: the prototype's springs, measured by themselves, against the stiffness its weights give; a
weight of 100 pounds and two people on that chair, whose times were not used to set it; an astronaut on a hacksaw blade, worked
out in a NASA lesson; the loose part, against its pull written as a mass (derived); and a scale on the Moon.

There is no time loop: the page draws the browser port (``simulate/weighinorbit.ts``), held to this engine by
``simulate/cases``. The expected values are the sources' numbers and formulas worked by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import inertial_scale as engine

_NTRS = "https://ntrs.nasa.gov/api/citations/19660029632/downloads/19660029632.pdf"
_SPRINGS = Source(
    cite="R. B. Maine and A. L. Weitzmann, Development of prototype mass measurement system for spaceflight, NASA CR-66174 "
    "(1966), p. 57",
    url=_NTRS,
    quote="Calibrated weights were employed in determining the spring constants, which were found to be 2.85 lb/in. for "
    "each spring.",
)
_RIGID = Source(
    cite="Maine and Weitzmann, NASA CR-66174 (1966), p. 60, Table 6, “MMS calibration data – rigid mass”, model -501, back up",
    url=_NTRS,
    quote="100  4.42220  0.9",
)
_PEOPLE = Source(
    cite="Maine and Weitzmann, NASA CR-66174 (1966), p. 62, Table 7, “MMS calibration data – human subjects”, model -501",
    url=_NTRS,
    quote="130.4  5.03710  8.0 […] 195.4  5.97952  5.7",
)
_HARNESS = Source(
    cite="Maine and Weitzmann, NASA CR-66174 (1966), p. 61",
    url=_NTRS,
    quote="Note that the restraint harness weight is included as part of the MMS tare for these human subject tables.",
)
_ORGANS = Source(
    cite="Maine and Weitzmann, NASA CR-66174 (1966), p. 23",
    url=_NTRS,
    quote="the oscillating motion would displace internal body organs and fatty tissue which would increase the total period "
    "of oscillation thus producing error in the mass determination.",
)
_BLADE = Source(
    cite="D. P. Stern, From Stargazers to Starships, lesson plan 26, “Mass” (NASA Goddard Space Flight Center)",
    url="https://pwg.gsfc.nasa.gov/stargaze/ILmass.htm",
    quote="for m1 = 50 gr., the blade gave a period T1 of 0.5 seconds. If m2 = 70 kg, m2/m1 = 1400, SQRT(m2/m1) = 37.42, "
    "multiply by T1 = 0.5 sec to give T2 ~ 18.7 seconds.",
)
_MOON = Source(
    cite="D. P. Stern, From Stargazers to Starships, lesson plan 26, “Mass” (NASA Goddard Space Flight Center)",
    url="https://pwg.gsfc.nasa.gov/stargaze/ILmass.htm",
    quote="Thus on the Moon, where gravity is only 1/6 of its value on Earth, the spring balance will record a smaller weight",
)
_MOTION = Source(
    cite="Wikipedia, “Simple harmonic motion”, §Dynamics",
    url="https://en.wikipedia.org/wiki/Simple_harmonic_motion",
    quote="By definition, if a mass m is under SHM its acceleration is directly proportional to displacement. a(x) = −ω²x.",
)

_PAGE = engine.Setup()
_LB = 0.45359237
_HUNDRED = engine.Setup(person_kg=100 * _LB)
_HEAVIER = engine.Setup(person_kg=195.4 * _LB)
_SEVENTY = engine.Setup(person_kg=70.0)
_LOOSE = engine.Setup(loose_kg=10.0)
_ON_THE_MOON = engine.Setup(where="moon")


def _setting(setup: engine.Setup) -> dict[str, float | str]:
    return {
        "person_kg": setup.person_kg,
        "loose_kg": setup.loose_kg,
        "loose_hz": setup.loose_hz,
        "swings": setup.swings,
        "where": setup.where,
    }


def _loose_by_its_pull() -> float:
    """The loose 10 kg pull like ``10/(1 − (f/f_L)²)``: put into ``T = 2π·√(M/K)`` again and again until nothing changes."""
    pull = 10.0
    for _ in range(60):
        beat = math.sqrt(engine.STIFFNESS_N_M / (engine.CHAIR_KG + 65 + pull)) / (2 * math.pi)
        pull = 10 / (1 - (beat / 2) ** 2)
    return 65 + pull


CASES: tuple[Case, ...] = (
    Case(
        key="springs",
        unit="N/m",
        # Two springs of 2.85 pounds of force an inch.
        expected=lambda: 2 * 2.85 * _LB * 9.80665 / 0.0254,
        measured=lambda: engine.STIFFNESS_N_M,
        # The springs' value has three digits, and nothing in the report says how they were loaded: 2.2 % apart.
        tolerance=0.025,
        sources=(_SPRINGS, _RIGID),
        derived=True,
        setting=_setting(_PAGE),
    ),
    Case(
        key="hundred",
        unit="s",
        expected=lambda: 4.4222,
        measured=lambda: engine.figures(_HUNDRED).timed_s,
        # Half a per cent of time is one per cent of what swings, 0.5 kg: the prototype is no perfect spring.
        tolerance=0.005,
        sources=(_RIGID,),
        setting=_setting(_HUNDRED),
    ),
    Case(
        key="people",
        unit="kg",
        # The harness is on both and drops out of the difference.
        expected=lambda: (195.4 - 130.4) * _LB,
        measured=lambda: engine.weigh_kg(5.97952 / 3) - engine.weigh_kg(5.0371 / 3),
        tolerance=0.012,
        sources=(_PEOPLE, _HARNESS),
        derived=True,
        setting=_setting(_HEAVIER),
    ),
    Case(
        key="blade",
        unit="s",
        expected=lambda: 18.7,
        # The blade's stiffness from its 50 g and half a second: 4π²·m/T².
        measured=lambda: engine.period_s(70.0, 4 * math.pi**2 * 0.05 / 0.5**2),
        tolerance=0.001,
        sources=(_BLADE,),
        setting=_setting(_SEVENTY),
    ),
    Case(
        key="loose",
        unit="kg",
        expected=_loose_by_its_pull,
        measured=lambda: engine.figures(_LOOSE).chair_kg,
        tolerance=1e-9,
        sources=(_ORGANS, _MOTION),
        derived=True,
        setting=_setting(_LOOSE),
    ),
    Case(
        key="moon",
        unit="kg",
        expected=lambda: 75 / 6,
        measured=lambda: engine.figures(_ON_THE_MOON).scale_kg,
        # The Moon's gravity is 16.6 % of the Earth's, not quite a sixth.
        tolerance=0.01,
        sources=(_MOON,),
        setting=_setting(_ON_THE_MOON),
    ),
)
