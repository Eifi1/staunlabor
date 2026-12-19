"""The bathtub vortex, checked: Lautrup's example of a funnel's depth, 2.8 cm
under a core of 1 cm turning at 63 s⁻¹; the page's surface 1 cm from the axis,
his slope of the surface summed outwards by hand; Clemens and Duinmeijer's
account of Odgaard's model for their tank, the depth by their integral (7) with
their pull (8); the radius of the fastest water against their ``1.25`` in the
exponent; the page's speed 1 cm out against Wikipedia's Burgers vortex; and the
rotating bucket's dip at the same speed along the wall.

The task's references were written from memory. Andersen, Bohr, Stenum, Juul
Rasmussen and Lautrup (*Phys. Rev. Lett.* 91, 104502, 2003) was read in full
from DTU's repository: their model is Lundgren's with surface tension and the
floor's boundary layer, solved numerically with three lengths and flows fitted
to their measurements, so it gives no formula to check by hand; the page cites
them for how the water reaches the drain. Their *J. Fluid Mech.* 556 (2006)
could not be read (the repository refused, the publisher's copy is paid). The
depth of the funnel is Lautrup's (his draft chapter 23, 2004), the pull of the
outflow Odgaard's (1986), read as Clemens and Duinmeijer state it; Odgaard's
own paper is paid and was not read.

There is no time loop: the page draws the browser port (``simulate/drain.ts``),
held to this engine by ``engine-cases.json``; what is measured here is the
engine's :func:`figures` and the surface and speed it draws. The expected values
are the sources' formulas worked by hand, the integrals summed here, never the
engine's closed forms.
"""

from __future__ import annotations

import math
from collections.abc import Callable

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.checks._hand import G
from staunlabor.domain.experiments import bathtub as engine

_URL_LAUTRUP = "https://cns.gatech.edu/~predrag/courses/PHYS-4421-04/lautrup/7.7/whirls.pdf"
_CITE_LAUTRUP = "B. Lautrup, Physics of Continuous Matter, draft chapter 23 “Whirls and vortices” (revision 7.7, 2004)"
_URL_CD = "https://repository.tudelft.nl/file/File_5f521331-159a-4ea4-9b27-196b5584ace4"
_CITE_CD = (
    "F. Clemens, A. Duinmeijer, “Experimental research on free-surface vortices as transport mechanism in wastewater "
    "sumps”, 8th Int. Conf. on Sewer Processes and Networks, Rotterdam (2016), accepted manuscript"
)

