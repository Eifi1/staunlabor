"""Unstirring, checked: the speed the page moves the ink at against the
Couette profile, the drop turned there and back against a Stokes flow's
reversibility, the Reynolds and Taylor numbers of glycerine at the exhibit's
pace against their definitions and Taylor's threshold, and the ink's wandering
against the mean square displacement ``2·D·t`` with Stokes, Einstein and
Sutherland's ``D``.

The functions the page calls through its port (``simulate/unstir.ts``):
``share``, ``reynolds``, ``taylor``, ``start``, ``step`` and ``apart_m``. The
expected values are worked out here from the sources' formulas and the
glycerine's figures as the source prints them, never from the engine's own
functions.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import unstir as engine

_COUETTE = Source(
    cite="Wikipedia, “Taylor–Couette flow”, §Flow description (after Davey, J. Fluid Mech. 14, 1962)",
    url="https://en.wikipedia.org/wiki/Taylor%E2%80%93Couette_flow",
    quote="If the inner cylinder with radius R_1 is rotating at constant angular velocity \\Omega_1 and the outer "
    "cylinder with radius R_2 is rotating at constant angular velocity \\Omega_2 as shown in figure, then the "
    "azimuthal velocity component is given by v_\\theta= Ar + \\frac{B}{r}, \\quad A = \\Omega_1 "
    "\\frac{\\mu-\\eta^2}{1-\\eta^2}, \\quad B = \\Omega_1 R_1^2 \\frac{1-\\mu}{1-\\eta^2} where \\mu = "
    "\\frac{\\Omega_2}{\\Omega_1}, \\quad \\eta=\\frac{R_1}{R_2}.",
)
_TAYLOR = Source(
    cite="Wikipedia, “Taylor–Couette flow”, §Taylor's criterion",
    url="https://en.wikipedia.org/wiki/Taylor%E2%80%93Couette_flow#Taylor's_criterion",
    quote="A better definition of Taylor number in the thin-gap approximation is \\mathrm{Ta} = - "
    "\\frac{2A\\Omega_1R_2^4}{\\nu^2}(1-\\eta)^4(1+\\mu). In terms of this Taylor number, the critical condition "
    "for same-sense rotation was found to be \\mathrm{Ta}_c=1708, \\quad 0\\leq\\mu\\leq 1.",
)
_REVERSIBLE = Source(
    cite="Wikipedia, “Stokes flow”, §Properties, Time-reversibility",
    url="https://en.wikipedia.org/wiki/Stokes_flow#Properties",
    quote="Time-reversibility: An immediate consequence of instantaneity, time-reversibility means that a "
    "time-reversed Stokes flow solves the same equations as the original Stokes flow. … Time reversibility means "
    "that it is difficult to mix two fluids using creeping flow. [Figure:] Dye has been injected into a viscous "
    "fluid sandwiched between two concentric cylinders (top panel). The core cylinder is then rotated to shear the "
    "dye into a spiral as viewed from above. … The rotation is then reversed bringing the cylinder to its original "
    'position. The dye "unmixes" (bottom panel). Reversal is not perfect because some diffusion of dye occurs.',
)
_DEMONSTRATION = Source(
    cite="Wikipedia, “Stokes flow”, §Demonstration of time-reversibility",
    url="https://en.wikipedia.org/wiki/Stokes_flow#Demonstration_of_time-reversibility",
    quote="The cylinders are rotated relative to one another at a low speed, which together with the high "
    "viscosity of the fluid and thinness of the gap gives a low Reynolds number, so that the apparent mixing of "
    "colors is actually laminar and can then be reversed to approximately the initial state.",
)
_STOKES = Source(
    cite="Wikipedia, “Stokes flow”, introduction",
    url="https://en.wikipedia.org/wiki/Stokes_flow",
    quote="Stokes flow (named after George Gabriel Stokes), also named creeping flow or creeping motion, is a type "
    "of fluid flow where advective inertial forces are small compared with viscous forces. The Reynolds number is "
    "low, i.e. \\mathrm{Re} \\ll 1.",
)
_REYNOLDS = Source(
    cite="Wikipedia, “Reynolds number”, §Definition",
    url="https://en.wikipedia.org/wiki/Reynolds_number",
    quote="The Reynolds number is defined as: \\mathrm{Re} = \\frac{u L}{\\nu} = \\frac{\\rho u L}{\\mu} where: ρ "
    "is the density of the fluid (SI units: kg/m3) u is the flow velocity (m/s) L is a characteristic length (m) μ "
    "is the dynamic viscosity of the fluid (Pa·s or N·s/m2 or kg/(m·s)) ν is the kinematic viscosity of the fluid "
    "(m2/s).",
)
_GLYCEROL = Source(
    cite="Wikipedia, “Glycerol”, infobox, Properties (viscosity after Segur and Oberstar, Ind. Eng. Chem. 43, 1951)",
    url="https://en.wikipedia.org/wiki/Glycerol",
    quote="Density 1.261 g/cm3 … Viscosity 1.412 Pa·s (20 °C)",
)
_MSD = Source(
    cite="Wikipedia, “Mean squared displacement”, §Derivation of the MSD for a Brownian particle in 1D",
    url="https://en.wikipedia.org/wiki/Mean_squared_displacement",
    quote="The second cumulant is \\kappa_2 = 2Dt, \\, the factor 2 comes from the factorial factor in the "
    "denominator of the cumulant generating function. … Plugging the results for the first and second moments "
    "back, one finds the MSD, \\left\\langle \\left(x(t) - x_0\\right)^2 \\right\\rangle = 2Dt.",
)
_SES = Source(
    cite="Wikipedia, “Einstein relation (kinetic theory)”, introduction",
    url="https://en.wikipedia.org/wiki/Einstein_relation_(kinetic_theory)",
    quote="Stokes–Einstein–Sutherland equation, for diffusion of spherical particles through a liquid with low "
    "Reynolds number: D = \\frac{k_\\text{B} T}{6\\pi\\,\\eta\\,r} … η is the dynamic viscosity; r is the Stokes "
    "radius of the spherical particle.",
)

#: Glycerine as the source prints it: 1.261 g/cm³, 1.412 Pa·s at 20 °C.
_DENSITY = 1261.0
_VISCOSITY = 1.412
#: Boltzmann's constant (exact since 2019), the room at 20 °C, and the ink's
#: molecule taken as a sphere half a nanometre in radius, as the page says.
_K_B = 1.380649e-23
_ROOM_K = 293.15
_INK_M = 0.5e-9

#: The exhibit: inner radius 3 cm, outer 4.5 cm, typed in.
_INNER = 0.03
_OUTER = 0.045
#: A turn in four seconds.
_PACE = 2 * math.pi / 4
#: The drop left alone this long for the wandering.
_REST_S = 10.0

_EXHIBIT = engine.Couette()


def _a_b() -> tuple[float, float]:
    """A and B with the outer cylinder at rest, μ = 0."""
    eta = _INNER / _OUTER
    mu = 0.0
    a = _PACE * (mu - eta**2) / (1 - eta**2)
    b = _PACE * _INNER**2 * (1 - mu) / (1 - eta**2)
    return a, b


def _profile_hand() -> float:
    """v_θ = A·r + B/r in the middle of the gap, mm/s."""
    a, b = _a_b()
    r = (_INNER + _OUTER) / 2
    return (a * r + b / r) * 1000


def _profile_measured() -> float:
    """The speed the page's step moves a point in the middle of the gap at:
    its ring's share of the turn, times the cylinder's rate, times r."""
    r = engine.middle_m(_EXHIBIT)
    return engine.share(_EXHIBIT, r) * _PACE * r * 1000


def _there_and_back() -> float:
    """Four turns forward in 240 steps of six degrees, four back in four whole
    turns, no time passing: how far the drop's points are from where they
    were put in, mm."""
    forward = [(engine.TURNS * 2 * math.pi / 240, 0.0)] * 240
    back = [(-2 * math.pi, 0.0)] * engine.TURNS
    start = engine.start(_EXHIBIT)
    return engine.apart_m(start, engine.run(_EXHIBIT, forward + back, start)) * 1000


def _reynolds_hand() -> float:
    """Re = ρ·u·L/μ, u the inner wall's speed Ω·R₁, L the gap R₂ − R₁."""
    return _DENSITY * (_PACE * _INNER) * (_OUTER - _INNER) / _VISCOSITY


