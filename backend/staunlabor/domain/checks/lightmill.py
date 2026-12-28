"""The light mill, checked against the two papers that solved its vane's push and drag, against Stokes's drag in dense air, against the light
pressure anybody can work out, and against where a measured plate was pushed most.

The task's two Wikipedia articles name the pressures at which a mill turns but give no formula; the push comes from Tomita, Taguchi and Tsuji
(2026), read whole in arXiv's copy, the drag from the paper before it. Of Selden and others only the abstract was read.

The expected values are the papers' numbers worked by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import crookes_radiometer as engine

_DISK = (
    "T. Tomita, S. Taguchi, T. Tsuji, “Radiometer effect on an infinitely thin circular disk”, arXiv 2610.02896 (2026)"
)
_DISK_URL = "https://arxiv.org/abs/2610.02896"
_TABLE = Source(cite=f"{_DISK}, table II", url=_DISK_URL, quote="1 0.95034 0.95005")
_FORCE = Source(
    cite=f"{_DISK}, §II D",
    url=_DISK_URL,
    quote="Owing to the decomposition, the drag and radiometric contributions to the force are separated in (17); the corresponding terms in "
    "(1) are FU = p0 L2 u∞ fDU and FR = p0 L2 τw fDR /2, respectively.",
)
_LIMIT = Source(
    cite=f"{_DISK}, §IV A",
    url=_DISK_URL,
    quote="This limiting value can be obtained analytically as fDR = −π/2 ≈ −1.5708, and is indicated by the dashed line.",
)
_HALF = Source(cite=f"{_DISK}, table II", url=_DISK_URL, quote="0.5 0.61270 0.61261")
_FLOW = "T. Tomita, S. Taguchi, T. Tsuji, “Slow uniform flow of a rarefied gas past an infinitely thin circular disk”, arXiv 2504.13493 (2025)"
_FLOW_URL = "https://arxiv.org/abs/2504.13493"
_DRAG = Source(cite=f"{_FLOW}, table 1", url=_FLOW_URL, quote="0.5 0.5642 5.3814 (5.3803) 0.4282")
_STOKES = Source(
    cite=f"{_FLOW}, §8",
    url=_FLOW_URL,
    quote="If the flow past a circular disk is considered based on the Stokes equation with no-slip boundary conditions, the force exerted on "
    "the disk is expressed as 𝐹 = 16𝑈𝐿𝜇0 (Payne & Pell 1960; Happel & Brenner 1983).",
)
_LIGHT = Source(
    cite="Wikipedia, “Radiation pressure”, §Radiation pressure from reflection",
    url="https://en.wikipedia.org/wiki/Radiation_pressure",
    quote="In the case of a perfect reflector, this pressure will be identical to the pressure caused by the incident wave … thus doubling the "
    "net radiation pressure on the surface",
)
_SIDES = Source(
    cite="P. Gibbs, “How does a light-mill work?”, Physics FAQ (1996)",
    url="https://math.ucr.edu/home/baez/physics/General/LightMill/light-mill.html",
    quote="The nett result is that there is twice as much radiation pressure on the metal side as on the black.",
)
_AIR = Source(
    cite="Wikipedia, “Mean free path”, §Kinetic theory of gases",
    url="https://en.wikipedia.org/wiki/Mean_free_path",
    quote="with R_specific = k_B/m being the specific gas constant, equal to 287 J/(kg.K) for air.",
)
_PEAK = Source(
    cite="N. Selden and others, “Area and edge effects in radiometric forces”, Physical Review E 79, 041201 (2009), abstract in Purdue’s copy",
    url="https://docs.lib.purdue.edu/aaepubs/3",
    quote="The radiometric force … is shown to be mostly area dependent in the transitional regime where it reaches its maximum at Kn~0.1.",
)

#: The case's vane, m; air at 20 °C: its viscosity, Pa·s, and √(2RT), m/s.
_L = 0.0075
_MU = 2.791e-7 * 293.15**0.7355
_FAST = math.sqrt(2 * 287.05 * 293.15)


def _pressure(kappa: float) -> float:
    """The pressure at which the air is as thin against the vane as a row of the papers' tables, to six digits, as the page sets it."""
    return float(f"{_MU * _FAST / (_L * kappa):.6g}")


