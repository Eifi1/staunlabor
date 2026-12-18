"""Floating on air, checked: the pressure a coin-like disc needs, its weight
over its area, against the plenum hovercraft's ``Δp_c = W/A_c`` (Leishman);
a sheet of office paper's, from its 80 g/m²; the air the table lets in under
the page's puck, hole by hole, against the discharge coefficient's orifice
law with a sharp-edged hole's 0.61; the puck's film, 0.22 mm, against the
plane Poiseuille flow summed ring by ring and Bernoulli's speed at the rim
(derived); the bare table's stop against the braking distance ``v²/(2μg)``;
and the puck's glide from 3 m/s against its equation of motion stepped by
hand, the film's Couette shear and the air in front's drag (derived).

The task's references were written from memory. The plenum model is
Leishman's (*Introduction to Aerospace Flight Vehicles*, Embry-Riddle, the
chapter "Ground Effect Vehicles", read from its page): his leak is Bernoulli's
at the skirt, an inviscid gap, which for a puck 0.22 mm above the table is not
what holds the pressure (the film's friction holds 97 % of it), so the page
adds the film's plane Poiseuille flow, and the case that checks it is derived.
No physics-education paper on air tables was found that computes a hover
height; the air-hockey sources read give no numbers.

There is no time loop: the page draws the browser port (``simulate/hover.ts``),
held to this engine by ``engine-cases.json``; what is measured here is the
engine's :func:`figures`, the numbers the page shows. The expected values are
the sources' formulas worked by hand, never the engine's closed forms.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import air_cushion as engine

_URL_LEISHMAN = "https://eaglepubs.erau.edu/introductiontoaerospaceflightvehicles/chapter/hovercraft/"
_CITE_LEISHMAN = (
    "J. G. Leishman, Introduction to Aerospace Flight Vehicles (Embry-Riddle Aeronautical University, 2023), "
    "“Ground Effect Vehicles”, §Fan/Plenum Theory"
)

_PLENUM = Source(
    cite=f"{_CITE_LEISHMAN}, eqs. 5–6",
    url=_URL_LEISHMAN,
    quote="Because the cushion-pressure force supports the vehicle’s weight, then W = Δp_c A_c and "
    "Δp_c = W/A_c = W/(π R_c²) where A_c = π R_c² is the horizontal projection of the effective cushion area.",
)
_LEAK = Source(
    cite=f"{_CITE_LEISHMAN}, eqs. 9 and 13",
    url=_URL_LEISHMAN,
    quote="The leakage velocity beneath the skirt is related to the cushion-pressure difference by "
    "V_c = √(2Δp_c/ϱ_∞) which follows from Bernoulli’s equation applied between the plenum and the ambient "
    "conditions at the skirt exit, assuming negligible losses and uniform discharge. … where the volume flow rate "
    "is Q = v_i A_f = 2 π R_c h_c V_c",
)
_GRAMMAGE = Source(
    cite="Wikipedia, “Grammage”, lead",
    url="https://en.wikipedia.org/wiki/Grammage",
    quote="Typical office paper has 80 g/m2 (0.26 oz/sq ft), therefore a typical A4 sheet (1/16 of a square metre) "
    "weighs 5 g (0.18 oz).",
)
_DISCHARGE = Source(
    cite="Wikipedia, “Discharge coefficient”, lead",
    url="https://en.wikipedia.org/wiki/Discharge_coefficient",
    quote="In a nozzle or other constriction, the discharge coefficient (also known as coefficient of discharge or "
    "efflux coefficient) is the ratio of the actual discharge to the ideal discharge … C_d = ṁ/(ρV̇) = ṁ/(ρAu) = "
    "ṁ/(ρA√(2ΔP/ρ)) = ṁ/(A√(2ρΔP))",
)
_ORIFICE = Source(
    cite="Wikipedia, “Orifice plate”, §Flow rate calculation",
    url="https://en.wikipedia.org/wiki/Orifice_plate",
    quote="With local pressure tappings (corner, flange and D+D/2), sharp-edged orifices have coefficients around "
    "0.6 to 0.63, while the coefficients for conical entrance plates are in the range 0.73 to 0.734 and for "
    "quarter-circle plates 0.77 to 0.85.",
)
_POISEUILLE = Source(
    cite="Wikipedia, “Hagen–Poiseuille equation”, §Plane Poiseuille flow",
    url="https://en.wikipedia.org/wiki/Hagen%E2%80%93Poiseuille_equation",
    quote="Plane Poiseuille flow is flow created between two infinitely long parallel plates, separated by a "
    "distance h with a constant pressure gradient G = −dp/dx is applied in the direction of flow. … Therefore, the "
    "velocity distribution and the volume flow rate per unit length are u(y) = G/(2μ) y(h − y), Q = Gh³/(12μ).",
)
_VISCOSITY = Source(
    cite="Wikipedia, “Viscosity”, §Air",
    url="https://en.wikipedia.org/wiki/Viscosity",
    quote="Among the many possible approximate formulas for the temperature dependence (see Temperature dependence "
    "of viscosity), one is: η_air = 2.791 × 10⁻⁷ × T^0.7355 which is accurate in the range −20 °C to 400 °C. For "
    "this formula to be valid, the temperature must be given in kelvins; η_air then corresponds to the viscosity "
    "in Pa·s.",
)
_DENSITY = Source(
    cite="Wikipedia, “Density of air”, lead",
    url="https://en.wikipedia.org/wiki/Density_of_air",
    quote="At 20 °C and 101.325 kPa, dry air has a density of 1.2041 kg/m3.",
)
_BRAKING = Source(
    cite="Wikipedia, “Braking distance”, §Derivation",
    url="https://en.wikipedia.org/wiki/Braking_distance",
    quote="The braking distance (which is commonly measured as the skid length) given an initial driving speed v is "
    "then found by putting W = E, from which it follows that d = v²/(2μg).",
)
_FRICTION = Source(
    cite="Wikipedia, “Friction”, §Coefficient of friction",
    url="https://en.wikipedia.org/wiki/Friction",
    quote="Most dry materials in combination have friction coefficient values between 0.3 and 0.6.",
)
_COUETTE = Source(
    cite="Wikipedia, “Couette flow”, §Planar Couette flow",
    url="https://en.wikipedia.org/wiki/Couette_flow",
    quote="The exact solution u(y) = U y/h can be found by integrating twice and solving for the constants using "
    "the boundary conditions. A notable aspect of the flow is that shear stress is constant throughout the domain. "
    "In particular, the first derivative of the velocity, U/h, is constant. According to Newton's law of "
    "viscosity, the shear stress is the product of this expression and the (constant) fluid viscosity.",
)
_DRAG = Source(
    cite="Wikipedia, “Drag equation”, lead and §Discussion",
    url="https://en.wikipedia.org/wiki/Drag_equation",
    quote="The equation is: F_d = ½ ρ u² c_d A … The reference area A is typically defined as the area of the "
    "orthographic projection of the object on a plane perpendicular to the direction of motion. … In practice a "
    "rough un-streamlined body (a bluff body) will have a c_d of approximately 1.",
)

#: The page's things, written out again from the page's words, not taken from
#: the engine: the puck 6 cm across, 15 g, 5 mm thick; the coin-like disc
#: 31 mm, 13 g; the table's holes 1.5 mm every 25 mm; the table at 150 Pa.
_G = 9.80665
_RHO = 1.2041
_PUCK_D, _PUCK_M, _PUCK_T = 0.06, 0.015, 0.005
_COIN_D, _COIN_M = 0.031, 0.013
_HOLE, _PITCH, _CD = 0.0015, 0.025, 0.61
_SUPPLY = 150.0
_MU_K = 0.3
#: The glide's push: three metres a second, where the air in front brakes harder than the film.
_FAST = 3.0


def _air_pa_s() -> float:
    """The source's formula at 20 °C."""
    return 2.791e-7 * 293.15**0.7355


