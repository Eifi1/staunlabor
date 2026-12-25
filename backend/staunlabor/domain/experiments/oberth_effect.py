"""Fire where it is fastest (the page ``oberth``): a probe falls towards a planet, swings round it and fires its engine
once. The same fuel gives far more speed if it burns deep down, where the probe is fastest, than later or far out.

**The fall.** The probe comes from very far away, where it hardly moved: a parabola, on which its speed is everywhere the
escape speed of that place, ``v = √(2GM/r)`` (Wikipedia, "Parabolic trajectory"). ``D = tan(ν/2)`` gives the place,
``r = q(1 + D²)``, ``q`` the closest distance, and Barker's equation the time, ``t = √(2q³/GM)·(D + D³/3)``, which turns
round in closed form, ``D = 2·sinh(asinh(3M/2)/3)`` with ``M = t/√(2q³/GM)`` (the same article). The Earth is passed
300 km up; Jupiter where the probe reaches the 50 km/s of the example in Wikipedia's "Oberth effect".

**The push.** One short burn straight ahead adds ``Δv`` to the speed ``v`` of that moment: an "impulsive burn", as that
article and NASA's Adams and Richardson (2010) reckon chemical engines. A kilogram gains ``v·Δv + ½Δv²``, and since the
parabola had just enough to get away, all of that is left far out: ``v∞ = √(Δv² + 2v·Δv)``.

**After it** the path is a hyperbola: its axis, its roundness and its closest point follow from place and speed at the
burn, the place at a later moment from ``e·sinh H − H = n·t`` by Newton's method (:func:`at`).

**The fuel's energy** (:func:`figures`; derived). An engine that throws its gas out at ``u`` needs ``e^(Δv/u) − 1`` kilograms
of fuel for each kilogram that flies on, and sets ``½u²`` free per kilogram of it. That much is the same wherever it burns.
What the probe gains beyond it, the gas loses: the fuel fell too, and it is left behind slower.

**Left out**: that a burn takes minutes, in which the probe climbs (a weak engine gains far less this way); the air, the
planet's flattening and turning, the Sun and the moons; heat losses of the engine (``½u²`` is what arrives in the jet).
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: GM, km³/s², the radius at the equator, km (NASA's fact sheet, Jupiter beside the Earth; the Earth's GM to more places:
#: Wikipedia, "Standard gravitational parameter"), and the closest distance of the fall, km from the centre.
PLANETS = {
    "earth": (398_600.4418, 6378.1, 6678.1),
    "jupiter": (126.687e6, 71_492.0, 101_350.0),
}
#: How fast the engine throws its gas out, km/s: the Space Shuttle's RS-25 in empty space (Wikipedia, "Specific impulse").
JET_KM_S = 4.44
#: What the visitor may set: how long after the closest moment it fires, minutes, and the push, km/s.
MOST_WAIT_MIN = 240.0
PUSHES_KM_S = (0.5, 6.0)


@dataclass(frozen=True)
class Setup:
    planet: str = "earth"
    wait_min: float = 120.0
    push_km_s: float = 2.7

    def __post_init__(self) -> None:
        if self.planet not in PLANETS:
            raise ValueError("the planet is the earth or jupiter")
        if not (math.isfinite(self.wait_min) and 0 <= self.wait_min <= MOST_WAIT_MIN):
            raise ValueError(f"the engine waits 0 to {MOST_WAIT_MIN:g} minutes")
        if not (math.isfinite(self.push_km_s) and PUSHES_KM_S[0] <= self.push_km_s <= PUSHES_KM_S[1]):
            raise ValueError(f"the push is {PUSHES_KM_S[0]:g} to {PUSHES_KM_S[1]:g} km/s")


@dataclass(frozen=True)
class Moment:
    """Where the probe is, km from the planet's centre, the closest point of the fall on the x axis; and its velocity, km/s."""

    x_km: float
    y_km: float
    vx_km_s: float
    vy_km_s: float


def falling(planet: str, t_s: float) -> Moment:
    """The parabola, ``t_s`` after the closest moment, the engine still off."""
    gm, _, q = PLANETS[planet]
    d = 2 * math.sinh(math.asinh(1.5 * t_s / math.sqrt(2 * q * q * q / gm)) / 3)
    wide = math.sqrt(1 + d * d)
    v = math.sqrt(2 * gm / q) / wide
    return Moment(q * (1 - d * d), 2 * q * d, -v * d / wide, v / wide)


