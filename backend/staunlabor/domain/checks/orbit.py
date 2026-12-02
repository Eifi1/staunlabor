"""Newton's cannon, checked: its time loop, at the page's one-second step,
against the circle's speed and lap, the escape speed, the energy kept on an
ellipse, and where a slow shot lands by the orbit equation.

The Earth is the page's: GM = 3.986004418 · 10¹⁴ m³/s², R = 6371 km, both
written out again here, so a check does not take the engine's word for them.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import newton_cannon as engine

_CANNONBALL = Source(
    cite="Wikipedia, “Newton's cannonball”, §Theory",
    url="https://en.wikipedia.org/wiki/Newton%27s_cannonball",
    quote="If the speed is the orbital speed at that altitude, it will go on circling around the Earth along a fixed "
    'circular orbit "and return to the mountain from which it was projected".',
)
_CIRCLE_SPEED = Source(
    cite="Wikipedia, “Circular orbit”, §Velocity (citing Lissauer & de Pater, Fundamental Planetary Sciences, 2019)",
    url="https://en.wikipedia.org/wiki/Circular_orbit",
    quote="The speed (or the magnitude of velocity) relative to the centre of mass is constant: v = √(GM/r) = √(μ/r)",
)
_CIRCLE_PERIOD = Source(
    cite="Wikipedia, “Circular orbit”, §Angular speed and orbital period",
    url="https://en.wikipedia.org/wiki/Circular_orbit",
    quote="Hence the orbital period (T) can be computed as: T = 2π√(r³/μ)",
)
_SCHULER = Source(
    cite="Wikipedia, “Schuler tuning”, §Principle",
    url="https://en.wikipedia.org/wiki/Schuler_tuning",
    quote="a pendulum that has a period that equals the orbital period of a hypothetical satellite orbiting at the "
    "surface of Earth (about 84.4 minutes) will tend to remain pointing at the center of Earth when its support is "
    "suddenly displaced.",
)
_ESCAPE = Source(
    cite="Wikipedia, “Escape velocity”, §Overview and §For an orbiting body",
    url="https://en.wikipedia.org/wiki/Escape_velocity",
    quote="… the escape velocity from Earth is 11.186 km/s (40,270 km/h; 25,020 mph; 36,700 ft/s). … The escape "
    "velocity at a given height is √2 times the speed in a circular orbit at the same height",
)
_GM = Source(
    cite="Wikipedia, “Standard gravitational parameter”, §Geocentric gravitational constant (citing the IAU's "
    "current best estimates)",
    url="https://en.wikipedia.org/wiki/Standard_gravitational_parameter",
    quote="GM🜨, the gravitational parameter for the Earth as the central body, is called the geocentric "
    "gravitational constant. It equals (3.986004418±0.000000008)×10¹⁴ m³⋅s⁻².",
)
_RADIUS = Source(
    cite="Wikipedia, “Earth radius”",
    url="https://en.wikipedia.org/wiki/Earth_radius",
    quote="The globally averaged value is 6371 kilometres (3959 mi) with a 0.3% variability (±10 km) for the "
    "following reasons.",
)
_ENERGY = Source(
    cite="Wikipedia, “Specific orbital energy”",
    url="https://en.wikipedia.org/wiki/Specific_orbital_energy",
    quote="According to the orbital energy conservation equation (also referred to as vis-viva equation), it does "
    "not vary with time: ε = ε_k + ε_p = v²/2 − μ/r",
)
_ORBIT = Source(
    cite="Wikipedia, “Orbit equation”, §Central, inverse-square law force (citing Fetter & Walecka, Theoretical "
    "Mechanics of Particles and Continua, pp. 13–22)",
    url="https://en.wikipedia.org/wiki/Orbit_equation",
    quote="In polar coordinates, the orbit equation can be written as r = ℓ²/(m²μ) · 1/(1 + e cos θ) where … θ is "
    "the angle that r makes with the axis of periapsis … e = √(1 + 2Eℓ²/(m³μ²)) where E is the energy of the "
    "orbit.",
)
_LEVEL = Source(
    cite="Wikipedia, “Orbit equation”, §Categorization of orbits",
    url="https://en.wikipedia.org/wiki/Orbit_equation",
    quote="Consider orbits which are at one point horizontal, near the surface of the Earth. For increasing speeds "
    "at this point the orbits are subsequently: part of an ellipse with vertical major axis, with the center of the "
    "Earth as the far focus (throwing a stone, sub-orbital spaceflight, ballistic missile)",
)

#: The Earth, as the sources give it: GM in m³/s², the mean radius in m.
_MU = 3.986004418e14
_R = 6.371e6

#: The page's mountain, and the shots the cases fire from it.
_MOUNTAIN_M = 200e3
_ELLIPSE_M_S = 10_000.0
_SLOW_M_S = 7_000.0


def _circle_m_s(height_m: float) -> float:
    """v = √(μ/r): the circle's speed, the pull just turning the ball."""
    return math.sqrt(_MU / (_R + height_m))


def _shot(height_m: float, speed_m_s: float) -> engine.Cannon:
    return engine.Cannon(height_m=height_m, speed_m_s=speed_m_s)


def _on_the_circle(height_m: float) -> engine.Cannon:
    """Fired at the page's mark for the circle."""
    return _shot(height_m, engine.circular_speed_m_s(height_m))


