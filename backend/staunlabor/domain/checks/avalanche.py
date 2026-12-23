"""When a slope lets go, checked: the angle at which a slab on a cracked weak
layer starts to slide, for the mean and the greatest friction van Herwijnen and
Heierli measured in 34 field experiments; how a slab at 38 degrees gathers
speed; how many times over the uncracked layer bears it; the avalanche's speed
at the slope's foot against the closed solution; and a slab four times as thick
running twice as fast.

The task's references were written from memory. SLF's pages, Schweizer and
Lütschg's measurements, the chapter by Schweizer et al. and the paper by
Bartelt, Salm and Gruber were read; Voellmy's paper of 1955 and the guidelines
of 1990 were not, their friction values are taken as Bartelt et al. print them.
RAMMS's pages did not answer on 2026-12-23.

The speeds are checked against the model's own equations only: its two friction
numbers were fitted to how far real avalanches ran, and no measured speed of an
avalanche like the page's stands in these sources.

The page draws the browser port (``simulate/avalanche.ts``), held to this
engine by ``engine-cases.json``. The expected values are the sources' formulas
worked by hand, or their printed numbers, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import snow_avalanche as engine

_URL_FRICTION = "https://doi.org/10.1029/2009GL040389"
_FRICTION = (
    "A. van Herwijnen and J. Heierli, “Measurement of crack-face friction in collapsed weak snow layers”, "
    "Geophys. Res. Lett. 36 (2009) L23502"
)
_URL_ISSW = "https://arc.lib.montana.edu/snow-science/objects/issw-2009-0112-0114.pdf"
_ISSW = (
    "A. van Herwijnen and J. Heierli, “Measurements of weak snowpack layer friction”, International Snow Science "
    "Workshop, Davos 2009, pp. 112–114"
)
_URL_VOELLMY = "https://doi.org/10.3189/S002214300000174X"
_VOELLMY = (
    "P. Bartelt, B. Salm and U. Gruber, “Calculating dense-snow avalanche runout using a Voellmy-fluid model with "
    "active/passive longitudinal straining”, J. Glaciol. 45 (1999) 242–254"
)
_URL_GAUME = (
    "https://www.slf.ch/fileadmin/user_upload/WSL/Mitarbeitende/schweizj/"
    "Gaume_etal_Slope_stability_spatial_variability_JGR_2014.pdf"
)

_CLOSE_TO_30 = Source(
    cite=f"{_FRICTION}, abstract",
    url=_URL_FRICTION,
    quote="The results from thirty-four field experiments show that frictional contact forces per unit area are on the "
    "order of 0.6 times the normal stress, equivalent to a friction angle close to 30 degrees. … One implication of our "
    "findings is that the minimum angle for avalanche release does not depend on shear strength, as commonly thought, "
    "but results from crack-face friction which comes into play only as the fracture through the weak layer is already "
    "propagating.",
)
_AT_LEAST_30 = Source(
    cite="WSL Institute for Snow and Avalanche Research SLF, “Avalanche types”, §Slab avalanches",
    url="https://www.slf.ch/en/avalanches/avalanche-science-and-prevention/avalanche-types/",
    quote="Triggering requires the application of an additional load and a slope angle of at least 30°.",
)
_RANGE = Source(
    cite=f"{_ISSW}, §3",
    url=_URL_ISSW,
    quote="The measured values of μ ranged from 0.52 to 0.68 with a mean value of 0.57. This corresponds to friction "
    "angles ranging from 28 to 34 degrees.",
)
_WHUMPF = Source(
    cite=f"{_ISSW}, §4",
    url=_URL_ISSW,
    quote="Immediately below the friction angle, fracture propagation results in a whumpf, while immediately above the "
    "friction angle an avalanche would release.",
)
_ACCELERATION = Source(
    cite=f"{_ISSW}, §2.2, eq. (1)",
    url=_URL_ISSW,
    quote="The acceleration a of the slab is then given by: a = (1/M)(F_g − μF_n) = g(sin θ − μ cos θ) (1) where M is "
    "the mass per unit area of the slab, g is the gravitational acceleration and θ is the slope angle.",
)
_STRENGTH = Source(
    cite="J. Gaume et al., “Influence of weak-layer heterogeneity on snow slab avalanche release”, J. Geophys. Res. "
    "Earth Surf. 119 (2014), §2.1",
    url=_URL_GAUME,
    quote="The weak layer is modeled as quasi-brittle (strain softening) interface with a Mohr-Coulomb failure criterion "
    "characterized by a cohesion c and a friction angle φ = 30° [van Herwijnen and Heierli, 2009]. The shear strength of "
    "the weak layer is thus equal to τp = c + μσn, where σn = ρgh cos θ … is the applied normal stress with h the slab "
    "depth (measured normal to the slope), ρ the slab density, θ the slope angle, and μ = tan φ the friction "
    "coefficient. … τg = ρgh sin θ the shear stress due to the weight of the slab",
)
_FRICTION_SLOPE = Source(
    cite=f"{_VOELLMY}, §2, eqs. (2), (4), (7) and (9)",
    url=_URL_VOELLMY,
    quote="We call S0 the acceleration slope. It is given by S0 = sin ψ (4) where ψ(x) is the inclination of the "
    "mountain slope from the horizontal. … The basal shear resistance consists of a dry Coulomb-like friction and a "
    "Chezy-like resistance … The friction slope for a Voellmy fluid is subsequently Sf = μ cos ψ + U²/(ξh) (9)",
)
_GUIDELINES = Source(
    cite=f"{_VOELLMY}, §3 and §7",
    url=_URL_VOELLMY,
    quote="This fact is evident in the Swiss Guidelines which state that different μ values are to be used for small "
    "(μ = 0.300) and large (μ = 0.155) avalanches. … the VS model calculations have been carried out using "
    "ξ = 1000 m s⁻², whereas the numerical model used ξ = 2000 m s⁻².",
)
_ROOT = Source(
    cite=f"{_VOELLMY}, caption of fig. 9",
    url=_URL_VOELLMY,
    quote="For the first case the numerical model predicts that U_P ∝ √h0 and S ∝ h0, which is in agreement with the VS "
    "model.",
)


def _foot_ms(snow: engine.Snowpack) -> float:
    """How fast the engine's avalanche passes the slope's foot, 200 m on."""
    way = engine.run(snow)
    i = next(k for k, s in enumerate(way.ways) if s >= engine.SLOPE_M)
    share = (engine.SLOPE_M - way.ways[i - 1]) / (way.ways[i] - way.ways[i - 1])
    return way.speeds[i - 1] + share * (way.speeds[i] - way.speeds[i - 1])


def _foot_by_hand() -> float:
    """``d(v²)/ds = 2g·(sin ψ − µ_f·cos ψ) − 2g·v²/(ξ·h)`` over the last 180 m, solved."""
    angle = math.radians(38)
    block = 2 * 20 * 9.81 * (math.sin(angle) - 0.57 * math.cos(angle))
    end = 1000 * 0.5 * (math.sin(angle) - 0.300 * math.cos(angle))
    return math.sqrt(end + (block - end) * math.exp(-2 * 9.81 * 180 / (1000 * 0.5)))


def _setting(slope: float = 38.0, slab: float = 0.5, friction: float = 0.57) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {"slope_deg": slope, "slab_m": slab, "friction": friction, "size": "small"}


CASES: tuple[Case, ...] = (
    Case(
        key="rest",
        unit="°",
        expected=lambda: 30.0,
        measured=lambda: engine.figures(engine.Snowpack(slope_deg=30.0)).rest_deg,
        # "Close to 30 degrees", from "on the order of 0.6": a degree.
        tolerance=0.033,
        sources=(_CLOSE_TO_30, _RANGE, _AT_LEAST_30),
        setting=_setting(slope=30.0),
    ),
    Case(
        key="roughest",
        unit="°",
        expected=lambda: 34.0,
        measured=lambda: engine.figures(engine.Snowpack(slope_deg=34.0, friction=0.68)).rest_deg,
        # Printed to a whole degree.
        tolerance=0.015,
        sources=(_RANGE, _WHUMPF),
        setting=_setting(slope=34.0, friction=0.68),
    ),
    Case(
        key="start",
        unit="m/s²",
        # 9.81 · (0.61566 − 0.57 · 0.78801) = 1.633 m/s².
        expected=lambda: 9.81 * (math.sin(math.radians(38)) - 0.57 * math.cos(math.radians(38))),
        measured=lambda: engine.figures(engine.Snowpack()).start_ms2,
        # The same formula by another hand.
        tolerance=1e-12,
        sources=(_ACCELERATION,),
        setting=_setting(),
    ),
    Case(
        key="intact",
        unit="",
        # (1000 + 0.57 · 200 · 9.81 · 0.5 · cos 38°) / (200 · 9.81 · 0.5 · sin 38°) = 1440.6/604.0 = 2.385.
        expected=lambda: (1000 + 0.57 * 981 * math.cos(math.radians(38))) / (981 * math.sin(math.radians(38))),
        measured=lambda: engine.figures(engine.Snowpack()).holds,
        # The same formula by another hand.
        tolerance=1e-12,
        sources=(_STRENGTH,),
        setting=_setting(),
    ),
    Case(
        key="foot",
        unit="m/s",
        expected=_foot_by_hand,
        measured=lambda: _foot_ms(engine.Snowpack()),
        # Steps of a twentieth of a second, read off straight between two of them.
        tolerance=1e-4,
        sources=(_FRICTION_SLOPE, _GUIDELINES),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="thicker",
        unit="",
        # √(2.0 / 0.5).
        expected=lambda: 2.0,
        measured=lambda: (
            engine.figures(engine.Snowpack(slab_m=2.0)).end_ms / engine.figures(engine.Snowpack(slab_m=0.5)).end_ms
        ),
        # The same root by another hand.
        tolerance=1e-12,
        sources=(_ROOT, _FRICTION_SLOPE),
        setting=_setting(slab=2.0),
    ),
)