def _hyperbolic(e: float, mean: float) -> float:
    """``H`` with ``e·sinh H − H = mean``, ``mean`` not negative: Newton's method from ``∛(6·mean)``, never short of the
    root, as :mod:`gravity_assist` does it."""
    h = math.cbrt(6 * mean)
    for _ in range(60):
        step = (e * math.sinh(h) - h - mean) / (e * math.cosh(h) - 1)
        h -= step
        if abs(step) < 1e-14 * h:
            break
    return h


def at(setup: Setup, t_s: float) -> Moment:
    """The probe ``t_s`` seconds after the closest moment, its engine fired ``wait_min`` after it."""
    burn_s = 60 * setup.wait_min
    if t_s < burn_s:
        return falling(setup.planet, t_s)
    gm = PLANETS[setup.planet][0]
    m = falling(setup.planet, burn_s)
    before = math.hypot(m.vx_km_s, m.vy_km_s)
    more = 1 + setup.push_km_s / before
    vx, vy = more * m.vx_km_s, more * m.vy_km_s
    r, v = math.hypot(m.x_km, m.y_km), before + setup.push_km_s
    out = m.x_km * vx + m.y_km * vy
    # The vector from the centre to the hyperbola's closest point, as long as e, and the axis.
    pull = v * v / gm - 1 / r
    ex, ey = pull * m.x_km - out * vx / gm, pull * m.y_km - out * vy / gm
    e = math.hypot(ex, ey)
    a = gm / (setup.push_km_s * (setup.push_km_s + 2 * before))
    start = math.asinh(out / (e * math.sqrt(gm * a)))
    n = math.sqrt(gm / a) / a
    h = _hyperbolic(e, e * math.sinh(start) - start + n * (t_s - burn_s))
    sinh, cosh, wide = math.sinh(h), math.cosh(h), math.sqrt(e * e - 1)
    px, py = ex / e, ey / e
    along, across = a * (e - cosh), a * wide * sinh
    pace = a * n / (e * cosh - 1)
    alongward, acrossward = -pace * sinh, pace * wide * cosh
    return Moment(
        along * px - across * py,
        along * py + across * px,
        alongward * px - acrossward * py,
        alongward * py + acrossward * px,
    )


def far_km_s(speed_km_s: float, push_km_s: float) -> float:
    """``v∞ = √(Δv² + 2v·Δv)``: what is left far away of a push at speed ``v``, naught for a push far out."""
    return math.sqrt(push_km_s * (push_km_s + 2 * speed_km_s))


@dataclass(frozen=True)
class Account:
    """One place to fire: the speed there, the speed left far away, that over the push; and what a kilogram of the probe
    gains and the gas of its fuel gains or loses, MJ (a km²/s² is a MJ/kg)."""

    speed_km_s: float
    far_km_s: float
    times: float
    probe_mj: float
    gas_mj: float


@dataclass(frozen=True)
class OberthFigures:
    #: Fired at the closest point, after the wait, and far away from any planet.
    deep: Account
    late: Account
    free: Account
    #: How far from the centre the late one fires, and where the other is by then, in the planet's radii.
    burn_radii: float
    ahead_radii: float
    #: The fuel for a kilogram that flies on, kg, and the energy its jet gets, MJ.
    fuel_kg: float
    released_mj: float


def _account(speed: float, push: float, released: float) -> Account:
    far = far_km_s(speed, push)
    gain = push * (speed + push / 2)
    return Account(speed_km_s=speed, far_km_s=far, times=far / push, probe_mj=gain, gas_mj=released - gain)


def figures(setup: Setup) -> OberthFigures:
    """The page's numbers for one setup."""
    gm, radius, closest = PLANETS[setup.planet]
    push, wait_s = setup.push_km_s, 60 * setup.wait_min
    fuel = math.expm1(push / JET_KM_S)
    released = fuel * JET_KM_S * JET_KM_S / 2
    burn = falling(setup.planet, wait_s)
    other = at(Setup(setup.planet, 0.0, push), wait_s)
    distance = math.hypot(burn.x_km, burn.y_km)
    return OberthFigures(
        deep=_account(math.sqrt(2 * gm / closest), push, released),
        late=_account(math.sqrt(2 * gm / distance), push, released),
        free=_account(0.0, push, released),
        burn_radii=distance / radius,
        ahead_radii=math.hypot(other.x_km, other.y_km) / radius,
        fuel_kg=fuel,
        released_mj=released,
    )
