"""A ton of stone on water, checked: the largest ball's mass against the paper's; the pressure round the page's ball, summed, against its
weight; the film at the paper's two flows against its two figures; the film with the water's inertia, by halving (derived); and the turning
after the page's push, stepped by hand with the shear summed over the cap (derived).

The task's references were Wikipedia's "Kugel fountain" and "Fluid bearing": both state the principle, neither a formula. The first cites
Snoeijer and van der Weele, *Am. J. Phys.* 82, 1029 (2014), read whole on 2026-12-28 in the authors' own copy (University of Twente). Two of its
asides do not hold: the submerged area of a ball of a metre is 0.28 m², not "approximately 1.5 m²" (so 0.55 bar on the socket's opening, not
0.1), and the submerged share of its volume at 0.60 rad is 0.0215, not 0.0069 (the ball's formula they give, divided by π once too often). Neither
enters their film; neither is a case here, and the page has its own figures. Their measured slowing, 220 s, is three times as fast as the film's
shear alone: no case either, the page says it in words.

There is no time loop: the page draws the browser port (``simulate/granitefountain.ts``), held to this engine by ``simulate/cases``. The expected
values are the sources' formulas worked by hand, never the engine's closed forms.
"""

from __future__ import annotations

import math
from collections.abc import Callable

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.checks._hand import G
from staunlabor.domain.experiments import floating_granite_ball as engine

_URL = "https://doi.org/10.1119/1.4886365"
_CITE = (
    "J. H. Snoeijer and K. van der Weele, “Physics of the granite sphere fountain”, Am. J. Phys. 82, 1029–1039 (2014)"
)

_VIRGINIA = Source(
    cite=_CITE + ", caption of Fig. 1",
    url=_URL,
    quote="One of the largest granite sphere fountains in the world, the Grand Kugel at the Science Museum of Virginia, in Richmond, VA. "
    "The sphere has a diameter of 2.65 m and a mass of about 27 tons.",
)
_GRANITE = Source(
    cite=_CITE + ", §I",
    url=_URL,
    quote="For a granite sphere with a diameter of 1 m, the mass is m = (4/3)πR³ρ_gr = 1440 kg (with R = 0.5 m and ρ_gr = 2750 kg/m³), "
    "so its weight is F_g = mg ≈ 1.4 × 10⁴ N.",
)
_PRESSURE = Source(
    cite=_CITE + ", §III.A, eq. (26)",
    url=_URL,
    quote="P(θ) − P_atm = (6μQ_in/πh³) ln[(1 − cos θ_max) sin θ / ((1 − cos θ) sin θ_max)]. (26)",
)
_FORCE = Source(
    cite=_CITE + ", §III.A, eq. (27)",
    url=_URL,
    quote="F_up = ∬_A [P(θ) − P_atm] cos θ dA = ∫₀^{2π}∫₀^{θ_max} [P(θ) − P_atm] cos θ R² sin θ dθ dφ = (6μQ_in R²/h³)(1 − cos θ_max). (27)",
)
_FILM = Source(
    cite=_CITE + ", §III.A, eq. (28)",
    url=_URL,
    quote="h_sph = [(9/2π)(1 − cos θ_max)]^{1/3} (μQ_in/(Rgρ_gr))^{1/3}. (28)",
)
_THIN = Source(
    cite=_CITE + ", §III.A",
    url=_URL,
    quote="setting the inflow rate to Q_in = 0.3 L/s = 0.3 × 10⁻³ m³/s, Eq. (28) yields a value for the gap width of h_sph ≈ 0.18 mm.",
)
_MEASURED = Source(
    cite=_CITE + ", §III.A",
    url=_URL,
    quote="At Q_in = 1.5 L/s, Eq. (28) predicts a layer thickness h_sph = 0.31 mm, in excellent agreement with the 0.30 ± 0.05 mm, we "
    "measured on the fountain of Fig. 5.",
)
_RIM = Source(
    cite=_CITE + ", caption of Fig. 5",
    url=_URL,
    quote="The granite sphere has a diameter of precisely 1 m and is immersed in the water basin up to an angle θ_max ≈ 35°.",
)
_INERTIA = Source(
    cite=_CITE + ", §III.B.2, eq. (31)",
    url=_URL,
    quote="They derive the following approximate expression for the pressure field in the fluid layer: P(r) = P_atm + (6μQ_in/πh³) "
    "ln(r_max/r) − (27ρQ_in²/(140π²h²))(1/r² − 1/r_max²). (31)",
)
_NOZZLE = Source(
    cite=_CITE + ", caption of Fig. 7",
    url=_URL,
    quote="The hatched area indicates the nozzle region (from θ = 0 to θ ≈ 0.05 rad) where the water flows into the system and the actual "
    "pressure will deviate from our theory",
)
_SHEAR = Source(
    cite=_CITE + ", §IV.A, eqs. (32), (34) and (35)",
    url=_URL,
    quote="u_ω(y) = ωR y/h. (32) … We can compute the torque on the cylinder by integrating the force moment dT = Rτ_ω dA over the submerged "
    "surface … It will slow down the rotation according to the equation of motion T = I_cyl dω/dt, (35)",
)
_SCALING = Source(
    cite=_CITE + ", §IV.B, eq. (39)",
    url=_URL,
    quote="In analogy to the torque on the cylindrical wheel, given by Eq. (34), we find for the sphere T ∼ μR⁴ω/h. (39) … Different modes "
    "of rotation will have different (geometric) prefactors, but these are not captured by a scaling analysis.",
)

