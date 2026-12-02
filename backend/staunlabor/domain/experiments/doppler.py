"""Doppler and the sonic boom: a horn sounds higher as it comes, lower as it
goes; faster than sound, it overtakes its own waves and a cone forms.

The exhibit is a car with a horn driving past a listener who stands beside a
straight road. As it comes the note is higher than the horn's own, as it goes
lower, and the drop is quick when the listener stands close to the road and
slow when far from it. Make the car faster than sound and the listener hears
nothing at all until a cone of piled-up fronts sweeps over them: the boom.

**The fronts.** The horn sends out its sound at every instant from where the
car is then, and each bit of it spreads as a circle at the speed of sound
``c``, whatever the car does after. A car at ``v`` crowds the circles ahead of
it and spreads them behind; faster than sound it outruns them, and the circles
touch a cone whose half-angle ``α`` has ``sin α = c/v``, at the car's tip.

**The pitch heard.** What the listener hears at a time ``t`` left the horn at
an earlier time ``τ``, when the car was at ``x = v·τ``, a distance
``r(τ) = √((v·τ)² + d²)`` away (``d`` the listener's distance from the road):
``t = τ + r(τ)/c``, the time of arrival. Squared, that is a quadratic in ``τ``,
solved here in closed form. Two crests a short ``Δτ`` apart arrive
``Δt = Δτ·(1 − (v/c)·cos θ)`` apart, ``θ`` the angle between the car's way and
the line from the car to the listener at ``τ``: so the pitch heard is
``f′ = f·c/(c − v·cos θ)``. Far ahead (``cos θ = 1``) that is ``f·c/(c − v)``,
far behind ``f·c/(c + v)``, and the bit sent out at the closest point
(``cos θ = 0``) is heard at the horn's own ``f`` — but only ``d/c`` after the car
passed, when it is ``v·d/c`` further on. At the instant the car is right in
front of the listener the pitch is still ``f/(1 − (v/c)²)``.

Faster than sound, the arrival time has a least value: before it nothing has
arrived, at it the fronts from the one point where ``cos θ = c/v`` all arrive
at once (the cone passing over), and after it two bits arrive together, one
sent while the car came, heard backwards, and one sent as it left.

**What it leaves out.** The air's own motion (wind) and the listener's: the
listener stands still in still air. The sound's loudness is only spread over a
sphere, ``1/r`` beyond ``NEAR_M``; the crowding that makes an approaching source
louder as well as higher, the air's absorption of high notes and the road's
echo are left out, and so is the car's size. The boom is the piling-up of the
horn's own fronts: a real sonic boom is the pressure jump of the shock wave the
car's body pushes through the air (an N-wave), which a point source cannot
make. Sound travels at 343 m/s, dry air at 20 °C, and the waves are a linear
sound field: no shock, however loud.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The speed of sound in dry air at 20 °C, m/s.
SOUND_M_S = 343.0
#: m/s to km/h.
KMH_PER_M_S = 3.6
#: The exhibit's car: 100 km/h.
EXHIBIT_SPEED_M_S = 100 / KMH_PER_M_S
#: The horn's pitch: concert A.
HORN_HZ = 440.0
#: How far the listener stands from the road, m.
EXHIBIT_DISTANCE_M = 20.0
#: The road the page draws, this far either side of the listener, m; a pass
#: is shown while the car is on it.
ROAD_M = 150.0
#: The longest half of a pass, s: a car slower than 10 m/s would take longer
#: to cross the road than a reader watches.
LONGEST_HALF_S = 15.0
#: The page draws a front every this long, s: each stands for the horn's
#: 17.6 crests sent out meanwhile, whose 0.78 m apart no drawing could show.
FRONT_EVERY_S = 0.04
#: Nearer than this the tone is as loud as it gets; beyond, it fades as 1/r.
NEAR_M = 10.0


@dataclass(frozen=True)
class Pass:
    """A car with a horn driving past a listener beside a straight road. The
    car passes the listener at ``t = 0``."""

    speed_m_s: float = EXHIBIT_SPEED_M_S
    tone_hz: float = HORN_HZ
    #: The listener's distance from the road; 0 stands them on it.
    distance_m: float = EXHIBIT_DISTANCE_M
    sound_m_s: float = SOUND_M_S

    def __post_init__(self) -> None:
        if not 100 <= self.sound_m_s <= 2000:
            raise ValueError("sound travels at 100 to 2000 m/s")
        if not 0 <= self.speed_m_s <= 2 * self.sound_m_s:
            raise ValueError("the car drives at up to twice the speed of sound")
        if not 20 <= self.tone_hz <= 5000:
            raise ValueError("a horn sounds at 20 to 5000 Hz")
        if not 0 <= self.distance_m <= 500:
            raise ValueError("the listener stands at most 500 m from the road")


@dataclass(frozen=True)
class Heard:
    """One bit of the horn's sound as it reaches the listener."""

    #: When it left the horn, s (the car passes the listener at 0).
    emitted_s: float
    #: The pitch it is heard at.
    hz: float
    #: How far the car was when it left, m.
    distance_m: float
    #: Sent while the car came faster than sound: its crests arrive in the
    #: reverse order, the sound heard backwards.
    reversed: bool
    #: Its loudness, 1 within ``NEAR_M``, ``NEAR_M/r`` beyond.
    level: float


