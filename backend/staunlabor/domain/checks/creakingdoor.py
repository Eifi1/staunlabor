"""The creaking door, checked: the speed at which the jerks end against F.-J. Elmer's approximation for a box on a spring, the
pull at which the box comes loose, a box whose friction at rest is no greater than in sliding, the speed of least friction from its slope (derived),
and the fault's blocks against the plate they hang on (derived).

What is measured is the engine's :func:`stick_slip.figures`, :func:`stick_slip.record` and :func:`stick_slip.fault`, which the browser
port (``simulate/creakingdoor.ts``) is held to. No source with a measured hinge was found, so nothing here is held to a real door.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import stick_slip as engine

_ELMER = "F.-J. Elmer, “Nonlinear dynamics of dry friction”, Journal of Physics A (1997), arXiv chao-dyn/9707004"
_URL = "https://arxiv.org/abs/chao-dyn/9707004"
_LIMIT = Source(
    cite=_ELMER + ", equation 2",
    url=_URL,
    quote="there will be always a critical velocity vc above which stick-slip motion disappears. This is an everyday experience: "
    "Squeaking of doors can be avoided by moving them faster. … v_c = (F_S − F_K0)/√(2πγ√(κM)) + O(√γ)",
)
_HOLD = Source(
    cite=_ELMER,
    url=_URL,
    quote="The maximum amplitude of the stick-slip oscillation [i.e., max_t x(t)] is a monotonically increasing function of v0 which "
    "starts at F_S/κ for v0 = 0.",
)
_LESS = Source(
    cite=_ELMER,
    url=_URL,
    quote="Stick-slip motion requires a kinetic friction F_K which is strictly less than the static one.",
)
_STABLE = Source(
    cite=_ELMER,
    url=_URL,
    quote="The continuously sliding state exists for all values of v0 but it is stable only if F_K′ ≡ dF_K(v0)/dv0 > 0.",
)
_CHAIN = Source(
    cite="T. Mori and H. Kawamura, “Simulation study of the one-dimensional Burridge-Knopoff model of earthquakes”, equation 1",
    url="https://arxiv.org/abs/physics/0504218",
    quote="It consists of a 1D array of N identical blocks, which are mutually connected with the two neighboring blocks via the elastic "
    "springs of the elastic constant kc, and are also connected to the moving plate via the springs of the elastic constant kp.",
)

_PAGE = engine.Box()
_SLOW = engine.Box(speed_m_s=0.02)
_OILED = engine.Box(stick_mu=0.3)
_LOAD_N = _PAGE.mass_kg * engine.G0


def _critical_m_s() -> float:
    drop = _LOAD_N * (_PAGE.stick_mu - 0.3)
    return drop / math.sqrt(2 * math.pi * 1.5 * math.sqrt(_PAGE.spring_n_m * _PAGE.mass_kg))


def _least_friction_m_s() -> float:
    """The root of ``dF/dw = c − s·ΔF/(w₀·(1 + w/w₀)²)``, by halving."""
    low, high = 0.0, 1.0
    for _ in range(60):
        w = (low + high) / 2
        if 1.5 - 0.3 * 0.2 * _LOAD_N / (0.03 * (1 + w / 0.03) ** 2) < 0:
            low = w
        else:
            high = w
    return low


def _sticking_readings() -> float:
    """How many of 1000 readings find the box at rest on the belt, after it has once come loose."""
    _, end = engine.record(_OILED, engine.State(0.0, _OILED.speed_m_s, True), 500)
    readings, _ = engine.record(_OILED, end, 1000)
    return float(sum(state.sticks for state in readings))


def _pace() -> float:
    """How far a block of the fault went on the average between its first quake kept and its last, against the plate's way."""
    quakes = engine.fault()
    way = quakes[-1].plate - quakes[0].plate
    return sum(quake.slip for quake in quakes[1:]) / engine.BLOCKS / way


CASES: tuple[Case, ...] = (
    Case(
        key="limit",
        unit="m/s",
        expected=_critical_m_s,
        measured=lambda: engine.figures(_PAGE).jerk_until_m_s,
        # Partly luck: the formula is an approximation for weak damping, γ ≪ √(κM), and here γ is 0.19 of that. Solved exactly, Elmer's
        # friction ends the jerks at 0.1765 m/s; the page's drops only in part as the box comes loose, which lifts the limit to 0.223.
        tolerance=0.05,
        sources=(_LIMIT,),
        setting=asdict(_PAGE),
    ),
    Case(
        key="hold",
        unit="N",
        expected=lambda: 0.5 * _LOAD_N,
        measured=lambda: jerk.most_n if (jerk := engine.figures(_SLOW).jerk) else 0.0,
        # The formula is for a belt at a standstill; at 2 cm/s the box is carried on a little while it comes loose.
        tolerance=0.01,
        sources=(_HOLD,),
        setting=asdict(_SLOW),
    ),
    Case(
        key="oiled",
        unit="",
        expected=lambda: 0.0,
        measured=_sticking_readings,
        tolerance=0.0,
        sources=(_LESS,),
        setting=asdict(_OILED),
    ),
    Case(
        key="least",
        unit="m/s",
        expected=_least_friction_m_s,
        measured=lambda: engine.figures(_PAGE).glide_from_m_s,
        tolerance=1e-6,
        sources=(_STABLE,),
        derived=True,
        setting=asdict(_PAGE),
    ),
    Case(
        key="pace",
        unit="",
        expected=lambda: 1.0,
        measured=_pace,
        # A block may lag behind the plate by what its spring holds, about one unit in the fifteen the plate goes.
        tolerance=0.05,
        sources=(_CHAIN,),
        derived=True,
        setting={},
    ),
)
