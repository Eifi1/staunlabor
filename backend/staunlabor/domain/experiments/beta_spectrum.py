"""The energy that was missing: how a nucleus's beta decay shares its energy out, and why that gave the neutrino away.

The page ``betadecay``. Every nucleus of one kind gives off the same energy when it decays, so the electron it throws
out ought to have the same energy each time, if it flies off alone. It has not: James Chadwick found a continuous
spectrum in 1914. Charles Ellis and William Wooster shut radium E (bismuth-210) into a calorimeter in 1927, which would
have caught whatever an electron had lost on its way out, and found 344 ± 40 keV a decay instead of the more than a
million electronvolts of the fastest electrons (A. Franklin, "The Machine Speaks Falsely", Spontaneous Generations 4,
2010, doi:10.4245/sponge.v4i1.11333). Wolfgang Pauli's way out, on 4 December 1930: a second, unseen particle.

**The spectrum** (:func:`_weight`). With a partner the decays divide by the room each division leaves the two:
``N(T) = C(W)·F(Z, W)·p·W·(E₀ − T)²`` (Wikipedia, "Beta decay", § Beta emission spectrum), ``W = 1 + T/mc²`` the
electron's whole energy and ``p = √(W² − 1)`` its momentum. ``F`` is the pull of the nucleus left behind on the electron,
Fermi's function for a point charge (:func:`fermi`), as KATRIN's model writes it (Kleesiek and others,
arXiv:1806.00369, A.1), the nucleus's radius by Elton's formula (Alekseev and others, arXiv:2005.08481, whose text
prints its second exponent as 2/3; −1/3 gives the radius of helium-3 that KATRIN's paper states). ``C`` is 1 for the
three nuclei whose decay is "allowed" or as good as that; bismuth-210's is measured, ``1 − 0.4523·W + 0.0560·W²`` for
this same Fermi function (Alekseev and others 2020). The ends are the IAEA's (Live Chart of Nuclides).

**The end** (:func:`kurie`). A neutrino of mass ``m`` cannot have less energy than ``m``, so the last ``m`` of the
spectrum is missing: ``(E₀ − T)²`` becomes ``ε·√(ε² − m²)``, ``ε = E₀ − T``. The root of it is the Kurie plot, a straight
line for a neutrino without mass.

**The draws** (:func:`energies`). One decay after the other, by inversion of the summed spectrum, Mulberry32's draws.

**What it leaves out.** The nucleus's recoil (some electronvolts for tritium), the electrons of the atom and of the
molecule, radiation. The mass is counted at the end alone: over the whole spectrum it shifts nothing one could see.
"""

from __future__ import annotations

import math
from bisect import bisect_left
from dataclasses import dataclass
from functools import lru_cache
from itertools import accumulate
from typing import Literal

from staunlabor.domain.experiments.stroop_effect import draw

Nucleus = Literal["tritium", "carbon", "phosphorus", "radium"]
Partner = Literal["alone", "shared"]

#: The electron's rest energy, keV, and the fine-structure constant (CODATA).
ELECTRON_KEV = 510.99895
ALPHA = 7.2973525693e-3
#: Ellis and Wooster's heat of one decay of radium E, 1927, and its uncertainty, keV.
HEAT_KEV = 344.0
HEAT_ERROR_KEV = 40.0
#: The spectrum is summed in this many steps.
STEPS = 500
#: The most decays the page counts, the largest seed, and the bounds of the neutrino's mass, eV.
MOST_DECAYS = 2000
MOST_SEED = 1_000_000
MASS_EV = (0.0, 2.0)


@dataclass(frozen=True)
class Beta:
    #: The daughter's charge and mass number, the electron's highest energy, and ``C₁`` and ``C₂`` of the shape.
    z: int
    a: int
    end_kev: float
    c1: float = 0.0
    c2: float = 0.0


NUCLEI: dict[str, Beta] = {
    "tritium": Beta(2, 3, 18.587),
    "carbon": Beta(7, 14, 156.469),
    "phosphorus": Beta(16, 32, 1710.63),
    "radium": Beta(84, 210, 1161.5, -0.4523, 0.0560),
}


@dataclass(frozen=True)
class Decay:
    nucleus: Nucleus = "radium"
    #: Whether the electron flies off alone or shares the energy with an unseen partner.
    partner: Partner = "shared"
    #: The neutrino's mass, eV.
    mass_ev: float = 0.0
    seed: int = 1930

    def __post_init__(self) -> None:
        if self.nucleus not in NUCLEI:
            raise ValueError("the nucleus is tritium, carbon, phosphorus or radium")
        if self.partner not in ("alone", "shared"):
            raise ValueError("the electron flies alone or shared")
        if not (math.isfinite(self.mass_ev) and MASS_EV[0] <= self.mass_ev <= MASS_EV[1]):
            raise ValueError("the neutrino's mass is 0 to 2 eV")
        if isinstance(self.seed, bool) or not isinstance(self.seed, int) or not 1 <= self.seed <= MOST_SEED:
            raise ValueError(f"the seed is a whole number from 1 to {MOST_SEED}")