def mach(p: Pass) -> float:
    """The car's speed in the speed of sound, ``v/c``."""
    return p.speed_m_s / p.sound_m_s


def pitch_hz(p: Pass, cos_theta: float) -> float:
    """The pitch heard from a car whose way makes the angle ``θ`` with the line
    from it to the listener: ``f·c/|c − v·cos θ|``."""
    if not -1 <= cos_theta <= 1:
        raise ValueError("a cosine lies between −1 and 1")
    gap = p.sound_m_s - p.speed_m_s * cos_theta
    if gap == 0:
        raise ValueError("the fronts pile up: no pitch")
    return p.tone_hz * p.sound_m_s / abs(gap)


def position_m(p: Pass, t_s: float) -> float:
    """Where the car is at ``t_s``, along the road from the listener's foot."""
    return p.speed_m_s * t_s


def arrival_s(p: Pass, emitted_s: float) -> float:
    """When what left the horn at ``emitted_s`` reaches the listener: ``τ + r(τ)/c``."""
    return emitted_s + math.hypot(p.speed_m_s * emitted_s, p.distance_m) / p.sound_m_s


def emitted_s(p: Pass, t_s: float) -> tuple[float, ...]:
    """When what the listener hears at ``t_s`` left the horn: once below the
    speed of sound, never at or above it before the cone has passed, twice
    after it, the earlier first.

    ``c·(t − τ) = √((vτ)² + d²)`` squared is ``(c² − v²)τ² − 2c²tτ + c²t² − d² = 0``.
    Its roots are ``(c²t ± √D)/(c² − v²)``, ``D = c²v²t² + (c² − v²)d²``; the
    one shared by every case is written as ``(c²t² − d²)/(c²t + √D)`` (their
    product over the other), which neither cancels near the speed of sound nor
    divides by ``c² − v²`` at it. Below the speed of sound the other root lies
    after ``t``, a sound from the future, and is no answer."""
    c, v, d = p.sound_m_s, p.speed_m_s, p.distance_m
    a = c * c - v * v
    disc = c * c * v * v * t_s * t_s + a * d * d
    if disc < 0:
        return ()
    root = math.sqrt(disc)
    # The listener on the road as the car reaches them: sent and heard at 0.
    if t_s == 0 and d == 0:
        return (0.0,)
    if a > 0:
        # For t < 0, c²t + √D can cancel; there the root's own form cannot.
        if t_s < 0:
            return ((c * c * t_s - root) / a,)
        return ((c * c * t_s * t_s - d * d) / (c * c * t_s + root),)
    # At or above the speed of sound nothing has arrived by the time the car passes.
    if t_s <= 0:
        return ()
    later = (c * c * t_s * t_s - d * d) / (c * c * t_s + root)
    if a == 0:
        return (later,)
    return ((c * c * t_s + root) / a, later)


