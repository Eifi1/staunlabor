"""The stone that skips over water (the page ``stoneskip``): a flat disc thrown low, its front edge raised, touches the
water with its rear edge, pushes water down, is pushed up, and leaves again, until it no longer gets out.

**The force** (:func:`_touch`). S. Nagahiro and Y. Hayakawa, "A theoretical and numerical approach to 'magic angle' of
stone skipping" (arXiv:physics/0411125, 2004), after Birkhoff and others (1944): the water presses at right angles to
the disc's face, with ``F = ½·C·ρ·S·(v·n)²``, ``n`` the face's normal, ``S`` the part of the disc below the level of
the undisturbed water; no force where the face meets air. ``C`` = 1.4 is theirs, from one of their own simulations of
the water, not from a measurement. The wet part of a round disc is L. Bocquet's ("The physics of stone skipping", Am. J.
Phys. 71, 150, arXiv:physics/0210015): ``S = R²·[arccos(1 − s/R) − (1 − s/R)·√(1 − (1 − s/R)²)]``.

**The motion.** The spin holds the tilt ``α``, so along the face only gravity acts and that speed falls by ``g·sin α`` a
second; across it, ``ẇ = ½·C·ρ·S·w²/M − g·cos α``. One equation is left for the time loop: fourth-order Runge-Kutta,
:data:`STEPS_A_RADIUS` steps while the thrown disc covers its own radius, the leaving of the water read off straight
between two steps. Between two touches the disc flies as any thrown thing, without air: it comes down as fast as it went
up, ``2·v_x·v_z/g`` further on.

**What ends it** (:func:`follow`). It skips when its rear edge comes back to the level of the water, their criterion A.
It sinks when it has turned downwards again under water, or its rear edge is a whole diameter down (the
second is this page's own bound). On the way in it meets the water steeper than on the way
out, ``v·sin(α + β)`` against ``v·sin(α − β)``, so each touch gives back less upward speed than it took, and it ends
planing, still fast. The model has no friction
along the face to stop that, so the drawing leaves it :data:`GLIDE_S` after it touched for the last time. Bocquet has
the end otherwise (his section VI.A): his stone rebounds "elastically" upwards, and each touch, friction along the face
included, uses up forward speed until none is left. The page says so.

**The spin** (:func:`spin_limit`). Bocquet's estimate, "merely qualitative": each touch tips the disc by about
``g/(R·ω²)``, so after about ``R·ω²/g`` touches it topples. Only the count is cut there; within a touch the tilt is held.

**The page's disc** is the one of C. Clanet, F. Hersen and L. Bocquet's experiment (Nature 427, 29, 2004) as Nagahiro and
Hayakawa give it, radius over thickness 9.1 and 2.7 times as dense as water; its 5 cm across are this page's reading of
it (they give only the ratio), and with them the engine draws their curve A again to 2 %. The model needs more
speed than the experiment did: 3.2 m/s against 2.6 at 20 degrees (:data:`MEASURED`, read off their figure 3).

**What it leaves out.** The splash and the hollow behind the disc, waves already on the water, the water's friction along
the face, the disc's thickness as it dips, the air, the tilt's change within a touch.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass, replace

#: Standard gravity, m/s²; water's density, kg/m³; how many times denser the disc is (Nagahiro and Hayakawa).
G = 9.80665
WATER_KG_M3 = 1000.0
DENSER = 2.7
#: The pressure's coefficient (Nagahiro and Hayakawa, from their simulation at 20 and 20 degrees).
PRESSURE = 1.4

#: The bounds: the slowest first touch, m/s (the fastest is :data:`SEARCH_M_S`); the way down and the tilt against the water, degrees; across and
#: thickness, m; turns a second.
SLOWEST_M_S = 1.0
FLATTEST_DEG, STEEPEST_DEG = 2.0, 80.0
LEAST_TILT_DEG, MOST_TILT_DEG = 2.0, 70.0
SMALLEST_M, LARGEST_M = 0.03, 0.12
THINNEST_M, THICKEST_M = 0.002, 0.015
MOST_SPIN_HZ = 20.0

#: Steps while the thrown disc covers its own radius, and which of them are kept for the drawing.
STEPS_A_RADIUS = 20
KEEP = 5
#: How long the last touch is followed at most, s: without friction along its face the model's disc planes on for seconds.
GLIDE_S = 0.3
#: The halvings of the search for the least speed, and the fastest throw it tries, m/s.
HALVINGS = 24
SEARCH_M_S = 40.0

#: The experiment's least speeds: tilt in degrees and m/s, at 20 degrees down (Clanet, Hersen and Bocquet, read off
#: figure 3 of Nagahiro and Hayakawa, to about half a degree and 0.05 m/s).
MEASURED = ((4.0, 5.0), (5.0, 3.5), (10.0, 3.0), (20.0, 2.6), (24.0, 2.6), (36.0, 3.0), (42.0, 3.6), (52.0, 5.0))
MEASURED_DOWN_DEG = 20.0


@dataclass(frozen=True)
class Throw:
    #: At the first touch: the speed, how steeply it comes down, how far the front edge is raised.
    speed_m_s: float = 12.0
    down_deg: float = 10.0
    tilt_deg: float = 20.0
    #: The disc: across and thickness, and its turns a second.
    diameter_m: float = 0.05
    thickness_m: float = 0.00275
    spin_hz: float = 14.0

    def __post_init__(self) -> None:
        for value, low, high, what in (
            (self.speed_m_s, SLOWEST_M_S, SEARCH_M_S, "the stone flies at {:g} to {:g} m/s"),
            (self.down_deg, FLATTEST_DEG, STEEPEST_DEG, "the stone comes down at {:g} to {:g} degrees"),
            (self.tilt_deg, LEAST_TILT_DEG, MOST_TILT_DEG, "the stone is tilted by {:g} to {:g} degrees"),
            (self.diameter_m, SMALLEST_M, LARGEST_M, "the stone is {:g} to {:g} m across"),
            (self.thickness_m, THINNEST_M, THICKEST_M, "the stone is {:g} to {:g} m thick"),
            (self.spin_hz, 0.0, MOST_SPIN_HZ, "the stone turns {:g} to {:g} times a second"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(what.format(low, high))


@dataclass(frozen=True)
class Touch:
    #: Where and when its rear edge meets the water, counted from the first touch, m and s.
    at_m: float
    at_s: float
    #: How fast it comes: forwards and downwards, m/s.
    forward_m_s: float
    down_m_s: float
    #: Whether it gets out again, after how long, how much further on, and how fast then: forwards and upwards.
    out: bool
    lasts_s: float
    covers_m: float
    forward_out_m_s: float
    up_m_s: float
    #: The largest force of the water over the disc's weight.
    load: float
    #: Along the way: seconds, metres on, metres above the water, the force over the weight.
    points: list[list[float]]


@dataclass(frozen=True)
class Flight:
    touches: list[Touch]
    #: ``sinks`` or ``topples``: how the last touch ends.
    ending: str


def mass_kg(throw: Throw) -> float:
    """``M = ϱ·π·R²·d``."""
    return DENSER * WATER_KG_M3 * math.pi * (throw.diameter_m / 2) ** 2 * throw.thickness_m


def wet_m2(throw: Throw, depth_m: float) -> float:
    """The disc's part below the water's level, its rear edge ``depth_m`` down (Bocquet's equation 9)."""
    radius = throw.diameter_m / 2
    way = depth_m / math.sin(math.radians(throw.tilt_deg)) / radius
    if way <= 0:
        return 0.0
    if way >= 2:
        return math.pi * radius**2
    rest = 1 - way
    return radius**2 * (math.acos(rest) - rest * math.sqrt(1 - rest * rest))


def _touch(throw: Throw, forward: float, down: float, at: tuple[float, float], to_the_end: bool) -> Touch:
    """One touch, the disc coming at ``forward`` and ``down``: until it is out, or has turned downwards again under
    water; with ``to_the_end`` on from there until its rear edge is a diameter down or :data:`GLIDE_S` have passed."""
    s, c = math.sin(math.radians(throw.tilt_deg)), math.cos(math.radians(throw.tilt_deg))
    mass = mass_kg(throw)
    step = throw.diameter_m / 2 / (STEPS_A_RADIUS * throw.speed_m_s)
    # Along the face (forwards and up), and across it (up and back).
    along, across = forward * c - down * s, -down * c - forward * s

    def height(t: float, way: float) -> float:
        return (along * t - G * s * t * t / 2) * s + way * c

    def push(z: float, w: float) -> float:
        return PRESSURE * WATER_KG_M3 * wet_m2(throw, -z) * w * w / 2 / mass if w < 0 else 0.0

    def rate(t: float, way: float, w: float) -> float:
        return push(height(t, way), w) - G * c

    n, t, way, w, z, up, load = 0, 0.0, 0.0, across, 0.0, -down, 0.0
    points = [[0.0, 0.0, 0.0, 0.0]]
    out = turned = done = False
    while not done:
        a1 = rate(t, way, w)
        w2 = w + step / 2 * a1
        a2 = rate(t + step / 2, way + step / 2 * w, w2)
        w3 = w + step / 2 * a2
        a3 = rate(t + step / 2, way + step / 2 * w2, w3)
        w4 = w + step * a3
        a4 = rate(t + step, way + step * w3, w4)
        n += 1
        now, way_now = n * step, way + step / 6 * (w + 2 * w2 + 2 * w3 + w4)
        w_now = w + step / 6 * (a1 + 2 * a2 + 2 * a3 + a4)
        z_now = height(now, way_now)
        up_now = (along - G * s * now) * s + w_now * c
        if z_now >= 0:
            # Out of the water within this step: when, straight between the two.
            part = z / (z - z_now) if n > 1 else 1.0
            now, way_now, w_now = t + part * step, way + part * (way_now - way), w + part * (w_now - w)
            z_now, up_now = 0.0, (along - G * s * now) * s + w_now * c
            out = done = True
        elif -z_now >= throw.diameter_m:
            done = True
        elif up > 0 >= up_now:
            turned = True
        done = done or (turned and (now >= GLIDE_S or not to_the_end))
        t, way, w, z, up = now, way_now, w_now, z_now, up_now
        force = push(z, w) / G
        load = max(load, force)
        if done or n % KEEP == 0:
            points.append([t, (along * t - G * s * t * t / 2) * c - way * s, z, force])
    forwards = (along - G * s * t) * c - w * s
    return Touch(at[0], at[1], forward, down, out, t, points[-1][1], forwards, up, load, points)


def spin_limit(throw: Throw) -> float:
    """``R·ω²/g``: about how many touches the spin holds the tilt for (Bocquet's equation 25)."""
    return throw.diameter_m / 2 * (2 * math.pi * throw.spin_hz) ** 2 / G


def follow(throw: Throw) -> Flight:
    """The whole throw, touch by touch, the last one until the stone is under."""
    forward = throw.speed_m_s * math.cos(math.radians(throw.down_deg))
    down = throw.speed_m_s * math.sin(math.radians(throw.down_deg))
    at = (0.0, 0.0)
    touches: list[Touch] = []
    held = math.floor(spin_limit(throw))
    while len(touches) < held:
        touch = _touch(throw, forward, down, at, to_the_end=True)
        touches.append(touch)
        if not touch.out:
            return Flight(touches, "sinks")
        forward, down = touch.forward_out_m_s, touch.up_m_s
        air = 2 * down / G
        at = (at[0] + touch.covers_m + forward * air, at[1] + touch.lasts_s + air)
    touches.append(Touch(at[0], at[1], forward, down, False, 0.0, 0.0, forward, -down, 0.0, [[0.0, 0.0, 0.0, 0.0]]))
    return Flight(touches, "topples")


def skips(throw: Throw) -> int:
    """How many times the stone leaves the water; as :func:`follow`, without the way down at the end."""
    forward = throw.speed_m_s * math.cos(math.radians(throw.down_deg))
    down = throw.speed_m_s * math.sin(math.radians(throw.down_deg))
    held = math.floor(spin_limit(throw))
    for count in range(held):
        touch = _touch(throw, forward, down, (0.0, 0.0), to_the_end=False)
        if not touch.out:
            return count
        forward, down = touch.forward_out_m_s, touch.up_m_s
    return held


def skips_by_tilt(throw: Throw, tilts_deg: Sequence[float]) -> list[int]:
    """The same throw at other tilts: how many times it leaves the water."""
    return [skips(replace(throw, tilt_deg=tilt)) for tilt in tilts_deg]


def _once(throw: Throw, speed_m_s: float) -> bool:
    """Whether the tilted stone, thrown at ``speed_m_s``, leaves the water at least once, its tilt held."""
    angle = math.radians(throw.down_deg)
    thrown = replace(throw, speed_m_s=speed_m_s)
    return _touch(thrown, speed_m_s * math.cos(angle), speed_m_s * math.sin(angle), (0.0, 0.0), to_the_end=False).out


def least_speed_m_s(throw: Throw) -> float | None:
    """The least speed at which the stone skips once at these angles, its tilt held; ``None`` where
    :data:`SEARCH_M_S` is not enough."""
    low, high = SLOWEST_M_S, SEARCH_M_S
    if not _once(throw, high):
        return None
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if _once(throw, middle):
            high = middle
        else:
            low = middle
    return high


@dataclass(frozen=True)
class Valley:
    #: The least speed at each tilt asked for, m/s, coming down as the experiment's disc did.
    least_m_s: list[float | None]
    #: The experiment's: tilt, degrees, and m/s.
    measured: tuple[tuple[float, float], ...]


def valley(throw: Throw, tilts_deg: Sequence[float]) -> Valley:
    """The least speed over the tilt for the thrown disc at :data:`MEASURED_DOWN_DEG`, beside the measured ones."""
    as_measured = replace(throw, down_deg=MEASURED_DOWN_DEG)
    return Valley([least_speed_m_s(replace(as_measured, tilt_deg=tilt)) for tilt in tilts_deg], MEASURED)


def carry_speed_m_s(throw: Throw) -> float:
    """``√(2·M·g/(C·ρ·π·R²·sin²α·cos α))``: the level speed at which the whole wet face just carries the weight."""
    s, c = math.sin(math.radians(throw.tilt_deg)), math.cos(math.radians(throw.tilt_deg))
    face = math.pi * (throw.diameter_m / 2) ** 2
    return math.sqrt(2 * mass_kg(throw) * G / (PRESSURE * WATER_KG_M3 * face * s * s * c))


@dataclass(frozen=True)
class StoneskipFigures:
    skips: int
    ending: str
    #: From the first touch to the last, m.
    way_m: float
    #: From leaving the water to the next touch, the first time, m; none for a stone that does not get out.
    first_hop_m: float | None
    #: The first touch: how long, s, and the forward speed it costs, m/s, if the stone gets out (else only the page's
    #: own :data:`GLIDE_S` ends it); the largest force over the weight, none for a stone that topples there.
    first_touch_s: float | None
    load: float | None
    lost_m_s: float | None
    #: The forward speed at the last touch, m/s.
    last_m_s: float
    least_m_s: float | None
    carry_m_s: float
    #: About how many touches the spin holds the tilt for.
    held_touches: float
    mass_kg: float


def figures(throw: Throw, flight: Flight) -> StoneskipFigures:
    """The page's numbers for a throw and its ``flight``."""
    first, last = flight.touches[0], flight.touches[-1]
    return StoneskipFigures(
        skips=len(flight.touches) - 1,
        ending=flight.ending,
        way_m=last.at_m,
        first_hop_m=2 * first.forward_out_m_s * first.up_m_s / G if first.out else None,
        first_touch_s=first.lasts_s if first.out else None,
        load=first.load if first.lasts_s > 0 else None,
        lost_m_s=first.forward_m_s - first.forward_out_m_s if first.out else None,
        last_m_s=last.forward_m_s,
        least_m_s=least_speed_m_s(throw),
        carry_m_s=carry_speed_m_s(throw),
        held_touches=spin_limit(throw),
        mass_kg=mass_kg(throw),
    )
