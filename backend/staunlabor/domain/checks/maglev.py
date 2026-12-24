"""The train that floats on current, checked: the power that carries forty tonnes
at 500 km/h with a lift 200 times the drag, against Post and Ryutov's "less than
300 kilowatts"; the walking pace at which the coils begin to carry, against their
one metre a second; the 80 per cent of the lift at twice that speed; the most two
square metres of magnets carry, by their equation 16; and, derived from the same
equations, the speed at which the car leaves its wheels, found by halving on the
height the page shows, and the height it floats at.

Post's paper with the measurements on the model (IEEE Transactions on Applied
Superconductivity 10, 901, 2000) was not read; no case rests on a measurement.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import inductrack_levitation as engine

_PAPER = "R. F. Post, D. D. Ryutov, “The Inductrack Approach to Magnetic Levitation”, UCRL-JC-138593 (2000)"
_URL = "https://www.osti.gov/servlets/purl/791522"

_POWER = Source(
    cite=f"{_PAPER}, §3",
    url=_URL,
    quote="An L/D ratio of 200:1 at a speed of 500 km/hr corresponds to a requirement of less than 300 kilowatts of "
    "power required to levitate a train car weighing 40,000 kilograms. Such a car would be estimated to require 8 "
    "megawatts of drive power to overcome aerodynamic drag at 500 km/hr",
)
_RATIO = Source(
    cite=f"{_PAPER}, eq. 12",
    url=_URL,
    quote="The Lift/Drag ratio can be obtained immediately by dividing (10) by (11), finding: <Fy>/<Fx> = Lift/Drag = "
    "ωL/R = (2πv/λ)(L/R)",
)
_WALK = Source(
    cite=f"{_PAPER}, after eq. 13",
    url=_URL,
    quote="if K = 1.0 Newton/Watt (a typical value in the absence of extra inductive loading), the transition "
    "velocity, vt, is 1.0 m/sec. or 3.6 km/hr, a slow walking speed.",
)
_EIGHTY = Source(
    cite=f"{_PAPER}, after eq. 13",
    url=_URL,
    quote="at a velocity that is only 2 times the transition velocity the levitation force has already risen to 80 "
    "percent of its limiting value.",
)
_LIFT = Source(
    cite=f"{_PAPER}, eq. 10",
    url=_URL,
    quote="<Fy> = (B0²w²/2kL)·[1/(1+(R/ωL)²)]·exp(-2ky1) N/circuit",
)
_AREA = Source(
    cite=f"{_PAPER}, eq. 16 and §3",
    url=_URL,
    quote="Σ<Fy>/A = (B0²/µ0)(w/Pc) exp(-2ky1) Newtons/m² … For a B0 value of 1.0 Tesla, the term B0²/µ0 is equal to "
    "80 metric tonnes force per square meter. … in the flat-track case the term (w/Pc) is nearly equal to 1.0",
)
_SCMAGLEV = Source(
    cite="Wikipedia, “SCMaglev”, §Technology",
    url="https://en.wikipedia.org/wiki/SCMaglev",
    quote="Once the train reaches 150 km/h (93 mph), there is sufficient current flowing to lift the train 100 mm (4 in) "
    "above the guideway.",
)

_PAGE = engine.Setup()
#: Coils in which the current lives on long enough for a lift 200 times the drag at 500 km/h (eq. 12).
_FINE = engine.Setup(decay_ms=1000 * 200 * 0.5 / (2 * math.pi) / (500 / 3.6))
#: Coils with K = k·L/R = 1 newton per watt.
_TYPICAL = engine.Setup(decay_ms=1000 * 0.5 / (2 * math.pi))
#: Too heavy to float, so the height stays the wheels' and the lift is all the coils give there.
_HEAVY = engine.Setup(mass_t=100.0, decay_ms=_TYPICAL.decay_ms)

_K = 2 * math.pi / 0.5


def _most_n() -> float:
    return 2.0 * 1.0**2 / (4e-7 * math.pi) * math.exp(-2 * _K * 0.03)


def _takeoff_kmh() -> float:
    """The slowest speed at which the page's height is more than the wheels', by halving."""
    low, high = 0.0, 100.0
    for _ in range(60):
        middle = (low + high) / 2
        if engine.figures(_PAGE, middle).gap_cm > 3.0:
            high = middle
        else:
            low = middle
    return high


def _setting(setup: engine.Setup, speed_kmh: float) -> dict[str, float | str]:
    return {
        "speed_kmh": speed_kmh,
        "mass_t": setup.mass_t,
        "decay_ms": setup.decay_ms,
        "wave_m": setup.wave_m,
    }


CASES = (
    Case(
        key="power",
        unit="kW",
        expected=lambda: 40_000 * 9.80665 / 200 * (500 / 3.6) / 1000,
        measured=lambda: engine.figures(_FINE, 500.0).power_kw,
        tolerance=1e-9,
        sources=(_POWER, _RATIO),
        setting=_setting(_FINE, 500.0),
    ),
    Case(
        key="walk",
        unit="km/h",
        expected=lambda: 3.6,
        measured=lambda: engine.figures(_TYPICAL, 3.6).transition_kmh,
        tolerance=1e-9,
        sources=(_WALK,),
        setting=_setting(_TYPICAL, 3.6),
    ),
    Case(
        key="eighty",
        unit="%",
        expected=lambda: 80.0,
        measured=lambda: 100 * engine.figures(_HEAVY, 7.2).lift_n / engine.limit_n(_HEAVY, engine.WHEEL_M),
        tolerance=1e-9,
        sources=(_EIGHTY,),
        setting=_setting(_HEAVY, 7.2),
    ),
    Case(
        key="most",
        unit="t",
        expected=lambda: _most_n() / 9.80665 / 1000,
        measured=lambda: engine.figures(_PAGE, 0.0).most_t,
        tolerance=1e-9,
        sources=(_AREA,),
        setting=_setting(_PAGE, 0.0),
    ),
    Case(
        key="takeoff",
        unit="km/h",
        expected=lambda: 3.6 * 0.5 / (2 * math.pi * 0.08) / math.sqrt(_most_n() / (40_000 * 9.80665) - 1),
        measured=_takeoff_kmh,
        tolerance=1e-6,
        sources=(_LIFT, _AREA, _SCMAGLEV),
        setting=_setting(_PAGE, 3.8),
        derived=True,
    ),
    Case(
        key="height",
        unit="cm",
        expected=lambda: 100 * math.log(2.0 / (4e-7 * math.pi) / (40_000 * 9.80665)) / (2 * _K),
        measured=lambda: engine.figures(_PAGE, 500.0).gap_cm,
        tolerance=1e-4,
        sources=(_AREA,),
        setting=_setting(_PAGE, 500.0),
        derived=True,
    ),
)
