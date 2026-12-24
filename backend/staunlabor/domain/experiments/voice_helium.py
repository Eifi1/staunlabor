"""The voice in helium (the page ``heliumvoice``): the vocal folds beat as
before, only the resonances of the space above them move.

**The gas** (:func:`speed_m_s`). A breath mixed of air and a share ``x`` of
helium or sulphur hexafluoride is an ideal gas: its molar mass and its molar
heat capacity are the shares' means, ``γ = C_p/(C_p − R)`` (Wikipedia, "Heat
capacity ratio") and ``c = √(γRT/M)`` (Wikipedia, "Speed of sound"), at body
temperature, 37 °C. Air counts as diatomic (``C_p = 7R/2``), helium as
monatomic (``5R/2``), sulphur hexafluoride takes NIST's Shomate equation's
99.81 J/(mol·K) at 37 °C (WebBook, Chase 1998).

**The filter** (:func:`resonances_hz`). The space from the folds to the lips is
Story's MRI tract of one man, a lossless chain of sections
(:mod:`vowel_tubes`, the talking tubes' engine). Its resonances depend on
``f/c`` alone, so another gas multiplies every one by ``c/c_air``: they are
sought once a vowel, in air, up to :data:`AIR_TOP_HZ`, by a scan and halving.

**The walls** (:func:`with_walls_hz`). Real walls give. Fant and Lindqvist
(1968, as Duncan 1987 prints their formula) put the closed tract's own
resonance at some 180 Hz in air; a formant found with it is
``√(f² + 180²)`` in air and ``√(r²f² + (γ/γ_air)·180²)`` in the breath,
``r = c/c_air``, both at the same pressure. It lifts the lowest formant alone
noticeably, and makes it rise by less than ``r``. The page shows it beside the
first formant; the sound and the spectrum leave it out.

**The source and the sound** are the talking tubes' (Klatt 1980): the folds'
harmonics ``h·f₀``, falling 12 dB an octave, times the resonances with Klatt's
widths, times the mouth's radiation. ``f₀`` is the same in every gas: that is
the model's assumption, not its result. The University of New South Wales'
page on helium speech says the pitch will not change much at the same muscle
tension, and that the lighter gas could change it a little.

**The pulse** (:func:`pulse`) is a picture, not the model: one crest that runs
from the folds to the lips and back at ``c`` after each beat, fading as Klatt's
first formant rings down (50 Hz wide, ``e^{−π·50·t}``).

**What it leaves out.** Water vapour and carbon dioxide in the breath; that the
share changes as one speaks; that a speaker may shape his mouth otherwise when
he hears himself; what the gas does to the widths (in divers' helium under
pressure they grew up to fourteenfold); how the gas loads the folds; waves
across the tract, above some 4 kHz in air and correspondingly lower in a heavy
gas; the nose. Nothing here says how much gas anybody may breathe: none.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from functools import lru_cache

from staunlabor.domain.experiments.vowel_tubes import VOWELS, denominator, level, preset

#: The gas constant, J/(mol·K), and body temperature, K.
R_J_MOL_K = 8.314462618
BODY_K = 310.15
#: Molar masses, kg/mol: dry air (Wikipedia, "Density of air"), helium's
#: standard atomic weight, sulphur hexafluoride (NIST WebBook).
MOLAR_KG = {"air": 0.0289652, "helium": 0.004002602, "sf6": 0.146055}
#: Molar heat capacities at constant pressure, J/(mol·K).
HEAT_J_MOL_K = {"air": 3.5 * R_J_MOL_K, "helium": 2.5 * R_J_MOL_K, "sf6": 99.81}
GASES = ("helium", "sf6")

#: The closed tract's own resonance in air, its walls giving (Duncan 1987 after Fant and Lindqvist 1968).
WALL_HZ = 180.0
#: How fast the drawn pulse fades: Klatt's width of the first formant, Hz.
FADE_HZ = 50.0

#: The sound and the spectrum reach up to here.
TOP_HZ = 8000.0
#: Resonances are sought this far in air: pure sulphur hexafluoride brings 20.3 kHz down to 8.
AIR_TOP_HZ = 21000.0
SCAN_HZ = 10.0

PITCH_HZ = (60.0, 300.0)


@dataclass(frozen=True)
class Setup:
    """What the visitor sets: the gas mixed into the breath and its share, the vowel, the folds' beat."""

    gas: str = "helium"
    share_pct: float = 50.0
    vowel: str = "a"
    pitch_hz: float = 120.0

    def __post_init__(self) -> None:
        if self.gas not in GASES:
            raise ValueError("the gas is helium or sf6")
        if not (math.isfinite(self.share_pct) and 0 <= self.share_pct <= 100):
            raise ValueError("the gas's share is 0 to 100 percent")
        if self.vowel not in VOWELS:
            raise ValueError("a vowel is a, e, i, o or u")
        if not (math.isfinite(self.pitch_hz) and PITCH_HZ[0] <= self.pitch_hz <= PITCH_HZ[1]):
            raise ValueError("the folds beat 60 to 300 times a second")


