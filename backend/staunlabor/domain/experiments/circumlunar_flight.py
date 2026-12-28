"""Round the Moon and home by itself: a ship that coasts from the Earth round the Moon and back, and the one push that brings it home.

The exhibit is Apollo 13's way (the page ``freereturn``). A ship on a *free return* swings round behind the Moon and falls back to
the Earth without its engine. To land, Apollo 13 had left that way for one closer to the Moon, from which it would have missed the Earth;
after the accident the lander's engine pushed it back.

**The model.** The restricted problem of three bodies in one plane, as A. J. Schwaniger used it for these very paths (NASA TN D-1833, 1963):
Earth and Moon circle their common centre of mass, the ship pulls neither. Everything is reckoned in the frame that turns with the two, in which
they stand still, so the ship also feels the centrifugal and the Coriolis force (:func:`_pull`). Lengths in km from the centre of mass, the Moon
to the right, the turn anticlockwise, times in seconds.

**The steps** (:func:`_step`, :func:`_stride`): Runge and Kutta's method of the fourth order, each step a fixed share of the time in which one would
circle the nearer body where the ship is, so they are short beside the Earth and the Moon and long between.

**The free return** (:func:`_free_return`). Schwaniger's mirror: a way that crosses the line from the Earth through the Moon at a right angle comes back
as its own mirror image. The ship starts level, 6555 km from the Earth's centre (his 100 nautical miles), and has to come back a little lower, to meet
the air under 6.5°, so the crossing is a shade off the right angle. Two numbers, the speed behind the Moon and that shade, are found by Newton's
method from two ways flown away from the Moon, one of them the way out, backwards.

**The landing course** (:func:`_course`): 28 hours out, as on Apollo 13, a push along the path that lowers the passing height to 117 km (63.2 nautical
miles; Apollo 13 Mission Report, MSC-02680, table 4-III).

**The push home** (:func:`_needed`): the push along the path at a chosen hour after which the ship meets the air under 6.5°, by Newton's method from no push.

**The arrival** (:func:`_arrival`). Near the Earth only its pull counts: from the ship's energy and angular momentum at its lowest point follow speed and angle at
400,000 feet, 121.92 km, where NASA has the air begin. Home is an angle from 5.25° to 7.34°, the corridor of the dispersion analysis for Apollo 11
(MSC Internal Note 69-FM-180).

**What it leaves out.** The Moon's orbit is an ellipse, tilted; the page's distance, 404,400 km, is the Moon's as Apollo 13 passed (JPL Horizons). The real ways
left the plane, and the real pushes were not along the path: the first one took 7.1 m/s, not 4.9. The Sun, the flattened Earth, the
second engine burn, which shortened the way home by nine hours, and the small corrections after it.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace
from typing import Literal

Course = Literal["landing", "free"]
Outcome = Literal["home", "steep", "shallow", "miss", "moon"]
#: x, y and their rates, km and km/s, in the turning frame.
State = tuple[float, float, float, float]

#: Both bodies' pull, km³/s² (Wikipedia, "Standard gravitational parameter"), and their radii, km (the Earth's at the equator).
GM_EARTH = 398_600.4418
GM_MOON = 4_902.800118
EARTH_KM = 6378.137
MOON_KM = 1737.4
#: Where the ship starts, level, from the Earth's centre (Schwaniger).
START_KM = 6555.0
#: Where the air begins, 400,000 feet up, and the corridor below the horizontal: its shallow and its steep edge, and the aim.
AIR_KM = 121.92
CORRIDOR_DEG = (5.25, 7.34)
AIM_DEG = 6.5
#: The landing course: when it is taken, hours after the start, and how high above the Moon it passes.
TURN_H = 28.0
LOW_KM = 117.0

COURSES = ("landing", "free")
#: The bounds: the Moon's distance and the free return's height above the Moon, km; the push, m/s, and its hour.
DISTANCE_KM = (356_500.0, 406_700.0)
AIM_KM = (150.0, 5_000.0)
PUSH_M_S = (-10.0, 60.0)
PUSH_H = (28.0, 76.0)

#: A step's share of the time in which one circles the nearer body by a radian; the most steps of a way; how often a moment is halved.
SHARE = 0.02
MOST_STEPS = 6_000
HALVINGS = 50
#: Newton's method: its most rounds, the small changes by which it feels a slope (km/s and rad; m/s), and when it is there, km²/s.
ROUNDS = 14
FEEL = 1e-6
FEEL_M_S = 0.01
CLOSE = 1e-4
#: A first guess for the free return: the square of the speed, km²/s², that the ship would keep far from the Moon.
KEPT = 1.05
#: How long the drawing follows a ship that misses the Earth, s.
AFTER_S = 7_200.0


@dataclass(frozen=True)
class Setup:
    #: Whether the ship has taken the landing course or stays on the free return.
    course: Course = "landing"
    #: How far the Moon is, km.
    distance_km: float = 404_400.0
    #: How high above the Moon's surface the free return passes, km.
    aim_km: float = 770.0
    #: One more push along the path, m/s (a negative one brakes), and when, hours after the start.
    push_m_s: float = 0.0
    push_h: float = 58.8

    def __post_init__(self) -> None:
        if self.course not in COURSES:
            raise ValueError("course must be landing or free")
        bounds = {"distance_km": DISTANCE_KM, "aim_km": AIM_KM, "push_m_s": PUSH_M_S, "push_h": PUSH_H}
        for name, (low, high) in bounds.items():
            value = getattr(self, name)
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} must be {low:g} to {high:g}")


@dataclass(frozen=True)
class _Pair:
    """Earth and Moon: where they stand on the line, and how fast it turns, rad/s."""

    earth: float
    moon: float
    turn: float


@dataclass(frozen=True)
class Flight:
    outcome: Outcome
    #: Hour, and place from the Earth's centre, km, the Moon to the right: every step.
    path: tuple[tuple[float, float, float], ...]
    #: The lowest height above the Moon and its hour.
    moon_km: float
    moon_h: float
    #: The lowest height above the Earth on the way back, km (below naught: aimed at the ground), and the hour.
    earth_km: float | None
    home_h: float
    #: The angle under which it meets the air, below the horizontal, and the speed there, km/s.
    angle_deg: float | None
    entry_km_s: float | None


@dataclass(frozen=True)
class Figures:
    flight: Flight
    #: The start's speed, km/s, and the push onto the landing course, m/s (naught on the free return).
    launch_km_s: float
    turn_m_s: float
    #: The push that brings the ship home at the chosen hour, m/s, and how much it may be off from edge to edge; none within the bounds.
    needed_m_s: float | None
    window_m_s: float | None
    #: How long the same start would take to come back if there were no Moon, h.
    without_moon_h: float


def _pair(distance_km: float) -> _Pair:
    both = GM_EARTH + GM_MOON
    share = GM_MOON / both
    return _Pair(-share * distance_km, (1 - share) * distance_km, math.sqrt(both / distance_km**3))


def _pull(pair: _Pair, z: State) -> State:
    """The rates of place and speed: both pulls, the centrifugal and the Coriolis force."""
    x, y, u, v = z
    a, b, w = x - pair.earth, x - pair.moon, pair.turn
    r1, r2 = math.sqrt(a * a + y * y), math.sqrt(b * b + y * y)
    e, m = GM_EARTH / (r1 * r1 * r1), GM_MOON / (r2 * r2 * r2)
    return u, v, 2 * w * v + w * w * x - e * a - m * b, -2 * w * u + w * w * y - e * y - m * y


def _moved(z: State, k: State, h: float) -> State:
    return z[0] + h * k[0], z[1] + h * k[1], z[2] + h * k[2], z[3] + h * k[3]


def _step(pair: _Pair, z: State, h: float) -> State:
    k1 = _pull(pair, z)
    k2 = _pull(pair, _moved(z, k1, h / 2))
    k3 = _pull(pair, _moved(z, k2, h / 2))
    k4 = _pull(pair, _moved(z, k3, h))
    mean = [(k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]) / 6 for i in range(4)]
    return _moved(z, (mean[0], mean[1], mean[2], mean[3]), h)


def _far(z: State, body: float) -> float:
    a = z[0] - body
    return math.sqrt(a * a + z[1] * z[1])


def _stride(pair: _Pair, z: State) -> float:
    r1, r2 = _far(z, pair.earth), _far(z, pair.moon)
    return SHARE * min(math.sqrt(r1 * r1 * r1 / GM_EARTH), math.sqrt(r2 * r2 * r2 / GM_MOON))


def _receding(z: State, body: float) -> float:
    """More than naught while the ship moves away from a body."""
    return (z[0] - body) * z[2] + z[1] * z[3]


def _lowest(pair: _Pair, z: State, h: float, body: float) -> tuple[State, float]:
    """The lowest point over a body within one step ``h``, and how long after its start."""
    low, high = 0.0, h
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if _receding(_step(pair, z, middle), body) < 0:
            low = middle
        else:
            high = middle
    return _step(pair, z, high), high


def _touched(pair: _Pair, z: State, h: float) -> float:
    """When within a step ``h`` the ship meets the Moon's ground."""
    low, high = 0.0, h
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if _far(_step(pair, z, middle), pair.moon) > MOON_KM:
            low = middle
        else:
            high = middle
    return high