def _taylor_hand() -> float:
    """The thin gap's Ta = −2·A·Ω₁·R₂⁴·(1 − η)⁴·(1 + μ)/ν², μ = 0."""
    a, _ = _a_b()
    eta = _INNER / _OUTER
    nu = _VISCOSITY / _DENSITY
    return -2 * a * _PACE * _OUTER**4 * (1 - eta) ** 4 * (1 + 0.0) / nu**2


def _wander_hand() -> float:
    """√(2·D·t) in each direction, D = k_B·T/(6π·η·r), µm."""
    d = _K_B * _ROOM_K / (6 * math.pi * _VISCOSITY * _INK_M)
    return math.sqrt(2 * d * _REST_S) * 1e6


def _wander_measured() -> float:
    """The drop left alone for ten seconds at the page's frame: how far its
    points have wandered, each way, root mean square, µm."""
    frames = round(_REST_S / engine.FRAME_S)
    start = engine.start(_EXHIBIT)
    return engine.wandered_m(start, engine.run(_EXHIBIT, [(0.0, engine.FRAME_S)] * frames, start)) * 1e6


def _wander_tolerance() -> float:
    """Three standard errors of a root mean square over 2N squares: the mean
    of 2N squared normal deviates scatters by √(2/(2N)) of itself (their
    variance is twice their mean squared), its root by half that."""
    return 3 * 0.5 * math.sqrt(2 / (2 * _EXHIBIT.particles))


