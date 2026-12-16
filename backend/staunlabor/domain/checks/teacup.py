"""The tea leaves in the cup, checked: the floor's flow 45° inwards of the
water's turn, the height where the layer's spiral runs parallel to the water
again, the time a spun-up cup's water needs to catch up, how fast stirred water
turns a minute on, the layer's upflow against Bödewadt's exact one, and the
time a flake from the edge of the scatter needs to reach the middle.

What is measured is what the page shows through its port
(``simulate/teacup.ts``): the layer's flow, the water's turn, the upflow the
side view draws, and a flake stepped as the page steps it. The expected values
are worked here from the sources' formulas with the exhibit's own inputs (its
water's viscosity, the speed and depth set), never from the engine's code.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.checks._hand import bisect
from staunlabor.domain.experiments import tea_leaves as engine

_DP_CITE = (
    "P. A. Davidson & A. Pothérat, “A note on Bödewadt–Hartmann layers”, Eur. J. Mech. B/Fluids 21 (5), "
    "541–559 (2002), read from arXiv 2006.05339v1"
)
_DP_URL = "https://doi.org/10.1016/S0997-7546(02)01196-2"
_GH_CITE = "H. P. Greenspan & L. N. Howard, “On a time-dependent motion of a rotating fluid”, J. Fluid Mech. 17 (3), 385–404 (1963)"
_GH_URL = "https://doi.org/10.1017/S0022112063001415"
_EKMAN_URL = "https://en.wikipedia.org/wiki/Ekman_transport"

_EINSTEIN = Source(
    cite="A. Einstein, „Die Ursache der Mäanderbildung der Flußläufe und des sogenannten Baerschen Gesetzes“, "
    "Die Naturwissenschaften 14 (11), 223–224 (1926), p. 223",
    url="https://doi.org/10.1007/BF01510300",
    quote="Es liege eine mit Tee gefüllte Tasse mit flachem Boden vor. Am Boden sollen sich einige Teeblättchen "
    "befinden, die dadurch am Boden festgehalten sind, daß sie etwas schwerer sind als die von ihnen verdrängte "
    "Flüssigkeit. Versetzt man die Flüssigkeit mit einem Löffel in Rotation, so sammeln sich die Teeblättchen "
    "alsbald in der Mitte des Bodens der Tasse. […] Im besonderen wird die Winkelgeschwindigkeit des Umlaufens und "
    "damit die Zentrifugalkraft in der Nähe des Bodens geringer sein als in größerer Höhe. […] Die Teeblättchen "
    "werden durch diese Zirkulationsbewegung nach der Mitte der Tasse mitgenommen und dienen zu deren Nachweis.",
)
_PARADOX = Source(
    cite="Wikipedia, “Tea leaf paradox”, §Explanation",
    url="https://en.wikipedia.org/wiki/Tea_leaf_paradox",
    quote="The stirring makes the water spin in the cup, causing a centrifugal force outwards. Near the bottom "
    "however, the water is slowed by friction. Thus the centrifugal force is weaker near the bottom than higher up, "
    "leading to a secondary circular (helical) flow that goes outwards at the top, down along the outer edge, "
    "inwards along the bottom, bringing the leaves to the center, and then up again.",
)
_FLOOR = Source(
    cite="Wikipedia, “Ekman transport”, §Bottom Ekman spiral",
    url=_EKMAN_URL,
    quote="u = ū[1 − e^(−z/d) cos(z/d)] − v̄ e^(−z/d) sin(z/d), v = ū e^(−z/d) sin(z/d) + v̄[1 − e^(−z/d) cos(z/d)], "
    "Here, d = √(2ν_E/f). […] When z → 0, it appears that the flow has a transverse component with respect to the "
    "interior flow, which differs 45 degrees to the left on the Northern Hemisphere, f > 0, and 45 degrees to the "
    "right on the Southern Hemisphere, f < 0.",
)
_PARALLEL = Source(
    cite="Wikipedia, “Ekman transport”, §Bottom Ekman spiral",
    url=_EKMAN_URL,
    quote="Note that the velocity vector will approach the values of the interior flow, when the z takes the order "
    "of d. This is the reason why d is defined as the thickness of the Ekman layer. […] When z/d takes the value of "
    "π, the resulting flow is in line with the interior flow, but will be increased with e^(−π), with respect to "
    "the interior flow.",
)
_DP_LAYER = Source(
    cite=f"{_DP_CITE}, §1",
    url=_DP_URL,
    quote="In the Bödewadt problem there is no magnetic field and the fluid is in a state of rigid-body rotation "
    "above a plane surface. A boundary layer develops, of approximate thickness, δΩ = (ν/Ω)^1/2 where ν is the fluid "
    "viscosity and Ω is the core rotation rate. […] The result is a radial inflow within the boundary layer. By "
    "continuity there is an upward flux of mass out of the Bödewadt layer and into the core, […] This kind of "
    "motion is seen, for example, in the spin-down of a stirred cup of tea.",
)
_DP_EKMAN = Source(
    cite=f"{_DP_CITE}, eqs. (19), (20) and (41)",
    url=_DP_URL,
    quote="If we let A → 0 we capture the conventional Ekman solution, ur/(∆Ωr) = − exp[−z/δΩ] sin[z/δΩ], "
    "uθ/(∆Ωr) = − exp[−z/δΩ] cos[z/δΩ] (19) (uz)∞ = ∆ΩδΩ (20) […] F″ = 2(1 − G), G″ = 2F (41) Of course, this "
    "leads to the Ekman solutions (19), with ∆Ω set equal to Ω. Such a procedure is usually called the linear, or "
    "Ekman, approximation.",
)
_DP_BODEWADT = Source(
    cite=f"{_DP_CITE}, §3.1, after eq. (40)",
    url=_DP_URL,
    quote="On integration these yield F∞ = 0, G∞ = 1 and H∞ = 1.349. […] However, the linear approximation "
    "over-estimates the exponential-like decay of F and G − 1 by a factor of about 2. It also underestimates H∞ by "
    "around 35%.",
)
_DP_SCALES = Source(
    cite=f"{_DP_CITE}, eq. (57)",
    url=_DP_URL,
    quote="u = [Ωc r F(z/l), Ωc r G(z/l), Ωc l H(z/l)] (57) […] In the boundary layer we take l = δΩ",
)
_DP_SPINDOWN = Source(
    cite=f"{_DP_CITE}, §4 and §5, eqs. (85) and (86)",
    url=_DP_URL,
    quote="In particular, we consider a pool of depth W […] For simplicity, we model the free surface at z = W as a "
    "symmetry plane. […] it is convenient to introduce t̂ = Ω0 t, Ω̂ = Ω/Ω0, ε0 = (Re)0^−1/2 = (ν/Ω0 W²)^1/2 […] "
    "When A0 = 0 we have R = 1 and (84) simplifies to ∂Ω̂/∂t̂ + ε0 Ω̂^3/2 = 0 (85) This integrates to give "
    "Ω/Ω0 = (1 + t/tE)^−2, tE^−1 = ½ ε0 Ω0 (86) where tE is the typical friction time associated to a linear Ekman "
    "boundary layer.",
)
_GH_ABSTRACT = Source(
    cite=f"{_GH_CITE}, abstract",
    url=_GH_URL,
    quote="The Ekman layer plays the significant role in the transient process by inducing a small circulatory "
    "secondary flow. Low angular momentum fluid entering the layer from the geostrophic interior is replaced by "
    "fluid with greater angular momentum convected inward to conserve mass. […] The spin-up time is "
    "T = (L²/νΩ)^½.",
)
_GH_TIME = Source(
    cite=f"{_GH_CITE}, §3 and eq. (3.21)",
    url=_GH_URL,
    quote="that of two parallel coaxial infinite disks whose separation distance is 2L; thus in dimensionless form "
    "the fluid is contained in |z| < 1. […] it is already clear from all of these results that the ‘spin-up time’ "
    "T (the time required for the interior flow to approach the final state of rigid rotation within e^−1) is R^½ "
    "in dimensionless units. Dimensionally T = (L²/νΩ)^½ (3.21)",
)

#: The exhibit as the page starts: 30 turns a minute, 10 cm of water.
_CUP = engine.Cup()
#: How far up the floor's flow is read, as a share of the layer: the spiral has
#: turned ``ζ/2`` short of 45° there, 5·10⁻⁷ rad.
_FLOOR_SHARE = 1e-6
#: Where the layer is read, m from the axis: halfway out.
_HALFWAY_M = engine.CUP_RADIUS_M / 2
#: The stirred water's turn is read this long after the stir, s.
_LATER_S = 60.0
#: Bödewadt's upflow, over ``√(ν·Ω)`` (Davidson & Pothérat).
_BODEWADT_H = 1.349
#: The flake: where it starts, m from the axis (the scatter's edge), and the
#: distance from the axis whose crossing is timed, m.
_FLAKE_FROM_M = 0.09
_FLAKE_TO_M = 0.01
#: The hand's step for the flake, s: sixteen to a page's frame.
_HAND_STEP_S = 1 / 960


def _setting(cup: engine.Cup, press: str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the speed and the depth, and which button it presses."""
    return {"speed_rpm": cup.speed_rpm, "depth_m": cup.depth_m, "press": press}


