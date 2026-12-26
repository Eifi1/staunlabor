"""The butterfly's wing, checked: Lorenz's own printed table of 1963, his state of steady turning and the heating from which it is
unstable, Sprott's long calculation of how fast errors grow; derived, how much later the two part for every digit more.

Read on 2026-12-26: E. N. Lorenz, "Deterministic Nonperiodic Flow" (1963), in a copy at the University of Vermont, its pages 135 to 137
and 141; E. N. Lorenz, "Predictability: Does the Flap of a Butterfly's Wings in Brazil Set Off a Tornado in Texas?" (1972); J. C. Sprott,
"Lyapunov Exponent and Dimension of the Lorenz Attractor"; C. Nicolis and G. Nicolis's article "Butterfly effect" in Scholarpedia; the
English Wikipedia's "Lorenz system", "Butterfly effect" and "Lyapunov time".
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import lorenz_attractor as engine

_PAPER = "E. N. Lorenz, 'Deterministic Nonperiodic Flow', J. Atmos. Sci. 20, 130 (1963)"
_PAPER_URL = "https://cdanfort.w3.uvm.edu/research/lorenz-1963.pdf"

_TABLE = Source(
    cite=f"{_PAPER}, table 2, p. 136, and p. 137",
    url=_PAPER_URL,
    quote="0045 0174 0055 0483 … For initial conditions we have chosen a slight departure from the state of no convection, namely (0,1,0). "
    "… In the printed output (but not in the computations) the values of X, Y, and Z are multiplied by ten, and then only those figures "
    "to the left of the decimal point are printed.",
)
_STEADY = Source(
    cite=f"{_PAPER}, p. 135",
    url=_PAPER_URL,
    quote="When r > 1, equations (25)-(27) possess two additional steady-state solutions X = Y = ±√(b(r − 1)), Z = r − 1.",
)
_LIMIT = Source(
    cite=f"{_PAPER}, eq. 34 and p. 136",
    url=_PAPER_URL,
    quote="r = σ(σ + b + 3)(σ − b − 1)⁻¹. This is the critical value of r for the instability of steady convection. … we shall let σ = 10 "
    "and a² = ½, so that b = 8/3. The critical Rayleigh number for instability of steady convection then occurs when r = 470/19 = 24.74.",
)
_SPROTT = Source(
    cite="J. C. Sprott, 'Lyapunov Exponent and Dimension of the Lorenz Attractor' (1997, revised 2005)",
    url="https://sprott.physics.wisc.edu/chaos/lorenzle.htm",
    quote="The values of the Lyapunov exponents are (0.906, 0, -14.572).",
)
_FOLDS = Source(
    cite="Wikipedia, 'Lyapunov time', section 'Use'",
    url="https://en.wikipedia.org/wiki/Lyapunov_time",
    quote="By convention, it is defined as the time for the distance between nearby trajectories of the system to increase by a factor of e. "
    "However, measures in terms of 2-foldings and 10-foldings are sometimes found, since they correspond to the loss of one bit of "
    "information or one digit of precision respectively.",
)


def _page(setup: engine.Setup) -> engine.WingFigures:
    return engine.figures(setup, engine.pair(setup))


def _a_digit() -> float:
    rows = engine.precision()
    return (rows[-1].mean - rows[0].mean) / (len(rows) - 1)


_FIRST = engine.Setup(weather=0, t=0.45)
_CALM = engine.Setup(air="calm", t=50.0)
_WILD = engine.Setup()

CASES: tuple[Case, ...] = (
    Case(
        key="table",
        unit="",
        expected=lambda: 48.3,
        measured=lambda: _page(_FIRST).z,
        # The table's figures are cut off, not rounded: the value lies between 48.3 and 48.4.
        tolerance=0.1 / 48.3,
        sources=(_TABLE,),
        setting=asdict(_FIRST),
    ),
    Case(
        key="steady",
        unit="",
        # √(8/3 · 12) = √32.
        expected=lambda: math.sqrt(8 / 3 * (13 - 1)),
        measured=lambda: abs(_page(_CALM).x),
        tolerance=1e-6,
        sources=(_STEADY,),
        setting=asdict(_CALM),
    ),
    Case(
        key="limit",
        unit="",
        expected=lambda: 470 / 19,
        measured=lambda: _page(_WILD).limit_heat,
        tolerance=1e-9,
        sources=(_LIMIT,),
        setting=asdict(_WILD),
    ),
    Case(
        key="growth",
        unit="",
        expected=lambda: 0.906,
        measured=engine.growth_rate,
        # 2000 units of time against Sprott's million: the average still wavers by a few thousandths.
        tolerance=0.01,
        sources=(_SPROTT,),
        setting=asdict(_WILD),
    ),
    Case(
        key="digit",
        unit="",
        expected=lambda: math.log(10) / 0.906,
        measured=_a_digit,
        # 25 weathers, whose parting times differ by some units each.
        tolerance=0.05,
        sources=(_SPROTT, _FOLDS),
        setting=asdict(_WILD),
        derived=True,
    ),
)
