"""The jumping ring: a metal ring on a coil's iron core shoots up when the
current comes on; a slit ring stays put; a cooled one flies higher.

Elihu Thomson showed it in 1887: a coil with a long iron core standing up out
of it, a ring of aluminium threaded on the core. Switched on, the coil's
alternating current drives a current round the ring, and the ring is thrown
up the core. With the current held on, a ring floats; a ring with a slit cut
through it does not move at all, and a ring cooled in liquid nitrogen flies
higher than a warm one.

**Two circuits and the ring between them.** The coil (``L₁``, ``R₁``) on the
mains, and the ring, one turn with its own inductance ``L₂`` and resistance
``R``, coupled through the core by ``M(z)``, the mutual inductance with the
ring at a height ``z`` above the coil's top. Each circuit's voltage is the rate
of change of its flux linkage, ``λ₁ = L₁·i₁ + M·i₂``, ``λ₂ = M·i₁ + L₂·i₂``, and
``M`` changes as the ring moves, ``dM/dt = M'(z)·v``:

    L₁·di₁/dt + M·di₂/dt = u(t) − R₁·i₁ − M'·v·i₂
    M·di₁/dt + L₂·di₂/dt = −R·i₂ − M'·v·i₁

and the ring feels ``F = i₁·i₂·M'(z)``, the force between two circuits
(Poletkin 2021, Eq. 13), against its weight and its rub on the core:
``m·dv/dt = F − m·g − μ·m·g·sgn v``. ``M'`` is
negative, so a ring current against the coil's pushes the ring up.

**Why a quarter period is not enough.** The ring's EMF, ``−M·di₁/dt``, is a
quarter period behind the coil's current; were the ring a pure resistance, its
current would follow the EMF and the force ``i₁·i₂`` would push for a quarter
period and pull for the next, nothing on average. The ring's own inductance
holds its current back by ``φ = atan(ω·L₂/R)`` more, so the push wins: held at
a height, the ring feels on average

    ⟨F⟩ = I₁² · ω²·L₂·M·(−M') / (R² + ω²·L₂²)

with ``I₁`` the coil's rms current (the time average of ``i₁·i₂·M'`` with the
ring's current ``−jωM·I₁/(R + jωL₂)``). A slit ring carries no current and
feels nothing. Cooling lowers ``R``: the lag grows towards a quarter period,
and the push with it.

**The core's field** is taken to fall off exponentially along the core above
the coil, ``M(z) = k·√(L₁·L₂)·e^{−z/ℓ}``, with ``k`` the coupling at the coil's
top and ``ℓ`` the reach of the flux up the core. Then ``⟨F⟩`` falls as
``e^{−2z/ℓ}`` (and a little faster, as the coil draws less current with the
ring away), and a ring floats where ``⟨F⟩ = m·g``.

**The switch.** A press closes it at the voltage's peak, where the coil's
current starts without a surge, and lets go after :data:`PRESS_S`; held, the
voltage is turned up over :data:`RAMP_S`, as with a variable transformer, so
the ring rises gently to its height. The switch opens where the coil's current
passes zero, as a triac does; the ring's own flux stays as it was, and the
little field energy left in the coil goes into the contact. Closed instead as
the voltage passes zero, the coil's current starts with a surge of direct
current on top, which dies away as ``L₁/R₁``: the rings fly higher.

**The step.** Classical Runge–Kutta every 0.1 ms, 200 steps a cycle of the
mains, written out rather than through ``numerics.rk4`` (the state is nine
numbers with a cheap right-hand side, and a held ring runs for seconds). A run
carries its energy account, the mains' energy against both circuits' heat,
the field, the ring's motion, its rub, its landings on the coil and the switch.

**The rub is assumed**, :data:`RUB` = 2 % of the ring's weight against its
motion. Without it the floating ring bobs about its height, and the bob grows
slowly, as the currents follow its height a moment late (from 2 cm across at
3 s to 3 cm at 7 s); with it the bob dies within a tenth of a second of the
voltage being up, as the ring trembles at 100 Hz (the force's own ripple, a
few cm/s) and so rubs at every bob's speed. A launch it costs 2 % of its
height.

**The exhibit's build is assumed**, as its dimensions are not published: the
Swiss mains, 230 V at 50 Hz, through a coil of 60 mH and 2 Ω; a coupling of
0.5 at the coil's top and a reach of 4 cm; a ring 52 mm across outside, 36 mm
inside and 20 mm high, of the pure metals at 20 °C, or at 80 K (−193 °C, the
tables' nearest point to liquid nitrogen's 77 K). Its own inductance is the
loop formula's for a round wire of its cross-section, ``μ₀·a·(ln(8a/r) − 7/4)``,
times :data:`ON_CORE`.

**What it leaves out.** The core's iron as anything but linear: no saturation,
no loss in it. The ring's inductance changing with height (on Ladera &
Donoso's core three times its value in air at the coil's top, once at the
core's top, 11 cm up), the field's true shape along the core and its end: the
model lets the ring fly on along the core however high it goes. The current
crowding to the ring's surface when cold (the skin effect, a few millimetres
at 80 K). The ring warming, which raises ``R`` while it floats. The air. The
rub's true size, which depends on how the ring sits on the core.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace
from typing import Literal

from staunlabor.domain.experiments.constants import RESISTANCE_FADE_M_S, G

#: The magnetic constant, 4π·10⁻⁷ H/m.
MU0 = 4e-7 * math.pi

Material = Literal["aluminium", "copper"]

#: Resistivity at 293 K and at 80 K (Ω·m), and density (kg/m³), of the pure
#: metals: the CRC's resistivities as Wikipedia's data page gives them
#: (aluminium 26.50 and 2.45 nΩ·m, copper 16.78 and 2.15 nΩ·m).
MATERIALS: dict[str, tuple[float, float, float]] = {
    "aluminium": (26.50e-9, 2.45e-9, 2700.0),
    "copper": (16.78e-9, 2.15e-9, 8960.0),
}

#: The core raises the ring's own inductance over its value in air: Ladera &
#: Donoso measured three times with the ring on their coil, falling to once at
#: their core's top. The model takes three at every height.
ON_CORE = 3.0

#: The ring's rub on the core, a share of its weight, against its motion:
#: assumed, as the ring's slack on the core is not published. It fades in
#: below :data:`RESISTANCE_FADE_M_S`, so a ring at rest has no direction to
#: rub in. A launch it costs a few per cent of its height; the floating ring's
#: bob, which the currents' lag would otherwise slowly grow, it calms.
RUB = 0.02

#: The time step, s: 200 steps a cycle of 50 Hz.
STEP_S = 1e-4

#: A run's samples: one every this many steps, a millisecond.
SAMPLE_EVERY = 10

#: How long a press holds the switch closed, s: the ring is past the field long before.
PRESS_S = 0.2

#: How long a held switch takes to turn the voltage up, s.
RAMP_S = 2.0

#: The voltage's phase as the switch closes, degrees: its peak, where the
#: coil's current starts without a surge.
SWITCH_PHASE_DEG = 90.0

#: The longest run, s.
MAX_DURATION_S = 30.0

#: The float height's bisection stops at this width, m.
FLOAT_TOLERANCE_M = 1e-12


@dataclass(frozen=True)
class Coil:
    """The coil on its core, and the mains it is switched to."""

    #: The mains' rms voltage, V.
    voltage_v: float = 230.0
    frequency_hz: float = 50.0
    inductance_h: float = 0.06
    resistance_ohm: float = 2.0
    #: ``k``: the coupling with the ring at the coil's top, ``M(0)/√(L₁·L₂)``.
    coupling: float = 0.5
    #: ``ℓ``: how far up the core the flux reaches, ``M ∝ e^{−z/ℓ}``, m.
    reach_m: float = 0.04

    def __post_init__(self) -> None:
        if not 0 < self.voltage_v <= 400:
            raise ValueError("the mains' voltage lies above nothing and at most 400 V")
        if not 5 <= self.frequency_hz <= 1000:
            raise ValueError("the mains' frequency lies between 5 and 1000 Hz")
        if not 1e-4 <= self.inductance_h <= 10 or not 0.01 <= self.resistance_ohm <= 100:
            raise ValueError("a coil has 0.1 mH to 10 H and 0.01 to 100 Ω")
        if not 0 < self.coupling < 1:
            raise ValueError("a coupling lies between nothing and one")
        if not 0.005 <= self.reach_m <= 0.5:
            raise ValueError("the flux reaches 5 mm to 50 cm up the core")


@dataclass(frozen=True)
class Ring:
    material: Material = "aluminium"
    #: In liquid nitrogen, at 80 K, rather than at 20 °C.
    cold: bool = False
    #: Cut through: no current can go round.
    slit: bool = False
    mean_radius_m: float = 0.022
    #: Across the ring's wall, from its inside to its outside, m.
    width_m: float = 0.008
    #: Along the core, m.
    height_m: float = 0.020

    def __post_init__(self) -> None:
        if self.material not in MATERIALS:
            raise ValueError(f"a ring is of {', '.join(MATERIALS)}")
        if not 0.005 <= self.mean_radius_m <= 0.2:
            raise ValueError("a ring's mean radius lies between 5 mm and 20 cm")
        if not 0.001 <= self.width_m <= self.mean_radius_m or not 0.001 <= self.height_m <= 0.2:
            raise ValueError("a ring's wall is 1 mm to its radius thick and 1 mm to 20 cm high")


#: The exhibit's four: aluminium, copper, aluminium with a slit, aluminium
#: cooled in liquid nitrogen.
EXHIBIT_RINGS = (
    Ring(),
    Ring("copper"),
    Ring(slit=True),
    Ring(cold=True),
)


# ── the ring and the core ────────────────────────────────────────────────────


def resistance_ohm(ring: Ring) -> float:
    """Round the ring once, as if it were not cut: ``ρ·2πa/(w·h)``."""
    warm, cold, _ = MATERIALS[ring.material]
    return (cold if ring.cold else warm) * 2 * math.pi * ring.mean_radius_m / (ring.width_m * ring.height_m)


def mass_kg(ring: Ring) -> float:
    return MATERIALS[ring.material][2] * 2 * math.pi * ring.mean_radius_m * ring.width_m * ring.height_m


def self_inductance_h(ring: Ring) -> float:
    """The loop formula for a round wire of the ring's cross-section,
    ``μ₀·a·(ln(8a/r) − 7/4)``, ``r = √(w·h/π)``, the current spread evenly
    over it; times :data:`ON_CORE`."""
    r = math.sqrt(ring.width_m * ring.height_m / math.pi)
    a = ring.mean_radius_m
    return ON_CORE * MU0 * a * (math.log(8 * a / r) - 1.75)


def mutual_h(coil: Coil, ring: Ring, z_m: float) -> float:
    """``M(z) = k·√(L₁·L₂)·e^{−z/ℓ}``: the ring ``z_m`` above the coil's top."""
    return coil.coupling * math.sqrt(coil.inductance_h * self_inductance_h(ring)) * math.exp(-z_m / coil.reach_m)


