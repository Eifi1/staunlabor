"""The stone on a film of water, checked: the pressure under the page's stone,
summed over its foot, against its weight (Hamrock's eqs. 14-2 and 14-6); the
pressure that first lifts it, against Hamrock's "lift-off"; the film its pump
keeps, against his eq. 14-5; the pocket the page takes, against his 0.53 for the
least pumping; the page's push and the turning's dying away, stepped by hand
(derived: Hamrock's torque, Snoeijer and van der Weele's equation of motion,
the hand's torque added); and the push it takes without water, against
Mechanics Map's collar bearing with granite's friction.

The task's references were written from memory. Wikipedia's "Fluid bearing"
states the principle but no formula; the formulas are Hamrock's (NASA RP-1255,
1991, chapter 14, read from the scan at NASA's report server, its equations
from the page images). The Kugel fountains' figures (German Wikipedia,
"Steinkugel") are spheres in sockets, a geometry the page does not model, so
none is a case; Snoeijer and van der Weele's measured film and slowing are on
such a sphere, and the page quotes them in words only.

There is no time loop: the page draws the browser port (``simulate/stone.ts``),
held to this engine by ``engine-cases.json``; what is measured here is the
engine's functions and :func:`figures`, the numbers the page shows. The expected
values are the sources' formulas worked by hand, never the engine's closed
forms.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.checks._hand import G
from staunlabor.domain.experiments import water_film_stone as engine

_URL_HAMROCK = "https://ntrs.nasa.gov/citations/19910021217"
_CITE_HAMROCK = (
    "B. J. Hamrock, Fundamentals of Fluid Film Lubrication, NASA Reference Publication 1255 (1991), "
    "chapter 14, Hydrostatic Lubrication"
)
_URL_SNOEIJER = "https://doi.org/10.1119/1.4886365"
_CITE_SNOEIJER = (
    "J. H. Snoeijer and K. van der Weele, “Physics of the granite sphere fountain”, Am. J. Phys. 82, 1029–1039 (2014)"
)

_PROFILE = Source(
    cite=_CITE_HAMROCK + ", §14.2, eq. (14-2)",
    url=_URL_HAMROCK,
    quote="The pressure in the recess is constant over the whole pocket area if Δ/h_o > 10 for liquid lubricants. "
    "Assume that p = p_r throughout the recess. … The boundary conditions for the circular thrust bearing shown in "
    "figure 14-2 are (1) p = p_r at r = r_i (2) p = 0 at r = r_o. Making use of these boundary conditions gives "
    "p = p_r [ln(r/r_o) / ln(r_i/r_o)] (14-2)",
)
_LOAD = Source(
    cite=_CITE_HAMROCK + ", §14.3, eq. (14-6)",
    url=_URL_HAMROCK,
    quote="The normal load component is balanced by the total pressure force or w_z = πr_i²p_r + ∫_{r_i}^{r_o} "
    "p_r ln(r/r_o)/ln(r_i/r_o) 2πr dr. This reduces to w_z = πp_r(r_o² − r_i²) / (2 ln(r_o/r_i)) (14-6). Note that "
    "the load is not a function of the viscosity",
)
_LIFT = Source(
    cite=_CITE_HAMROCK + ", §14.1 and §14.3",
    url=_URL_HAMROCK,
    quote="The recess pressure is built up to a point (fig. 14-1(c)) where the pressure on the runner over an area "
    "equal to the pad recess area is just sufficient to lift the load. This is commonly called the lift pressure "
    "p_ℓ. … (1) “Lift-off” will occur if (Lift pressure)(πr_i²) = w_z. It is important to check for this in the "
    "design of hydrostatic bearings.",
)
_FLOW = Source(
    cite=_CITE_HAMROCK + ", §14.2, eq. (14-5)",
    url=_URL_HAMROCK,
    quote="The total volumetric flow rate is q = 2πrq'_r = − πh_o³p_r / (6η_0 ln(r_i/r_o)) = πh_o³p_r / "
    "(6η_0 ln(r_o/r_i)) (14-5)",
)
_SELF = Source(
    cite=_CITE_HAMROCK + ", §14.3",
    url=_URL_HAMROCK,
    quote="(2) From equations (14-5) and (14-6) it can be seen that for a given bearing geometry and fluid "
    "w_z ∝ p_r and p_r ∝ q/h_o³ ∴ q ∝ w_z h_o³. Therefore, for a constant fluid flow rate the normal load component "
    "capacity w_z increases as the film thickness decreases. This means that a bearing with a constant flow rate is "
    "self-compensating.",
)
_POCKET = Source(
    cite=_CITE_HAMROCK + ", §14.4",
    url=_URL_HAMROCK,
    quote="Differentiating with respect to r_i and equating to zero while assuming a constant load gives "
    "∂H_p/∂r_i = 0 and ln(r_o/r_i) = (1/4)(r_o²/r_i² − 1). Therefore, r_i/r_o = 0.53. This produces the minimum "
    "pumping power loss.",
)
_TORQUE = Source(
    cite=_CITE_HAMROCK + ", §14.4, eq. (14-7)",
    url=_URL_HAMROCK,
    quote="Assuming (1) that the circumferential component of the fluid velocity varies linearly across the film "
    "and (2) that viscous friction within the recess is neglected … The frictional torque is t_q = (η_0ω/h_o) "
    "∫_0^{2π} ∫_{r_i}^{r_o} r³ dr dφ = (πη_0ω/(2h_o)) (r_o⁴ − r_i⁴) (14-7)",
)
_MOTION = Source(
    cite=_CITE_SNOEIJER + ", §IV.A, eqs. (35) and (37)",
    url=_URL_SNOEIJER,
    quote="The frictional torque is thus proportional to ω and opposite to the direction of rotation. It will slow "
    "down the rotation according to the equation of motion T = I_cyl dω/dt, (35) where I_cyl = (1/2)MR² = "
    "(1/2)ρ_gr πLR⁴ is the moment of inertia of the granite wheel. … which is easily solved to give an exponential "
    "decay ω(t) = ω_0 e^{−t/t_rel}, (37)",
)
_WATER = Source(
    cite=_CITE_SNOEIJER + ", §II.A and §II.D",
    url=_URL_SNOEIJER,
    quote="where ρ_gr = 2.75 × 10³ kg/m³ is the density of granite … With L ≈ 0.30 m, the density of the wheel "
    "ρ_gr = 2.75 × 10³ kg/m³, the viscosity of water μ = 1.00 × 10⁻³ Pa·s, and a typical inflow rate Q_in of 0.30 "
    "liters per second",
)
_COLLAR = Source(
    cite="Mechanics Map (The Pennsylvania State University), “Disc Friction”, §Hollow Circular Contact Area",
    url="https://mechanicsmap.psu.edu/websites/7_friction/7-6_disc_friction/discfriction.html",
    quote="If we assume a uniform pressure between the collar and the surface and a uniform coefficient of friction "
    "then we will have the same friction force exerted at all points. … If we evaluate the integral and simplify we "
    "will end up with the final equation below. M = (2/3) μ_k F_load ((R_0³ − R_i³)/(R_0² − R_i²))",
)
_GRANITE = Source(
    cite=_CITE_SNOEIJER + ", §II.C",
    url=_URL_SNOEIJER,
    quote="Without the lubricant, Coulomb's friction law would dictate the frictional force (shear stress × area) "
    "to be equal to the friction coefficient f times the normal force (pressure × area), so in that case the ratio "
    "τ/P would be f ≈ 0.6 (for granite on granite).",
)

#: The page's stone and pump, written out again by hand: 8 tonnes on a foot of
#: 0.5 m radius, a pocket of 0.53 of it, 20 L/min, a push of 100 N for 5 s.
_MASS = 8000.0
_R = 0.5
_RI = 0.53 * _R
_Q = 20.0 / 60_000
_PUSH_N = 100.0
_PUSH_S = 5.0
#: Water and granite, the sources' numbers.
_ETA = 1.00e-3
_F = 0.6
#: How long after the push the turning is stepped by hand, s.
_AFTER_S = 600.0

_PAGE = engine.Stone()
_DRY = engine.Stone(flow_l_min=0.0)


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's stone of 8 tonnes on its
    film of 20 L/min, the hand's 100 N; and what the case changes."""
    out: dict[str, float | str] = {
        "mass_kg": _MASS,
        "radius_m": _R,
        "pocket": 0.53,
        "flow_l_min": 20.0,
        "force_n": _PUSH_N,
    }
    out.update(values)
    return out


