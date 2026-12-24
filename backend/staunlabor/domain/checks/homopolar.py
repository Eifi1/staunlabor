"""The simplest motor, checked: the field in the middle of the page's magnet,
from the engine's flux through a tiny circle, against Do and Nguyen's ``B₀``;
the current at the start against a cell modelled as a voltage behind a
resistance, Energizer's 0.15 Ω and Stewart's 0.3 Ω; the push of a long, thin
magnet against Stewart's ``T = iBr²/2`` with the even field inside a long
solenoid; the flux through the contact's circle against Derby and Olbert's
``B_z`` summed over the circle; the air on the frame against the drag
equation summed along the wire (derived); and the closed-form spin-up against
Runge–Kutta's steps (derived).

The task's references were written from memory. Wikipedia's "Homopolar motor"
and "Homopolar generator" hold (Faraday 1821, the disc 1831) but state no
formula for the torque or the voltage; Stewart (2007) and Do and Nguyen (2023)
do, for a field even across the magnet. Chiaverina's "The simplest motor?"
(*The Physics Teacher* 42, 553, 2004) sits behind the publisher's wall and was
not read; Schlichting and Ucke (2004) and Härtel's reply were read in full. A
maker's sheet for the cell: Energizer's bulletin "Battery Internal
Resistance" (2005), read from the archived copy.

There is no time loop to hold: the page draws the browser port
(``simulate/homopolar.ts``), held to this engine by ``engine-cases.json``; the
expected values are the sources' formulas worked by hand, never the engine's
closed forms.
"""

from __future__ import annotations

import math
from collections.abc import Callable

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import homopolar_motor as engine

_URL_STEWART = "https://doi.org/10.1590/S0102-47442007000200012"
_CITE_STEWART = "S. M. Stewart, “Some simple demonstration experiments involving homopolar motors”, Rev. Bras. Ensino Fís. 29, 275–281 (2007)"
_URL_DERBY = "https://arxiv.org/abs/0909.3880"
_CITE_DERBY = (
    "N. Derby, S. Olbert, “Cylindrical magnets and ideal solenoids”, Am. J. Phys. 78, 229 (2010), arXiv:0909.3880"
)

