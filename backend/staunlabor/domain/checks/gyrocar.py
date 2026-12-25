"""The car on two wheels checked against the paper its equations come from: the linear equations over the first second,
the wheel's tip under a load, and three of the paper's four conditions for standing (the least push, the least
speed, the fastest turn); and the wheel's angular momentum from what Douglas Self's web page, a private author's, says of
Shilovsky's (derived).

The task's references were two articles of Wikipedia. "Gyro monorail" has the turn's equation, "Gyrocar" the car's
weight; neither has the wheel or a condition for standing, which Spry and Girard have. Read was the manuscript of
31 March 2008 on Girard's pages (in the Internet Archive); the publisher's version is sold and was not read. What the
motor does is the paper's law, not Shilovsky's mechanism, and no source gives a measured run of his car: no case holds
the model against one.

The expected values are worked by hand from the sources' formulas, never the engine's functions; the browser port
(``simulate/gyrocar.ts``) is held to the engine by ``simulate/cases``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import gyro_car as engine

_PAPER = (
    "S. C. Spry, A. R. Girard, “Gyroscopic Stabilization of Unstable Vehicles: Configurations, Dynamics, and Control” "
    "(manuscript, 2008; Vehicle System Dynamics 46, 247–260, doi 10.1080/00423110801935863), "
)
_PAPER_URL = "https://web.archive.org/web/2024/https://public.websites.umich.edu/~arclab/max/media/gyrovehicle.pdf"

_LINEAR = Source(
    cite=_PAPER + "eq. (23) and (24)",
    url=_PAPER_URL,
    quote="φ̈(k9 + k4) − σψ̇k7 + α̇ΩIG33 + ψ̇φΩIG33 = k7gφ … α̈k5 + Ω(ψ̇α − φ̇)IG33 = Mu … Defining a contol input "
    "Mu = −Kα α − Cα α̇ + Kφ φ + M2",
)
_REST = Source(
    cite=_PAPER + "eq. (26)",
    url=_PAPER_URL,
    quote="the equilibrium values of φ and α (with M2 = 0) are found to be … αn = φn Kφ/(Kα + ψ̇ΩIG33)",
)
_SPEED = Source(
    cite=_PAPER + "eq. (30)",
    url=_PAPER_URL,
    quote="Kα > (k5k7g − (ΩIG33)² − (k9 + k4 + k5)ΩIG33ψ̇)/(k9 + k4)",
)
_TURN = Source(
    cite=_PAPER + "eq. (31)",
    url=_PAPER_URL,
    quote="ψ̇ΩIG33 < min(−Kα, k7g) … Note that for ψ̇ = 0, this requires Kα < 0.",
)
_PUSH = Source(
    cite=_PAPER + "eq. (32)",
    url=_PAPER_URL,
    quote="Kφ > Cα(k7g − ψ̇ΩIG33)/(ΩIG33)",
)
_WHEEL = Source(
    cite="Douglas Self, “The Schilovski Gyrocar” (2004)",
    url="https://web.archive.org/web/20180722215759/http://www.aqpl43.dsl.pipex.com/MUSEUM/TRANSPORT/gyrocars/schilovs.htm",
    quote="The gyroscope was of 40 inch diameter and 4.5 inch thick at the rim, and spun at between 2000 and 3000 rpm "
    "… The gyro rotor weighed 12 cwt",
)
_CAR = Source(
    cite="Wikipedia, “Gyrocar”",
    url="https://en.wikipedia.org/wiki/Gyrocar",
    quote="The weight of the vehicle was 2.75 tons and it had a very large turning radius.",
)
_DISC = Source(
    cite="Wikipedia, “List of moments of inertia”",
    url="https://en.wikipedia.org/wiki/List_of_moments_of_inertia",
    quote="Solid cylinder of radius r, height h and mass m.",
)

#: The car and its wheel, written out again: the masses, kg, the wheel's radius, m; the rest is assumed.
_KG, _WHEEL_KG, _R = 2.75 * 1016.047, 12 * 50.80235, 0.508
_A, _W, _J = _KG * (0.8**2 + 0.5**2), _KG * 9.80665 * 0.8, 60.0
_DEG = math.pi / 180


def _spin(rpm: float) -> float:
    return _WHEEL_KG * _R**2 / 2 * 2 * math.pi * rpm / 60


def _linear_lean_deg(seconds: float) -> float:
    """The lean of the paper's linear equations from one degree at rest: the power series of each hundredth of a second."""
    h, push, centre, brake = _spin(2_500), 250 / _DEG, 100 / _DEG, 500.0
    x = [1.0, 0.0, 0.0, 0.0]
    for _ in range(round(seconds * 100)):
        term = x
        for n in range(1, 30):
            lean, tip, lean_rate, tip_rate = term
            car = (_W * lean - h * tip_rate) / _A
            frame = (h * lean_rate + centre * tip - brake * tip_rate + push * lean) / _J
            term = [v * 0.01 / n for v in (lean_rate, tip_rate, car, frame)]
            x = [a + b for a, b in zip(x, term, strict=True)]
    return x[0]