def _weight() -> float:
    return _MASS * G


def _carry_by_hand() -> float:
    """Hamrock's eq. 14-6 solved for the pocket's pressure."""
    return 2 * _weight() * math.log(_R / _RI) / (math.pi * (_R * _R - _RI * _RI))


def _film_by_hand() -> float:
    """Hamrock's eq. 14-5 solved for the film."""
    return (6 * _ETA * _Q * math.log(_R / _RI) / (math.pi * _carry_by_hand())) ** (1 / 3)


def _summed_force() -> float:
    """The page's pressure under the foot, summed ring by ring: the pocket's
    disc, then the land by Simpson's rule in 2000 rings."""
    pocket = engine.pressure_pa(_PAGE, 0.0) * math.pi * _RI * _RI
    steps = 2000
    h = (_R - _RI) / steps
    total = 0.0
    for i in range(steps + 1):
        weight = 1 if i in (0, steps) else (4 if i % 2 else 2)
        r = _RI + i * h
        total += weight * engine.pressure_pa(_PAGE, r) * 2 * math.pi * r
    return pocket + total * h / 3


def _spun_by_hand() -> float:
    """``I·dω/dt = F·R − c·ω`` with Hamrock's ``c`` and ``I = M·R²/2``, stepped
    by the classical Runge–Kutta rule: 0.01 s steps while the hand pushes for
    5 s, then 1 s steps for 10 minutes."""
    inertia = _MASS * _R * _R / 2
    drag = math.pi * _ETA * (_R**4 - _RI**4) / (2 * _film_by_hand())

    def run(omega: float, torque: float, step: float, steps: int) -> float:
        def slope(w: float) -> float:
            return (torque - drag * w) / inertia

        for _ in range(steps):
            k1 = slope(omega)
            k2 = slope(omega + step * k1 / 2)
            k3 = slope(omega + step * k2 / 2)
            k4 = slope(omega + step * k3)
            omega += step * (k1 + 2 * k2 + 2 * k3 + k4) / 6
        return omega

    pushed = run(0.0, _PUSH_N * _R, 0.01, int(_PUSH_S / 0.01))
    return run(pushed, 0.0, 1.0, int(_AFTER_S))


