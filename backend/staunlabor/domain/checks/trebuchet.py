"""The falling weight that throws, checked: the energy the machine gives back
between its start and hanging at rest; how gently the weight begins to fall; the
range and the share of the energy in the ball of one machine that Horsdal
computed on his own (arXiv:2303.01306, table 3); and what the air takes from the
range, against the estimate in arXiv:2502.19442.

Read: both papers in full. Not read: Denny's "Siege engine dynamics" (Eur. J.
Phys. 26, 561, 2005) itself, whose large standard machine the first paper computes
again; the tests hold the engine to it (425 m, 64 m/s, 48.4 %) and to the
laboratory machine of the second (42.8 m and 32.2 m), which the page's sliders do
not reach.

The expected values are the sources' formulas worked by hand and the numbers of
their tables; none is the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import trebuchet as engine

_CITE_OPT = "E. Horsdal, “The swinging counterweight trebuchet. On scaling and optimization”, arXiv:2303.01306"
_URL_OPT = "https://arxiv.org/abs/2303.01306"
_CITE_LAB = (
    "E. Horsdal, F. D. Johnsen, J. Rasmussen, “The swinging counterweight trebuchet. Experiments on inner movement and "
    "ranges”, arXiv:2502.19442"
)
_URL_LAB = "https://arxiv.org/abs/2502.19442"

_FALL = Source(
    cite=f"{_CITE_OPT}, §2, Eq. 3",
    url=_URL_OPT,
    quote="The change of potential energy from a shot is initiated and until the engine has come to rest again is "
    "∆U = (ML2 − mb LCM)g(1 + cos θi)",
)
_START = Source(
    cite=f"{_CITE_OPT}, §3",
    url=_URL_OPT,
    quote="Therefore, FH = −Mg before a shot is initiated (aCW = 0), but immediately after "
    "FH = −Mg (1 − L2 sin²θi (ML2 − mb LCM)/(ML2² sin²θi + Ib + mL1² cos²θi))",
)
_TABLE = Source(
    cite=f"{_CITE_OPT}, §7.1, table 3, fourth row (Sa)",
    url=_URL_OPT,
    # The row's columns: R m, T kJ, L1 m, L2 m, L4 m, D m, M tons, mb kg, ǫ %, v m/s, h m, A.
    # The row's columns: R m, T kJ, L1 m, L2 m, L4 m, D m, M tons, mb kg, ǫ %, v m/s, h m, A.
    quote="Table 3. Optimized trebuchets with θi = 30°, F = 2/3 and m = 50kg stones. … Fourth row: Siege of Saone. "
    "Sa (-20) 250 66.0 4.72 0.85 4.19 0.28 5.16 242 91.4 49.1 11.7 39.7°",
)
_SHARE = Source(
    cite=f"{_CITE_OPT}, §3, Eq. 7",
    url=_URL_OPT,
    quote="The efficiency of the engine ǫ and, for the projectile, the scaled range ρ and kinetic energy at target τe "
    "are ǫ = T/∆U",
)
_AIR = Source(
    cite=f"{_CITE_LAB}, appendix B.2, Eqs. B.5 and B.6",
    url=_URL_LAB,
    quote="With ρa = 1.225kg/m3, ρs = 2700kg/m3 and C = 0.5 we find in SI units Q/E = 6.2 · 10−4 E/m^4/3 = "
    "3 · 10−3 R/m^1/3. … ∆R/R = ½ Q/E … slightly overestimate the reductions",
)

#: The page's machine, written out again.
_G = 9.80665
_L1, _L2, _BEAM = 4.72, 0.85, 242.0
_THETA = math.radians(30.0)
_BALANCE = (_L1 - _L2) / 2
_INERTIA = _BEAM * (_L1**2 - _L1 * _L2 + _L2**2) / 3


def _setting(weight_kg: float = 5160.0, ball_kg: float = 50.0, hook_deg: float = 60.5) -> dict[str, float | str]:
    return {"weight_kg": weight_kg, "ball_kg": ball_kg, "sling_m": 4.19, "hook_deg": hook_deg}


def _given_back_kj(weight_kg: float) -> float:
    """What the weight and the beam hold at the start more than hanging at rest."""
    s = engine.Setup(weight_kg=weight_kg)
    start = engine.run(engine.MACHINE, s)[0].y
    first = engine.energies(engine.MACHINE, s, start)
    rest = engine.energies(engine.MACHINE, s, (math.pi, 0.0, 0.0, 0.0, 0.0, 0.0))
    return (first.to_fall + first.weight + first.beam - rest.to_fall - rest.weight - rest.beam) / 1000


def _first_push(weight_kg: float, ball_kg: float) -> float:
    """The weight's speed downwards after the first step of the throw, over the step."""
    s = engine.Setup(weight_kg=weight_kg, ball_kg=ball_kg)
    return -engine.weight_at(engine.MACHINE, engine.run(engine.MACHINE, s)[1].y)[3] / engine.STEP_S


def _first_fall(weight_kg: float, ball_kg: float) -> float:
    lever, moved = math.sin(_THETA) ** 2, weight_kg * _L2**2
    turned = moved * lever + _INERTIA + ball_kg * _L1**2 * math.cos(_THETA) ** 2
    return _G * _L2 * lever * (weight_kg * _L2 - _BEAM * _BALANCE) / turned


def _page() -> engine.ThrowFigures:
    return engine.figures(engine.MACHINE, engine.Setup())


CASES: tuple[Case, ...] = (
    Case(
        key="fall",
        unit="kJ",
        # (3000 · 0.85 − 242 · 1.935) · 9.80665 · (1 + cos 30°) = 2081.7 · 18.2995 = 38 095 J.
        expected=lambda: (3000.0 * _L2 - _BEAM * _BALANCE) * _G * (1 + math.cos(_THETA)) / 1000,
        measured=lambda: _given_back_kj(3000.0),
        # The same heights by another way.
        tolerance=1e-9,
        sources=(_FALL,),
        setting=_setting(weight_kg=3000.0, hook_deg=72.5),
    ),
    Case(
        key="start",
        unit="m/s²",
        # 9.80665 · 0.85 · 0.25 · 8031.7/(1806.25 + 1531.8 + 1670.9) = 3.341.
        expected=lambda: _first_fall(10_000.0, 100.0),
        measured=lambda: _first_push(10_000.0, 100.0),
        # Read from the first thousandth of a second, not at once.
        tolerance=1e-3,
        sources=(_START,),
        setting=_setting(weight_kg=10_000.0, ball_kg=100.0, hook_deg=65.0),
    ),
    Case(
        key="reach",
        unit="m",
        expected=lambda: 250.0,
        measured=lambda: _page().range_m,
        # The table's lengths are rounded to a centimetre, and it lets go a little earlier or later than the page.
        tolerance=0.005,
        sources=(_TABLE,),
        setting=_setting(),
    ),
    Case(
        key="share",
        unit="%",
        expected=lambda: 91.4,
        measured=lambda: 100 * _page().efficiency,
        # As above.
        tolerance=0.005,
        sources=(_TABLE, _SHARE),
        setting=_setting(),
    ),
    Case(
        key="air",
        unit="m",
        # 250 · (1 − ½ · 0.003 · 250/50^⅓) = 250 · 0.8982 = 224.6.
        expected=lambda: 250.0 * (1 - 0.5 * 3e-3 * 250.0 / 50.0 ** (1 / 3)),
        measured=lambda: _page().air_range_m,
        # The source calls its own estimate a little too large; the page follows the flight step by step.
        tolerance=0.02,
        sources=(_AIR,),
        setting=_setting(),
    ),
)
