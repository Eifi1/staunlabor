"""Power kept in a wheel (the page ``flywheel``): a train brakes, its energy
goes into a spinning ring, and the ring gives it back as the train leaves.

**What a wheel holds.** A thin ring of mass ``m`` whose rim runs at ``v`` holds
``½·I·ω² = ½·m·v²``. Every piece of the rim has to be pulled round the circle, as
by a pressure ``ρ·t·v²/r`` from within; the thin-walled cylinder's hoop stress
``σ = P·r/t`` (Wikipedia, "Cylinder stress") then is ``σ = ρ·v²``: neither the
radius nor the wall stands in it. So a ring at the tension ``σ`` holds
``σ/(2ρ)`` a kilogram, the shape factor ``K = ½`` of Wikipedia's "Flywheel energy
storage" in ``E/m = K·σ/ρ`` (:func:`burst_j_kg`). Strength over density decides;
the ring's radius only sets how fast it turns for it.

**The strengths** (:data:`MATERIALS`) are those of the table in Wikipedia's
"Specific strength"; a carbon composite has its own along the fibres, which a
wound ring's lie in.

**The stop** (:func:`figures`, :func:`moment`). The train brakes evenly at
:data:`BRAKE_M_S2`. Of its energy the share ``η`` reaches the ring until the
tension stands at what the reader allows; what is over heats ordinary brakes.
Leaving, the ring gives all it holds, again less ``η``. ``η²`` is the 85 % round
trip Wikipedia gives for magnetic bearings in a high vacuum; that both ways lose
alike is assumed here.

**Standing** (:func:`kept`) a wheel loses by its bearings; the half minute of a stop
is left out of the page's run, which :func:`kept` shows to cost under 0.3 %.

The strength is where the material tears: soft 304 stretches for good from 207 MPa on
(Wikipedia, "SAE 304 stainless steel"), below half of it; the page says so.

Left out: the wall's thickness (a ring has a tenth of its radius at most, or the
tension is uneven), hub, spokes and housing, the wheel's gyroscopic pull, wear by
many stops, rolling and air resistance, and that a real drive neither starts its
wheel from rest nor empties it. No route: the page asks the port
(``simulate/flywheel.ts``).
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Tensile strength, Pa, and density, kg/m³ (Wikipedia, "Specific strength"): stainless steel 304,
#: aluminium 7075-T6, maraging steel 18Ni(350), carbon–epoxy composite.
MATERIALS: dict[str, tuple[float, float]] = {
    "steel": (505e6, 8000.0),
    "aluminium": (572e6, 2810.0),
    "maraging": (2450e6, 8200.0),
    "carbon": (1240e6, 1580.0),
}
#: ``K`` of a thin ring in ``E/m = K·σ/ρ``.
RING_SHAPE = 0.5
#: ``K`` of a disc of even thickness, and the most any shape can have (Wikipedia, "Flywheel energy storage").
DISC_SHAPE = 0.606
#: Energy out over energy in, magnetic bearings in a high vacuum (the same page).
ROUND_TRIP = 0.85
ONE_WAY = math.sqrt(ROUND_TRIP)
#: The train's braking and starting, m/s²: the page's choice.
BRAKE_M_S2 = 1.0
#: The page's run: standing at the platform (a real stop's half minute, shortened) and rolling on, s.
STAND_S = 4.0
ROLL_S = 3.0
#: The wall whose thin ring the length is given for, as a share of the radius.
WALL = 0.1

LEAST_RING_KG, MOST_RING_KG = 10.0, 1000.0
LEAST_RADIUS_M, MOST_RADIUS_M = 0.3, 1.0
LEAST_TENSION, MOST_TENSION = 0.1, 1.0
LEAST_TRAIN_T, MOST_TRAIN_T = 20.0, 400.0
LEAST_KMH, MOST_KMH = 10.0, 100.0


@dataclass(frozen=True)
class Setup:
    """What the ring is of, its mass, kg, and radius, m, the share of the strength the tension may
    reach, and the train's mass, t, and speed, km/h."""

    material: str = "steel"
    ring_kg: float = 100.0
    radius_m: float = 0.4
    tension: float = 0.5
    train_t: float = 200.0
    speed_kmh: float = 38.0

    def __post_init__(self) -> None:
        if self.material not in MATERIALS:
            raise ValueError(f"the ring is of one of {', '.join(MATERIALS)}")
        if not LEAST_RING_KG <= self.ring_kg <= MOST_RING_KG:
            raise ValueError(f"the ring weighs {LEAST_RING_KG} to {MOST_RING_KG} kg")
        if not LEAST_RADIUS_M <= self.radius_m <= MOST_RADIUS_M:
            raise ValueError(f"the ring's radius is {LEAST_RADIUS_M} to {MOST_RADIUS_M} m")
        if not LEAST_TENSION <= self.tension <= MOST_TENSION:
            raise ValueError(f"the tension may reach {LEAST_TENSION} to {MOST_TENSION} of the strength")
        if not LEAST_TRAIN_T <= self.train_t <= MOST_TRAIN_T:
            raise ValueError(f"the train weighs {LEAST_TRAIN_T} to {MOST_TRAIN_T} t")
        if not LEAST_KMH <= self.speed_kmh <= MOST_KMH:
            raise ValueError(f"the train runs at {LEAST_KMH} to {MOST_KMH} km/h")