def _own(pair: _Pair, z: State) -> tuple[float, float]:
    """The speed as seen from the Earth without the turn, km/s."""
    return z[2] - pair.turn * z[1], z[3] + pair.turn * (z[0] - pair.earth)


def _excess(pair: _Pair, z: State, radius: float, angle_deg: float) -> float:
    """The angular momentum round the Earth over that of a ship of the same energy that crosses ``radius`` under ``angle_deg``."""
    u, v = _own(pair, z)
    energy = (u * u + v * v) / 2 - GM_EARTH / _far(z, pair.earth)
    speed = math.sqrt(2 * (energy + GM_EARTH / radius))
    return (z[0] - pair.earth) * v - z[1] * u - radius * speed * math.cos(math.radians(angle_deg))


def _back(pair: _Pair, z: State) -> tuple[State, float]:
    """From somewhere beyond the Earth's side to the lowest point over the Earth: the state there and the time, s."""
    t = 0.0
    for _ in range(MOST_STEPS):
        h = _stride(pair, z)
        after = _step(pair, z, h)
        if _receding(z, pair.earth) < 0 <= _receding(after, pair.earth) and _far(z, pair.earth) < pair.moon / 2:
            low, more = _lowest(pair, z, h, pair.earth)
            return low, t + more
        z, t = after, t + h
    raise ValueError("the ship does not come back")


