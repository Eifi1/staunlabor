"""How strong an electromagnet can be, checked: what a tesla costs across a millimetre, the pull of a field of one tesla, the fitted
curve of the steel (derived), what twice the current brings once the iron is full (derived), the same heat from two windings
(derived), and the least current that holds a car (derived).

What is measured is the engine's :func:`lifting_magnet.figures`, which the browser port (``simulate/electromagnet.ts``) is held to.
No case holds the pull itself to a built magnet: the makers' tables do not give the winding and the iron's measures.
"""

from __future__ import annotations

import math
from dataclasses import asdict, replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import lifting_magnet as engine

_ELECTROMAGNET = "https://en.wikipedia.org/wiki/Electromagnet"
_GAP = Source(
    cite="Wikipedia, “Electromagnet”, Magnetic field in magnetic circuit",
    url=_ELECTROMAGNET,
    quote="Given an air gap of 1mm, a magnetomotive force of about 796 ampere-turns is required to produce a magnetic field of 1 T.",
)
_PRESSURE = Source(
    cite="Wikipedia, “Electromagnet”, Force exerted by magnetic field",
    url=_ELECTROMAGNET,
    quote="at 1 T the magnetic pressure is approximately 4 standard atmospheres",
)
_STEEL = Source(
    cite="A. Skarlatos and T. Theodoulidis, “Study of the non-linear eddy-current response in a ferromagnetic plate: theoretical "
    "analysis for the 2D case”, arXiv:1709.08380, § 5",
    url="https://arxiv.org/abs/1709.08380",
    quote="the Fröhlich-Kennelly model has been fitted using published data for the 1010 steel yielding α = 206.42 and β = 0.59148.",
)
_FULL = Source(
    cite="Wikipedia, “Electromagnet”, Magnetic core",
    url=_ELECTROMAGNET,
    quote="Once all the domains are aligned, any additional current only causes a slight increase in the strength of the magnetic field.",
)
_HEAT = Source(
    cite="Wikipedia, “Electromagnet”, Ohmic heating",
    url=_ELECTROMAGNET,
    quote="If the area available for windings is filled up, adding more turns requires a smaller diameter of wire, which has higher "
    "resistance, and thus cancels the advantage of using more turns.",
)
_LOOP = Source(cite="Wikipedia, “Electromagnet”, eq. 3", url=_ELECTROMAGNET, quote="NI = B (L_core/μ + L_gap/μ₀)")

_START = engine.Setup()
_MILLIMETRE = replace(_START, gap_mm=0.5)
#: 1800 ampere-turns round 1.2 m of iron: 1500 A/m.
_CURVE = replace(_START, current_a=18.0, turns=100.0, gap_mm=0.0)
_FLAT = replace(_START, current_a=60.0, gap_mm=0.0)
_THIN_WIRE = replace(_START, current_a=15.0, turns=1000.0)


def _steel_t(strength: float) -> float:
    """The source's curve, A/m to T."""
    return strength / (206.42 + 0.59148 * strength)


def _wire_w(s: engine.Setup) -> float:
    """The heat of one long wire: its share of the window, its length turn by turn, I²·R."""
    area = 0.6 * 0.2 * 0.2 / s.turns
    length = s.turns * 2 * math.pi * 0.3
    return s.current_a**2 * 1.72e-8 * length / area


CASES: tuple[Case, ...] = (
    Case(
        key="gap",
        unit="A",
        expected=lambda: 796.0,
        measured=lambda: engine.figures(_MILLIMETRE).gap_a / engine.figures(_MILLIMETRE).field_t,
        # The source rounds: 795.8.
        tolerance=0.001,
        sources=(_GAP,),
        setting=asdict(_MILLIMETRE),
    ),
    Case(
        key="pressure",
        unit="kPa",
        expected=lambda: 4 * 101.325,
        measured=lambda: engine.figures(_START).pressure_kpa / engine.figures(_START).field_t ** 2,
        # "Approximately" 4 atmospheres, 405; the formula gives 398.
        tolerance=0.02,
        sources=(_PRESSURE,),
        setting=asdict(_START),
    ),
    Case(
        key="steel",
        unit="T",
        expected=lambda: _steel_t(1500.0),
        measured=lambda: engine.figures(_CURVE).field_t,
        tolerance=1e-6,
        sources=(_STEEL,),
        derived=True,
        setting=asdict(_CURVE),
    ),
    Case(
        key="doubled",
        unit="%",
        expected=lambda: 100 * ((_steel_t(30_000 / 1.2) / _steel_t(15_000 / 1.2)) ** 2 - 1),
        measured=lambda: (
            100 * (engine.figures(_FLAT).pull_n / engine.figures(replace(_FLAT, current_a=30.0)).pull_n - 1)
        ),
        tolerance=1e-6,
        sources=(_FULL, _STEEL),
        derived=True,
        setting=asdict(_FLAT),
    ),
    Case(
        key="heat",
        unit="W",
        expected=lambda: _wire_w(_START),
        measured=lambda: engine.figures(_THIN_WIRE).heat_w,
        tolerance=1e-6,
        sources=(_HEAT,),
        derived=True,
        setting=asdict(_THIN_WIRE),
    ),
    Case(
        key="least",
        unit="kN",
        expected=lambda: 1.2 * 9.80665,
        measured=lambda: engine.figures(replace(_START, current_a=engine.figures(_START).least_a)).pull_n / 1000,
        tolerance=1e-6,
        sources=(_LOOP,),
        derived=True,
        setting=asdict(replace(_START, current_a=22.5)),
    ),
)
