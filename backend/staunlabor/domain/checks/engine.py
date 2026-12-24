"""The petrol engine, checked: the air-standard Otto cycle against OpenStax's
efficiency at six times and against two results of Urieli's worked problem at
eight times, whose air, heat capacity and heat the page takes over; the piston a
quarter turn past its top by the law of cosines; the mean of the torque curve of
four cylinders against the mean effective pressure's formula; and what the
flywheel holds.

Urieli prints his results rounded to a kelvin and to half a kJ. The page's real
engines (20 to 40 %) are no check: the model leaves out what separates it from
them. The task's «30-40 %» is replaced by Wikipedia's range for road cars;
OpenStax names 25 to 30 % for a tuned engine.

There is no time loop: the page draws the browser port (``simulate/engine.ts``),
held to this engine by ``engine-cases.json``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import otto_cycle as engine

_OPENSTAX = Source(
    cite="OpenStax, University Physics Volume 2, chapter 4, Challenge Problems, problem 88 (c)",
    url="https://openstax.org/books/university-physics-volume-2/pages/4-challenge-problems",
    quote="Show that for r=6 and γ=1.4 (the value for air), e=0.51, or an efficiency of 51%.",
)
_URIELI_CITE = "I. Urieli, “Engineering Thermodynamics”, Ohio University, chapter 3d, problems 3.7 and 3.8"
_URIELI_URL = "https://people.ohio.edu/urieli/thermo/Intro/Chapt.1_6/Chapter3d.html"
_GIVEN = Source(
    cite=_URIELI_CITE,
    url=_URIELI_URL,
    quote="An ideal air-standard Otto cycle engine has a compression ratio of 8. At the beginning of the compression "
    "process, the working fluid is at 100 kPa, 27°C (300 K), and 800 kJ/kg heat is supplied during the constant "
    "volume heat addition process.",
)
_SPENT = Source(
    cite=_URIELI_CITE,
    url=_URIELI_URL,
    quote="Using the values Cv = 0.717 kJ/kg.K, and k = 1.4, determine: a) the temperature and pressure of the air at "
    "the end of each process [P2 = 1838 kPa, T2 = 689K, T3 = 1805K, P3 = 4815 kPa, P4 = 262 kPa, T4 = 786K]",
)
_NET = Source(cite=_URIELI_CITE, url=_URIELI_URL, quote="b) the net work output/cycle [451.5 kJ/kg]")
_ROD = Source(
    cite="Wikipedia, “Piston motion equations”, §Position",
    url="https://en.wikipedia.org/wiki/Piston_motion_equations",
    quote="x = r·cos A + √(l² − r²·sin² A)",
)
_MEP = Source(
    cite="Wikipedia, “Mean effective pressure”",
    url="https://en.wikipedia.org/wiki/Mean_effective_pressure",
    quote="thus, the equation for BMEP in terms of torque is: p_me = M·2π / (V_d·i).",
)
_IMEP = Source(
    cite="Wikipedia, “Mean effective pressure”",
    url="https://en.wikipedia.org/wiki/Mean_effective_pressure",
    quote="Net indicated mean effective pressure (IMEP) is calculated using the indicated power; i.e., the pressure "
    "volume integral in the work per cycle equation.",
)
_WHEEL = Source(
    cite="Wikipedia, “Flywheel”, §Physics",
    url="https://en.wikipedia.org/wiki/Flywheel",
    quote="The kinetic energy (or more specifically rotational energy) stored by the flywheel's rotor can be "
    "calculated by ½Iω². … For a solid cylinder it is ½mr²",
)


def _setting(**values: float | str) -> dict[str, float | str]:
    """What "Set it up" sets: the page's start and what the case changes."""
    out: dict[str, float | str] = {"ratio": 10.0, "cylinders": 1.0, "wheel_kg": 10.0, "angle_deg": 0.0}
    out.update(values)
    return out


def _mean_of_the_curve() -> float:
    """The torque of four cylinders, read off in the middle of every half degree."""
    four = engine.Motor(cylinders=4)
    return sum(engine.total_torque_nm(four, (i + 0.5) / 2) for i in range(1440)) / 1440


def _by_mean_pressure() -> float:
    """``M = p_m·V_d·i/(2π)``: the work of a round over the swept room is ``p_m``, and four
    half litres of 86 mm by 86 mm fire every second turn."""
    swept = math.pi * 0.086**2 / 4 * 0.086
    full = swept * 10 / 9
    # 800 kJ/kg on air of 100 kPa and 300 K with R = 0.4·717 J/(kg·K), 60.19 % of it work.
    work = 0.6019 * 800_000 * 100_000 * full / (0.4 * 717 * 300)
    return work / swept * (4 * swept) * 0.5 / (2 * math.pi)


CASES: tuple[Case, ...] = (
    Case(
        key="six",
        unit="",
        expected=lambda: 0.51,
        measured=lambda: engine.figures(engine.Motor(ratio=6.0)).efficiency,
        # The source prints two digits.
        tolerance=0.01,
        sources=(_OPENSTAX,),
        setting=_setting(ratio=6.0),
    ),
    Case(
        key="spent",
        unit="K",
        expected=lambda: 786.0,
        measured=lambda: engine.figures(engine.Motor(ratio=8.0)).spent_k,
        # Printed to a kelvin.
        tolerance=1e-3,
        sources=(_GIVEN, _SPENT),
        setting=_setting(ratio=8.0, angle_deg=539.0),
    ),
    Case(
        key="net",
        unit="kJ/kg",
        expected=lambda: 451.5,
        measured=lambda: engine.figures(engine.Motor(ratio=8.0)).work_kj_kg,
        tolerance=1e-3,
        sources=(_GIVEN, _NET),
        setting=_setting(ratio=8.0),
    ),
    Case(
        key="rod",
        unit="mm",
        # From the crank's middle the pin stands at 188 mm at the top and at √(145² - 43²) a quarter turn on.
        expected=lambda: 188 - math.sqrt(145**2 - 43**2),
        measured=lambda: engine.depth_mm(90.0),
        tolerance=1e-9,
        sources=(_ROD,),
        setting=_setting(angle_deg=90.0),
    ),
    Case(
        key="torque",
        unit="N·m",
        expected=_by_mean_pressure,
        measured=_mean_of_the_curve,
        # The curve summed in half degrees, against 60.19 % rounded by hand.
        tolerance=1e-3,
        sources=(_MEP, _IMEP),
        setting=_setting(cylinders=4.0),
    ),
    Case(
        key="wheel",
        unit="J",
        # A solid disc: ½·(½·10 kg·(0.15 m)²)·(2π·1000/60)².
        expected=lambda: 0.5 * 0.1125 * 104.72**2,
        measured=lambda: engine.figures(engine.Motor()).stored_j,
        tolerance=1e-3,
        sources=(_WHEEL,),
        setting=_setting(),
    ),
)
