"""The convection cells, checked: the threshold under a lid against Reid and
Harris's 1707.762, a pair of rolls against Chandrasekhar's 2.016 depths, the
open layer's threshold against 1100.65, the rolls' time against Cross's
``τ₀⁻¹ = 19.65·Pr/(Pr + 0.5117)``, the neutral curve's curvature against his
``ξ₀² = 0.148``, and the rolls' final amplitude growing as ``√ε``.

The plan's references were written from memory and hold: ``Ra_c ≈ 1707.8``
and ``k_c ≈ 3.117/d`` between rigid walls, ``1100.65`` and ``2.682/d`` with a
free top. Pearson's Marangoni threshold is not used: the museum's exhibit is
warm fluid rising, buoyancy, and the page leaves the open surface's pull out.

The page draws the browser port (``simulate/convection.ts``), held to this
engine by ``engine-cases.json``. What is measured here is the engine the port
copies: the threshold and roll width the page's meter and drawing use,
:func:`onset`, the rolls' time :func:`settle_s` and their amplitude, stepped
frame by frame with :func:`run`.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import convection as engine

_NOTES = "S. Ghorai, “Rayleigh–Bénard convection”, lecture notes, IIT Kanpur (2003)"
_NOTES_URL = "https://web.archive.org/web/20210116135946/http://home.iitk.ac.in/~sghorai/NOTES/benard/node15.html"
_OPEN_URL = "https://web.archive.org/web/20201203224740/http://home.iitk.ac.in/~sghorai/NOTES/benard/node16.html"
_WIKI_URL = "https://en.wikipedia.org/wiki/Rayleigh%E2%80%93B%C3%A9nard_convection"
_FRONTS = "Mukherjee and Paul, “Propagating fronts of convection rolls in Rayleigh–Bénard convection”, arXiv:2608.21728"
_FRONTS_URL = "https://arxiv.org/abs/2608.21728"

_RIGID = Source(
    cite=f"{_NOTES}, “rigid-rigid boundaries”, Eq. (65)",
    url=_NOTES_URL,
    quote="This equation has to be solved by trial and error method: for a given value of a we need to find the "
    "value of λ and then we find the value of R_a. The value of a_c and R_c (Reid & Harris, Phys of Fluids, Vol-1) "
    "are given by a_c = 3.117 and R_c = 1707.762",
)
_WIKI_RIGID = Source(
    cite="Wikipedia, “Rayleigh–Bénard convection”, §Rayleigh–Bénard instability",
    url=_WIKI_URL,
    quote="As the Rayleigh number increases, the gravitational forces become more dominant. At a critical Rayleigh "
    "number of 1708, instability sets in and convection cells appear.",
)
_WIDTH = Source(
    cite=f"{_FRONTS} (J. Fluid Mech. 1043, A44, 2026), §1",
    url=_FRONTS_URL,
    quote="The convection rolls form with a critical wavenumber qc (and critical wavelength λc = 2π/qc). For an "
    "infinite layer of fluid, with no-slip top and bottom surfaces, Rac = 1707.6 and qc = 3.117 (λc = 2.016) where "
    "qc and λc have been nondimensionalized using d (Chandrasekhar, 1961).",
)
_WIKI_OPEN = Source(
    cite="Wikipedia, “Rayleigh–Bénard convection”, §Rayleigh–Bénard instability",
    url=_WIKI_URL,
    quote="In the case of a rigid boundary at the bottom and a free boundary at the top (as in the case of a kettle "
    "without a lid), the critical Rayleigh number comes out as Ra = 1,100.65.",
)
_OPEN = Source(
    cite=f"{_NOTES}, “rigid-free boundary”, Eq. (70)",
    url=_OPEN_URL,
    quote="Accordingly an odd solution for the rigid-rigid boundary at depth d provides solution for the rigid-free "
    "boundary for a depth d/2. Thus using the stability results from the rigid-rigid case, we have "
    "a_c = 5.365/2 ≈ 2.682 and R_c = 17610.39/2⁴ ≈ 1100.65",
)
_TIME = Source(
    cite=f"{_FRONTS}, §3, after Cross, Phys. Fluids 23, 1727 (1980)",
    url=_FRONTS_URL,
    quote="t∗ = εt/τ0 with the characteristic time τ0 given by τ0⁻¹ = 19.65Pr/(Pr + 0.5117) for RBC with rigid "
    "boundaries (Cross, 1980).",
)
_AMPLITUDE = Source(
    cite=f"{_FRONTS}, Eq. (5) and §3, after Cross (1980)",
    url=_FRONTS_URL,
    quote="The equation describing the growth of the finite amplitude, A(x, t), of a slowly varying and spatially "
    "periodic state near threshold is: τ0 ∂A/∂t = εA + ξ0² ∂²A/∂x² − g|A|²A. (5) … For RBC with rigid boundaries "
    "the correlation length is ξ0² = 0.148 (Cross, 1980).",
)
_LANDAU = Source(
    cite="Wikipedia, “Stuart–Landau equation”, §General solution",
    url="https://en.wikipedia.org/wiki/Stuart%E2%80%93Landau_equation",
    quote="As t → ∞, the magnitude of the disturbance |A| approaches a constant value that is independent of its "
    "initial value, i.e., |A|max → (2σr/lr)^1/2 when t ≫ 1/σr. … Thus, the limiting amplitude is given by "
    "|A|max ∝ √(Re − Re_cr).",
)
_GELEST = Source(
    cite="Gelest, “Conventional Silicone Fluids”, Polydimethylsiloxanes, trimethylsiloxy-terminated: Properties, "
    "and Thermal",
    url="https://technical.gelest.com/brochures/silicone-fluids/conventional-silicone-fluids/",
    quote="Product code | Viscosity (cSt) | … | Density | Refractive Index | Coefficient of Thermal Expansion x 104 | "
    "Thermal Conductivity (cal/cm.sec x 104 °C) | … DMS-T21 | 100 | 0.6 | -65 | 0.966 | 1.4025 | 9.3 | 3.7 | … "
    "Specific heat | 0.35-0.37 cal/gm/°C",
)
_DIFFUSIVITY = Source(
    cite="Wikipedia, “Thermal diffusivity”",
    url="https://en.wikipedia.org/wiki/Thermal_diffusivity",
    quote="In thermodynamics, thermal diffusivity is the thermal conductivity divided by density and specific heat "
    "capacity at constant pressure.",
)

#: The sources' numbers, written out again rather than taken from the engine.
_RIGID_RA = 1707.762
_PAIR_DEPTHS = 2.016
_OPEN_RA = 1100.65
_CROSS_RATE = 19.65
_CROSS_PRANDTL = 0.5117
_CROSS_XI2 = 0.148

#: Gelest's DMS-T21, the page's oil: 100 cSt, 0.966 g/cm³, 3.7·10⁻⁴
#: cal/(cm·s·°C), 0.35–0.37 cal/(g·°C) taken at 0.36; a calorie 4.184 J.
_NU_M2_S = 100e-6
_RHO_KG_M3 = 966.0
_K_W_M_K = 3.7e-4 * 4.184 * 100
_CP_J_KG_K = 0.36 * 4.184 * 1000

#: The page's layer: 5 mm of the 100 cSt oil under a lid.
_LAYER = engine.Layer()

#: The two heatings of the √ε case: 10 % and 40 % past the threshold.
_LOW, _HIGH = 0.1, 0.4
#: The page's frame at its fastest pace, a minute a second: one second of the
#: oil's time a sixtieth of a second, stepped.
_FRAME_S = 1.0
#: Long enough for both runs to have settled to the last digits.
_RUN_S = 6000.0


def _heated(eps: float, top: str = "lid") -> engine.Layer:
    """The page's layer heated to ``ε`` past the threshold under ``top``."""
    return engine.Layer(heating_k=(1 + eps) * engine.figures(engine.Layer(top=top)).onset_k, top=top)


