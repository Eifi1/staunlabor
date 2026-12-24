"""The battery as a rocking chair, checked: what a gram of graphite holds,
against Wikipedia's 372 mAh; what a gram of the cell's cobalt oxide gives when
half its lithium goes, against the 140 mAh of a review of 2025; the charge of a
gram of lithium, against Wikipedia's 13,901 C; the voltage at rest half full,
against the two fits written out again from PyBaMM's parameter set; the current
at which charging ends, against Wikipedia's 3 per cent; and the time of a whole
charge, against an integral over the level (derived).

The page draws the browser port (``simulate/lithium.ts``), held to this engine
by ``engine-cases.json``. The expected values are the sources' numbers or their
formulas worked by another way, never the engine's own functions. The Nobel
Prize's own pages (nobelprize.org) answered 403 and were not read; the Academy's
poster on the same prize was.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import lithium_cell as engine

_URL_LIB = "https://en.wikipedia.org/wiki/Lithium-ion_battery"
_URL_PYBAMM = (
    "https://github.com/pybamm-team/PyBaMM/blob/main/packages/pybamm/src/pybamm/input/parameters/"
    "lithium_ion/Marquis2019.py"
)

_GRAPHITE = Source(
    cite="Wikipedia, “Graphite intercalation compound”, §Lithium graphite intercalation compound",
    url="https://en.wikipedia.org/wiki/Graphite_intercalation_compound",
    quote="The LiC6 GIC, corresponding to alternating Li and graphene sheets, has a theoretical capacity of 372 mAh/g.",
)
_COBALT = Source(
    cite="Q. Li et al., “A comprehensive understanding on the anionic redox chemistry of high-voltage cathode "
    "materials for high-energy-density lithium-ion batteries”, Chem. Soc. Rev. 54 (2025) 3441, §2 (KIT's copy)",
    url="https://publikationen.bibliothek.kit.edu/1000180348/162048993",
    quote="However, although its theoretical capacity reached 274 mA h g−1, the charging voltage in practical "
    "applications is generally controlled at ≈4.2 V, ultimately leading to a sharp decline in capacity to "
    "140 mA h g−1 because of the structural instability and irreversible oxygen redox process occurring at high "
    "voltages.",
)
_GRAM = Source(
    cite="Wikipedia, “Lithium-ion battery”, §Electrochemistry",
    url=_URL_LIB,
    quote="The cell's energy is equal to the voltage times the charge. Each gram of lithium represents Faraday's "
    "constant / 6.941(atomic mass), or 13,901 coulombs.",
)
_REACTIONS = Source(
    cite="Wikipedia, “Lithium-ion battery”, §Electrochemistry",
    url=_URL_LIB,
    quote="The negative electrode half-reaction for the graphite is LiC6 <=> C6 + Li+ + e^- … The positive electrode "
    "half-reaction in the lithium-doped cobalt oxide substrate is CoO2 + Li+ + e- <=> LiCoO2",
)
_FITS = Source(
    cite="PyBaMM, parameter set “Marquis2019”, graphite_mcmb2528_ocp_Dualfoil1998 and lico2_ocp_Dualfoil1998",
    url=_URL_PYBAMM,
    quote="Lithium Cobalt Oxide (LiCO2) Open-circuit Potential (OCP) as a a function of the stoichiometry. The fit is "
    "taken from Dualfoil [1]. … stretch = 1.062 … sto = stretch * sto … u_eq = ( 2.16216 + 0.07645 * np.tanh(30.834 - "
    "54.4806 * sto) + 2.1581 * np.tanh(52.294 - 50.294 * sto) - 0.14169 * np.tanh(11.0923 - 19.8543 * sto) + 0.2051 * "
    "np.tanh(1.4684 - 5.4888 * sto) + 0.2531 * np.tanh((-sto + 0.56478) / 0.1316) - 0.02167 * np.tanh((sto - 0.525) / "
    "0.006) )",
)
_CELL = Source(
    cite="S. G. Marquis et al., “An asymptotic derivation of a single particle model with electrolyte”, §DFN model",
    url="https://arxiv.org/abs/1905.12553",
    quote="These functions and parameters correspond to a cell with a graphite negative electrode, a LiPF6 in EC:DMC "
    "electrolyte, and a lithium-cobalt-oxide positive electrode.",
)
_CCCV = Source(
    cite="Wikipedia, “Lithium-ion battery”, §Constant-current constant-voltage charging",
    url=_URL_LIB,
    quote="During the constant current phase, the charger applies a constant current to the battery at a steadily "
    "increasing voltage. Once the maximum charging voltage is reached, the charger changes to the constant voltage "
    "phase, where the voltage is held steady and the current gradually decreases, until a minimum current threshold is "
    "reached.",
)
_THREE = Source(
    cite="Wikipedia, “Lithium-ion battery”, §Performance",
    url=_URL_LIB,
    quote="Typically, the charge is terminated at 3% of the initial charge current.",
)

_PAGE = engine.Phone()


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's charge, and what the case changes."""
    out: dict[str, float | str] = {"mode": "charge", "current_a": 4.0, "resistance_ohm": 0.05, "start": 0.1}
    out.update(values)
    return out