def _behind(pair: _Pair, aim_km: float, speed: float, shade: float) -> State:
    """Behind the Moon, ``shade`` off the line, level over its ground, against the Moon's own way."""
    r, c, s = MOON_KM + aim_km, math.cos(shade), math.sin(shade)
    return pair.moon + r * c, r * s, speed * s, -speed * c


def _ends(pair: _Pair, aim_km: float, speed: float, shade: float) -> tuple[float, float, State]:
    """How far both ends of a way round the Moon are off: the arrival under 6.5° and the level start; and the start itself."""
    home, _ = _back(pair, _behind(pair, aim_km, speed, shade))
    # The way out, backwards, is the mirror image of a way home that begins at the mirrored place.
    start, _ = _back(pair, _behind(pair, aim_km, speed, -shade))
    ends = _excess(pair, home, EARTH_KM + AIR_KM, AIM_DEG), _excess(pair, start, START_KM, 0.0)
    return *ends, (start[0], -start[1], -start[2], start[3])


def _free_return(pair: _Pair, aim_km: float) -> State:
    """The start of the free return that passes ``aim_km`` over the Moon: Newton's method for both ends at once."""
    speed, shade = math.sqrt(2 * GM_MOON / (MOON_KM + aim_km) + KEPT), 0.0
    for _ in range(ROUNDS):
        f, g, start = _ends(pair, aim_km, speed, shade)
        if abs(f) + abs(g) < CLOSE:
            return start
        f1, g1, _ = _ends(pair, aim_km, speed + FEEL, shade)
        f2, g2, _ = _ends(pair, aim_km, speed, shade + FEEL)
        a, b, c, d = (f1 - f) / FEEL, (f2 - f) / FEEL, (g1 - g) / FEEL, (g2 - g) / FEEL
        whole = a * d - b * c
        speed, shade = speed - (d * f - b * g) / whole, shade - (a * g - c * f) / whole
    raise ValueError("no free return passes there")


