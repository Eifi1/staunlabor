"""Music as a groove (the page ``vinyl``): one tone on one side of a long-playing record, as the wavy line it is.

A record turns ``33⅓`` times a minute, so the groove runs under the needle at ``u = 2π·R·n``, and a tone of the frequency
``f`` is a wave of the length ``u/f`` in its walls. How far a wall swings follows from the speed it is recorded with,
``A = v/(2πf)``: 5 cm/s for each of the two channels is the reference at 1000 Hz (NAB standard, 1964, 3.15). Recorded with
one speed at every pitch, a low tone would need a wide groove and a high one would be lost in the surface's noise; the
recording curve (RIAA; the three time constants 3180, 318 and 75 µs) therefore turns the lows down and the highs up, and
the player turns both back.

**Two channels in one groove.** The walls stand at right angles, each 45° from the disc's surface, the left channel in the
inner wall, the right one in the outer (NAB 3.40 to 3.50). Each wall moves along its own normal. Both alike, the groove
swings from side to side; opposed, up and down, wider and narrower; one alone, aslant. Seen from above, each edge moves by
``√2`` times its own wall's swing, and by nothing of the other's.

**The needle** is a ball of 18 µm. Against each wall it touches a hill-and-dale line in that wall's own plane, so its
centre runs where a circle rolling on that line leaves it (``traced``): as deep as the wall while the wall's tightest
curve is wider than the ball, less deep where it is narrower. Di Toro (1937, abstract) calls that comparison alone an
"extremely inaccurate criterion of good-quality reproduction" and asks for five times the tip's radius: ``clear``.

**The side.** The turns lie 70 µm apart where nothing sounds (Wikipedia, de) and further by what both facing walls swing;
filled with this one tone, the band from the outermost to the innermost groove gives the minutes and the length.

Left out: elliptical needles, the needle's mass and spring (a real one leaves a wall it cannot follow), the vinyl's give,
the angle between cutter and pickup, warps and noise. Real music is many tones at once, mostly far below the reference in
the treble, and a real cutter varies depth and spacing with the music.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

#: Turns a second: 33⅓ a minute.
TURNS_S = 100.0 / 3.0 / 60.0
#: The innermost and the outermost groove's radius, mm (RIAA Bulletin E 4: 4¾ and 11½ inches across).
RADII_MM = (60.325, 146.05)
#: One channel's peak speed at 1000 Hz and 0 dB, m/s, in its own wall's plane (NAB 3.15).
REFERENCE_M_S = 0.05
#: The recording curve's three time constants, s.
SHELF_S, BASS_S, TREBLE_S = 3180e-6, 318e-6, 75e-6
#: The needle's ball, µm (0.7 mil, NAB 2.55's upper end).
TIP_UM = 18.0
#: How many times the ball's radius the tightest curve needs for a clean tone (Di Toro 1937).
CLEAN = 5.0
#: The unmodulated groove's width at the top, µm (0.0022 inches), and what the RIAA lets it shrink to (0.0010 inches).
WIDTH_UM, NARROWEST_UM = 56.0, 25.4
#: From one turn to the next where nothing sounds, µm.
SILENT_UM = 70.0
FREQS_HZ = (20.0, 20000.0)
LEVELS_DB = (-30.0, 10.0)
#: Halvings of the two searches: far below a double's last digit.
HALVINGS = 60

Sides = Literal["same", "right", "opposed"]
SIDES: tuple[Sides, ...] = ("same", "right", "opposed")


@dataclass(frozen=True)
class Tone:
    """One tone in the groove: its frequency, its level over the reference, where on the side, with the recording curve or
    without, and which walls carry it (both alike, the right channel alone, the two opposed)."""

    freq_hz: float = 1000.0
    level_db: float = 0.0
    radius_mm: float = RADII_MM[1]
    curve: bool = True
    sides: Sides = "same"

    def __post_init__(self) -> None:
        bounds = (
            ("frequency, Hz,", self.freq_hz, FREQS_HZ),
            ("level, dB,", self.level_db, LEVELS_DB),
            ("radius, mm,", self.radius_mm, RADII_MM),
        )
        for name, value, (low, high) in bounds:
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"the {name} is {low:g} to {high:g}")
        if self.sides not in SIDES:
            raise ValueError(f"the sides are one of {', '.join(SIDES)}")


@dataclass(frozen=True)
class GrooveFigures:
    """What the tone is on the record: the groove's speed under the needle, the wave's length, a wall's swing to either
    side of its rest, the whole groove's sideways and up and down, the recording curve's share, the tightest curve, how
    much of the swing the needle still makes and whether it follows, cleanly; the highest tone it follows here (``None``:
    beyond 20 kHz); the groove's narrowest width; and a side full of this tone: its spacing, minutes and length."""

    speed_m_s: float
    wave_um: float
    swing_um: float
    sideways_um: float
    upright_um: float
    gain_db: float
    tightest_um: float
    kept: float
    follows: bool
    clean: bool
    highest_hz: float | None
    narrowest_um: float
    spacing_um: float
    minutes: float
    length_m: float


