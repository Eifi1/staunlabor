"""A jump on a scale (the page ``forceplate``): what the scale shows from standing still to standing still again, and what
its curve says about the jump.

Someone stands on a scale that follows every instant, as a force plate does, dips, pushes off, flies and lands. The scale
shows the ground's push, ``F = m·(g + a)``: less than the weight while the body lets itself fall, more while it brakes and
pushes, naught in the air. Everything is up and down only; heights are those of the centre of mass, from where it is in
standing.

**The curve** (a model of N. P. Linthorne, "Analysis of standing vertical jumps using a force platform", *American Journal
of Physics* 69 (2001), 1198–1204, figure 2; ``f = F/(m·g)``). *Letting go*: ``f`` falls on half a cosine wave from 1 to the
least reading ``l`` in ``T₁``. *Braking*: it rises on half a cosine wave to the greatest reading ``p`` in ``T₂`` (the body
sinks ever faster until ``f`` passes 1, and only from there is it slowed; the page calls the part catching oneself); at its end
the body is at its lowest, at rest (in the figure "the ground reaction force is close to maximum" there). *Pushing*:
``f = p·(1 − s⁵)`` in ``T₃``; the fifth power is ours, chosen so that the fall is as late and steep as in the figure. The
visitor sets ``l``, ``p`` and how deep the body dips; the times follow. The feet leave the ground where the centre is
9 cm above standing, on tiptoe (read off the figure), so that height and force give the push its time and its speed.

**The flight** (Linthorne, equations 2 and 3): ``h = v²/(2g)``; a clock that takes landing for the mirror of the take-off
reckons ``g·t²/8`` and comes out too high when the body lands lower than it left.

**The landing** is ours: ``f = s + q·sin πs`` until the body is at its lowest again, at rest, then a second in which it
stands up. The sharp peak in the first hundredths of a second of a real landing is not in it.

**Left out:** the air, sideways motion, swinging arms, whether the legs are strong enough for the reading asked of them
from that depth, and the sluggishness of a bathroom scale.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

G = 9.80665
#: How far the centre of mass is above standing as the feet leave the ground, m (read off Linthorne's figure 2d).
TIPTOE_M = 0.09
#: The push falls off as ``1 − s⁵``.
END_POWER = 5
#: How long the body takes to stand up after the landing, s (assumed).
RISE_S = 1.0

MASS_KG = (30.0, 120.0)
LEAST = (0.1, 0.9)
MOST = (2.2, 3.2)
DEPTH_CM = (10.0, 45.0)
LOWER_CM = (0.0, 4.0)
GIVE_CM = (15.0, 45.0)


@dataclass(frozen=True)
class Setup:
    """The jumper's mass; the least and the greatest reading before the flight, as shares of the weight; how deep the
    body dips; how much lower than it left the centre is at touchdown; how far below standing the landing gives."""

    mass_kg: float = 70.0
    least: float = 0.25
    most: float = 2.8
    depth_cm: float = 26.0
    lower_cm: float = 0.0
    give_cm: float = 30.0

    def __post_init__(self) -> None:
        for value, (low, high), what in (
            (self.mass_kg, MASS_KG, "the jumper has 30 to 120 kg"),
            (self.least, LEAST, "the least reading is 0.1 to 0.9 of the weight"),
            (self.most, MOST, "the greatest reading is 2.2 to 3.2 times the weight"),
            (self.depth_cm, DEPTH_CM, "the body dips by 10 to 45 cm"),
            (self.lower_cm, LOWER_CM, "the body lands 0 to 4 cm lower than it left"),
            (self.give_cm, GIVE_CM, "the landing gives 15 to 45 cm"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(what)


@dataclass(frozen=True)
class Times:
    """How long each part lasts, s."""

    dip_s: float
    brake_s: float
    push_s: float
    flight_s: float
    landing_s: float
    rise_s: float


@dataclass(frozen=True)
class Moment:
    """The part of the jump, the reading as a share of the weight, the speed upwards, the centre's height above standing,
    and how high the feet are."""

    part: str
    share: float
    speed_m_s: float
    height_m: float
    feet_m: float


@dataclass(frozen=True)
class Figures:
    """What the page shows: readings, kg; the take-off's speed; the height flown and the one a clock reckons; times, the
    last bit of the push with less than the weight among them; the momentum each part gives or takes, N·s; the mean
    reading from standing to standing."""

    least_kg: float
    most_kg: float
    landing_kg: float
    takeoff_m_s: float
    height_m: float
    clock_m: float
    contact_s: float
    last_s: float
    flight_s: float
    total_s: float
    push_ns: float
    flight_ns: float
    landing_ns: float
    mean_kg: float


def _half_wave(s: float) -> tuple[float, float, float]:
    """``(1 − cos πs)/2``, from 0 to 1, with its first and second integral."""
    turn = 1 - math.cos(math.pi * s)
    return turn / 2, s / 2 - math.sin(math.pi * s) / (2 * math.pi), s * s / 4 - turn / (2 * math.pi**2)


def _ratio(s: Setup) -> float:
    """``T₂/T₁``: the braking takes away the speed that letting go has given."""
    return (1 - s.least) / (s.least + s.most - 2)


def _dip(s: Setup) -> float:
    """``T₁``: with it the body is just ``depth_cm`` lower when it comes to rest."""
    r = _ratio(s)
    _, once, twice = _half_wave(1.0)
    let_go = 1 - s.least
    fallen = let_go * twice + let_go * once * r - r * r * ((s.most - s.least) * twice - let_go / 2)
    return math.sqrt(s.depth_cm / 100 / (G * fallen))


def _push(s: Setup) -> tuple[float, float]:
    """``T₃`` and the take-off's speed: from the lowest point to tiptoe."""
    n = END_POWER
    twice = s.most * (0.5 - 1 / ((n + 1) * (n + 2))) - 0.5
    time = math.sqrt((s.depth_cm / 100 + TIPTOE_M) / (G * twice))
    return time, G * time * (s.most * n / (n + 1) - 1)