def _settle_hand_s() -> float:
    """Cross's τ₀ for the page's layer: (Pr + 0.5117)/(19.65·Pr)·d²/κ, with
    κ = k/(ρ·c_p) and Pr = ν/κ from Gelest's table."""
    kappa = _K_W_M_K / (_RHO_KG_M3 * _CP_J_KG_K)
    pr = _NU_M2_S / kappa
    return (pr + _CROSS_PRANDTL) / (_CROSS_RATE * pr) * _LAYER.depth_m**2 / kappa


def _settled(eps: float) -> float:
    """The rolls' amplitude after the page's loop has run :data:`_RUN_S` at ``ε``."""
    return engine.run(_heated(eps), _RUN_S, _FRAME_S)[-1]


def _setting(eps: float, top: str = "lid") -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's layer, the lid on or off,
    heated to ``ε`` past its threshold, the oil still."""
    return {"heating_k": round(_heated(eps, top).heating_k, 2), "top": top}


CASES: tuple[Case, ...] = (
    Case(
        key="onset",
        unit="",
        expected=lambda: _RIGID_RA,
        measured=lambda: engine.onset("lid").rayleigh,
        # The source's seven figures: half its last digit, 3·10⁻⁷.
        tolerance=3e-7,
        sources=(_RIGID, _WIKI_RIGID),
        setting=_setting(0.0),
    ),
    Case(
        key="width",
        unit="mm",
        expected=lambda: _PAIR_DEPTHS * _LAYER.depth_m * 1000,
        measured=lambda: engine.pair_width_m(_LAYER) * 1000,
        # The source's four figures: half its last digit, 2.5·10⁻⁴.
        tolerance=2.5e-4,
        sources=(_WIDTH, _RIGID),
        setting=_setting(0.2),
    ),
    Case(
        key="open",
        unit="",
        expected=lambda: _OPEN_RA,
        measured=lambda: engine.onset("open").rayleigh,
        # The source's six figures: half its last digit, 4.5·10⁻⁶.
        tolerance=4.5e-6,
        sources=(_WIKI_OPEN, _OPEN),
        setting=_setting(0.0, "open"),
    ),
    Case(
        key="settle",
        unit="s",
        expected=_settle_hand_s,
        measured=lambda: engine.settle_s(_LAYER),
        # Cross's 19.65 to four figures: half its last digit, 2.5·10⁻⁴.
        tolerance=2.5e-4,
        sources=(_TIME, _GELEST, _DIFFUSIVITY),
        setting=_setting(0.2),
    ),
    Case(
        key="curve",
        unit="",
        expected=lambda: _CROSS_XI2,
        measured=lambda: engine.coherence("lid"),
        # The source's three figures: half its last digit, 3.4·10⁻³.
        tolerance=3.4e-3,
        sources=(_AMPLITUDE,),
        setting=_setting(0.05),
        derived=True,
    ),
    Case(
        key="root",
        unit="",
        expected=lambda: math.sqrt(_HIGH / _LOW),
        measured=lambda: _settled(_HIGH) / _settled(_LOW),
        # The step is the equation's exact solution: rounding only.
        tolerance=1e-9,
        sources=(_LANDAU, _AMPLITUDE),
        setting=_setting(_HIGH),
    ),
)