def speed_m_s(radius_mm: float) -> float:
    """How fast the groove runs under the needle, m/s."""
    return 2 * math.pi * radius_mm * 1e-3 * TURNS_S


def _raw(freq_hz: float) -> float:
    w = 2 * math.pi * freq_hz
    return math.hypot(1, w * SHELF_S) * math.hypot(1, w * TREBLE_S) / math.hypot(1, w * BASS_S)


def gain(freq_hz: float) -> float:
    """The recording curve: how many times faster than at 1000 Hz the walls move at the same loudness."""
    return _raw(freq_hz) / _raw(1000.0)


def swing_um(tone: Tone) -> float:
    """How far a sounding wall swings to either side of its rest, along its own normal, µm."""
    speed = REFERENCE_M_S * 10 ** (tone.level_db / 20) * (gain(tone.freq_hz) if tone.curve else 1.0)
    return speed / (2 * math.pi * tone.freq_hz) * 1e6


def tightest_um(wave_um: float, swing: float) -> float:
    """The radius of the wave's tightest curve, at its crests and in its dips, µm."""
    return (wave_um / (2 * math.pi)) ** 2 / swing


def traced(wave_um: float, swing: float, at: float) -> float:
    """Where the ball stands on a wall ``swing·cos``, ``at`` waves past a crest, µm from the wall's rest.

    It touches the wall a little nearer the crest, at ``c``, with its centre along the wall's normal there. From the crest
    to the dip the centre's way over ``c`` only bends downwards, so the first point under it is the only one."""
    k = 2 * math.pi / wave_um
    past = abs(at - round(at)) * wave_um
    low, high = 0.0, past
    for _ in range(HALVINGS):
        c = (low + high) / 2
        slope = swing * k * math.sin(k * c)
        if c + TIP_UM * slope / math.hypot(1, slope) < past:
            low = c
        else:
            high = c
    slope = swing * k * math.sin(k * high)
    return swing * math.cos(k * high) + TIP_UM / math.hypot(1, slope) - TIP_UM


def read_um(wave_um: float, swing: float, sides: Sides, at: float) -> tuple[float, float]:
    """What the needle makes of the left and of the right wall ``at`` waves on, µm outwards from their rest. The inner
    wall pushes it outwards and the outer one inwards, so the two round off opposite halves of the wave."""
    right = -traced(wave_um, swing, at + 0.5)
    if sides == "same":
        return traced(wave_um, swing, at), right
    return (traced(wave_um, swing, at + 0.5) if sides == "opposed" else 0.0), right


def _tightest_of(tone: Tone, freq_hz: float) -> float:
    other = Tone(freq_hz, tone.level_db, tone.radius_mm, tone.curve, tone.sides)
    return tightest_um(speed_m_s(tone.radius_mm) / freq_hz * 1e6, swing_um(other))


def _highest_hz(tone: Tone) -> float | None:
    """The highest tone of this level whose tightest curve still takes the ball: the higher, the tighter, always."""
    low, high = FREQS_HZ
    if _tightest_of(tone, high) >= TIP_UM:
        return None
    for _ in range(HALVINGS):
        middle = math.sqrt(low * high)
        if _tightest_of(tone, middle) >= TIP_UM:
            low = middle
        else:
            high = middle
    return low


def figures(tone: Tone) -> GrooveFigures:
    """Everything the page says about one tone."""
    speed = speed_m_s(tone.radius_mm)
    wave = speed / tone.freq_hz * 1e6
    swing = swing_um(tone)
    left = {"same": swing, "right": 0.0, "opposed": -swing}[tone.sides]
    upright = abs(swing - left) / math.sqrt(2)
    tightest = tightest_um(wave, swing)
    spacing = SILENT_UM + math.sqrt(2) * (abs(left) + swing)
    inner, outer = RADII_MM
    return GrooveFigures(
        speed_m_s=speed,
        wave_um=wave,
        swing_um=swing,
        sideways_um=abs(swing + left) / math.sqrt(2),
        upright_um=upright,
        gain_db=20 * math.log10(gain(tone.freq_hz)) if tone.curve else 0.0,
        tightest_um=tightest,
        kept=(read_um(wave, swing, tone.sides, 0.0)[1] - read_um(wave, swing, tone.sides, 0.5)[1]) / (2 * swing),
        follows=tightest >= TIP_UM,
        clean=tightest >= CLEAN * TIP_UM,
        highest_hz=_highest_hz(tone),
        narrowest_um=max(0.0, WIDTH_UM - 2 * upright),
        spacing_um=spacing,
        minutes=(outer - inner) * 1e3 / spacing / TURNS_S / 60,
        length_m=math.pi * (outer**2 - inner**2) / spacing,
    )
