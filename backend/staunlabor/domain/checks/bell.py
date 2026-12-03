"""The water bell, checked: the flat sheet's radius against Taylor's and
Clanet's, the sheet's first bend against the balance across it, its thickness
against continuity and Bernoulli, and the bell without gravity against the
catenary that balance becomes.

What is measured is what the page draws: the engine's sheet, stepped by
Runge–Kutta from the disc's edge (``sheet``), its turning where it leaves the
disc, and its thickness where it is widest. The expected values are worked out
here from the sources' formulas, the water's density typed in again.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import bell as engine

_LECTURE = "https://ocw.mit.edu/courses/18-357-interfacial-phenomena-fall-2010/bed973da33a2dc15b76d0b6bb043d9e2_MIT18_357F10_Lecture13.pdf"

_TAYLOR = Source(
    cite="J. W. M. Bush, MIT 18.357 Interfacial Phenomena (2010), Lecture 13 “Fluid Sheets”, §13.2 Circular "
    "Sheet, eqs. (13.4)–(13.6)",
    url=_LECTURE,
    quote="The sheet radius is prescribed by a balance of radial forces; specifically, the inertial force must "
    "balance the curvature force: ρu²h = 2σ (13.4) … Substituting the form (13.5) for h into the force balance "
    "(13.4) yields the sheet radius, or so-called Taylor radius: R_T = ρQu/(4πσ) (13.6) The sheet radius "
    "increases with source flux and sheet speed, but decreases with surface tension.",
)
_CLANET = Source(
    cite="C. Clanet, “Dynamics and stability of water bells”, J. Fluid Mech. 430, 111–147 (2001), abstract",
    url="https://www.cambridge.org/core/journals/journal-of-fluid-mechanics/article/abs/dynamics-and-stability-of-water-bells/6D90C56CB246970C44C04061AFF35312",
    quote="when a cylindrical jet of diameter D0 impacts with the velocity U0 normally on to a disc of diameter "
    "Di. … Weber number, We ≡ ρU0²D0/σ … The shape of the resulting bell is shown to be a catenary, first "
    "analytically described by Joseph Boussinesq in 1869. This shape results from the equilibrium between surface "
    "tension and centrifugal acceleration and is characterized by the length L ≡ D0We/16.",
)
_BALANCE = Source(
    cite="J. W. M. Bush, MIT 18.357 Interfacial Phenomena (2010), Lecture 13 “Fluid Sheets”, §13.5 Water Bells, "
    "eqs. (13.16)–(13.17)",
    url=_LECTURE,
    quote="u is the sheet speed, and φ the angle made between the sheet and the vertical. rc is the local radius "
    "of curvature of a meridional line … The total curvature force acting normal to the bell surface is given by "
    "2σ∇·n = 2σ(1/rc + cos φ/r) (13.16) Note that the factor of two results from there being two free surfaces. "
    "The force balance normal to the sheet thus takes the form: 2σ/rc + 2σ cos φ/r − ΔP + ρgt sin φ − ρtu²/rc = 0 "
    "(13.17)",
)
_FLUX = Source(
    cite="J. W. M. Bush, MIT 18.357 Interfacial Phenomena (2010), Lecture 13 “Fluid Sheets”, §13.5 Water Bells, "
    "eq. (13.14)",
    url=_LECTURE,
    quote="The sheet has constant density ρ and thickness t(r, z). Q is the total volume flux in the sheet. … "
    "Flux conservation requires that Q = 2πrtu (13.14)",
)
_BERNOULLI = Source(
    cite="J. Mohd, A. Yadav and D. Das, “Classifications and scaling of generic shaped, steady and unsteady water "
    "bells formed by a jet impinging onto a vial”, J. Fluid Mech. 999, A96 (2024), §2",
    url="https://doi.org/10.1017/jfm.2024.928",
    quote="The thickness of the water sheet, h, at a general point Z1 (figure 1) can be given as ṁ/(2πrρu) using "
    "the continuity principle, where u denotes the magnitude of the fluid velocity at point Z1. Application of the "
    "conservation of the linear momentum in the tangential direction yields the relation u² = v0² − 2gz, g being "
    "the acceleration due to gravity.",
)

#: Water at 20 °C, kg/m³: the hand's own.
_RHO = 998.2

#: The page's bell: 5 l/min through an 8 mm nozzle on a 3 cm disc, the sheet
#: leaving level, water's surface tension, the Earth's gravity.
_PAGE = engine.Bell()

#: Without gravity, the sheet leaving level: the flat sheet.
_FLAT = engine.Bell(gravity_m_s2=0.0)

#: The sheet leaving 30° down, with gravity and without.
_DOWN = engine.Bell(angle_deg=-30.0)
_WEIGHTLESS = engine.Bell(angle_deg=-30.0, gravity_m_s2=0.0)


def _flow(bell: engine.Bell) -> float:
    """Q in m³/s from the page's litres a minute."""
    return bell.flow_l_min / 1000 / 60


def _speed(bell: engine.Bell) -> float:
    """U₀ = Q/(πD₀²/4)."""
    return _flow(bell) / (math.pi * bell.nozzle_m**2 / 4)