@dataclass(frozen=True)
class FlywheelFigures:
    """The page's numbers; energies in J."""

    train_j: float
    #: What would reach the ring if it had room, and the room it has.
    offered_j: float
    room_j: float
    stored_j: float
    #: ``stored_j`` over ``offered_j``.
    taken: float
    #: The tension with the ring at its fullest, as a share of the strength; the energy's share too.
    strain: float
    rim_m_s: float
    rpm: float
    burst_rpm: float
    burst_j_kg: float
    #: The mass that would take the whole stop, kg.
    needed_kg: float
    back_kmh: float
    #: How long the ring is along its axle with a wall of :data:`WALL` of its radius, m.
    length_m: float


@dataclass(frozen=True)
class Moment:
    """The train's speed, m/s, its way since it began to brake, m, and where its energy is, J."""

    speed_m_s: float
    way_m: float
    moving_j: float
    wheel_j: float
    brakes_j: float
    lost_j: float


def burst_j_kg(material: str) -> float:
    """``σ/(2ρ)``: what a kilogram of a thin ring holds as it tears."""
    strength, density = MATERIALS[material]
    return RING_SHAPE * strength / density


def rim_speed(energy_j: float, ring_kg: float) -> float:
    """``v`` of ``E = ½·m·v²``, m/s."""
    return math.sqrt(2 * energy_j / ring_kg)


def rpm(rim_m_s: float, radius_m: float) -> float:
    """Turns a minute of a rim at ``rim_m_s``."""
    return rim_m_s / radius_m * 60 / (2 * math.pi)


def kept(hours: float, lost: float, within_h: float) -> float:
    """The share left after ``hours`` in a wheel that loses the share ``lost`` within ``within_h``, evenly
    in proportion to what it holds."""
    if hours < 0 or within_h <= 0 or not 0 <= lost < 1:
        raise ValueError("a time from naught on, and a share lost under one")
    return float((1 - lost) ** (hours / within_h))


def figures(s: Setup) -> FlywheelFigures:
    """The page's numbers for one stop and start."""
    _, density = MATERIALS[s.material]
    speed = s.speed_kmh / 3.6
    train = 0.5 * s.train_t * 1000 * speed**2
    offered = ONE_WAY * train
    burst = burst_j_kg(s.material)
    room = s.tension * burst * s.ring_kg
    stored = min(offered, room)
    rim = rim_speed(stored, s.ring_kg)
    return FlywheelFigures(
        train_j=train,
        offered_j=offered,
        room_j=room,
        stored_j=stored,
        taken=stored / offered,
        strain=stored / (burst * s.ring_kg),
        rim_m_s=rim,
        rpm=rpm(rim, s.radius_m),
        burst_rpm=rpm(math.sqrt(2 * burst), s.radius_m),
        burst_j_kg=burst,
        needed_kg=offered / (s.tension * burst),
        back_kmh=3.6 * math.sqrt(2 * ONE_WAY * stored / (s.train_t * 1000)),
        length_m=s.ring_kg / (density * 2 * math.pi * s.radius_m * WALL * s.radius_m),
    )


def round_s(s: Setup) -> float:
    """One run: braking, standing, leaving, rolling on."""
    return (s.speed_kmh + figures(s).back_kmh) / 3.6 / BRAKE_M_S2 + STAND_S + ROLL_S


def moment(s: Setup, t: float) -> Moment:
    """Where the train and its energy are ``t`` seconds after it began to brake."""
    if not t >= 0:
        raise ValueError("the time runs from naught on")
    f = figures(s)
    first = s.speed_kmh / 3.6
    mass = s.train_t * 1000
    braking = first / BRAKE_M_S2
    stop_m = first**2 / (2 * BRAKE_M_S2)
    if t < braking:
        speed = first - BRAKE_M_S2 * t
        moving = 0.5 * mass * speed**2
        given = f.train_j - moving
        wheel = min(ONE_WAY * given, f.room_j)
        used = wheel / ONE_WAY
        way = first * t - 0.5 * BRAKE_M_S2 * t**2
        return Moment(speed, way, moving, wheel, given - used, used - wheel)
    used = f.stored_j / ONE_WAY
    brakes = f.train_j - used
    last = f.back_kmh / 3.6
    since = max(0.0, t - braking - STAND_S)
    leaving = last / BRAKE_M_S2
    speed = min(last, BRAKE_M_S2 * since)
    way = stop_m + 0.5 * BRAKE_M_S2 * min(since, leaving) ** 2 + last * max(0.0, since - leaving)
    moving = 0.5 * mass * speed**2
    wheel = max(0.0, f.stored_j - moving / ONE_WAY)
    return Moment(speed, way, moving, wheel, brakes, f.train_j - moving - wheel - brakes)