_INTERPOLATING = Source(
    cite=f"{_CITE_LAUTRUP}, §23.2, Eq. (23-4)",
    url=_URL_LAUTRUP,
    quote="For the Rankine vortex we may take vφ = (Ωc²/r)(1 − exp(−r²/c²)). (23-4) This expression approaches the "
    "Rankine solution for both r ≪ c and for r ≫ c, but the shear stress is now continuous everywhere",
)
_SLOPE = Source(
    cite=f"{_CITE_LAUTRUP}, §23.5, Eq. (23-23)",
    url=_URL_LAUTRUP,
    quote="Using that the pressure is constant p = p0 at the open surface z = h(r), it follows from first of these "
    "equations that p(r, z) = p0 + ρ0 g0 (h(r) − z), (23-22) and inserting this into the second equation above we "
    "find, dh/dr = vφ²/(g0 r). (23-23)",
)
_DEPTH = Source(
    cite=f"{_CITE_LAUTRUP}, §23.5, Eqs. (23-24), (23-25) and Example 23.5.1",
    url=_URL_LAUTRUP,
    quote="For the interpolating vortex (23-4), we may explicitly integrate (23-23) from r = 0 to ∞ to get the "
    "magnitude of the central depression, L − h0 = (1/g0) ∫₀^∞ vφ(s)²/s ds = k Ω²c²/g0 = k C²/(g0 c²), (23-24) where "
    "the coefficient, k = ∫₀^∞ (1 − e^(−s²))²/s³ ds = 0.693147 . . . , (23-25) is calculated by numeric integration. "
    "Example 23.5.1: An interpolating vortex with core has radius c = 1 cm, rotating 10 times a second, "
    "corresponding to Ω = 63 s−1. The central depression becomes L − h0 = 2.8 cm.",
)
_CD_BURGERS = Source(
    cite=f"{_CITE_CD}, “Burgers/Odgaard vortex model”, Eq. (2)",
    url=_URL_CD,
    quote="Based on the Navier-Stokes equations governing viscous flow and the assumption that the radial velocity "
    "Vr = -ar, Burgers (1948) derived an expression for the velocities … Vθ = Γ/(2πr) [1 − exp(−1.25 r²/rc²)] = "
    "Γ/(2πr) [1 − exp(−ar²/(2νt))] (2) Vr = −ar Vz = 2az with a ~ ∂Vz/∂z the (constant) suction parameter and νt the "
    "total viscosity containing both kinematic and eddy viscosity",
)
_CD_PEAK = Source(
    cite=f"{_CITE_CD}, “Hite and Mih vortex model”",
    url=_URL_CD,
    quote="with R the nondimensional radial coordinate r/rc. This formula approximates Eq. (2) but the maximum "
    "velocity of Eq. (3) occurs at R = 0.71 instead of R = 1 as showed by numerous experimental data.",
)
_CD_DEPTH = Source(
    cite=f"{_CITE_CD}, “Calculation of aircore depth”, Eqs. (6) to (8)",
    url=_URL_CD,
    quote="the total aircore depth HD = p/ρg is than given by: HD = (1/g) ∫₀^∞ Vθ²/r dr (6) … By substituting the "
    "Burgers tangential velocity in Eq. (2) in Eq. (6) the total aircore depth is calculated by: HD = (1/g) (Γ/2π)² "
    "∫₀^∞ (1 − exp(−ar²/(2νt)))² r⁻³ dr (7) As proposed by Odgaard (1986) the suction parameter a is determined by "
    "using the Burgers axial velocity equation Vz = 2az and taking Vz as the average velocity in the outlet thus "
    "z = H and: a = 2Q/(πD²H) (8)",
)
_CD_EDDY = Source(
    cite=f"{_CITE_CD}, “Eddy viscosity”",
    url=_URL_CD,
    quote="Now, according to Odgaard (1986), as it is reasonable to expect proportionality between ε and Vθc rc or "
    "between ε and Γ, ε can be calculated by ε = kΓ with k a proportionality factor estimated as k ≈ 6 x 10-5 "
    "(Odgaard 1986). Regarding this research, both the Burgers/Odgaard as the Hite & Mih model uses the expression "
    "νt = ν + kΓ.",
)
_CD_TANK = Source(
    cite=f"{_CITE_CD}, “Experimental results and discussion” and Figure 6",
    url=_URL_CD,
    quote="Experiments are conducted at different flow rates and circulation values and with a constant undisturbed "
    "water depth of 0.90 m and outlet diameter 0.044 m. … Q = 2.5 m3/h - Γ = 0.111 m2/s",
)
_WIKI_BURGERS = Source(
    cite="Wikipedia, “Burgers vortex”, §Flow field",
    url="https://en.wikipedia.org/wiki/Burgers_vortex",
    quote="v_r = −αr, v_z = 2αz, v_θ = Γ/(2πr) g(r), where α>0 (strain rate) and Γ>0 (circulation) are constants. … "
    "where ν is the kinematic viscosity of the fluid. … The solution is g = 1 − exp(−αr²/(2ν)).",
)
_VISCOSITY = Source(
    cite="Wikipedia, “Viscosity”, §Other common substances, the table (citing Rumble 2018)",
    url="https://en.wikipedia.org/wiki/Viscosity",
    quote="Substance | Viscosity (mPa·s) | Temperature (°C) … Water | 1.0016 | 20",
)
_DENSITY = Source(
    cite="Wikipedia, “Water (data page)”, density of liquid water",
    url="https://en.wikipedia.org/wiki/Water_(data_page)",
    quote="0.9982071 g/cm3 at 20 °C",
)
_PARABOLOID = Source(
    cite="P. Menker, A. Herczyński, “Form of spinning liquids in diverse geometries”, Am. J. Phys. 88 (2020) 475, "
    "§II, Eq. (1) and (2)",
    url="https://arxiv.org/abs/2208.05059",
    quote="the surface will take the shape of the paraboloid of revolution given in cylindrical coordinates by "
    "z(r) = αr² + d, (1) where the rotation parameter α (steepness of the paraboloid) is defined as α = ω²/2g. (2)",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_NU = 1.0016e-3 / 998.2
_K = 6e-5
#: The page's vessel: 15 cm to the wall, 2 cm drain, 50 cm of water, 4 litres
#: a minute, 5 cm/s along the wall.
_WALL_M = 0.15
_PAGE = engine.Drain()
_PAGE_Q_L_MIN = 4.0
_PAGE_SWIRL = 0.05
_PAGE_D = 0.02
_PAGE_H = 0.5
#: Lautrup's example: a core of 1 cm turning at 63 s⁻¹, his k to six digits.
_LAUTRUP_C = 0.01
_LAUTRUP_OMEGA = 63.0
_LAUTRUP_K = 0.693147
#: Clemens and Duinmeijer's tank: 2.5 m³/h, Γ = 0.111 m²/s measured 0.15 m out,
#: an outlet of 0.044 m, 0.90 m of water.
_CD_Q_L_MIN = 2.5 * 1000 / 60
_CD_GAMMA = 0.111
_CD_D = 0.044
_CD_H = 0.90
#: One centimetre from the axis, where the speed and the surface are checked.
_CM = 0.01


def _log_sum(f: Callable[[float], float], start: float, stop: float, n: int = 20000) -> float:
    """``∫ f(r) dr`` from ``start`` to ``stop`` by Simpson's rule in ``ln r``: a
    reader's own sum over the many orders of magnitude a vortex spans."""
    u0, u1 = math.log(start), math.log(stop)
    h = (u1 - u0) / n
    total = 0.0
    for j in range(n + 1):
        r = math.exp(u0 + j * h)
        weight = 1 if j in (0, n) else (4 if j % 2 else 2)
        total += weight * f(r) * r
    return total * h / 3


def _dip_by_hand(gamma: float, pull: float, nu_t: float, r0: float) -> float:
    """``(1/g)·∫_{r0}^∞ v²/r dr`` with ``v = Γ/(2πr)·(1 − exp(−a·r²/(2ν_t)))``: the
    sources' slope of the surface summed outwards, the last stretch, where the
    core is long gone, as the line vortex's ``(Γ/2π)²/(2·g·r²)``."""
    width = math.sqrt(2 * nu_t / pull)
    far = 1e4 * width

    def slope(r: float) -> float:
        v = gamma / (2 * math.pi * r) * (1 - math.exp(-pull * r * r / (2 * nu_t)))
        return v * v / (G * r)

    start = max(r0, 1e-6 * width)
    return _log_sum(slope, start, far) + (gamma / (2 * math.pi)) ** 2 / (2 * G * far**2)


def _pull(q_l_min: float, d: float, h: float) -> float:
    """Eq. (8): ``a = 2Q/(πD²H)``, the outflow in m³/s."""
    return 2 * (q_l_min / 60_000) / (math.pi * d * d * h)


def _page_gamma() -> float:
    return 2 * math.pi * _WALL_M * _PAGE_SWIRL


def _lautrup_drain() -> engine.Drain:
    """The page set to Lautrup's vortex: ``C = Ω·c²`` along the wall, ``C/R``, and
    the outflow whose pull makes the core 1 cm, ``a = 2ν_t/c²`` turned round by (8)."""
    swirl = _LAUTRUP_OMEGA * _LAUTRUP_C**2 / _WALL_M
    nu_t = _NU + _K * 2 * math.pi * _LAUTRUP_OMEGA * _LAUTRUP_C**2
    pull = 2 * nu_t / _LAUTRUP_C**2
    q_l_min = pull * math.pi * _PAGE_D**2 * _PAGE_H / 2 * 60_000
    return engine.Drain(outflow_l_min=q_l_min, swirl_m_s=swirl)


_LAUTRUP = _lautrup_drain()
_CD = engine.Drain(
    outflow_l_min=_CD_Q_L_MIN, swirl_m_s=_CD_GAMMA / (2 * math.pi * _WALL_M), drain_m=_CD_D, depth_m=_CD_H
)


def _setting(d: engine.Drain) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the drain's four inputs."""
    return {"outflow_l_min": d.outflow_l_min, "swirl_m_s": d.swirl_m_s, "drain_m": d.drain_m, "depth_m": d.depth_m}


CASES: tuple[Case, ...] = (
    Case(
        key="lautrup",
        unit="m",
        # 0.693147 · (63 s⁻¹)² · (0.01 m)² / 9.80665 m/s² = 0.02805 m: his "2.8 cm".
        expected=lambda: _LAUTRUP_K * _LAUTRUP_OMEGA**2 * _LAUTRUP_C**2 / G,
        measured=lambda: engine.figures(_LAUTRUP).funnel_m,
        # His k to six digits against ln 2: 2.6·10⁻⁷ apart.
        tolerance=1e-6,
        sources=(_DEPTH, _INTERPOLATING),
        setting=_setting(_LAUTRUP),
    ),
    Case(
        key="surface",
        unit="m",
        # The page's vortex: its surface 1 cm from the axis lies 2.79 cm below the level.
        expected=lambda: _dip_by_hand(
            _page_gamma(), _pull(_PAGE_Q_L_MIN, _PAGE_D, _PAGE_H), _NU + _K * _page_gamma(), _CM
        ),
        measured=lambda: engine.dip_m(_PAGE, _CM),
        # Simpson's sum over 20,000 steps against the closed form: rounding only.
        tolerance=1e-8,
        sources=(_SLOPE, _INTERPOLATING, _CD_DEPTH, _CD_EDDY, _VISCOSITY, _DENSITY),
        setting=_setting(_PAGE),
    ),
    Case(
        key="odgaard",
        unit="m",
        # Their tank at 2.5 m³/h and Γ = 0.111 m²/s: a = 0.2537 s⁻¹, ν_t = 7.66·10⁻⁶ m²/s, 0.365 m.
        expected=lambda: _dip_by_hand(_CD_GAMMA, _pull(_CD_Q_L_MIN, _CD_D, _CD_H), _NU + _K * _CD_GAMMA, 0.0),
        measured=lambda: engine.figures(_CD).funnel_m,
        tolerance=1e-8,
        sources=(_CD_DEPTH, _CD_EDDY, _CD_TANK, _CD_BURGERS, _VISCOSITY, _DENSITY),
        setting=_setting(_CD),
    ),
    Case(
        key="core",
        unit="m",
        # Their r_c with 1.25·r²/r_c² = a·r²/(2ν_t): √(2.5·ν_t/a) = 6.72 mm on the page.
        expected=lambda: math.sqrt(1.25 * 2 * (_NU + _K * _page_gamma()) / _pull(_PAGE_Q_L_MIN, _PAGE_D, _PAGE_H)),
        measured=lambda: engine.figures(_PAGE).fastest_r_m,
        # Their 1.25 is the exact 1.2564 to two decimals: 0.26 % on the radius.
        tolerance=0.005,
        sources=(_CD_BURGERS, _CD_PEAK),
        setting=_setting(_PAGE),
    ),
    Case(
        key="burgers",
        unit="m/s",
        # Γ/(2π·1 cm)·(1 − exp(−α·r²/(2ν_t))) on the page: 0.703 m/s, the line vortex's 0.75 cut by the core.
        expected=lambda: (
            _page_gamma()
            / (2 * math.pi * _CM)
            * (1 - math.exp(-_pull(_PAGE_Q_L_MIN, _PAGE_D, _PAGE_H) * _CM**2 / (2 * (_NU + _K * _page_gamma()))))
        ),
        measured=lambda: engine.speed_m_s(_PAGE, _CM),
        # The same formula by another hand.
        tolerance=1e-12,
        sources=(_WIKI_BURGERS, _CD_DEPTH, _CD_EDDY),
        setting=_setting(_PAGE),
    ),
    Case(
        key="bucket",
        unit="m",
        # ω = 0.05/0.15 s⁻¹, α = ω²/(2g), the wall α·R² above the middle: 0.127 mm.
        expected=lambda: (_PAGE_SWIRL / _WALL_M) ** 2 / (2 * G) * _WALL_M**2,
        measured=lambda: engine.figures(_PAGE).bucket_m,
        tolerance=1e-12,
        sources=(_PARABOLOID,),
        setting=_setting(_PAGE),
    ),
)
