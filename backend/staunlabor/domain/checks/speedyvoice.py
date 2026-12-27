"""The voice played faster, checked: a recording run at double speed against Wikipedia's "scaled at the same ratio as the
speed", its pitch measured in the samples played; a quarter off the time against the example of Wikipedia's article on
time-compressed speech; the pitch kept by pieces that fit, measured likewise; what a seam leaves of the lowest tone, against
two turned arrows added by hand (derived); the cuts' own hum where blind seams undo the voice (derived); and the furthest a
piece need be moved for the deepest usual man's voice (derived).

There is no time loop: the page draws and plays the browser port's samples (``simulate/speedyvoice.ts``), held to this
engine by ``simulate/cases``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import pitch_time as engine

_STRETCH = Source(
    cite="Wikipedia, “Audio time stretching and pitch scaling”, §Resampling",
    url="https://en.wikipedia.org/wiki/Audio_time_stretching_and_pitch_scaling",
    quote="When using this method, the frequencies in the recording are always scaled at the same ratio as the speed, "
    "transposing its pitch up or down in the process.",
)
_EXAMPLE = Source(
    cite="Wikipedia, “Time-compressed speech”, introduction",
    url="https://en.wikipedia.org/wiki/Time-compressed_speech",
    quote="For example: a paragraph that might normally be expected to take 20 seconds to read, might instead be presented "
    "in 15 seconds, which would represent a time-compression of 25% (5 seconds out of 20).",
)
_CYCLES = Source(
    cite="Wikipedia, “Time-compressed speech”, §Methods",
    url="https://en.wikipedia.org/wiki/Time-compressed_speech",
    quote="DSP systems can detect the beginning and end of each cycle and then skip over some fraction of those cycles, "
    "causing the material to be presented at a faster rate, without changing the pitch",
)
_OLA = Source(
    cite="J. Driedger and M. Müller, “TSM Toolbox: MATLAB implementations of time-scale modification algorithms”, Proc. "
    "DAFx-14, Erlangen (2014), §2.1",
    url="https://dafx14.fau.de/papers/dafx14_jonathan_driedger_tsm_toolbox_matlab_imple.pdf",
    quote="In OLA, the synthesis frames are computed by just windowing the analysis frames with a window function w and not "
    "processing them any further. Although OLA is very efficient, adding up the unmodified synthesis frames usually "
    "introduces phase discontinuities into the output signal. Periodic, and therefore harmonic structures in the input "
    "signal are not preserved",
)
_WSOLA = Source(
    cite="J. Driedger and M. Müller (2014), §2.2",
    url="https://dafx14.fau.de/papers/dafx14_jonathan_driedger_tsm_toolbox_matlab_imple.pdf",
    quote="The position of each analysis frame in the input signal may be shifted on the time-axis by some ∆∈[−∆max :∆max ] "
    "such that the waveforms of two overlapping synthesis frames are as similar as possible in the overlapping regions.",
)
_VOICE = Source(
    cite="Wikipedia, “Voice frequency”, §Fundamental frequency",
    url="https://en.wikipedia.org/wiki/Voice_frequency",
    quote="The voiced speech of a typical adult male will have a fundamental frequency from 90 to 155 Hz, and that of a "
    "typical adult female from 165 to 255 Hz.",
)

_DEEPEST_HZ = 90.0


def _page(method: str, **other: float) -> engine.SpeedFigures:
    return engine.figures(engine.Setup(method, **other))


def _arrows() -> float:
    """Two arrows of length one half, one turned by 1.8 turns against the other, added."""
    turn = 2 * math.pi * 120 * 0.015
    return math.hypot(0.5 + 0.5 * math.cos(turn), 0.5 * math.sin(turn))


CASES: tuple[Case, ...] = (
    Case(
        key="tape",
        unit="Hz",
        expected=lambda: 2 * 120.0,
        measured=lambda: _page("tape").heard_hz,
        # The pitch is read off samples of a phrase that swells and fades: 1·10⁻⁴ off.
        tolerance=1e-3,
        sources=(_STRETCH,),
        setting={"method": "tape", "speed": 2.0, "pitch_hz": 120.0},
    ),
    Case(
        key="quarter",
        unit="s",
        # The phrase of 1.25 s, a quarter of it gone.
        expected=lambda: 1.25 * 15 / 20,
        measured=lambda: _page("matched", speed=20 / 15).played_s,
        tolerance=1e-9,
        sources=(_EXAMPLE,),
        setting={"method": "matched", "speed": 20 / 15},
    ),
    Case(
        key="kept",
        unit="Hz",
        expected=lambda: 120.0,
        measured=lambda: _page("matched").heard_hz,
        tolerance=1e-3,
        sources=(_CYCLES, _WSOLA),
        setting={"method": "matched", "speed": 2.0, "pitch_hz": 120.0, "piece_ms": 25.0, "tolerance_ms": 5.0},
    ),
    Case(
        key="seam",
        unit="",
        expected=_arrows,
        measured=lambda: _page("blind", piece_ms=30.0).seam,
        tolerance=1e-6,
        sources=(_OLA,),
        setting={"method": "blind", "speed": 2.0, "pitch_hz": 120.0, "piece_ms": 30.0},
        derived=True,
    ),
    Case(
        key="hum",
        unit="Hz",
        # 240 Hz is three times the 80 cuts a second, so every tone left is a multiple of 80 Hz.
        expected=lambda: 1 / 0.0125,
        measured=lambda: _page("blind").heard_hz,
        tolerance=1e-3,
        sources=(_OLA,),
        setting={"method": "blind", "speed": 2.0, "pitch_hz": 120.0, "piece_ms": 25.0},
        derived=True,
    ),
    Case(
        key="enough",
        unit="ms",
        expected=lambda: 1000 / _DEEPEST_HZ / 2,
        measured=lambda: 1000 * _page("matched", pitch_hz=_DEEPEST_HZ, tolerance_ms=6.0).enough_s,
        tolerance=1e-9,
        sources=(_VOICE, _WSOLA),
        setting={"method": "matched", "speed": 2.0, "pitch_hz": _DEEPEST_HZ, "tolerance_ms": 6.0},
        derived=True,
    ),
)
