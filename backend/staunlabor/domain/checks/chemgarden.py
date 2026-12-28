"""The chemical garden, checked: how the width of a stalk follows the flow and how wide one stalk was, against measurements with a syringe pump;
the time between two drops at the tip; and, derived, the jet's width from the whole flow in a closed glass cylinder, what a stalk grows with each drop
and how long it takes to the surface.

The sources were read on 2026-12-28, both papers whole, as the authors' laboratory gives them.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import chemical_garden as engine

_RADIUS = Source(
    cite="S. Thouvenel-Romans, W. van Saarloos and O. Steinbock, “Silica tubes in chemical gardens: Radius selection and its hydrodynamic origin”, "
    "Europhys. Lett. 67 (2004) 42, p. 44",
    url="https://doi.org/10.1209/epl/i2003-10279-7",
    quote="Assuming that R ∝ Q^α, linear regression yields exponents of α = 0.27 ± 0.02 and 0.18 ± 0.02 for jetting and popping growth, respectively.",
)
_FLOW = Source(
    cite="S. Thouvenel-Romans, W. van Saarloos and O. Steinbock, Europhys. Lett. 67 (2004) 42, p. 45 and note 18",
    url="https://doi.org/10.1209/epl/i2003-10279-7",
    quote="i) stick boundary condition v_o(R_cyl) = 0 at the cell wall; ii) continuity of velocity, shear stress and pressure at the fluid interface at R; "
    "iii) no-mean-flow constraint … for the outer fluid … The silicate solution has a viscosity of η_o = 1.74 cP and a density of ρ_o = 1124 kg/m³. "
    "Accordingly, we find that Δρ = 127 kg/m³ − (0.15 kg/mol) c.",
)
_BRIDGE = Source(
    cite="S. Thouvenel-Romans and O. Steinbock, “Oscillatory Growth of Silica Tubes in Chemical Gardens”, J. Am. Chem. Soc. 125 (2003) 4338, figure 4",
    url="https://doi.org/10.1021/ja0298343",
    quote="The tube is grown in the jetting mode ([CuSO4] = 0.05 M) by injection from the lower capillary. It is attracted to the upper capillary that "
    "withdraws liquid from the system at the same rate (5 mL/h). The resulting tube has a diameter of 240 µm",
)
_PERIOD = Source(
    cite="S. Thouvenel-Romans and O. Steinbock, J. Am. Chem. Soc. 125 (2003) 4338, p. 4339 and figure 2",
    url="https://doi.org/10.1021/ja0298343",
    quote="The time interval between subsequent popping events varies around an average value of 5.6 s with a large standard deviation of 2.6 s. … "
    "[CuSO4] = 0.25 M and a flow rate of Q = 3.0 mL/h. The average growth velocity is 62 µm/s (solid line). In general, this velocity shows a "
    "nearly proportional dependence on the flow rate",
)
_FIT = Source(
    cite="S. Thouvenel-Romans and O. Steinbock, J. Am. Chem. Soc. 125 (2003) 4338, figure 3",
    url="https://doi.org/10.1021/ja0298343",
    quote="The solid curve represents the fit of the function QT = 1/(a + b[Cu²⁺]) to the experimental data. It yields the parameters "
    "a = (0.61 ± 0.05) mm⁻³ and b = −(1.6 ± 0.2) × 10⁶ mol⁻¹",
)


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's flow and copper sulfate, and what the case changes."""
    out: dict[str, float | str] = {"flow_ml_h": 7.0, "copper_mol_l": 0.05}
    out.update(values)
    return out


def _stalk(flow: float, copper: float) -> engine.Stalk:
    stalk = engine.figures(engine.Setup(flow, copper)).stalk
    if stalk is None:
        raise ValueError("no stalk at this setting")
    return stalk


def _drop(flow: float, copper: float) -> engine.Drop:
    drop = engine.figures(engine.Setup(flow, copper)).drop
    if drop is None:
        raise ValueError("no drops at this setting")
    return drop


