"""The fire whirl, checked: the flame without swirl against the U.S. NRC's
worked example of Heskestad's correlation, the swirl at the core's edge
against the inflow's angular momentum carried in by the Rankine vortex, the
whirl's height against Hartl, Blackburn and Smits' two fitted power laws put
together, Rayleigh's discriminant in the core against its definition
differenced by hand, and the page's ratio of the two heights.

The functions the page calls through its port (``simulate/tornado.ts``):
``plain_height_m``, ``circulation_m2_s``, ``swirl_m_s``, ``flame_height_m``
and ``rayleigh_s2``. The expected values are worked out here from the
sources' formulas and numbers, never from the engine's own functions; the
exhibit's sizes and the inflow's speed, which no source gives, are the
engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.checks._hand import G
from staunlabor.domain.experiments import fire_whirl as engine

_NRC = Source(
    cite="U.S. Nuclear Regulatory Commission, NUREG-1805 Supplement 1, Vol. 1 (2013), Example 19.11-6, the sheet "
    "“Chapter 9. Estimating centerline temperature of a buoyant fire plume” (SI units), pp. 19-110 and 19-111 "
    "(the exponent written out)",
    url="https://www.nrc.gov/docs/ML1321/ML13211A097.pdf",
    quote="INPUT PARAMETERS Heat Release Rate of the Fire (Q) 250.00 kW … Area of Combustible Fuel (Ac) 0.28 m2 … "
    "Mean Flame Height Calculation L = -1.02D + 0.235 (Q^(2/5)) Where, L = mean flame height (m) Q = heat release "
    "rate of fire (kW) D = fire diameter (m) L = 1.53 m … The above calculations are based on principles developed "
    "in the SFPE Handbook of Fire Protection Engineering, 2nd Edition, 1995.",
)
_HESKESTAD = Source(
    cite="M. De la Cruz-Ávila et al., “Luminous Flame Height Correlation Based on Fuel Mass Flow for a Laminar to "
    "Transition-to-Turbulent Regime Diffusion Flame”, arXiv:2008.12209, Table 6 and reference [33] (the formula "
    "written out)",
    url="https://arxiv.org/abs/2008.12209",
    quote="Table 6: Compared flame height correlations. … Heskestad … h_Flame = 0.235 Q̇^(2/5) − 1.02D (18) … [33] "
    "G. Heskestad, Luminous heights of turbulent diffusion flames, Fire Saf. J. 5 (1983) 103–108.",
)
_RANKINE = Source(
    cite="Wikipedia, “Rankine vortex” (the formula written out from its markup)",
    url="https://en.wikipedia.org/wiki/Rankine_vortex",
    quote="The Rankine vortex model assumes a solid-body rotation inside a cylinder of radius a and a potential "
    "vortex outside the cylinder. The radius a is referred to as the vortex-core radius. … v_θ(r) = Γ/(2π) · "
    "{ r/a² for r ≤ a; 1/r for r > a } … where Γ is the circulation strength of the Rankine vortex. Since "
    "solid-body rotation is characterized by an azimuthal velocity Ωr, where Ω is the constant angular velocity, "
    "the parameter Ω = Γ/(2πa²) can also be used to characterize the vortex. … At all points inside the core of "
    "the Rankine vortex, the vorticity is uniform at twice the angular velocity of the core",
)
_HARTL = Source(
    cite="K. Hartl, H. M. Blackburn and A. J. Smits, “Experimental and Numerical Studies of a Laboratory Fire "
    "Whirl”, 19th Australasian Fluid Mechanics Conference, Melbourne, 8–11 December 2014, paper 487, the "
    "experimental setup and eqs. (6) and (7) (the formulas written out)",
    url="https://people.eng.unimelb.edu.au/imarusic/proceedings/19/487.pdf",
    quote="Our experiments indicate that the height only depends on the circulation, independent of the heat "
    "release rate. … The experimental rig is assembled from a DME burner 40 mm in diameter and two offset 900 mm "
    "long, 300 mm diameter semi-cylinders … Maximum heating rate in the experiments was 1.9 kW. … that the ratio "
    "of whirl diameter to burner diameter is a constant of order unity … this suggests that the dimensionless "
    "flame height H∗ = H/Do, dimensionless swirl circulation Γ∗ = Γ/D0√(gD0) … (if one ignores H∗ values for the "
    "smallest heat release rate on the basis that the circulation was too small to affect whirl height). "
    "Power-law fits to the data of figure 5 provide Γ∗ = 6.6(S∗/√q∗)^−0.65, H∗ = 8.7(S∗/√q∗)^−0.32. (6) "
    "Substituting the first of these relationships into the second, one obtains H∗ = 3.4√Γ∗, (7) suggesting "
    "that the dimensionless whirl height is only a weak function of dimensionless heat release rate, at best.",
)
_RAYLEIGH = Source(
    cite="Wikipedia, “Taylor–Couette flow”, §Rayleigh's criterion (the formula written out from its markup)",
    url="https://en.wikipedia.org/wiki/Taylor%E2%80%93Couette_flow#Rayleigh's_criterion",
    quote="The criterion states that in the absence of viscosity the necessary and sufficient condition for "
    "distribution of azimuthal velocity v_θ(r) to be stable is Φ ≡ (1/r³) d/dr (r v_θ)² ≥ 0 everywhere in the "
    "interval; and, further, that the distribution is unstable if (r v_θ)² should decrease anywhere in the "
    "interval. Since |r v_θ| represents angular momentum per unit mass, of a fluid element about the axis of "
    "rotation, an alternative way of stating the criterion is: a stratification of angular momentum about an axis "
    "is stable if and if only it increases monotonically outward.",
)
_TOHIDI = Source(
    cite="A. Tohidi, M. J. Gollner and H. Xiao, “Fire Whirls”, Annu. Rev. Fluid Mech. 50, 187–213 (2018), "
    "§5.1.1 and §5.3 (as in the authors' preprint)",
    url="https://doi.org/10.1146/annurev-fluid-122316-045209",
    quote="Relative to non-swirling fires, the most conspicuous feature of fire whirls is the increase in flame "
    "height, where a 10- (Emmons and Ying 1967) to 30- (Battaglia et al. 2000b) fold increase in height has been "
    "documented. A major cause of this increase is related to the intensified burning rate (Chuah and Kushida "
    "2007), due to increased heat transfer at the fuel surface, and circulation, which modifies entrainment and "
    "mixing. … In Emmons and Ying (1967)’s theory, the mixing coefficient decreases with increasing circulation "
    "strength. This suppresses molecular entrainment of oxygen from the ambient to the vortex core and results in "
    "flame elongation. … The second mechanism results from stable stratification in the radial direction (Lei et "
    "al. 2015b). In fact, the density gradient and the centrifugal acceleration are both radially outward "
    "(Ellison and Turner 1959). Hence, contrary to the role of buoyancy in increasing mixing through the gravity "
    "field, this stable stratification reduces turbulent fluctuations and subsequently mixing at the vortex core "
    "interface in the r direction.",
)

#: The NRC's worked example: 250 kW on 0.28 m², its flame 1.53 m to two
#: decimals; the fire's diameter that of a circle of that area.
_NRC_KW, _NRC_AREA_M2, _NRC_FLAME_M = 250.0, 0.28, 1.53
#: Heskestad's constants as the sheet prints them.
_HESKESTAD_Q, _HESKESTAD_D = 0.235, 1.02
#: Hartl et al.'s two fits, eq. (6): Γ* = 6.6·x^−0.65, H* = 8.7·x^−0.32, with
#: x = S*/√q*; their eq. (7), H* = 3.4·√Γ*; their burner, m.
_FIT_GAMMA, _FIT_GAMMA_EXP = 6.6, -0.65
_FIT_HEIGHT, _FIT_HEIGHT_EXP = 8.7, -0.32
_LAW_K = 3.4
_BURNER_M = 0.04
#: Rayleigh's discriminant differenced by hand halfway into the core, its
#: step a hundred-thousandth of the radius.
_RAYLEIGH_SHARE, _RAYLEIGH_STEP = 0.5, 1e-5


def _whirl() -> engine.Whirl:
    return engine.Whirl()


def _circulation() -> float:
    """The circulation the slats give at the page's angle, ``2πR·u·tan α``,
    the ring and the inflow's speed the engine's."""
    return 2 * math.pi * engine.RING_M * engine.INFLOW_M_S * math.tan(math.radians(_whirl().angle_deg))


def _star(circulation: float) -> float:
    """Hartl et al.'s ``Γ* = Γ/(D0·√(g·D0))``."""
    return circulation / (_BURNER_M * math.sqrt(G * _BURNER_M))


