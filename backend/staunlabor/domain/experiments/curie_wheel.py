"""The wheel turned by heat (the Curie wheel): a ring of nickel or gadolinium on
an axle, a magnet beside its rim, and a flame (or warm water, for gadolinium)
on the rim at the magnet's far side. The heated rim loses its pull, the cold
rim on the near side is drawn in, and the wheel turns by itself, bringing
cold rim on as the warm rim leaves and cools on its way round.

**The magnetisation** (:func:`magnetisation_a_m`). Weiss's mean field: each
atom's moment sits in the applied field and in a field proportional to the
magnetisation itself (Wikipedia, "Mean-field theory": ``m = tanh(zJβm + h)``,
``T_c = Jz/k_B``), averaged with Brillouin's function ``B_J`` (Wikipedia,
"Brillouin and Langevin functions", ``M = N·g·μ_B·J·B_J(x)``). With the
Curie constant ``C = N·g²·J(J+1)·μ_B²/(3k_B)`` of the same article and Weiss's
``T_c = λ·C``, the argument is ``x = μ·B/(k_B·T) + (3J/(J+1))·(T_c/T)·m``
(derived), ``m = M/M_0`` the share of the full magnetisation ``M_0 = n·μ``.
Below the Curie point ``m`` stays above naught with no field (the spontaneous
magnetisation), above it only the field holds it. Near ``T_c`` it falls as
``(T_c − T)^{1/2}``, "the mean-field model as taken as β = 1/2" (Wikipedia,
"Curie temperature"); nickel's measured exponent is 0.51 (Wikipedia,
"Spontaneous magnetization").

**The rim as a soft magnet.** A ring of soft metal in a magnet's field is not
magnetised to the full ``M_0·m``: its domains turn only as far as the field
needs to leave no field inside, ``H = H_0 − N·M`` (Wikipedia, "Demagnetizing
field", eq. 12; Thompson et al., arXiv:2606.03126, eq. 9). So the rim takes
``M = B/(μ₀N)`` while that is less than what the mean field gives at no field
inside, and the mean field with ``B − μ₀N·M`` inside where it is more (derived;
both are one root of ``m = B_J(x)`` on ``[0, B/(μ₀N·M_0)]``, found by Newton's
rule kept in that bracket).
``N = 1/2``: the rim taken as a long bar magnetised across its length,
Wikipedia's infinite cylinder "1/2 perpendicular to its axis". Cold nickel in a
weak field is therefore magnetised by the field alone, the same at 20 °C and at
200 °C; only where heat takes its full magnetisation below that does the pull
weaken.

**The pull** (:func:`torque_n_m`). The force on a magnetised piece is
``f = (M·∇)B`` per volume (Thompson et al., eq. 12); along the rim, with the
magnetisation along the field and no current near it, ``f = M·dB/ds``
(derived), and the torque about the axle is ``τ = A·R·∫ M(T(s), B(s))·dB/ds ds``.
A rim of one temperature feels no torque (the integral of a derivative round
the ring); one that is magnetised more where the field rises than where it
falls is pulled round. It is the heat engine's cycle: the torque is
``V/(2π)·∮ M dB``, the area of the loop the rim runs through in the plane of
field and magnetisation, ``W = μ₀∮M dH`` (Tantillo et al., arXiv:2301.08854,
eq. 4) for each turn.

**The field** (assumed): ``B(s) = B_0·exp(−s²/(2σ²))`` along the rim, the
magnet's centre at ``s = 0``, ``σ`` = 5 mm (a magnet of about a centimetre); the
page's ``B_0`` = 0.22 T, the most Kishore et al. (*Energy Environ. Sci.* 12,
1008, 2019) found along their rotor.

**The heat** (:func:`profile_c`). The rim is the thin ring Kishore et al.
built of gadolinium, 50.5 mm across outside, 44.5 mm inside, 1.5 mm thick: its
cross-section 4.5 mm², 0.5 mm of metal under each square millimetre of its
surface. It takes one temperature across its section and none flows along it
(assumed), and it loses heat to the air as Newton's law has it,
``dT/dt = (T_a − T)/τ_a``, ``τ_a = ρ·c·(V/S)/h``; in the heater it tends to the
heater's temperature, ``dT/dt = (T_h − T)/τ_h``. ``h`` is 10 W/(m²·K) in air,
the low end of Wikipedia's "Air - h = 10 to 100 W/(m2K)"; 100 in a flame's hot
gases (assumed, the top of that range); 500 in water, the low end of "Water -
h = 500 to 10,000 W/(m2K)" ("Heat transfer coefficient"). The heater covers
10 mm of rim from the magnet's centre on (assumed). Turning steadily at ``ω``
the rim's temperature is the same at each place: ``v·dT/ds`` equals the
right-hand side, first order, solved piece by piece in closed form, the
temperature where the rim enters the heater and where it leaves it closing the
loop.

**The speed** (:func:`steady_omega`). The ring alone turns (its spokes and
axle are left out); a drag proportional to the speed (assumed, ``b`` =
1.5 μN·m·s, the bearing and the air together) holds it back. It turns steadily
where the magnet's torque meets the drag, ``τ(ω) = b·ω``. A wheel started cold
comes to it from above: at first its whole rim is cold and every bit of heat
pulls, and the speed falls as the rim warms through, a minute or two. The page
shows the wheel turning steadily and does not step it there: stepped piece by
piece, this model's rim keeps its warm patches for a minute and a half, many
turns, and they come round to the magnet's near side and pull back, so the
stepped wheel never settles but hunts, even backwards, a thing heat flowing
along a real rim smooths out and this model leaves out.

**As an engine.** The heater gives the turning rim ``ρ·c·A·v·(T_out − T_in)`` a
second, and the drag takes ``τ·ω``; their ratio against Carnot's
``1 − T_a/T_h`` (Tantillo et al., eq. 2). The metal's own cycle between the
room and the heater, magnetised to ``B_0`` cold and let go hot
(:func:`cycle_j_kg`), is the most a turn can do with that field.

**The materials** (:data:`MATERIALS`). Nickel: Curie point 627 K (Wikipedia,
"Curie temperature" and "Ferromagnetism", after Kittel), 0.61 Bohr magnetons an
atom (Wikipedia, "Exchange interaction", after Elliott), J = 1/2 (the simplest
mean field; assumed). Gadolinium: 293.2 K, 7.55 Bohr magnetons an atom (Nigh,
Legvold and Spedding, *Phys. Rev.* 132, 1092, 1963), J = 7/2 (Kishore et al.).
Densities (after Arblaster) and molar heat capacities are those of Wikipedia's
infoboxes: 8.907 and 7.899 g/cm³, 26.07 and 37.03 J/(mol·K).

**What it leaves out.** Heat flowing along the rim; the rim heated through at
once, though at speed its surface alone may cycle (Kishore et al.); the heat
the magnet's field itself gives gadolinium (the magnetocaloric effect);
hysteresis and the metal's anisotropy; a heat loss that grows with the speed;
the field's own shape (assumed Gaussian) and the magnet's pull across the rim;
the spokes, the axle and any friction that is not proportional to the speed.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The magnetic constant, N/A² (CODATA 2022); Boltzmann's constant, J/K, the
#: Bohr magneton, J/T, and Avogadro's number, 1/mol (exact or CODATA 2022).
MU0 = 1.25663706127e-6
KB = 1.380649e-23
MU_B = 9.2740100657e-24
NA = 6.02214076e23
#: Kelvin at naught degrees Celsius.
KELVIN = 273.15


@dataclass(frozen=True)
class Material:
    """A rim's metal: what the mean field needs and what heats it."""

    #: T_c, K: the Curie point.
    curie_k: float
    #: J: the moment's quantum number in Brillouin's function.
    spin_j: float
    #: μ: the full moment of an atom, Bohr magnetons.
    moment_mu_b: float
    #: ρ, kg/m³; the heat capacity, J/(mol·K); the molar mass, kg/mol.
    density_kg_m3: float
    molar_heat_j_mol_k: float
    molar_mass_kg_mol: float
    #: The heater's heat transfer coefficient, W/(m²·K): a flame or water.
    heater_w_m2_k: float