#: The page's ball, written out again: a metre of granite, 35° of it in the socket, 90 L/min, a hand's 50 N for 3 s.
_R = 0.5
_RHO = 2750.0
_MU = 1.00e-3
_RIM_ANGLE = 35 * math.pi / 180
_Q = 1.5e-3
_WEIGHT = 4 / 3 * math.pi * _R**3 * _RHO * G
_AFTER_S = 600.0

_PAGE = engine.Fountain()


def _setting(**changes: float | str) -> dict[str, float | str]:
    page: dict[str, float | str] = {"diameter_m": 1.0, "flow_l_min": 90.0, "push_n": 50.0, "axis": "level"}
    return page | changes


def _simpson(f: Callable[[float], float], low: float, high: float, steps: int = 4000) -> float:
    h = (high - low) / steps
    inner = sum((4 if i % 2 else 2) * f(low + i * h) for i in range(1, steps))
    return (f(low) + inner + f(high)) * h / 3


def _film_by_hand() -> float:
    return (9 / (2 * math.pi) * (1 - math.cos(_RIM_ANGLE)) * _MU * _Q / (_R * G * _RHO)) ** (1 / 3)


def _outside_the_inlet() -> float:
    """The weight, less what eq. 26 carries within 0.05 rad of the lowest point, worked out by parts."""
    ends = 0.05
    log = math.log((1 - math.cos(_RIM_ANGLE)) * math.sin(ends) / ((1 - math.cos(ends)) * math.sin(_RIM_ANGLE)))
    inside = math.pi * _R**2 * (math.sin(ends) ** 2 * log + 1 - math.cos(ends))
    return _WEIGHT - 6 * _MU * _Q / (math.pi * _film_by_hand() ** 3) * inside


def _summed_pressure() -> float:
    def ring(angle: float) -> float:
        return engine.pressure_pa(_PAGE, angle) * math.cos(angle) * 2 * math.pi * _R**2 * math.sin(angle)

    return _simpson(ring, 0.05, engine.RIM_RAD)


