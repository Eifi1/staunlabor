"""The water rocket: a plastic bottle with some water in it, pumped up and let
go, shoots up; the most water does not fly the highest.

The exhibit, a classroom classic: a 1.5-litre PET bottle with fins and a nose
stands upside down on a launcher. Some water goes in through the neck, a
bicycle pump adds air until the gauge reads 4 bar over the outside air's
pressure, and a pull on the release lets it go: the water shoots out of the
neck and the rocket climbs tens of metres in a hiss. With no water only air
rushes out, in a moment, and it does not climb far; nearly full, the air's
push is spent before the water is out, and it barely lifts. The rule of thumb
is a third of the bottle.

**Three phases**, each a system of ordinary differential equations, stepped by
classical Runge–Kutta (:data:`STEP_S` while it pushes, :data:`COAST_STEP_S`
after), a phase's end placed within its step by halving the step
(:data:`CUT_HALVINGS` times):

1. *The water.* The air in the bottle presses the water out through the neck.
   Bernoulli's equation between the water's surface and the jet gives the
   jet's speed, ``u = √(2(p − p_a)/ρ)`` (the water's own speed in the bottle
   left out); the jet carries ``ρ·A·u`` kilograms a second away at ``u``, a
   thrust of ``ρ·A·u² = 2·A·(p − p_a)``. The air expands as the water leaves,
   too fast to take heat from the bottle: adiabatically, ``p·V^γ`` constant,
   so the pressure, the jet and the thrust fall together. With gravity and
   the air's drag ``½·ρ_air·C_d·A_r·v·|v|``::

       dV/dt = A·u,   dy/dt = v,   m·dv/dt = ρ·A·u² − m·g − ½·ρ_air·C_d·A_r·v·|v|

   with ``m = m_dry + m_air + ρ·(V_b − V)``, the air's volume ``V`` growing
   from ``V₀`` to the bottle's ``V_b``. Until the thrust beats the weight the
   rocket stands on the launcher. The phase ends when the water is out, or
   when the air has expanded to the outside pressure first (a bottle filled
   past ``1 − (p_a/p₀)^{1/γ}``, :func:`most_fill`), the rest of the water
   carried up as ballast.
2. *The air pulse.* The air left in the bottle, still above the outside
   pressure, rushes out through the neck, expanding adiabatically in the
   bottle as it goes. While its pressure is more than ``((γ+1)/2)^{γ/(γ−1)}``,
   1.89 times the outside's, the flow is choked: it leaves at the speed of
   sound in the neck, ``ṁ = A·ρ*·c*``, pushing ``ṁ·c* + (p* − p_a)·A``; below
   that it leaves at the outside pressure, at the speed the gas form of
   Bernoulli's equation gives, pushing ``ṁ·u_e``. :func:`apogee_m` and
   :func:`best_fill` can leave the pulse out (``pulse=False``): the air then
   leaves as the water runs out, pushing nothing, as the textbook models have it.
3. *The coast*, up to the highest point and back down, gravity and drag only,
   the drag the same both ways.

**Tsiolkovsky's limit.** Without gravity and drag each gram of water leaving
at ``u`` adds ``u·dm/m`` to the speed: ``Δv = ∫ u·dm/m``, the rocket equation
``Δv = u·ln(m₀/m₁)`` for a jet whose speed falls as the air expands
(:func:`ideal_dv_m_s`, the same steps with ``g`` and the drag set to naught).
The first jet's speed bounds it from above, the last one's from below.

**What it leaves out.** The water's own speed in the bottle (it would make
the jet a fifth of a percent faster from the neck of a 9-cm bottle,
``(r/R)⁴/2``; the neck is held to a third of the bottle's width, under one
percent). The water's inertia and
the rocket's acceleration pressing on it, the "apparent gravity" of a bottle
accelerating at tens of g: Gommes (2010) shows both are large and mostly
cancel. Air and water leaving mixed at the end: the model lets all the water
out before the air; the mixing costs thrust, while what else is left out here
adds some: with the pulse the model comes within 4 % of three of Fischer et
al.'s four measured heights and 11 % short of the fourth, without it 10–24 %
short of all four. The water vapour
condensing as the air cools (the fog in the bottle), which adds a little
thrust. The launcher's
tube and seal, the bottle stretching under the pressure, the air's pressure
and density changing over a few tens of metres, wind, a tilt and a parachute:
the rocket flies straight up and falls straight back.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass, replace
from typing import Literal

from staunlabor.domain.experiments.constants import G

#: The outside air's pressure, Pa: the standard atmosphere.
AIR_PA = 101325.0
#: Water's density, kg/m³.
WATER_KG_M3 = 1000.0
#: The outside air's density, kg/m³, at 20 °C and sea level: the drag's.
AIR_KG_M3 = 1.2
#: Dry air's ratio of heat capacities, ``γ``.
GAMMA = 1.4
#: Dry air's specific gas constant, J/(kg·K).
AIR_J_KG_K = 287.05
#: The air pumped in, K: as warm as the room, 20 °C.
ROOM_K = 293.15

#: The step while the rocket pushes, s: a thousand steps for half a bottle of
#: water, seventy for a twentieth.
STEP_S = 1e-4
#: The step on the way up and down, s: the speed changes over seconds.
COAST_STEP_S = 5e-3
#: Halvings of a step that place a phase's end within it: to a part in 10¹⁸ of
#: the step.
CUT_HALVINGS = 60
#: Samples a run returns per second.
SAMPLES_PER_S = 50
#: The longest run, s.
MAX_DURATION_S = 60.0
#: The most water a bottle is filled with, as a share of it: a little air must
#: stay to press it out.
MOST_FILL = 0.95
#: The search for the best fill: first every this much, then halved down to
#: :data:`BEST_WIDTH`.
BEST_GRID = 0.05
BEST_WIDTH = 1e-4

#: The pressure in the bottle over the outside's above which the air's flow
#: out of the neck is choked: ``((γ+1)/2)^{γ/(γ−1)}``, 1.893 for air.
CHOKED_RATIO = ((GAMMA + 1) / 2) ** (GAMMA / (GAMMA - 1))

Phase = Literal["water", "air", "rise", "fall", "landed"]


@dataclass(frozen=True)
class Rocket:
    """The bottle and how it is filled."""

    #: The bottle's volume, m³.
    volume_m3: float = 0.0015
    #: The share of the bottle filled with water.
    fill: float = 0.5
    #: The air pumped in, Pa over the outside's (what a pump's gauge reads).
    gauge_pa: float = 4e5
    #: The neck's opening, m: the jet's diameter.
    nozzle_m: float = 0.022
    #: The empty rocket: the bottle, its fins and its nose, kg.
    dry_kg: float = 0.1
    #: The bottle's diameter, m: the drag's area.
    diameter_m: float = 0.09
    #: The drag coefficient ``C_d``.
    drag: float = 0.5
    #: ``n`` in ``p·V^n`` constant as the air in the bottle expands: dry
    #: air's ``γ`` without heat from the bottle (adiabatic), down to 1 with
    #: the bottle keeping it warm (isothermal); moist air's condensing fog
    #: lies between.
    exponent: float = GAMMA

    def __post_init__(self) -> None:
        if not 2.5e-4 <= self.volume_m3 <= 5e-3:
            raise ValueError("a bottle holds between a quarter of a litre and 5 litres")
        if not 0 <= self.fill <= MOST_FILL:
            raise ValueError(f"a bottle is filled with no water up to {MOST_FILL:g} of it")
        if not 0 < self.gauge_pa <= 1e6:
            raise ValueError("the bottle is pumped above the outside pressure, by at most 10 bar")
        if not 0.03 <= self.diameter_m <= 0.3:
            raise ValueError("a bottle is between 3 and 30 cm wide")
        if not 0.002 <= self.nozzle_m <= self.diameter_m / 3:
            raise ValueError("the neck is at least 2 mm wide and at most a third of the bottle's width")
        if not 0.01 <= self.dry_kg <= 2:
            raise ValueError("the empty rocket weighs between 10 g and 2 kg")
        if not 0 <= self.drag <= 2:
            raise ValueError("a drag coefficient lies between naught and 2")
        if not 1 <= self.exponent <= GAMMA:
            raise ValueError("the air expands between isothermally, 1, and adiabatically, 1.4")


def start_pa(rocket: Rocket) -> float:
    """The air's pressure in the bottle at launch, absolute: ``p₀``."""
    return AIR_PA + rocket.gauge_pa


