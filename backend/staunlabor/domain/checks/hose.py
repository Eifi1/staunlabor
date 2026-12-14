"""The dancing hose, checked: the cantilever's first two roots and its lowest
frequency without flow against Wikipedia's figures; with a weightless flow
(``β = 0``) the pipe is Beck's column, whose follower load flutters at
``Pl²/EI ≈ 20.05``; the hanging pipe of the literature (``β = 0.142``,
``γ = 18.9``) against a Galerkin computation of its ``u_cr``; and the push of
the water leaving the end, ``ρ·A·U²``, worked out from the rocket's thrust.

What is measured is what the page computes, the port's line for line:
``beam_root``, the roots of ``eigenvalues``, ``critical_speed`` (eight
cantilever modes, the roots followed from the flowless hose, the crossing
halved) and ``thrust_n``. What is expected is the sources' figures, or worked
out here by hand.

The Galerkin value of the hanging pipe is quoted from Dehrouyeh-Semnani's
preprint, which computes it with three, four and five functions of its own
(the slope's, not the deflection's); its last step, from four to five, moves
it by 0.33 %, and that is the case's tolerance. The equations it solves are
Païdoussis's, in the same three numbers.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import water_hose as engine

_BEAM = "https://en.wikipedia.org/wiki/Euler%E2%80%93Bernoulli_beam_theory"
_BEAM_CITE = "Wikipedia, “Euler–Bernoulli beam theory”, §Dynamic analysis, Example: Cantilevered beam"
_ROOTS = Source(
    cite=_BEAM_CITE,
    url=_BEAM,
    quote="If we apply these conditions, non-trivial solutions are found to exist only if "
    "cosh(βₙL) cos(βₙL) + 1 = 0. This nonlinear equation can be solved numerically. The first four roots are "
    "β₁L = 0.596864π, β₂L = 1.49418π, β₃L = 2.50025π, and β₄L = 3.49999π.",
)
_FREQUENCY = Source(
    cite=_BEAM_CITE,
    url=_BEAM,
    quote="The corresponding natural frequencies of vibration are ω₁ = β₁² √(EI/μ) = (3.5160/L²) √(EI/μ), …",
)
_DOARE = Source(
    cite="O. Doaré, “Dissipation induced instabilities of structures coupled to a flow” (lecture notes, CISM "
    "course, 2018), §2.2 The fluid-conveying pipe model system, Eqs. (67)–(68)",
    url="https://perso.ensta.fr/~doare/files/doare_cism2018.pdf",
    quote="where β is the mass ratio, β = ρS/(m + ρS) ∈ [0, 1]. Note that the case β = 0 is strictly equivalent to "
    "a cantilevered beam with a follower force, referred to as the Beck’s column (Beck, 1952)",
)
_BECK = Source(
    cite="O. N. Kirillov & M. L. Overton, “Finding the strongest stable massless column with a follower load and "
    "relocatable concentrated masses”, arXiv:2008.09551 (2021), Appendix A, Eqs. (A.4), (A.5)",
    url="https://arxiv.org/abs/2008.09551",
    quote="p = Pl²/EI … ∂ξ⁴f + p∂ξ²f + λ²f = 0 … It is well-established that the uniform Beck column is stable "
    "against flutter if the dimensionless follower force, p, is such that 0 ≤ p ≲ 20.05",
)
_HANGING = Source(
    cite="A. M. Dehrouyeh-Semnani, “A quaternion-based mathematical model for geometrically exact dynamic "
    "analysis of cantilevered pipe conveying fluid”, arXiv:2311.06252 (2023), §4",
    url="https://arxiv.org/abs/2311.06252",
    quote="It is acknowledged that a hanging cantilevered pipe conveying fluid, which is described in Section 2.1, "
    "loses its stability at a critical flow velocity via flutter instability … Figure 7 displays the nonlinear "
    "geometrically exact dynamic response of the cantilevered pipe conveying fluid in the dimensionless flow "
    "velocity range of [6 10] for β = 0.142, γ = 18.9, and α = 0. … It should be pointed out that the "
    "dimensionless critical flow velocities for N = 3, 4, and 5, are as follows Ucr = 6.175, 6.1425, and 6.1225, "
    "respectively.",
)
_PAIDOUSSIS = Source(
    cite="M. P. Païdoussis, “Dynamics of tubular cantilevers conveying fluid”, J. Mech. Eng. Sci. 12, 85–103 "
    "(1970), abstract (as Crossref holds it)",
    url="https://doi.org/10.1243/JMES_JOUR_1970_012_017_02",
    quote="It is shown that, when the velocity of the fluid exceeds a certain value, the cantilever in all cases "
    "becomes subject to oscillatory instability. In the case of hanging cantilevers buckling instability does not "
    "occur.",
)
_GARDEN = Source(
    cite="T. Szmidt, R. Konowrocki & D. Pisarski, “Stabilization of a cantilever pipe conveying fluid using "
    "electromagnetic actuators of the transformer type”, Meccanica 56, 2879–2892 (2021), §1 and §2.1",
    url="https://www.ippt.pan.pl/repository/open/o7281.pdf",
    quote="Consider a cantilever pipe with flow. When the flow velocity is high enough, the steady equilibrium "
    "position becomes unstable and self-excited lateral vibrations appear [16]. This phenomenon can be easily "
    "observed in a loose garden hose conveying water in which momentum flux causes the follower thrust and a "
    "snake-like motion of the free end. … One is the inertial force of the moving fluid … which is an equivalent "
    "to the follower force in Beck’s problem and destabilizes the system. The other is the Coriolis force … which "
    "exerts a damping effect.",
)
_NAME = Source(
    cite="C. D. Díaz-Marín & A. Jenkins, “A physical approach to dissipation-induced instabilities”, "
    "arXiv:1806.01527 (2018), §4",
    url="https://arxiv.org/abs/1806.01527",
    quote="The flutter of an elastic pipe with one free end and U > v is known as the “garden hose instability” "
    "(see Fig. 8).",
)
_THRUST = Source(
    cite="Wikipedia, “Thrust”",
    url="https://en.wikipedia.org/wiki/Thrust",
    quote="A rocket is propelled forward by a thrust equal in magnitude, but opposite in direction, to the "
    "time-rate of momentum change of the exhaust gas accelerated from the combustion chamber through the rocket "
    "engine nozzle. This is the exhaust velocity with respect to the rocket, times the time-rate at which the mass "
    "is expelled, or in mathematical terms: T = v dm/dt",
)

#: Wikipedia's first two roots, as multiples of π, and the first frequency's number.
_ROOT_1 = 0.596864
_ROOT_2 = 1.49418
_OMEGA_1 = 3.5160

#: Beck's column's critical load, ``Pl²/EI``, as Kirillov and Overton give it.
_BECK_P = 20.05

#: The hanging pipe of the literature and its Galerkin ``u_cr`` with five functions.
_HANGING_BETA = 0.142
_HANGING_GAMMA = 18.9
_HANGING_U = 6.1225

#: The page's flow where its hose starts to whip, L/min (rounded), for the thrust.
_FLOW_L_MIN = 95.0


def _setting(flow_l_min: float, length_m: float = 1.0, gravity: float = 1.0) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the flow, the hanging length, and
    gravity on (1) or off (0, the hose swinging in a horizontal plane)."""
    return {"flow_l_min": flow_l_min, "length_m": length_m, "gravity": gravity}