def _halved_film() -> float:
    """Eq. 27's push less eq. 31's pull, summed over the ball from 0.05 rad to the rim, against the weight: the film by halving."""
    rim = math.sin(_RIM_ANGLE)

    def ring(angle: float) -> float:
        s = math.sin(angle)
        return (1 / s**2 - 1 / rim**2) / _R**2 * math.cos(angle) * 2 * math.pi * _R**2 * s

    pull = 27 * 1000.0 * _Q**2 / (140 * math.pi**2) * _simpson(ring, 0.05, _RIM_ANGLE)
    push = 6 * _MU * _Q * _R**2 * (1 - math.cos(_RIM_ANGLE))
    low, high = 1e-5, 1e-3
    for _ in range(60):
        middle = (low + high) / 2
        carried = push / middle**3 - pull / middle**2
        low, high = (middle, high) if carried > _WEIGHT else (low, middle)
    return (low + high) / 2


def _stepped_turning() -> float:
    """The shear ``μ·v/h`` of every patch of the cap at its arm about a level axis, summed; then ``I·dω/dt = F·R − c·ω`` by Runge–Kutta."""

    def ring(angle: float) -> float:
        # Round the ring the squared distance from a level axis is 1 − sin²θ·cos²φ, on the average 1 − sin²θ/2.
        return (1 - math.sin(angle) ** 2 / 2) * 2 * math.pi * math.sin(angle)

    drag = _MU / _film_by_hand() * _R**4 * _simpson(ring, 0.0, _RIM_ANGLE)
    inertia = 2 / 5 * _WEIGHT / G * _R**2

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

    return run(run(0.0, 50.0 * _R, 0.01, 300), 0.0, 1.0, int(_AFTER_S))


CASES: tuple[Case, ...] = (
    Case(
        key="virginia",
        unit="kg",
        expected=lambda: 27_000.0,
        # (4/3)·π·1.325³·2750 = 26,796 kg.
        measured=lambda: engine.figures(engine.Fountain(diameter_m=2.65)).mass_kg,
        # "About 27 tons": two digits.
        tolerance=0.02,
        sources=(_VIRGINIA, _GRANITE),
        setting=_setting(diameter_m=2.65),
    ),
    Case(
        key="weight",
        unit="N",
        # 14,121 N less what the inlet carries within the inlet's edge.
        expected=_outside_the_inlet,
        measured=_summed_pressure,
        # Simpson's rule in 4000 steps.
        tolerance=1e-9,
        sources=(_PRESSURE, _FORCE, _GRANITE, _RIM),
        setting=_setting(),
    ),
    Case(
        key="film",
        unit="m",
        expected=lambda: 0.31e-3,
        # 0.3066 mm.
        measured=lambda: engine.figures(_PAGE).film_m or 0.0,
        # The paper's two digits.
        tolerance=0.02,
        sources=(_MEASURED, _FILM, _RIM),
        setting=_setting(),
    ),
    Case(
        key="thin",
        unit="m",
        expected=lambda: 0.18e-3,
        # 0.1793 mm.
        measured=lambda: engine.figures(engine.Fountain(flow_l_min=18.0)).film_m or 0.0,
        tolerance=0.02,
        sources=(_THIN, _FILM, _RIM),
        setting=_setting(flow_l_min=18.0),
    ),
    Case(
        key="inertia",
        unit="m",
        # 0.2655 mm.
        expected=_halved_film,
        measured=lambda: engine.figures(_PAGE).estimate_m or 0.0,
        # Simpson's rule on 1/sin θ, and sixty halvings.
        tolerance=1e-6,
        sources=(_INERTIA, _FORCE, _NOZZLE),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="turning",
        unit="rad/s",
        # 0.5197 rad/s after the push, 0.2149 ten minutes later.
        expected=_stepped_turning,
        measured=lambda: engine.course(_PAGE, 0.0, engine.PUSH_S, engine.PUSH_S + _AFTER_S),
        # Runge–Kutta and Simpson's rule at those steps.
        tolerance=1e-9,
        sources=(_SHEAR, _SCALING, _FILM),
        derived=True,
        setting=_setting(),
    ),
)
