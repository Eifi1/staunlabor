"""The organ pipes: a pipe blown at its mouth sounds the tone its air column
fits; capped at the top it sounds nearly an octave lower; blown harder, its
tone jumps up to a higher resonance.

The exhibit is a row of short tin organ pipes and a wooden pipe whose length
can be set, blown from a bellows. The longer the air column, the lower the
tone; pressed harder, the bellows makes a pipe's tone jump.

**The air column's resonances** (:func:`mode_hz`). A pipe open at both ends
(the mouth is an opening too) holds half a wave and its multiples,
``fₙ = n·c/(2L′)``, ``n = 1, 2, 3 …``; a pipe stopped at the top holds a
quarter wave and its odd multiples, ``fₙ = (2n − 1)·c/(4L′)``, so it has only
odd harmonics and its lowest tone lies an octave below the open pipe's of the
same length (Wikipedia, "Acoustic resonance", "Organ pipe"). ``L′`` is the
length the sound feels: the pipe's ``l`` from its mouth to its top, plus an end
correction at the open top, ``Δ = 0.6133·r`` for an unflanged pipe (Levine and
Schwinger 1948, as Wikipedia's "End correction" gives it), and a larger one at
the mouth, ``M = 0.6·d²/√(w·h)`` for a mouth ``w`` wide and cut up ``h`` high
(Ingerslev and Frobenius 1947, as Fletcher, "Organ pipes — a physicist's view",
ISO Journal 1998, gives it, "for the usual case in which the cut-up is about
one quarter of the mouth width"): ``L′ = l + M + Δ`` open, ``L′ = l + M``
stopped (his own two sums). The mouth is a quarter of the pipe's circumference
wide (Töpfer's standard scale, Wikipedia, "Organ flue pipe scaling") and cut up
a quarter of its width: ``M`` is then 1.53 diameters, Fletcher's "nearly 1.5
times the pipe diameter" for a typical diapason. The speed of sound in dry
air, ``c = 331.3·√(1 + θ/273.15)`` m/s (Wikipedia, "Speed of sound").

**The jet and the jump** (:func:`speaking`). The bellows' pressure ``p`` drives
a sheet of air out of the flue at ``U = √(2p/ρ)`` (Bernoulli; Fletcher's
"13√p" m/s for ``p`` in centimetres of water), ``ρ`` the dry air's density
from the ideal gas at one standard atmosphere (Wikipedia, "Density of air").
The pipe's sound disturbs the jet at the flue; the disturbance travels to the
upper lip at about half the jet's speed (Fletcher; Wolfe, "Flute acoustics"),
and the pipe sounds in a resonance only while "somewhere between about one
quarter and three quarters of a wavelength of the disturbance" lies on the jet
between the flue and the lip (Fletcher): ``¼ ≤ h·fₙ/(U/2) ≤ ¾``. Each
resonance so has a window of pressures, from ``(ρ/2)·(8h·fₙ/3)²`` to
``(ρ/2)·(8h·fₙ)²``, nine to one ("a pressure range of nearly 10 to 1"),
and the windows of neighbouring resonances overlap. The engine lets the
lowest resonance whose window holds the pressure sound: the one a bellows
pressed ever harder from rest reaches. Blown past its window's top, the open
pipe jumps an octave to its second resonance, the stopped one a twelfth to its
second, the third harmonic; below the lowest window it stays silent.

**What it leaves out.** The hysteresis of a real pipe, which, blown softer
again, holds its higher tone below the pressure it jumped at (the engine gives
the rising branch for falling pressure as well); the pipe's underblown and
edge-tone regimes, and the further phases of the jet's drive that set where in
its window a pipe speaks best and how loud; the end corrections' fall at high
frequencies, which makes a real pipe's higher resonances sharp (Fletcher), and
the jet's own shift of the tone with the pressure; the pipe's timbre, its
partials' strengths (the page plays the sounding resonance as a pure tone); a
pipe's walls, ears and beard; humid air. The resonances followed are the first
:data:`MODES`: blown so hard that none of them fits the jet, the engine says the
pipe has too much wind and no more.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The speed of sound in dry air at 0 °C, m/s, and the absolute zero's offset
#: (Wikipedia, "Speed of sound": ``331.3·√(1 + θ/273.15)``).
SOUND_0C_M_S = 331.3
KELVIN = 273.15
#: Dry air's specific gas constant, J/(kg·K), and the room's pressure, the
#: standard atmosphere, Pa (Wikipedia, "Density of air": 1.2041 kg/m³ at 20 °C).
GAS_J_KG_K = 287.05
ATMOSPHERE_PA = 101325.0
#: The end correction of an unflanged open end, in radii (Levine and Schwinger
#: 1948, as Wikipedia's "End correction" gives it).
OPEN_END = 0.6133
#: The mouth's end correction ``M = 0.6·d²/√(w·h)`` (Ingerslev and Frobenius,
#: as Fletcher 1998 gives it).
MOUTH = 0.6
#: The mouth's width as a share of the pipe's circumference (Töpfer's standard
#: scale) and its cut-up as a share of its width (Fletcher's usual case).
MOUTH_WIDTH = 0.25
CUT_UP = 0.25
#: The jet's disturbance travels at this share of the jet's speed, and the pipe
#: sounds in a resonance while this many of its wavelengths lie on the cut-up
#: (Fletcher 1998).
JET_WAVE = 0.5
FEWEST_WAVES = 0.25
MOST_WAVES = 0.75
#: The resonances the engine follows: the lowest eight.
MODES = 8
#: One centimetre of water, Pa: the unit Fletcher gives a pipe's wind in.
WATER_CM_PA = 98.0665
#: Töpfer's standard scale: 155.5 mm across at 8′ C (C2), the diameter halving
#: on the 17th note, 16 semitones up (Wikipedia, "Organ flue pipe scaling").
NORMAL_C2_M = 0.1555
NORMAL_HALVING = 16
#: The bounds: a pipe 10 cm to 1.2 m long, 1 to 8 cm across and at least four
#: times as long as it is wide; a cut-up of 15 to 45 % of the mouth's width;
#: the air −10 to 40 °C; the bellows' pressure above nothing, at most 3 kPa.
SHORTEST_M = 0.1
LONGEST_M = 1.2
NARROWEST_M = 0.01
WIDEST_M = 0.08
SLENDER = 4.0
LOWEST_CUT_UP = 0.15
HIGHEST_CUT_UP = 0.45
COLDEST_C = -10.0
WARMEST_C = 40.0
MOST_PA = 3000.0
#: The page's start: the wooden pipe, 50 cm long and 6 cm across, open, blown
#: at 80 Pa, where it sounds its lowest tone both open and stopped.
START_PA = 80.0
#: The four tin pipes: C5, E5, G5 and C6 of the equal-tempered scale, A4 at
#: 440 Hz, open at 20 °C; each as wide as Töpfer's scale makes it (rounded to
#: a tenth of a millimetre) and as long as its note needs (to the millimetre).
TIN_LENGTHS_M = (0.268, 0.210, 0.175, 0.128)
TIN_DIAMETERS_M = (0.0327, 0.0275, 0.0241, 0.0194)
#: The tuning the notes are named by.
A4_HZ = 440.0
SEMITONES = 12
A4_NUMBER = 69


@dataclass(frozen=True)
class Pipe:
    #: l: the pipe's length from its mouth to its top.
    length_m: float = 0.5
    #: d: its inside diameter.
    diameter_m: float = 0.06
    #: Capped at the top (a stopped pipe), or open.
    stopped: bool = False
    #: h/w: the cut-up, the mouth's height over its width.
    cut_up: float = CUT_UP
    #: θ: the air in the pipe and the bellows, °C.
    air_c: float = 20.0

    def __post_init__(self) -> None:
        if not SHORTEST_M <= self.length_m <= LONGEST_M:
            raise ValueError(f"an organ pipe here is {SHORTEST_M:g} to {LONGEST_M:g} m long")
        if not NARROWEST_M <= self.diameter_m <= WIDEST_M:
            raise ValueError(f"an organ pipe here is {NARROWEST_M * 100:g} to {WIDEST_M * 100:g} cm across")
        if self.length_m < SLENDER * self.diameter_m:
            raise ValueError("the pipe is at least four times as long as it is wide, so its sound runs along it")
        if not isinstance(self.stopped, bool):
            raise ValueError("a pipe is stopped or open")
        if not LOWEST_CUT_UP <= self.cut_up <= HIGHEST_CUT_UP:
            raise ValueError(f"the cut-up is {LOWEST_CUT_UP:g} to {HIGHEST_CUT_UP:g} of the mouth's width")
        if not COLDEST_C <= self.air_c <= WARMEST_C:
            raise ValueError(f"the air is {COLDEST_C:g} to {WARMEST_C:g} °C")


#: The four tin pipes, open, as the page offers them.
TIN = tuple(Pipe(length_m=m, diameter_m=d) for m, d in zip(TIN_LENGTHS_M, TIN_DIAMETERS_M, strict=True))


@dataclass(frozen=True)
class Note:
    #: The nearest note of the equal-tempered scale: 0 for C to 11 for B, its
    #: octave (C4 is middle C), and how far above it the frequency lies.
    key: int
    octave: int
    cents: float


def _pressure(pressure_pa: float) -> None:
    if not (math.isfinite(pressure_pa) and 0 < pressure_pa <= MOST_PA):
        raise ValueError(f"the bellows blows at more than nothing, at most {MOST_PA:g} Pa")


def _mode(mode: int) -> None:
    if isinstance(mode, bool) or not isinstance(mode, int) or not 1 <= mode <= MODES:
        raise ValueError(f"a pipe's resonances are counted 1 to {MODES}")


def sound_m_s(celsius: float) -> float:
    """The speed of sound in dry air at ``celsius``: ``331.3·√(1 + θ/273.15)``."""
    if celsius <= -KELVIN:
        raise ValueError("no air is colder than absolute zero")
    return SOUND_0C_M_S * math.sqrt(1 + celsius / KELVIN)


def density_kg_m3(celsius: float) -> float:
    """Dry air's density at one standard atmosphere: ``p₀/(R·T)``."""
    if celsius <= -KELVIN:
        raise ValueError("no air is colder than absolute zero")
    return ATMOSPHERE_PA / (GAS_J_KG_K * (celsius + KELVIN))


