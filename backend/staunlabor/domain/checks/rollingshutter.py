"""The stripe across a filmed screen, checked: the stripes in a picture, none at an exposure of a whole period, and stripes that stand
still, against the sources; and, worked out from them, how often a stripe passes, how dark it is and how fast it climbs.
"""

from __future__ import annotations

import math
from dataclasses import replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import rolling_shutter as engine

_MISMATCH = (
    "US patent 7,142,234 B2, “Method for mismatch detection between the frequency of illumination source and the "
)
_MISMATCH += "duration of optical integration time for imager with rolling shutter”"
_URL_MISMATCH = "https://patents.google.com/patent/US7142234B2/en"
_DETECTING = "US patent 7,911,505 B2, “Detecting illuminant flicker”"
_URL_DETECTING = "https://patents.google.com/patent/US7911505B2/en"

_STRIPES = Source(
    cite=_MISMATCH,
    url=_URL_MISMATCH,
    quote="Therefore, in this example, a VGA imager with 480 active lines will show approximately 4.4 periods of "
    "flicker-induced sine intensity fluctuations.",
)
_FULL_CYCLE = Source(
    cite=_DETECTING,
    url=_URL_DETECTING,
    quote="This exposure exhibits no banding, because each row of the image sensor is exposed for one full cycle of the "
    "illuminant flicker.",
)
_STILL = Source(
    cite=_DETECTING,
    url=_URL_DETECTING,
    quote="If the time interval from one frame to the next frame is an integer multiple of the illuminant flicker period, the "
    "column difference vector will not show exposure bands.",
)
_ALIAS = Source(
    cite="Wikipedia, “Aliasing”, Sampling sinusoidal functions",
    url="https://en.wikipedia.org/wiki/Aliasing",
    quote="the following functions of time (t) yield identical sets of samples if the sampling starts from t = 0 such that "
    "t = n/f_s where n = 0, 1, 2, 3, and so on: { sin(2π(f + N f_s)t + φ), N = 0, ±1, ±2, ±3, … }.",
)
_AMPLITUDE = Source(
    cite=f"{_MISMATCH}, equation 2",
    url=_URL_MISMATCH,
    quote="g(T₀) = ∫ L(t) dt = A/(4π·f) (2π·f·IT + cos(2π·f(2T₀ + IT))·sin(2π·f·IT))",
)
_SPEED = Source(
    cite=_MISMATCH,
    url=_URL_MISMATCH,
    quote="The “speed” of the running stripes depends on the light intensity phase difference corresponding to the time elapsed "
    "between the reset pointer hitting the same row in two subsequent frames.",
)

#: The patent's camera: 480 of 523 lines are read as a picture, in a turn of 1/25 s, under a lamp on 60 Hz mains.
_VGA = engine.Setup("lamp", 120.0, 0.5, 25, 40 * 480 / 523, 4.0)
_AT_25 = engine.Setup("lamp", 100.0, 0.5, 25, 20.0, 4.0)
_AT_30 = engine.Setup("lamp", 100.0, 0.5, 30, 20.0, 4.0)
#: The same, each line open for one whole period: 10 ms.
_CYCLE = replace(_AT_30, exposure_ms=engine.figures(_AT_30).clean_ms)
_SCREEN = engine.Setup()


def _setting(s: engine.Setup) -> dict[str, float | str]:
    return {
        "light": s.light,
        "light_hz": s.light_hz,
        "duty": s.duty,
        "fps": s.fps,
        "readout_ms": s.readout_ms,
        "exposure_ms": s.exposure_ms,
    }


def _slowest_alias() -> float:
    """Of all the frequencies 30 pictures a second cannot tell from 100 Hz, the one nearest naught."""
    return min(abs(100 + n * 30) for n in range(-50, 51))


def _lamp_lacks() -> float:
    """Equation 2 at the cosine's ends, 1 and −1, for 50 Hz mains and 4 ms."""
    turn = 2 * math.pi * 50 * 0.004
    return 1 - (turn - math.sin(turn)) / (turn + math.sin(turn))


def _climb() -> float:
    """Between two pictures pass 180.5/30 periods, 6 and a sixtieth; the picture's height is 180.5·0.020 periods."""
    return (180.5 / 30 - 6) / (180.5 * 0.020) * 30


CASES: tuple[Case, ...] = (
    Case(
        key="vga",
        unit="",
        expected=lambda: 4.4,
        measured=lambda: engine.figures(_VGA).stripes,
        # The patent rounds 4.405 to 4.4.
        tolerance=2e-3,
        sources=(_STRIPES,),
        setting=_setting(_VGA),
    ),
    Case(
        key="cycle",
        unit="",
        expected=lambda: 0.0,
        measured=lambda: engine.figures(_CYCLE).lacking,
        tolerance=1e-6,
        sources=(_FULL_CYCLE,),
        setting=_setting(_CYCLE),
    ),
    Case(
        key="still",
        unit="1/s",
        expected=lambda: 0.0,
        measured=lambda: abs(engine.figures(_AT_25).speed),
        tolerance=1e-6,
        sources=(_STILL,),
        setting=_setting(_AT_25),
    ),
    Case(
        key="passes",
        unit="Hz",
        expected=_slowest_alias,
        measured=lambda: abs(engine.figures(_AT_30).passes_hz),
        tolerance=1e-6,
        sources=(_ALIAS,),
        derived=True,
        setting=_setting(_AT_30),
    ),
    Case(
        key="lamp",
        unit="",
        expected=_lamp_lacks,
        measured=lambda: engine.figures(_AT_30).lacking,
        tolerance=1e-6,
        sources=(_AMPLITUDE,),
        derived=True,
        setting=_setting(_AT_30),
    ),
    Case(
        key="climb",
        unit="1/s",
        expected=_climb,
        measured=lambda: -engine.figures(_SCREEN).speed,
        tolerance=1e-6,
        sources=(_SPEED,),
        derived=True,
        setting=_setting(_SCREEN),
    ),
)