def _pushed(pair: _Pair, z: State, push_m_s: float) -> State:
    """The same place, ``push_m_s`` faster along the path as seen from the Earth."""
    u, v = _own(pair, z)
    more = push_m_s / 1000 / math.sqrt(u * u + v * v)
    return z[0], z[1], z[2] + more * u, z[3] + more * v


def _coast(pair: _Pair, z: State, seconds: float) -> State:
    """The state so many seconds on."""
    left = seconds
    for _ in range(MOST_STEPS):
        h = _stride(pair, z)
        if h >= left:
            return _step(pair, z, left)
        z, left = _step(pair, z, h), left - h
    raise ValueError("too long a way")


def _passing(pair: _Pair, z: State) -> float:
    """The lowest height over the Moon from here on, km."""
    for _ in range(MOST_STEPS):
        h = _stride(pair, z)
        after = _step(pair, z, h)
        if _receding(z, pair.moon) < 0 <= _receding(after, pair.moon):
            return _far(_lowest(pair, z, h, pair.moon)[0], pair.moon) - MOON_KM
        z = after
    raise ValueError("the ship does not pass the Moon")


def _course(setup: Setup) -> tuple[_Pair, State, float]:
    """Earth and Moon, the start of the free return, and the push that turns it into the landing course, m/s."""
    pair = _pair(setup.distance_km)
    start = _free_return(pair, setup.aim_km)
    if setup.course == "free":
        return pair, start, 0.0
    there = _coast(pair, start, TURN_H * 3600)
    push = 0.0
    for _ in range(ROUNDS):
        off = _passing(pair, _pushed(pair, there, push)) - LOW_KM
        if abs(off) < CLOSE:
            break
        slope = (_passing(pair, _pushed(pair, there, push + FEEL_M_S)) - LOW_KM - off) / FEEL_M_S
        push -= off / slope
    return pair, start, push


def _at_push(setup: Setup, pair: _Pair, start: State, turn_m_s: float) -> State:
    """The state at the hour of the one more push, before it."""
    there = _pushed(pair, _coast(pair, start, TURN_H * 3600), turn_m_s)
    return _coast(pair, there, (setup.push_h - TURN_H) * 3600)


def _needed(pair: _Pair, there: State) -> tuple[float, float] | None:
    """The push along the path that brings the ship home from ``there``, m/s, and how much it may be off; ``None`` if it takes more
    than the page's bounds, or if a push no longer lowers the arrival, as behind the Moon."""

    def off(push: float) -> float:
        return _excess(pair, _back(pair, _pushed(pair, there, push))[0], EARTH_KM + AIR_KM, AIM_DEG)

    push = 0.0
    for _ in range(ROUNDS):
        here = off(push)
        slope = (off(push + FEEL_M_S) - here) / FEEL_M_S
        if slope >= 0:
            return None
        if abs(here) < CLOSE:
            return push, _corridor_width(pair, _back(pair, _pushed(pair, there, push))[0]) / -slope
        push -= here / slope
        if not PUSH_M_S[0] <= push <= PUSH_M_S[1]:
            return None
    return None


def _corridor_width(pair: _Pair, z: State) -> float:
    """The corridor from edge to edge as angular momentum, km²/s."""
    shallow, steep = CORRIDOR_DEG
    return _excess(pair, z, EARTH_KM + AIR_KM, steep) - _excess(pair, z, EARTH_KM + AIR_KM, shallow)


def _arrival(pair: _Pair, z: State) -> tuple[Outcome, float | None, float | None]:
    """At the lowest point over the Earth: how it ends, the angle and the speed at which the air was met, if it was."""
    air, r = EARTH_KM + AIR_KM, _far(z, pair.earth)
    if r >= air:
        return "miss", None, None
    u, v = _own(pair, z)
    speed = math.sqrt(u * u + v * v + 2 * GM_EARTH * (1 / air - 1 / r))
    level = abs((z[0] - pair.earth) * v - z[1] * u) / (air * speed)
    angle = math.degrees(math.acos(min(1.0, level)))
    shallow, steep = CORRIDOR_DEG
    outcome: Outcome = "shallow" if angle < shallow else "steep" if angle > steep else "home"
    return outcome, angle, speed