def normal_diameter_m(semitones: float) -> float:
    """Töpfer's standard scale: the diameter ``semitones`` above 8′ C,
    ``155.5 mm·2^(−s/16)``."""
    return NORMAL_C2_M * 2 ** (-semitones / NORMAL_HALVING)


def mouth_width_m(pipe: Pipe) -> float:
    """w: a quarter of the pipe's circumference."""
    return MOUTH_WIDTH * math.pi * pipe.diameter_m


def cut_up_m(pipe: Pipe) -> float:
    """h: the mouth's height, the flue to the upper lip."""
    return pipe.cut_up * mouth_width_m(pipe)


def mouth_end_m(pipe: Pipe) -> float:
    """M: how far beyond the mouth the sound's open end lies, ``0.6·d²/√(w·h)``."""
    return MOUTH * pipe.diameter_m**2 / math.sqrt(mouth_width_m(pipe) * cut_up_m(pipe))


def open_end_m(pipe: Pipe) -> float:
    """Δ: how far beyond the open top the sound's end lies, ``0.6133·r``; none
    at a cap."""
    return 0.0 if pipe.stopped else OPEN_END * pipe.diameter_m / 2


def acoustic_m(pipe: Pipe) -> float:
    """L′: the length the sound feels, ``l + M + Δ``."""
    return pipe.length_m + mouth_end_m(pipe) + open_end_m(pipe)


