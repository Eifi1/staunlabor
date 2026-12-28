"""Shaken uphill (the page ``shakerfeed``): a small part lies on a sloping track that trembles to and fro along a slanted line, as the
spiral track of a vibratory bowl feeder does, and the page asks why the part climbs.

The model is the point mass of E.M. Sloot and N.P. Kruyt, "Theoretical and experimental study of the transport of granular materials by
inclined vibratory conveyors", Powder Technology 87 (1996), 203 (below: the paper), for one part instead of a layer of grains. The track,
at the slope ``α``, moves as ``r·sin ωt`` along a line at the angle ``β`` to itself. The part presses on it with
``N = m·(g·cos α − ω²r·sin β·sin ωt)`` and is held by at most ``μ·N``, at rest as in sliding. So it rests on the track, slides forwards or
backwards, or flies, once the throw number ``Γ = ω²r·sin β/(g·cos α)`` is above one. It lands without a bounce; the landing's push, too,
is braked by ``μ`` times itself.

Within each of these phases the motion is a closed form; only where one ends has to be sought (halving). A shake begins where the
part takes off, or, if it never does, at ``ωt = 0``; what is left over from one shake to the next is a single number, the part's speed
against the track. Shakes follow one another until that number repeats: the steady motion the page shows.

Lengths are reckoned in ``r`` and time in ``1/ω`` inside, in mm and s outside. Bounds: the friction always holds the part on the still
track (``μ > tan α``), and a flight is over before the next would begin (``Γ ≤ √(1 + π²)``, the paper's 3.297): beyond, its motion need not
repeat with the shake.

Left out: that a part turns, tips, rolls and bounces, that it is held a little better at rest than sliding, the air, other parts in the
way, the track's bend and the bowl's own swinging. The paper's grains followed the model fairly well below ``Γ = 1``; near 2.5
well downhill only, with larger deviations uphill; and badly between 1.5 and 2.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass

_G = 9.80665
#: The throw number at which a flight lasts a whole shake.
THROW_MAX = math.sqrt(1 + math.pi**2)
#: The steepest slope the page sets, degrees.
SLOPE_MAX = 8.0
#: Halvings to a phase's end; shakes at most until the motion repeats, and how closely it then does.
_HALVINGS = 60
_SHAKES = 2000
_SAME = 1e-13


def _within(name: str, value: float, lowest: float, highest: float) -> None:
    if not (math.isfinite(value) and lowest <= value <= highest):
        raise ValueError(f"{name} must be {lowest:g} to {highest:g}")


@dataclass(frozen=True)
class Setup:
    """The track's slope, degrees, the direction of the shaking measured from the track, degrees, how far it swings to either side, mm, how
    often a second, Hz, and the friction coefficient between part and track."""

    slope_deg: float = 3.0
    shake_deg: float = 30.0
    swing_mm: float = 0.18
    rate_hz: float = 50.0
    friction: float = 0.4

    def __post_init__(self) -> None:
        _within("slope_deg", self.slope_deg, 0, SLOPE_MAX)
        _within("shake_deg", self.shake_deg, 0, 60)
        _within("swing_mm", self.swing_mm, 0.05, 0.5)
        _within("rate_hz", self.rate_hz, 25, 100)
        _within("friction", self.friction, 0.2, 0.8)
        if throw_number(self) > THROW_MAX:
            raise ValueError("a flight must be over within one shake")


@dataclass(frozen=True)
class Phase:
    """A stretch of the steady shake: rest, forward, back or flight, from which phase ``ωt`` to which; at its start the part's place and speed
    along the track, against the track, in ``r`` and ``ω·r``."""

    kind: str
    start: float
    end: float
    place: float
    speed: float


@dataclass(frozen=True)
class Moment:
    """One moment of the steady shake: how far the track is along itself and across, mm, the part's way along the track since the shake
    began and its height above it, mm, the track's and the part's speed along the track, mm/s, and how hard the part presses, in weights."""

    along_mm: float
    across_mm: float
    way_mm: float
    height_mm: float
    track_mm_s: float
    part_mm_s: float
    press: float


@dataclass(frozen=True)
class Figures:
    """The page's numbers: the throw number, the largest push in g, the part's speed up the track, mm/s, and its way a shake, mm, that way's
    share of what a part at the track's highest speed would make, the shake's share in flight, sliding forwards, sliding backwards
    and at rest, the highest hop, mm, the least swing with which it slides forwards at all, mm, and the slope at which it
    no longer climbs, degrees (the page's steepest if it climbs there too), and the widest swing the page sets, mm."""

    throw: float
    push_g: float
    speed_mm_s: float
    way_mm: float
    efficiency: float
    flight: float
    forward: float
    back: float
    rest: float
    hop_mm: float
    least_mm: float
    steepest_deg: float
    most_mm: float


def _omega(p: Setup) -> float:
    return 2 * math.pi * p.rate_hz


def _gravity(p: Setup) -> float:
    """``g/(ω²·r)``: gravity in the track's own largest acceleration."""
    return _G * 1000 / (_omega(p) ** 2 * p.swing_mm)


def throw_number(p: Setup) -> float:
    """``Γ = ω²r·sin β/(g·cos α)``."""
    return math.sin(math.radians(p.shake_deg)) / (_gravity(p) * math.cos(math.radians(p.slope_deg)))


def most_swing_mm(p: Setup) -> float:
    """The widest swing the page sets at this slope, direction and rate: half a millimetre, or where a flight fills the shake."""
    across = _omega(p) ** 2 * math.sin(math.radians(p.shake_deg))
    longest = THROW_MAX * _G * 1000 * math.cos(math.radians(p.slope_deg))
    return 0.5 if across * 0.5 <= longest else math.floor(100 * longest / across) / 100


@dataclass(frozen=True)
class _Track:
    """What the phases need of a setup: ``a + b·sin`` is the part's acceleration against the track, sliding forwards, sliding back and in
    flight, and ``across``, ``down`` the track's and gravity's share across it."""

    forward: tuple[float, float]
    back: tuple[float, float]
    flight: tuple[float, float]
    across: float
    down: float
    friction: float


def _track(p: Setup, slope_deg: float) -> _Track:
    """``p``'s track, laid at ``slope_deg``."""
    slope, shake, gravity, mu = math.radians(slope_deg), math.radians(p.shake_deg), _gravity(p), p.friction
    pull, down = gravity * math.sin(slope), gravity * math.cos(slope)
    along, across = math.cos(shake), math.sin(shake)
    return _Track(
        forward=(-pull - mu * down, along + mu * across),
        back=(-pull + mu * down, along - mu * across),
        flight=(-pull, along),
        across=across,
        down=down,
        friction=mu,
    )


def _speed(rate: tuple[float, float], speed: float, start: float, at: float) -> float:
    return speed + rate[0] * (at - start) + rate[1] * (math.cos(start) - math.cos(at))


def _way(rate: tuple[float, float], speed: float, start: float, at: float) -> float:
    gone = at - start
    wave = gone * math.cos(start) - math.sin(at) + math.sin(start)
    return speed * gone + rate[0] * gone * gone / 2 + rate[1] * wave


def _next(phase: float, at: float) -> float:
    """``phase`` or as many whole shakes later as make it later than ``at``."""
    while phase <= at:
        phase += 2 * math.pi
    return phase


def _drive(track: _Track, sign: int) -> tuple[float, float] | None:
    """From which phase to which the track pulls away under a resting part, so that it slides forwards (``sign`` 1) or back (−1)."""
    a, b = track.forward if sign > 0 else track.back
    if b <= 0 or abs(a) >= b:
        return None
    edge = math.asin(abs(a) / b)
    return (edge, math.pi - edge) if sign > 0 else (math.pi + edge, 2 * math.pi - edge)


def _halve(left: float, right: float, before: Callable[[float], bool]) -> float:
    """The place between ``left`` and ``right`` up to which ``before`` holds."""
    for _ in range(_HALVINGS):
        middle = (left + right) / 2
        if before(middle):
            left = middle
        else:
            right = middle
    return right


def _slide_end(track: _Track, sign: int, start: float, speed: float, end: float) -> float:
    """When a slide begun at ``start`` with ``speed`` is over: the part and the track are equally fast; at the latest ``end``."""
    rate = track.forward if sign > 0 else track.back

    def slides(at: float) -> bool:
        return sign * _speed(rate, speed, start, at) > 0

    drive = _drive(track, sign)
    left = start
    while left < end:
        right = end
        if drive is not None:
            # While driven the slide only quickens; from there to the next drive it only slows.
            closes = _next(drive[1], left)
            opens = closes - (drive[1] - drive[0])
            if left >= opens:
                left = closes
                continue
            right = min(end, opens)
        if not slides(right):
            return _halve(left, right, slides)
        left = right
    return end


def _on_the_track(
    track: _Track, start: float, speed: float, place: float, end: float
) -> tuple[list[Phase], float, float]:
    """The phases on the track from ``start`` to ``end``, and the place and the speed there."""
    phases: list[Phase] = []
    at = start
    while at < end:
        if speed == 0:
            # At rest until the track pulls away one way or the other.
            begins, sign = end, 0
            for way in (1, -1):
                drive = _drive(track, way)
                if drive is None:
                    continue
                closes = _next(drive[1], at)
                opens = max(at, closes - (drive[1] - drive[0]))
                if opens < begins:
                    begins, sign = opens, way
            if begins > at:
                phases.append(Phase("rest", at, begins, place, 0.0))
            at = begins
            if sign == 0:
                break
        else:
            sign = 1 if speed > 0 else -1
        rate = track.forward if sign > 0 else track.back
        stop = _slide_end(track, sign, at, speed, end)
        phases.append(Phase("forward" if sign > 0 else "back", at, stop, place, speed))
        place += _way(rate, speed, at, stop)
        speed = _speed(rate, speed, at, stop) if stop >= end else 0.0
        at = stop
    return phases, place, speed


def _shake(track: _Track, speed: float) -> tuple[list[Phase], float, float]:
    """One shake begun with ``speed`` against the track: its phases, the way made and the speed left."""
    if track.across <= track.down:
        return _on_the_track(track, 0.0, speed, 0.0, 2 * math.pi)
    start = math.asin(track.down / track.across)
    fall = (-track.down, track.across)

    def aloft(at: float) -> bool:
        return _way(fall, 0.0, start, at) > 0

    # Until then the track falls away faster than the part does.
    lands = _halve(math.pi - start, start + 2 * math.pi, aloft)
    flight = Phase("flight", start, lands, 0.0, speed)
    place = _way(track.flight, speed, start, lands)
    speed = _speed(track.flight, speed, start, lands)
    brake = track.friction * abs(_speed(fall, 0.0, start, lands))
    speed = 0.0 if abs(speed) <= brake else speed - math.copysign(brake, speed)
    phases, place, speed = _on_the_track(track, lands, speed, place, start + 2 * math.pi)
    return [flight, *phases], place, speed


def _steady(track: _Track) -> list[Phase]:
    speed = 0.0
    phases: list[Phase] = []
    for _ in range(_SHAKES):
        phases, _, left = _shake(track, speed)
        if abs(left - speed) <= _SAME:
            break
        speed = left
    return phases


def _rate(track: _Track, kind: str) -> tuple[float, float]:
    return {"forward": track.forward, "back": track.back, "flight": track.flight}.get(kind, (0.0, 0.0))


def steady(p: Setup) -> list[Phase]:
    """The phases of the shake that repeats itself."""
    return _steady(_track(p, p.slope_deg))


def _made(track: _Track) -> float:
    """The way up the track in one steady shake, in ``r``."""
    last = _steady(track)[-1]
    return last.place + _way(_rate(track, last.kind), last.speed, last.start, last.end)


def speed_mm_s(p: Setup) -> float:
    """The part's mean speed up the track, mm/s; below naught it slides down."""
    return _made(_track(p, p.slope_deg)) * p.swing_mm * p.rate_hz


def moment(p: Setup, phases: list[Phase], share: float) -> Moment:
    """The steady shake ``phases`` of ``p`` when ``share`` of it is over, 0 to 1."""
    _within("share", share, 0, 1)
    track, omega = _track(p, p.slope_deg), _omega(p)
    at = phases[0].start + 2 * math.pi * share
    now = next((phase for phase in phases if at < phase.end), phases[-1])
    rate = _rate(track, now.kind)
    aloft = now.kind == "flight"
    along = math.cos(math.radians(p.shake_deg))
    speed = _speed(rate, now.speed, now.start, at)
    return Moment(
        along_mm=p.swing_mm * along * math.sin(at),
        across_mm=p.swing_mm * track.across * math.sin(at),
        way_mm=p.swing_mm * (now.place + _way(rate, now.speed, now.start, at)),
        height_mm=p.swing_mm * max(0.0, _way((-track.down, track.across), 0.0, now.start, at)) if aloft else 0.0,
        track_mm_s=omega * p.swing_mm * along * math.cos(at),
        part_mm_s=omega * p.swing_mm * (along * math.cos(at) + speed),
        press=0.0 if aloft else max(0.0, track.down - track.across * math.sin(at)) / _gravity(p),
    )


def least_swing_mm(p: Setup) -> float:
    """The swing from which on the part slides forwards at all, mm."""
    a, b = _track(p, p.slope_deg).forward
    return p.swing_mm * -a / b


def steepest_deg(p: Setup) -> float:
    """The slope at which the part, shaken so, no longer climbs, degrees; the page's steepest if it climbs there too, naught if it does not even
    get on along the level."""

    def climbs(slope: float) -> bool:
        return _made(_track(p, slope)) > 1e-9

    if not climbs(0.0):
        return 0.0
    return SLOPE_MAX if climbs(SLOPE_MAX) else _halve(0.0, SLOPE_MAX, climbs)


def figures(p: Setup) -> Figures:
    """The page's numbers for ``p``."""
    phases = steady(p)
    share = dict.fromkeys(("flight", "forward", "back", "rest"), 0.0)
    for phase in phases:
        share[phase.kind] += (phase.end - phase.start) / (2 * math.pi)
    way = _made(_track(p, p.slope_deg)) * p.swing_mm
    hop = max(moment(p, phases, i / 200).height_mm for i in range(201))
    return Figures(
        throw=throw_number(p),
        push_g=1 / _gravity(p),
        speed_mm_s=way * p.rate_hz,
        way_mm=way,
        efficiency=way / (2 * math.pi * p.swing_mm * math.cos(math.radians(p.shake_deg))),
        flight=share["flight"],
        forward=share["forward"],
        back=share["back"],
        rest=share["rest"],
        hop_mm=hop,
        least_mm=least_swing_mm(p),
        steepest_deg=steepest_deg(p),
        most_mm=most_swing_mm(p),
    )