def _feed_hand(cushion: float) -> float:
    """Each hole an orifice, ``C_d·(π·d²/4)·√(2Δp/ρ)`` a second, one on every
    ``s²`` of the table: cubic metres a second for each square metre."""
    per_hole = _CD * math.pi * _HOLE**2 / 4 * math.sqrt(2 * (_SUPPLY - cushion) / _RHO)
    return per_hole / _PITCH**2


def _puck_pressure() -> float:
    return _PUCK_M * _G / (math.pi * (_PUCK_D / 2) ** 2)


def _mean_pa(h: float, rings: int = 4000) -> float:
    """The mean pressure under the puck floating ``h`` high: each ring's air,
    ``q·r/2`` a metre, crossing it by plane Poiseuille flow, ``G = 6μ·q·r/h³``,
    summed from the rim in (the trapezoid rule, exact for a gradient linear in
    ``r``), averaged over the rings' areas (the midpoint rule); and on top the
    speed at the rim, Bernoulli's ``ρV²/2`` with ``V = Q/(2π·R·h)``."""
    q, radius, mu = _feed_hand(_puck_pressure()), _PUCK_D / 2, _air_pa_s()
    dr = radius / rings
    total, p = 0.0, 0.0
    for i in range(rings, 0, -1):
        outer, mid = i * dr, (i - 0.5) * dr
        # From the ring's outer edge to its middle: the gradient at both ends, halved.
        p_mid = p + (6 * mu * q * outer / h**3 + 6 * mu * q * mid / h**3) / 2 * (dr / 2)
        total += p_mid * 2 * math.pi * mid * dr
        p = p_mid + (6 * mu * q * mid / h**3 + 6 * mu * q * (i - 1) * dr / h**3) / 2 * (dr / 2)
    film = total / (math.pi * radius**2)
    rim = q * math.pi * radius**2 / (2 * math.pi * radius * h)
    return film + _RHO / 2 * rim**2


def _film_hand_m() -> float:
    """The height whose mean pressure carries the puck: halved between 10 µm and 10 mm."""
    lo, hi, need = 1e-5, 1e-2, _puck_pressure()
    for _ in range(80):
        mid = math.sqrt(lo * hi)
        if _mean_pa(mid) > need:
            lo = mid
        else:
            hi = mid
    return math.sqrt(lo * hi)