def partial(pipe: Pipe, mode: int) -> int:
    """Which harmonic of the lowest tone the ``mode``-th resonance is: ``n``
    open, ``2n − 1`` stopped."""
    _mode(mode)
    return 2 * mode - 1 if pipe.stopped else mode


def mode_hz(pipe: Pipe, mode: int) -> float:
    """The ``mode``-th resonance: ``n·c/(2L′)`` open, ``(2n − 1)·c/(4L′)``
    stopped."""
    c = sound_m_s(pipe.air_c)
    if pipe.stopped:
        return partial(pipe, mode) * c / (4 * acoustic_m(pipe))
    return partial(pipe, mode) * c / (2 * acoustic_m(pipe))


def jet_m_s(pressure_pa: float, celsius: float) -> float:
    """The jet's speed out of the flue, ``U = √(2p/ρ)`` (Bernoulli)."""
    _pressure(pressure_pa)
    return math.sqrt(2 * pressure_pa / density_kg_m3(celsius))


def waves(pipe: Pipe, mode: int, pressure_pa: float) -> float:
    """How many wavelengths of the jet's disturbance at the ``mode``-th
    resonance lie on the cut-up: ``h·fₙ/(U/2)``."""
    return cut_up_m(pipe) * mode_hz(pipe, mode) / (JET_WAVE * jet_m_s(pressure_pa, pipe.air_c))


def window_pa(pipe: Pipe, mode: int) -> tuple[float, float]:
    """The pressures between which the ``mode``-th resonance fits the jet:
    ``(ρ/2)·U²`` at ``U = h·fₙ/(¾·½)`` and ``h·fₙ/(¼·½)``."""
    reach = cut_up_m(pipe) * mode_hz(pipe, mode) / JET_WAVE
    half_rho = density_kg_m3(pipe.air_c) / 2
    return half_rho * (reach / MOST_WAVES) ** 2, half_rho * (reach / FEWEST_WAVES) ** 2


def speaking(pipe: Pipe, pressure_pa: float) -> int | None:
    """The resonance the pipe sounds at ``pressure_pa``: the lowest whose
    window holds it, or none (too little wind, or too much for the first
    :data:`MODES`)."""
    for mode in range(1, MODES + 1):
        if FEWEST_WAVES <= waves(pipe, mode, pressure_pa) <= MOST_WAVES:
            return mode
    return None