def air_start_m3(rocket: Rocket) -> float:
    """``V₀``: the bottle's volume the water leaves to the air."""
    return rocket.volume_m3 * (1 - rocket.fill)


def air_start_kg(rocket: Rocket) -> float:
    """The air pumped in: ``p₀·V₀/(R·T)``, as warm as the room."""
    return start_pa(rocket) * air_start_m3(rocket) / (AIR_J_KG_K * ROOM_K)


def nozzle_m2(rocket: Rocket) -> float:
    return math.pi * rocket.nozzle_m**2 / 4


def body_m2(rocket: Rocket) -> float:
    return math.pi * rocket.diameter_m**2 / 4


def pressure_pa(rocket: Rocket, air_m3: float, air_kg: float) -> float:
    """The air's pressure in the bottle, absolute: adiabatic from the start,
    ``p₀·(ρ/ρ₀)^γ`` with its density ``ρ = m/V`` against ``ρ₀ = m₀/V₀``; in
    the water phase ``m = m₀`` and this is ``p₀·(V₀/V)^γ``."""
    ratio = air_kg * air_start_m3(rocket) / (air_start_kg(rocket) * air_m3)
    return start_pa(rocket) * ratio**rocket.exponent


def jet_speed_m_s(pressure: float) -> float:
    """Bernoulli's ``u = √(2(p − p_a)/ρ)``: the water's speed out of the neck
    under the absolute pressure ``pressure``; none once it is the outside's."""
    return math.sqrt(2 * (pressure - AIR_PA) / WATER_KG_M3) if pressure > AIR_PA else 0.0