MATERIALS: dict[str, Material] = {
    "nickel": Material(
        curie_k=627.0,
        spin_j=0.5,
        moment_mu_b=0.61,
        density_kg_m3=8907.0,
        molar_heat_j_mol_k=26.07,
        molar_mass_kg_mol=0.0586934,
        heater_w_m2_k=100.0,
    ),
    "gadolinium": Material(
        curie_k=293.2,
        spin_j=3.5,
        moment_mu_b=7.55,
        density_kg_m3=7899.0,
        molar_heat_j_mol_k=37.03,
        molar_mass_kg_mol=0.15725,
        heater_w_m2_k=500.0,
    ),
}

#: Kishore et al.'s ring: outer and inner radius, its thickness, m.
OUTER_M = 0.02525
INNER_M = 0.02225
THICK_M = 0.0015
#: The ring's mean radius, its cross-section, m², and the metal under each m² of its surface, m.
RADIUS_M = (OUTER_M + INNER_M) / 2
SECTION_M2 = (OUTER_M - INNER_M) * THICK_M
DEPTH_M = SECTION_M2 / (2 * (OUTER_M - INNER_M + THICK_M))
#: The rim's length, m.
RIM_M = 2 * math.pi * RADIUS_M
#: Air's heat transfer coefficient, W/(m²·K).
AIR_W_M2_K = 10.0
#: The rim's demagnetizing factor across it.
DEMAG = 0.5
#: The field's width along the rim, m; beyond this many widths it is left out.
FIELD_WIDTH_M = 0.005
FIELD_REACH = 5.0
#: The heater's length along the rim from the magnet's centre on, m.
HEATER_M = 0.010
#: The drag, N·m·s.
DRAG_N_M_S = 1.5e-6
#: The magnetisation's root: at most this many of Newton's steps, done when a
#: step is this small; halvings of the steady speed; points of Simpson's rule on
#: each of the three stretches of the field.
NEWTON_STEPS = 100
ROOT_TOLERANCE = 1e-14
HALVINGS = 30
SIMPSON = 240
#: The speeds the steady state is searched over, rad/s: from the slowest up by halvings.
SLOWEST_RAD_S = 1e-4
FASTEST_RAD_S = 400.0