def _page_beta() -> float:
    return engine.mass_ratio(engine.Hose())


def _lowest_frequency() -> float:
    """The page's hose without flow and without gravity: its slowest root's
    ``|Im s|``, in ``τ``'s units."""
    return min(abs(r[1]) for r in engine.eigenvalues(_page_beta(), 0.0, 0.0))


def _beck_load() -> float:
    """``u_cr²`` with a weightless flow and no gravity: Beck's ``p``, since
    ``η'''' + u²·η'' + η̈ = 0`` is Kirillov and Overton's (A.5) with ``p = u²``."""
    u_cr = engine.critical_speed(0.0, 0.0)
    assert u_cr is not None, "Beck's column did not flutter"
    return u_cr**2


def _hanging_u() -> float:
    u_cr = engine.critical_speed(_HANGING_BETA, _HANGING_GAMMA)
    assert u_cr is not None, "the hanging pipe did not flutter"
    return u_cr


def _thrust_by_hand() -> float:
    """``T = v·dm/dt`` with ``dm/dt = ρ·Q`` and ``v = Q/A``, ``Q`` from litres
    a minute, ``A`` the 16 mm bore."""
    q = _FLOW_L_MIN / 1000 / 60
    area = math.pi * 0.016**2 / 4
    return q / area * 1000 * q


CASES: tuple[Case, ...] = (
    Case(
        key="root",
        unit="–",
        expected=lambda: _ROOT_1 * math.pi,
        measured=lambda: engine.beam_root(1),
        # Six digits: half the last one is 8 parts in ten million.
        tolerance=1e-6,
        sources=(_ROOTS,),
        setting=_setting(0.0),
    ),
    Case(
        key="second",
        unit="–",
        expected=lambda: _ROOT_2 * math.pi,
        measured=lambda: engine.beam_root(2),
        # Six digits: half the last one is 3.3 parts in a million.
        tolerance=4e-6,
        sources=(_ROOTS,),
        setting=_setting(0.0),
    ),
    Case(
        key="frequency",
        unit="–",
        expected=lambda: _OMEGA_1,
        measured=_lowest_frequency,
        # Five digits: half the last one is 1.4 parts in a hundred thousand.
        tolerance=1.5e-5,
        sources=(_FREQUENCY, _ROOTS),
        setting=_setting(0.0, gravity=0.0),
    ),
    Case(
        key="beck",
        unit="–",
        expected=lambda: _BECK_P,
        measured=_beck_load,
        # Four digits: half the last one is 2.5 parts in ten thousand.
        tolerance=2.5e-4,
        sources=(_BECK, _DOARE, _GARDEN),
        setting=_setting(70.0, gravity=0.0),
    ),
    Case(
        key="hanging",
        unit="–",
        expected=lambda: _HANGING_U,
        measured=_hanging_u,
        # The source's own last step, from four functions to five: 0.33 %.
        tolerance=0.0033,
        sources=(_HANGING, _PAIDOUSSIS, _GARDEN, _NAME),
        setting=_setting(110.0, length_m=0.71),
    ),
    Case(
        key="thrust",
        unit="N",
        expected=_thrust_by_hand,
        measured=lambda: engine.thrust_n(engine.Hose(), _FLOW_L_MIN),
        tolerance=1e-12,
        sources=(_THRUST, _GARDEN),
        setting=_setting(_FLOW_L_MIN),
        derived=True,
    ),
)