def most_fill(rocket: Rocket) -> float:
    """``1 − (p_a/p₀)^{1/γ}``: the most water the air can press out before it
    has expanded to the outside pressure."""
    return 1 - (AIR_PA / start_pa(rocket)) ** (1 / rocket.exponent)


def drains(rocket: Rocket) -> bool:
    """Whether the air presses all of the water out, still above the outside pressure."""
    return rocket.fill < most_fill(rocket)


def water_stop_m3(rocket: Rocket) -> float:
    """Where the water phase ends: the air fills the bottle, or it has expanded
    to the outside pressure first, ``V₀·(p₀/p_a)^{1/γ}``."""
    spent = air_start_m3(rocket) * (start_pa(rocket) / AIR_PA) ** (1 / rocket.exponent)
    return min(rocket.volume_m3, spent)


def air_end_kg(rocket: Rocket) -> float:
    """The air left in the bottle once it is at the outside pressure: what the
    pulse leaves behind, ``m₀·(V_b/V₀)·(p_a/p₀)^{1/γ}``, or all of it where
    the air never got past the water."""
    if not drains(rocket):
        return air_start_kg(rocket)
    spent = (AIR_PA / start_pa(rocket)) ** (1 / rocket.exponent)
    return air_start_kg(rocket) * rocket.volume_m3 / air_start_m3(rocket) * spent


def air_out(rocket: Rocket, air_kg: float) -> tuple[float, float]:
    """The air pulse with ``air_kg`` left in the bottle: the mass flow out of
    the neck, kg/s, and its thrust, N. Choked at the speed of sound ``c*`` in
    the neck while the pressure is over :data:`CHOKED_RATIO` times the
    outside's; below it, expanded to the outside pressure at the gas form of
    Bernoulli's speed, ``u_e² = 2γ/(γ−1)·(p/ρ − p_a/ρ_e)``."""
    rho = air_kg / rocket.volume_m3
    p = pressure_pa(rocket, rocket.volume_m3, air_kg)
    if p <= AIR_PA:
        return 0.0, 0.0
    a = nozzle_m2(rocket)
    if p >= CHOKED_RATIO * AIR_PA:
        p_star = p * (2 / (GAMMA + 1)) ** (GAMMA / (GAMMA - 1))
        rho_star = rho * (2 / (GAMMA + 1)) ** (1 / (GAMMA - 1))
        c_star = math.sqrt(GAMMA * p_star / rho_star)
        flow = a * rho_star * c_star
        return flow, flow * c_star + (p_star - AIR_PA) * a
    rho_e = rho * (AIR_PA / p) ** (1 / GAMMA)
    u_e = math.sqrt(2 * GAMMA / (GAMMA - 1) * (p / rho - AIR_PA / rho_e))
    flow = a * rho_e * u_e
    return flow, flow * u_e


