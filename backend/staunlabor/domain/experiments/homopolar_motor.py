"""The simplest motor: an AA cell standing on a neodymium disc magnet, and a
bent copper wire balanced on the cell's top whose two legs touch the magnet's
side. The current runs from the cell's top down the wire, into the magnet at
its rim and through it to the cell's foot, and the wire spins round the cell.

It is the motor Michael Faraday showed in 1821: a wire hung from a cup of
mercury, its lower end dipping into mercury round the pole of an upright
magnet, "immediately began to revolve round the pole of the magnet, and
continued to do so as long as the connexion was continued"; with the wire moved
further out, "more slowly as the distance increased" (Faraday, "On some new
Electro-Magnetical Motions, and on the Theory of Magnetism", *Quarterly
Journal of Science* 12, 74–96, 1821). Today's version with a neodymium magnet
is in Wikipedia's "Homopolar motor" ("One can attach the magnet to the battery
and allow the conducting wire to rotate freely while closing the electric
circuit by touching both the top of the battery and the magnet attached to the
bottom of the battery"), in Schlichting and Ucke ("Der einfachste
Elektromotor der Welt", *Physik in unserer Zeit* 35, 272, 2004) and in Stewart
("Some simple demonstration experiments involving homopolar motors",
*Rev. Bras. Ensino Fís.* 29, 275, 2007).

**The push** (:func:`push_n_m`). The current ``I`` crosses the magnet's field,
and the Lorentz force ``I·dl × B`` pushes each bit of the wire sideways, round
the axis. Summed along the wire, the torque about the axis is ``I·Φ/(2π)``,
``Φ`` the magnetic flux through the circle the wire's contact runs round
(derived: the wire sweeps a surface whose rim is that circle and a point on
the axis, and no flux is lost between two such surfaces, ``∇·B = 0``); so the
wire's shape does not matter, only where it touches. For a field ``B`` even
across a disc of radius ``r`` it is Stewart's ``T = iBr²/2`` (his eq. 5).
Turning at ``ω`` the wire sweeps the flux ``Φ`` once a turn and a back-voltage
``ε = Φ·ω/(2π)`` stands against the cell, Stewart's ``|ε| = ½Br²ω`` (eq. 6),
so the current is ``I = (V − ε)/R`` (eq. 7, with one contact).

**The flux** (:func:`flux_wb`). The magnet is a cylinder magnetised evenly
along its axis, ``B_r = μ₀M`` (assumed: a hard magnet whose own field does not
weaken it); its field is that of a sheet of current ``K = M`` round its side
(Wikipedia, "Magnetization": the bound surface current ``K_m = M × n̂``), a
finite solenoid. Wikipedia's "Solenoid" gives the solenoid's vector potential
``A_φ`` in closed form with the complete elliptic integrals ``K``, ``E`` and
``Π``, and the flux through a circle about the axis is ``Φ = 2π·ρ·A_φ``. The
integrals by Bulirsch's ``cel`` (as in Derby and Olbert, *Am. J. Phys.* 78,
229, 2010), iterated to the last bit. In the magnet's middle on its axis this
is Do and Nguyen's ``B₀ = μ₀M·l/(2·√((l/2)² + r²))`` (arXiv:2310.19249, eq. 1);
across the middle the field grows towards the rim, so the flux through the
rim is more than ``B₀·πr²`` (39 % more for the page's 15 × 6 mm disc). A ring
of copper round the magnet (Härtel's experiment, "The Worldwide Simplest and
Oldest Motor", Kiel) moves the contact out, where the magnet's field comes back
the other way: the flux, and the push, fall.

**The circuit** (:func:`resistance_ohm`). A fresh AA alkaline cell, 1.5 V
(Stewart's V) and 0.15 Ω (Wikipedia, "Internal resistance": a fresh Energizer
E91 "about 0.15 Ω at room temperature"; Energizer's bulletin: "150 to 300
milliohms, depending on size"); the magnet's path from its rim to its middle
with its contacts, 0.3 Ω (Stewart measured "about 0.3 Ω" between the centre
and the rim of his disc magnet); the wire's two arms side by side, copper of
1.68·10⁻⁸ Ω·m (Wikipedia, "Electrical resistivity and conductivity"). Nearly a
short circuit: Stewart's alkaline cell gives some 5 A into one "and then only
briefly".

**The wire** (:class:`Frame`, assumed): bare copper 1 mm thick (8935 kg/m³,
Wikipedia's "Copper"), bent into a frame of two arms: from the cell's top out
to 3 mm beyond the cell or the contact, whichever is further out, down to the
magnet's middle, and in to the contact. Its pivot, the cell's top button, rubs
at 0.5 mm from the axis under the frame's weight; each leg presses on the
magnet's side with a force the reader sets. Friction ``μ = 0.36``, copper on
steel sliding (Wikipedia's "Friction" table), taken for starting as well.

**The air** (:func:`air_n_m`). Each bit of wire moving broadside at ``v = ωr``
meets ``½·ρ·v²·C_d·d`` per length (Wikipedia, "Drag equation"), ``C_d`` = 1.2
within Wikipedia's "Wires and cables 1.0–1.3" ("Drag coefficient"), air of
1.2041 kg/m³ at 20 °C ("Density of air"); summed along the frame, ``c·ω²``.

**The spin-up** (:func:`speed_rad_s`). ``J·dω/dt = Φ/(2π)·(V − Φω/(2π))/R −
τ_f − c·ω²``: first order, its right side a quadratic in ``ω`` with constant
coefficients (a Riccati equation), solved in closed form from rest: ``ω(t) =
ω∞·(1 − e^{−λt})/(1 + q·e^{−λt})``. Where the push at rest is not more than
the friction the wire stands. Without the air it is Stewart's exponential
``v(t) = v_t·(1 − e^{−t/τ})`` (his eq. 15).

**What it leaves out.** The contacts' resistance changing with the press, and
sparks; the cell's voltage sagging as it warms and empties (the voltage and
resistance stay a fresh cell's); the current's path through the magnet (only
where it enters and leaves counts); the wire's wobble and its legs bending
outward as it spins; a starting friction above the sliding one; the air's drag
growing other than with the square of the speed (``C_d`` changes with the
Reynolds number); the cell's and the magnet's own magnetism changing with the
current; Härtel's dispute over where the reaction acts (the model counts the
push on the wire, the one that spins).
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

#: Standard gravity, m/s².
G = 9.80665

#: The cell: a fresh AA alkaline cell, its voltage, internal resistance, length
#: with its button and radius (IEC 60086-2 via Wikipedia's "AA battery").
CELL_V = 1.5
CELL_OHM = 0.15
CELL_LENGTH_M = 0.0505
CELL_RADIUS_M = 0.00725
#: The magnet's path from its rim to its middle with its contacts (Stewart's 0.3 Ω).
MAGNET_OHM = 0.3
#: Sintered NdFeB, "a remanent magnetization of typically 1.3 teslas" (Wikipedia).
REMANENCE_T = 1.3

#: The wire: copper's resistivity at 20 °C, Ω·m, and density, kg/m³; its diameter.
COPPER_OHM_M = 1.68e-8
COPPER_KG_M3 = 8935.0
WIRE_M = 0.001
#: How far beyond the cell (or the contact) the legs come down.
GAP_M = 0.003
#: Where the frame's top rubs on the cell's button, from the axis.
PIVOT_M = 0.0005
#: Copper sliding on steel.
FRICTION = 0.36
#: The air at 20 °C and a wire's drag coefficient.
AIR_KG_M3 = 1.2041
DRAG = 1.2

#: The share of the steady speed the rise is timed to.
RISE = 0.9
#: Bulirsch's ``cel`` stops when its two means agree to this (the error is its square).
CEL_TOLERANCE = 1e-8
#: The widest ring the engine searches for the one that stops the wire.
RING_SEARCH_M = 0.01
#: Halvings in that search: a ring's width to a nanometre.
HALVINGS = 40

#: The engine's bounds: the magnet's diameter and thickness, the ring's width,
#: a leg's press and the cell's internal resistance.
DIAMETER_M = (0.005, 0.03)
THICKNESS_M = (0.001, 0.04)
RING_M = (0.0, 0.01)
PRESS_N = (0.0, 0.05)
CELL_OHM_RANGE = (0.05, 5.0)


@dataclass(frozen=True)
class Motor:
    #: The magnet: a disc 15 mm across and 6 mm thick.
    diameter_m: float = 0.015
    thickness_m: float = 0.006
    #: A copper ring round the magnet, its wall (naught: none); the legs touch its outside.
    ring_m: float = 0.0
    #: How hard each leg presses on the magnet's side (assumed: a light touch).
    press_n: float = 0.005
    #: The cell's internal resistance (a fresh cell's; it rises as the cell empties).
    cell_ohm: float = CELL_OHM

    def __post_init__(self) -> None:
        _within(self.diameter_m, DIAMETER_M, "the magnet is 5 to 30 mm across")
        _within(self.thickness_m, THICKNESS_M, "the magnet is 1 to 40 mm thick")
        _within(self.ring_m, RING_M, "the ring's wall is naught to 10 mm")
        _within(self.press_n, PRESS_N, "a leg presses with naught to 50 mN")
        _within(self.cell_ohm, CELL_OHM_RANGE, "the cell's resistance is 0.05 to 5 Ω")


def _within(value: float, bounds: tuple[float, float], message: str) -> None:
    if not (math.isfinite(value) and bounds[0] <= value <= bounds[1]):
        raise ValueError(message)


def cel(kc: float, p: float, a: float, b: float) -> float:
    """Bulirsch's general complete elliptic integral
    ``∫₀^{π/2} (a·cos²φ + b·sin²φ)/((cos²φ + p·sin²φ)·√(cos²φ + kc²·sin²φ)) dφ``,
    by his iteration (``K = cel(kc, 1, 1, 1)``, ``E = cel(kc, 1, 1, kc²)``,
    ``Π(n) = cel(kc, 1 − n, 1, 1)``). Only ``p > 0`` is needed here: the
    circle's ``n`` is below one where ``Π`` is asked for."""
    if kc == 0 or not p > 0:
        raise ValueError("cel is taken here with kc other than naught and p above naught")
    kc = abs(kc)
    p = math.sqrt(p)
    b /= p
    e, em = kc, 1.0
    while True:
        f = a
        a += b / p
        g = e / p
        b = 2 * (b + f * g)
        p += g
        g = em
        em += kc
        if abs(g - kc) <= g * CEL_TOLERANCE:
            return math.pi / 2 * (b + a * em) / (em * (em + p))
        kc = 2 * math.sqrt(e)
        e = kc * em


