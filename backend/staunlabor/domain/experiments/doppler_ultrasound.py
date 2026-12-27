"""Blood one can hear (the page ``bloodflow``): a probe sends ultrasound into an artery, the echo from the moving blood comes
back a little higher or lower, and that small difference is a tone in the range of hearing.

**The shift** (:func:`shift_hz`): ``Δf = 2·f₀·v·cos θ / c`` with the sound's 1540 m/s in tissue (Meola and others, *J Vasc
Access* 2021, doi:10.1177/11297298211018060, who print "1540 cm/s"; OpenStax, *College Physics 2e*, 17.7, has m/s). ``θ`` lies
between the blood's way and the way from the blood to the probe: 0° straight at it, 90° across, 180° straight away.
OpenStax reckons the two shifts one after the other, on the blood and back from it; the formula drops terms of the size ``v/c``, here at
most 0.13 %.

**The pulses** (:func:`read_hz`). A probe that sends pulses learns of the difference only once a pulse. It tells shifts apart
between minus and plus half the pulse rate; any other appears inside, whole pulse rates away (US patent 4,817,618; Uppal and
Mogra, *Australas J Ultrasound Med* 2010, doi:10.1002/j.2205-0140.2010.tb00216.x). The rate has an end too: the echo of a
pulse should be back before the next goes out, ``t = 2d/c`` (the same patent).

**The heartbeat** (:func:`speed_cm_s`) is this module's own curve, no measurement: from the slowest speed quickly up to the
peak and gently down again, one beat a second. Only its two ends are measured ones, the means in the left common carotid artery of 50 healthy
men, 72 and 21 cm/s (Chowdhury and Saha, *IAHS Medical Journal* 2021); the slowest is 21/72 of the peak at every setting.

**Left out**: that the blood is slower at the wall than in the middle, so that a real instrument hears many tones at once,
a hiss; the vessel's own wall moving and the filter against it; the loss on the way; noise; the width of the beam.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

SOUND_M_S = 1540.0
#: The means of the slowest and the fastest speed in a beat, left common carotid artery, men, cm/s.
SLOWEST_CM_S = 21.0
FASTEST_CM_S = 72.0
#: One beat, and the time from its start to the peak, s: chosen here.
BEAT_S = 1.0
RISE_S = 0.12
#: The mistake in the angle the page asks about, degrees.
OFF_DEG = 5.0
#: Below this the ear hears no tone, Hz.
AUDIBLE_HZ = 20.0
#: Nearer to a right angle than this, as a cosine, there is no speed to be read.
ACROSS = 1e-9
#: A shift at the limit itself still counts as read right, though rounding puts it a hair beyond; in pulse rates.
HAIR = 1e-9

BOUNDS: dict[str, tuple[float, float]] = {
    "peak_cm_s": (10.0, 200.0),
    "angle_deg": (0.0, 180.0),
    "mhz": (2.0, 10.0),
    "pulses_khz": (2.0, 8.0),
}


@dataclass(frozen=True)
class Setup:
    """The blood's speed at the peak of a beat, cm/s; the angle between its way and the way to the probe, degrees; the probe's
    pitch, MHz; and how many thousand pulses it sends a second."""

    peak_cm_s: float = FASTEST_CM_S
    angle_deg: float = 60.0
    mhz: float = 5.0
    pulses_khz: float = 6.0

    def __post_init__(self) -> None:
        for name, (low, high) in BOUNDS.items():
            value = getattr(self, name)
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} is {low:g} to {high:g}")


@dataclass(frozen=True)
class BloodflowFigures:
    """At the peak of the beat: the echo's shift, Hz, and what the instrument reads for it; the speed it makes of that, cm/s, its
    sign the direction, ``None`` straight across; half the pulse rate, Hz, and the speed that belongs to it; the depth down to
    which an echo is back before the next pulse, cm; and by how many per cent the speed is read too high if the angle is taken
    five degrees too large, ``None`` where that reaches the right angle."""

    shift_hz: float
    read_hz: float
    read_cm_s: float | None
    limit_hz: float
    limit_cm_s: float | None
    depth_cm: float
    off_percent: float | None


def speed_cm_s(setup: Setup, t: float) -> float:
    """The blood's speed ``t`` seconds into the beat."""
    rise = (t % BEAT_S) / RISE_S
    low = SLOWEST_CM_S / FASTEST_CM_S
    return setup.peak_cm_s * (low + (1 - low) * rise * math.exp(1 - rise))


def _hz_per_cm_s(setup: Setup) -> float:
    return 2 * setup.mhz * 1e6 * math.cos(math.radians(setup.angle_deg)) / (100 * SOUND_M_S)


def shift_hz(setup: Setup, speed: float) -> float:
    """How much higher the echo is than the probe's own sound for blood at ``speed`` cm/s; negative where it is lower."""
    return speed * _hz_per_cm_s(setup)


def read_hz(setup: Setup, shift: float) -> float:
    """What is read of a shift once a pulse: the one of its aliases within plus and minus half the pulse rate."""
    rate = 1000 * setup.pulses_khz
    turns = max(0, math.ceil(abs(shift) / rate - 0.5 - HAIR))
    return shift - math.copysign(rate * turns, shift)


def off_percent(angle_deg: float) -> float | None:
    """By how much the speed comes out too high if the angle to the blood's line is taken five degrees too large."""
    sharp = min(angle_deg, 180 - angle_deg)
    if sharp + OFF_DEG >= 90:
        return None
    return 100 * (math.cos(math.radians(sharp)) / math.cos(math.radians(sharp + OFF_DEG)) - 1)


def figures(setup: Setup) -> BloodflowFigures:
    """The page's numbers for ``setup``."""
    per = _hz_per_cm_s(setup)
    across = abs(math.cos(math.radians(setup.angle_deg))) < ACROSS
    shift = shift_hz(setup, setup.peak_cm_s)
    read = read_hz(setup, shift)
    limit = 500 * setup.pulses_khz
    return BloodflowFigures(
        shift_hz=shift,
        read_hz=read,
        read_cm_s=None if across else read / per,
        limit_hz=limit,
        limit_cm_s=None if across else limit / abs(per),
        depth_cm=100 * SOUND_M_S / (2 * 1000 * setup.pulses_khz),
        off_percent=off_percent(setup.angle_deg),
    )
