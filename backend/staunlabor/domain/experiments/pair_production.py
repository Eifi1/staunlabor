"""Matter out of light: a gamma photon vanishes beside an atomic nucleus, and an electron and a positron fly on in its place (the page
``pairmaking``).

**The account** (:func:`figures`). Two particles of rest energy ``mc² = 0.511 MeV`` have to be paid for, so a photon below ``2mc² = 1.022 MeV``
makes none. What it has beyond that becomes their motion, ``E − 2mc² = T₊ + T₋`` (Wikipedia, "Pair production"; C. D. Anderson, Nobel lecture,
1936). How the two share it is chance in nature and the visitor's choice here.

**The tracks.** ``pc = √(T² + 2T·mc²)``, and across a magnetic field ``r = p/(299.79·B)`` in metres, MeV/c and tesla.

**The helper.** A photon carries the momentum ``E/c``. Two particles with the same energy always carry less, however they fly; the most when both go
straight on. The rest goes to the nucleus, which is so heavy that it takes hardly any energy, ``p²/2M``. The page lets both go straight on, so its
nucleus takes the least it can.

**How often.** The shares of a thousand photons in a centimetre of metal come from NIST's table XCOM (mass attenuation coefficients, read on
2026-12-28), at thirteen and seventeen energies. Between them the pairs are interpolated after division by ``(1 − 2mc²/E)³``, which is how they set in at
the threshold, and the rest as straight lines, both in logarithms. Pairs made beside an electron of the atom are counted with the others.

**What it leaves out.** The angle between the two, the energy they lose in the metal and in the gas, and so the spiral of a real track; the positron's
end; the photons' further way once they have been scattered; the nucleus's own energy in the account, some twenty electronvolts at most here.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import dataclass

#: An electron's rest energy, MeV (CODATA), a positron's too.
REST_MEV = 0.51099895069
#: ``hc``, MeV·pm, and ``p = 299.79·B·r``, MeV/c from tesla and metres.
HC_MEV_PM = 1.23984198
BEND = 299.792458
#: An atomic mass unit, MeV, and Avogadro's number times a barn, mol⁻¹·cm².
UNIT_MEV = 931.494
AVOGADRO_BARN = 0.602214076

#: The page's ends: the photon's energy, MeV, the positron's share of the motion, %, and the field, T.
PHOTON_MEV = (0.5, 20.0)
SHARE_PCT = (0.0, 100.0)
FIELD_T = (0.02, 0.3)

#: The energies of the table, MeV; pairs from the fifth on.
ENERGIES = (0.5, 0.6, 0.8, 1.0, 1.1, 1.25, 1.5, 2.0, 2.614, 3.0, 4.0, 5.0, 6.0, 8.0, 10.0, 15.0, 20.0)
_FIRST_PAIR = 4


@dataclass(frozen=True)
class Metal:
    #: Atomic mass, g/mol, and density, g/cm³.
    mass: float
    density: float
    #: Mass attenuation coefficients at :data:`ENERGIES`, cm²/g: into pairs, and by all else but scattering without loss.
    pairs: tuple[float, ...]
    other: tuple[float, ...]


METALS = {
    "aluminium": Metal(
        mass=26.9815385,
        density=2.699,
        pairs=(
            1.845e-6,
            3.134e-5,
            1.708e-4,
            6.747e-4,
            1.4395e-3,
            1.93e-3,
            3.15e-3,
            4.249e-3,
            5.244e-3,
            6.941e-3,
            8.338e-3,
            0.01096,
            0.01286,
        ),
        other=(
            *(0.08388, 0.07762, 0.06818, 0.06132, 0.0585, 0.05483, 0.04983, 0.04253, 0.0364),
            *(0.03346, 0.0279, 0.02411, 0.02131, 0.01743, 0.01484, 0.01099, 8.818e-3),
        ),
    ),
    "copper": Metal(
        mass=63.546,
        density=8.96,
        pairs=(
            5.137e-6,
            8.02e-5,
            4.024e-4,
            1.511e-3,
            3.1413e-3,
            4.169e-3,
            6.663e-3,
            8.877e-3,
            0.01086,
            0.0142,
            0.01695,
            0.02205,
            0.02572,
        ),
        other=(
            *(0.08156, 0.07481, 0.06524, 0.05848, 0.05572, 0.0522, 0.0474, 0.0404, 0.03454),
            *(0.03176, 0.02649, 0.02287, 0.0202, 0.01653, 0.01407, 0.01042, 8.359e-3),
        ),
    ),
    "lead": Metal(
        mass=207.2,
        density=11.35,
        pairs=(
            2.393e-5,
            3.781e-4,
            1.806e-3,
            5.45e-3,
            9.618e-3,
            0.01193,
            0.01716,
            0.02156,
            0.02535,
            0.03171,
            0.03698,
            0.04722,
            0.05457,
        ),
        other=(
            *(0.1499, 0.1167, 0.08408, 0.06803, 0.0627, 0.05644, 0.04907, 0.03985, 0.03311),
            *(0.03007, 0.02462, 0.02104, 0.01847, 0.01499, 0.01271, 9.345e-3, 7.478e-3),
        ),
    ),
}


@dataclass(frozen=True)
class Setup:
    #: The photon's energy: the hardest gamma line of thallium-208, which stands in thorium's decay chain.
    photon_mev: float = 2.614
    #: The positron's share of the energy of motion, %; the electron has the rest.
    share_pct: float = 60.0
    field_t: float = 0.1
    metal: str = "lead"

    def __post_init__(self) -> None:
        if self.metal not in METALS:
            raise ValueError("the metal is aluminium, copper or lead")
        for name, value, (least, most) in (
            ("the photon's energy, MeV,", self.photon_mev, PHOTON_MEV),
            ("the positron's share, %,", self.share_pct, SHARE_PCT),
            ("the field, T,", self.field_t, FIELD_T),
        ):
            if not (math.isfinite(value) and least <= value <= most):
                raise ValueError(f"{name} is from {least:g} to {most:g}")


@dataclass(frozen=True)
class Flyer:
    #: Energy of motion, MeV, momentum, MeV/c, and the radius of its bend, cm.
    kinetic_mev: float
    momentum: float
    radius_cm: float


@dataclass(frozen=True)
class Pair:
    positron: Flyer
    electron: Flyer
    #: The part of the photon's momentum the two carry, both going straight on.
    carried: float
    #: What the nucleus takes: momentum, MeV/c, and energy, eV.
    nucleus_momentum: float
    nucleus_ev: float


@dataclass(frozen=True)
class PairFigures:
    wavelength_pm: float
    #: The photon's energy beyond ``2mc²``, MeV; below naught it falls short by so much.
    motion_mev: float
    #: The pair, if the energy is enough for one.
    pair: Pair | None
    #: Of a thousand photons that enter a centimetre of the metal: those that make a pair, and those that meet an electron of it.
    pairs_in_1000: float
    other_in_1000: float
    #: The area an atom offers for making a pair, barn (10⁻²⁴ cm²).
    barn: float


def _between(energy: float, energies: tuple[float, ...], values: tuple[float, ...]) -> float:
    """``values`` at ``energy``, straight between the table's energies in both logarithms; below the first the first."""
    if energy <= energies[0]:
        return values[0]
    k = next(k for k, (_, end) in enumerate(itertools.pairwise(energies)) if energy <= end)
    along = math.log(energy / energies[k]) / math.log(energies[k + 1] / energies[k])
    return values[k] * (values[k + 1] / values[k]) ** along