def _omega(cup: engine.Cup) -> float:
    """The speed set, rad/s."""
    return cup.speed_rpm * 2 * math.pi / 60


def _delta_hand(cup: engine.Cup) -> float:
    """Davidson & Pothérat's ``δ_Ω = (ν/Ω)^½``, m, at the speed set."""
    return math.sqrt(engine.WATER_M2_S / _omega(cup))


def _floor_page() -> float:
    """Where the page's water at the floor runs, degrees inwards of its turn, a
    millionth of the layer up, the water stirred at the speed set."""
    omega = _omega(_CUP)
    z = _FLOOR_SHARE * engine.layer_m(omega)
    out, along = engine.layer_flow(omega, omega, _HALFWAY_M, z)
    return math.degrees(math.atan2(-out, along))


def _parallel_page() -> float:
    """The first height above the floor where the page's layer has no flow
    inwards or outwards, mm: halved 80 times between 0.1 and 2.5 mm."""
    omega = _omega(_CUP)

    def inwards(z: float) -> bool:
        return engine.layer_flow(omega, omega, _HALFWAY_M, z)[0] < 0

    return 1000 * bisect(inwards, 1e-4, 2.5e-3, 80)


def _catch_up_page() -> float:
    """When the page's water in a spun-up cup lags it by no more than ``1/e``
    of its turn, s: halved 80 times between naught and 1000 s."""
    spin = engine.turn(_CUP, 0.0)

    def lagging(t: float) -> bool:
        return spin.cup_rad_s - engine.water_rate(_CUP, spin, t) > spin.cup_rad_s / math.e

    return bisect(lagging, 0.0, 1000.0, 80)