#: The engine's bounds: the heater's and the room's temperature, °C; the field, T.
HEAT_C = (-20.0, 900.0)
ROOM_C = (-20.0, 40.0)
FIELD_T = (0.01, 1.0)


@dataclass(frozen=True)
class Wheel:
    """The wheel as the page starts it: Kishore et al.'s gadolinium ring over
    water at 40 °C, their 0.22 T, in a room at 20 °C."""

    material: str = "gadolinium"
    #: T_h: the flame's or the water's temperature, what the rim reaches in it at rest.
    heat_c: float = 40.0
    #: B_0: the magnet's field at the rim.
    field_t: float = 0.22
    #: T_a: the room.
    room_c: float = 20.0

    def __post_init__(self) -> None:
        if self.material not in MATERIALS:
            raise ValueError("the rim is nickel or gadolinium")
        _within(self.heat_c, HEAT_C, "the heater is −20 to 900 °C")
        _within(self.field_t, FIELD_T, "the magnet's field is 0.01 to 1 T")
        _within(self.room_c, ROOM_C, "the room is −20 to 40 °C")
        if self.heat_c < self.room_c:
            raise ValueError("the heater is no colder than the room")


def _within(value: float, bounds: tuple[float, float], message: str) -> None:
    if not (math.isfinite(value) and bounds[0] <= value <= bounds[1]):
        raise ValueError(message)


def material_of(wheel: Wheel) -> Material:
    return MATERIALS[wheel.material]


def full_a_m(material: Material) -> float:
    """``M_0 = n·μ``: every atom's moment lined up, A/m; ``n = ρ·N_A/M``."""
    atoms = material.density_kg_m3 * NA / material.molar_mass_kg_mol
    return atoms * material.moment_mu_b * MU_B


def heat_capacity_j_m3_k(material: Material) -> float:
    """``ρ·c``: the heat a cubic metre takes per kelvin."""
    return material.density_kg_m3 * material.molar_heat_j_mol_k / material.molar_mass_kg_mol


def _langevin(y: float) -> float:
    """``coth y − 1/y``, by its series where the difference would lose its digits."""
    if abs(y) < 1e-3:
        return y / 3 - y**3 / 45
    return 1 / math.tanh(y) - 1 / y