def _push_nn(pressure: float, table: float) -> float:
    return 1e9 * 0.5 * pressure * _L**2 * 0.5 / 293.15 * table


def _light_nn() -> float:
    return 1e9 * (2 - 1) * 1000 / 299_792_458 * math.pi * _L**2


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: 3 Pa, full sun, 0.5 K, a vane of 15 mm and the ordinary bearing, and what the case changes."""
    return {"pressure_pa": 3.0, "light_w_m2": 1000.0, "gap_k": 0.5, "vane_mm": 15.0, "friction_nnm": 1.0, **values}


CASES: tuple[Case, ...] = (
    Case(
        key="light",
        unit="nN",
        expected=_light_nn,
        measured=lambda: engine.figures(engine.Setup()).light_nn,
        tolerance=1e-9,
        sources=(_LIGHT, _SIDES),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="push",
        unit="nN",
        expected=lambda: _push_nn(_pressure(1), 0.95034),
        measured=lambda: engine.figures(engine.Setup(pressure_pa=_pressure(1))).gas_nn,
        # The pressure is set to six digits.
        tolerance=1e-5,
        sources=(_TABLE, _FORCE),
        setting=_setting(pressure_pa=_pressure(1)),
    ),
    Case(
        key="thin",
        unit="nN",
        expected=lambda: _push_nn(0.001, math.pi / 2),
        measured=lambda: engine.figures(engine.Setup(pressure_pa=0.001)).gas_nn,
        # The limit is for no air at all; at 0.001 Pa it is reached to half a thousandth.
        tolerance=0.001,
        sources=(_LIMIT, _FORCE),
        setting=_setting(pressure_pa=0.001),
    ),
    Case(
        key="speed",
        unit="1/min",
        expected=lambda: (
            (_push_nn(_pressure(0.5), 0.6127) - _light_nn())
            * 1e-9
            / (_pressure(0.5) * _L**2 * 5.3814)
            * _FAST
            / 0.02
            * 30
            / math.pi
        ),
        measured=lambda: engine.figures(engine.Setup(pressure_pa=_pressure(0.5), friction_nnm=0.0)).rpm,
        # The two papers' tables have five digits.
        tolerance=1e-4,
        sources=(_HALF, _DRAG, _FORCE),
        derived=True,
        setting=_setting(pressure_pa=_pressure(0.5), friction_nnm=0.0),
    ),
    Case(
        key="dense",
        unit="s",
        # The vane's mass, 0.28 kg/m², as if at the arm's end, by Stokes's drag.
        expected=lambda: 0.28 * math.pi * _L**2 * (1 + (_L / 0.02) ** 2 / 4) / (16 * _MU * _L),
        measured=lambda: engine.figures(engine.Setup(pressure_pa=300.0)).settle_s,
        # The engine carries on the last row of a table, where the drag is still 1.2 % below Stokes's.
        tolerance=0.015,
        sources=(_STOKES,),
        setting=_setting(pressure_pa=300.0),
    ),
    Case(
        key="best",
        unit="",
        expected=lambda: 0.1,
        # The way between two hits against the plate's diameter, where the push is greatest.
        measured=lambda: (
            _MU / engine.figures(engine.Setup()).best_pa * math.sqrt(math.pi * 287.05 * 293.15 / 2) / 0.015
        ),
        # "~0.1", other plates in argon and helium, and a hump so flat that at 0.1 the push is still 98 % of the greatest.
        tolerance=0.4,
        sources=(_PEAK, _AIR),
        setting=_setting(pressure_pa=3.255),
    ),
)
