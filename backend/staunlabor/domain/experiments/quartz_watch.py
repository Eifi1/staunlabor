"""The tuning fork in the watch (the page ``quartz``): a sliver of quartz, fifteen halvings, one step.

In a quartz watch a tiny tuning fork of quartz swings 32,768 times a second. A chain
of switches counts: each one turns over once for every two turns of the one before, so
each halves the beat, and 32768 = 2^15 swings make one step of the hand (Wikipedia,
"Quartz clock").

**The fork** (:func:`room_hz`). Each tine a beam held at one end, its first mode:
``f₀ = α²/(2π·√12)·(a/l²)·√(E/ρ)``, ``α`` = 1.875104, ``a`` the thickness along the
swing, ``l`` the length (the same article). The quartz is the one of Blaauwgeers et al.
2007 (J. Low Temp. Phys. 146, 537; arXiv:cond-mat/0608385): 78.7 GPa and 2659 kg/m³,
and so is the thickness, 0.402 mm. For their fork, 3.12 mm long, the formula gives
36,293 Hz, 11 % above the 32,768 it was made for: they name the electrodes' weight, the
crystal's direction and the shape as the likely reasons. The page's fork is therefore
3.284 mm long, the length at which *this model* swings at 32,768 Hz
(:func:`trimmed_length_m`), not a real one's.

**The temperature** (:func:`shift_ppm`). The usual cut has its fastest swing at the
turnover, 25 °C, and slows on both sides: ``β·(T − T₀)²``, ``β`` = −0.034 ppm/K² (CTS,
TF32 data sheet; its ±0.006 and the turnover's 20 to 30 °C are left out here). The fork
is taken as trimmed at 25 °C.

**The chain** (:func:`swings`, :func:`level`, :func:`steps`). ``n`` halvings: after
``s`` swings the hand has made ``⌊s/2ⁿ⌋`` steps, and switch ``k`` stands as bit ``k − 1``
of ``s``.

**A steel fork beside it** (:func:`steel_ppm`): −86 ppm per kelvin, "typical for a steel
tuning fork" (Wikipedia, "Tuning fork"), here taken as in tune at 25 °C.

What it leaves out: the circuit that keeps the fork swinging, and its pull on the
frequency; the electrodes; how the crystal's stiffness depends on direction; the spread
between one crystal and the next (±20 ppm on the same data sheet) and the setting at the
factory that takes it out; ageing; the motor. The swing dies without the circuit; the
model lets it go on. No time loop: closed forms and a count.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The beam's first root, ``cos α·cosh α = −1``, rounded as the source rounds it.
ROOT = 1.875104
#: The quartz: Young's modulus, Pa, and the density, kg/m³ (Blaauwgeers et al. 2007).
YOUNGS_PA = 7.87e10
DENSITY_KG_M3 = 2659.0
#: ``f₀·l²/a``, m/s: what the shape and the quartz give.
PACE_M_S = ROOT**2 / (2 * math.pi * math.sqrt(12)) * math.sqrt(YOUNGS_PA / DENSITY_KG_M3)
#: What the watch counts to: 2^15 swings a second.
WATCH_HZ = 32768.0
STAGES = 15
#: The parabola: ppm/K², and its top, °C.
BETA_PPM_K2 = -0.034
TURNOVER_C = 25.0
#: A steel tuning fork's, ppm/K.
STEEL_PPM_K = -86.0
DAY_S = 86_400.0
MONTH_DAYS = 30.0
YEAR_DAYS = 365.0

LENGTH_LEAST_M = 0.002
LENGTH_MOST_M = 0.006
THICKNESS_LEAST_M = 0.0002
THICKNESS_MOST_M = 0.0006
TEMPERATURE_LEAST_C = -40.0
TEMPERATURE_MOST_C = 85.0
STAGES_LEAST = 1
STAGES_MOST = 20
#: The page's fork: the measured one's thickness.
THICKNESS_M = 0.402e-3

#: A hair under a whole swing counts as whole: the product's rounding.
_WHOLE = 1e-6
#: Two rates closer than this are the same.
_SAME = 1e-12


def trimmed_length_m(thickness_m: float = THICKNESS_M) -> float:
    """The length at which a fork this thick swings at 32,768 Hz."""
    if not THICKNESS_LEAST_M <= thickness_m <= THICKNESS_MOST_M:
        raise ValueError("a tine is 0.2 to 0.6 mm thick")
    return math.sqrt(PACE_M_S * thickness_m / WATCH_HZ)


@dataclass(frozen=True)
class Watch:
    #: A tine's length and its thickness along the swing, m.
    length_m: float = trimmed_length_m()
    thickness_m: float = THICKNESS_M
    temperature_c: float = TURNOVER_C
    #: How many times the beat is halved.
    stages: int = STAGES

    def __post_init__(self) -> None:
        if not LENGTH_LEAST_M <= self.length_m <= LENGTH_MOST_M:
            raise ValueError("a tine is 2 to 6 mm long")
        if not THICKNESS_LEAST_M <= self.thickness_m <= THICKNESS_MOST_M:
            raise ValueError("a tine is 0.2 to 0.6 mm thick")
        if not TEMPERATURE_LEAST_C <= self.temperature_c <= TEMPERATURE_MOST_C:
            raise ValueError("the crystal works from -40 to 85 degrees")
        if self.stages != int(self.stages) or not STAGES_LEAST <= self.stages <= STAGES_MOST:
            raise ValueError("the beat is halved 1 to 20 times")


@dataclass(frozen=True)
class Figures:
    #: The fork's frequency at 25 °C and at the watch's temperature, Hz.
    room_hz: float
    hz: float
    #: What the temperature takes from it, ppm.
    shift_ppm: float
    #: The hand's steps a second.
    steps_hz: float
    #: What the watch gains (less than naught: loses) in a day, 30 days and 365 days, s.
    gain_day_s: float
    gain_month_s: float
    gain_year_s: float
    #: The length at which a fork this thick would swing at 32,768 Hz.
    trimmed_m: float
    #: How much longer a tine slows the fork by one ppm, m.
    ppm_m: float


def room_hz(w: Watch) -> float:
    """The fork's frequency at 25 °C."""
    return PACE_M_S * w.thickness_m / w.length_m**2