def _langevin_slope(y: float) -> float:
    """``d/dy (coth y − 1/y) = 1/y² − 1/sinh² y``, by its series near naught and
    as ``1/y²`` far out (where ``sinh`` would overflow)."""
    if abs(y) < 1e-2:
        return 1 / 3 - y**2 / 15 + 2 * y**4 / 189
    if abs(y) > 40:
        return 1 / y**2
    return 1 / y**2 - 1 / math.sinh(y) ** 2


def brillouin(j: float, x: float) -> float:
    """``B_J(x) = a·coth(a·x) − c·coth(c·x)``, ``a = (2J + 1)/(2J)``, ``c = 1/(2J)``."""
    a, c = (2 * j + 1) / (2 * j), 1 / (2 * j)
    return a * _langevin(a * x) - c * _langevin(c * x)


def _brillouin_slope(j: float, x: float) -> float:
    a, c = (2 * j + 1) / (2 * j), 1 / (2 * j)
    return a * a * _langevin_slope(a * x) - c * c * _langevin_slope(c * x)


def share(material: Material, temp_k: float, field_t: float, demag: float) -> float:
    """``m = M/M_0`` in the field ``field_t`` at ``temp_k``: the root of
    ``f(m) = B_J(g·m + p) − m``, ``g = (3J/(J+1))·(T_c/T) − μ·μ₀N·M_0/(k_B·T)``,
    ``p = μ·B/(k_B·T)``, on ``[0, B/(μ₀N·M_0)]`` (all of ``[0, 1]`` without a
    demagnetizing factor). At the upper end the domains leave no field inside;
    where ``f`` is still above naught there, that end is the answer. Else
    Newton's rule from the upper end, kept inside the bracket by halving where
    it would leave it: ``f`` is concave on it, so the steps come down on the
    root from above."""
    if not (math.isfinite(temp_k) and temp_k > 0 and math.isfinite(field_t) and field_t >= 0):
        raise ValueError("a temperature above absolute zero and a field of naught or more")
    j = material.spin_j
    per_t = material.moment_mu_b * MU_B / (KB * temp_k)
    full = full_a_m(material)
    gain = 3 * j / (j + 1) * material.curie_k / temp_k - per_t * MU0 * demag * full
    push = per_t * field_t
    if field_t == 0 and gain <= 3 * j / (j + 1):
        # No field and no order of its own, at or above the Curie point: naught
        # exactly, towards which Newton's rule would only creep.
        return 0.0
    low, high = 0.0, 1.0 if demag == 0 else min(1.0, field_t / (MU0 * demag * full))
    x = high
    for _ in range(NEWTON_STEPS):
        value = brillouin(j, gain * x + push) - x
        if value >= 0:
            if x == high:
                return x
            low = x
        else:
            high = x
        slope = gain * _brillouin_slope(j, gain * x + push) - 1
        nxt = x - value / slope if slope != 0 else low
        if not (low < nxt < high):
            nxt = (low + high) / 2
        if abs(nxt - x) <= ROOT_TOLERANCE:
            return nxt
        x = nxt
    return x


def magnetisation_a_m(material: Material, temp_c: float, field_t: float, demag: float = DEMAG) -> float:
    """The rim's magnetisation, A/m, at ``temp_c`` in the field ``field_t``."""
    return full_a_m(material) * share(material, temp_c + KELVIN, field_t, demag)


def field_t(wheel: Wheel, s_m: float) -> float:
    """``B(s) = B_0·exp(−s²/(2σ²))``: the magnet's field ``s_m`` along the rim from its centre."""
    return wheel.field_t * math.exp(-(s_m**2) / (2 * FIELD_WIDTH_M**2))


def gradient_t_m(wheel: Wheel, s_m: float) -> float:
    """``dB/ds = −s/σ²·B(s)``."""
    return -s_m / FIELD_WIDTH_M**2 * field_t(wheel, s_m)


def times_s(wheel: Wheel) -> tuple[float, float]:
    """``τ_h`` and ``τ_a = ρ·c·(V/S)/h``: how fast the rim takes the heater's and the air's temperature."""
    material = material_of(wheel)
    per_area = heat_capacity_j_m3_k(material) * DEPTH_M
    return per_area / material.heater_w_m2_k, per_area / AIR_W_M2_K


@dataclass(frozen=True)
class Loop:
    """The rim's temperatures turning steadily: where it enters the heater and leaves it, °C."""

    omega: float
    enters_c: float
    leaves_c: float