def _setting(drive: str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: glycerine, a fresh drop, and how the
    cylinder is turned: four turns forward, there and back, or not at all."""
    return {"viscosity_pa_s": _VISCOSITY, "drive": drive}


CASES: tuple[Case, ...] = (
    Case(
        key="profile",
        unit="mm/s",
        expected=_profile_hand,
        measured=_profile_measured,
        # One formula written two ways: s(r)·Ω·r and A·r + B/r differ in rounding.
        tolerance=1e-12,
        sources=(_COUETTE,),
        setting=_setting("forward"),
    ),
    Case(
        key="reversal",
        unit="mm",
        expected=lambda: 0.0,
        measured=_there_and_back,
        # Every point is turned by s(r) times the turns, the same r each way:
        # what is left is rounding, far under a picometre.
        tolerance=1e-9,
        sources=(_REVERSIBLE, _DEMONSTRATION),
        setting=_setting("there_and_back"),
    ),
    Case(
        key="reynolds",
        unit="",
        expected=_reynolds_hand,
        measured=lambda: engine.reynolds(_EXHIBIT, _PACE),
        tolerance=1e-12,
        sources=(_REYNOLDS, _GLYCEROL, _STOKES),
        derived=True,
        setting=_setting("forward"),
    ),
    Case(
        key="taylor",
        unit="",
        expected=_taylor_hand,
        measured=lambda: engine.taylor(_EXHIBIT, _PACE),
        # The engine's 2·Ω²·R₁²·d³/((R₁ + R₂)·ν²) is the source's with A put in.
        tolerance=1e-12,
        sources=(_TAYLOR, _COUETTE, _GLYCEROL),
        setting=_setting("forward"),
    ),
    Case(
        key="wander",
        unit="µm",
        expected=_wander_hand,
        measured=_wander_measured,
        tolerance=_wander_tolerance(),
        sources=(_MSD, _SES, _GLYCEROL),
        setting=_setting("rest"),
    ),
)
