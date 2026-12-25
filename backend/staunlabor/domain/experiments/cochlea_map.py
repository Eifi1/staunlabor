"""A piano in the ear (the page ``cochlea``): where along the inner ear's membrane a tone
swings strongest, and how much of the membrane one of the ear's filters takes up.

**The map** (:func:`frequency_at`, :func:`place_mm`). Greenwood's function for the human
ear, ``f = 165.4·(10^(2.1·x) − 0.88)`` in Hz, ``x`` the share of the membrane's length
counted from its far end (D. D. Greenwood, J. Acoust. Soc. Am. 87, 1990, 2592, as
Wikipedia's "Greenwood function" prints it); 35 mm is the length used there. This page
counts the place from the near end, the oval window, where the sound comes in.

**The filter** (:func:`erb_hz`, :func:`erb_mm`). The equivalent rectangular bandwidth of
Glasberg and Moore (1990), ``24.7·(4.37·f + 1)`` Hz with ``f`` in kHz, for young listeners
and moderate levels, 100 to 10,000 Hz. How long a piece of the membrane that is follows
from the map's slope (derived). Outside those bounds the formula is simply carried on.

**The wave** (:func:`wave`). The long-wave model as T. Reichenbach and A. J. Hudspeth
write it ("The physics of hearing", arXiv:1408.2085, eqs. 2.19, 2.30, 2.40): each short
piece of the membrane is an oscillator of its own with mass, stiffness and friction, tuned
as the map says, and only the liquid couples them:
``p″ + k²p = 0``, ``k² = κ²/(r² − 1 + i·r/Q)``, ``r = f₀(x)/f``. The displacement goes as
``k²·p``. The pressure is given at the window and naught at the far end, where the two
channels meet. Solved on a grid by elimination.

**What is assumed here.** The mass is the same all along, so stiffness alone does the
tuning. ``κ`` is set so that a tone makes about two full swings on its way, as was
measured in animals (L. Robles, M. A. Ruggero, Physiol. Rev. 81, 2001: 2.2 periods in one
living guinea pig, 1.5 after death). The ear's own amplifier, the outer hair cells, is only less
friction: ``Q`` 20 with it, and 2.25 without, chosen so that the wave of 4000 Hz peaks
half an octave's length nearer the window, the shift the same review gives.

**What it leaves out.** That a living ear amplifies soft tones far more than loud ones,
and by some 50 dB, where this model manages a factor of about ten. That below a few
kilohertz the real membrane is not known to resonate like this at all: Reichenbach and
Hudspeth say the mechanism there "remains elusive". The liquid's flow across the channel
(a long-wave model overstates the wavelength near the peak), the coil, the middle ear, the
nerve, and that pitch is also carried by when the nerve fires, not only by which one.
"""

from __future__ import annotations

import cmath
import math
from dataclasses import dataclass

#: The membrane's length, mm, and Greenwood's constants for the human ear: Hz, slope, the bend at the deep end.
LENGTH_MM = 35.0
GREENWOOD_HZ = 165.4
SLOPE = 2.1
BEND = 0.88
#: The inner hair cells along it, in one row.
INNER_HAIR_CELLS = 3500
#: The least difference between two tones after one another that is heard from 1000 to 2000 Hz, Hz.
STEP_HZ = 3.6

#: The wave: the wave number's scale, 1/mm, and the oscillators' quality with the amplifier and without.
KAPPA = 1.5
Q_ON = 20.0
Q_OFF = 2.25
#: Steps of the grid along the membrane.
STEPS = 1400

#: The bounds of the first tone, Hz, and of the second above it, semitones.
TONE_HZ = (20.0, 20_000.0)
SEMITONES = (0.0, 36.0)

#: The piano: its keys, and the one tuned to 440 Hz.
KEYS = 88
KEY_A = 49


@dataclass(frozen=True)
class Setting:
    """The first tone, Hz, how many semitones the second lies above it (naught: there is none), and whether the outer
    hair cells work."""

    tone_hz: float = 440.0
    semitones: float = 12.0
    amplifier: bool = True

    def __post_init__(self) -> None:
        if not TONE_HZ[0] <= self.tone_hz <= TONE_HZ[1]:
            raise ValueError("the tone is 20 to 20000 Hz")
        if not SEMITONES[0] <= self.semitones <= SEMITONES[1]:
            raise ValueError("the second tone lies 0 to 36 semitones higher")


@dataclass(frozen=True)
class Wave:
    """The membrane's displacement under one tone, from the window to the far end, as a real and an imaginary part; its
    size is relative to the first oscillator's under the same pressure without stiffness. Where it is largest, mm from
    the window, how large there, and how many periods it lags behind the window there."""

    real: tuple[float, ...]
    imag: tuple[float, ...]
    peak_mm: float
    height: float
    periods: float