def loop(wheel: Wheel, omega: float) -> Loop:
    """The steady state at ``omega``: over the heater the rim goes from ``T_in``
    towards ``T_h`` for ``L/v``, round the rest from ``T_out`` towards ``T_a``
    for ``(C − L)/v``; the two exponentials closed on each other. At rest the
    heater's stretch is at its temperature and the rest at the room's."""
    if not (math.isfinite(omega) and omega >= 0):
        raise ValueError("a steady speed is naught or more")
    if omega == 0:
        return Loop(omega=0.0, enters_c=wheel.room_c, leaves_c=wheel.heat_c)
    heater_s, air_s = times_s(wheel)
    speed = omega * RADIUS_M
    in_heater = math.exp(-HEATER_M / (speed * heater_s))
    in_air = math.exp(-(RIM_M - HEATER_M) / (speed * air_s))
    leaves = (wheel.heat_c * (1 - in_heater) + in_heater * wheel.room_c * (1 - in_air)) / (1 - in_heater * in_air)
    return Loop(omega=omega, enters_c=wheel.room_c + (leaves - wheel.room_c) * in_air, leaves_c=leaves)


def profile_c(wheel: Wheel, state: Loop, s_m: float) -> float:
    """The rim's temperature ``s_m`` along it from the magnet's centre, turning steadily."""
    rim = (s_m + RIM_M / 2) % RIM_M - RIM_M / 2
    on = 0 <= rim <= HEATER_M
    if state.omega == 0:
        return wheel.heat_c if on else wheel.room_c
    heater_s, air_s = times_s(wheel)
    speed = state.omega * RADIUS_M
    if on:
        return wheel.heat_c + (state.enters_c - wheel.heat_c) * math.exp(-rim / (speed * heater_s))
    since = (rim - HEATER_M) % RIM_M
    return wheel.room_c + (state.leaves_c - wheel.room_c) * math.exp(-since / (speed * air_s))


def _pull(wheel: Wheel, temp_c: float, s_m: float) -> float:
    """``M·dB/ds``: the force on a cubic metre of rim, N/m³."""
    return magnetisation_a_m(material_of(wheel), temp_c, field_t(wheel, s_m)) * gradient_t_m(wheel, s_m)


def torque_n_m(wheel: Wheel, omega: float) -> float:
    """``τ = A·R·∫ M(T(s), B(s))·dB/ds ds`` turning steadily at ``omega``:
    Simpson's rule on the stretches before the heater, over it and after it
    (the temperature has a kink at each of its ends). The magnetisation has a
    kink of its own where the domains' cap meets the mean field, which no
    stretch's end catches: hence the many points."""
    state = loop(wheel, omega)
    if wheel.heat_c == wheel.room_c:
        # One temperature all round: naught exactly, which the sum would miss
        # by its error at the magnetisation's kinks.
        return 0.0
    reach = FIELD_REACH * FIELD_WIDTH_M
    total = 0.0
    for start, end in ((-reach, 0.0), (0.0, HEATER_M), (HEATER_M, reach)):
        h = (end - start) / SIMPSON
        acc = 0.0
        for i in range(SIMPSON + 1):
            s = start + i * h
            # At the heater's ends the temperature on each side is the stretch's own.
            inside = min(max(s, start + 1e-12), end - 1e-12)
            weight = 1 if i in (0, SIMPSON) else (4 if i % 2 else 2)
            acc += weight * _pull(wheel, profile_c(wheel, state, inside), s)
        total += acc * h / 3
    return SECTION_M2 * RADIUS_M * total


def drag_n_m(omega: float) -> float:
    """``b·ω``: the bearing's and the air's drag."""
    return DRAG_N_M_S * omega


def steady_omega(wheel: Wheel) -> float:
    """Where the magnet's torque meets the drag, ``τ(ω) = b·ω``: the fastest
    such speed, the one a wheel started cold settles on from above (its rim warms
    as it turns, and the speed falls). Searched down from the fastest speed by
    halvings to the first speed the torque beats the drag at, then halved
    between the two; naught where the torque never beats it."""
    excess = lambda omega: torque_n_m(wheel, omega) - drag_n_m(omega)  # noqa: E731
    high = FASTEST_RAD_S
    low = high / 2
    while excess(low) <= 0:
        if low < SLOWEST_RAD_S:
            return 0.0
        high, low = low, low / 2
    for _ in range(HALVINGS):
        mid = (low + high) / 2
        if excess(mid) > 0:
            low = mid
        else:
            high = mid
    return (low + high) / 2