_DO = Source(
    cite="A. Q. Do, D. V. Nguyen, “Motions of a homopolar motor inside a conducting tube”, arXiv:2310.19249 (2023), eq. 1",
    url="https://arxiv.org/abs/2310.19249",
    quote="For a cylindrical magnet of radius r2, length l, and uniform magnetization M, the uniform magnetic field "
    "inside is given by[13] B0 = µ0 M l/(2√((l/2)² + r2²)). (1)",
)
_NDFEB = Source(
    cite="Wikipedia, “Neodymium magnet”, §Properties",
    url="https://en.wikipedia.org/wiki/Neodymium_magnet",
    quote="This gives the Nd2Fe14B compound a high saturation magnetization (Js ≈ 1.6 T or 16 kG) and a remanent "
    "magnetization of typically 1.3 teslas.",
)
_SOLENOID = Source(
    cite="Wikipedia, “Solenoid”, §Finite continuous solenoid",
    url="https://en.wikipedia.org/wiki/Solenoid",
    quote="On the symmetry axis, the radial component vanishes, and the axial field component is "
    "B_z = (μ₀NI/2)((z + l/2)/(l√(R² + (z + l/2)²)) − (z − l/2)/(l√(R² + (z − l/2)²))). Inside the solenoid, far "
    "away from the ends (l/2 − |z| ≫ R), this tends towards the constant value B = μ₀NI/l.",
)
_CELL = Source(
    cite="Wikipedia, “Internal resistance”",
    url="https://en.wikipedia.org/wiki/Internal_resistance",
    quote="A battery may be modeled as a voltage source in series with a resistance. … for example, a fresh Energizer "
    "E91 AA alkaline primary battery drops from about 0.9 Ω at -40 °C, when the low temperature reduces ion "
    "mobility, to about 0.15 Ω at room temperature and about 0.1 Ω at 40 °C.",
)
_ENERGIZER = Source(
    cite="Energizer, Technical Bulletin “Battery Internal Resistance”, version 1.1.0 (December 2005), p. 1 "
    "(the archived copy)",
    url="https://web.archive.org/web/20120111122430/http://data.energizer.com/PDFs/BatteryIR.pdf",
    quote="The typical effective resistances of fresh Energizer alkaline cylindrical batteries (using a 5 mA "
    "stabilization drain followed by a 505 mA 100 millisecond pulse) will be approximately 150 to 300 milliohms, "
    "depending on size.",
)
_STEWART_CIRCUIT = Source(
    cite=f"{_CITE_STEWART}, §4, eq. 7 and p. 279",
    url=_URL_STEWART,
    quote="The current flowing in the closed series circuit formed by the double disc magnet arrangement can "
    "therefore be expressed as i = (V − 2|ε|)/R = (V − Br²ω)/R. (7) Here V is the voltage across the terminals of "
    "the battery while R is the total resistance in the circuit. … The resistance between the centre and the "
    "middle of the rim of the disc magnet was measured to be about 0.3 Ω. … Finally, for the AA alkaline battery "
    "used, V = 1.5 V.",
)
_COPPER = Source(
    cite="Wikipedia, “Electrical resistivity and conductivity”, §Table, copper",
    url="https://en.wikipedia.org/wiki/Electrical_resistivity_and_conductivity",
    quote="This table shows the resistivity (ρ), conductivity and temperature coefficient of various materials at "
    "20 °C … Copper 1.68×10⁻⁸ 59.6×10⁶ 4.04×10⁻³",
)
_AA = Source(
    cite="Wikipedia, “AA battery”, §Dimensions",
    url="https://en.wikipedia.org/wiki/AA_battery",
    quote="An AA cell measures 49.5–50.5 mm … in length, including the button terminal—and 13.7–14.5 mm … in diameter.",
)
_STEWART_TORQUE = Source(
    cite=f"{_CITE_STEWART}, §4, eq. 5",
    url=_URL_STEWART,
    quote="Furthermore, if the magnetic field at the surface of the disc magnet is assumed to be uniform and normal "
    "to the surface, B = B e_z. Since the current follows along a straight line path given by the positive "
    "y-axis, from Eqs. (2) and (3) one has … and the total torque T = iB e_z ∫₀^r y dy = (iBr²/2) e_z, (5) for each "
    "disc respectively.",
)
_DERBY_FIELD = Source(
    cite=f"{_CITE_DERBY}, §III, eqs. 1 and 4–10",
    url=_URL_DERBY,
    quote="C(kc, p, c, s) = ∫₀^{π/2} (c cos²φ + s sin²φ)/((cos²φ + p sin²φ)√(cos²φ + kc² sin²φ)) dφ. (1) … Consider "
    "a cylinder of length 2b and radius a wrapped by an azimuthal sheet of current … Bz = (Bo a/(a + ρ)) "
    "[β+ C(k+, γ², 1, γ) − β− C(k−, γ², 1, γ)] (4) with Bo = (µo/π) nI, (5) z± = z ± b, (6) … β± = z±/√(z±² + "
    "(ρ + a)²), (8) γ = (a − ρ)/(a + ρ), (9) k± = √((z±² + (a − ρ)²)/(z±² + (a + ρ)²)). (10)",
)
_DERBY_FLUX = Source(
    cite=f"{_CITE_DERBY}, §IV, eq. 19",
    url=_URL_DERBY,
    quote="Defining the upward magnetic flux though such a loop as Φ(z′) = ∫₀^r̄ Bz(ρ, z′) 2πρ dρ, (19)",
)
_DRAG = Source(
    cite="Wikipedia, “Drag equation”",
    url="https://en.wikipedia.org/wiki/Drag_equation",
    quote="F_d = ½ρu²c_dA where F_d is the drag force, which is by definition the force component in the direction "
    "of the flow velocity, ρ is the mass density of the fluid, u is the flow velocity relative to the object, A is "
    "the reference area, and c_d is the drag coefficient",
)
_WIRES = Source(
    cite="Wikipedia, “Drag coefficient”, §Drag coefficient examples, the table",
    url="https://en.wikipedia.org/wiki/Drag_coefficient",
    quote="c_d … 1.0–1.3 Wires and cables",
)
_AIR = Source(
    cite="Wikipedia, “Density of air”, §Dry air",
    url="https://en.wikipedia.org/wiki/Density_of_air",
    quote="At 20 °C and 101.325 kPa, dry air has a density of 1.2041 kg/m3.",
)
_STEWART_RISE = Source(
    cite=f"{_CITE_STEWART}, §4, eqs. 6 and 15",
    url=_URL_STEWART,
    quote="The size of the induced emf set up between the centre and rim of a disc rotating with angular speed ω in "
    "a constant external magnetic field can be found from Faraday’s law. Its value is |ε| = ½Br²ω. (6) … the "
    "linear speed of the centre of mass of the roller as a function of time can be expressed as "
    "v(t) = v_t(1 − e^{−t/τ}). (15)",
)
_RK4 = Source(
    cite="Wikipedia, “Runge–Kutta methods”, §The Runge–Kutta method",
    url="https://en.wikipedia.org/wiki/Runge%E2%80%93Kutta_methods",
    quote="y_{n+1} = y_n + (h/6)(k1 + 2k2 + 2k3 + k4), t_{n+1} = t_n + h for n = 0, 1, 2, 3, ..., using k1 = f(t_n, "
    "y_n), k2 = f(t_n + h/2, y_n + h k1/2), k3 = f(t_n + h/2, y_n + h k2/2), k4 = f(t_n + h, y_n + h k3).",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_V = 1.5
_CELL_OHM = 0.15
_MAGNET_OHM = 0.3
_BR = 1.3
_RHO_CU = 1.68e-8
_AA_LENGTH = 0.0505
_AA_RADIUS = 0.0145 / 2
_AIR_KG_M3 = 1.2041
_CD = 1.2
#: The page's frame (assumed, as the engine's): wire 1 mm, legs 3 mm out.
_WIRE = 0.001
_GAP = 0.003
#: The page's magnet, and a long thin one: 5 mm across, 40 mm long.
_PAGE = engine.Motor()
_LONG = engine.Motor(diameter_m=0.005, thickness_m=0.04)
#: 5000 turns a minute, rad/s.
_FAST = 5000 * 2 * math.pi / 60


def _arm_m(diameter: float, thickness: float) -> float:
    """One arm of the frame: out along the cell's top to 3 mm beyond the cell or
    the magnet, down to the magnet's middle, in to its rim."""
    rim = diameter / 2
    out = max(rim, _AA_RADIUS) + _GAP
    return out + (thickness / 2 + _AA_LENGTH) + (out - rim)


def _current_a(diameter: float, thickness: float) -> float:
    """``I = V/(r + R_magnet + R_wire)``, the wire's two arms side by side."""
    wire = _RHO_CU * _arm_m(diameter, thickness) / (math.pi * _WIRE**2 / 4) / 2
    return _V / (_CELL_OHM + _MAGNET_OHM + wire)


def _cel(kc: float, p: float, c: float, s: float) -> float:
    """Derby and Olbert's ``C(kc, p, c, s)`` as their Appendix A codes it (Fig. 4,
    Bulirsch's algorithm), line for line: its own transcription, not the engine's."""
    em, k, pp, cc, ss = 1.0, abs(kc), p, c, s
    if p > 0:
        pp = math.sqrt(p)
        ss = s / pp
    else:
        f = kc * kc
        q = 1.0 - f
        g = 1.0 - pp
        f = f - pp
        q = q * (ss - c * pp)
        pp = math.sqrt(f / g)
        cc = (c - ss) / g
        ss = -q / (g * g * pp) + cc * pp
    f = cc
    cc = cc + ss / pp
    g = k / pp
    ss = 2 * (ss + f * g)
    pp = g + pp
    g = em
    em = k + em
    kk = k
    while abs(g - k) > g * 1e-6:
        k = 2 * math.sqrt(kk)
        kk = k * em
        f = cc
        cc = cc + ss / pp
        g = kk / pp
        ss = 2 * (ss + f * g)
        pp = g + pp
        g = em
        em = k + em
    return (math.pi / 2.0) * (ss + cc * em) / (em * (em + pp))


def _bz_t(rho: float, z: float, a: float, b: float) -> float:
    """Derby and Olbert's eq. 4 for a magnet of radius ``a`` and length ``2b``: the
    sheet's ``µo·n·I`` is the remanence."""
    gamma = (a - rho) / (a + rho)
    out = 0.0
    for sign, zz in ((1, z + b), (-1, z - b)):
        beta = zz / math.sqrt(zz * zz + (rho + a) ** 2)
        k = math.sqrt((zz * zz + (a - rho) ** 2) / (zz * zz + (a + rho) ** 2))
        out += sign * beta * _cel(k, gamma * gamma, 1.0, gamma)
    return _BR / math.pi * a / (a + rho) * out


def _flux_by_sum(a: float, b: float, n: int = 2000) -> float:
    """Eq. 19 through the magnet's own rim at its middle: ``∫₀^a B_z·2πρ dρ``, the
    midpoint rule after ``ρ = a·sin(πu/2)``, which crowds the points towards the
    rim, where ``B_z`` turns steeply."""
    total = 0.0
    for i in range(n):
        u = (i + 0.5) / n
        rho = a * math.sin(math.pi * u / 2)
        d_rho = a * math.pi / 2 * math.cos(math.pi * u / 2) / n
        total += _bz_t(rho, 0.0, a, b) * 2 * math.pi * rho * d_rho
    return total


def _simpson(f: Callable[[float], float], lo: float, hi: float, n: int = 200) -> float:
    """Simpson's rule over ``n`` (even) strips."""
    h = (hi - lo) / n
    return h / 3 * sum((1 if i in (0, n) else 4 if i % 2 else 2) * f(lo + i * h) for i in range(n + 1))


def _air_by_sum(omega: float) -> float:
    """The page's frame at ``omega``: on each bit at ``r`` the air pushes
    ``½ρ(ωr)²C_d·d`` per metre, a lever ``r``; two arms, each a top bar from the
    axis out, an upright leg and a foot in to the rim."""
    rim, top = 0.0075, 0.003 + _AA_LENGTH
    out = max(rim, _AA_RADIUS) + _GAP

    def torque_per_m(r: float) -> float:
        return 0.5 * _AIR_KG_M3 * (omega * r) ** 2 * _CD * _WIRE * r

    leg = 0.5 * _AIR_KG_M3 * (omega * out) ** 2 * _CD * _WIRE * top * out
    return 2 * (_simpson(torque_per_m, 0.0, out) + leg + _simpson(torque_per_m, rim, out))


def _speed_by_steps(motor: engine.Motor, t_end: float, steps: int = 20_000) -> float:
    """``J·dω/dt = k·(V − kω)/R − τ_f − c·ω²`` from rest, classical Runge–Kutta,
    the motor's own numbers for ``J``, ``k``, ``R``, ``τ_f`` and ``c``."""
    f = engine.frame(motor)
    k, r, fr = engine.push_constant(motor), engine.resistance_ohm(motor), engine.friction_n_m(motor)

    def rate(w: float) -> float:
        return (k * (_V - k * w) / r - fr - f.air_n_m_s2 * w * w) / f.inertia_kg_m2

    w, h = 0.0, t_end / steps
    for _ in range(steps):
        k1 = rate(w)
        k2 = rate(w + h * k1 / 2)
        k3 = rate(w + h * k2 / 2)
        k4 = rate(w + h * k3)
        w += h / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
    return w


def _setting(motor: engine.Motor) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the motor's five settings."""
    return {
        "diameter_m": motor.diameter_m,
        "thickness_m": motor.thickness_m,
        "ring_m": motor.ring_m,
        "press_n": motor.press_n,
        "cell_ohm": motor.cell_ohm,
    }


#: A circle a thousandth of the magnet's radius about its axis.
_TINY = 0.0075 / 1000

CASES: tuple[Case, ...] = (
    Case(
        key="axis",
        unit="T",
        # 1.3 T · 3 mm/√((3 mm)² + (7.5 mm)²) = 0.4828 T.
        expected=lambda: _BR * 0.003 / math.sqrt(0.003**2 + 0.0075**2),
        measured=lambda: engine.flux_wb(_PAGE, _TINY, 0.0) / (math.pi * _TINY**2),
        # Across a circle of a thousandth of the radius the field changes by some 3·10⁻⁷.
        tolerance=1e-5,
        sources=(_DO, _NDFEB, _SOLENOID),
        setting=_setting(_PAGE),
    ),
    Case(
        key="current",
        unit="A",
        # 1.5 V/(0.15 + 0.3 + 0.0007 Ω) = 3.328 A.
        expected=lambda: _current_a(0.015, 0.006),
        measured=lambda: engine.figures(_PAGE).start_current_a,
        tolerance=1e-12,
        sources=(_CELL, _ENERGIZER, _STEWART_CIRCUIT, _COPPER, _AA),
        setting=_setting(_PAGE),
    ),
    Case(
        key="long_magnet",
        unit="N·m",
        # 3.326 A · 1.3 T · (2.5 mm)²/2 = 13.51 µN·m with the field inside a long solenoid.
        expected=lambda: _current_a(0.005, 0.04) * _BR * 0.0025**2 / 2,
        measured=lambda: engine.figures(_LONG).start_push_n_m,
        # Eight radii long, its field at the middle is 0.76 % short of the even one.
        tolerance=0.01,
        sources=(_STEWART_TORQUE, _SOLENOID, _NDFEB),
        setting=_setting(_LONG),
    ),
    Case(
        key="flux",
        unit="Wb",
        # B_z of Derby and Olbert summed over the 15 mm disc's middle: 1.1849·10⁻⁴ Wb.
        expected=lambda: _flux_by_sum(0.0075, 0.003),
        measured=lambda: engine.figures(_PAGE).flux_wb,
        # The midpoint rule over 2000 radii, its error falling as their square: 1.1·10⁻⁷.
        tolerance=1e-6,
        sources=(_DERBY_FIELD, _DERBY_FLUX, _NDFEB),
        setting=_setting(_PAGE),
    ),
    Case(
        key="air",
        unit="N·m",
        # 5000 turns a minute: the legs 10.5 mm out move at 5.50 m/s; 26.6 µN·m on the frame.
        expected=lambda: _air_by_sum(_FAST),
        measured=lambda: engine.air_n_m(_PAGE, _FAST),
        # Simpson's rule on a quartic and a cubic: exact but for rounding.
        tolerance=1e-12,
        sources=(_DRAG, _WIRES, _AIR),
        derived=True,
        setting=_setting(_PAGE),
    ),
    Case(
        key="spin_up",
        unit="rad/s",
        # One second after the circuit closes: 328.6 rad/s, 3138 turns a minute.
        expected=lambda: _speed_by_steps(_PAGE, 1.0),
        measured=lambda: engine.speed_rad_s(_PAGE, 1.0),
        # Runge–Kutta's error at 20,000 steps a second, λ about 1/s: far below 10⁻¹².
        tolerance=1e-9,
        sources=(_STEWART_RISE, _RK4),
        derived=True,
        setting=_setting(_PAGE),
    ),
)
