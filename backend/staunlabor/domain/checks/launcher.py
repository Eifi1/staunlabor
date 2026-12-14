"""The ball launcher, checked: the spin the two rims give the ball, the lift
and the drag in the flight's equations at the launch, the bend after 55 ft
against Nathan's table, and the range without air.

What is measured is what the page shows through its port
(``simulate/launcher.ts``): the spin vector the flight is stepped with, the
accelerations of its equations of motion, and the stepped flights' bend and
landing. The expected values are worked here from the sources' formulas and
numbers with the throw's own inputs, never from the engine's code: the ball,
the air and the lift's fit are written out again below.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.checks._hand import G
from staunlabor.domain.experiments import ball_launcher as engine

_NATHAN = "A. M. Nathan, “The effect of spin on the flight of a baseball”, Am. J. Phys. 76, 119–124 (2008)"
_NATHAN_URL = "https://doi.org/10.1119/1.2805242"

_ROLLING = Source(
    cite="Wikipedia, “Rolling”, lead",
    url="https://en.wikipedia.org/wiki/Rolling",
    quote="Rolling where there is no sliding is referred to as pure rolling. By definition, there is no sliding when "
    "there is a frame of reference in which all points of contact on the rolling object have the same velocity as "
    "their counterparts on the surface on which the object rolls",
)
_MACHINE = Source(
    cite=f"{_NATHAN}, Sec. III",
    url=_NATHAN_URL,
    quote="The projection device was […] two-wheel pitching machine, in which the speed of the ball and the spin can "
    "be independently adjusted by varying the rotational speed of the two wheels. The geometry of the machine is "
    "such that the spin axis of the ball is constrained to be perpendicular to the velocity vector.",
)
_BALL = Source(
    cite=f"{_NATHAN}, Sec. III",
    url=_NATHAN_URL,
    quote="The experimental technique is to project an official Major League baseball (mass = 0.145 kg, radius = "
    "36.4 mm) approximately horizontally with backspin or topspin",
)
_FORCES = Source(
    cite=f"{_NATHAN}, Sec. II, Eqs. (1) and (2), and Fig. 1",
    url=_NATHAN_URL,
    quote="Conventionally the magnitudes of these forces are parametrized as F_D = ½C_DρAv², (1) F_M = ½C_LρAv², (2) "
    "where A is the cross sectional area of the ball, v is its speed, ρ is the air density (1.23 kg/m3), and C_D "
    "and C_L are the drag and lift coefficients, respectively. […] Data on other spherical sports balls suggest "
    "that C_L is mainly a function of the spin factor S = Rω/v […] The drag force F_D acts in the −v direction, the "
    "Magnus force F_M acts in the ω̂ × v̂ direction, and the force of gravity F_G acts downward.",
)
_FIT = Source(
    cite="E. R. Meyer and J. L. Bohn, “Influence of a humidor on the aerodynamics of baseballs”, Am. J. Phys. 76, "
    "1015–1021 (2008), Eq. (8), after Sawicki, Hubbard and Stronge (2003); read in arXiv:0712.0380v2",
    url="https://doi.org/10.1119/1.2955796",
    quote="Baseball is played in a regime where S lies in the range 0 < S < 1/2, where the lift coefficient’s "
    "dependence on S is approximately C_L = 1.5S, S < 0.1; 0.09 + 0.6S, S > 0.1",
)
_FIT_HOLDS = Source(
    cite=f"{_NATHAN}, Sec. V",
    url=_NATHAN_URL,
    quote="They are the only precise values for C_L in the region most relevant to the game of baseball, namely "
    "0.1 < S < 0.3 and 80 < v < 110 mph. The parametrization of Ref. 5 is found to give an excellent description of "
    "the data in this regime.",
)
_DRAG = Source(
    cite="D. Kagan and A. M. Nathan, “Simplified Models for the Drag Coefficient of a Pitched Baseball”, Phys. "
    "Teach. 52, 278–280 (2014)",
    url="https://doi.org/10.1119/1.4872406",
    quote="finally yielding the result CD = 0.346, about 3% above the last value from the one-dimension model. […] "
    "Variations in the drag coefficient for nearly 8000 pitches thrown at the same venue over a range of weather "
    "conditions including wind give values from 0.28 to 0.58.",
)
_TABLE = Source(
    cite=f"{_NATHAN}, Table I",
    url=_NATHAN_URL,
    quote="Calculated deflection d of a pitched baseball thrown with an initial horizontal velocity v, spin ω, and "
    "spin factor S after traversing 55 ft. These calculations utilize the CD values of Adair (Ref. 7) and the CL "
    "values from the parametrization of Sawicki et al. (Ref. 5). These deflections are in accord with experimental "
    "observations (Refs. 11 and 28). v (mph) ω (rpm) S d (in.) […] 75 1800 0.20 21",
)
_RANGE = Source(
    cite="Wikipedia, “Projectile motion”, §Maximum distance of projectile",
    url="https://en.wikipedia.org/wiki/Projectile_motion",
    quote="The total horizontal distance (d) traveled. d = (v cos θ/|g|)·(v sin θ + √((v sin θ)² + 2gy₀)) When the "
    "surface is flat (initial height of the object is zero), the distance traveled: d = v² sin(2θ)/|g|",
)

#: Nathan's ball and air, and Kagan and Nathan's drag, as the sources give them.
_MASS_KG = 0.145
_RADIUS_M = 0.0364
_AIR_KG_M3 = 1.23
_CD = 0.346
_AREA_M2 = math.pi * _RADIUS_M**2

#: Nathan's Table I row: 75 mph, 1800 rpm, 21 in after 55 ft.
_MPH_M_S = 0.44704
_FOOT_M = 0.3048
_INCH_M = 0.0254
_TABLE_V = 75 * _MPH_M_S
_TABLE_W = 1800 * 2 * math.pi / 60
_TABLE_D_IN = 21

#: The page's start; Nathan's pitch from the machine, its rims ``v ± r·ω``,
#: level from 2 m so that it passes 55 ft before it lands; and a throw without air.
_START = engine.Launcher()
_PITCH = engine.Launcher(
    wheel1_m_s=_TABLE_V + _RADIUS_M * _TABLE_W,
    wheel2_m_s=_TABLE_V - _RADIUS_M * _TABLE_W,
    elevation_deg=0.0,
    height_m=2.0,
    distance_m=55 * _FOOT_M,
)
_VACUUM = engine.Launcher(wheel1_m_s=25.0, wheel2_m_s=25.0, elevation_deg=30.0, height_m=1.0, air_kg_m3=0.0)


def _setting(launcher: engine.Launcher) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the rims, the wheels' layout, the throw and the air."""
    return {
        "wheel1_m_s": launcher.wheel1_m_s,
        "wheel2_m_s": launcher.wheel2_m_s,
        "layout": launcher.layout,
        "elevation_deg": launcher.elevation_deg,
        "height_m": launcher.height_m,
        "distance_m": launcher.distance_m,
        "air_kg_m3": launcher.air_kg_m3,
    }