def _glide_hand_m() -> float:
    """``m·dv/dt = −(μ·A/h)·v − (ρ·c_d·D·t/2)·v²`` from 3 m/s, ``dx/dt = v``,
    by classical Runge–Kutta in 400 steps a time constant, 60 of them: what is
    left then would carry it ``v·m/k`` further, under a nanometre."""
    h = engine.figures(engine.PUCK, _SUPPLY, _FAST).gap_m
    k = _air_pa_s() * math.pi * (_PUCK_D / 2) ** 2 / h
    c = _RHO * 1.0 * _PUCK_D * _PUCK_T / 2

    def slow(v: float) -> float:
        return -(k * v + c * v * v) / _PUCK_M

    dt = _PUCK_M / k / 400
    x, v = 0.0, _FAST
    for _ in range(400 * 60):
        k1, l1 = v, slow(v)
        k2, l2 = v + dt / 2 * l1, slow(v + dt / 2 * l1)
        k3, l3 = v + dt / 2 * l2, slow(v + dt / 2 * l2)
        k4, l4 = v + dt * l3, slow(v + dt * l3)
        x += dt / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
        v += dt / 6 * (l1 + 2 * l2 + 2 * l3 + l4)
    return x + v * _PUCK_M / k


def _setting(disc: engine.Disc = engine.PUCK, **values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: a disc, the table at 150 Pa, the push
    at 1 m/s, and what the case changes."""
    out: dict[str, float | str] = {
        "diameter_m": disc.diameter_m,
        "mass_kg": disc.mass_kg,
        "thickness_m": disc.thickness_m,
        "supply_pa": _SUPPLY,
        "push_m_s": 1.0,
    }
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="coin",
        unit="Pa",
        # 0.013 kg · 9.80665 m/s² / (π · (0.0155 m)²) = 168.91 Pa: more than the table's 150 Pa.
        expected=lambda: _COIN_M * _G / (math.pi * (_COIN_D / 2) ** 2),
        measured=lambda: engine.figures(engine.COIN, _SUPPLY, 1.0).cushion_pa,
        # The same quotient by another hand.
        tolerance=1e-12,
        sources=(_PLENUM,),
        setting=_setting(engine.COIN),
    ),
    Case(
        key="paper",
        unit="Pa",
        # 0.080 kg/m² · 9.80665 m/s² = 0.78453 Pa, whatever the sheet's size.
        expected=lambda: 0.080 * _G,
        measured=lambda: engine.figures(engine.PAPER, _SUPPLY, 1.0).cushion_pa,
        # The sheet's mass is 80 g/m² times its area; only the last bits differ.
        tolerance=1e-12,
        sources=(_GRAMMAGE, _PLENUM),
        setting=_setting(engine.PAPER),
    ),
    Case(
        key="feed",
        unit="m/s",
        # 0.61 · π·(0.75 mm)² · √(2·97.97 Pa / 1.2041 kg/m³) over (25 mm)²: 2.20 cm/s, 3.73 L a minute under the puck.
        expected=lambda: _feed_hand(_puck_pressure()),
        measured=lambda: engine.figures(engine.PUCK, _SUPPLY, 1.0).feed_m_s,
        # The same orifice law by another hand.
        tolerance=1e-12,
        sources=(_DISCHARGE, _ORIFICE, _DENSITY),
        setting=_setting(),
    ),
    Case(
        key="film",
        unit="m",
        # 0.2202 mm: the film holds 50.7 Pa of the 52.0, the rim's speed 1.4.
        expected=_film_hand_m,
        measured=lambda: engine.figures(engine.PUCK, _SUPPLY, 1.0).gap_m,
        # 4000 rings by the midpoint rule: a part in 10⁸ of the mean; halving to 10⁻¹².
        tolerance=1e-7,
        sources=(_POISEUILLE, _LEAK, _VISCOSITY, _DENSITY, _PLENUM),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="slide",
        unit="m",
        # (1 m/s)² / (2 · 0.3 · 9.80665 m/s²) = 0.16995 m.
        expected=lambda: 1.0**2 / (2 * _MU_K * _G),
        measured=lambda: engine.figures(engine.PUCK, _SUPPLY, 1.0).slide_m,
        # The same quotient by another hand.
        tolerance=1e-12,
        sources=(_BRAKING, _FRICTION),
        setting=_setting(),
    ),
    Case(
        key="glide",
        unit="m",
        # From 3 m/s: 99.58 m on an endless level table, 2.1 times as far as from 1 m/s.
        expected=_glide_hand_m,
        measured=lambda: engine.figures(engine.PUCK, _SUPPLY, _FAST).glide_m or 0.0,
        # Runge–Kutta's error at 400 steps a time constant: a part in 10¹⁰.
        tolerance=1e-8,
        sources=(_COUETTE, _DRAG, _VISCOSITY, _DENSITY),
        derived=True,
        setting=_setting(push_m_s=_FAST),
    ),
)