def drag_n(rocket: Rocket, v_m_s: float) -> float:
    """``½·ρ_air·C_d·A_r·v·|v|``, against the motion."""
    return 0.5 * AIR_KG_M3 * rocket.drag * body_m2(rocket) * v_m_s * abs(v_m_s)


@dataclass(frozen=True)
class Flight:
    """The rocket between two steps."""

    t_s: float
    phase: Phase
    #: The air's volume in the bottle, m³; the water fills the rest.
    air_m3: float
    #: The air's mass in the bottle, kg.
    air_kg: float
    y_m: float
    v_m_s: float


def water_kg(rocket: Rocket, flight: Flight) -> float:
    return WATER_KG_M3 * max(0.0, rocket.volume_m3 - flight.air_m3)


def mass_kg(rocket: Rocket, flight: Flight) -> float:
    return rocket.dry_kg + flight.air_kg + water_kg(rocket, flight)


def launch(rocket: Rocket, pulse: bool = True) -> Flight:
    """The rocket on the launcher, pumped up: the water phase, or with no
    water the air pulse (or nothing at all, without it)."""
    if rocket.fill > 0:
        phase: Phase = "water"
    else:
        phase = "air" if pulse else "rise"
    kg = air_start_kg(rocket) if phase != "rise" else air_end_kg(rocket)
    return Flight(0.0, phase, air_start_m3(rocket), kg, 0.0, 0.0)


State = tuple[float, ...]
Rates = Callable[[State], State]


def _rk4(rates: Rates, x: State, h: float) -> State:
    k1 = rates(x)
    k2 = rates(tuple(a + h / 2 * k for a, k in zip(x, k1, strict=True)))
    k3 = rates(tuple(a + h / 2 * k for a, k in zip(x, k2, strict=True)))
    k4 = rates(tuple(a + h * k for a, k in zip(x, k3, strict=True)))
    return tuple(a + h / 6 * (p + 2 * q + 2 * r + s) for a, p, q, r, s in zip(x, k1, k2, k3, k4, strict=True))


def _cut(rates: Rates, x: State, h: float, past: Callable[[State], bool]) -> float:
    """The length within the step ``h`` at which the phase ends: the shortest
    step found past it, the bracket halved :data:`CUT_HALVINGS` times."""
    lo, hi = 0.0, h
    for _ in range(CUT_HALVINGS):
        mid = (lo + hi) / 2
        if past(_rk4(rates, x, mid)):
            hi = mid
        else:
            lo = mid
    return hi


def _on_pad(y: float, v: float, a: float) -> float:
    """The launcher holds the rocket up until the thrust beats its weight."""
    return 0.0 if y <= 0 and v <= 0 and a < 0 else a


def _water_rates(rocket: Rocket, free: bool) -> Rates:
    """``(dV/dt, dy/dt, dv/dt)`` while the water is pressed out; ``free``
    without gravity and drag, Tsiolkovsky's rocket. The pressure is
    :func:`pressure_pa`'s, its constants taken once: the rates are called
    some ten thousand times a launch."""
    area = nozzle_m2(rocket)
    m_air = air_start_kg(rocket)
    p0, v0 = start_pa(rocket), air_start_m3(rocket)

    def rates(x: State) -> State:
        volume, y, v = x
        u = jet_speed_m_s(p0 * (m_air * v0 / (m_air * volume)) ** rocket.exponent)
        m = rocket.dry_kg + m_air + WATER_KG_M3 * (rocket.volume_m3 - volume)
        push = WATER_KG_M3 * area * u * u
        if free:
            return area * u, v, push / m
        return area * u, v, _on_pad(y, v, (push - drag_n(rocket, v)) / m - G)

    return rates