def _dry_push_by_hand() -> float:
    """Mechanics Map's collar bearing, the land pressed by the whole weight,
    granite on granite: the torque, and the push at the rim that matches it."""
    torque = 2 / 3 * _F * _weight() * (_R**3 - _RI**3) / (_R**2 - _RI**2)
    return torque / _R


CASES: tuple[Case, ...] = (
    Case(
        key="weight",
        unit="N",
        # 8000 kg · 9.80665 m/s² = 78,453 N: what the pressure under the foot must carry.
        expected=_weight,
        measured=_summed_force,
        # Simpson's rule on a logarithm over 2000 rings.
        tolerance=1e-9,
        sources=(_PROFILE, _LOAD),
        setting=_setting(),
    ),
    Case(
        key="lift",
        unit="Pa",
        # 78,453 N over the pocket's 0.2206 m²: 355,606 Pa, 3.56 bar, twice the 1.76 bar that then carries it.
        expected=lambda: _weight() / (math.pi * _RI * _RI),
        measured=lambda: engine.figures(_PAGE).lift_pa,
        # The same quotient by another hand.
        tolerance=1e-12,
        sources=(_LIFT, _LOAD),
        setting=_setting(),
    ),
    Case(
        key="film",
        unit="m",
        # 20 L/min under 176,381 Pa: (6 · 0.001 · 3.33e-4 · 0.6349 / (π · 176,381))^(1/3) = 0.1318 mm.
        expected=_film_by_hand,
        measured=lambda: engine.figures(_PAGE).film_m or 0.0,
        # The same root by another hand.
        tolerance=1e-12,
        sources=(_FLOW, _LOAD, _SELF, _WATER),
        setting=_setting(),
    ),
    Case(
        key="pocket",
        unit="",
        # Hamrock's 0.53, two digits.
        expected=lambda: 0.53,
        measured=engine.best_pocket,
        # The root of his equation is 0.5335; his two digits hold it within 1 %.
        tolerance=0.01,
        sources=(_POCKET,),
        setting=_setting(),
    ),
    Case(
        key="spin_down",
        unit="rad/s",
        # Pushed to 0.2496 rad/s, 10 minutes later 0.1654 rad/s.
        expected=_spun_by_hand,
        measured=lambda: engine.course(_PAGE, 0.0, _PUSH_S, _PUSH_S + _AFTER_S).omega_rad_s,
        # Runge–Kutta's error at those steps against a 1458 s time constant: some 10⁻¹³.
        tolerance=1e-9,
        sources=(_TORQUE, _MOTION, _FLOW, _LOAD, _WATER),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="dry",
        unit="N",
        # (2/3) · 0.6 · 78,453 N · 0.5918 m / 0.5 m = 37,143 N at the rim.
        expected=_dry_push_by_hand,
        measured=lambda: engine.figures(_DRY).dry_push_n,
        # The same quotient by another hand.
        tolerance=1e-12,
        sources=(_COLLAR, _GRANITE),
        setting=_setting(flow_l_min=0.0),
    ),
)
