"""The spinner in the hand, checked: how much longer it runs in thin air, and how far it turns before it stands,
against the measurement of A. Somogyi, A. Kelemen, J. Mellár and R. Mingesz; the moment of inertia, the energy of
the flick and the torque of the turning hand against the formulas of Wikipedia; and the run without any air
against the logarithm that the two brakes of the bearing alone give (derived).

**The two measured cases are no independent proof**: the page's three brakes are fitted to the speeds of the same
measurement (figure 7, right), so what they show is how far a model with three numbers carries. The way turned is
the figure's left half, read off here at the end of the five runs in air: some 3050 rad.

There is no route: the page asks the port (``simulate/spinner.ts``), held to this engine by
``engine-cases.json``. The expected values are the sources' numbers and formulas worked by hand.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import hand_spinner as engine

_PAPER = "https://ojs.elte.hu/cejntrep/article/download/515/1563/3038"
_CITE = (
    "A. Somogyi, A. Kelemen, J. Mellár, R. Mingesz, “Investigation of the Rotational Motion of the Fidget Spinner by "
    "Means of Technical Informatics”, Central-European Journal of New Technologies in Research, Education and Practice "
    "3(1), 2021"
)

_LONGER = Source(
    cite=f"{_CITE}, §5",
    url=_PAPER,
    quote="Comparing the graphs, it can be seen that starting from the same speed, free rotation takes about 40 seconds "
    "longer under vacuum. This suggests that air drag was involved in braking the movement of the toy. At the same "
    "time, there is a significant braking effect in vacuum, which is caused by the time-dependent friction of our "
    "bearing.",
)
_GRAPHS = Source(
    cite=f"{_CITE}, §5, figure 7",
    url=_PAPER,
    quote="The graphs in Figure 7 display the rotation angle and the angular velocity of the fidget spinner as a "
    "function of time. The results of five measurements at normal atmospheric pressure and five control measurements "
    "at 17% vacuum (17 kPa) are compared.",
)
_DISC = Source(
    cite="Wikipedia, “List of moments of inertia”",
    url="https://en.wikipedia.org/wiki/List_of_moments_of_inertia",
    quote="Thin, solid disk of radius r and mass m. … I_z = ½ m r²",
)
_AXES = Source(
    cite="Wikipedia, “Parallel axis theorem”, §Mass moment of inertia",
    url="https://en.wikipedia.org/wiki/Parallel_axis_theorem",
    quote="the moment of inertia I with respect to the new axis is related to I_cm by I = I_cm + md².",
)
_ENERGY = Source(
    cite="Wikipedia, “Rotational energy”",
    url="https://en.wikipedia.org/wiki/Rotational_energy",
    quote="E_rotational = Iω²/2 … The mechanical work required for or applied during rotation is the torque times the "
    "rotation angle.",
)
_TORQUE = Source(
    cite="Wikipedia, “Precession”, §Classical (Newtonian)",
    url="https://en.wikipedia.org/wiki/Precession",
    quote="The general equation that relates the torque to the rate of change of angular momentum is: τ = dL/dt … the "
    "angular velocity of precession is given by: ω_p = … = τ/(I_s ω_s sin(θ))",
)

#: The page's spinner by hand: three discs of 12 g, 11 mm in radius, at 28 mm, and a disc of 15 g of 28 mm: g·cm².
_INERTIA_G_CM2 = 3 * (0.5 * 12 * 1.1**2 + 12 * 2.8**2) + 0.5 * 15 * 2.8**2
_W0 = 1050 * 2 * math.pi / 60


def _setting(**values: float) -> dict[str, float | str]:
    page: dict[str, float | str] = {
        "weight_g": 12.0,
        "distance_mm": 28.0,
        "start_rpm": 1050.0,
        "air_kpa": 101.325,
        "bearing": 1.0,
        "turn_s": 0.5,
    }
    return page | values


def _longer() -> float:
    return engine.figures(engine.Setup(air_kpa=17.0)).stop_s - engine.figures(engine.Setup()).stop_s


CASES: tuple[Case, ...] = (
    Case(
        key="longer",
        unit="s",
        expected=lambda: 40.0,
        measured=_longer,
        # A measurement the model misses at the end of the run, where the real bearing brakes harder: 30 s, 25 % less.
        tolerance=0.3,
        sources=(_LONGER,),
        setting=_setting(air_kpa=17.0),
    ),
    Case(
        key="turned",
        unit="",
        # 3050 rad, read off the figure at the end of the runs in air: 485 turns.
        expected=lambda: 3050 / (2 * math.pi),
        measured=lambda: engine.figures(engine.Setup()).turns,
        # The five runs themselves end between some 2950 and 3100 rad; the page 2.4 % off.
        tolerance=0.04,
        sources=(_GRAPHS,),
        setting=_setting(),
    ),
    Case(
        key="inertia",
        unit="g cm²",
        # 3 · (7.26 + 94.08) + 58.8 = 362.82 g cm².
        expected=lambda: _INERTIA_G_CM2,
        measured=lambda: engine.figures(engine.Setup()).inertia_kg_m2 * 1e7,
        tolerance=1e-9,
        sources=(_DISC, _AXES),
        setting=_setting(),
    ),
    Case(
        key="energy",
        unit="J",
        # ½ · 3.6282·10⁻⁵ · 109.96² = 0.2193 J.
        expected=lambda: 0.5 * _INERTIA_G_CM2 * 1e-7 * _W0**2,
        measured=lambda: engine.figures(engine.Setup()).energy_j,
        tolerance=1e-9,
        sources=(_ENERGY,),
        setting=_setting(),
    ),
    Case(
        key="hand",
        unit="mN m",
        # 3.6282·10⁻⁵ · 109.96 · π/0.5 = 25.07 mN m, the axles at right angles.
        expected=lambda: _INERTIA_G_CM2 * 1e-7 * _W0 * math.pi / 0.5 * 1000,
        measured=lambda: engine.figures(engine.Setup()).torque_n_m * 1000,
        tolerance=1e-9,
        sources=(_TORQUE,),
        setting=_setting(),
    ),
    Case(
        key="bare",
        unit="s",
        # ln(1 + 0.0128 · 109.96/0.28)/0.0128 = 140.3 s.
        expected=lambda: math.log(1 + 0.0128 * _W0 / 0.28) / 0.0128,
        measured=lambda: engine.figures(engine.Setup(air_kpa=0.0)).stop_s,
        tolerance=1e-9,
        sources=(_GRAPHS,),
        derived=True,
        setting=_setting(air_kpa=0.0),
    ),
)