def _turns_hand(launcher: engine.Launcher) -> float:
    """Rolling on both rims: ``v + r·ω = v₁`` and ``v − r·ω = v₂``, so
    ``ω = (v₁ − v₂)/(2r)``, in turns a second."""
    return (launcher.wheel1_m_s - launcher.wheel2_m_s) / (2 * _RADIUS_M) / (2 * math.pi)


def _turns_page(launcher: engine.Launcher) -> float:
    """The spin the flight is stepped with, in turns a second."""
    return math.hypot(*engine.spin_vector(launcher)) / (2 * math.pi)


def _lift_coefficient_hand(s: float) -> float:
    """Meyer and Bohn's Eq. (8), the fit of Sawicki, Hubbard and Stronge."""
    return 1.5 * s if s < 0.1 else 0.09 + 0.6 * s


def _lift_hand(launcher: engine.Launcher) -> float:
    """``F_M/m = ½·C_L·ρ·A·v²/m`` at the launch, ``v = (v₁ + v₂)/2`` and
    ``S = r·ω/v`` from the rims."""
    v = (launcher.wheel1_m_s + launcher.wheel2_m_s) / 2
    s = _RADIUS_M * (launcher.wheel1_m_s - launcher.wheel2_m_s) / (2 * _RADIUS_M) / v
    return 0.5 * _lift_coefficient_hand(abs(s)) * _AIR_KG_M3 * _AREA_M2 * v**2 / _MASS_KG