def _potential_term(radius: float, rho: float, zeta: float) -> float:
    """Wikipedia's finite solenoid: the bracket times ``ζ/√((R + ρ)² + ζ²)`` at
    one end, ``ζ`` the height above that end."""
    if zeta == 0:
        # At the end's own height: the bracket's logarithm times naught.
        return 0.0
    n = 4 * radius * rho / (radius + rho) ** 2
    s = (radius + rho) ** 2 + zeta**2
    m = 4 * radius * rho / s
    kc = math.sqrt((radius - rho) ** 2 + zeta**2) / math.sqrt(s)
    k_m = cel(kc, 1, 1, 1)
    e_m = cel(kc, 1, 1, kc * kc)
    bracket = (m + n - m * n) / (m * n) * k_m - e_m / m
    if n < 1:
        bracket += (n - 1) / n * cel(kc, 1 - n, 1, 1)
    return bracket * zeta / math.sqrt(s)


def flux_wb(motor: Motor, radius_m: float, height_m: float) -> float:
    """``Φ = 2πρ·A_φ``: the magnet's flux through a circle of ``radius_m`` about
    its axis, ``height_m`` above its middle."""
    if not (math.isfinite(radius_m) and radius_m > 0 and math.isfinite(height_m)):
        raise ValueError("a circle about the axis has a radius above naught")
    r, half = motor.diameter_m / 2, motor.thickness_m / 2
    ends = _potential_term(r, radius_m, height_m + half) - _potential_term(r, radius_m, height_m - half)
    return 2 * radius_m * r * REMANENCE_T * ends