def _sum(terms: tuple[tuple[float, float, float], ...], x: float) -> float:
    return sum(size * math.tanh((x - middle) / width) for size, middle, width in terms)


def _rest(level: float) -> float:
    """The source's two fits, term by term: ``size·tanh((x − middle)/width)``."""
    x = 0.02 + 0.85 * level
    s = 1.062 * (0.95 - 0.5 * level)
    graphite = _sum(
        (
            (0.0351, 0.286, 0.083),
            (-0.0045, 0.849, 0.119),
            (-0.035, 0.9233, 0.05),
            (-0.0147, 0.5, 0.034),
            (-0.102, 0.194, 0.142),
            (-0.022, 0.9, 0.0164),
            (-0.011, 0.124, 0.0226),
            (0.0155, 0.105, 0.029),
        ),
        x,
    )
    cobalt = _sum(
        (
            (-0.07645, 30.834 / 54.4806, 1 / 54.4806),
            (-2.1581, 52.294 / 50.294, 1 / 50.294),
            (0.14169, 11.0923 / 19.8543, 1 / 19.8543),
            (-0.2051, 1.4684 / 5.4888, 1 / 5.4888),
            (-0.2531, 0.56478, 0.1316),
            (-0.02167, 0.525, 0.006),
        ),
        s,
    )
    return 2.16216 + cobalt - (0.194 + 1.5 * math.exp(-120 * x) + graphite)


def _reaches(volts: float) -> float:
    """The level at which the cell at rest shows ``volts``, by halving on the hand's fits."""
    low, high = 0.0, 1.0
    while high - low > 1e-13:
        middle = 0.5 * (low + high)
        low, high = (middle, high) if _rest(middle) < volts else (low, middle)
    return low


def _whole_charge_s() -> float:
    """``Q·(z₁ − z₀)/I + ∫ R·Q/(4.1 V − U) dz``: 4 A to the limit, then the held voltage to 0.12 A,
    by the midpoint rule over the level."""
    charge = 4.0 * 3600
    turn, last = _reaches(4.1 - 4.0 * 0.05), _reaches(4.1 - 0.03 * 4.0 * 0.05)
    n = 40_000
    step = (last - turn) / n
    held = sum(0.05 * charge / (4.1 - _rest(turn + (k + 0.5) * step)) for k in range(n)) * step
    return charge * (turn - 0.1) / 4.0 + held


def _last_share() -> float:
    """The current a hair before the end, as a share of the charger's."""
    way = engine.course(_PAGE)
    return engine.moment(_PAGE, way, way.end_s * (1 - 1e-9)).current_a / _PAGE.current_a


CASES: tuple[Case, ...] = (
    Case(
        key="graphite",
        unit="mAh/g",
        expected=lambda: 372.0,
        # 96485.33 C/mol / (3.6 C/mAh · 72.066 g/mol) = 371.90 mAh/g.
        measured=lambda: engine.capacity_mah_g(engine.C6_G_MOL),
        # The source is rounded to a whole number.
        tolerance=1e-3,
        sources=(_GRAPHITE, _REACTIONS),
        setting=_setting(),
    ),
    Case(
        key="cobalt",
        unit="mAh/g",
        expected=lambda: 140.0,
        # Half of 273.85 mAh/g: 136.92, 2.2 % under the round 140.
        measured=lambda: engine.CAPACITY_AH * 1000 / engine.cobalt_g(),
        # "About half" against exactly half.
        tolerance=0.03,
        sources=(_COBALT, _REACTIONS),
        setting=_setting(start=0.0),
    ),
    Case(
        key="gram",
        unit="C",
        expected=lambda: 13_901.0,
        # 96485.33/6.94 = 13,902.8 C: the atomic mass today's rounded one.
        measured=lambda: 3600 / engine.lithium_g(1.0),
        tolerance=2e-4,
        sources=(_GRAM,),
        setting=_setting(),
    ),
    Case(
        key="rest",
        unit="V",
        # y = 0.70, x = 0.445: 3.9391 − 0.2110 = 3.7281 V.
        expected=lambda: _rest(0.5),
        measured=lambda: engine.moment(engine.Phone(start=0.5), engine.course(engine.Phone(start=0.5)), 0.0).rest_v,
        # The same fits by another hand: rounding only.
        tolerance=1e-9,
        sources=(_FITS, _CELL),
        setting=_setting(start=0.5),
    ),
    Case(
        key="three_percent",
        unit="",
        expected=lambda: 0.03,
        measured=_last_share,
        # The level is drawn straight over the last step of up to 10 s.
        tolerance=1e-3,
        sources=(_THREE, _CCCV),
        setting=_setting(),
    ),
    Case(
        key="whole_charge",
        unit="s",
        # 42.1 min at 4 A, 49.6 min at 4.1 V.
        expected=_whole_charge_s,
        measured=lambda: engine.course(_PAGE).end_s,
        # Runge-Kutta steps of 10 s against 40,000 slices of the level; the last step is cut straight.
        tolerance=1e-4,
        sources=(_CCCV, _THREE, _FITS),
        derived=True,
        setting=_setting(),
    ),
)
