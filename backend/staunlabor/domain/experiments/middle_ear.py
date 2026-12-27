"""Three tiny bones in the ear (the page ``earbones``): how the eardrum, hammer, anvil and stirrup bring sound out of thin air into the
heavy fluid of the inner ear.

**The mismatch.** A plane wave that meets another medium goes on with the share ``T = 4·Z₁Z₂/(Z₁ + Z₂)²`` of its energy (the Wikibook
"Sensory Neuroscience"; Fresnel), ``Z`` being the pressure a wave needs for each metre a second of motion. Air has 400 Pa·s/m, water 1.5
million (Wikipedia, "Middle ear"): 0.11 % go in.

**What really lies behind the oval window** is no open water but the inner ear, whose fluid can give way through the round window. Aibara and
others (Hearing Research 152, 2001) measured its impedance in twelve human temporal bones: 21.1·10⁹ Pa·s/m³ from 0.1 to 5 kHz, almost a pure
resistance. That is pressure over the volume moved a second; times the footplate's area it is the ``Z₂`` the plate feels.

**The bones** are taken as an ideal transformer. The force on the eardrum ``A₁`` arrives on the footplate ``A₂``, raised by the lever ``h``:
the pressure is ``G = h·A₁/A₂`` times as high, the motion ``h`` times as small. So the eardrum feels only ``Z = Z₂·A₂/(A₁·h²)`` in place of
``Z₂``, and the wave in the ear canal meets that (derived). The areas 59.4 and 3.2 mm² and the lever 1.3 are the Wikibook's.

**Without the bones** the wave of the same strength meets the window itself: ``Z₂`` against air.

**What it leaves out**, and the page says so: the masses and the springs of the drum, the bones and the air behind them, so that the model has
no pitch while the real ear is best near 1 kHz; the drum's shape and the way it bends; the ear canal's own resonance; and, without the bones,
the sound that reaches the round window too and works against that at the oval one.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The specific impedance of air and of water, Pa·s/m.
AIR = 400.0
WATER = 1.5e6
#: The inner ear's acoustic impedance behind the oval window, Pa·s/m³.
INNER = 21.1e9
#: What lies behind the window: the inner ear as measured, or open water.
BEHIND = ("inner", "water")
#: Whether eardrum and bones are there, or the sound meets the window itself.
BONES = ("with", "without")
#: What the engine takes: the eardrum's and the footplate's area, mm², and the lever.
DRUM_MM2 = (20.0, 400.0)
PLATE_MM2 = (1.0, 10.0)
LEVER = (1.0, 5.0)


@dataclass(frozen=True)
class Ear:
    #: The eardrum's area that swings, mm².
    drum_mm2: float = 59.4
    #: The stirrup's footplate in the oval window, mm².
    plate_mm2: float = 3.2
    #: How many times as long the hammer's arm is as the anvil's.
    lever: float = 1.3
    #: "inner" or "water".
    behind: str = "inner"
    #: "with" or "without".
    bones: str = "with"

    def __post_init__(self) -> None:
        if not DRUM_MM2[0] <= self.drum_mm2 <= DRUM_MM2[1]:
            raise ValueError("the eardrum has 20 to 400 mm²")
        if not PLATE_MM2[0] <= self.plate_mm2 <= PLATE_MM2[1]:
            raise ValueError("the footplate has 1 to 10 mm²")
        if not LEVER[0] <= self.lever <= LEVER[1]:
            raise ValueError("the lever is 1 to 5")
        if self.behind not in BEHIND:
            raise ValueError("behind the window is the inner ear or water")
        if self.bones not in BONES:
            raise ValueError("an ear is with or without its bones")


@dataclass(frozen=True)
class EarbonesFigures:
    #: The eardrum's area over the footplate's.
    ratio: float
    #: The pressure at the window over that at the eardrum, and in decibels.
    gain: float
    gain_db: float
    #: The impedance behind the window and the one the sound meets, Pa·s/m.
    behind: float
    met: float
    #: The share of the arriving sound's energy that goes in: as set, and with no bones.
    share: float
    bare_share: float
    #: The pressure at the window with the bones over that without them, for the same sound.
    better: float
    #: How fast the footplate moves for a sound of 1 Pa on its way in, mm/s.
    plate_mm_s: float
    #: The eardrum's area at which everything would go in, mm².
    match_mm2: float


def _passes(impedance: float) -> float:
    """The share of a sound's energy that goes from air into something of this impedance."""
    return 4 * AIR * impedance / (AIR + impedance) ** 2


def _pressure(impedance: float) -> float:
    """The pressure where air meets this impedance, over that of the arriving wave alone."""
    return 2 * impedance / (AIR + impedance)


def figures(ear: Ear) -> EarbonesFigures:
    """The page's numbers for this ear."""
    behind = INNER * ear.plate_mm2 * 1e-6 if ear.behind == "inner" else WATER
    ratio = ear.drum_mm2 / ear.plate_mm2
    gain = ratio * ear.lever
    felt = behind / (gain * ear.lever)
    with_bones, bare = gain * _pressure(felt), _pressure(behind)
    met = felt if ear.bones == "with" else behind
    return EarbonesFigures(
        ratio=ratio,
        gain=gain,
        gain_db=20 * math.log10(gain),
        behind=behind,
        met=met,
        share=_passes(met),
        bare_share=_passes(behind),
        better=with_bones / bare,
        plate_mm_s=1000 * (with_bones if ear.bones == "with" else bare) / behind,
        match_mm2=behind * ear.plate_mm2 / (AIR * ear.lever**2),
    )
