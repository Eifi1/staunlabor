"""The energy that was missing, checked: the mean energy of the electrons of tritium, carbon-14 and phosphorus-32 against
the IAEA's; the heat of one decay of radium E against what Ellis and Wooster measured in 1927; the Fermi function against
the approximation in KATRIN's model of the tritium spectrum; and the Kurie plot of a neutrino of 1 eV against the same
paper's spectrum.

The 1927 paper itself is behind the publisher's bot challenge; its result is quoted from Allan Franklin's account of it,
its abstract was read at Crossref. The IAEA's mean energies come out of a calculation of the same kind as the page's
(with a finite nucleus and the atom's electrons), not of a measurement; for bismuth-210 the IAEA has 389 keV, which
takes the decay for an allowed one, and the page has the measured shape instead. The expected values are written out from
the sources by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import beta_spectrum as engine

_IAEA = "https://www-nds.iaea.org/relnsd/v1/data?fields=decay_rads&rad_types=bm&nuclides="


def _iaea(nuclide: str, name: str, quote: str) -> Source:
    return Source(cite=f"IAEA Nuclear Data Section, Live Chart of Nuclides, {name}", url=_IAEA + nuclide, quote=quote)


_TRITIUM = _iaea("3h", "³H, β⁻", "mean_energy 5.6817, unc_me 0.0012; max_energy 18.587, unc_me 0.003 [keV]")
_CARBON = _iaea("14c", "¹⁴C, β⁻", "mean_energy 49.47; max_energy 156.469, unc_me 0.004 [keV]")
_PHOSPHORUS = _iaea("32p", "³²P, β⁻", "mean_energy 694.587, unc_me 0.019; max_energy 1710.63, unc_me 0.04 [keV]")
_RADIUM = _iaea("210bi", "²¹⁰Bi, β⁻", "max_energy 1161.5, unc_me 1.5 [keV]; transition_type 1NU")
_SPECTRUM = Source(
    cite="Wikipedia, “Beta decay”, § Beta emission spectrum",
    url="https://en.wikipedia.org/wiki/Beta_decay",
    quote="N(T) = C_L(T) F(Z,T) p E (Q−T)² where T is the kinetic energy, C_L is a shape function that depends on the "
    "forbiddenness of the decay (it is constant for allowed decays), F(Z, T) is the Fermi Function (see below) with Z "
    "the charge of the final-state nucleus",
)
_HEAT = Source(
    cite="A. Franklin, “The Machine Speaks Falsely”, Spontaneous Generations 4 (2010), p. 12",
    url="https://www.colorado.edu/physics/sites/default/files/attached-files/themachinespeaksfalsely.pdf",
    quote="The average heating energy found was 344,000 ± 40,000 eV, in good agreement with the average value of 390,000 "
    "± 60,000 eV obtained by the ionization measurement, and in marked disagreement with the value of more than one "
    "million volts expected for the monoenergetic energy hypothesis.",
)
_SHAPE = Source(
    cite="I. E. Alekseev and others, “Precision measurement of ²¹⁰Bi β-spectrum”, Phys. Rev. C 102, 064329 (2020), § III",
    url="https://arxiv.org/abs/2005.08481",
    quote="The obtained minimum of χ²/NDF = 1775.3/1705 corresponds to Pearson P-value = 0.12 and form-factor parameters "
    "C1 = −0.4523 ± 0.0031 and C2 = 0.0560 ± 0.0008.",
)
_KLEESIEK = "https://arxiv.org/abs/1806.00369"
_CITE = (
    "M. Kleesiek and others, “β-Decay Spectrum, Response Function and Statistical Model for Neutrino Mass Measurements"
)
_FERMI = Source(
    cite=f"{_CITE} with the KATRIN Experiment”, 2.1 and A.1",
    url=_KLEESIEK,
    quote="F(Z, E) = 2πη/(1 − exp(−2πη)) … A commonly used approximate, yet sufficiently accurate for our purpose, "
    "expression for equation (A.1) is F_app(Z, W) = F(Z, W) · (1.002 037 − 0.001 427 · p/W)",
)
_END = Source(
    cite=f"{_CITE} with the KATRIN Experiment”, 2.1",
    url=_KLEESIEK,
    quote="The phase space of the emitted neutrino is the product of the neutrino energy ε = E0 − E and the neutrino "
    "momentum √(ε² − m_i²), which determines the shape of the β-electron spectrum near the tritium endpoint E0.",
)
_KURIE = Source(
    cite="Wikipedia, “Beta decay”, § Kurie plot",
    url="https://en.wikipedia.org/wiki/Beta_decay#Kurie_plot",
    quote="the square root of the number of beta particles whose momentum (or energy) lies within a certain narrow range, "
    "divided by the Fermi function, is plotted against beta-particle energy.",
)


def _approximate(kev: float) -> float:
    """KATRIN's equations (6) and (A.2) for helium-3's charge, 2."""
    w = 1 + kev / 510.99895
    beta = math.sqrt(w * w - 1) / w
    x = 2 * math.pi * 2 / 137.035999 / beta
    return x / (1 - math.exp(-x)) * (1.002037 - 0.001427 * beta)


def _setting(nucleus: str, mass_ev: float = 0.0) -> dict[str, float | str]:
    return {"nucleus": nucleus, "partner": "shared", "mass_ev": mass_ev}


def _mean(nucleus: engine.Nucleus) -> float:
    return engine.figures(engine.Decay(nucleus=nucleus)).mean_kev


CASES: tuple[Case, ...] = (
    Case(
        key="heat",
        unit="keV",
        # The calorimeter's 344 ± 40 keV; one energy for all would have given 1161.5.
        expected=lambda: 344.0,
        measured=lambda: _mean("radium"),
        # The measurement's own uncertainty; the model has 314.
        tolerance=40 / 344,
        sources=(_HEAT, _SHAPE, _RADIUM),
        setting=_setting("radium"),
    ),
    Case(
        key="tritium",
        unit="keV",
        expected=lambda: 5.6817,
        measured=lambda: _mean("tritium"),
        # A point nucleus without the atom's electrons: 5.694, two thousandths above.
        tolerance=3e-3,
        sources=(_TRITIUM, _SPECTRUM),
        setting=_setting("tritium"),
    ),
    Case(
        key="carbon",
        unit="keV",
        expected=lambda: 49.47,
        measured=lambda: _mean("carbon"),
        # 49.39: the same simplifications.
        tolerance=3e-3,
        sources=(_CARBON, _SPECTRUM),
        setting=_setting("carbon"),
    ),
    Case(
        key="phosphorus",
        unit="keV",
        expected=lambda: 694.587,
        measured=lambda: _mean("phosphorus"),
        # 694.87: the same simplifications.
        tolerance=1e-3,
        sources=(_PHOSPHORUS, _SPECTRUM),
        setting=_setting("phosphorus"),
    ),
    Case(
        key="pull",
        unit="",
        # 2πη = 0.4655 for β = 0.1950 gives 1.25572.
        expected=lambda: _approximate(10.0),
        measured=lambda: engine.fermi("tritium", 10.0),
        # The source's own approximation of the full function.
        tolerance=5e-4,
        sources=(_FERMI,),
        setting=_setting("tritium"),
    ),
    Case(
        key="mass",
        unit="eV",
        # √(2·√(4 − 1)) = 1.8612 where a neutrino without mass has 2.
        expected=lambda: math.sqrt(2 * math.sqrt(3)),
        measured=lambda: engine.kurie(1.0, 2.0),
        # The same formula by another hand.
        tolerance=1e-12,
        sources=(_END, _KURIE),
        setting=_setting("tritium", 1.0),
    ),
)