def _fly(cannon: engine.Cannon, until) -> tuple[engine.Flight, engine.Flight, engine.Lap | None]:
    """The page's loop, step by step, until ``until(before, after, lap)``: the
    two flights about the step that met it, and the lap it completed."""
    flight = engine.begin(cannon)
    for _ in range(round(engine.MAX_S / engine.STEP_S)):
        after, lap = engine.advance(flight)
        if until(flight, after, lap):
            return flight, after, lap
        flight = after
    raise AssertionError("the shot never got there")


def _speed_half_round_km_s() -> float:
    """The ball's speed where it has swept half a turn, opposite the mountain,
    between the two steps about it."""
    before, after, _ = _fly(_on_the_circle(_MOUNTAIN_M), lambda a, b, _lap: b.around_rad >= math.pi)
    share = (math.pi - before.around_rad) / (after.around_rad - before.around_rad)
    v0, v1 = engine.speed_m_s(before), engine.speed_m_s(after)
    return (v0 + share * (v1 - v0)) / 1000


def _first_lap_min(cannon: engine.Cannon) -> float:
    _, _, lap = _fly(cannon, lambda _a, _b, lap: lap is not None)
    assert lap is not None
    return lap.period_s / 60


def _energy_after_lap_mj_kg() -> float:
    """½v² − GM/r a step past the first lap of the ellipse, MJ/kg, from the
    flight's own state."""
    _, after, _ = _fly(_shot(_MOUNTAIN_M, _ELLIPSE_M_S), lambda _a, _b, lap: lap is not None)
    x, y, vx, vy = after.y
    return (0.5 * (vx * vx + vy * vy) - _MU / math.hypot(x, y)) / 1e6


def _landed_km() -> float:
    _, after, _ = _fly(_shot(_MOUNTAIN_M, _SLOW_M_S), lambda _a, b, _lap: b.outcome == "landed")
    return engine.ground_m(after) / 1000


def _landing_by_hand_km() -> float:
    """r = p/(1 + e cos θ) per kilogram: ℓ/m = r₀v₀, p = (r₀v₀)²/μ, e from the
    energy. Fired level and slower than the circle, the mountain is the far
    end, θ = π; the ball lands where r = R, an angle ψ on: cos ψ = (1 − p/R)/e."""
    r0, v0 = _R + _MOUNTAIN_M, _SLOW_M_S
    h = r0 * v0
    p = h * h / _MU
    energy = 0.5 * v0 * v0 - _MU / r0
    e = math.sqrt(1 + 2 * energy * h * h / _MU**2)
    return _R * math.acos((1 - p / _R) / e) / 1000


def _setting(cannon: engine.Cannon) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the mountain and the shot, fired."""
    return {"height_m": cannon.height_m, "speed_m_s": cannon.speed_m_s}


CASES: tuple[Case, ...] = (
    Case(
        key="circle",
        unit="km/s",
        expected=lambda: _circle_m_s(_MOUNTAIN_M) / 1000,
        measured=_speed_half_round_km_s,
        # On the circle the speed does not change, so reading it between two
        # steps costs nothing; 2650 Runge–Kutta steps: 10⁻¹³ here.
        tolerance=1e-9,
        sources=(_CANNONBALL, _CIRCLE_SPEED, _GM, _RADIUS),
        setting=_setting(_on_the_circle(_MOUNTAIN_M)),
    ),
    Case(
        key="low_lap",
        unit="min",
        expected=lambda: 2 * math.pi * math.sqrt(_R**3 / _MU) / 60,
        measured=lambda: _first_lap_min(_on_the_circle(0.0)),
        # The lap's end found between two steps where the angle runs evenly;
        # 5061 steps: 10⁻¹³ here.
        tolerance=1e-9,
        sources=(_CIRCLE_PERIOD, _SCHULER, _GM, _RADIUS),
        setting=_setting(_on_the_circle(0.0)),
    ),
    Case(
        key="escape",
        unit="km/s",
        expected=lambda: math.sqrt(2) * _circle_m_s(0.0) / 1000,
        measured=lambda: engine.escape_speed_m_s(0.0) / 1000,
        # One square root each way: rounding only.
        tolerance=1e-12,
        sources=(_ESCAPE, _GM, _RADIUS),
        setting=_setting(_shot(0.0, engine.escape_speed_m_s(0.0))),
    ),
    Case(
        key="energy",
        unit="MJ/kg",
        expected=lambda: (0.5 * _ELLIPSE_M_S**2 - _MU / (_R + _MOUNTAIN_M)) / 1e6,
        measured=_energy_after_lap_mj_kg,
        # 25 440 Runge–Kutta steps round an ellipse out to 4.8 Earth radii,
        # through its fast near end twice: 10⁻¹³ here.
        tolerance=1e-9,
        sources=(_ENERGY,),
        setting=_setting(_shot(_MOUNTAIN_M, _ELLIPSE_M_S)),
    ),
    Case(
        key="lands",
        unit="km",
        expected=_landing_by_hand_km,
        measured=_landed_km,
        # The ball counts as landed a millimetre below the ground, which on
        # this shot's shallow way down lies 9 mm farther on: 3 · 10⁻⁹.
        tolerance=1e-8,
        sources=(_ORBIT, _LEVEL),
        derived=True,
        setting=_setting(_shot(_MOUNTAIN_M, _SLOW_M_S)),
    ),
)
