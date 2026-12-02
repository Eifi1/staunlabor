"""The Stirling engine: a flat engine on a cup of hot water turns its flywheel by itself, and on ice the other way.

The exhibit is a low-temperature Stirling engine of the desk kind: a flat
chamber between two metal plates, the lower one standing on a cup of hot
water (or on a warm hand), the upper one at the room's temperature. Inside, a
light displacer of foam moves the air up and down between the plates; a small
power piston above, a quarter of a turn behind it, drives the flywheel by a
crank. Once the plate below is warm, the flywheel turns, sometimes after a
nudge, as long as the water stays warm. Set on ice, the engine runs too, the
other way round.

**The model: Schmidt's isothermal analysis.** Two spaces of air, the one
below the displacer at the plate's temperature ``T_u``, the one above it and
the power cylinder at the room's ``T_o``; each takes its plate's temperature
at once (isothermal), and the pressure ``p`` is the same in both. The crank
angle ``θ`` moves both pistons sinusoidally: the space below is
``V_u = V_d + (V_D/2)(1 − cos θ)``, the space above
``V_o = V_d + (V_D/2)(1 + cos θ) + (V_P/2)(1 − cos(θ − φ))``, ``V_D`` and
``V_P`` the displacer's and the piston's swept volumes, ``V_d`` the dead
volume left on either side, ``φ`` the piston's lag behind the displacer. The
ideal gas law over both spaces gives ``p = MR/(V_u/T_u + V_o/T_o)``. The air
the engine holds, ``MR``, is what makes the pressure's mean over a turn the
room's: the piston is not tight, and air leaks past it until the mean inside
is the pressure outside. The mean of ``1/(d₀ + d₁ cos θ + d₂ sin θ)`` over a
turn is ``1/√(d₀² − d₁² − d₂²)``.

**The work per turn** is the loop's area in the p–V diagram, ``W = ∮ p dV``,
summed over the crank by the trapezoid rule at :data:`CYCLE_STEPS` equal
steps; for a smooth periodic integrand that is exact to the last bits. The
heat taken in below is ``∮ p dV_u`` and above ``∮ p dV_o`` (each space keeps
its temperature, so what it does as work it takes in as heat); the efficiency
is the work over the heat from the warmer plate (nought for a loop of no
area), and in this model it is Carnot's ``1 − T_cold/T_warm`` exactly: the
heat the air gives up on its way from the warm space to the cold one is
counted as coming back on its way back, as if a perfect regenerator stored
it. When the plate below is colder than the room, ``W`` of a forward turn is
negative: forwards the engine takes work, backwards it gives it, so it runs
backwards. Beside it, the ideal Stirling cycle's work between the same
volumes and temperatures, with all the air at once on one side,
``MR·(T_u − T_o)·ln(V_max/V_min)``.

**The flywheel** (the time loop): ``I·ω̇ = τ_gas(θ) − τ_R·sgn ω − b·ω`` with
``θ̇ = ω``. The gas pushes the piston against the room's air behind it,
``τ_gas = (p − p₀)·dV/dθ``; ``τ_R`` is the bearings' and the piston's dry
friction, ``b`` a brake that grows with the speed. A flywheel at rest stays
while the gas's torque is within the dry friction, and a turning one that
comes to a stop within a step stops there. Stepped by classical Runge–Kutta
at :data:`STEP_S`, the dry friction's direction held over each step. Over a turn the flywheel settles where the work per turn
pays for the friction, ``W = 2π·τ_R + b·∮ω dθ``: if it turned evenly,
``ω = (W/2π − τ_R)/b``.

**What it leaves out.** That the air takes its time to warm and cool: in a
real engine it does not keep up with a faster turn, which more than the
bearings sets how fast it runs (the brake ``b`` stands in for it), and makes
the loop thinner; a displacer that is no perfect regenerator, so a real engine
loses heat each turn and reaches a fraction of Carnot's efficiency; the
plates' own warming, so the engine on the page takes its temperatures at once
where a real one needs a minute or two on the cup; air leaking past the
piston within a turn; the connecting rods' angles (the motions are pure
sines); the flywheel's wobble.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

#: Kelvin at 0 °C.
ZERO_C = 273.15

#: The room, the engine's upper plate; the plates the page offers below it:
#: ice, a hand (skin's 33 °C, as on the page "Cold or warm?") and hot water.
ROOM_C = 20.0
ICE_C = 0.0
HAND_C = 33.0
HOT_WATER_C = 80.0

#: The room's air pressure, which is the engine's mean pressure and the
#: pressure behind its piston: one standard atmosphere.
ROOM_PA = 101_325.0

#: Steps of the crank over a turn for the work and the heats (the trapezoid
#: rule), and points of the loop the page draws: one a degree.
CYCLE_STEPS = 360

#: The flywheel's step: a millisecond, a thousand steps a second, where the
#: gas's torque changes twice a turn and the engine turns a few times a second.
STEP_S = 1e-3

#: Where the flywheel stands when the engine is set on the plate: an angle at
#: which, on hot water, the gas's torque beats the dry friction and the
#: flywheel goes on, so the exhibit starts by itself.
REST_RAD = 2.0

#: A push by hand: one turn a second, either way.
PUSH_RAD_S = 2 * math.pi

#: The plate the engine may stand on, °C: dry ice's sublimation point would be
#: −78 °C; the page goes from ice to hot water.
PLATE_MIN_C = -40.0
PLATE_MAX_C = 150.0

#: Halvings of the bracket for the plate temperatures at which it starts.
BISECTIONS = 50

#: A turn whose work is below this share of ``p₀·V_P`` has a loop of no area
#: but rounding's (a piston in step with the displacer): its efficiency is
#: nought, not one rounding error over another.
NO_LOOP = 1e-12


@dataclass(frozen=True)
class StirlingEngine:
    """The desk engine (an assumed build of the common kind): a chamber of
    10 cm, its displacer moving 8 mm, a millimetre of air left above and below
    it; a power piston of 16 mm bore and stroke a quarter turn behind; a
    flywheel of 10⁻³ kg·m² (some 200 g on a rim of 7 cm)."""

    #: The plate below, on the cup, °C.
    plate_c: float = HOT_WATER_C
    #: The plate above, the room's, °C.
    room_c: float = ROOM_C
    #: The displacer chamber's diameter.
    chamber_m: float = 0.10
    displacer_stroke_m: float = 0.008
    #: The air left above and below the displacer at either end of its stroke.
    clearance_m: float = 0.001
    #: The power piston's bore and stroke.
    bore_m: float = 0.016
    stroke_m: float = 0.016
    #: How far the piston lags behind the displacer, degrees of the crank.
    phase_deg: float = 90.0
    inertia_kg_m2: float = 1e-3
    #: τ_R: the bearings' and the piston's dry friction.
    friction_n_m: float = 5e-4
    #: b: the brake that grows with the speed, N·m per rad/s.
    damping_n_m_s: float = 3.5e-4

    def __post_init__(self) -> None:
        if not PLATE_MIN_C <= self.plate_c <= PLATE_MAX_C:
            raise ValueError("the plate below is between −40 and 150 °C")
        if not 0 <= self.room_c <= 40:
            raise ValueError("the room is between 0 and 40 °C")
        if not 0.02 <= self.chamber_m <= 0.5:
            raise ValueError("the chamber is 2 to 50 cm across")
        if not 0 < self.displacer_stroke_m <= 0.05:
            raise ValueError("the displacer moves more than nothing and at most 5 cm")
        if not 0 <= self.clearance_m <= 0.02:
            raise ValueError("the air left beside the displacer is up to 2 cm deep")
        if not 0 < self.bore_m < self.chamber_m:
            raise ValueError("the piston is narrower than the chamber")
        if not 0 < self.stroke_m <= 0.1:
            raise ValueError("the piston moves more than nothing and at most 10 cm")
        if not 0 <= self.phase_deg <= 180:
            raise ValueError("the piston lags 0 to 180° behind the displacer")
        if not 1e-6 <= self.inertia_kg_m2 <= 1:
            raise ValueError("the flywheel's moment of inertia is 10⁻⁶ to 1 kg·m²")
        if not 0 <= self.friction_n_m <= 0.1:
            raise ValueError("the dry friction is up to 0.1 N·m")
        if not 1e-7 <= self.damping_n_m_s <= 0.1:
            raise ValueError("the brake is 10⁻⁷ to 0.1 N·m·s")


def kelvin(celsius: float) -> float:
    return celsius + ZERO_C


def swept_m3(e: StirlingEngine) -> tuple[float, float]:
    """``(V_D, V_P)``: the displacer's and the piston's swept volumes."""
    return (
        math.pi / 4 * e.chamber_m**2 * e.displacer_stroke_m,
        math.pi / 4 * e.bore_m**2 * e.stroke_m,
    )


def dead_m3(e: StirlingEngine) -> float:
    """``V_d``: the air left on either side of the displacer at the end of its stroke."""
    return math.pi / 4 * e.chamber_m**2 * e.clearance_m


def volumes_m3(e: StirlingEngine, angle_rad: float) -> tuple[float, float]:
    """``(V_u, V_o)`` at the crank angle: the space below the displacer, at the
    plate's temperature, and the space above it with the power cylinder, at the
    room's. At ``θ = 0`` the displacer is down."""
    displacer, piston = swept_m3(e)
    dead = dead_m3(e)
    phase = math.radians(e.phase_deg)
    below = dead + displacer / 2 * (1 - math.cos(angle_rad))
    above = dead + displacer / 2 * (1 + math.cos(angle_rad)) + piston / 2 * (1 - math.cos(angle_rad - phase))
    return below, above