def centre_field_t(motor: Motor) -> float:
    """Do and Nguyen's ``B₀ = μ₀M·l/(2·√((l/2)² + r²))``: the field in the magnet's middle."""
    half, r = motor.thickness_m / 2, motor.diameter_m / 2
    return REMANENCE_T * half / math.hypot(half, r)


def contact_m(motor: Motor) -> float:
    """Where the legs touch: the magnet's rim, or the ring's outside."""
    return motor.diameter_m / 2 + motor.ring_m


@dataclass(frozen=True)
class Frame:
    #: a: the legs' distance from the axis; the pivot's height above the magnet's middle.
    half_width_m: float
    top_m: float
    #: One arm's length, the frame's mass and moment of inertia about the axis.
    arm_m: float
    mass_kg: float
    inertia_kg_m2: float
    #: c in the air's torque c·ω²; the two arms' resistance side by side.
    air_n_m_s2: float
    resistance_ohm: float


def frame(motor: Motor) -> Frame:
    """The wire bent for ``motor``: two arms, each out along the cell's top,
    down to the magnet's middle and in to the contact."""
    rc = contact_m(motor)
    a = max(rc, CELL_RADIUS_M) + GAP_M
    top = motor.thickness_m / 2 + CELL_LENGTH_M
    arm = a + top + (a - rc)
    section = math.pi * WIRE_M**2 / 4
    per_m = COPPER_KG_M3 * section
    inertia = 2 * per_m * (a**3 / 3 + a * a * top + (a**3 - rc**3) / 3)
    # Each bit at r meets ½ρ(ωr)²C_d·d per length and turns it back with r: the
    # top bar ∫r³dr, the leg a³ times its height, the foot from rc to a.
    air = AIR_KG_M3 * DRAG * WIRE_M * (a**4 / 4 + a**3 * top + (a**4 - rc**4) / 4)
    return Frame(
        half_width_m=a,
        top_m=top,
        arm_m=arm,
        mass_kg=2 * per_m * arm,
        inertia_kg_m2=inertia,
        air_n_m_s2=air,
        resistance_ohm=COPPER_OHM_M * arm / section / 2,
    )


