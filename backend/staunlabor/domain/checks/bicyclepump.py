"""The bicycle pump gets warm, checked: OpenStax's engine cylinder squeezed to a sixth, McDonald's tyre of 200 strokes and the pressure
it would keep with its heat, and, derived, the hand's part of a stroke's work and the push at the end.

What is measured is the engine's :func:`adiabatic_pump.figures`, which the browser port (``simulate/bicyclepump.ts``) is held to.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import adiabatic_pump as engine

_ATM_BAR = 1.01325

_MCDONALD = "K. T. McDonald, “Thermodynamics of a Tire Pump” (Princeton University, 2007, updated 2022)"
_MCDONALD_URL = "https://web.archive.org/web/20261008031628/https://kirkmcd.princeton.edu/examples/tirepump.pdf"
_EXAMPLE = Source(
    cite=f"{_MCDONALD}, §2.2, example",
    url=_MCDONALD_URL,
    quote="Then, N = 200 strokes, Pmax = 4.65 atm, Tmax = 465K = 192C, and W ≈ 41, 000 J.",
)
_STROKE = Source(
    cite=f"{_MCDONALD}, §2.2, eq. (14): W = PA·Vp·(7/2·(P/PA)^(2/7) − 5/2)",
    url=_MCDONALD_URL,
    quote="So, the total work required to accomplish the ith stroke is",
)
_ENGINE = Source(
    cite="OpenStax, University Physics Volume 2, §3.6, example 3.7: 20 °C and 1.00 × 10⁵ N/m² squeezed from 240 to 40 cm³, "
    "to 1.23 × 10⁶ N/m²",
    url="https://openstax.org/books/university-physics-volume-2/pages/3-6-adiabatic-processes-for-an-ideal-gas",
    quote="From the ideal gas law, the temperature of the mixture after the compression is … 600 K = 328 °C.",
)
_PUMP = Source(
    cite="OpenStax, University Physics Volume 2, chapter 3, additional problem 83",
    url="https://openstax.org/books/university-physics-volume-2/pages/3-additional-problems",
    quote="A hand-driven tire pump has a piston with a 2.50-cm diameter and a maximum stroke of 30.0 cm. (a) How much work do you do "
    "in one stroke if the average gauge pressure is 2.4 × 10⁵ N/m² (about 35 psi)?",
)

#: A sixth of the volume, 6^1.4 times the pressure, as a gauge shows it.
_SIXTH = engine.Rig(bar=(6**1.4 - 1) * _ATM_BAR)
#: McDonald's tyre: to 3 atm, a hundred times the pump's volume; here the smallest pump, 15 mm across and 10 cm long.
_TYRE = engine.Rig(bar=2 * _ATM_BAR, tyre_l=100 * math.pi * 0.75**2 * 10 / 1000, bore_mm=15.0, stroke_cm=10.0)
_THREE = engine.Rig(bar=2 * _ATM_BAR)
_PUSH = engine.Rig(bar=2.4)
#: The outside pressure times the page's pump of 2.5 cm by 30 cm, J.
_P0V0_J = 101_325 * math.pi * 0.0125**2 * 0.3

CASES: tuple[Case, ...] = (
    Case(
        key="sixth",
        unit="K",
        expected=lambda: 600.0,
        measured=lambda: engine.figures(_SIXTH).hot_c + 273.15,
        # The book starts from 293 K, the page from 293.15 K.
        tolerance=0.001,
        sources=(_ENGINE,),
        setting=asdict(_SIXTH),
    ),
    Case(
        key="strokes",
        unit="",
        expected=lambda: 200.0,
        measured=lambda: engine.figures(_TYRE).strokes,
        tolerance=1e-6,
        sources=(_EXAMPLE,),
        setting=asdict(_TYRE),
    ),
    Case(
        key="kept",
        unit="atm",
        expected=lambda: 4.65,
        measured=lambda: 1 + engine.figures(_THREE).kept_bar / _ATM_BAR,
        # The source rounds 4.656 down.
        tolerance=0.002,
        sources=(_EXAMPLE,),
        setting=asdict(_THREE),
    ),
    Case(
        key="work",
        unit="J",
        expected=lambda: _P0V0_J * (7 / 2 * 3 ** (2 / 7) - 5 / 2) - _P0V0_J,
        measured=lambda: engine.figures(_THREE).quick_j,
        tolerance=1e-6,
        sources=(_STROKE, _PUMP),
        derived=True,
        setting=asdict(_THREE),
    ),
    Case(
        key="push",
        unit="N",
        expected=lambda: 2.4e5 * math.pi * 0.0125**2,
        measured=lambda: engine.figures(_PUSH).force_n,
        tolerance=1e-6,
        sources=(_PUMP,),
        derived=True,
        setting=asdict(_PUSH),
    ),
)