def _mixed(of: dict[str, float], gas: str, share: float) -> float:
    return (1 - share) * of["air"] + share * of[gas]


def gamma(gas: str, share: float) -> float:
    """``C_p/(C_p − R)`` of air with the share ``share`` (0 to 1) of ``gas``."""
    heat = _mixed(HEAT_J_MOL_K, gas, share)
    return heat / (heat - R_J_MOL_K)


def speed_m_s(gas: str, share: float) -> float:
    """``√(γRT/M)`` of the mixture at body temperature."""
    return math.sqrt(gamma(gas, share) * R_J_MOL_K * BODY_K / _mixed(MOLAR_KG, gas, share))


def ratio(gas: str, share: float) -> float:
    """``c/c_air``: what the gas multiplies every resonance by."""
    return speed_m_s(gas, share) / speed_m_s(gas, 0.0)


@lru_cache(maxsize=len(VOWELS))
def resonances_hz(vowel: str) -> tuple[float, ...]:
    """The tract's resonances for ``vowel`` in air at 37 °C up to :data:`AIR_TOP_HZ`, lowest first."""
    tube, sound = preset("mri", vowel), speed_m_s("helium", 0.0)
    found: list[float] = []
    before = 1.0
    for step in range(1, int(AIR_TOP_HZ / SCAN_HZ) + 1):
        after = denominator(tube, step * SCAN_HZ, sound, True)
        if (after > 0) != (before > 0):
            lo, hi = (step - 1) * SCAN_HZ, step * SCAN_HZ
            while lo < (mid := 0.5 * (lo + hi)) < hi:
                if (denominator(tube, mid, sound, True) > 0) == (before > 0):
                    lo = mid
                else:
                    hi = mid
            found.append(hi)
        before = after
    return tuple(found)


def formants_hz(vowel: str, by: float) -> tuple[float, ...]:
    """The resonances multiplied by ``by`` (:func:`ratio`), up to :data:`TOP_HZ`."""
    return tuple(f * by for f in resonances_hz(vowel) if f * by <= TOP_HZ)


def with_walls_hz(air_hz: float, gas: str, share: float) -> float:
    """The formant a hard-walled tract has at ``air_hz`` in air, in the breath and with walls that give."""
    stiff = gamma(gas, share) / gamma(gas, 0.0)
    return math.sqrt((ratio(gas, share) * air_hz) ** 2 + stiff * WALL_HZ**2)


def harmonics(pitch_hz: float, formants: tuple[float, ...]) -> tuple[float, ...]:
    """The harmonics ``h·f₀`` up to :data:`TOP_HZ` after the tract, each over the loudest."""
    levels = [level(h * pitch_hz, formants) for h in range(1, int(TOP_HZ / pitch_hz) + 1)]
    loudest = max(levels)
    return tuple(v / loudest for v in levels)


def pulse(clock_s: float, pitch_hz: float, length_m: float, sound_m_s: float) -> tuple[float, float]:
    """Where the crest sent off by the folds' last beat is (0 the folds, 1 the lips), and how strong it still is."""
    since = clock_s % (1 / pitch_hz)
    crossed = since * sound_m_s / length_m
    trip = math.floor(crossed)
    part = crossed - trip
    return (part if trip % 2 == 0 else 1 - part), math.exp(-math.pi * FADE_HZ * since)


@dataclass(frozen=True)
class VoiceFigures:
    #: Sound in air and in the breath, both at 37 °C, and the second over the first.
    air_m_s: float
    speed_m_s: float
    ratio: float
    #: The lowest three resonances in air and in the breath.
    air_hz: tuple[float, ...]
    breath_hz: tuple[float, ...]
    #: The lowest with walls that give, in air and in the breath.
    air_walls_hz: float
    breath_walls_hz: float
    #: The tract's length, and the length of the tract of the same shape that sounds so in air.
    length_cm: float
    acts_cm: float
    #: The loudest harmonic's number in air and in the breath.
    air_loudest: int
    breath_loudest: int


def figures(setup: Setup) -> VoiceFigures:
    """The page's numbers."""
    gas, share = setup.gas, setup.share_pct / 100
    by = ratio(gas, share)
    lowest = resonances_hz(setup.vowel)[:3]
    length_cm = preset("mri", setup.vowel).length_m * 100

    def loudest(at: float) -> int:
        return harmonics(setup.pitch_hz, formants_hz(setup.vowel, at)).index(1.0) + 1

    return VoiceFigures(
        air_m_s=speed_m_s(gas, 0.0),
        speed_m_s=speed_m_s(gas, share),
        ratio=by,
        air_hz=lowest,
        breath_hz=tuple(f * by for f in lowest),
        air_walls_hz=with_walls_hz(lowest[0], gas, 0.0),
        breath_walls_hz=with_walls_hz(lowest[0], gas, share),
        length_cm=length_cm,
        acts_cm=length_cm / by,
        air_loudest=loudest(1.0),
        breath_loudest=loudest(by),
    )