def _air_rates(rocket: Rocket) -> Rates:
    """``(dm/dt, dy/dt, dv/dt)`` while the air rushes out."""

    def rates(x: State) -> State:
        air, y, v = x
        flow, push = air_out(rocket, air)
        return -flow, v, _on_pad(y, v, (push - drag_n(rocket, v)) / (rocket.dry_kg + air) - G)

    return rates


def _coast_rates(rocket: Rocket, mass: float) -> Rates:
    """``(dy/dt, dv/dt)`` with nothing pushing."""

    def rates(x: State) -> State:
        _, v = x
        return v, -G - drag_n(rocket, v) / mass

    return rates


def _grounded(y: float, v: float) -> tuple[float, float]:
    """A pushed rocket that fell back stands on the launcher again."""
    return (0.0, max(0.0, v)) if y < 0 else (y, v)


def _pushing(rocket: Rocket, flight: Flight, pulse: bool) -> Flight:
    """One step of the water or the air pulse, cut at the phase's end."""
    water = flight.phase == "water"
    if water:
        rates, x, stop = _water_rates(rocket, False), (flight.air_m3, flight.y_m, flight.v_m_s), water_stop_m3(rocket)
        past: Callable[[State], bool] = lambda s: s[0] >= stop  # noqa: E731
    else:
        rates, x, stop = _air_rates(rocket), (flight.air_kg, flight.y_m, flight.v_m_s), air_end_kg(rocket)
        past = lambda s: s[0] <= stop  # noqa: E731
    after = _rk4(rates, x, STEP_S)
    if not past(after):
        y, v = _grounded(after[1], after[2])
        if water:
            return replace(flight, t_s=flight.t_s + STEP_S, air_m3=after[0], y_m=y, v_m_s=v)
        return replace(flight, t_s=flight.t_s + STEP_S, air_kg=after[0], y_m=y, v_m_s=v)
    h = _cut(rates, x, STEP_S, past)
    after = _rk4(rates, x, h)
    y, v = _grounded(after[1], after[2])
    if not water:
        return Flight(flight.t_s + h, "rise", rocket.volume_m3, stop, y, v)
    if drains(rocket) and pulse:
        return Flight(flight.t_s + h, "air", stop, flight.air_kg, y, v)
    # The air at the outside pressure, or let out without a push.
    return Flight(flight.t_s + h, "rise", stop, air_end_kg(rocket), y, v)


def _coasting(rocket: Rocket, flight: Flight) -> Flight:
    """One step up or down, cut at the highest point and at the ground."""
    rising = flight.phase == "rise"
    if rising and flight.v_m_s <= 0:
        return replace(flight, phase="fall")
    if not rising and flight.y_m <= 0:
        return replace(flight, phase="landed", y_m=0.0)
    rates, x = _coast_rates(rocket, mass_kg(rocket, flight)), (flight.y_m, flight.v_m_s)
    past: Callable[[State], bool] = (lambda s: s[1] <= 0) if rising else (lambda s: s[0] <= 0)
    after = _rk4(rates, x, COAST_STEP_S)
    if not past(after):
        return replace(flight, t_s=flight.t_s + COAST_STEP_S, y_m=after[0], v_m_s=after[1])
    h = _cut(rates, x, COAST_STEP_S, past)
    after = _rk4(rates, x, h)
    if rising:
        return replace(flight, t_s=flight.t_s + h, phase="fall", y_m=after[0], v_m_s=0.0)
    return replace(flight, t_s=flight.t_s + h, phase="landed", y_m=0.0, v_m_s=after[1])


def step(rocket: Rocket, flight: Flight, pulse: bool = True) -> Flight:
    """The rocket one step later: :data:`STEP_S` while it pushes,
    :data:`COAST_STEP_S` after, a step cut short where its phase ends (the
    water out, the air at the outside pressure, the highest point, the
    ground). A landed rocket stays."""
    if flight.phase in ("water", "air"):
        return _pushing(rocket, flight, pulse)
    if flight.phase in ("rise", "fall"):
        return _coasting(rocket, flight)
    return flight