def volume_m3(e: StirlingEngine, angle_rad: float) -> float:
    below, above = volumes_m3(e, angle_rad)
    return below + above


def _reduced(e: StirlingEngine, angle_rad: float) -> float:
    """``V_u/T_u + V_o/T_o``: the gas law's denominator."""
    below, above = volumes_m3(e, angle_rad)
    return below / kelvin(e.plate_c) + above / kelvin(e.room_c)


def gas_j_k(e: StirlingEngine) -> float:
    """``MR``: the air the engine holds, such that its pressure's mean over a
    turn is the room's. ``V_u/T_u + V_o/T_o = d₀ + d₁ cos θ + d₂ sin θ``, whose
    reciprocal's mean is ``1/√(d₀² − d₁² − d₂²)``."""
    displacer, piston = swept_m3(e)
    dead = dead_m3(e)
    phase = math.radians(e.phase_deg)
    below_k, above_k = kelvin(e.plate_c), kelvin(e.room_c)
    d0 = (dead + displacer / 2) / below_k + (dead + displacer / 2 + piston / 2) / above_k
    d1 = -displacer / (2 * below_k) + displacer / (2 * above_k) - piston * math.cos(phase) / (2 * above_k)
    d2 = -piston * math.sin(phase) / (2 * above_k)
    return ROOM_PA * math.sqrt(d0 * d0 - d1 * d1 - d2 * d2)


