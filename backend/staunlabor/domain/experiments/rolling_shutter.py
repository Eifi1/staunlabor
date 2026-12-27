"""The stripe across a filmed screen (the page ``rollingshutter``): a camera that reads its picture line by line, before a light that
goes on and off faster than one sees.

**The light.** A screen dimmed by switching its backlight on and off (pulse-width modulation; Wikipedia, "Flicker (screen)": "at
rates from several kHz to as little as 180 Hz"), on for the share ``D`` of each period ``1/f``; or a lamp on the mains, whose light
follows ``sin²`` and so comes and goes twice in each cycle of the current, 100 or 120 times a second. That it goes fully dark in
between is the patents' assumption, not every lamp's.

**The camera.** Line ``y`` of picture ``n`` (0 at the top, 1 at the bottom) opens at ``n/F + y·T`` and gathers light for the time
``E``: a rolling shutter (US patent 7,142,234, "Method for mismatch detection between the frequency of illumination source and the
duration of optical integration time for imager with rolling shutter", equations 2 and 3). From this follow

* the stripes in a picture, ``f·T``, whatever the exposure (the patent says so);
* how much darker a stripe's middle is than the brightest line, which is naught when ``E`` is a whole number of periods: every line then sees the
  same light (US patent 7,911,505);
* the stripes' way from picture to picture: ``f/F`` periods pass between two pictures, and only what is left of a whole number
  shows, as with every sampling (Wikipedia, "Aliasing"); the stripes climb if ``f`` lies just above a whole multiple of ``F``.

**The film shown** (:attr:`Figures.slower`). Light and dark change places ``|passes|`` times a second; the page plays its film so
many times slower that this stays at 2.5 or fewer, under the three flashes a second of WCAG 2.3.1.

Left out: screens that light up line by line, as cathode-ray tubes and many organic ones do, whose stripes are fewer or more; the
camera's own correction, its noise and its curve of brightness; the slow glow of a phosphor; what moves in the picture; lamps
that never go dark: a filament lamp's light on 50 Hz mains is modulated by about 15 % only (Miller and others, "Flicker: A review of
temporal light modulation stimulus, responses, and measures", 2022), so its stripes are far paler than the ``lamp`` here gives. The
read-out time of the page's start, 20 ms, is chosen, not a phone's data sheet. Closed forms, the standard library.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

__all__ = ["Figures", "Setup", "figures", "phase", "picture"]

LIGHTS = ("screen", "lamp")
#: The sliders' ends: how often the light comes in a second, the read-out from the first line to the last and the exposure in ms,
#: the share of the time a screen's backlight is on. Neither read-out nor exposure lasts longer than a picture's turn.
LIGHT_HZ = (90.0, 400.0)
READOUT_MS = (2.0, 40.0)
EXPOSURE_MS = (0.1, 40.0)
DUTY = (0.05, 0.95)
#: Pictures a second, as cameras offer them.
FPS = (24, 25, 30, 50, 60)
#: So often in a second light and dark change places at most in the film the page shows.
FLASHES_HZ = 2.5
#: Rounding: 1000/60 ms is as long as a sixtieth of a second.
_ROUNDING = 1e-9


@dataclass(frozen=True)
class Setup:
    """The light, a dimmed screen or a lamp, how often it comes in a second and, for the screen, the share of the time it is on; the
    camera's pictures a second, its read-out from the first line to the last and its exposure, ms."""

    light: str = "screen"
    light_hz: float = 180.5
    duty: float = 0.5
    fps: int = 30
    readout_ms: float = 20.0
    exposure_ms: float = 4.0

    def __post_init__(self) -> None:
        if self.light not in LIGHTS:
            raise ValueError("the light is a screen or a lamp")
        if not LIGHT_HZ[0] <= self.light_hz <= LIGHT_HZ[1]:
            raise ValueError("the light comes 90 to 400 times a second")
        if not DUTY[0] <= self.duty <= DUTY[1]:
            raise ValueError("the screen is lit 5 to 95 % of the time")
        if self.fps not in FPS:
            raise ValueError("the camera takes 24, 25, 30, 50 or 60 pictures a second")
        turn = 1000 / self.fps + _ROUNDING
        if not (READOUT_MS[0] <= self.readout_ms <= READOUT_MS[1] and self.readout_ms <= turn):
            raise ValueError("the read-out takes 2 to 40 ms and no longer than a picture's turn")
        if not (EXPOSURE_MS[0] <= self.exposure_ms <= EXPOSURE_MS[1] and self.exposure_ms <= turn):
            raise ValueError("the exposure takes 0.1 to 40 ms and no longer than a picture's turn")


@dataclass(frozen=True)
class Figures:
    """The stripes in a picture; the exposure in the light's periods; the light the brightest and the darkest line gather, as shares
    of a light always on, and how much the darkest lacks against the brightest, 0 to 1; how often in a second a stripe passes a place
    of the picture, positive where the stripes climb, and their speed, picture heights a second, positive downwards; the exposure of
    one whole period, ms; and how many times slower the page plays the film."""

    stripes: float
    periods: float
    brightest: float
    darkest: float
    lacking: float
    passes_hz: float
    speed: float
    clean_ms: float
    slower: int


def _gathered(s: Setup, periods: float) -> float:
    """The light since the start of a period, in periods of a light always on."""
    if s.light == "lamp":
        return periods / 2 - math.sin(2 * math.pi * periods) / (4 * math.pi)
    whole = math.floor(periods)
    return whole * s.duty + min(periods - whole, s.duty)


def _extremes(s: Setup, periods: float) -> tuple[float, float]:
    """The light of the brightest and of the darkest line that is open for so many of the light's periods."""
    if s.light == "lamp":
        swing = abs(math.sin(math.pi * periods)) / (2 * math.pi * periods)
        return 0.5 + swing, 0.5 - swing
    whole = math.floor(periods)
    rest = periods - whole
    most = whole * s.duty + min(rest, s.duty)
    least = whole * s.duty + max(0.0, rest + s.duty - 1)
    return most / periods, least / periods


def phase(s: Setup, frame: int) -> float:
    """How far into its period the light is as the first line of a picture opens, 0 to 1."""
    if frame < 0:
        raise ValueError("the pictures are counted from 0")
    turns = s.light_hz * frame / s.fps
    return turns - math.floor(turns)


def picture(s: Setup, frame: int, lines: int) -> list[float]:
    """The light each of so many lines of a picture gathers, from the top, as a share of a light always on."""
    if not 1 <= lines <= 2000:
        raise ValueError("a picture has 1 to 2000 lines")
    first = phase(s, frame)
    periods = s.light_hz * s.exposure_ms / 1000
    down = s.light_hz * s.readout_ms / 1000
    opened = [first + down * (line + 0.5) / lines for line in range(lines)]
    return [(_gathered(s, at + periods) - _gathered(s, at)) / periods for at in opened]


def figures(s: Setup) -> Figures:
    stripes = s.light_hz * s.readout_ms / 1000
    periods = s.light_hz * s.exposure_ms / 1000
    brightest, darkest = _extremes(s, periods)
    # Whole periods between two pictures leave no trace; only the rest, half a period at most, moves the stripes.
    passes = s.light_hz - math.floor(s.light_hz / s.fps + 0.5) * s.fps
    return Figures(
        stripes=stripes,
        periods=periods,
        brightest=brightest,
        darkest=darkest,
        lacking=1 - darkest / brightest,
        passes_hz=passes,
        speed=-passes / stripes,
        clean_ms=1000 / s.light_hz,
        slower=max(1, math.ceil(abs(passes) / FLASHES_HZ - _ROUNDING)),
    )