def _setting(**values: float | str) -> dict[str, float | str]:
    out: dict[str, float | str] = {
        "frame": "driven",
        "spin_rpm": 2_500.0,
        "push_nm_deg": 250.0,
        "centre_nm_deg": 100.0,
        "brake_nms": 500.0,
        "load_kg": 0.0,
    }
    out.update(values)
    return out


def _tip_over_lean() -> float:
    found = engine.end(engine.Drive(load_kg=75.0))
    return -found.tip[1] / found.lean[1]


CASES: tuple[Case, ...] = (
    Case(
        key="momentum",
        unit="N·m·s",
        # ½ · 609.6 kg · (0.508 m)² · 261.8 1/s = 20,594.
        expected=lambda: _spin(2_500),
        measured=lambda: engine.figures(engine.Drive()).momentum_nms,
        tolerance=1e-9,
        sources=(_WHEEL, _DISC),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="first_second",
        unit="°",
        expected=lambda: _linear_lean_deg(1.0),
        measured=lambda: math.degrees(engine.advance(engine.Drive(), engine.start(), 200).lean),
        # The linear equations take sin φ for φ and cos α for 1: at one degree some 1e-4.
        tolerance=1e-3,
        sources=(_LINEAR,),
        setting=_setting(),
    ),
    Case(
        key="tip_under_load",
        unit="",
        # 250/100.
        expected=lambda: 250 / 100,
        measured=_tip_over_lean,
        tolerance=1e-6,
        sources=(_REST,),
        setting=_setting(load_kg=75.0),
    ),
    Case(
        key="least_push",
        unit="N·m/°",
        # 500 · 21,920/20,594 = 532 N·m/rad.
        expected=lambda: 500 * _W / _spin(2_500) * _DEG,
        measured=lambda: engine.figures(engine.Drive()).least_push_nm_deg or 0.0,
        tolerance=1e-9,
        sources=(_PUSH, _CAR),
        setting=_setting(),
    ),
    Case(
        key="least_speed",
        unit="1/min",
        # H² = J·W + A·c, solved for the speed.
        expected=lambda: 2_500 * math.sqrt(_J * _W + _A * 100 / _DEG) / _spin(2_500),
        measured=lambda: engine.figures(engine.Drive()).least_rpm or 0.0,
        tolerance=1e-9,
        sources=(_SPEED,),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="turn",
        unit="°/s",
        # 5730/20,594 1/s = 15.9° a second.
        expected=lambda: 100 / _DEG / _spin(2_500) / _DEG,
        measured=lambda: math.degrees(engine.figures(engine.Drive()).turn_rad_s or 0.0),
        tolerance=1e-9,
        sources=(_TURN,),
        setting=_setting(),
    ),
)