def pressure_pa(e: StirlingEngine, angle_rad: float) -> float:
    """``p = MR/(V_u/T_u + V_o/T_o)``, the same in both spaces."""
    return gas_j_k(e) / _reduced(e, angle_rad)


def torque_n_m(e: StirlingEngine, angle_rad: float) -> float:
    """``τ_gas = (p − p₀)·dV/dθ``: the air inside against the room's behind the
    piston, through the crank; positive turns the flywheel forwards."""
    _, piston = swept_m3(e)
    lean = piston / 2 * math.sin(angle_rad - math.radians(e.phase_deg))
    return (pressure_pa(e, angle_rad) - ROOM_PA) * lean


@dataclass(frozen=True)
class Cycle:
    """One forward turn of the crank, the engine's temperatures held."""

    #: ``∮ p dV``: the loop's area, the work the air does on the piston.
    work_j: float
    #: ``∮ p dV_u`` and ``∮ p dV_o``: the heat taken in below and above (negative: given off).
    below_heat_j: float
    above_heat_j: float
    #: The work over the heat from the warmer plate; 0 when the plates are alike.
    efficiency: float
    #: ``1 − T_cold/T_warm``.
    carnot: float
    #: The ideal Stirling cycle's work, ``MR·(T_u − T_o)·ln(V_max/V_min)``.
    ideal_work_j: float
    gas_j_k: float
    min_volume_m3: float
    max_volume_m3: float
    min_pressure_pa: float
    max_pressure_pa: float