def heat_in_w(wheel: Wheel, omega: float) -> float:
    """``ρ·c·A·v·(T_out − T_in)``: the heat the heater gives the turning rim a
    second; naught at rest, where the stretch over it is at its temperature."""
    state = loop(wheel, omega)
    flow = heat_capacity_j_m3_k(material_of(wheel)) * SECTION_M2 * omega * RADIUS_M
    return flow * (state.leaves_c - state.enters_c)


def carnot(wheel: Wheel) -> float:
    """``η_C = 1 − T_cold/T_hot``: the most any engine between the room and the heater can do."""
    cold, hot = sorted((wheel.room_c + KELVIN, wheel.heat_c + KELVIN))
    return 1 - cold / hot


def cycle_j_kg(wheel: Wheel, demag: float = 0.0) -> float:
    """``W = ∮ M dB`` per kilogram of the metal's ideal cycle: magnetised at the
    room's temperature from naught to ``B_0``, heated in the field to the
    heater's, the field taken off, cooled; the area between the two isotherms,
    Simpson's rule over the field. Of the metal itself (``demag`` naught), as a
    sample's measured curves give it, or of the rim."""
    material = material_of(wheel)
    h = wheel.field_t / SIMPSON
    acc = 0.0
    for i in range(SIMPSON + 1):
        b = i * h
        weight = 1 if i in (0, SIMPSON) else (4 if i % 2 else 2)
        cold = magnetisation_a_m(material, wheel.room_c, b, demag)
        acc += weight * (cold - magnetisation_a_m(material, wheel.heat_c, b, demag))
    return acc * h / 3 / material.density_kg_m3


@dataclass(frozen=True)
class CurieFigures:
    #: The rim's magnetisation at the room's temperature and at the heater's, in the magnet's full field, A/m.
    cold_a_m: float
    hot_a_m: float
    #: The torque at rest, the heater's stretch at its temperature, N·m.
    rest_n_m: float
    #: The steady speed, rad/s, and the rim's temperatures entering and leaving the heater there, °C.
    omega: float
    enters_c: float
    leaves_c: float
    #: The torque there, the power it gives the drag and the heat the heater gives, W.
    torque_n_m: float
    power_w: float
    heat_w: float
    #: That power over that heat, and Carnot's limit.
    efficiency: float
    carnot: float
    #: The metal's ideal cycle, J/kg a turn.
    cycle_j_kg: float
    #: The heater's and the air's time constants, s; the ring's moment of inertia, kg·m².
    heater_s: float
    air_s: float
    inertia_kg_m2: float


def inertia_kg_m2(wheel: Wheel) -> float:
    """``I = m·(R_o² + R_i²)/2``: the flat ring about its axle."""
    mass = material_of(wheel).density_kg_m3 * SECTION_M2 * RIM_M
    return mass * (OUTER_M**2 + INNER_M**2) / 2


def figures(wheel: Wheel) -> CurieFigures:
    """The page's numbers for ``wheel``: at rest, turning steadily, as an engine."""
    material = material_of(wheel)
    omega = steady_omega(wheel)
    state = loop(wheel, omega)
    torque = torque_n_m(wheel, omega)
    heat = heat_in_w(wheel, omega)
    power = torque * omega
    heater_s, air_s = times_s(wheel)
    return CurieFigures(
        cold_a_m=magnetisation_a_m(material, wheel.room_c, wheel.field_t),
        hot_a_m=magnetisation_a_m(material, wheel.heat_c, wheel.field_t),
        rest_n_m=torque_n_m(wheel, 0.0),
        omega=omega,
        enters_c=state.enters_c,
        leaves_c=state.leaves_c,
        torque_n_m=torque,
        power_w=power,
        heat_w=heat,
        efficiency=power / heat if heat > 0 else 0.0,
        carnot=carnot(wheel),
        cycle_j_kg=cycle_j_kg(wheel),
        heater_s=heater_s,
        air_s=air_s,
        inertia_kg_m2=inertia_kg_m2(wheel),
    )