def _rankine(circulation: float, r: float) -> float:
    """Wikipedia's Rankine vortex, the core as wide as the engine's."""
    a = engine.CORE_M
    return circulation / (2 * math.pi) * (r / a**2 if r <= a else 1 / r)


def _heskestad(power_kw: float, diameter_m: float) -> float:
    return -_HESKESTAD_D * diameter_m + _HESKESTAD_Q * power_kw ** (2 / 5)


def _fits_composed_m() -> float:
    """The whirl's height from eq. (6) alone: ``x`` from the circulation's fit,
    put into the height's."""
    x = (_star(_circulation()) / _FIT_GAMMA) ** (1 / _FIT_GAMMA_EXP)
    return _BURNER_M * _FIT_HEIGHT * x**_FIT_HEIGHT_EXP


def _rayleigh_by_hand() -> float:
    """``Φ = r⁻³·d(r·v)²/dr``, the derivative a central difference of
    Wikipedia's profile, halfway into the core."""
    r = _RAYLEIGH_SHARE * engine.CORE_M
    h = _RAYLEIGH_STEP * r
    gamma = _circulation()

    def square(x: float) -> float:
        return (x * _rankine(gamma, x)) ** 2

    return (square(r + h) - square(r - h)) / (2 * h) / r**3


def _ratio_by_hand() -> float:
    whirl = _BURNER_M * _LAW_K * math.sqrt(_star(_circulation()))
    return whirl / _heskestad(_whirl().power_kw, _BURNER_M)


