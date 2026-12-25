"""When a light holds still (the page ``flicker``): how fast a lamp must swing before the eye sees it steady, by a
published model of the eye as a chain of slow stages; and what a gaze that jumps makes of the same lamp.

**Sources.** A. T. Rider, G. B. Henning and A. Stockman, "Light adaptation controls visual sensitivity by adjusting the
speed and gain of the response to light", PLOS ONE 14 (2019) e0220358: the model and its standard observer, fitted to
65 years of flicker measurements. M. Fernandez-Alonso, W. Innes and J. C. A. Read, "Peripheral Flicker Fusion at High
Luminance: Beyond the Ferry–Porter Law", Vision 7 (2023) 26: from a lamp's luminance to the light on the retina.

**The light on the retina** (:func:`trolands`): luminance times the pupil's area, the pupil's rim counting less (the
Stiles–Crawford effect), their eq. (3). The pupil is held at 3 mm: assumed, it is what that paper takes for a screen.

**The eye** (:func:`contrast_sensitivity`). Six smoothing stages one after the other, four of which speed up with the
light (their corner frequency is :func:`corner_hz`, eq. 3) and two do not, two stages that hold back what is slow, and a
gain that falls once the light is strong (eq. 4). Their product (eq. 2) is the reciprocal of the smallest amplitude
just seen; times the mean light it is the reciprocal of the smallest contrast.

**The lamp.** It swings about a steady mean, softly (a sine) or on and off for equal times. Of the hard swing only its
fundamental is counted, ``4/π`` times the swing (Fourier): from 10 Hz on every faster part is weaker by the time it is
through. The light holds still where that ripple falls below the just visible one (:func:`limit_hz`).

**The gaze that jumps** (:func:`spacing_deg`). While the eye turns, each flash lands on another place of the retina:
the turn between two flashes is the speed over the rate. Constant speed: a real jump speeds up and slows down.

**Left out**: how large the lamp is and where in the field it stands (the measurements are of small fields looked at
straight; large ones off to the side flicker to higher rates), the rods in dim light, how people differ, how the pupil
follows the light, and whether the images of a jump are far enough apart and bright enough to be seen.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The pupil's diameter, mm: assumed, held.
PUPIL_MM = 3.0
#: Eq. (3): the corner frequency's factor, Hz, its exponent, and the roof it stops at, Hz.
CORNER_HZ = 4.48
CORNER_POWER = 0.181
CORNER_ROOF_HZ = 18.49
#: The two stages that do not speed up, Hz; how much of itself each braking stage takes away.
FIXED_HZ = 30.9
BRAKE = 0.80
#: Eq. (4): the light at which the gain has halved, log₁₀ trolands, and the gain's height for the mean observer.
GAIN_TD_LOG = 3.13
GAIN_LOG = 11.03
#: The bounds: the rate, Hz, the lamp's mean luminance, cd/m², the swing as a share of the mean, the gaze's speed, °/s.
RATE_HZ = (10.0, 2000.0)
LUMINANCE = (0.5, 50000.0)
SWING = (0.02, 1.0)
GAZE_DEG_S = (50.0, 700.0)
#: Where the peak of the sensitivity is looked for, Hz, and the rate no limit lies beyond.
PEAK_HZ = (0.5, 40.0)
BEYOND_HZ = 200.0


@dataclass(frozen=True)
class Lamp:
    rate_hz: float = 30.0
    #: Its mean, in cd/m².
    luminance: float = 200.0
    #: How far it goes up and down, as a share of the mean: 1 goes out altogether.
    swing: float = 1.0
    #: On and off for equal times, or softly as a sine.
    hard: bool = True

    def __post_init__(self) -> None:
        for value, (low, high), what in (
            (self.rate_hz, RATE_HZ, "the rate is 10 to 2000 Hz"),
            (self.luminance, LUMINANCE, "the luminance is 0.5 to 50000 cd/m²"),
            (self.swing, SWING, "the swing is 0.02 to 1 of the mean"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(what)


@dataclass(frozen=True)
class Figures:
    #: The light on the retina, trolands.
    retina_td: float
    #: The smallest swing of a sine at this rate that is just seen, as a share of the mean.
    needed: float
    #: The lamp's ripple over that: above 1 it is seen to flicker.
    ripple: float
    #: The rate from which the lamp holds still, Hz; None where no rate flickers.
    limit_hz: float | None


def trolands(luminance: float) -> float:
    """``I = π·d²/4·L·(1 − (d/9.7)² + (d/12.4)⁴)`` with ``d`` = 3 mm."""
    d = PUPIL_MM
    return math.pi * d**2 / 4 * luminance * (1 - (d / 9.7) ** 2 + (d / 12.4) ** 4)


def corner_hz(retina_td: float) -> float:
    """``f_c = min(4.48·I^0.181, 18.49)``: the brighter, the faster the four stages, up to a roof."""
    return min(CORNER_HZ * retina_td**CORNER_POWER, CORNER_ROOF_HZ)


def contrast_sensitivity(retina_td: float, rate_hz: float) -> float:
    """``S = I·A``, with their eq. (2) for ``A``: one over the smallest swing of a sine just seen, as a share of the
    mean."""
    corner = corner_hz(retina_td)
    moving = rate_hz**2 + corner**2
    held_back = (rate_hz**2 + ((1 - BRAKE) * corner) ** 2) / moving
    fixed = rate_hz**2 + FIXED_HZ**2
    gain = 10**GAIN_LOG / (retina_td + 10**GAIN_TD_LOG)
    # Four stages of 1/√(f² + f_c²) and two of 1/√(f² + f_cL²); two braking ones of the root of `held_back`.
    return retina_td * gain / moving**2 * held_back / fixed


def fundamental(lamp: Lamp) -> float:
    """The lamp's swing at its own rate: ``4/π`` of a hard swing, all of a soft one."""
    return lamp.swing * (4 / math.pi if lamp.hard else 1.0)


def _peak_hz(retina_td: float) -> float:
    """The rate the eye is most sensitive at, by thirds: the sensitivity rises to it and falls beyond."""
    low, high = PEAK_HZ
    for _ in range(80):
        third = (high - low) / 3
        if contrast_sensitivity(retina_td, low + third) < contrast_sensitivity(retina_td, high - third):
            low += third
        else:
            high -= third
    return (low + high) / 2


def limit_hz(luminance: float, fundamental_swing: float) -> float | None:
    """The rate beyond the peak at which the ripple is just seen no more, by halving; None if even at the peak it is
    not seen."""
    retina = trolands(luminance)
    low, high = _peak_hz(retina), BEYOND_HZ
    if fundamental_swing * contrast_sensitivity(retina, low) < 1:
        return None
    for _ in range(60):
        middle = (low + high) / 2
        if fundamental_swing * contrast_sensitivity(retina, middle) >= 1:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def figures(lamp: Lamp) -> Figures:
    retina = trolands(lamp.luminance)
    sensitivity = contrast_sensitivity(retina, lamp.rate_hz)
    return Figures(
        retina_td=retina,
        needed=1 / sensitivity,
        ripple=fundamental(lamp) * sensitivity,
        limit_hz=limit_hz(lamp.luminance, fundamental(lamp)),
    )


def spacing_deg(gaze_deg_s: float, rate_hz: float) -> float:
    """``Δ = v/f``: how far apart two flashes land while the gaze turns."""
    if not (math.isfinite(gaze_deg_s) and GAZE_DEG_S[0] <= gaze_deg_s <= GAZE_DEG_S[1]):
        raise ValueError("the gaze turns at 50 to 700 degrees a second")
    return gaze_deg_s / rate_hz
