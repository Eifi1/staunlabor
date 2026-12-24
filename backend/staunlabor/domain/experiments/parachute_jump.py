"""Falling twice, braking twice (the page ``parachute``): a jumper falls until the air pushes back with his weight,
from then on he falls no faster; then a canopy opens, and he comes to a second steady speed, a tenth of the first,
at which the air again pushes back with just his weight.

**The fall** (:func:`fall`). ``dv/dt = g − ½·ρ·(C_D·A)·v²/m``, ``dz/dt = −v``, straight down, from rest: the equation of
motion of M. Guerster and U. Walter ("Aerodynamics of a highly irregular body at transonic speeds", PLoS ONE 12,
e0187798, 2017, eq. (1)). Classical Runge and Kutta, 0.05 s a step, 0.01 s from the opening until five seconds after
it is over; the step that crosses the opening's height or the ground is shortened to end there.

**The body** (:func:`body_drag`). Their drag coefficient, measured on F. Baumgartner's jump of 2012 (eq. (26)): 0.60 up
to Mach 0.6, ``0.60 + 0.55·(Ma − 0.6)²`` to Mach 1.1, from there falling by 0.32 for every 1 in Mach, measured to
Mach 1.25. Beyond that the page keeps the value of Mach 1.25. They print 0.74 for the top; here it is their second
line's own value there, 0.7375, so that the curve does not jump. ``A`` is the area he turns to the wind: for Baumgartner
in his suit 1.19 m² flat on his belly, 0.525 m² head first (eq. (16)).

**The canopy.** A round one with the coefficient 0.75 on the circle of its nominal diameter: the average A. P.
Webster found for 28-foot nylon parachutes from descents timed with 200-pound dummies (NACA TN 1315, 1947); his
scatter is 0.688 to 0.814, the mean of the ranges of one standard deviation at five heights. While it opens its area grows as the square of the time (its width evenly), which is **the page's assumption**;
real openings differ from jump to jump.

**The air** (:func:`air`). The U.S. Standard Atmosphere of 1976 to 47 km, its layers in geopotential height; the pull
of the earth falls with the height as ``(r/(r + z))²``.

**The load** (:func:`load`): the air's push as a multiple of the weight. 1 at a steady speed, with or without a canopy;
far more while the canopy opens.

**Left out**: the aeroplane's speed and every wind; turning and tumbling (one area for the whole fall); the lines
pulling tight, the air the canopy drags along, a drogue; that a modern sport canopy is a wing and glides; the weather.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The standard atmosphere's layers: the foot, geopotential metres, the pressure, Pa, the temperature, K, and its slope, K/m.
LAYERS: tuple[tuple[float, float, float, float], ...] = (
    (0.0, 101_325.0, 288.15, -0.0065),
    (11_000.0, 22_632.1, 216.65, 0.0),
    (20_000.0, 5474.89, 216.65, 0.001),
    (32_000.0, 868.019, 228.65, 0.0028),
)
G_M_S2 = 9.80665
#: The gas constant of air, J/(kg K), as the standard takes it.
GAS_J_KG_K = 8314.32 / 28.9644
GAMMA = 1.4
#: The radius the standard takes for the earth, m.
EARTH_M = 6_356_766.0

#: Guerster and Walter's (26).
BODY_CD = 0.60
RISE = 0.55
RISE_FROM = 0.6
RISE_TO = 1.1
FALLING = 0.32
MEASURED_TO = 1.25
CANOPY_CD = 0.75

STEP_S = 0.05
FINE_S = 0.01
#: So long after the opening the short steps go on.
AFTER_S = 5.0
#: One moment is kept for the drawing after so many seconds.
KEEP_S = 0.1

#: What can be asked: lowest and highest.
HEIGHT_M = (1000.0, 40_000.0)
MASS_KG = (40.0, 200.0)
AREA_M2 = (0.3, 1.5)
OPENING_M = (300.0, 8000.0)
INFLATE_S = (0.0, 6.0)
CANOPY_M = (5.0, 12.0)


@dataclass(frozen=True)
class Jump:
    #: Where he steps off, above the ground (which lies at sea level).
    height_m: float = 4000.0
    #: The jumper with everything he carries.
    mass_kg: float = 90.0
    #: The area he turns to the wind.
    area_m2: float = 1.0
    #: The height at which the canopy starts to open.
    opening_m: float = 1000.0
    #: How long it takes to open.
    inflate_s: float = 3.0
    #: The canopy's nominal diameter; 28 feet.
    canopy_m: float = 8.5

    def __post_init__(self) -> None:
        for value, (low, high), what in (
            (self.height_m, HEIGHT_M, "the jump starts 1000 to 40000 m up"),
            (self.mass_kg, MASS_KG, "the jumper weighs 40 to 200 kg"),
            (self.area_m2, AREA_M2, "he turns 0.3 to 1.5 square metres to the wind"),
            (self.opening_m, OPENING_M, "the canopy opens 300 to 8000 m up"),
            (self.inflate_s, INFLATE_S, "the opening takes 0 to 6 seconds"),
            (self.canopy_m, CANOPY_M, "the canopy is 5 to 12 m across"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(what)
        if self.opening_m > self.height_m:
            raise ValueError("the canopy opens below the start")


#: Baumgartner's jump of 14 October 2012 (Guerster and Walter): the height, his mass with the suit and the height at which
#: he pulled. He did not keep one attitude; the area halfway between flat and head first is the page's choice.
STRATOS = Jump(height_m=38_969.4, mass_kg=121.2, area_m2=(1.19 + 0.525) / 2, opening_m=2566.8)


@dataclass(frozen=True)
class Moment:
    t_s: float
    height_m: float
    speed_m_s: float
    #: How much of the canopy is open, 0 to 1.
    open: float
    #: The air's push over the weight.
    load: float


@dataclass(frozen=True)
class ParachuteFigures:
    top_m_s: float
    top_s: float
    top_height_m: float
    #: The top speed over the speed of sound there.
    top_mach: float
    #: How long he falls before the canopy starts to open, and how fast he is then.
    free_s: float
    opening_m_s: float
    #: The hardest pull, in multiples of the weight.
    peak_load: float
    landing_m_s: float
    total_s: float


def air(height_m: float) -> tuple[float, float]:
    """The air's density, kg/m³, and the speed of sound in it, m/s, so high above the sea."""
    z = max(height_m, 0.0)
    h = EARTH_M * z / (EARTH_M + z)
    foot, p, t, slope = next(layer for layer in reversed(LAYERS) if layer[0] <= h)
    warm = t + slope * (h - foot)
    if slope == 0:
        p *= math.exp(-G_M_S2 * (h - foot) / (GAS_J_KG_K * t))
    else:
        p *= (t / warm) ** (G_M_S2 / (GAS_J_KG_K * slope))
    return p / (GAS_J_KG_K * warm), math.sqrt(GAMMA * GAS_J_KG_K * warm)