def resistance_ohm(motor: Motor) -> float:
    """``R``: the cell, the magnet's path and the wire's two arms side by side."""
    return motor.cell_ohm + MAGNET_OHM + frame(motor).resistance_ohm


def push_constant(motor: Motor) -> float:
    """``Φ/(2π)``, V·s: the push per ampere, N·m/A, and the back-voltage per rad/s."""
    return flux_wb(motor, contact_m(motor), 0.0) / (2 * math.pi)


def _speed(omega: float) -> None:
    if not (math.isfinite(omega) and omega >= 0):
        raise ValueError("the wire turns at naught or more")


def current_a(motor: Motor, omega: float) -> float:
    """``I = (V − ε)/R``."""
    _speed(omega)
    return (CELL_V - back_emf_v(motor, omega)) / resistance_ohm(motor)


def back_emf_v(motor: Motor, omega: float) -> float:
    """``ε = Φ·ω/(2π)``: the voltage the turning wire stands against the cell with."""
    _speed(omega)
    return push_constant(motor) * omega


def push_n_m(motor: Motor, omega: float) -> float:
    """``τ = I·Φ/(2π)``: the magnet's push on the wire about the axis."""
    return push_constant(motor) * current_a(motor, omega)


def friction_n_m(motor: Motor) -> float:
    """``τ_f = μ·(2·N·r_c + m·g·r_p)``: the legs on the magnet and the pivot on the button."""
    return FRICTION * (2 * motor.press_n * contact_m(motor) + frame(motor).mass_kg * G * PIVOT_M)


def air_n_m(motor: Motor, omega: float) -> float:
    """``c·ω²``: the air on the whole frame."""
    _speed(omega)
    return frame(motor).air_n_m_s2 * omega**2


@dataclass(frozen=True)
class Rise:
    #: Whether the push at rest beats the friction; ω∞, λ and q of the closed form.
    runs: bool
    steady_rad_s: float
    rate_per_s: float
    shape: float


def rise(motor: Motor) -> Rise:
    """``J·dω/dt = α' − β'·ω − γ'·ω²`` from rest: its steady speed (the positive
    root), ``λ = √(β² + 4αγ)`` and ``q = 4αγ/(β + λ)²``, written so that no
    difference of near numbers is taken."""
    f = frame(motor)
    k, r = push_constant(motor), resistance_ohm(motor)
    alpha = (k * CELL_V / r - friction_n_m(motor)) / f.inertia_kg_m2
    if alpha <= 0:
        return Rise(runs=False, steady_rad_s=0.0, rate_per_s=0.0, shape=0.0)
    beta = k * k / (r * f.inertia_kg_m2)
    gamma = f.air_n_m_s2 / f.inertia_kg_m2
    lam = math.sqrt(beta * beta + 4 * alpha * gamma)
    return Rise(
        runs=True,
        steady_rad_s=2 * alpha / (beta + lam),
        rate_per_s=lam,
        shape=4 * alpha * gamma / (beta + lam) ** 2,
    )


def _time(t: float) -> None:
    if not (math.isfinite(t) and t >= 0):
        raise ValueError("a time is naught or more")