def lag_deg(coil: Coil, ring: Ring) -> float | None:
    """How far the ring's current lags its EMF, ``atan(ω·L₂/R)``, degrees;
    ``None`` for a slit ring, which carries none."""
    if ring.slit:
        return None
    omega = 2 * math.pi * coil.frequency_hz
    return math.degrees(math.atan2(omega * self_inductance_h(ring), resistance_ohm(ring)))


@dataclass(frozen=True)
class Steady:
    """The ring held at a height, the coil on long enough: the rms currents
    and the force's average over a cycle."""

    coil_a: float
    ring_a: float
    force_n: float


def steady(coil: Coil, ring: Ring, z_m: float) -> Steady:
    """``I₁ = U/(Z₁ + (ωM)²/Z₂)``, ``I₂ = −jωM·I₁/Z₂`` and ``⟨F⟩ = Re(I₁·I₂*)·M'``,
    the rms phasors of the two circuits, ``Z₁ = R₁ + jωL₁``, ``Z₂ = R + jωL₂``."""
    omega = 2 * math.pi * coil.frequency_hz
    z1 = complex(coil.resistance_ohm, omega * coil.inductance_h)
    if ring.slit:
        return Steady(abs(coil.voltage_v / z1), 0.0, 0.0)
    m = mutual_h(coil, ring, z_m)
    z2 = complex(resistance_ohm(ring), omega * self_inductance_h(ring))
    i1 = coil.voltage_v / (z1 + (omega * m) ** 2 / z2)
    i2 = -1j * omega * m * i1 / z2
    return Steady(abs(i1), abs(i2), (i1 * i2.conjugate()).real * (-m / coil.reach_m))