def _spin_down_hand(cup: engine.Cup, t: float) -> float:
    """Davidson & Pothérat's ``Ω = Ω₀(1 + t/t_E)⁻²``, ``1/t_E = ½·ε₀·Ω₀``,
    ``ε₀ = (ν/(Ω₀W²))^½``, in turns a minute."""
    omega0 = _omega(cup)
    eps0 = math.sqrt(engine.WATER_M2_S / (omega0 * cup.depth_m**2))
    t_e = 1 / (eps0 * omega0 / 2)
    return omega0 * (1 + t / t_e) ** -2 * 60 / (2 * math.pi)


def _flake_hand_rate(t: float, r: float) -> float:
    """``dr/dt`` of a flake in stirred water, by hand: the water's turn by
    Davidson & Pothérat's law, the spiral at the flake's middle by Wikipedia's
    bottom Ekman spiral with ``d = δ_Ω``, the friction's slip taken off its
    speed there."""
    omega0 = _omega(_CUP)
    omega = omega0 * (1 + t * math.sqrt(engine.WATER_M2_S * omega0) / (2 * _CUP.depth_m)) ** -2
    zeta = engine.FLAKE_LIFT_M * math.sqrt(omega / engine.WATER_M2_S)
    inward = math.exp(-zeta) * math.sin(zeta)
    along = 1 - math.exp(-zeta) * math.cos(zeta)
    speed = omega * r * math.hypot(inward, along)
    if speed <= engine.SLIP_M_S:
        return 0.0
    return -omega * r * inward * (1 - engine.SLIP_M_S / speed)


