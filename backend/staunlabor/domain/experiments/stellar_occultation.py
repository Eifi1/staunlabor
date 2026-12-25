"""A shadow shows the shape (the page ``starcover``): an asteroid passes in front of a star, and people with clocks measure it.

**The shadow.** The star is so far away that its light arrives in parallel, so the asteroid's shadow on the earth is as large as
the asteroid itself (G. Viscome, IOTA's "Occultation Observing Primer"). It sweeps over the ground at some ten kilometres a
second, a speed the orbits give; the page takes it as known, straight and steady (Ďurech et al. 2011, arXiv:1104.4227, sect. 2.1).

**The chords** (:func:`stations`). The observers stand on a line across the path, evenly spaced, each in the middle of a strip;
the line is one and a half times as long as the stone, and the stone's middle passes over the line's middle. Whoever stands in
the path sees the star go out and come back. The time between, times the shadow's speed, is a length straight through the stone:
a chord. Side by side the chords are its outline.

**The stone** is an ellipse of any tilt, or two discs grown together like Arrokoth's two lobes (20.1 and 15.0 km of 34.5 km in
all, Wikipedia), seen flat. The two discs can cover a star twice for one observer.

**The size** (:func:`figures`). Every chord stands for its strip, so the outline's area is the sum of the chords times a strip's
width, and the mean diameter is that of the disc of the same area, ``2·√(A/π)``; for an ellipse that is the square root of the
product of its axes, the mean diameter of Herald et al. (2020, arXiv:2010.06086, sect. 9.3).

**The errors.** Two kinds, both drawn from bell curves. A clock that is wrong shifts both times of its observer alike: the chord
slides along the path and keeps its length ("In many cases, the lengths of visual chords are correct, but they are significantly
shifted in time", Ďurech et al.), so the sum of the lengths does not move, which is Cavalieri's principle. A press that comes
too early or too late, afresh each time, changes the length. :attr:`Figures.spread_km` is what these do to the mean diameter,
one standard deviation, to the first order (derived). A chord whose end would come before its beginning is not reported.

Left out: the star's own disc and the light bent round the edge, which blur the edge; the stone's turning; clouds, false alarms
and a wrong prediction of the path; that observers really stand at uneven distances, before and behind the line, which is
reckoned out of their times. The visual reaction itself, up to 1.5 s for a bright star, counts only as far as it differs between the
two presses or from the others'. Closed forms, the standard library only.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

__all__ = ["SHAPES", "Figures", "Setup", "Station", "figures", "stations"]

SHAPES = ("ellipse", "twin")
#: The line of observers, in lengths of the stone.
LINE = 1.5
#: The two discs' widths as shares of the whole length: Arrokoth's lobes, 20.1 and 15.0 km of 34.5 km.
LOBES = (20.1 / 34.5, 15.0 / 34.5)
#: The sliders' ends: the stone's length, km; its width as a share of it; the tilt of its long axis against the path, degrees;
#: the shadow's speed, km/s; how many observe; the spread of the clocks and of a press, s.
LENGTH_KM = (10.0, 600.0)
RATIO = (0.4, 1.0)
TILT_DEG = (0.0, 180.0)
SPEED_KM_S = (5.0, 30.0)
COUNT = (1, 40)
CLOCK_S = (0.0, 2.0)
PRESS_S = (0.0, 0.5)
#: Draws an observer uses up, whatever the sliders say: two for each of the clock and four presses.
_DRAWS = 10
_STEP = 0x6D2B79F5
_MASK = 0xFFFFFFFF


@dataclass(frozen=True)
class Setup:
    """The stone, its shadow's speed, the observers and how well they time."""

    shape: str = "ellipse"
    length_km: float = 100.0
    ratio: float = 0.7
    tilt_deg: float = 30.0
    speed_km_s: float = 20.0
    count: int = 20
    clock_s: float = 0.0
    press_s: float = 0.0
    seed: int = 41

    def __post_init__(self) -> None:
        if self.shape not in SHAPES:
            raise ValueError("the stone is an ellipse or a twin")
        for value, (low, high), what in (
            (self.length_km, LENGTH_KM, "the stone is 10 to 600 km long"),
            (self.ratio, RATIO, "the stone is 0.4 to 1 times as wide as long"),
            (self.tilt_deg, TILT_DEG, "the stone is tilted by 0 to 180 degrees"),
            (self.speed_km_s, SPEED_KM_S, "the shadow makes 5 to 30 km/s"),
            (self.clock_s, CLOCK_S, "the clocks are wrong by 0 to 2 s"),
            (self.press_s, PRESS_S, "a press is off by 0 to 0.5 s"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(what)
        if self.count not in range(COUNT[0], COUNT[1] + 1):
            raise ValueError("1 to 40 people observe")
        if self.seed not in range(_MASK + 1):
            raise ValueError("a seed is a whole number of 32 bits")


@dataclass(frozen=True)
class Station:
    """One observer: where on the line, km from its middle; from when to when the star is gone, s from the moment the stone's
    middle passes; and the same as reported."""

    at_km: float
    gone: tuple[tuple[float, float], ...]
    reported: tuple[tuple[float, float], ...]


@dataclass(frozen=True)
class Figures:
    #: How many saw the star go out, and the strip each stands for.
    hits: int
    strip_km: float
    #: The longest the star was gone for anybody, as reported, and the chord that makes.
    longest_s: float
    longest_km: float
    #: The outline's area from the chords, the mean diameter from it (None with fewer than two chords) and its uncertainty.
    area_km2: float
    measured_km: float | None
    spread_km: float | None
    #: The mean diameter the stone really has.
    true_km: float
    #: How far a clock wrong by its spread shifts a chord.
    shift_km: float


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in [0, 1)."""
    state = (seed + (index + 1) * _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK
    return (t ^ (t >> 14)) / 4294967296


def _bell(seed: int, index: int) -> float:
    """A draw from the bell curve of spread 1, from two even ones (Box and Muller)."""
    far = math.sqrt(-2 * math.log(1 - _draw(seed, index)))
    return far * math.cos(2 * math.pi * _draw(seed, index + 1))


def _discs(length: float) -> tuple[tuple[float, float], ...]:
    """The twin's two discs: the middle along the long axis and the radius."""
    big, small = (share * length / 2 for share in LOBES)
    return ((big - length / 2, big), (length / 2 - small, small))


def _cuts(s: Setup, y: float) -> list[tuple[float, float]]:
    """The pieces of the line at height ``y`` that lie in the stone, along the path, km."""
    tilt = math.radians(s.tilt_deg)
    c, d = math.cos(tilt), math.sin(tilt)
    if s.shape == "ellipse":
        a, b = s.length_km / 2, s.ratio * s.length_km / 2
        k = (c / a) ** 2 + (d / b) ** 2
        left = k - (y / (a * b)) ** 2
        if left <= 0:
            return []
        middle, half = -y * c * d * (1 / a**2 - 1 / b**2) / k, math.sqrt(left) / k
        return [(middle - half, middle + half)]
    pieces = []
    for along, r in _discs(s.length_km):
        left = r**2 - (y - along * d) ** 2
        if left > 0:
            pieces.append((along * c - math.sqrt(left), along * c + math.sqrt(left)))
    pieces.sort()
    if len(pieces) == 2 and pieces[1][0] <= pieces[0][1]:
        return [(pieces[0][0], max(pieces[0][1], pieces[1][1]))]
    return pieces


def stations(s: Setup) -> list[Station]:
    """Every observer, from one end of the line to the other."""
    strip = LINE * s.length_km / s.count
    out = []
    for i in range(s.count):
        at = (i + 0.5) * strip - LINE * s.length_km / 2
        gone = [(start / s.speed_km_s, end / s.speed_km_s) for start, end in _cuts(s, at)]
        clock = s.clock_s * _bell(s.seed, _DRAWS * i)
        reported = []
        for k, (start, end) in enumerate(gone):
            first = start + clock + s.press_s * _bell(s.seed, _DRAWS * i + 4 * k + 2)
            last = end + clock + s.press_s * _bell(s.seed, _DRAWS * i + 4 * k + 4)
            if last > first:
                reported.append((first, last))
        out.append(Station(at, tuple(gone), tuple(reported)))
    return out


def _true_area(s: Setup) -> float:
    """The stone's outline: an ellipse, or two discs less the lens they share."""
    if s.shape == "ellipse":
        return math.pi / 4 * s.ratio * s.length_km**2
    (at, big), (other, small) = _discs(s.length_km)
    apart = other - at
    shared = 0.0
    for r, q in ((big, small), (small, big)):
        to = (apart**2 + r**2 - q**2) / (2 * apart)
        shared += r**2 * math.acos(to / r) - to * math.sqrt(r**2 - to**2)
    return math.pi * (big**2 + small**2) - shared


def figures(s: Setup) -> Figures:
    """The page's numbers for one passing of the shadow."""
    strip = LINE * s.length_km / s.count
    seen = [station.reported for station in stations(s) if station.reported]
    times = [sum(last - first for first, last in reported) for reported in seen]
    area = strip * s.speed_km_s * sum(times)
    enough = len(seen) > 1
    measured = 2 * math.sqrt(area / math.pi) if enough else None
    spread = None
    if measured is not None:
        presses = 2 * sum(len(reported) for reported in seen)
        spread = measured / (2 * area) * strip * s.speed_km_s * s.press_s * math.sqrt(presses)
    longest = max(times, default=0.0)
    return Figures(
        hits=len(seen),
        strip_km=strip,
        longest_s=longest,
        longest_km=longest * s.speed_km_s,
        area_km2=area,
        measured_km=measured,
        spread_km=spread,
        true_km=2 * math.sqrt(_true_area(s) / math.pi),
        shift_km=s.clock_s * s.speed_km_s,
    )