def advance(rocket: Rocket, flight: Flight, to_s: float, pulse: bool = True) -> Flight:
    """The page's clock: the steps that end by ``to_s``, as :func:`step` takes
    them from the launch, so a frame of any length lands on the same states."""
    while flight.phase != "landed":
        after = step(rocket, flight, pulse)
        if after.t_s > to_s + 1e-12:
            break
        flight = after
    return flight


def apogee_m(rocket: Rocket, pulse: bool = True) -> float:
    """The highest the rocket climbs."""
    flight = launch(rocket, pulse)
    while flight.phase not in ("fall", "landed"):
        flight = step(rocket, flight, pulse)
    return flight.y_m


def ideal_dv_m_s(rocket: Rocket) -> float:
    """The speed the water alone gives without gravity and drag: the water
    phase's own steps, Tsiolkovsky's ``Δv = ∫ u·dm/m``."""
    if rocket.fill == 0:
        return 0.0
    rates, stop = _water_rates(rocket, True), water_stop_m3(rocket)
    x: State = (air_start_m3(rocket), 0.0, 0.0)
    while True:
        after = _rk4(rates, x, STEP_S)
        if after[0] >= stop:
            return _rk4(rates, x, _cut(rates, x, STEP_S, lambda s: s[0] >= stop))[2]
        x = after


def best_fill(rocket: Rocket, pulse: bool = True) -> tuple[float, float]:
    """The fill that flies highest at this pressure, and its height: every
    :data:`BEST_GRID` of the bottle, then the best one's neighbours closed in
    by the golden section to :data:`BEST_WIDTH`."""

    def height(fill: float) -> float:
        return apogee_m(replace(rocket, fill=fill), pulse)

    grid = [min(MOST_FILL, k * BEST_GRID) for k in range(round(MOST_FILL / BEST_GRID) + 1)]
    heights = [height(f) for f in grid]
    k = max(range(len(grid)), key=lambda i: heights[i])
    lo, hi = grid[max(0, k - 1)], grid[min(len(grid) - 1, k + 1)]
    ratio = (math.sqrt(5) - 1) / 2
    a, b = hi - ratio * (hi - lo), lo + ratio * (hi - lo)
    ha, hb = height(a), height(b)
    while hi - lo > BEST_WIDTH:
        if ha > hb:
            hi, b, hb = b, a, ha
            a = hi - ratio * (hi - lo)
            ha = height(a)
        else:
            lo, a, ha = a, b, hb
            b = lo + ratio * (hi - lo)
            hb = height(b)
    fill = (lo + hi) / 2
    return fill, height(fill)


@dataclass(frozen=True)
class RocketRun:
    """A launch sampled :data:`SAMPLES_PER_S` times a second as the page's
    clock steps it (:func:`advance`), to the landing."""

    t_s: tuple[float, ...]
    y_m: tuple[float, ...]
    v_m_s: tuple[float, ...]
    water_kg: tuple[float, ...]
    #: The air's pressure in the bottle over the outside's, Pa.
    gauge_pa: tuple[float, ...]


def run(rocket: Rocket, pulse: bool = True) -> RocketRun:
    flight = launch(rocket, pulse)
    times: list[float] = []
    heights: list[float] = []
    speeds: list[float] = []
    waters: list[float] = []
    gauges: list[float] = []
    k = 0
    while True:
        at = k / SAMPLES_PER_S
        flight = advance(rocket, flight, at, pulse)
        times.append(at)
        heights.append(flight.y_m)
        speeds.append(flight.v_m_s)
        waters.append(water_kg(rocket, flight))
        gauges.append(pressure_pa(rocket, flight.air_m3, flight.air_kg) - AIR_PA)
        if flight.phase == "landed" or at >= MAX_DURATION_S:
            break
        k += 1
    return RocketRun(tuple(times), tuple(heights), tuple(speeds), tuple(waters), tuple(gauges))