def cycle(e: StirlingEngine) -> Cycle:
    """The work and the heats of a turn, ``∫ p·(dV/dθ) dθ`` over the crank by
    the trapezoid rule at :data:`CYCLE_STEPS` steps (the integrand is periodic,
    so the rule's ends meet and every sample counts once). The pressure's
    extremes are the samples'."""
    n = CYCLE_STEPS
    h = 2 * math.pi / n
    displacer, piston = swept_m3(e)
    phase = math.radians(e.phase_deg)
    work = below_heat = 0.0
    pressures = []
    for k in range(n):
        angle = k * h
        p = pressure_pa(e, angle)
        pressures.append(p)
        work += p * piston / 2 * math.sin(angle - phase)
        below_heat += p * displacer / 2 * math.sin(angle)
    work *= h
    below_heat *= h
    above_heat = work - below_heat
    below_k, above_k = kelvin(e.plate_c), kelvin(e.room_c)
    if below_k > above_k:
        efficiency, carnot = work / below_heat, 1 - above_k / below_k
    elif below_k < above_k:
        efficiency, carnot = work / above_heat, 1 - below_k / above_k
    else:
        efficiency = carnot = 0.0
    if abs(work) <= NO_LOOP * ROOM_PA * piston:
        efficiency = 0.0
    least = 2 * dead_m3(e) + displacer
    gas = gas_j_k(e)
    return Cycle(
        work_j=work,
        below_heat_j=below_heat,
        above_heat_j=above_heat,
        efficiency=efficiency,
        carnot=carnot,
        ideal_work_j=gas * (below_k - above_k) * math.log((least + piston) / least),
        gas_j_k=gas,
        min_volume_m3=least,
        max_volume_m3=least + piston,
        min_pressure_pa=min(pressures),
        max_pressure_pa=max(pressures),
    )


def work_j(e: StirlingEngine) -> float:
    return cycle(e).work_j


@dataclass(frozen=True)
class LoopPoint:
    angle_rad: float
    volume_m3: float
    pressure_pa: float


def loop(e: StirlingEngine, points: int = CYCLE_STEPS) -> tuple[LoopPoint, ...]:
    """The p–V loop, ``points`` steps of the crank and back to the start."""
    if not 4 <= points <= 3600:
        raise ValueError("a loop has 4 to 3600 points")
    out = []
    for k in range(points + 1):
        angle = 2 * math.pi * k / points
        out.append(LoopPoint(angle, volume_m3(e, angle), pressure_pa(e, angle)))
    return tuple(out)


def ideal_loop(e: StirlingEngine, points: int = 60) -> tuple[tuple[float, float], ...]:
    """The ideal Stirling cycle between the engine's volumes, with its air,
    as ``(V, p)``: along the plate's isotherm from the least volume to the most,
    down (or up) at the most to the room's, back along the room's isotherm, and
    up at the least; ``points`` steps along each isotherm."""
    if not 1 <= points <= 1000:
        raise ValueError("an isotherm has 1 to 1000 steps")
    c = cycle(e)
    gas = c.gas_j_k
    least, most = c.min_volume_m3, c.max_volume_m3
    out = []
    for kelvins, start, end in ((kelvin(e.plate_c), least, most), (kelvin(e.room_c), most, least)):
        for k in range(points + 1):
            v = start + (end - start) * k / points
            out.append((v, gas * kelvins / v))
    out.append(out[0])
    return tuple(out)


def steady_speed_rad_s(e: StirlingEngine) -> float:
    """``(W/2π − τ_R)/b``, the way the work points: the speed at which a turn's
    work pays for the friction, were the flywheel to turn evenly; nought
    where the work cannot pay for the dry friction."""
    w = work_j(e)
    torque = abs(w) / (2 * math.pi) - e.friction_n_m
    if torque <= 0:
        return 0.0
    return math.copysign(torque / e.damping_n_m_s, w)


def start_c(e: StirlingEngine) -> tuple[float | None, float | None]:
    """The plate temperatures, below the room's and above it, at which the
    work per turn just pays for the dry friction, ``|W| = 2π·τ_R``: colder or
    warmer, the engine keeps running. ``None`` where the plate's range ends
    first. The bracket is halved :data:`BISECTIONS` times."""

    def runs(plate: float) -> bool:
        w = work_j(replace(e, plate_c=plate))
        return abs(w) > 2 * math.pi * e.friction_n_m

    out: list[float | None] = []
    for end in (PLATE_MIN_C, PLATE_MAX_C):
        if not runs(end):
            out.append(None)
            continue
        idle, running = e.room_c, end
        for _ in range(BISECTIONS):
            mid = (idle + running) / 2
            if runs(mid):
                running = mid
            else:
                idle = mid
        out.append((idle + running) / 2)
    return out[0], out[1]


@dataclass(frozen=True)
class Flywheel:
    #: The crank angle, counted on through every turn: the displacer down at 0.
    angle_rad: float = REST_RAD
    #: Forwards positive.
    speed_rad_s: float = 0.0