def _length_m(bell: engine.Bell) -> float:
    """Clanet's L ≡ D₀·We/16, We ≡ ρU₀²D₀/σ."""
    u0 = _speed(bell)
    we = _RHO * u0 * u0 * bell.nozzle_m / bell.tension_n_m
    return bell.nozzle_m * we / 16


def _rim_m(bell: engine.Bell) -> float:
    """Where the page's flat sheet ends: the radius it stops at, its rim."""
    made = engine.sheet(bell)
    if made.ends != "rim":
        raise ValueError("the flat sheet ends in its rim")
    return made.end_r_m


def _bend_hand(bell: engine.Bell) -> float:
    """1/r_c from (13.17) with ΔP = 0 where the sheet leaves the disc's edge:
    (2σ cos φ/r + ρgt sin φ)/(ρtu² − 2σ), t = Q/(2πrU), φ from the vertical."""
    r = bell.disc_m / 2
    u = _speed(bell)
    t = _flow(bell) / (2 * math.pi * r * u)
    phi = math.radians(90 + bell.angle_deg)
    sigma = bell.tension_n_m
    g = bell.gravity_m_s2
    return (2 * sigma * math.cos(phi) / r + _RHO * g * t * math.sin(phi)) / (_RHO * t * u * u - 2 * sigma)


def _bend_run(bell: engine.Bell) -> float:
    """The page's turning as the sheet leaves the disc, closing the bell positive."""
    angle = math.radians(bell.angle_deg)
    return -engine.turning_per_m(bell, bell.disc_m / 2, 0.0, math.cos(angle), math.sin(angle))


def _widest_hand(bell: engine.Bell) -> float:
    """t = Q/(2πru) where the page's bell is widest, u² = U₀² − 2gz there."""
    made = engine.sheet(bell)
    u = math.sqrt(_speed(bell) ** 2 - 2 * bell.gravity_m_s2 * made.widest_z_m)
    return _flow(bell) / (2 * math.pi * made.widest_m * u)


def _catenary(bell: engine.Bell) -> tuple[float, float]:
    """Without gravity the balance (13.17), ΔP = 0, reads (L − r)·|sin ψ| =
    (L − R)·sin θ₀: the catenary L − r = a·cosh((z − z_e)/a), a = (L − R)·sin θ₀.
    Its widest radius, L − a, and how far below the disc it meets the pipe."""
    big = _length_m(bell)
    r = bell.disc_m / 2
    pipe = bell.nozzle_m / 2 + 0.001
    a = (big - r) * math.sin(math.radians(-bell.angle_deg))
    return big - a, a * (math.acosh((big - r) / a) + math.acosh((big - pipe) / a))


def _closing_run(bell: engine.Bell) -> float:
    made = engine.sheet(bell)
    if made.ends != "closed":
        raise ValueError("the bell closes on the pipe")
    return -made.end_z_m


def _setting(bell: engine.Bell) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the whole bell."""
    return {
        "flow_l_min": bell.flow_l_min,
        "disc_m": bell.disc_m,
        "angle_deg": bell.angle_deg,
        "nozzle_m": bell.nozzle_m,
        "tension_n_m": bell.tension_n_m,
        "gravity_m_s2": bell.gravity_m_s2,
    }


CASES: tuple[Case, ...] = (
    Case(
        key="taylor",
        unit="cm",
        expected=lambda: 100 * _length_m(_FLAT),
        measured=lambda: 100 * _rim_m(_FLAT),
        # The page stops a millionth of the radius short of the rim, where the
        # sheet's curvature has no finite value left.
        tolerance=2e-6,
        sources=(_TAYLOR, _CLANET),
        setting=_setting(_FLAT),
    ),
    Case(
        key="exit_bend",
        unit="1/m",
        expected=lambda: _bend_hand(_DOWN),
        measured=lambda: _bend_run(_DOWN),
        tolerance=1e-12,
        sources=(_BALANCE, _FLUX),
        setting=_setting(_DOWN),
    ),
    Case(
        key="thickness",
        unit="µm",
        expected=lambda: 1e6 * _widest_hand(_PAGE),
        measured=lambda: 1e6 * engine.figures(_PAGE).widest_thickness_m,
        tolerance=1e-12,
        sources=(_FLUX, _BERNOULLI),
        setting=_setting(_PAGE),
    ),
    Case(
        key="catenary_width",
        unit="cm",
        expected=lambda: 100 * _catenary(_WEIGHTLESS)[0],
        measured=lambda: 100 * engine.sheet(_WEIGHTLESS).widest_m,
        # Runge–Kutta's error at some 650 steps, the widest point placed within
        # its step by halving.
        tolerance=1e-9,
        sources=(_BALANCE, _CLANET),
        derived=True,
        setting=_setting(_WEIGHTLESS),
    ),
    Case(
        key="catenary_depth",
        unit="cm",
        expected=lambda: 100 * _catenary(_WEIGHTLESS)[1],
        measured=lambda: 100 * _closing_run(_WEIGHTLESS),
        tolerance=1e-9,
        sources=(_BALANCE, _CLANET),
        derived=True,
        setting=_setting(_WEIGHTLESS),
    ),
)
