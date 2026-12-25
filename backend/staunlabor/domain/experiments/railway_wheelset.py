"""The wheel that steers itself (the page ``railwheel``): two cone-shaped wheels
fixed to one axle, rolling along two rails, from above and from behind.

**The steering.** Both wheels turn equally fast, being one piece with the axle. Off
the middle by ``y`` to the right, the right wheel rolls on ``r + γ·y``, the left on
``r − γ·y`` (``γ`` the tread's taper, wider towards the inside), so the right one
gets further each turn and the pair rolls on a circle, ``1/R_w = 2γy/(s·r)``, back
towards the middle (Wikipedia, "Hunting oscillation"; ``s`` between the places the
wheels stand on). It arrives askew and runs over: ``y″ = −(2γ/(s·r))·y``, a sine of
Klingel's wavelength, ``λ = 2π·√(r·s/(2γ))`` (1883).

**The bend.** On a track of radius ``R`` the same law, seen from the track's middle,
is ``y″ = 1/R − (2γ/(s·r))·y`` (``y`` outwards): the wheels roll in balance at
Redtenbacher's ``y* = r·s/(2γR)`` (1855; I. Y. Shevtsov, *Wheel/Rail Interface
Optimisation*, Delft 2008, eq. 2.8, with ``b = s/2``). A pair that enters a bend in the
middle swings about ``y*``, out to twice of it.

**The flange.** The rim on a wheel's inner side leaves a play ``p`` to either side.
Where the path would go beyond, the page's flange stops the sideways motion and
sets the axle straight, ``y = ±p``, ``y′ = 0``, and the pair leaves it as soon as its
wheels steer back. **That rule is the page's own**; no source states it.

A taper of naught is a cylinder, which steers nowhere; a negative one narrows towards
the inside and steers away from the middle.

**The numbers of the start.** A taper of 1 in 20 (Wikipedia, "Wheelset"), 0.46 m of wheel
(one of Shevtsov's four), 8 mm of play (The Contact Patch, R0418; Shevtsov has
"typically 7 to 10 mm"), 1.5 m between the wheels' feet; the bend of 2000 m and
100 km/h are chosen.

**What it leaves out.** All forces: this is geometry, so the path does not depend on the
speed, and the swing neither dies away nor grows. Real wheels creep a little as they
roll; that and the springs damp the swing below a critical speed, and above it the
swing grows until the flanges hit (hunting), which this model cannot foretell. The
other axle of the bogie; treads and rail heads that are curved, new or worn; the
axle's tilt; the leaning track and the pull outwards in a bend. Klingel's formula
itself is linear: exact geometry gives a frequency some 2 to 3 % higher in practice (M. Antali,
G. Stepan, S. J. Hogan, "Kinematic oscillations of railway wheelsets", 2015).
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

Track = Literal["bend", "straight"]

#: s: between the places where the two wheels stand on the rails, standard gauge.
SPACING_M = 1.5
#: The stretch rolled, the straight before the bend begins, and the step.
RUN_M = 150.0
ENTRY_M = 20.0
STEP_M = 0.1
STEPS = 1500
ENTRY_STEPS = 200
#: The swing whose sideways shaking the page gives.
SWING_M = 0.005
#: The page's start.
START_KMH = 100.0
#: Rounding: a swing that just reaches the play does not count as a touch.
_TOUCH_M = 1e-12


@dataclass(frozen=True)
class Setup:
    #: γ: how much the tread's radius grows per metre towards the inside, 1 in 20.
    taper: float = 0.05
    #: r: the rolling radius with the pair in the middle.
    radius_m: float = 0.46
    #: p: how far the pair can shift to either side before a flange touches.
    play_m: float = 0.008
    track: Track = "bend"
    #: R: the bend's radius, to the middle of the track.
    bend_m: float = 2000.0
    #: How far off the middle the pair starts, straight ahead; to the bend's outside.
    start_m: float = 0.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.taper) and -0.5 <= self.taper <= 0.5):
            raise ValueError("the taper is at most a half, either way")
        if not (math.isfinite(self.radius_m) and 0.1 <= self.radius_m <= 1):
            raise ValueError("the wheels have a radius of 0.1 to 1 m")
        if not (math.isfinite(self.play_m) and 0.001 <= self.play_m <= 0.02):
            raise ValueError("the flanges leave a play of 1 to 20 mm")
        if self.track not in ("bend", "straight"):
            raise ValueError("the track is a bend or straight")
        if not (math.isfinite(self.bend_m) and 50 <= self.bend_m <= 100_000):
            raise ValueError("the bend has a radius of 50 m to 100 km")
        if not (math.isfinite(self.start_m) and abs(self.start_m) <= self.play_m):
            raise ValueError("the pair starts within the flanges' play")


@dataclass(frozen=True)
class Run:
    #: The offset from the track's middle every ``STEP_M``, from 0 to ``RUN_M``.
    offsets: tuple[float, ...]
    #: Where a flange first touches, m along the track; ``None`` if none does.
    contact_m: float | None


@dataclass(frozen=True)
class RailwheelFigures:
    #: λ: one swing's length; ``None`` for a pair that does not swing.
    wave_m: float | None
    #: How often it swings a second at the speed asked, and the sideways
    #: acceleration at the ends of a swing of ``SWING_M`` either way.
    frequency_hz: float | None
    shake_ms2: float | None
    #: y*: the offset at which the pair rolls round in balance, 0 on the straight.
    balance_m: float | None
    #: The two rolling radii's difference that the bend asks for.
    difference_m: float
    #: The tightest bend whose balance lies within the play.
    tightest_m: float | None
    #: The furthest the pair gets from the middle on this run.
    largest_m: float
    contact_m: float | None
    #: Whether a flange has to lead: the wheels alone do not come back from it.
    held: bool


def _steering(s: Setup) -> float:
    """``c = 2γ/(s·r)``: how much the path bends back per metre of offset, 1/m²."""
    return 2 * s.taper / (SPACING_M * s.radius_m)


def _curvature(s: Setup) -> float:
    return 1 / s.bend_m if s.track == "bend" else 0.0


def _roll(y: float, slope: float, c: float, bend: float) -> tuple[float, float]:
    """``y″ = bend − c·y`` over one step, exactly: a swing about ``bend/c`` for
    ``c > 0``, a parabola for a cylinder, running away for ``c < 0``."""
    h = STEP_M
    if c == 0:
        return y + slope * h + bend * h * h / 2, slope + bend * h
    middle = bend / c
    k = math.sqrt(abs(c))
    off = y - middle
    if c > 0:
        cos, sin = math.cos(k * h), math.sin(k * h)
        return middle + off * cos + slope / k * sin, slope * cos - off * k * sin
    cosh, sinh = math.cosh(k * h), math.sinh(k * h)
    return middle + off * cosh + slope / k * sinh, slope * cosh + off * k * sinh


def run(s: Setup) -> Run:
    """The pair rolled along the track, step by step, a flange stopping it at the play."""
    c, bend = _steering(s), _curvature(s)
    y, slope = s.start_m, 0.0
    offsets = [y]
    contact: float | None = None
    for i in range(STEPS):
        y, slope = _roll(y, slope, c, bend if i >= ENTRY_STEPS else 0.0)
        if abs(y) > s.play_m + _TOUCH_M:
            y, slope = math.copysign(s.play_m, y), 0.0
            if contact is None:
                contact = (i + 1) * STEP_M
        offsets.append(y)
    return Run(tuple(offsets), contact)


def figures(s: Setup, speed_kmh: float) -> RailwheelFigures:
    """What the page shows beside the drawing."""
    if not (math.isfinite(speed_kmh) and 1 <= speed_kmh <= 600):
        raise ValueError("the train runs at 1 to 600 km/h")
    c, bend = _steering(s), _curvature(s)
    rolled = run(s)
    wave = 2 * math.pi / math.sqrt(c) if c > 0 else None
    frequency = speed_kmh / 3.6 / wave if wave else None
    balance = bend / c if c > 0 else None
    return RailwheelFigures(
        wave_m=wave,
        frequency_hz=frequency,
        shake_ms2=(2 * math.pi * frequency) ** 2 * SWING_M if frequency else None,
        balance_m=balance,
        difference_m=SPACING_M * s.radius_m * bend,
        tightest_m=1 / (c * s.play_m) if c > 0 else None,
        largest_m=max(abs(y) for y in rolled.offsets),
        contact_m=rolled.contact_m,
        held=rolled.contact_m is not None and (balance is None or balance > s.play_m + _TOUCH_M),
    )
