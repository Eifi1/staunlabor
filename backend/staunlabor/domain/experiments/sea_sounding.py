"""Hearing the sea floor: a ship calls down, and the time until the echo tells how far the nearest ground is.

**What it models.** An echo sounder on a ship (the page is ``echosounder``). It hears a time, not a
depth, and two things stand between the two:

* **How fast sound runs.** Mackenzie's equation of 1981 for sea water by warmth, salt and depth
  (Wikipedia, "Speed of sound"; valid for 2 to 30 °C, 25 to 40 parts per thousand and 0 to 8000 m by the
  National Physical Laboratory's guide), over the warmth the whale's channel assumes (:mod:`sofar_channel`):
  the surface's at the top, 2 °C far down. The salt is the same at every depth. The mean speed of the way
  is the depth over the time down, ``z / ∫ dz/c``, by Simpson's rule.
* **Where the echo comes from.** The sound goes down in a cone as wide as the beam. The first echo is the
  nearest ground in it: over a slope that is the foot of the perpendicular, ``e = h·cos θ`` (Shalowitz,
  U.S. Coast and Geodetic Survey), as far as the beam reaches it, else the ground at the beam's edge. A
  trough narrower than the beam's spot is masked by its edges (Simons and Snellen, TU Delft).

The grounds are the page's own: a trough, a mountain and an even slope, all drawn in shares of the plain's
depth, so that one picture serves every depth.

**What it leaves out.** The sound runs straight, with the mean speed of its way; really the warm water
bends slanting rays a little. The beam has a sharp edge and hears every ground in it equally well; really
it fades sideways, a slanting ground throws less back, and the sounder picks a loud echo, not always the
first. The ground is the same across the track; the ship neither heaves nor rolls, and stands still from
the call to its echo.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass
from itertools import pairwise
from typing import Literal

from staunlabor.domain.experiments.sofar_channel import MACKENZIE, SALINITY, speed, temperature

Ground = Literal["trough", "mount", "slope"]
GROUNDS: tuple[Ground, ...] = ("trough", "mount", "slope")

#: The page's bounds: the plain's depth, m; the beam's full width, degrees; the water's warmth on top, °C;
#: the salt, parts per thousand; the ship's place, in depths of the plain; the slope, degrees.
DEPTH_RANGE = (100.0, 5000.0)
BEAM_RANGE = (2.0, 60.0)
SURFACE_RANGE = (2.0, 30.0)
SALT_RANGE = (25.0, 40.0)
PLACE_RANGE = (-1.0, 1.0)
TILT_RANGE = (0.0, 25.0)
#: The trough's and the mountain's height and half width (a bell's standard deviation), in depths of the plain.
TROUGH = (0.3, 0.15)
MOUNT = (0.4, 0.4)
#: The speed a sounder without a measurement reckons with, m/s ("approximately 1.5 km/s").
ROUND_MS = 1500.0
#: Calls on the way across; angles tried to either side of straight down; halvings of a bisection; Simpson's strips.
CALLS = 41
SIDE_ANGLES = 30
HALVINGS = 45
STRIPS = 100


@dataclass(frozen=True)
class Sounding:
    """The ground, the sounder and the sea, and where the ship is."""

    ground: Ground = "trough"
    depth_m: float = 3700.0
    beam_deg: float = 30.0
    surface_c: float = 15.0
    salt: float = 35.0
    place: float = -1.0
    tilt_deg: float = 20.0

    def __post_init__(self) -> None:
        if self.ground not in GROUNDS:
            raise ValueError("the ground is a trough, a mountain or a slope")
        bounds = (
            ("the plain's depth", self.depth_m, DEPTH_RANGE, "m"),
            ("the beam's width", self.beam_deg, BEAM_RANGE, "degrees"),
            ("the water's warmth on top", self.surface_c, SURFACE_RANGE, "°C"),
            ("the salt", self.salt, SALT_RANGE, "parts per thousand"),
            ("the ship's place", self.place, PLACE_RANGE, "depths"),
            ("the slope", self.tilt_deg, TILT_RANGE, "degrees"),
        )
        for name, value, (low, high), unit in bounds:
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} is {low:g} to {high:g} {unit}")


@dataclass(frozen=True)
class Echo:
    """One call: the ship's place, the depth under it, how far the nearest ground is, how far beside the ship
    and how deep it lies, and the time until its echo."""

    place: float
    under_m: float
    echo_m: float
    aside_m: float
    hit_m: float
    time_s: float


@dataclass(frozen=True)
class SoundingFigures:
    #: The call from where the ship is.
    now: Echo
    #: How fast sound runs at the surface, and on the mean of the way to the echo's ground.
    top_ms: float
    mean_ms: float
    #: The same time reckoned with 1500 m/s.
    round_m: float
    #: How wide the beam's spot is on a level ground at the depth under the ship.
    spot_m: float
    #: The way across: the deepest ground and the deepest echo; the steepest ground between two calls and the
    #: steepest the echoes show.
    deepest_m: float
    deepest_echo_m: float
    steepest_deg: float
    steepest_echo_deg: float


def ground_at(s: Sounding, x: float) -> tuple[float, float]:
    """The ground at ``x``, both in depths of the plain: how deep it is, and how it falls (downwards positive)."""
    if s.ground == "slope":
        fall = math.tan(math.radians(s.tilt_deg))
        return 1.0 + fall * x, fall
    height, width = TROUGH if s.ground == "trough" else (-MOUNT[0], MOUNT[1])
    bell = height * math.exp(-x * x / (2 * width * width))
    return 1.0 + bell, -x / (width * width) * bell


def _halve(beyond: Callable[[float], bool], low: float, high: float) -> float:
    """Where ``beyond`` turns true between ``low`` and ``high``; an end, if it never or always is."""
    for _ in range(HALVINGS):
        mid = (low + high) / 2
        if beyond(mid):
            high = mid
        else:
            low = mid
    return (low + high) / 2


def _reach(s: Sounding, place: float, angle: float) -> float:
    """How far the ground is from the ship along ``angle`` off straight down, in depths of the plain."""
    sin, cos = math.sin(angle), math.cos(angle)
    return _halve(lambda r: r * cos > ground_at(s, place + r * sin)[0], 0.0, 2.0)


def nearest(s: Sounding, place: float, beam_deg: float) -> tuple[float, float]:
    """The nearest ground in the beam: how far, in depths of the plain, and at which angle off straight down.

    The nearest of evenly spread angles, then the perpendicular beside it by halving; where none is, the beam's
    edge. Over the middle of the trough both walls are equally near: the left one is taken."""
    half = math.radians(beam_deg / 2)
    angles = [half * k / SIDE_ANGLES for k in range(-SIDE_ANGLES, SIDE_ANGLES + 1)]
    reaches = [_reach(s, place, angle) for angle in angles]
    best = reaches.index(min(reaches))

    def receding(angle: float) -> bool:
        """Whether the ground there runs away from the ship as the angle grows."""
        fall = ground_at(s, place + _reach(s, place, angle) * math.sin(angle))[1]
        return math.sin(angle) + math.cos(angle) * fall > 0

    angle = _halve(receding, angles[max(0, best - 1)], angles[min(2 * SIDE_ANGLES, best + 1)])
    return _reach(s, place, angle), angle


def sound_ms(s: Sounding, depth_m: float) -> float:
    """Mackenzie's equation with its two terms of the salt, m/s."""
    more = MACKENZIE[4] + MACKENZIE[7] * temperature(s.surface_c, depth_m)
    return speed(s.surface_c, depth_m) + more * (s.salt - SALINITY)