def _setting() -> dict[str, float | str]:
    """What the page's "Set it up" sets: the slats and the fire at the page's start."""
    return {"angle_deg": engine.ANGLE_DEG, "power_kw": engine.POWER_KW}


CASES: tuple[Case, ...] = (
    Case(
        key="heskestad",
        unit="m",
        expected=lambda: _NRC_FLAME_M,
        measured=lambda: engine.plain_height_m(_NRC_KW, math.sqrt(4 * _NRC_AREA_M2 / math.pi)),
        # The sheet's two decimals: half a unit in the last is 0.33 %.
        tolerance=3.3e-3,
        sources=(_NRC, _HESKESTAD),
        # 250 kW lies far beyond the page's fire: nothing to set.
        setting={},
    ),
    Case(
        key="rankine",
        unit="m/s",
        expected=lambda: _rankine(_circulation(), engine.CORE_M),
        measured=lambda: engine.swirl_m_s(engine.circulation_m2_s(_whirl().angle_deg), engine.CORE_M),
        tolerance=1e-12,
        sources=(_RANKINE,),
        setting=_setting(),
    ),
    Case(
        key="hartl",
        unit="m",
        expected=_fits_composed_m,
        measured=lambda: engine.flame_height_m(_whirl()),
        # Eq. (7) rounds the composed prefactor 3.44 to 3.4 and the exponent
        # 0.492 to ½: 1.5 %, half a unit in the last digit of 3.4.
        tolerance=1.5e-2,
        sources=(_HARTL,),
        setting=_setting(),
    ),
    Case(
        key="rayleigh",
        unit="1/s²",
        expected=_rayleigh_by_hand,
        measured=lambda: engine.rayleigh_s2(
            engine.circulation_m2_s(_whirl().angle_deg), _RAYLEIGH_SHARE * engine.CORE_M
        ),
        # The central difference of r⁴ is off by (h/r)², 10⁻¹⁰: rounding only.
        tolerance=1e-8,
        sources=(_RAYLEIGH, _RANKINE, _TOHIDI),
        setting=_setting(),
    ),
    Case(
        key="ratio",
        unit="",
        expected=_ratio_by_hand,
        measured=lambda: engine.figures(_whirl()).ratio,
        tolerance=1e-12,
        sources=(_HARTL, _NRC, _TOHIDI),
        derived=True,
        setting=_setting(),
    ),
)