@dataclass(frozen=True)
class ToneFigures:
    """One tone: its place by the map, mm from the window, its filter's width, Hz and mm, where the model's wave peaks,
    mm, how many periods it makes, and its height, per cent of the one with the amplifier; the nearest piano key, none
    beyond the keyboard's ends."""

    hz: float
    key: int | None
    place_mm: float
    erb_hz: float
    erb_mm: float
    peak_mm: float
    periods: float
    height_pct: float


@dataclass(frozen=True)
class CochleaFigures:
    """The tones that sound, one or two; how far apart their places lie, mm, that in filter widths and in inner hair
    cells; whether the second would lie above the map's 20,000 Hz."""

    tones: tuple[ToneFigures, ...]
    apart_mm: float
    filters: float
    cells: float
    beyond: bool


def frequency_at(mm: float) -> float:
    """The tone that belongs to the place ``mm`` from the window, Hz."""
    return GREENWOOD_HZ * (10 ** (SLOPE * (1 - mm / LENGTH_MM)) - BEND)


def place_mm(hz: float) -> float:
    """Where the tone ``hz`` belongs, mm from the window."""
    return LENGTH_MM * (1 - math.log10(hz / GREENWOOD_HZ + BEND) / SLOPE)


def hz_per_mm(hz: float) -> float:
    """How fast the map changes at the tone ``hz``."""
    return SLOPE * math.log(10) / LENGTH_MM * (hz + GREENWOOD_HZ * BEND)


def erb_hz(hz: float) -> float:
    """The width of the ear's filter round ``hz``, Hz."""
    return 24.7 * (4.37 * hz / 1000 + 1)


def erb_mm(hz: float) -> float:
    """The piece of the membrane that filter takes up, mm."""
    return erb_hz(hz) / hz_per_mm(hz)


def piano_key(hz: float) -> int | None:
    """The piano key nearest to ``hz``, 49 for 440 Hz; none beyond the keyboard's ends."""
    key = math.floor(KEY_A + 12 * math.log2(hz / 440) + 0.5)
    return key if 1 <= key <= KEYS else None


def wave_number_squared(mm: float, hz: float, quality: float) -> complex:
    """``k²`` at ``mm`` from the window, 1/mm²."""
    r = frequency_at(mm) / hz
    return KAPPA**2 / complex(r * r - 1, r / quality)


def wave(hz: float, quality: float) -> Wave:
    """The travelling wave of the tone ``hz``."""
    step = LENGTH_MM / STEPS
    k2 = [wave_number_squared(i * step, hz, quality) for i in range(STEPS + 1)]
    # Elimination from the window on, p = 1 there; then back from the far end, where p = 0.
    above, right = [0j], [1 + 0j]
    for i in range(1, STEPS):
        pivot = k2[i] * step * step - 2 - above[-1]
        above.append(1 / pivot)
        right.append(-right[-1] / pivot)
    pressure = [0j] * (STEPS + 1)
    for i in range(STEPS - 1, -1, -1):
        pressure[i] = right[i] - above[i] * pressure[i + 1]
    swing = [p * k / KAPPA**2 for p, k in zip(pressure, k2, strict=True)]
    size = [abs(v) for v in swing]
    top = max(range(STEPS + 1), key=size.__getitem__)
    lag = -sum(cmath.phase(swing[i] / swing[i - 1]) for i in range(1, top + 1))
    return Wave(
        real=tuple(v.real for v in swing),
        imag=tuple(v.imag for v in swing),
        peak_mm=(top + _between(size, top)) * step,
        height=size[top],
        periods=lag / (2 * math.pi),
    )


def _between(size: list[float], top: int) -> float:
    """How far beside the grid's highest place the peak lies, in steps: the top of a parabola through three."""
    if not 0 < top < len(size) - 1:
        return 0.0
    before, after = size[top - 1], size[top + 1]
    return (before - after) / (2 * (before - 2 * size[top] + after))


def _tone(hz: float, amplifier: bool) -> ToneFigures:
    healthy = wave(hz, Q_ON)
    here = healthy if amplifier else wave(hz, Q_OFF)
    return ToneFigures(
        hz=hz,
        key=piano_key(hz),
        place_mm=place_mm(hz),
        erb_hz=erb_hz(hz),
        erb_mm=erb_mm(hz),
        peak_mm=here.peak_mm,
        periods=here.periods,
        height_pct=100 * here.height / healthy.height,
    )


def figures(s: Setting) -> CochleaFigures:
    """The page's numbers for ``s``."""
    second = s.tone_hz * 2 ** (s.semitones / 12)
    beyond = second > TONE_HZ[1]
    pitches = [s.tone_hz] if beyond or s.semitones == 0 else [s.tone_hz, second]
    tones = tuple(_tone(hz, s.amplifier) for hz in pitches)
    first, last = tones[0], tones[-1]
    apart = first.place_mm - last.place_mm
    return CochleaFigures(
        tones=tones,
        apart_mm=apart,
        filters=apart / ((first.erb_mm + last.erb_mm) / 2),
        cells=apart * INNER_HAIR_CELLS / LENGTH_MM,
        beyond=beyond,
    )