def _onset(energy: float) -> float:
    """``(1 − 2mc²/E)³``, naught up to the threshold."""
    return max(0.0, 1 - 2 * REST_MEV / energy) ** 3


def _flyer(kinetic: float, field: float) -> Flyer:
    momentum = math.sqrt(kinetic * (kinetic + 2 * REST_MEV))
    return Flyer(kinetic, momentum, 100 * momentum / (BEND * field))


def figures(s: Setup) -> PairFigures:
    """The page's numbers for ``s``."""
    energy, metal = s.photon_mev, METALS[s.metal]
    motion = energy - 2 * REST_MEV
    pair = None
    if motion > 0:
        positron = _flyer(motion * s.share_pct / 100, s.field_t)
        electron = _flyer(motion * (1 - s.share_pct / 100), s.field_t)
        together = positron.momentum + electron.momentum
        left = energy - together
        pair = Pair(positron, electron, together / energy, left, 1e6 * left**2 / (2 * metal.mass * UNIT_MEV))
    grid = ENERGIES[_FIRST_PAIR:]
    even = tuple(value / _onset(at) for at, value in zip(grid, metal.pairs, strict=True))
    into_pairs = _between(energy, grid, even) * _onset(energy)
    other = _between(energy, ENERGIES, metal.other)
    met = 1000 * -math.expm1(-(into_pairs + other) * metal.density)
    return PairFigures(
        wavelength_pm=HC_MEV_PM / energy,
        motion_mev=motion,
        pair=pair,
        pairs_in_1000=met * into_pairs / (into_pairs + other),
        other_in_1000=met * other / (into_pairs + other),
        barn=into_pairs * metal.mass / AVOGADRO_BARN,
    )