def float_height_m(coil: Coil, ring: Ring) -> float | None:
    """Where the held ring's average push carries its weight, ``⟨F⟩ = m·g``;
    ``None`` where it cannot lift it even at the coil's top. The push falls
    with the height, so bisection."""
    weight = mass_kg(ring) * G
    if steady(coil, ring, 0.0).force_n <= weight:
        return None
    lo, hi = 0.0, coil.reach_m
    while steady(coil, ring, hi).force_n > weight:
        lo, hi = hi, 2 * hi
    while hi - lo > FLOAT_TOLERANCE_M:
        mid = (lo + hi) / 2
        if steady(coil, ring, mid).force_n > weight:
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2


# ── the run ──────────────────────────────────────────────────────────────────


@dataclass(frozen=True)
class State:
    """The ring and both currents, the switch, and the energy so far."""

    z_m: float = 0.0
    v_m_s: float = 0.0
    coil_a: float = 0.0
    ring_a: float = 0.0
    closed: bool = False
    #: Let go: the switch opens where the coil's current next passes zero.
    opening: bool = False
    #: Since the switch closed, s: the voltage's own clock.
    since_s: float = 0.0
    #: How long the voltage takes to come up, s; 0 for at once.
    ramp_s: float = 0.0
    #: The voltage's phase as the switch closed, radians.
    phase_rad: float = 0.0
    supplied_j: float = 0.0
    coil_heat_j: float = 0.0
    ring_heat_j: float = 0.0
    #: Lost to the ring's rub on the core.
    rubbed_j: float = 0.0
    #: Lost as the ring lands on the coil.
    landed_j: float = 0.0
    #: The coil's field energy left as the switch opens, lost in the contact.
    switched_j: float = 0.0