def _crossing(t0: float, r0: float, t1: float, r1: float) -> float:
    """When a flake between two steps crossed :data:`_FLAKE_TO_M`, read on the line between them."""
    return t0 + (r0 - _FLAKE_TO_M) / (r0 - r1) * (t1 - t0)


def _arrival_hand() -> float:
    """The flake's ``dr/dt`` stepped by the hand's own Runge–Kutta, sixteen
    steps to a page's frame, until it crosses 1 cm."""
    h = _HAND_STEP_S
    t, r = 0.0, _FLAKE_FROM_M
    while True:
        k1 = _flake_hand_rate(t, r)
        k2 = _flake_hand_rate(t + h / 2, r + h / 2 * k1)
        k3 = _flake_hand_rate(t + h / 2, r + h / 2 * k2)
        k4 = _flake_hand_rate(t + h, r + h * k3)
        r_next = r + h / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
        if r_next <= _FLAKE_TO_M:
            return _crossing(t, r, t + h, r_next)
        t, r = t + h, r_next


def _arrival_page() -> float:
    """The page's flake, stepped a frame at a time from the stir, until it crosses 1 cm."""
    spin = engine.stir(_CUP)
    tea = engine.Tea((_FLAKE_FROM_M,), (0.0,), 0.0, 0.0, 0.0)
    while True:
        later = engine.advance(_CUP, spin, tea, engine.FRAME_S)
        if later.r_m[0] <= _FLAKE_TO_M:
            return _crossing(tea.t_s, tea.r_m[0], later.t_s, later.r_m[0])
        tea = later


CASES: tuple[Case, ...] = (
    Case(
        key="floor",
        unit="°",
        expected=lambda: 45.0,
        measured=_floor_page,
        # Read a millionth of the layer up: 5·10⁻⁷ rad short of 45°, 6·10⁻⁷ of it.
        tolerance=1e-6,
        sources=(_FLOOR, _DP_EKMAN, _EINSTEIN, _PARADOX),
        setting=_setting(_CUP, "stir"),
    ),
    Case(
        key="parallel",
        unit="mm",
        expected=lambda: 1000 * math.pi * _delta_hand(_CUP),
        measured=_parallel_page,
        tolerance=1e-12,
        sources=(_PARALLEL, _DP_LAYER, _DP_EKMAN),
        setting=_setting(_CUP, "stir"),
    ),
    Case(
        key="catch_up",
        unit="s",
        expected=lambda: math.sqrt(_CUP.depth_m**2 / (engine.WATER_M2_S * _omega(_CUP))),
        measured=_catch_up_page,
        tolerance=1e-12,
        sources=(_GH_ABSTRACT, _GH_TIME, _DP_SPINDOWN),
        setting=_setting(_CUP, "turn"),
        derived=True,
    ),
    Case(
        key="spin_down",
        unit="1/min",
        expected=lambda: _spin_down_hand(_CUP, _LATER_S),
        measured=lambda: engine.figures(_CUP, engine.stir(_CUP), _LATER_S).water_rpm,
        tolerance=1e-12,
        sources=(_DP_SPINDOWN, _DP_LAYER),
        setting=_setting(_CUP, "stir"),
    ),
    Case(
        key="bodewadt",
        unit="mm/s",
        expected=lambda: 1000 * _BODEWADT_H * math.sqrt(engine.WATER_M2_S * _omega(_CUP)),
        measured=lambda: 1000 * engine.figures(_CUP, engine.stir(_CUP), 0.0).upflow_m_s,
        # Davidson & Pothérat: the linear layer's upflow is short of Bödewadt's
        # by about 35 % of its own, a quarter of the exact; allowed 30 %.
        tolerance=0.3,
        sources=(_DP_BODEWADT, _DP_SCALES, _DP_EKMAN),
        setting=_setting(_CUP, "stir"),
    ),
    Case(
        key="arrival",
        unit="s",
        expected=_arrival_hand,
        measured=_arrival_page,
        # The crossing read on a straight line between two of the page's
        # frames, 1/60 s apart: off by some 10⁻⁵ s of six.
        tolerance=1e-5,
        sources=(_DP_SPINDOWN, _FLOOR, _EINSTEIN),
        setting=_setting(_CUP, "stir"),
        derived=True,
    ),
)