def speed_rad_s(motor: Motor, t: float) -> float:
    """``ω(t) = ω∞·(1 − e^{−λt})/(1 + q·e^{−λt})``: the wire's speed ``t`` after the
    circuit is closed, from rest."""
    _time(t)
    up = rise(motor)
    if not up.runs:
        return 0.0
    x = math.exp(-up.rate_per_s * t)
    return up.steady_rad_s * -math.expm1(-up.rate_per_s * t) / (1 + up.shape * x)


def _log_share(q: float, x: float) -> float:
    """``ln(1 + q·x)/q``, ``x`` where ``q`` is naught."""
    return x if q == 0 else math.log1p(q * x) / q


def turned_rad(motor: Motor, t: float) -> float:
    """``θ(t) = ω∞·t − ω∞·(1 + q)/λ·(G(1) − G(e^{−λt}))``, ``G(x) = ln(1 + qx)/q``:
    the angle the wire has turned through ``t`` after the circuit is closed."""
    _time(t)
    up = rise(motor)
    if not up.runs:
        return 0.0
    x = math.exp(-up.rate_per_s * t)
    lost = (1 + up.shape) / up.rate_per_s * (_log_share(up.shape, 1.0) - _log_share(up.shape, x))
    return up.steady_rad_s * (t - lost)


def rise_s(motor: Motor) -> float | None:
    """The time to ``RISE`` of the steady speed: ``ln((1 + RISE·q)/(1 − RISE))/λ``;
    ``None`` where the wire stands."""
    up = rise(motor)
    if not up.runs:
        return None
    return math.log((1 + RISE * up.shape) / (1 - RISE)) / up.rate_per_s


def stopping_ring_m(motor: Motor) -> float | None:
    """The narrowest ring with which the wire no longer starts, by halving; ``None``
    where it starts with every ring up to ``RING_SEARCH_M``, naught where it
    does not start even without one."""

    def starts(ring: float) -> bool:
        return rise(replace(motor, ring_m=ring)).runs

    if not starts(0.0):
        return 0.0
    if starts(RING_SEARCH_M):
        return None
    lo, hi = 0.0, RING_SEARCH_M
    for _ in range(HALVINGS):
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if starts(mid) else (lo, mid)
    return hi


@dataclass(frozen=True)
class HomopolarFigures:
    #: The field in the magnet's middle; the flux through the contact's circle;
    #: that flux against an even B₀ across the magnet.
    centre_field_t: float
    flux_wb: float
    flux_over_even: float
    #: The current, the push and the cell's terminal voltage at rest; the friction.
    start_current_a: float
    start_push_n_m: float
    terminal_v: float
    friction_n_m: float
    #: Whether it spins; its steady speed; the time to 90 % of it.
    runs: bool
    steady_rad_s: float
    rise_s: float | None
    #: At the steady speed: the current, the back-voltage, the air's torque.
    steady_current_a: float
    back_emf_v: float
    air_n_m: float
    #: The speed at which the back-voltage would eat the whole cell.
    free_rad_s: float
    #: The cell's power, the heat in the circuit, the push's power and its share.
    cell_w: float
    heat_w: float
    push_w: float
    share: float
    #: The frame's mass and moment of inertia; the ring that stops it.
    mass_kg: float
    inertia_kg_m2: float
    stopping_ring_m: float | None


def figures(motor: Motor) -> HomopolarFigures:
    """The page's numbers for ``motor``."""
    f = frame(motor)
    k = push_constant(motor)
    flux = 2 * math.pi * k
    r = resistance_ohm(motor)
    up = rise(motor)
    omega = up.steady_rad_s
    start = current_a(motor, 0.0)
    steady = current_a(motor, omega)
    r_magnet = motor.diameter_m / 2
    return HomopolarFigures(
        centre_field_t=centre_field_t(motor),
        flux_wb=flux,
        flux_over_even=flux / (centre_field_t(motor) * math.pi * r_magnet**2),
        start_current_a=start,
        start_push_n_m=k * start,
        terminal_v=CELL_V - start * motor.cell_ohm,
        friction_n_m=friction_n_m(motor),
        runs=up.runs,
        steady_rad_s=omega,
        rise_s=rise_s(motor),
        steady_current_a=steady,
        back_emf_v=k * omega,
        air_n_m=air_n_m(motor, omega),
        free_rad_s=CELL_V / k,
        cell_w=CELL_V * steady,
        heat_w=steady * steady * r,
        push_w=k * steady * omega,
        share=k * omega / CELL_V,
        mass_kg=f.mass_kg,
        inertia_kg_m2=f.inertia_kg_m2,
        stopping_ring_m=stopping_ring_m(motor),
    )
