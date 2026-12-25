"""The stripes nobody drew (the page ``machbands``): where an even dark area rises
to an even light one, a dark line stands at the foot of the ramp and a bright one
at its top. A light meter finds neither.

The visitor makes the ramp wide or narrow, down to a hard edge, covers it, runs a
meter over the picture, and compares his own eye with two calculations.

**The picture** (:func:`light_at`). Light as a share of white: :data:`LOW` on the
left, :data:`HIGH` on the right, between them a ramp straight in the light, ``W``
wide. All lengths are shares of the picture's width; the even areas go on without
end in the calculation. :func:`level_of` is the grey a screen is sent (sRGB).

**One subtraction** (:func:`reading`). Lateral inhibition at its simplest: a cell
reports the light at its place less a share ``w`` of the mean light about it, the
mean weighted by a bell curve of spread ``s``, ``R = (L − w·M)/(1 − w)``. The
divisor lets an even area read as itself. The mean over a ramp is a closed form in
the bell curve and its integral (:func:`mean_about`; derived here). ``w`` and ``s``
are the visitor's: the starting values are assumed, not measured. The band is
highest at a hard edge, and there people see none (Kingdom 2014 and the
experiments he cites).

**Nine filters, evened out** (:func:`gains`, :func:`evened`), after Kingdom (2014).
Second derivatives of bell curves of nine widths, scaled so that each answers a
hard edge with the same peak (his equation 1); each answer is multiplied by
``1/(1 + k·a/ā)``, ``a`` its peak, ``ā`` the mean of the nine peaks, ``k`` = 0.5
(his equation 2); then all are added. A ramp excites the narrow filters less, so
they are held down less, and the ramp's ends stand out. A hard edge excites all
alike, so nothing is shifted between them. Convolved with a ramp a filter gives the
difference of two bell curves, so no integral is summed.

Two readings of his paper are this module's. He gives nine filters, octaves apart,
from 0.007 to 0.43 of the width, which cannot all hold: nine octave steps from 0.007
end at 1.79. With these the hard edge's curve sags as little as in his figure 5, with
0.43 much more; so the count and the octaves are kept. His ``a`` is "the peak-to-mean
amplitude"; taken here as the greatest answer. The sum is scaled so that filters of
every width, evened alike, would give a hard edge its true height.

**The band's height** (:func:`band_subtraction`, :func:`band_evened`): the highest
reading from the ramp's upper end on, less the reading a tenth of the picture
further, as a share of ``HIGH − LOW``. The dark line at the foot is its mirror image.

**What it leaves out**, and the page says: that light and response are not in
proportion in the eye, the eye's own blur, how far away one sits, the second
direction in the picture, and the other accounts (edge and bar detectors, habit from
curved surfaces). The staircase of even greys (Chevreul) is another illusion, and
there a subtraction does not suffice (Geier & Hudák 2011: :data:`STAIR_OBSERVERS`).
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.hermann_grid import erf

#: The even areas' light, of white's.
LOW = 0.1
HIGH = 0.7
#: The ramp's width, of the picture's; 0 is a hard edge.
RAMP_MAX = 0.6
#: The share of the surround that is taken off, and how far the surround reaches.
SHARE_MAX = 0.5
REACH_MIN = 0.005
REACH_MAX = 0.04
#: Kingdom (2014): nine filters, the narrowest 0.007 of the picture's width, each twice the last; k.
FILTERS = 9
NARROWEST = 0.007
EVENING = 0.5
#: The filters' widths.
WIDTHS = tuple(NARROWEST * 2**i for i in range(FILTERS))
#: How far beyond the ramp the band is compared with the even area, and in how many steps it is looked for.
BEYOND = 0.1
BAND_STEPS = 100
#: The places a curve is drawn at, less one, and the chart's ramps.
PLACES = 400
RAMPS = tuple(i / 100 for i in range(61))
#: Geier & Hudák (2011): of so many observers, so many saw the steps of a staircase of even greys as uneven on
#: an even background; with a ramp behind it rising the other way, none did.
STAIR_OBSERVERS = 23
STAIR_SEEN = 14
STAIR_SEEN_AGAINST = 0


@dataclass(frozen=True)
class Picture:
    #: W: the ramp's width, of the picture's.
    ramp: float = 0.2
    #: w: the share of the surround's mean that is taken off.
    share: float = 0.3
    #: s: the spread of the surround's bell curve, of the picture's width.
    reach: float = 0.03

    def __post_init__(self) -> None:
        if not 0 <= self.ramp <= RAMP_MAX:
            raise ValueError("the ramp takes 0 to 0.6 of the picture")
        if not 0 <= self.share <= SHARE_MAX:
            raise ValueError("the share taken off is 0 to 0.5")
        if not REACH_MIN <= self.reach <= REACH_MAX:
            raise ValueError("the surround reaches over 0.005 to 0.04 of the picture")


def _bell(u: float) -> float:
    """The bell curve, 1 at its middle."""
    return math.exp(-u * u / 2)


def light_at(ramp: float, place: float) -> float:
    """``L``: the picture's light at a place from 0, its left edge, to 1; at a hard edge itself the middle."""
    x = place - 0.5
    if abs(x) >= ramp / 2:
        return (LOW + HIGH) / 2 if x == 0 else HIGH if x > 0 else LOW
    return LOW + (HIGH - LOW) * (x / ramp + 0.5)


