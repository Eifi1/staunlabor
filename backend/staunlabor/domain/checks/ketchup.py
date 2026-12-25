"""First nothing, then all of it, checked: the flow curve at the end of its measurement, 210 a second (Ha and Choi); the
core that moves as one piece and the mean speed in a tube of 20 mm (Sanfins, Ramos and Naiff's formulas); and, derived,
the widest tube that holds ketchup of 45 Pa, the jolt that ketchup of 65 Pa, the highest value measured on 20 of them,
needs in a tube of 10 mm, and the tilt at which a tube of 20 mm lets go.

Read on 2026-12-25. Of Ha and Choi only the abstract, which has the three values; the paper of Panovská and others in
full. No source has the widest tube, the jolt or the tilt: they follow from the push at the wall. The rested ketchup and
the flowing one are different ketchups, measured in different laboratories; the page says so. How fast the structure
comes back is assumed and is no case here.

The three derived cases are set to ten minutes of rest, the most the page's slider gives. By then the assumed return is
short of the full strength by e^(-10) of the gap, under a ten-thousandth of the result; hence their tolerance.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import yield_stress as engine

_HA = Source(
    cite="S. K. Ha, Y. H. Choi, “Rheological characteristics and viscosity prediction models of tomato ketchup "
    "suspensions”, Korean Journal of Food Science and Technology 20 (1988) 812, abstract (FAO AGRIS)",
    url="https://agris.fao.org/search/en/records/6471cc1bf762bd4124ec5aad",
    quote="At the shear rate of 0-210sec** (-1), tomato ketchup was found to be a thixotropic food product. The values "
    "of flow behavior index, consistency index and yield stress at the shear rate of 0-210sec** (-1), at the "
    "temperature of 30 deg C and at the concentration of 33 %, were 0.2131, 22.5047 Pa sec** (-n), and 8.544 Pa, "
    "respectively.",
)
_LAW = Source(
    cite="Wikipedia, “Herschel–Bulkley fluid”, §Definition",
    url="https://en.wikipedia.org/wiki/Herschel%E2%80%93Bulkley_fluid",
    quote="γ̇ = 0, if τ < τ₀; τ = τ₀ + kγ̇ⁿ, if τ ≥ τ₀, where τ is the shear stress [Pa], τ₀ the yield stress [Pa], k "
    "the consistency index [Pa·sⁿ], γ̇ the shear rate [s⁻¹], and n the flow index [dimensionless].",
)
_PIPE_CITE = "G. Sanfins, F. Ramos, D. Naiff, “Similarity Learning with neural networks” (2024)"
_PIPE_URL = "https://arxiv.org/abs/2410.07214"
_WALL = Source(
    cite=f"{_PIPE_CITE}, on Herschel-Bulkley flow in a pipe",
    url=_PIPE_URL,
    quote="Because τw = τrz(R) = −(∂P/∂z)(R/2), where R = D/2 is the radius of the pipe, it follows that τ0/τw = Rp/R.",
)
_SPEED = Source(
    cite=f"{_PIPE_CITE}, equations 52 and 53",
    url=_PIPE_URL,
    quote="we arrive at the expression for the mean velocity, Ū, given by Ū = (nD/2)(τw/K)^(1/n) J(φ, n), where "
    "J(φ, n) = (1 − φ)^((n+1)/n) [(1 − φ)²/(3n + 1) + 2φ(1 − φ)/(2n + 1) + φ²/(n + 1)].",
)
_DENSITY = Source(
    cite="Wikipedia, “Ketchup”, §Composition, table “USDA ketchup grades”",
    url="https://en.wikipedia.org/wiki/Ketchup",
    quote="Grade: Fancy; Specific gravity: 1.15; Total solids: 33%",
)
_REST = Source(
    cite="Z. Panovská, P. Štern, A. Váchová, D. Lukešová, J. Pokorný, “Textural and flavour characteristics of "
    "commercial tomato ketchups”, Czech Journal of Food Sciences 27 (2009) 165, table 3 (mean, minimum, maximum, "
    "standard deviation)",
    url="https://cjfs.agriculturejournals.cz/pdfs/cjf/2009/03/04.pdf",
    quote="The samples were then analysed both at 23°C and 45°C (a total of 40 results). […] Static yield stress (Pa) "
    "45 25 65 11",
)
_TILT = Source(
    cite="N. Hannink, “This branch of physics explains why ketchup's hard to pour”, Futurity (2016), quoting "
    "A. Stickland, University of Melbourne",
    url="https://www.futurity.org/ketchup-physics-rheology-1321922-2/",
    quote="With the bottle upright, remove the lid and start to tilt the bottle, aiming at the desired location. "
    "Increase the angle until sauce begins to flow.",
)

#: The sources' numbers, written out again by hand, not taken from the engine; g as the page takes it.
_TAU0, _K, _N = 8.544, 22.5047, 0.2131
_WEIGHT = 1150.0 * 9.81
#: What ten minutes of rest leave open, see above.
_RESTED = 1e-4
#: Where the flow curve's measurement ends, Pa, and the tube whose wall has that stress, mm.
_END_PA = _TAU0 + _K * 210.0**_N
_END_MM = 1000 * 4 * _END_PA / _WEIGHT
_AT_20 = _WEIGHT * 0.010 / 2


def _mean_speed() -> float:
    """The source's mean velocity in a tube of 20 mm, upside down, mm/s."""
    phi = _TAU0 / _AT_20
    j = (1 - phi) ** ((_N + 1) / _N) * (
        (1 - phi) ** 2 / (3 * _N + 1) + 2 * phi * (1 - phi) / (2 * _N + 1) + phi**2 / (_N + 1)
    )
    return 1000 * _N * 0.020 / 2 * (_AT_20 / _K) ** (1 / _N) * j


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's tube, its ketchup rested for ten minutes, and what the case changes."""
    out: dict[str, float | str] = {
        "diameter_mm": 14.0,
        "tilt_deg": 90.0,
        "rest_pa": 45.0,
        "wait_min": 10.0,
        "jolt_g": 1.0,
    }
    out.update(values)
    return out