def pressure_share(pipe: Pipe, mode: int, x_m: float) -> float:
    """How far the pressure swings at ``x_m`` from the mouth, as a share of its
    largest swing: ``sin(k·(x + M))``, ``k = 2π·fₙ/c``: nought at the sound's
    ends ``−M`` and ``l + Δ``, largest at a cap."""
    if not -mouth_end_m(pipe) <= x_m <= pipe.length_m + open_end_m(pipe):
        raise ValueError("a place in the sound's column, from beyond the mouth to beyond the top")
    k = 2 * math.pi * mode_hz(pipe, mode) / sound_m_s(pipe.air_c)
    return math.sin(k * (x_m + mouth_end_m(pipe)))


def motion_share(pipe: Pipe, mode: int, x_m: float) -> float:
    """How far the air swings to and fro at ``x_m``, likewise:
    ``cos(k·(x + M))``, largest at the sound's ends, nought at a cap."""
    if not -mouth_end_m(pipe) <= x_m <= pipe.length_m + open_end_m(pipe):
        raise ValueError("a place in the sound's column, from beyond the mouth to beyond the top")
    k = 2 * math.pi * mode_hz(pipe, mode) / sound_m_s(pipe.air_c)
    return math.cos(k * (x_m + mouth_end_m(pipe)))


def note(hz: float) -> Note:
    """The nearest equal-tempered note, A4 at 440 Hz, and the cents above it."""
    if not (math.isfinite(hz) and hz > 0):
        raise ValueError("a tone has a frequency above nothing")
    number = A4_NUMBER + SEMITONES * math.log2(hz / A4_HZ)
    nearest = math.floor(number + 0.5)
    return Note(key=nearest % SEMITONES, octave=nearest // SEMITONES - 1, cents=100 * (number - nearest))


def cents(low_hz: float, high_hz: float) -> float:
    """The interval from one tone up to another, in cents: ``1200·log₂(f₂/f₁)``."""
    if not (low_hz > 0 and high_hz > 0):
        raise ValueError("an interval is between two tones above nothing")
    return 1200 * math.log2(high_hz / low_hz)


@dataclass(frozen=True)
class PipeFigures:
    #: The air: the speed of sound and the density.
    sound_m_s: float
    density_kg_m3: float
    #: The mouth: its width, its cut-up and its end correction; the open top's.
    mouth_width_m: float
    cut_up_m: float
    mouth_end_m: float
    open_end_m: float
    #: L′ and the lowest resonance.
    acoustic_m: float
    lowest_hz: float
    #: The lowest resonance's window of pressures.
    lowest_from_pa: float
    lowest_to_pa: float
    #: The bellows' pressure in centimetres of water, and the jet's speed.
    water_cm: float
    jet_m_s: float
    #: Wavelengths of the jet's disturbance on the cut-up at the lowest resonance.
    lowest_waves: float
    #: What sounds: the resonance, its harmonic, its frequency and its note;
    #: ``None`` each when nothing fits the jet.
    mode: int | None
    partial: int | None
    tone_hz: float | None
    note: Note | None
    #: Silent for want of wind (below the lowest window); silent with ``False``
    #: means too much wind for the first :data:`MODES`.
    too_little: bool


def figures(pipe: Pipe, pressure_pa: float) -> PipeFigures:
    """The page's numbers for ``pipe`` blown at ``pressure_pa``."""
    mode = speaking(pipe, pressure_pa)
    tone = None if mode is None else mode_hz(pipe, mode)
    lowest_from, lowest_to = window_pa(pipe, 1)
    first = waves(pipe, 1, pressure_pa)
    return PipeFigures(
        sound_m_s=sound_m_s(pipe.air_c),
        density_kg_m3=density_kg_m3(pipe.air_c),
        mouth_width_m=mouth_width_m(pipe),
        cut_up_m=cut_up_m(pipe),
        mouth_end_m=mouth_end_m(pipe),
        open_end_m=open_end_m(pipe),
        acoustic_m=acoustic_m(pipe),
        lowest_hz=mode_hz(pipe, 1),
        lowest_from_pa=lowest_from,
        lowest_to_pa=lowest_to,
        water_cm=pressure_pa / WATER_CM_PA,
        jet_m_s=jet_m_s(pressure_pa, pipe.air_c),
        lowest_waves=first,
        mode=mode,
        partial=None if mode is None else partial(pipe, mode),
        tone_hz=tone,
        note=None if tone is None else note(tone),
        too_little=mode is None and first > MOST_WAVES,
    )
