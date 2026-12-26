"""Twice as heavy, six decibels quieter (the page ``heavywall``): what a wall takes from a tone, and what a slit gives back.

Sound can only get through a tight wall by shaking it. The air pushes with the same pressure whatever the wall weighs, so a heavy wall moves
less, and what moves less makes less sound on the far side.

**One leaf** (:func:`figures`). A plane wave falls straight on a wall without stiffness. Newton's law for a square metre, ``m·a = 2p − 2Z·v``,
gives ``1 + iU`` for the pressure that falls on it over the pressure that leaves it, with ``U = πfm/Z`` and ``Z = ρc`` of air (equation 9 of Doutres and
Atalla, *J. Acoust. Soc. Am.* 128, 2010, arXiv:1008.0976). Twice the mass or twice the pitch is 6 dB.

**Two leaves**, each of half the mass, with air between: the waves running to and fro in the gap are summed, equations 6, 7, 9 and 12 of the same paper
without its blanket: ``(1 + iU)²·e^b + U²·e^(−b)·e^(−2ikd)``. The air is a spring: near ``f₀ = (1/2π)·√(ρc²(1/m₁ + 1/m₂)/d)`` both leaves swing against each other
and the wall is worse than one of the same mass. The wool in the gap is this page's own simplification: a wave loses the share ``e^(−b)`` of
its pressure on one way across, ``b = LOSS·kd``, and :data:`LOSS` is chosen, not measured.

**The slit** along the foot is a share ``s`` of the wall's area and lets through all the sound that falls on it (assumed): ``(1 − s)·τ + s``.

**What it leaves out.** The stiffness of the wall: at some pitches bending waves run along it as fast as the sound's crests do, and it takes much less there
(the coincidence dip; near 187 Hz in 100 mm of concrete, Canadian Building Digest 239). Sound that comes from all sides, as in a room, for which that digest gives
some 5 dB less; ties between the leaves, the way round through floor and ceiling; the echo of the room behind; that a real slit passes some
pitches better than others. Real walls take less, two heavy leaves far less, than this model says.
"""

from __future__ import annotations

import cmath
import math
from dataclasses import dataclass

#: Air: its density, kg/m³, and the speed of sound, m/s (at 20 °C, rounded).
AIR_KG_M3 = 1.2
SOUND_M_S = 343.0
#: The sound that falls on the wall, dB, and what 0 dB is, Pa.
FALLS_DB = 80.0
ZERO_PA = 2e-5
#: How high the wall is, m: the slit runs along its whole foot.
HIGH_M = 2.5
#: What the wool in the gap swallows, as a share of the wave number (chosen).
LOSS = 0.1
#: A square metre of concrete 1 mm thick, kg (Canadian Building Digest 239, table 1).
CONCRETE_KG_MM = 2.3

MASS_KG_M2 = (5.0, 1000.0)
GAP_MM = (5.0, 300.0)
SLIT_MM = (0.0, 10.0)
TONE_HZ = (50.0, 5000.0)