def body_drag(mach: float) -> float:
    """The falling body's drag coefficient."""
    if mach <= RISE_FROM:
        return BODY_CD
    if mach <= RISE_TO:
        return BODY_CD + RISE * (mach - RISE_FROM) ** 2
    top = BODY_CD + RISE * (RISE_TO - RISE_FROM) ** 2
    return top - FALLING * (min(mach, MEASURED_TO) - RISE_TO)


def _gravity(height_m: float) -> float:
    return G_M_S2 * (EARTH_M / (EARTH_M + height_m)) ** 2


def load(jump: Jump, height_m: float, speed_m_s: float, opened: float) -> float:
    """The air's push over the weight, with so much of the canopy open."""
    density, sound = air(height_m)
    canopy = CANOPY_CD * math.pi * jump.canopy_m**2 / 4 * opened
    drag = body_drag(speed_m_s / sound) * jump.area_m2 + canopy
    return density * drag * speed_m_s**2 / (2 * jump.mass_kg * _gravity(height_m))


def steady_m_s(jump: Jump, height_m: float, opened: float) -> float:
    """The speed at which the air pushes back with just the weight, by halving."""
    low, high = 0.0, 5000.0
    for _ in range(60):
        middle = (low + high) / 2
        if load(jump, height_m, middle, opened) < 1:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def _opened(jump: Jump, since_s: float | None) -> float:
    if since_s is None:
        return 0.0
    if since_s >= jump.inflate_s:
        return 1.0
    return (since_s / jump.inflate_s) ** 2


def _step(jump: Jump, z: float, v: float, since: float | None, dt: float) -> tuple[float, float]:
    """One Runge–Kutta step; ``since`` is the time since the canopy started to open."""

    def push(height: float, speed: float, later: float) -> float:
        opened = _opened(jump, None if since is None else since + later)
        return _gravity(height) * (1 - load(jump, height, speed, opened))

    a1 = push(z, v, 0.0)
    v2 = v + a1 * dt / 2
    a2 = push(z - v * dt / 2, v2, dt / 2)
    v3 = v + a2 * dt / 2
    a3 = push(z - v2 * dt / 2, v3, dt / 2)
    v4 = v + a3 * dt
    a4 = push(z - v3 * dt, v4, dt)
    return z - dt * (v + 2 * v2 + 2 * v3 + v4) / 6, v + dt * (a1 + 2 * a2 + 2 * a3 + a4) / 6


def fall(jump: Jump) -> tuple[tuple[Moment, ...], ParachuteFigures]:
    """The whole jump, a moment every tenth of a second and at the opening and the landing, and its figures."""
    t, z, v = 0.0, jump.height_m, 0.0
    since: float | None = None
    moments = [Moment(0.0, z, 0.0, 0.0, 0.0)]
    top, top_s, top_z, free_s, opening, peak = 0.0, 0.0, z, 0.0, 0.0, 0.0
    if z <= jump.opening_m:
        since = 0.0
    while z > 0:
        dt = FINE_S if since is not None and since < jump.inflate_s + AFTER_S else STEP_S
        target = jump.opening_m if since is None else 0.0
        z_next, v_next = _step(jump, z, v, since, dt)
        arrives = z_next <= target
        if arrives:
            dt *= (z - target) / (z - z_next)
            z_next, v_next = _step(jump, z, v, since, dt)
            z_next = target
        t, z, v = t + dt, z_next, v_next
        since = None if since is None else since + dt
        opened = _opened(jump, since)
        pull = load(jump, z, v, opened)
        if v > top:
            top, top_s, top_z = v, t, z
        if arrives or t - moments[-1].t_s >= KEEP_S - 1e-9:
            moments.append(Moment(t, z, v, opened, pull))
        if arrives and since is None:
            # The canopy starts here; one that opens at once is open in the same moment.
            since, free_s, opening = 0.0, t, v
            opened = _opened(jump, since)
            pull = load(jump, z, v, opened)
            moments.append(Moment(t, z, v, opened, pull))
        if since is not None:
            peak = max(peak, pull)
    mach = top / air(top_z)[1]
    return tuple(moments), ParachuteFigures(top, top_s, top_z, mach, free_s, opening, peak, v, t)