def level_of(light: float) -> int:
    """The grey from 0 to 255 that gives this light on a screen (sRGB)."""
    if not 0 <= light <= 1:
        raise ValueError("light is 0 to 1 of white's")
    c = 12.92 * light if light <= 0.0031308 else 1.055 * light ** (1 / 2.4) - 0.055
    return math.floor(255 * c + 0.5)


def _climbed(x: float, reach: float) -> float:
    """The bell-weighted mean of a slope of 1 that begins at 0: ``x·Φ(x/s) + s·φ(x/s)``."""
    u = x / reach
    return x * (1 + erf(u / math.sqrt(2))) / 2 + reach * _bell(u) / math.sqrt(2 * math.pi)


def mean_about(p: Picture, place: float) -> float:
    """``M``: the mean light about a place."""
    x = place - 0.5
    if p.ramp == 0:
        risen = (1 + erf(x / (p.reach * math.sqrt(2)))) / 2
    else:
        half = p.ramp / 2
        risen = (_climbed(x + half, p.reach) - _climbed(x - half, p.reach)) / p.ramp
    return LOW + (HIGH - LOW) * risen


def _less_surround(p: Picture, light: float, place: float) -> float:
    return (light - p.share * mean_about(p, place)) / (1 - p.share)


def reading(p: Picture, place: float) -> float:
    """``R = (L − w·M)/(1 − w)``: what one subtraction makes of a place."""
    return _less_surround(p, light_at(p.ramp, place), place)


def answer(ramp: float, width: float, place: float) -> float:
    """What Kingdom's filter of this width answers at a place, for a picture that rises by 1."""
    x = place - 0.5
    if ramp == 0:
        return x / width * _bell(x / width)
    half = ramp / 2
    return width / ramp * (_bell((x - half) / width) - _bell((x + half) / width))


def _peak(ramp: float, width: float) -> float:
    """``a``: the filter's greatest answer. At a hard edge it lies one width from it; beside a ramp between
    its end and one width further, where ``(x + h)·bell(x + h) = (x − h)·bell(x − h)``: halved until found."""
    half = ramp / 2
    low, high = half, half + width
    if ramp > 0:
        for _ in range(60):
            x = (low + high) / 2
            above, below = (x + half) / width, (x - half) / width
            if above * _bell(above) > below * _bell(below):
                low = x
            else:
                high = x
    return answer(ramp, width, 0.5 + high)


def gains(ramp: float) -> tuple[float, ...]:
    """What each filter's answer is multiplied by, ``(1 + k)/(1 + k·a/ā)``: 1 for all where all peaks are alike."""
    peaks = [_peak(ramp, width) for width in WIDTHS]
    mean = sum(peaks) / FILTERS
    return tuple((1 + EVENING) / (1 + EVENING * a / mean) for a in peaks)


def evened(ramp: float, weights: tuple[float, ...], place: float) -> float:
    """What the nine filters, evened out by ``weights``, make of a place, as light."""
    total = sum(g * answer(ramp, width, place) for g, width in zip(weights, WIDTHS, strict=True))
    return (LOW + HIGH) / 2 + (HIGH - LOW) * math.log(2) / math.sqrt(2 * math.pi) * total


def band_subtraction(p: Picture) -> float:
    """The bright band's height by one subtraction, a share of the picture's rise: its top is the ramp's end."""
    top = 0.5 + p.ramp / 2
    return (_less_surround(p, HIGH, top) - reading(p, top + BEYOND)) / (HIGH - LOW)


def band_evened(ramp: float) -> float:
    """The bright band's height by the nine filters, a share of the picture's rise."""
    weights = gains(ramp)
    top = 0.5 + ramp / 2
    beyond = [evened(ramp, weights, top + BEYOND * i / BAND_STEPS) for i in range(BAND_STEPS + 1)]
    return (max(beyond) - beyond[-1]) / (HIGH - LOW)


@dataclass(frozen=True)
class MachbandsFigures:
    #: The meter's place: the light, of white's, and the grey sent to the screen.
    light: float
    level: int
    #: What the two calculations make of that place, as light.
    subtraction: float
    evened: float
    #: The bright band's height by each, a share of the picture's rise.
    band_subtraction: float
    band_evened: float


def figures(p: Picture, place: float) -> MachbandsFigures:
    if not 0 <= place <= 1:
        raise ValueError("the meter stands on the picture, 0 to 1")
    light = light_at(p.ramp, place)
    return MachbandsFigures(
        light=light,
        level=level_of(light),
        subtraction=reading(p, place),
        evened=evened(p.ramp, gains(p.ramp), place),
        band_subtraction=band_subtraction(p),
        band_evened=band_evened(p.ramp),
    )


def profile(p: Picture) -> list[tuple[float, float, float, float]]:
    """Across the picture: the place, the light, one subtraction's reading, the nine filters'."""
    weights = gains(p.ramp)
    places = [i / PLACES for i in range(PLACES + 1)]
    return [(x, light_at(p.ramp, x), reading(p, x), evened(p.ramp, weights, x)) for x in places]


def by_ramp(p: Picture) -> list[tuple[float, float, float]]:
    """The chart: the ramp's width and the band's height by each calculation."""
    return [(w, band_subtraction(Picture(w, p.share, p.reach)), band_evened(w)) for w in RAMPS]