@dataclass(frozen=True)
class Setup:
    #: A square metre of the whole wall, kg.
    mass_kg_m2: float = 230.0
    #: One leaf, or two of half the mass each.
    leaves: int = 1
    #: The air between two leaves, mm; without meaning for one.
    gap_mm: float = 100.0
    #: How wide the slit at the foot is, mm.
    slit_mm: float = 0.0
    tone_hz: float = 500.0

    def __post_init__(self) -> None:
        if self.leaves not in (1, 2):
            raise ValueError("the wall has one leaf or two")
        for value, (low, high), message in (
            (self.mass_kg_m2, MASS_KG_M2, "a square metre of the wall weighs 5 to 1000 kg"),
            (self.gap_mm, GAP_MM, "the gap is 5 to 300 mm"),
            (self.slit_mm, SLIT_MM, "the slit is 0 to 10 mm wide"),
            (self.tone_hz, TONE_HZ, "the tone has 50 to 5000 Hz"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(message)


def _one_db(mass: float, hz: float) -> float:
    """What a tight wall of one leaf takes, dB."""
    drive = math.pi * hz * mass / (AIR_KG_M3 * SOUND_M_S)
    return 10 * math.log10(1 + drive**2)


def _two_db(mass: float, gap_m: float, hz: float) -> float:
    """What a tight wall of two leaves takes, each of half the mass, dB."""
    drive = math.pi * hz * mass / 2 / (AIR_KG_M3 * SOUND_M_S)
    way = 2 * math.pi * hz * gap_m / SOUND_M_S
    lost = LOSS * way
    ratio = (1 + 1j * drive) ** 2 * math.exp(lost) + drive**2 * math.exp(-lost) * cmath.exp(-2j * way)
    return 20 * math.log10(abs(ratio))


def _wall_db(setup: Setup, mass: float, hz: float) -> float:
    return _one_db(mass, hz) if setup.leaves == 1 else _two_db(mass, setup.gap_mm / 1000, hz)


def _with_slit_db(wall_db: float, slit_mm: float) -> float:
    share = slit_mm / 1000 / HIGH_M
    # Without a slit the wall's own, to the last digit.
    return wall_db if share == 0 else -10 * math.log10((1 - share) * 10 ** (-wall_db / 10) + share)


def loss_db(setup: Setup, mass_kg_m2: float, tone_hz: float) -> float:
    """What this kind of wall with this slit takes from a tone, dB, were it of another mass: a point of the page's two charts."""
    if not (math.isfinite(mass_kg_m2) and mass_kg_m2 > 0 and math.isfinite(tone_hz) and tone_hz > 0):
        raise ValueError("a mass and a pitch are more than 0")
    return _with_slit_db(_wall_db(setup, mass_kg_m2, tone_hz), setup.slit_mm)


@dataclass(frozen=True)
class HeavywallFigures:
    #: What the wall takes without its slit, what one tight leaf of the same mass takes, and what the wall takes as it stands, dB.
    wall_db: float
    single_db: float
    loss_db: float
    #: What the slit alone would take: no wall with it takes more; none without a slit.
    limit_db: float | None
    #: What is left behind the wall of the 80 dB that fall on it, dB; under 0 it is below the threshold of hearing.
    behind_db: float
    #: What the wall would take beyond that were it twice as heavy, dB.
    gain_db: float
    #: How much of the sound that gets through comes by the slit.
    by_slit: float
    #: The pitch at which the air in the gap lets both leaves swing, Hz; none for one leaf.
    resonance_hz: float | None
    #: How far the wall's far side swings to each side, nm.
    swing_nm: float
    #: As thick as this would the same mass be in concrete, mm.
    concrete_mm: float


def figures(setup: Setup) -> HeavywallFigures:
    """The page's numbers for one wall and one tone."""
    mass, hz = setup.mass_kg_m2, setup.tone_hz
    wall, taken = _wall_db(setup, mass, hz), loss_db(setup, mass, hz)
    share = setup.slit_mm / 1000 / HIGH_M
    left_pa = math.sqrt(2) * ZERO_PA * 10 ** ((FALLS_DB - wall) / 20)
    # Two halves: 1/m₁ + 1/m₂ is four over the whole mass.
    spring = AIR_KG_M3 * SOUND_M_S**2 / (setup.gap_mm / 1000)
    return HeavywallFigures(
        wall_db=wall,
        single_db=_one_db(mass, hz),
        loss_db=taken,
        limit_db=None if share == 0 else -10 * math.log10(share),
        behind_db=FALLS_DB - taken,
        gain_db=loss_db(setup, 2 * mass, hz) - taken,
        by_slit=share * 10 ** (taken / 10),
        resonance_hz=None if setup.leaves == 1 else math.sqrt(spring * 4 / mass) / (2 * math.pi),
        swing_nm=1e9 * left_pa / (AIR_KG_M3 * SOUND_M_S * 2 * math.pi * hz),
        concrete_mm=mass / CONCRETE_KG_MM,
    )