def close(state: State, ramp_s: float = 0.0, phase_deg: float = SWITCH_PHASE_DEG) -> State:
    """The switch closes now; the voltage comes up over ``ramp_s``."""
    if ramp_s < 0:
        raise ValueError("the voltage comes up over no time or more")
    return replace(state, closed=True, opening=False, since_s=0.0, ramp_s=ramp_s, phase_rad=math.radians(phase_deg))


def let_go(state: State) -> State:
    """The button let go: the switch opens at the coil current's next zero."""
    return replace(state, opening=state.closed)


def voltage_v(coil: Coil, state: State, since_s: float) -> float:
    """The mains through the switch, ``since_s`` after it closed: ``√2·U·sin(ωt + θ)``,
    turned up over the ramp."""
    if not state.closed:
        return 0.0
    up = 1.0 if state.ramp_s == 0 or since_s >= state.ramp_s else since_s / state.ramp_s
    return up * math.sqrt(2) * coil.voltage_v * math.sin(2 * math.pi * coil.frequency_hz * since_s + state.phase_rad)


def _rates(coil: Coil, ring: Ring, state: State, clamped: bool, t: float, y: tuple[float, ...]) -> tuple[float, ...]:
    """``(z, v, i₁, i₂, supplied, coil heat, ring heat, rubbed)`` → their rates."""
    z, v, i1, i2 = y[0], y[1], y[2], y[3]
    r2 = resistance_ohm(ring)
    m = mutual_h(coil, ring, z)
    dm = -m / coil.reach_m
    u = voltage_v(coil, state, t)
    if ring.slit:
        di1 = (u - coil.resistance_ohm * i1) / coil.inductance_h if state.closed else 0.0
        di2 = 0.0
    elif state.closed:
        l1, l2 = coil.inductance_h, self_inductance_h(ring)
        a = u - coil.resistance_ohm * i1 - dm * v * i2
        b = -r2 * i2 - dm * v * i1
        det = l1 * l2 - m * m
        di1 = (l2 * a - m * b) / det
        di2 = (l1 * b - m * a) / det
    else:
        di1 = 0.0
        di2 = -r2 * i2 / self_inductance_h(ring)
    mass = mass_kg(ring)
    rub = RUB * G * v / math.sqrt(v * v + RESISTANCE_FADE_M_S**2)
    accel = i1 * i2 * dm / mass - G - rub
    # Resting on the coil's top while the push is less than the weight.
    if clamped or (z <= 0 and v <= 0 and accel <= 0):
        dz = dv = 0.0
    else:
        dz, dv = v, accel
    return (dz, dv, di1, di2, u * i1, coil.resistance_ohm * i1 * i1, r2 * i2 * i2, mass * rub * dz)