def heard(p: Pass, t_s: float) -> tuple[Heard, ...]:
    """What the listener hears at ``t_s``: each bit's pitch from the angle it
    was sent at, ``f/|1 − (v/c)·cos θ|``. The car's own place (on the road, with
    the listener on it) and the one instant the cone passes have no pitch and
    are left out."""
    c, v, d = p.sound_m_s, p.speed_m_s, p.distance_m
    out = []
    for tau in emitted_s(p, t_s):
        r = math.hypot(v * tau, d)
        if r == 0:
            continue
        # 1 − (v/c)·cos θ, cos θ = −v·τ/r: the line from the car to the listener.
        stretch = 1 + v * v * tau / (c * r)
        if stretch == 0:
            continue
        out.append(
            Heard(
                emitted_s=tau,
                hz=p.tone_hz / abs(stretch),
                distance_m=r,
                reversed=stretch < 0,
                level=min(1.0, NEAR_M / r),
            )
        )
    return tuple(out)


def fronts(p: Pass, t_s: float, reach_m: float, every_s: float = FRONT_EVERY_S) -> tuple[tuple[float, float], ...]:
    """The fronts in the air at ``t_s``, the newest first: those sent out at the
    whole multiples of ``every_s`` that have spread no further than ``reach_m``,
    each as (its centre along the road, its radius), m."""
    if not every_s > 0 or not reach_m >= 0:
        raise ValueError("fronts come at a positive interval, out to a reach of at least nothing")
    newest = math.floor(t_s / every_s)
    oldest = math.ceil((t_s - reach_m / p.sound_m_s) / every_s)
    return tuple((p.speed_m_s * k * every_s, p.sound_m_s * (t_s - k * every_s)) for k in range(newest, oldest - 1, -1))


def window_s(p: Pass) -> tuple[float, float]:
    """The pass the page shows: from the car's arrival at the road's start
    (``ROAD_M`` before the listener, at most ``LONGEST_HALF_S`` before it passes)
    until the sound from as far beyond has arrived."""
    half = min(ROAD_M / p.speed_m_s, LONGEST_HALF_S) if p.speed_m_s > 0 else LONGEST_HALF_S
    return -half, arrival_s(p, half)


@dataclass(frozen=True)
class DopplerFigures:
    mach: float
    #: Heard from far ahead, f·c/|c − v|: from the car still coming below the
    #: speed of sound, after the cone above it, backwards; none at it.
    approach_hz: float | None
    approach_reversed: bool
    #: Heard from far behind, f·c/(c + v).
    recede_hz: float
    #: Coming over going, (c + v)/(c − v), and that in cents; below the speed of sound.
    ratio: float | None
    cents: float | None
    #: Heard at the instant the car passes the listener, f/(1 − (v/c)²); none
    #: at or above the speed of sound, when nothing has arrived yet.
    passing_hz: float | None
    #: When the horn's own pitch is heard, d/c after the car passed, and how far
    #: on the car is then, v·d/c.
    own_pitch_s: float
    own_pitch_m: float
    #: Faster than sound: the cone's half-angle, asin(c/v), when it passes over
    #: the listener, d·√(v² − c²)/(c·v), and how far on the car is then.
    cone_deg: float | None
    boom_s: float | None
    boom_m: float | None


def figures(p: Pass) -> DopplerFigures:
    c, v, d, f = p.sound_m_s, p.speed_m_s, p.distance_m, p.tone_hz
    m = v / c
    below = v < c
    boom = d * math.sqrt(v * v - c * c) / (c * v) if v >= c else None
    ratio = (c + v) / (c - v) if below else None
    return DopplerFigures(
        mach=m,
        approach_hz=f * c / abs(c - v) if v != c else None,
        approach_reversed=v > c,
        recede_hz=f * c / (c + v),
        ratio=ratio,
        cents=1200 * math.log2(ratio) if ratio is not None else None,
        passing_hz=f / (1 - m * m) if below else None,
        own_pitch_s=d / c,
        own_pitch_m=v * d / c,
        cone_deg=math.degrees(math.asin(c / v)) if v >= c else None,
        boom_s=boom,
        boom_m=v * boom if boom is not None else None,
    )