def _touchdown(s: Setup) -> float:
    """The speed downwards as the feet meet the ground again."""
    _, up = _push(s)
    return math.sqrt(up * up + 2 * G * s.lower_cm / 100)


def _landing(s: Setup) -> tuple[float, float]:
    """The landing's time and the ``q`` of ``f = s + q·sin πs``: together they stop the body just ``give_cm`` below
    standing."""
    down = _touchdown(s)
    way = TIPTOE_M - s.lower_cm / 100 + s.give_cm / 100
    time = 6 / G * (math.sqrt(down * down / 4 + G * way / 3) - down / 2)
    return time, math.pi * (down / (2 * G * time) + 0.25)


def times(s: Setup) -> Times:
    dip = _dip(s)
    push, up = _push(s)
    return Times(
        dip_s=dip,
        brake_s=dip * _ratio(s),
        push_s=push,
        flight_s=(up + _touchdown(s)) / G,
        landing_s=_landing(s)[0],
        rise_s=RISE_S,
    )


def _on_the_way_down(s: Setup, t: Times, at: float) -> Moment:
    """Letting go, then braking."""
    let_go = 1 - s.least
    if at < t.dip_s:
        now, once, twice = _half_wave(at / t.dip_s)
        speed, height = -G * t.dip_s * let_go * once, -G * t.dip_s**2 * let_go * twice
        return Moment("dip", 1 - let_go * now, speed, height, 0.0)
    _, whole, sunk = _half_wave(1.0)
    speed, height = -G * t.dip_s * let_go * whole, -G * t.dip_s**2 * let_go * sunk
    u = (at - t.dip_s) / t.brake_s
    now, once, twice = _half_wave(u)
    rise = s.most - s.least
    height += speed * t.brake_s * u + G * t.brake_s**2 * (rise * twice - let_go * u * u / 2)
    speed += G * t.brake_s * (rise * once - let_go * u)
    return Moment("brake", s.least + rise * now, speed, height, 0.0)


