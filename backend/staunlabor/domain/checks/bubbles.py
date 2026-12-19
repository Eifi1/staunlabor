"""Bubbles in thick oil, checked: the page's first bubble, 4 mm in Shin-Etsu's
KF-96-1,000cs, against Wikipedia's Hadamard–Rybczynski equation and, with a
rigid surface, against its Stokes's law; how fast it gets going against Legendre
and Zenit's relaxation time; the second bubble, 6 mm, slowed by a little inertia
against Taylor and Acrivos's drag as Legendre and Zenit give it; when the second
touches the first (derived, two straight lines meeting); and two equal bubbles
keeping their distance, as Stimson and Jeffery's two spheres do in Datt and
Elfring's account.

The task's references were written from memory. Hadamard's and Rybczynski's
papers of 1911 and Clift, Grace and Weber's book were not read: the equation is
Wikipedia's, its drag Legendre and Zenit's review (arXiv:2501.02988, read in
full). Stimson and Jeffery (*Proc. R. Soc. Lond. A* 111, 110, 1926) could not be
read (the publisher's site refused the download); their result is quoted as
Datt and Elfring (arXiv:1712.03892) state it, and Steinberger, Pruppacher and
Neiburger's measurements (1968, the abstract) as where it stops holding. Which
surface a bubble in silicone oil has is Takemura, Magnaudet and
Dimitrakopoulos's finding (2009, read from the authors' copy), the oil's numbers
the maker's catalogue.

There is no time loop: the page draws the browser port
(``simulate/bubbles.ts``), held to this engine by ``engine-cases.json``; what is
measured here is the engine's :func:`figures`, the numbers the page shows. The
expected values are the sources' formulas worked by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.checks._hand import G, bisect
from staunlabor.domain.experiments import slow_bubbles as engine

_URL_LEGENDRE = "https://arxiv.org/abs/2501.02988"
_CITE_LEGENDRE = "D. Legendre, R. Zenit, “Gas bubble dynamics”, arXiv:2501.02988 (2025)"
_URL_KF96 = "https://www.shinetsusilicone-global.com/catalog/pdf/kf96_e.pdf"
_CITE_KF96 = "Shin-Etsu Chemical, “KF-96 Performance Test Results” (silicone fluid catalogue)"

_HADAMARD = Source(
    cite="Wikipedia, “Hadamard–Rybczynski equation”",
    url="https://en.wikipedia.org/wiki/Hadamard%E2%80%93Rybczynski_equation",
    quote="In fluid dynamics, the Hadamard–Rybczynski equation gives the terminal velocity of slowly moving spherical "
    "bubble through an ambient fluid. … W_b = (2/3) · R²g(ρ_b − ρ_0)/μ_0 · (μ_0 + μ_b)/(2μ_0 + 3μ_b) … The surface "
    "tension force and inertia force of the bubble are neglected.",
)
_CLEAN = Source(
    cite="F. Takemura, J. Magnaudet, P. Dimitrakopoulos, “Migration and deformation of bubbles rising in a "
    "wall-bounded shear flow at finite Reynolds number”, J. Fluid Mech. 634, 463–486 (2009), §2, p. 468",
    url="https://user.eng.umd.edu/~dimitrak/Papers/PD_2009_JFM_FT_JM_Bubbles_Shear_Wall.pdf",
    quote="All the experiments are carried out at room temperature and atmospheric pressure using silicone oil "
    "(dimethyl siloxane polymer; KF-96, Shinetsu Chemical Co.) as the carrying liquid. … An important property of "
    "silicone oil is its non-polar nature. Because of this, no indication of surface contamination was detected "
    "during the analysis of the experimental results. In particular the values of the drag force acting on bubbles "
    "rising far from the wall were always found to agree well with values corresponding to clean bubbles subject to "
    "a shear-free boundary condition",
)
_GRADE = Source(
    cite=f"{_CITE_KF96}, §3 General characteristics",
    url=_URL_KF96,
    quote="Grade: KF-96-1,000cs. Kinetic viscosity 25°C, mm2/s: 1,000. Specific gravity 25°C: 0.970.",
)
_TENSION = Source(
    cite=f"{_CITE_KF96}, §14 Surface tension",
    url=_URL_KF96,
    quote="The surface tension of KF-96 is between 20-21 mN/m, which is much lower than that of water and "
    "conventional oils.",
)
_AIR = Source(
    cite="Wikipedia, “Density of air”, §Dry air",
    url="https://en.wikipedia.org/wiki/Density_of_air",
    quote="The density of dry air can be calculated using the ideal gas law, expressed as a function of temperature "
    "and pressure: ρ = pM/(RT) … R is the gas constant, 8.31446261815324 in J⋅K−1⋅mol−1 … M is the molar mass of dry "
    "air, approximately 0.0289652 in kg⋅mol−1.",
)
_AIR_VISCOSITY = Source(
    cite="Wikipedia, “Viscosity”, §Air",
    url="https://en.wikipedia.org/wiki/Viscosity",
    quote="Among the many possible approximate formulas for the temperature dependence (see Temperature dependence of "
    "viscosity), one is: η_air = 2.791 × 10^−7 × T^0.7355 which is accurate in the range −20 °C to 400 °C.",
)
_STOKES = Source(
    cite="Wikipedia, “Stokes's law”, §Terminal velocity of sphere falling in a fluid",
    url="https://en.wikipedia.org/wiki/Stokes%27s_law",
    quote="If a particle only experiences its own weight while falling in a viscous fluid, then a terminal velocity "
    "is reached when the sum of the frictional and the buoyant forces on the particle due to the fluid exactly "
    "balances the gravitational force. This velocity v [m/s] is given by: v = (2/9) (ρp − ρf)/μ g R² … ρp < ρf ⟹ v "
    "vertically upwards",
)
_DIRTY = Source(
    cite=f"{_CITE_LEGENDRE}, Fig. 5",
    url=_URL_LEGENDRE,
    quote="The continuous lines show the relations for a clean bubble (see Table I for each line symbol). The red line "
    "shows the prediction from Eq. 31). The dashed line is the prediction for a solid sphere used to describe "
    "contaminated bubble; see also Table I.",
)
_RELAXATION = Source(
    cite=f"{_CITE_LEGENDRE}, §VII.B, Eqs. (99) and (100)",
    url=_URL_LEGENDRE,
    quote="Considering U = 0 in Eq. 97, grouping all the terms in ub on the left side and considering CM = 1/2, the "
    "equation can be simplified as: dub/dt + ub/τb = −2g (99) where we see that the viscous relaxation time "
    "τb = d²b/24νK(Re) determines the transient evolution of the velocity. … ub = u∞[1 − exp(−t/τb)] (100) with "
    "u∞ = −2τb g = −d²b g/12νK(Re). … The bubble reaches its terminal velocity (95%) at about t = 3τb.",
)
_NEGLECTED = Source(
    cite=f"{_CITE_LEGENDRE}, §VII.A",
    url=_URL_LEGENDRE,
    quote="Not included in this equation, because negligible in most cases, are the bubble’s own acceleration, its "
    "weight and the history force FH (discussed below).",
)
_TAYLOR_ACRIVOS = Source(
    cite=f"{_CITE_LEGENDRE}, §III.C, Eq. (44)",
    url=_URL_LEGENDRE,
    quote="For Re ≪ 1, Taylor and Acrivos (1964) report that χ = 1 + (5/32) We; CD = (16/Re) [1 + Re/8 + We/12]. "
    "(44) In the limit We → 0 (χ → 1), the analytical expression by Taylor & Acrivos for spherical bubbles (see "
    "Table I) is recovered.",
)
_NUMBERS = Source(
    cite=f"{_CITE_LEGENDRE}, §III.A, Eqs. (19), (22) and (28)",
    url=_URL_LEGENDRE,
    quote="Re = ρdbu∞/µ (19) … We = dbu²∞ρ/σ Weber number (22) … For the case of a bubble, from the exact flow field "
    "obtained by (Hadamard, 1911; Rybczynski, 1911), the drag force and the drag coefficient CD considering its "
    "classical definition, CD = 2FD/πR²ρu²b, are FD = −4πµRub; CD = 16/Re (28)",
)
_SQUARE = Source(
    cite="Wikipedia, “Stokes's law”, §Terminal velocity of sphere falling in a fluid",
    url="https://en.wikipedia.org/wiki/Stokes%27s_law",
    quote="Note that since the excess force increases as R³ and Stokes's drag increases as R, the terminal velocity "
    "increases as R² and thus varies greatly with particle size as shown below.",
)
_STIMSON = Source(
    cite="C. Datt, G. J. Elfring, “Dynamics and rheology of particles in shear-thinning fluids”, arXiv:1712.03892 "
    "(2018), §IV.B, on M. Stimson, G. B. Jeffery, Proc. R. Soc. Lond. A 111, 110 (1926)",
    url="https://arxiv.org/abs/1712.03892",
    quote="We now consider sedimentation of two spheres of equal radii along the line joining their centres. In a "
    "Newtonian fluid, one can use arguments of kinematic reversibility and symmetry to find that the two spheres "
    "will sediment with equal velocities and will maintain their initial distance of separation [27]. Stimson and "
    "Jeffery [13] solved the hydrodynamically equivalent problem of two spheres moving with a constant velocity "
    "along their line of centres and calculated the flow field and the forces on the spheres.",
)
_STEINBERGER = Source(
    cite="E. H. Steinberger, H. R. Pruppacher, M. Neiburger, “On the hydrodynamics of pairs of spheres falling along "
    "their line of centres in a viscous medium”, J. Fluid Mech. 34, 809–819 (1968), abstract",
    url="https://doi.org/10.1017/S0022112068002259",
    quote="For all groups, with R ranging between 0·060 and 0·216, both spheres continually acclerated as they fell, "
    "and the upper sphere fell faster and accelerated more than the lower one. In contrast to Stimson & Jeffery's "
    "(1926) theory, which is based on the Stokes approximation, and to most earlier experimenters, the drag-force "
    "coefficients of the upper sphere computed from the experiments were significantly smaller than those for the "
    "lower sphere.",
)

#: The sources' numbers, written out again by hand, not taken from the engine:
#: KF-96-1,000cs at 25 °C, 1000 mm²/s and a specific gravity of 0.970; its
#: surface tension at the top of the catalogue's 20 to 21 mN/m.
_NU = 1000e-6
_RHO = 970.0
_MU = _RHO * _NU
_SIGMA = 0.021
#: Dry air at 25 °C and 101,325 Pa: the ideal gas law with the article's R and
#: M, and the viscosity formula.
_T_AIR = 298.15
_RHO_AIR = 101_325.0 * 0.0289652 / (8.31446261815324 * _T_AIR)
_MU_AIR = 2.791e-7 * _T_AIR**0.7355
#: The page's bubbles: 4 mm, then 6 mm, ten seconds later.
_FIRST = 0.004
_SECOND = 0.006
_DELAY = 10.0


def _hadamard(d: float) -> float:
    """Wikipedia's equation for a bubble ``d`` across, rising: ``ρ_b − ρ_0``
    turned round, the air lighter than the oil."""
    r = d / 2
    return 2 / 3 * r * r * G * (_RHO - _RHO_AIR) / _MU * (_MU + _MU_AIR) / (2 * _MU + 3 * _MU_AIR)


def _stokes(d: float) -> float:
    """Wikipedia's Stokes's law for a sphere of air ``d`` across, rising."""
    return 2 / 9 * (_RHO - _RHO_AIR) / _MU * G * (d / 2) ** 2


def _taylor_acrivos(d: float) -> float:
    """The speed at which Taylor and Acrivos's drag, ``C_D·πR²·ρu²/2`` with
    ``C_D = (16/Re)·(1 + Re/8 + We/12)``, carries the buoyancy
    ``(ρ − ρ_b)·g·(4/3)πR³``: the drag rises with the speed, so the bracket
    from naught to the speed without inertia is halved."""
    r = d / 2
    lift = (_RHO - _RHO_AIR) * G * 4 / 3 * math.pi * r**3

    def drag(u: float) -> float:
        re, we = _RHO * d * u / _MU, d * u * u * _RHO / _SIGMA
        return 16 / re * (1 + re / 8 + we / 12) * math.pi * r * r * _RHO * u * u / 2

    return bisect(lambda u: drag(u) < lift, 1e-9, lift / (4 * math.pi * _MU * r), 200)


def _touch_s() -> float:
    """When the second touches the first: the first's centre ``u₁·t`` up, the
    second's ``u₂·(t − Δt)``, their distance the sum of the radii."""
    u1, u2 = _hadamard(_FIRST), _hadamard(_SECOND)
    return (u2 * _DELAY - (_FIRST + _SECOND) / 2) / (u2 - u1)


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: KF-96-1,000cs, a clean 4 mm bubble and
    a 6 mm one ten seconds later, and what the case changes."""
    out: dict[str, float | str] = {
        "viscosity_mm2_s": 1000.0,
        "first_m": _FIRST,
        "second_m": _SECOND,
        "delay_s": _DELAY,
        "surface": "mobile",
    }
    out.update(values)
    return out


_PAGE = engine.Bubbles()

CASES: tuple[Case, ...] = (
    Case(
        key="hadamard",
        unit="m/s",
        # (2/3)·(2 mm)²·9.80665·(970 − 1.18)/0.97 · (0.97 + 1.84·10⁻⁵)/(1.94 + 5.5·10⁻⁵) = 13.06 mm/s.
        expected=lambda: _hadamard(_FIRST),
        measured=lambda: engine.figures(_PAGE).first_m_s,
        # The same formula by another hand: only the last bits may differ.
        tolerance=1e-9,
        sources=(_HADAMARD, _CLEAN, _GRADE, _AIR, _AIR_VISCOSITY),
        setting=_setting(),
    ),
    Case(
        key="stokes",
        unit="m/s",
        # (2/9)·(970 − 1.18)/0.97·9.80665·(2 mm)² = 8.71 mm/s, two thirds of the clean bubble's.
        expected=lambda: _stokes(_FIRST),
        measured=lambda: engine.figures(engine.Bubbles(surface="rigid")).first_m_s,
        tolerance=1e-9,
        sources=(_STOKES, _DIRTY, _GRADE, _AIR),
        setting=_setting(surface="rigid"),
    ),
    Case(
        key="relaxation",
        unit="s",
        # (4 mm)²/(24 · 1000 mm²/s) = 0.667 ms; 95 % of the speed after 2 ms.
        expected=lambda: _FIRST**2 / (24 * _NU),
        measured=lambda: engine.figures(_PAGE).first_tau_s,
        # The page adds the air's own mass to the oil's added half volume:
        # 1.18/485 = 0.24 % more; Legendre and Zenit leave it out.
        tolerance=0.005,
        sources=(_RELAXATION, _NEGLECTED, _GRADE),
        setting=_setting(),
    ),
    Case(
        key="acrivos",
        unit="m/s",
        # The 6 mm bubble: 29.38 mm/s without inertia, 28.26 mm/s with it, Re = 0.17, We = 0.22.
        expected=lambda: _taylor_acrivos(_SECOND),
        measured=lambda: engine.figures(_PAGE).second_inertia_m_s or 0.0,
        # The page keeps the air's viscosity in the drag, (2μ + 3μ_b)/(μ + μ_b):
        # 1·10⁻⁵ of it, which the source's 4πμR leaves out.
        tolerance=1e-4,
        sources=(_TAYLOR_ACRIVOS, _NUMBERS, _GRADE, _TENSION),
        setting=_setting(),
    ),
    Case(
        key="catch",
        unit="s",
        # 13.06 and 29.38 mm/s: the first 130.6 mm up as the second leaves, 125.6 mm between the surfaces,
        # closed at 16.32 mm/s in 7.69 s: 17.69 s after the first set off.
        expected=_touch_s,
        measured=lambda: engine.figures(_PAGE).catch_s or 0.0,
        tolerance=1e-9,
        sources=(_HADAMARD, _SQUARE, _GRADE),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="equal",
        unit="m",
        # Two 4 mm bubbles ten seconds apart: 130.6 mm between their centres, 126.6 mm between their surfaces,
        # as the second leaves and as the first reaches the top.
        expected=lambda: _hadamard(_FIRST) * _DELAY - _FIRST,
        measured=lambda: engine.figures(engine.Bubbles(second_m=_FIRST)).gap_top_m or 0.0,
        tolerance=1e-9,
        sources=(_STIMSON, _STEINBERGER, _HADAMARD),
        setting=_setting(second_m=_FIRST),
    ),
)