def mean_ms(s: Sounding, depth_m: float) -> float:
    """The mean speed on the way down to a depth, ``z / ∫ dz/c``, m/s."""
    step = depth_m / STRIPS
    total = 1 / sound_ms(s, 0.0) + 1 / sound_ms(s, depth_m)
    for k in range(1, STRIPS):
        total += (4 if k % 2 else 2) / sound_ms(s, k * step)
    return 3 * STRIPS / total


def call(s: Sounding, place: float) -> Echo:
    """The ship calls from ``place``: the nearest ground in the beam answers first."""
    reach, angle = nearest(s, place, s.beam_deg)
    echo, hit = reach * s.depth_m, reach * math.cos(angle) * s.depth_m
    under = ground_at(s, place)[0] * s.depth_m
    return Echo(place, under, echo, echo * math.sin(angle), hit, 2 * echo / mean_ms(s, hit))


def _steepest_deg(depths: list[float], apart: float) -> float:
    return math.degrees(math.atan(max(abs(b - a) for a, b in pairwise(depths)) / apart))


def across(s: Sounding) -> tuple[Echo, ...]:
    """Every call on the way across, from the left end to the right; where the ship is now plays no part."""
    middle = (CALLS - 1) // 2
    return tuple(call(s, (k - middle) / middle) for k in range(CALLS))


def figures(s: Sounding, calls: tuple[Echo, ...]) -> SoundingFigures:
    """Everything the page states of a sea, a ground and a sounder, with its calls :func:`across`."""
    now = call(s, s.place)
    unders, echoes = [c.under_m for c in calls], [c.echo_m for c in calls]
    apart = 2 * s.depth_m / (CALLS - 1)
    return SoundingFigures(
        now=now,
        top_ms=sound_ms(s, 0.0),
        mean_ms=mean_ms(s, now.hit_m),
        round_m=ROUND_MS * now.time_s / 2,
        spot_m=2 * now.under_m * math.tan(math.radians(s.beam_deg / 2)),
        deepest_m=max(unders),
        deepest_echo_m=max(echoes),
        steepest_deg=_steepest_deg(unders, apart),
        steepest_echo_deg=_steepest_deg(echoes, apart),
    )