def _pushing(s: Setup, t: Times, at: float) -> Moment:
    n, u = END_POWER, at / t.push_s
    speed = G * t.push_s * (s.most * (u - u ** (n + 1) / (n + 1)) - u)
    climbed = G * t.push_s**2 * (s.most * (u * u / 2 - u ** (n + 2) / ((n + 1) * (n + 2))) - u * u / 2)
    return Moment("push", s.most * (1 - u**n), speed, climbed - s.depth_cm / 100, 0.0)


def _flying(s: Setup, t: Times, at: float) -> Moment:
    """In the air; the legs shorten evenly to the length with which they land."""
    _, up = _push(s)
    risen = up * at - G * at * at / 2
    feet = risen + s.lower_cm / 100 * at / t.flight_s
    return Moment("flight", 0.0, up - G * at, TIPTOE_M + risen, max(0.0, feet))


def _landing_moment(s: Setup, t: Times, at: float) -> Moment:
    time, q = t.landing_s, _landing(s)[1]
    u, turn = at / time, math.pi * at / time
    gained = u * u / 2 - u + q * (1 - math.cos(turn)) / math.pi
    fallen = u**3 / 6 - u * u / 2 + q * (u - math.sin(turn) / math.pi) / math.pi
    down = _touchdown(s)
    height = TIPTOE_M - s.lower_cm / 100 - down * at + G * time * time * fallen
    return Moment("landing", u + q * math.sin(turn), G * time * gained - down, height, 0.0)


def _standing_up(s: Setup, t: Times, at: float) -> Moment:
    """One wave of the reading round the weight, first above and then below it."""
    turn, whole = 2 * math.pi * at / t.rise_s, 2 * math.pi
    give = s.give_cm / 100
    swing = whole * give / (G * t.rise_s**2)
    speed = give / t.rise_s * (1 - math.cos(turn))
    return Moment("rise", 1 + swing * math.sin(turn), speed, give * (turn - math.sin(turn)) / whole - give, 0.0)


def moment(s: Setup, at_s: float) -> Moment:
    """The jump ``at_s`` seconds after the body begins to let go; standing still after its end."""
    if not (math.isfinite(at_s) and at_s >= 0):
        raise ValueError("a moment is naught or more seconds after the start")
    t = times(s)
    at = at_s
    if at < t.dip_s + t.brake_s:
        return _on_the_way_down(s, t, at)
    at -= t.dip_s + t.brake_s
    for part, lasts in (
        (_pushing, t.push_s),
        (_flying, t.flight_s),
        (_landing_moment, t.landing_s),
        (_standing_up, t.rise_s),
    ):
        if at < lasts:
            return part(s, t, at)
        at -= lasts
    return Moment("stand", 1.0, 0.0, 0.0, 0.0)


def figures(s: Setup) -> Figures:
    """The page's numbers. The mean reading is added up from the areas under the six parts of the curve."""
    t = times(s)
    _, up = _push(s)
    down = _touchdown(s)
    _, q = _landing(s)
    # Where s + q·sin πs is greatest its slope is naught.
    top = math.acos(-1 / (math.pi * q)) / math.pi
    contact = t.dip_s + t.brake_s + t.push_s
    total = contact + t.flight_s + t.landing_s + t.rise_s
    n = END_POWER
    area = t.dip_s * (1 + s.least) / 2 + t.brake_s * (s.least + s.most) / 2 + t.push_s * s.most * n / (n + 1)
    area += t.landing_s * (0.5 + 2 * q / math.pi) + t.rise_s
    return Figures(
        least_kg=s.mass_kg * s.least,
        most_kg=s.mass_kg * s.most,
        landing_kg=s.mass_kg * (top + q * math.sin(math.pi * top)),
        takeoff_m_s=up,
        height_m=up * up / (2 * G),
        clock_m=G * t.flight_s**2 / 8,
        contact_s=contact,
        last_s=t.push_s * (1 - (1 - 1 / s.most) ** (1 / n)),
        flight_s=t.flight_s,
        total_s=total,
        push_ns=s.mass_kg * up,
        flight_ns=-s.mass_kg * G * t.flight_s,
        landing_ns=s.mass_kg * down,
        mean_kg=s.mass_kg * area / total,
    )
