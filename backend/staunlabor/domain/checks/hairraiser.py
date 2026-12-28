"""The hair-raising ball, checked: Wikipedia's 450 kV for a ball 30 cm across and its 22.24 pF for one of 20 cm radius, the most a belt in
air can carry (all sourced); the leak behind a teaching machine's 5 µA and 150 kV, the climb after one time constant, and the voltage at which
a hair stands (derived)."""

from __future__ import annotations

import math
from dataclasses import asdict, replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import van_de_graaff as engine

_URL = "https://en.wikipedia.org/wiki/Van_de_Graaff_generator"
_BALL = Source(
    cite="Wikipedia, “Van de Graaff generator”, §Description",
    url=_URL,
    quote="For air at standard temperature and pressure (STP) the breakdown field is about 30 kV/cm. Therefore, a polished spherical electrode "
    "30 centimetres (12 in) in diameter could be expected to develop a maximal voltage Vmax = R·Emax of about 450 kV.",
)
_CAPACITY = Source(
    cite="Wikipedia, “Capacitance”, §Self capacitance",
    url="https://en.wikipedia.org/wiki/Capacitance",
    quote='Example values of self-capacitance are: for the top "plate" of a van de Graaff generator, typically a sphere 20 cm in radius: '
    "22.24 pF",
)
_BELT = Source(
    cite="A. C. M. de Queiroz (Universidade Federal do Rio de Janeiro), “Maximum electric field”",
    url="https://www.coe.ufrj.br/~acmq/efield.html",
    quote="Its current would be the product of the maximum charge density and the area per second moved by the belt.",
)
_DAY = Source(
    cite="Case Western Reserve University, Department of Physics, “Van de Graaff demonstration”, Theory",
    url="https://case.edu/artsci/phys/courses/demos/vdgfthe.htm",
    quote="On a dry day, a current of about 5 microamperes can be produced. This charges the top terminal to about 150 kV before leakage "
    "through the atmosphere limits the charging process.",
)
_TAU = Source(
    cite="Wikipedia, “RC time constant”",
    url="https://en.wikipedia.org/wiki/RC_time_constant",
    quote="It is the time required to charge the capacitor, through the resistor, from an initial charge voltage of zero to approximately "
    "63.2% of the value of an applied DC voltage",
)
_PULL = Source(
    cite="Wikipedia, “Electrostatics”, §Electrostatic pressure",
    url="https://en.wikipedia.org/wiki/Electrostatics",
    quote="In terms of the field just outside the surface, the force is equivalent to a pressure given by: P = (ε₀/2)(E·n̂)²",
)
_THICK = Source(
    cite="E. M. Cottington, R. H. Kissinger, W. S. Tolgyesi, “Observations on female scalp hair population, distribution, and diameter”, "
    "J. Soc. Cosmet. Chem. 28 (1977), 219, synopsis",
    url="https://library.scconline.org/v028n05/13",
    quote="The average number of fibers per square cm was above 200 … The average fiber diameter for the group was about 70 μm",
)
_DENSE = Source(
    cite="M.-S. Wu, “A simple method for measurement of hair volume”, J. Soc. Cosmet. Chem. 33 (1982), 85, table V",
    url="https://library.scconline.org/v033n02/39",
    quote="Density (g/cm³) of Hair in Various Relative Humidities … Average ± S.D. 1.32 ± 0.005",
)

_PAGE = engine.Machine()
_LARGER = replace(_PAGE, radius_cm=20.0)
_MOST = replace(_PAGE, charge_uc=26.55)
_DRY = replace(_PAGE, leak_gohm=30.0)
_EPSILON = 8.8541878188e-12


def _hair_kv() -> float:
    """``U = r·√(2n·m·g/ε₀)`` by hand: five hairs of 20 cm to the square centimetre, on the ball of 15 cm."""
    mass = 1320 * math.pi * 35e-6**2 * 0.2
    return 0.15 * math.sqrt(2 * 50_000 * mass * 9.80665 / _EPSILON) / 1000


def _setting(machine: engine.Machine, **more: float) -> dict[str, float | str]:
    return {**asdict(machine), **more}


CASES: tuple[Case, ...] = (
    Case(
        key="ball",
        unit="kV",
        expected=lambda: 450.0,
        measured=lambda: engine.figures(_PAGE, 0.0).spark_kv,
        # The same product, 15 cm · 30 kV/cm.
        tolerance=1e-9,
        sources=(_BALL,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="capacity",
        unit="pF",
        expected=lambda: 22.24,
        measured=lambda: engine.figures(_LARGER, 0.0).capacity_pf,
        # The source has four digits, the last a little low: 4πε₀ · 20 cm is 22.253 pF.
        tolerance=1e-3,
        sources=(_CAPACITY,),
        setting=_setting(_LARGER),
    ),
    Case(
        key="belt",
        unit="µA",
        # ε₀ · 3 MV/m on 5 cm · 5 m/s of belt a second.
        expected=lambda: _EPSILON * 3e6 * 0.05 * 5 * 1e6,
        measured=lambda: engine.figures(_MOST, 0.0).current_ua,
        # The source rounds the density to 26.55 µC/m²; ε₀E is 26.563.
        tolerance=1e-3,
        sources=(_BELT,),
        setting=_setting(_MOST),
    ),
    Case(
        key="dryday",
        unit="kV",
        expected=lambda: 150.0,
        measured=lambda: engine.figures(_DRY, 0.0).full_kv,
        tolerance=1e-9,
        sources=(_DAY,),
        derived=True,
        setting=_setting(_DRY),
    ),
    Case(
        key="climb",
        unit="kV",
        expected=lambda: 100 * (1 - math.exp(-1)),
        measured=lambda: engine.advance(_PAGE, 0.0, 20e9 * 4 * math.pi * _EPSILON * 0.15)[0],
        tolerance=1e-9,
        sources=(_TAU, _CAPACITY),
        derived=True,
        setting=_setting(_PAGE, kv=63.2),
    ),
    Case(
        key="stands",
        unit="kV",
        expected=_hair_kv,
        measured=lambda: engine.figures(_PAGE, 0.0).hair_kv,
        tolerance=1e-9,
        sources=(_PULL, _THICK, _DENSE),
        derived=True,
        setting=_setting(_PAGE, kv=50.4),
    ),
)