def shift_ppm(temperature_c: float) -> float:
    """What the temperature takes from the quartz's frequency, ppm: never above naught."""
    return 0.0 + BETA_PPM_K2 * (temperature_c - TURNOVER_C) ** 2


def steel_ppm(temperature_c: float) -> float:
    """The same for a steel fork in tune at 25 °C."""
    return 0.0 + STEEL_PPM_K * (temperature_c - TURNOVER_C)


def frequency_hz(w: Watch) -> float:
    return room_hz(w) * (1 + shift_ppm(w.temperature_c) * 1e-6)


def swings(w: Watch, time_s: float) -> int:
    """The whole swings after ``time_s``."""
    if not (math.isfinite(time_s) and time_s >= 0):
        raise ValueError("time runs on from naught")
    return math.floor(frequency_hz(w) * time_s + _WHOLE)


def level(count: int, stage: int) -> int:
    """How switch ``stage`` stands after ``count`` swings, 0 or 1."""
    if not STAGES_LEAST <= stage <= STAGES_MOST:
        raise ValueError("the beat is halved 1 to 20 times")
    return count // 2 ** (stage - 1) % 2


def steps(w: Watch, time_s: float) -> int:
    """The hand's steps after ``time_s``."""
    return swings(w, time_s) // 2**w.stages


def figures(w: Watch) -> Figures:
    hz = frequency_hz(w)
    steps_hz = hz / 2**w.stages
    # A step that misses the second by the last bits is rounding, not a gain.
    gain = 0.0 if abs(steps_hz - 1) < _SAME else (steps_hz - 1) * DAY_S
    return Figures(
        room_hz=room_hz(w),
        hz=hz,
        shift_ppm=shift_ppm(w.temperature_c),
        steps_hz=steps_hz,
        gain_day_s=gain,
        gain_month_s=gain * MONTH_DAYS,
        gain_year_s=gain * YEAR_DAYS,
        trimmed_m=trimmed_length_m(w.thickness_m),
        ppm_m=w.length_m / 2 * 1e-6,
    )