def advance(coil: Coil, ring: Ring, state: State, clamped: bool = False) -> State:
    """One step of :data:`STEP_S`: Runge–Kutta over both circuits and the
    ring; then a landing on the coil, and the switch opening at a zero of the
    coil's current."""
    h = STEP_S
    t = state.since_s
    y = (
        state.z_m,
        state.v_m_s,
        state.coil_a,
        state.ring_a,
        state.supplied_j,
        state.coil_heat_j,
        state.ring_heat_j,
        state.rubbed_j,
    )
    k1 = _rates(coil, ring, state, clamped, t, y)
    k2 = _rates(coil, ring, state, clamped, t + h / 2, tuple(y[i] + h / 2 * k1[i] for i in range(8)))
    k3 = _rates(coil, ring, state, clamped, t + h / 2, tuple(y[i] + h / 2 * k2[i] for i in range(8)))
    k4 = _rates(coil, ring, state, clamped, t + h, tuple(y[i] + h * k3[i] for i in range(8)))
    n = tuple(y[i] + h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]) for i in range(8))
    z, v, i1, i2 = n[0], n[1], n[2], n[3]
    landed, switched, closed, opening = state.landed_j, state.switched_j, state.closed, state.opening
    if z < 0:
        # Down on the coil's top: it stops there.
        landed += mass_kg(ring) * (v * v / 2 + G * z)
        z, v = 0.0, 0.0
    if closed and opening and state.coil_a * i1 <= 0:
        # The coil's current has passed zero: the switch opens. The ring's flux
        # M·i₁ + L₂·i₂ cannot jump, so its current takes over the coil's share.
        if ring.slit:
            switched += coil.inductance_h * i1 * i1 / 2
        else:
            m, l2 = mutual_h(coil, ring, z), self_inductance_h(ring)
            switched += i1 * i1 * (coil.inductance_h - m * m / l2) / 2
            i2 += m * i1 / l2
        i1, closed, opening = 0.0, False, False
    return replace(
        state,
        z_m=z,
        v_m_s=v,
        coil_a=i1,
        ring_a=i2,
        closed=closed,
        opening=opening,
        since_s=t + h,
        supplied_j=n[4],
        coil_heat_j=n[5],
        ring_heat_j=n[6],
        rubbed_j=n[7],
        landed_j=landed,
        switched_j=switched,
    )


def force_n(coil: Coil, ring: Ring, state: State) -> float:
    """``F = i₁·i₂·M'(z)``, up."""
    return state.coil_a * state.ring_a * -mutual_h(coil, ring, state.z_m) / coil.reach_m


def field_j(coil: Coil, ring: Ring, state: State) -> float:
    """``½·L₁·i₁² + M·i₁·i₂ + ½·L₂·i₂²``: the energy in both circuits' field."""
    i1, i2 = state.coil_a, state.ring_a
    return (
        coil.inductance_h * i1 * i1 / 2
        + mutual_h(coil, ring, state.z_m) * i1 * i2
        + self_inductance_h(ring) * i2 * i2 / 2
    )


def mechanical_j(ring: Ring, state: State) -> float:
    return mass_kg(ring) * (state.v_m_s**2 / 2 + G * state.z_m)


@dataclass(frozen=True)
class EnergyAccount:
    supplied_j: float
    coil_heat_j: float
    ring_heat_j: float
    rubbed_j: float
    landed_j: float
    switched_j: float
    #: The field's and the ring's motion's energy, end minus start.
    field_change_j: float
    mechanical_change_j: float
    #: The mains' energy less everything above: the step's own error.
    unaccounted_j: float


@dataclass(frozen=True)
class RingRun:
    t_s: tuple[float, ...]
    z_m: tuple[float, ...]
    coil_a: tuple[float, ...]
    ring_a: tuple[float, ...]
    force_n: tuple[float, ...]
    #: The highest the ring came, from every step, not only the samples.
    peak_m: float
    peak_at_s: float
    energy: EnergyAccount