def _drag_hand(launcher: engine.Launcher) -> float:
    """``F_D/m = ½·C_D·ρ·A·v²/m`` at the launch, with Kagan and Nathan's 0.346."""
    v = (launcher.wheel1_m_s + launcher.wheel2_m_s) / 2
    return 0.5 * _CD * _AIR_KG_M3 * _AREA_M2 * v**2 / _MASS_KG


def _accelerations(launcher: engine.Launcher) -> tuple[tuple[float, ...], tuple[float, ...]]:
    """The equations of motion at the launch, spinning and not."""
    y = engine.start(launcher)
    spun = engine.rates(y, engine.spin_vector(launcher), launcher.air_kg_m3)
    plain = engine.rates(y, (0.0, 0.0, 0.0), launcher.air_kg_m3)
    return spun, plain


def _lift_page(launcher: engine.Launcher) -> float:
    """What the spin adds to the ball's acceleration at the launch."""
    spun, plain = _accelerations(launcher)
    return math.hypot(spun[3] - plain[3], spun[4] - plain[4], spun[5] - plain[5])


def _drag_page(launcher: engine.Launcher) -> float:
    """The acceleration of the ball without spin at the launch, gravity taken off."""
    _, plain = _accelerations(launcher)
    return math.hypot(plain[3], plain[4], plain[5] + G)


def _bend_page_cm(launcher: engine.Launcher) -> float:
    """The page's bend at the distance, cm: the spinning flight against the one without spin."""
    bend = engine.figures(launcher).bend_m
    if bend is None:
        raise ValueError("the pitch lands before the distance")
    return 100 * bend


def _range_hand(launcher: engine.Launcher) -> float:
    """``d = (v·cos θ/g)·(v·sin θ + √((v·sin θ)² + 2g·y₀))``."""
    v = (launcher.wheel1_m_s + launcher.wheel2_m_s) / 2
    th = launcher.elevation_deg * math.pi / 180
    up = v * math.sin(th)
    return v * math.cos(th) / G * (up + math.sqrt(up**2 + 2 * G * launcher.height_m))


CASES: tuple[Case, ...] = (
    Case(
        key="contact",
        unit="1/s",
        expected=lambda: _turns_hand(_START),
        measured=lambda: _turns_page(_START),
        # A difference, a quotient and a cross product of unit vectors: rounding.
        tolerance=1e-12,
        sources=(_ROLLING, _MACHINE),
        setting=_setting(_START),
        derived=True,
    ),
    Case(
        key="lift",
        unit="m/s²",
        expected=lambda: _lift_hand(_START),
        measured=lambda: _lift_page(_START),
        tolerance=1e-12,
        sources=(_FORCES, _FIT, _FIT_HOLDS, _BALL),
        setting=_setting(_START),
    ),
    Case(
        key="drag",
        unit="m/s²",
        expected=lambda: _drag_hand(_START),
        measured=lambda: _drag_page(_START),
        # The engine takes the source's 0.346 to two digits, 0.35: 1.2 % more,
        # within half the last digit it keeps (1.4 %).
        tolerance=0.014,
        sources=(_FORCES, _DRAG, _BALL),
        setting=_setting(_START),
    ),
    Case(
        key="table",
        unit="cm",
        expected=lambda: 100 * _TABLE_D_IN * _INCH_M,
        measured=lambda: _bend_page_cm(_PITCH),
        # The table gives whole inches: half an inch of 21.
        tolerance=0.5 / _TABLE_D_IN,
        sources=(_TABLE, _MACHINE),
        setting=_setting(_PITCH),
    ),
    Case(
        key="vacuum",
        unit="m",
        expected=lambda: _range_hand(_VACUUM),
        measured=lambda: engine.figures(_VACUUM).landing_m,
        # The landing found within its step by 40 halvings, 5·10⁻¹⁵ s.
        tolerance=1e-9,
        sources=(_RANGE,),
        setting=_setting(_VACUUM),
    ),
)