def _at(**values: float) -> engine.KetchupFigures:
    return engine.figures(engine.Tube(**{**_setting(), **values}))  # type: ignore[arg-type]


CASES: tuple[Case, ...] = (
    Case(
        key="curve",
        unit="1/s",
        # 8.544 + 22.5047 · 210^0.2131 = 78.87 Pa, at the wall of a tube 27.97 mm across.
        expected=lambda: 210.0,
        measured=lambda: _at(diameter_mm=_END_MM).wall_per_s,
        tolerance=1e-9,
        sources=(_HA, _LAW, _WALL),
        setting=_setting(diameter_mm=_END_MM),
    ),
    Case(
        key="core",
        unit="",
        # 8.544 / 56.41 = 0.1515.
        expected=lambda: _TAU0 / _AT_20,
        measured=lambda: _at(diameter_mm=20.0).core,
        tolerance=1e-9,
        sources=(_WALL, _HA, _DENSITY),
        setting=_setting(diameter_mm=20.0),
    ),
    Case(
        key="speed",
        unit="mm/s",
        # φ = 0.1515, (56.41/22.5047)^(1/0.2131) = 74.5 a second, J = 0.251: 39.8 mm/s.
        expected=_mean_speed,
        measured=lambda: 1000 * _at(diameter_mm=20.0).speed_m_s,
        tolerance=1e-9,
        sources=(_SPEED, _HA, _DENSITY),
        setting=_setting(diameter_mm=20.0),
    ),
    Case(
        key="widest",
        unit="mm",
        # D = 4 · 45 / (1150 · 9.81) = 15.955 mm.
        expected=lambda: 1000 * 4 * 45.0 / _WEIGHT,
        measured=lambda: _at().widest_mm or 0.0,
        tolerance=_RESTED,
        sources=(_WALL, _REST, _DENSITY),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="jolt",
        unit="g",
        # 65 Pa against 28.20 Pa in a tube of 10 mm: 2.305 weights, one of them its own.
        expected=lambda: 65.0 / (_WEIGHT * 0.005 / 2) - 1,
        measured=lambda: _at(diameter_mm=10.0, rest_pa=65.0).least_jolt_g,
        tolerance=_RESTED,
        sources=(_WALL, _REST, _DENSITY),
        derived=True,
        setting=_setting(diameter_mm=10.0, rest_pa=65.0),
    ),
    Case(
        key="tilt",
        unit="°",
        # sin α = 45/56.41: 52.92 degrees.
        expected=lambda: math.degrees(math.asin(45.0 / _AT_20)),
        measured=lambda: _at(diameter_mm=20.0).steepest_deg or 0.0,
        tolerance=_RESTED,
        sources=(_WALL, _REST, _TILT),
        derived=True,
        setting=_setting(diameter_mm=20.0),
    ),
)
