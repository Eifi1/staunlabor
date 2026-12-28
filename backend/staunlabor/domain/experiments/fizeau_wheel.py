"""The cogwheel that times light (the page ``lightcogwheel``): Fizeau's wheel of 1849, a mirror kilometres away, and how fast the wheel must
turn for the returning light to meet a tooth.

**The model.** A wheel of ``N`` teeth, gaps as wide as teeth, turns ``f`` times a second. Light passes through a gap, runs ``d`` to a mirror
and back through the same point of space, which takes ``t = 2d/c``. Meanwhile the wheel has moved on by ``w = 4·N·d·f/c`` widths of a tooth
(English Wikipedia, "Fizeau's measurement of the speed of light in air"; German Wikipedia, "Zahnradmethode": ``c = 4·n·Δs·f``). Of all the
light that went out the share ``|1 − (w mod 2)|`` comes back through a gap: derived here from the overlap of two square waves, and held in the
unit test to a count. It is naught at every odd ``w`` and whole at every even one; "brightest" is the light at a whole ``w``, half of what a
wheel standing still in a gap would let through. The light runs in air, at today's 299 792.458 km/s over 1.000296, the index that O. Morizot
and others reckoned for the air over Marseille (arXiv 1011.1770).

**Assumed.** The eye takes the star for gone once 5 % or less of the brightest light is left (:data:`DARK_PCT`). No source has that number:
it is chosen so that Fizeau's 12.6 turns a second, 4.5 % too fast against today's light, just count as dark.

**From the sources.** 720 teeth, 8633 m "approximately", the first eclipse "vers 12,6 tours par seconde", 70 948 leagues of 25 to the degree
from 28 observations (Fizeau, *Comptes rendus* 29, 1849, p. 90–92); a wheel that reached just under 41 turns a second (Wikipedia, after
Frercks 2000).

**What it leaves out.** The width of the point of light at the teeth, which rounds the corners of the curve; light scattered back by the teeth;
the flicker of the air; teeth not quite as wide as the gaps, with which no speed makes it wholly bright or wholly dark.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Light in air, km/s.
AIR_KM_S = 299_792.458 / 1.000296
#: So little of the brightest light the eye takes for dark, per cent: assumed.
DARK_PCT = 5.0
#: Fizeau's wheel turned no faster than just under this, turns a second.
FIZEAU_MOST = 41.0
#: The bounds.
TURNS = (1.0, 90.0)
DISTANCE_KM = (1.0, 25.0)
TEETH = (100, 1000)


@dataclass(frozen=True)
class Setup:
    """The wheel's turns a second, the way to the mirror in km, and the wheel's teeth."""

    turns: float = 6.0
    distance_km: float = 8.633
    teeth: int = 720

    def __post_init__(self) -> None:
        for name, value, (least, most) in (
            ("the turns a second", self.turns, TURNS),
            ("the kilometres to the mirror", self.distance_km, DISTANCE_KM),
            ("the teeth", self.teeth, TEETH),
        ):
            if not least <= value <= most:
                raise ValueError(f"{name} are {least:g} to {most:g}")
        if self.teeth != int(self.teeth):
            raise ValueError("the teeth are a whole number")


@dataclass(frozen=True)
class WheelFigures:
    #: How long the light is under way, there and back, and how long a tooth takes to stand where a gap was, millionths of a second.
    travel_us: float
    tooth_us: float
    #: By how many widths of a tooth the wheel moves on while the light is under way.
    widths: float
    #: The light that comes back to the eye, per cent of the brightest; and how often a second the wheel lets light out.
    brightness_pct: float
    flashes: float
    #: The turns a second at which it is dark for the first time.
    first_dark: float
    #: The darkness nearest to these turns, counted from a wheel at rest; what who takes these turns for it gets for the speed of light, and by
    #: how much that is off; and how far off one can be with the star still taken for gone.
    order: int
    reading_km_s: float
    error_pct: float
    blur_pct: float


def figures(s: Setup) -> WheelFigures:
    first = AIR_KM_S / (4 * s.teeth * s.distance_km)
    widths = s.turns / first
    order = math.floor(widths / 2) + 1
    odd = 2 * order - 1
    return WheelFigures(
        travel_us=2e6 * s.distance_km / AIR_KM_S,
        tooth_us=1e6 / (2 * s.teeth * s.turns),
        widths=widths,
        brightness_pct=100 * abs(widths - odd),
        flashes=s.teeth * s.turns,
        first_dark=first,
        order=order,
        reading_km_s=4 * s.teeth * s.distance_km * s.turns / odd,
        error_pct=100 * (widths / odd - 1),
        blur_pct=DARK_PCT / odd,
    )


@dataclass(frozen=True)
class Corner:
    turns: float
    brightness_pct: float


def corners(s: Setup) -> list[Corner]:
    """The brightness over the turns a second, from rest to the slider's end, by the corners of its zigzag."""
    first = figures(s).first_dark
    last = math.floor(TURNS[1] / first)
    out = [Corner(k * first, 0.0 if k % 2 else 100.0) for k in range(last + 1)]
    end = Setup(TURNS[1], s.distance_km, s.teeth)
    return [*out, Corner(TURNS[1], figures(end).brightness_pct)]


@dataclass(frozen=True)
class Film:
    """Where light is at one moment, as stretches of the way from the wheel (0) to the mirror (1): going out, coming back; and whether some of
    it is passing the wheel on its way to the eye."""

    out: list[tuple[float, float]]
    back: list[tuple[float, float]]
    seen: bool


def film(s: Setup, passed: float) -> Film:
    """The light once ``passed`` gaps have gone by: a gap stands in the beam for the first half of each, a tooth for the second."""
    if not (math.isfinite(passed) and passed >= 0):
        raise ValueError("the gaps gone by are a number from 0")
    under_way = figures(s).widths / 2
    turned = passed - under_way / 2
    out, back = [], []
    for k in range(math.floor(passed - under_way), math.floor(passed) + 1):
        # What left through gap k: gone out since `turned`, on its way back if it left before.
        newest, oldest = min(k + 0.5, passed), max(k, turned)
        if newest > oldest:
            out.append((2 * (passed - newest) / under_way, 2 * (passed - oldest) / under_way))
        newest, oldest = min(k + 0.5, turned), max(k, passed - under_way)
        if newest > oldest:
            back.append((2 * (oldest - passed + under_way) / under_way, 2 * (newest - passed + under_way) / under_way))
    left = passed - under_way
    return Film(out=out, back=back, seen=passed % 1 < 0.5 and left % 1 < 0.5)