def run(
    coil: Coil,
    ring: Ring,
    duration_s: float,
    press_s: float | None = PRESS_S,
    ramp_s: float = 0.0,
    phase_deg: float = SWITCH_PHASE_DEG,
    clamped_at_m: float | None = None,
) -> RingRun:
    """The switch closed at the start with the ring on the coil (or held at
    ``clamped_at_m``), let go after ``press_s`` (``None``: held)."""
    if not 0 < duration_s <= MAX_DURATION_S:
        raise ValueError(f"a run lasts between 0 and {MAX_DURATION_S:g} s")
    if press_s is not None and press_s < 0:
        raise ValueError("a press lasts no time or more")
    if clamped_at_m is not None and clamped_at_m < 0:
        raise ValueError("the ring is held on the coil or above it")
    clamped = clamped_at_m is not None
    state = close(State(z_m=clamped_at_m or 0.0), ramp_s, phase_deg)
    start_field, start_mech = field_j(coil, ring, state), mechanical_j(ring, state)
    out: dict[str, list[float]] = {k: [] for k in ("t", "z", "i1", "i2", "f")}
    peak, peak_at = state.z_m, 0.0
    steps = round(duration_s / STEP_S)
    for n in range(steps + 1):
        now = n * STEP_S
        if n % SAMPLE_EVERY == 0:
            out["t"].append(now)
            out["z"].append(state.z_m)
            out["i1"].append(state.coil_a)
            out["i2"].append(state.ring_a)
            out["f"].append(force_n(coil, ring, state))
        if n == steps:
            break
        if press_s is not None and now >= press_s and state.closed and not state.opening:
            state = let_go(state)
        state = advance(coil, ring, state, clamped)
        if state.z_m > peak:
            peak, peak_at = state.z_m, now + STEP_S
    field = field_j(coil, ring, state) - start_field
    mech = mechanical_j(ring, state) - start_mech
    spent = state.coil_heat_j + state.ring_heat_j + state.rubbed_j + state.landed_j + state.switched_j
    return RingRun(
        t_s=tuple(out["t"]),
        z_m=tuple(out["z"]),
        coil_a=tuple(out["i1"]),
        ring_a=tuple(out["i2"]),
        force_n=tuple(out["f"]),
        peak_m=peak,
        peak_at_s=peak_at,
        energy=EnergyAccount(
            supplied_j=state.supplied_j,
            coil_heat_j=state.coil_heat_j,
            ring_heat_j=state.ring_heat_j,
            rubbed_j=state.rubbed_j,
            landed_j=state.landed_j,
            switched_j=state.switched_j,
            field_change_j=field,
            mechanical_change_j=mech,
            unaccounted_j=state.supplied_j - spent - field - mech,
        ),
    )


def launch_height_m(coil: Coil, ring: Ring, phase_deg: float = SWITCH_PHASE_DEG) -> float:
    """How high a press throws the ring: stepped until the switch is open and
    the ring on its way down, or back on the coil, or never off it."""
    state = close(State(), 0.0, phase_deg)
    peak, n = 0.0, 0
    while n * STEP_S < MAX_DURATION_S:
        if n * STEP_S >= PRESS_S and state.closed and not state.opening:
            state = let_go(state)
        state = advance(coil, ring, state)
        n += 1
        peak = max(peak, state.z_m)
        if not state.closed and state.v_m_s <= 0 and (state.z_m < peak or state.z_m == 0):
            break
    return peak


@dataclass(frozen=True)
class RingFigures:
    mass_kg: float
    self_inductance_h: float
    #: ``None`` for a slit ring: no current goes round.
    resistance_ohm: float | None
    lag_deg: float | None
    #: ``L₂/R``, s.
    time_constant_s: float | None
    #: The coil's and the ring's rms currents, and the average push over the
    #: ring's weight, with the ring held on the coil's top.
    coil_a: float
    ring_a: float
    push_per_weight: float
    float_height_m: float | None
    launch_height_m: float


def figures(coil: Coil, ring: Ring) -> RingFigures:
    at_top = steady(coil, ring, 0.0)
    weight = mass_kg(ring) * G
    r2 = None if ring.slit else resistance_ohm(ring)
    return RingFigures(
        mass_kg=mass_kg(ring),
        self_inductance_h=self_inductance_h(ring),
        resistance_ohm=r2,
        lag_deg=lag_deg(coil, ring),
        time_constant_s=None if r2 is None else self_inductance_h(ring) / r2,
        coil_a=at_top.coil_a,
        ring_a=at_top.ring_a,
        push_per_weight=at_top.force_n / weight,
        float_height_m=float_height_m(coil, ring),
        launch_height_m=launch_height_m(coil, ring),
    )