def _log_gamma(x: float, y: float) -> float:
    """``ln|Γ(x + iy)|`` for ``x > 0``: lifted above 12 by ``Γ(z + 1) = z·Γ(z)``, then Stirling's series."""
    lifted = 0.0
    while x < 12:
        lifted += 0.5 * math.log(x * x + y * y)
        x += 1
    r, angle = math.hypot(x, y), math.atan2(y, x)
    series = math.cos(angle) / (12 * r) - math.cos(3 * angle) / (360 * r**3) + math.cos(5 * angle) / (1260 * r**5)
    return (x - 0.5) * math.log(r) - y * angle - x + 0.5 * math.log(2 * math.pi) + series - lifted


def fermi(nucleus: Nucleus, kev: float) -> float:
    """``F = 4·(2pR)^(2γ−2)·e^(πη)·|Γ(γ + iη)|²/Γ(2γ + 1)²``: how much more often the nucleus's pull lets an electron of
    ``kev`` out than an uncharged one would."""
    beta = NUCLEI[nucleus]
    if not (math.isfinite(kev) and 0 < kev <= beta.end_kev):
        raise ValueError("the electron's energy is above 0 and at most the decay's")
    w = 1 + kev / ELECTRON_KEV
    p = math.sqrt(w * w - 1)
    gamma = math.sqrt(1 - (ALPHA * beta.z) ** 2)
    eta = ALPHA * beta.z * w / p
    radius = 0.0029 * beta.a ** (1 / 3) + 0.0063 * beta.a ** (-1 / 3) - 0.017 / beta.a
    log = (2 * gamma - 2) * math.log(2 * p * radius) + math.pi * eta
    return 4 * math.exp(log + 2 * _log_gamma(gamma, eta) - 2 * _log_gamma(2 * gamma + 1, 0.0))


def _room(nucleus: Nucleus, kev: float) -> float:
    """``C(W)·F·p·W``: the spectrum without the neutrino's part."""
    beta = NUCLEI[nucleus]
    w = 1 + kev / ELECTRON_KEV
    return (1 + beta.c1 * w + beta.c2 * w * w) * fermi(nucleus, kev) * math.sqrt(w * w - 1) * w


def _weight(nucleus: Nucleus, kev: float) -> float:
    """``N(T) = C(W)·F·p·W·(E₀ − T)²``, in no unit."""
    return _room(nucleus, kev) * (NUCLEI[nucleus].end_kev - kev) ** 2


@lru_cache(maxsize=8)
def spectrum(nucleus: Nucleus) -> tuple[float, ...]:
    """The share of the electrons in each of ``STEPS`` equal steps from naught to the decay's energy."""
    step = NUCLEI[nucleus].end_kev / STEPS
    weights = [_weight(nucleus, (k + 0.5) * step) for k in range(STEPS)]
    total = math.fsum(weights)
    return tuple(weight / total for weight in weights)


def energies(decay: Decay, count: int) -> list[float]:
    """The electrons' energies, keV, of the first ``count`` decays."""
    if isinstance(count, bool) or not isinstance(count, int) or not 0 <= count <= MOST_DECAYS:
        raise ValueError(f"naught to {MOST_DECAYS} whole decays are counted")
    end = NUCLEI[decay.nucleus].end_kev
    if decay.partner == "alone":
        return [end] * count
    shares = spectrum(decay.nucleus)
    summed = list(accumulate(shares))
    out = []
    for index in range(count):
        chance = draw(decay.seed, index)
        k = min(STEPS - 1, bisect_left(summed, chance))
        within = (chance - (summed[k] - shares[k])) / shares[k]
        out.append(end / STEPS * (k + min(1.0, max(0.0, within))))
    return out


def kurie(mass_ev: float, below_ev: float) -> float:
    """``K = √(ε·√(ε² − m²))``, eV: the Kurie plot's height ``below_ev`` under the decay's energy; naught where the
    neutrino's own mass is not left."""
    if not (math.isfinite(below_ev) and below_ev >= 0):
        raise ValueError("the end is looked at from below")
    return 0.0 if below_ev <= mass_ev else math.sqrt(below_ev * math.sqrt(below_ev**2 - mass_ev**2))


@dataclass(frozen=True)
class BetaFigures:
    #: What a decay gives off, the electron's mean share of it and what is missing on average, keV.
    end_kev: float
    mean_kev: float
    missing_kev: float
    #: The missing part of the whole.
    missing: float
    #: The share of the electrons within the last electronvolt under the decay's energy.
    last_ev: float


def figures(decay: Decay) -> BetaFigures:
    """The page's numbers for ``decay``."""
    end = NUCLEI[decay.nucleus].end_kev
    if decay.partner == "alone":
        return BetaFigures(end, end, 0.0, 0.0, 1.0)
    step = end / STEPS
    mean = math.fsum(share * (k + 0.5) * step for k, share in enumerate(spectrum(decay.nucleus)))
    whole = math.fsum(_weight(decay.nucleus, (k + 0.5) * step) for k in range(STEPS)) * step
    # Over one electronvolt all but the neutrino's part stands still: ∫ε·√(ε² − m²)dε = (1 − m²)^(3/2)/3, in keV³.
    tip = max(0.0, 1 - decay.mass_ev**2) ** 1.5 / 3 * 1e-9
    return BetaFigures(
        end_kev=end,
        mean_kev=mean,
        missing_kev=end - mean,
        missing=1 - mean / end,
        last_ev=_room(decay.nucleus, end) * tip / whole,
    )