class _Way:
    """A way as it is flown: the state now, the time, s, the steps for the drawing, and how near the Moon it came, km from its centre."""

    def __init__(self, pair: _Pair, start: State) -> None:
        self.pair, self.z, self.t = pair, start, 0.0
        self.path = [(0.0, start[0] - pair.earth, start[1])]
        self.near, self.near_t = math.inf, 0.0

    def move(self, h: float) -> None:
        self.z, self.t = _step(self.pair, self.z, h), self.t + h
        self.path.append((self.t / 3600, self.z[0] - self.pair.earth, self.z[1]))

    def struck(self, h: float, after: State) -> bool:
        """Whether the ship meets the Moon's ground within the step ``h``; if so, it is there now."""
        moon = self.pair.moon
        if _receding(self.z, moon) < 0 <= _receding(after, moon) and _far(self.z, moon) < moon / 2:
            low, more = _lowest(self.pair, self.z, h, moon)
            if _far(low, moon) < self.near:
                self.near, self.near_t = _far(low, moon), self.t + more
                h = more
        if min(self.near, _far(after, moon)) >= MOON_KM:
            return False
        self.move(_touched(self.pair, self.z, h))
        self.near, self.near_t = MOON_KM, self.t
        return True

    def ended(self, outcome: Outcome, home_h: float, earth: float | None = None) -> Flight:
        return Flight(outcome, tuple(self.path), self.near - MOON_KM, self.near_t / 3600, earth, home_h, None, None)


def _fly(pair: _Pair, start: State, pushes: tuple[tuple[float, float], ...]) -> Flight:
    """The whole way from the start, with a push (hour, m/s) here and there, to the lowest point over the Earth or the Moon's ground."""
    way, waiting = _Way(pair, start), list(pushes)
    for _ in range(MOST_STEPS):
        h = _stride(pair, way.z)
        if waiting and way.t + h >= waiting[0][0] * 3600:
            hour, push = waiting.pop(0)
            way.move(hour * 3600 - way.t)
            way.z = _pushed(pair, way.z, push)
            continue
        after = _step(pair, way.z, h)
        if way.struck(h, after):
            return way.ended("moon", way.t / 3600)
        # Only once it has passed the Moon: at the start, level over the Earth, rounding decides whether it rises or sinks.
        if way.near < math.inf and _receding(way.z, pair.earth) < 0 <= _receding(after, pair.earth):
            low, more = _lowest(pair, way.z, h, pair.earth)
            way.move(more)
            outcome, angle, speed = _arrival(pair, low)
            home_h = way.t / 3600
            if outcome == "miss":
                _follow(way)
            flight = way.ended(outcome, home_h, _far(low, pair.earth) - EARTH_KM)
            return replace(flight, angle_deg=angle, entry_km_s=speed)
        way.move(h)
    raise ValueError("the ship does not come back")


def _follow(way: _Way) -> None:
    """Two hours more past the Earth, for the drawing."""
    end = way.t + AFTER_S
    while way.t < end:
        way.move(min(_stride(way.pair, way.z), end - way.t))


def figures(setup: Setup) -> Figures:
    """The flight of a setup, the push that would bring it home, and the way without a Moon."""
    pair, start, turn = _course(setup)
    needed = _needed(pair, _at_push(setup, pair, start, turn))
    u, v = _own(pair, start)
    r = _far(start, pair.earth)
    # An ellipse's half long axis from its energy, and from that its time (Kepler's third law).
    half = 1 / (2 / r - (u * u + v * v) / GM_EARTH)
    return Figures(
        flight=_fly(pair, start, ((TURN_H, turn), (setup.push_h, setup.push_m_s))),
        launch_km_s=math.sqrt(u * u + v * v),
        turn_m_s=turn,
        needed_m_s=needed[0] if needed else None,
        window_m_s=needed[1] if needed else None,
        without_moon_h=2 * math.pi * math.sqrt(half**3 / GM_EARTH) / 3600,
    )


def misses(setup: Setup, pushes_m_s: tuple[float, ...]) -> list[float | None]:
    """The lowest height over the Earth after each of these pushes in place of the setup's, km; ``None`` where the ship strikes the Moon."""
    pair, start, turn = _course(setup)
    return [_fly(pair, start, ((TURN_H, turn), (setup.push_h, push))).earth_km for push in pushes_m_s]