@dataclass(frozen=True)
class RocketFigures:
    #: The air pumped in, kg, and the water, kg.
    air_kg: float
    water_kg: float
    #: The first jet's speed and its thrust, ``2·A·(p₀ − p_a)``.
    jet_m_s: float
    thrust_n: float
    #: The rocket's first acceleration on the launcher, m/s² (``None`` where
    #: the thrust does not beat the weight).
    launch_m_s2: float | None
    #: ``1 − (p_a/p₀)^{1/γ}``, and whether this fill lies below it.
    most_fill: float
    drains: bool
    #: How long the water pushes, the jet's speed at its end (naught where
    #: the air's pressure is spent first) and the water carried up.
    burn_s: float
    jet_end_m_s: float
    water_left_kg: float
    #: The speed and height as the water is out.
    burnout_m_s: float
    burnout_m: float
    #: How long the air pulse pushes (naught without one), and the speed and
    #: height once nothing pushes any more.
    pulse_s: float
    top_m_s: float
    top_m: float
    #: The water alone without gravity and drag, ``∫ u·dm/m``, and
    #: Tsiolkovsky's ``u·ln(m₀/m₁)`` with the first jet's speed and the last's.
    ideal_dv_m_s: float
    rocket_first_m_s: float
    rocket_last_m_s: float
    #: The highest point, when, the landing and its speed.
    apogee_m: float
    apogee_s: float
    flight_s: float
    landing_m_s: float
    #: The highest point with the air pulse left out.
    apogee_bare_m: float


def jets_m_s(rocket: Rocket) -> tuple[float, float]:
    """The jet's speed as the water starts to leave and as the last of it
    leaves (naught where the air is spent first); none without water."""
    if rocket.fill == 0:
        return 0.0, 0.0
    end = pressure_pa(rocket, water_stop_m3(rocket), air_start_kg(rocket))
    return jet_speed_m_s(start_pa(rocket)), jet_speed_m_s(end)


def tsiolkovsky_m_s(rocket: Rocket) -> tuple[float, float]:
    """Tsiolkovsky's ``u·ln(m₀/m₁)`` for the water, with the first jet's speed
    and with the last one's: :func:`ideal_dv_m_s` lies between."""
    m_air = air_start_kg(rocket)
    m0 = rocket.dry_kg + m_air + WATER_KG_M3 * rocket.volume_m3 * rocket.fill
    m1 = rocket.dry_kg + m_air + WATER_KG_M3 * (rocket.volume_m3 - water_stop_m3(rocket))
    first, last = jets_m_s(rocket)
    return first * math.log(m0 / m1), last * math.log(m0 / m1)


def figures(rocket: Rocket) -> RocketFigures:
    m_air = air_start_kg(rocket)
    m0 = rocket.dry_kg + m_air + WATER_KG_M3 * rocket.volume_m3 * rocket.fill
    u0, u1 = jets_m_s(rocket)
    thrust = WATER_KG_M3 * nozzle_m2(rocket) * u0 * u0
    first = thrust / m0 - G
    bound_first, bound_last = tsiolkovsky_m_s(rocket)
    flight = launch(rocket)
    marks: dict[str, Flight] = {}
    while flight.phase != "landed":
        after = step(rocket, flight)
        if after.phase != flight.phase:
            marks[flight.phase] = after
        flight = after
    water_out = marks.get("water", launch(rocket))
    pushed = marks.get("air", water_out)
    top = marks["rise"]
    return RocketFigures(
        air_kg=m_air,
        water_kg=WATER_KG_M3 * rocket.volume_m3 * rocket.fill,
        jet_m_s=u0,
        thrust_n=thrust,
        launch_m_s2=first if first > 0 else None,
        most_fill=most_fill(rocket),
        drains=drains(rocket),
        burn_s=water_out.t_s,
        jet_end_m_s=u1,
        water_left_kg=water_kg(rocket, water_out),
        burnout_m_s=water_out.v_m_s,
        burnout_m=water_out.y_m,
        pulse_s=pushed.t_s - water_out.t_s,
        top_m_s=pushed.v_m_s,
        top_m=pushed.y_m,
        ideal_dv_m_s=ideal_dv_m_s(rocket),
        rocket_first_m_s=bound_first,
        rocket_last_m_s=bound_last,
        apogee_m=top.y_m,
        apogee_s=top.t_s,
        flight_s=flight.t_s,
        landing_m_s=max(0.0, -flight.v_m_s),
        apogee_bare_m=apogee_m(rocket, pulse=False),
    )