def _flow_through(radius: float) -> float:
    """The flow, mL/h, through a jet of 0.05 mol/L in the closed cylinder: ``v = K·r²/4η + A·ln r + B`` outside, no logarithm inside; the constants from the
    wall, the interface and the water glass that goes nowhere as a whole."""
    wall, inner, outer = 0.011, 0.895e-3 * (1 + 0.7 * 0.05), 1.74e-3
    lifts = (127 - 150 * 0.05) * 9.81
    a = -lifts * radius**2 / (2 * outer)

    def under_log(r: float) -> float:
        return r * r / 2 * math.log(r / wall) - r * r / 4

    ring = wall**2 - radius**2
    k = (
        -a
        * (under_log(wall) - under_log(radius))
        / ((wall**4 - radius**4) / (16 * outer) - wall**2 * ring / (8 * outer))
    )
    at_edge = -k * ring / (4 * outer) + a * math.log(radius / wall)
    middle = at_edge - (k - lifts) * radius**2 / (4 * inner)
    return 3.6e9 * (math.pi * radius**2 * middle + math.pi * radius**4 * (k - lifts) / (8 * inner))


def _whole_flow_um() -> float:
    """The radius, µm, through which 7 mL/h pass."""
    low, high = 1e-6, 1e-3
    for _ in range(50):
        mid = (low + high) / 2
        low, high = (mid, high) if _flow_through(mid) < 7 else (low, mid)
    return 1e6 * low


CASES: tuple[Case, ...] = (
    Case(
        key="power",
        unit="",
        expected=lambda: 0.27,
        measured=lambda: math.log(_stalk(15.0, 0.075).radius_m / _stalk(2.0, 0.075).radius_m) / math.log(7.5),
        # The source's own ± 0.02.
        tolerance=0.02 / 0.27,
        sources=(_RADIUS,),
        setting=_setting(flow_ml_h=15.0, copper_mol_l=0.075),
    ),
    Case(
        key="width",
        unit="µm",
        expected=lambda: 240.0,
        measured=lambda: 2e6 * _stalk(5.0, 0.05).radius_m,
        # One stalk, and a favourable one: the same laboratory's series (EPL, figure 3a, 7 mL/h) has about 200 µm at 0.05 mol/L, where the page has
        # 297. The page's text says so.
        tolerance=0.2,
        sources=(_BRIDGE,),
        setting=_setting(flow_ml_h=5.0),
    ),
    Case(
        key="period",
        unit="s",
        expected=lambda: 5.6,
        measured=lambda: _drop(3.0, 0.25).every_s,
        # The mean of some twenty drops that scatter by 2.6 s.
        tolerance=0.1,
        sources=(_PERIOD,),
        setting=_setting(flow_ml_h=3.0, copper_mol_l=0.25),
    ),
    Case(
        key="jet",
        unit="µm",
        expected=_whole_flow_um,
        measured=lambda: 1e6 * _stalk(7.0, 0.05).radius_m,
        # The page's shorter formula is for a cylinder much wider than the jet: 0.01 % off.
        tolerance=5e-4,
        sources=(_FLOW,),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="step",
        unit="mm",
        # The drop's volume by the fit, mm³, over 3 mL/h in mm³/s, times 0.062 mm/s.
        expected=lambda: 1 / (0.61 - 1.6 * 0.25) / (3000 / 3600) * 0.062,
        measured=lambda: 1000 * _drop(3.0, 0.25).step_m,
        # The page has the fit's two numbers through a force and a density, each rounded.
        tolerance=0.02,
        sources=(_FIT, _PERIOD),
        derived=True,
        setting=_setting(flow_ml_h=3.0, copper_mol_l=0.25),
    ),
    Case(
        key="rise",
        unit="min",
        expected=lambda: 100 / (0.062 * 7 / 3) / 60,
        measured=lambda: _stalk(7.0, 0.05).up_s / 60,
        tolerance=1e-6,
        sources=(_PERIOD,),
        derived=True,
        setting=_setting(),
    ),
)