def _sense(e: StirlingEngine, s: Flywheel) -> int:
    """Which way the dry friction acts over the next step: against the turn,
    or, from rest, against the gas's push if that beats the friction; nought
    if the friction holds the flywheel where it is."""
    if s.speed_rad_s > 0:
        return 1
    if s.speed_rad_s < 0:
        return -1
    gas = torque_n_m(e, s.angle_rad)
    if abs(gas) <= e.friction_n_m:
        return 0
    return 1 if gas > 0 else -1


def _acceleration(e: StirlingEngine, angle: float, speed: float, sense: int) -> float:
    return (torque_n_m(e, angle) - sense * e.friction_n_m - e.damping_n_m_s * speed) / e.inertia_kg_m2


def step(e: StirlingEngine, s: Flywheel, h: float = STEP_S) -> Flywheel:
    """One Runge–Kutta step of ``θ̇ = ω``, ``I·ω̇ = τ_gas − τ_R·sgn ω − b·ω``,
    the dry friction's direction held over the step (:func:`_sense`): a sign
    that flipped between the step's stages would kick the flywheel on where it
    should stop. A flywheel whose speed changes sign within the step stops
    there, and the next step finds whether the gas turns it the other way."""
    if not 0 < h <= 0.01:
        raise ValueError("the step lies between 0 and 10 ms")
    sense = _sense(e, s)
    if sense == 0:
        return s
    a, w = s.angle_rad, s.speed_rad_s
    k1 = _acceleration(e, a, w, sense)
    a2, w2 = a + h / 2 * w, w + h / 2 * k1
    k2 = _acceleration(e, a2, w2, sense)
    a3, w3 = a + h / 2 * w2, w + h / 2 * k2
    k3 = _acceleration(e, a3, w3, sense)
    a4, w4 = a + h * w3, w + h * k3
    k4 = _acceleration(e, a4, w4, sense)
    angle = a + h / 6 * (w + 2 * w2 + 2 * w3 + w4)
    speed = w + h / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
    if sense * speed < 0:
        speed = 0.0
    return Flywheel(angle, speed)


def advance(e: StirlingEngine, s: Flywheel, duration_s: float) -> Flywheel:
    """``round(duration/STEP_S)`` steps on."""
    if not 0 <= duration_s <= 300:
        raise ValueError("the flywheel is run on for 0 to 300 s at a time")
    for _ in range(round(duration_s / STEP_S)):
        s = step(e, s)
    return s


@dataclass(frozen=True)
class FlywheelRun:
    t: tuple[float, ...]
    angle_rad: tuple[float, ...]
    speed_rad_s: tuple[float, ...]


def run(e: StirlingEngine, start: Flywheel, duration_s: float, samples_per_s: int = 50) -> FlywheelRun:
    """The flywheel from ``start``, stepped at :data:`STEP_S` and sampled
    ``samples_per_s`` times a second (a whole number of steps apart)."""
    if not 0 < duration_s <= 300:
        raise ValueError("a run lasts more than nothing and at most 300 s")
    if not 1 <= samples_per_s <= 1000:
        raise ValueError("between one and a thousand samples a second")
    every = max(1, round(1 / (samples_per_s * STEP_S)))
    steps = round(duration_s / STEP_S)
    t, angle, speed = [0.0], [start.angle_rad], [start.speed_rad_s]
    s = start
    for k in range(1, steps + 1):
        s = step(e, s)
        if k % every == 0:
            t.append(k * STEP_S)
            angle.append(s.angle_rad)
            speed.append(s.speed_rad_s)
    return FlywheelRun(tuple(t), tuple(angle), tuple(speed))


@dataclass(frozen=True)
class Figures:
    work_j: float
    #: The work per turn times the turns a second, at the steady speed.
    power_w: float
    steady_rad_s: float
    #: Turns a minute at the steady speed, signed.
    steady_rpm: float
    efficiency: float
    carnot: float
    ideal_work_j: float
    #: The colder and the warmer plate at which it just keeps running.
    start_below_c: float | None
    start_above_c: float | None


def figures(e: StirlingEngine) -> Figures:
    c = cycle(e)
    speed = steady_speed_rad_s(e)
    below, above = start_c(e)
    return Figures(
        work_j=c.work_j,
        power_w=abs(c.work_j) * abs(speed) / (2 * math.pi),
        steady_rad_s=speed,
        steady_rpm=speed * 60 / (2 * math.pi),
        efficiency=c.efficiency,
        carnot=c.carnot,
        ideal_work_j=c.ideal_work_j,
        start_below_c=below,
        start_above_c=above,
    )
