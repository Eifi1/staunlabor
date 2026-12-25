"""Braking until the tank is empty (the page ``moonlanding``): a lander comes straight down to the Moon, where there is no
air to brake it, and has only its engine and what is in its tank.

**The sources** (read on 2026-12-25). F. V. Bennett, *Apollo Experience Report: Mission Planning for Lunar Module Descent
and Ascent* (NASA TN D-6846, 1972): the landing phase starts 500 ft up at 16 ft/s downwards, ends in a descent at 3 ft/s,
the engine gave 9800 lb of thrust. *Apollo 11 Mission Report* (NASA SP-238, 1971): 16 153.2 lb on landing (table B-I), of
which 216 lb of fuel and 458 lb of oxidizer in the tanks (table 9-XIII), so 7.02 t without them. *Apollo Experience
Report: Descent Propulsion System* (1973): a specific impulse of 305 s. W. F. Rogers, *Lunar Module Landing Gear Subsystem* (NASA TN
D-6850, 1972): the legs were designed for 10 ft/s downwards. J. S. Meditch, *On the problem of optimal thrust programming
for a lunar soft landing* (IEEE Trans. Automat. Contr. 9, 477, 1964; its abstract): least fuel is least time, and the best
way is to fall freely, then burn at full thrust until touchdown.

**The motion.** Speed ``v`` counts downwards. Engine off: ``v' = g``. Full thrust ``F``: ``v' = g − F/m``, with
``m' = −F/v_e``, which gives ``v = v₁ + g·t − v_e·ln(m₁/m)`` (the rocket equation with gravity) and the way by
one more integral, both closed. Holding the speed: ``F = m·g``, so ``m = m₁·e^(−g·t/v_e)``.

**The plan** (:func:`fly`): fall, burn at full thrust from the chosen height until the speed is down to ``END_M_S``, sink at
that speed to the ground. An empty tank ends the engine, wherever that is, and the lander falls again. **By hand**
(:func:`step`) the engine is on at full thrust or off, as the reader wants it.

**What follows, for any flight at all**: the engine's work ``v_e·ln(m₀/m)`` is ``v₀ − v + g·t``. Start and landing being
given, only the time costs.

**What it leaves out.** The way sideways (Apollo came at some 50 ft/s over the ground at 500 ft) and with it the tilt; that
the real engine could hold 10 to 60 % or full thrust, nothing between, and burns a little worse throttled down; the time an
engine takes to start; that gravity is weaker higher up (less than 0.06 % at 500 m); the ground's slope, craters and dust.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The Moon's pull, m/s² (Wikipedia, "Gravitation of the Moon"); the standard gravity the specific impulse is given in.
MOON_G = 1.625
G0 = 9.80665
#: The engine's specific impulse, s, and with it the exhaust's speed, m/s.
SPECIFIC_S = 305.0
EXHAUST_M_S = SPECIFIC_S * G0
#: The lander with nothing left in the tanks, kg; what its legs were designed for, 10 ft/s; the plan's last speed, m/s.
DRY_KG = 7020.0
LEGS_M_S = 3.048
END_M_S = 1.0
#: Where the page's flight lights its engine, m: chosen, early enough to land and to waste.
START_IGNITION_M = 100.0

#: What can be set.
LOWEST_M, HIGHEST_M = 10.0, 500.0
SLOWEST_M_S, FASTEST_M_S = 1.0, 20.0
WEAKEST_KN, STRONGEST_KN = 15.0, 45.0
LEAST_KG, MOST_KG = 50.0, 1000.0
#: The longest step by hand, s; how often an interval is halved.
LONGEST_STEP_S = 0.1
HALVINGS = 60


@dataclass(frozen=True)
class Lander:
    #: Where it starts, how fast it comes down, its full thrust and what is in its tank.
    height_m: float = 150.0
    speed_m_s: float = 5.0
    thrust_kn: float = 43.6
    fuel_kg: float = 400.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.height_m) and LOWEST_M <= self.height_m <= HIGHEST_M):
            raise ValueError(f"the lander starts {LOWEST_M:g} to {HIGHEST_M:g} m up")
        if not (math.isfinite(self.speed_m_s) and SLOWEST_M_S <= self.speed_m_s <= FASTEST_M_S):
            raise ValueError(f"it comes down at {SLOWEST_M_S:g} to {FASTEST_M_S:g} m/s")
        if not (math.isfinite(self.thrust_kn) and WEAKEST_KN <= self.thrust_kn <= STRONGEST_KN):
            raise ValueError(f"the engine pushes with {WEAKEST_KN:g} to {STRONGEST_KN:g} kN")
        if not (math.isfinite(self.fuel_kg) and LEAST_KG <= self.fuel_kg <= MOST_KG):
            raise ValueError(f"the tank holds {LEAST_KG:g} to {MOST_KG:g} kg")


@dataclass(frozen=True)
class State:
    t_s: float
    height_m: float
    #: Downwards; below naught it rises.
    speed_m_s: float
    fuel_kg: float


@dataclass(frozen=True)
class Leg:
    """A stretch of the flight with the engine in one way: ``off``, ``full`` or ``hold`` (the speed kept)."""

    engine: str
    start: State
    lasts_s: float


def begin(lander: Lander) -> State:
    return State(0.0, lander.height_m, lander.speed_m_s, lander.fuel_kg)


def _after(lander: Lander, leg: Leg, t: float) -> State:
    """The state ``t`` seconds into ``leg``, in closed form."""
    s = leg.start
    mass = DRY_KG + s.fuel_kg
    if leg.engine == "hold":
        fuel = max(0.0, mass * math.exp(-MOON_G * t / EXHAUST_M_S) - DRY_KG)
        return State(s.t_s + t, s.height_m - s.speed_m_s * t, s.speed_m_s, fuel)
    speed = s.speed_m_s + MOON_G * t
    fallen = s.speed_m_s * t + MOON_G * t * t / 2
    if leg.engine == "off" or t <= 0:
        return State(s.t_s + t, s.height_m - fallen, speed, s.fuel_kg)
    flow = lander.thrust_kn * 1000 / EXHAUST_M_S
    left = mass - flow * t
    gained = EXHAUST_M_S * math.log(mass / left)
    lifted = EXHAUST_M_S * t - left / flow * gained
    return State(s.t_s + t, s.height_m - fallen + lifted, speed - gained, max(0.0, s.fuel_kg - flow * t))


def _when(lander: Lander, leg: Leg, reached: str, level: float) -> float:
    """The first moment of ``leg`` at which its height or its speed is down to ``level``, by halving."""
    low, high = 0.0, leg.lasts_s
    for _ in range(HALVINGS):
        mid = (low + high) / 2
        low, high = (low, mid) if getattr(_after(lander, leg, mid), reached) <= level else (mid, high)
    return high


def _burn(lander: Lander, start: State) -> Leg:
    """Full thrust from ``start`` until the speed is down to ``END_M_S``, or the tank is empty; the ground not asked."""
    whole = Leg("full", start, start.fuel_kg * EXHAUST_M_S / (lander.thrust_kn * 1000))
    if _after(lander, whole, whole.lasts_s).speed_m_s > END_M_S:
        return whole
    return Leg("full", start, _when(lander, whole, "speed_m_s", END_M_S))


def _fall_s(state: State, metres: float) -> float:
    """How long a free fall of ``metres`` takes."""
    return (math.sqrt(state.speed_m_s**2 + 2 * MOON_G * metres) - state.speed_m_s) / MOON_G


def fly(lander: Lander, ignition_m: float) -> tuple[Leg, ...]:
    """The planned flight, leg by leg: free fall down to ``ignition_m``, full thrust, the last way at ``END_M_S``."""
    if not (math.isfinite(ignition_m) and 0 <= ignition_m <= HIGHEST_M):
        raise ValueError(f"the engine is lit between the ground and {HIGHEST_M:g} m")
    now = begin(lander)
    legs = []
    if ignition_m < now.height_m:
        legs.append(Leg("off", now, _fall_s(now, now.height_m - ignition_m)))
        now = _after(lander, legs[-1], legs[-1].lasts_s)
        if ignition_m == 0:
            return tuple(legs)
    burn = _burn(lander, now)
    if _after(lander, burn, burn.lasts_s).height_m <= 0:
        return (*legs, Leg("full", now, _when(lander, burn, "height_m", 0.0)))
    legs.append(burn)
    now = _after(lander, burn, burn.lasts_s)
    if now.speed_m_s <= END_M_S + 1e-9 and now.fuel_kg > 0:
        tank_s = EXHAUST_M_S / MOON_G * math.log((DRY_KG + now.fuel_kg) / DRY_KG)
        hold = Leg("hold", now, min(tank_s, now.height_m / now.speed_m_s))
        legs.append(hold)
        if hold.lasts_s < tank_s:
            return tuple(legs)
        now = _after(lander, hold, tank_s)
        now = State(now.t_s, now.height_m, now.speed_m_s, 0.0)
    legs.append(Leg("off", now, _fall_s(now, now.height_m)))
    return tuple(legs)


def moment(lander: Lander, legs: tuple[Leg, ...], t: float) -> tuple[str, State]:
    """What the engine does at ``t`` and where the lander is; after the end, the landing."""
    for leg in legs[:-1]:
        if t < leg.start.t_s + leg.lasts_s:
            return leg.engine, _after(lander, leg, max(0.0, t - leg.start.t_s))
    last = legs[-1]
    end = _after(lander, last, min(last.lasts_s, max(0.0, t - last.start.t_s)))
    # The ground is found by halving, so the height there is naught but for the rounding.
    return last.engine, State(end.t_s, max(0.0, end.height_m), end.speed_m_s, end.fuel_kg)


def step(lander: Lander, state: State, on: bool, dt: float) -> State:
    """The flight by hand, ``dt`` further: full thrust while ``on`` and the tank has some, else free fall; it ends on the
    ground, at height naught with the speed of the touchdown."""
    if not (math.isfinite(dt) and 0 <= dt <= LONGEST_STEP_S):
        raise ValueError(f"a step by hand lasts up to {LONGEST_STEP_S:g} s")
    if state.height_m <= 0:
        return state
    burning = on and state.fuel_kg > 0
    tank_s = state.fuel_kg * EXHAUST_M_S / (lander.thrust_kn * 1000)
    leg = Leg("full" if burning else "off", state, min(dt, tank_s) if burning else dt)
    end = _after(lander, leg, leg.lasts_s)
    if end.height_m <= 0:
        end = _after(lander, leg, _when(lander, leg, "height_m", 0.0))
        return State(end.t_s, 0.0, end.speed_m_s, end.fuel_kg)
    if leg.lasts_s < dt:
        return step(lander, State(end.t_s, end.height_m, end.speed_m_s, 0.0), False, dt - leg.lasts_s)
    return end


def braking_m(lander: Lander, speed_m_s: float) -> float | None:
    """The height full thrust needs to brake from ``speed_m_s`` down to ``END_M_S`` with the full tank; ``None`` where
    the tank does not last."""
    if not (math.isfinite(speed_m_s) and speed_m_s >= END_M_S):
        raise ValueError(f"it brakes from {END_M_S:g} m/s or more")
    burn = _burn(lander, State(0.0, 0.0, speed_m_s, lander.fuel_kg))
    end = _after(lander, burn, burn.lasts_s)
    return -end.height_m if end.speed_m_s <= END_M_S + 1e-9 else None


def latest_m(lander: Lander) -> float | None:
    """The lowest height at which the engine may be lit and still brake down to ``END_M_S``; ``None`` where even the
    start is too low for that."""

    def enough(height: float) -> bool:
        needed = braking_m(lander, math.sqrt(lander.speed_m_s**2 + 2 * MOON_G * (lander.height_m - height)))
        return needed is not None and needed <= height

    if not enough(lander.height_m):
        return None
    low, high = 0.0, lander.height_m
    for _ in range(HALVINGS):
        mid = (low + high) / 2
        low, high = (low, mid) if enough(mid) else (mid, high)
    return high


def gentlest_m(lander: Lander) -> float:
    """Where the engine must be lit for the softest landing. That is :func:`latest_m` where there is one. Else no brake
    gets down to ``END_M_S``: lit higher, the tank ends in the air and the lander falls on; lit lower, the ground comes
    while the engine still burns too fast a fall. In between lies the best there is, and the legs may still hold it."""
    latest = latest_m(lander)
    if latest is not None:
        return latest

    def dry(height: float) -> bool:
        return planned(lander, height).used_kg >= lander.fuel_kg - 1e-9

    if not dry(lander.height_m):
        return lander.height_m
    low, high = 0.0, lander.height_m
    for _ in range(HALVINGS):
        mid = (low + high) / 2
        low, high = (low, mid) if dry(mid) else (mid, high)
    return high


def later_m(lander: Lander, ignition_m: float, late_s: float) -> float:
    """Where the lander is ``late_s`` seconds after it fell through ``ignition_m``, the engine still off."""
    if not (0 <= ignition_m <= lander.height_m and late_s >= 0):
        raise ValueError("it falls past a height below the start, and later than there")
    speed = math.sqrt(lander.speed_m_s**2 + 2 * MOON_G * (lander.height_m - ignition_m))
    return max(0.0, ignition_m - speed * late_s - MOON_G * late_s**2 / 2)


@dataclass(frozen=True)
class Landing:
    #: The speed at the ground, whether the legs were made for it, the time from the start.
    touch_m_s: float
    soft: bool
    flight_s: float
    #: What the engine burnt, and the change of speed that was worth.
    used_kg: float
    paid_m_s: float


def landing(lander: Lander, end: State) -> Landing:
    """What a flight that ended in ``end`` came to."""
    mass = DRY_KG + lander.fuel_kg
    used = lander.fuel_kg - end.fuel_kg
    return Landing(
        touch_m_s=end.speed_m_s,
        soft=end.speed_m_s <= LEGS_M_S,
        flight_s=end.t_s,
        used_kg=used,
        paid_m_s=EXHAUST_M_S * math.log(mass / (mass - used)),
    )


def planned(lander: Lander, ignition_m: float) -> Landing:
    """What the planned flight with the engine lit at ``ignition_m`` comes to."""
    return landing(lander, moment(lander, fly(lander, ignition_m), math.inf)[1])


def hover_kg_s(lander: Lander) -> float:
    """What a second of standing still costs with the full tank, kg."""
    return (DRY_KG + lander.fuel_kg) * MOON_G / EXHAUST_M_S


@dataclass(frozen=True)
class Figures:
    #: The last moment, and where the engine is lit one second after it, m; ``None`` where no brake is enough.
    latest_m: float | None
    second_late_m: float | None
    #: Where the engine must be lit for the softest landing there is, m.
    gentlest_m: float
    #: What a second of standing still costs, kg.
    second_kg: float


def figures(lander: Lander) -> Figures:
    """What the page's buttons, tiles and status say of a lander before it flies."""
    latest = latest_m(lander)
    return Figures(
        latest_m=latest,
        second_late_m=None if latest is None else later_m(lander, latest, 1.0),
        gentlest_m=gentlest_m(lander),
        second_kg=hover_kg_s(lander),
    )
