"""Mass that is not in the parts, checked: the quarks of a proton and of a neutron, the share that is not in them, iron's nuclei taken apart, the
atoms in a kilogram of water (derived) and the energy of a particle shut in a proton (derived).

What is measured is the engine's :func:`quark_masses.figures`, which the browser port (``simulate/protonmass.ts``) is held to, and the two
functions beside it. Wikipedia adds up older quark masses than the page: 9.4 and 11.9 MeV against 9.02 and 11.56 by the Particle Data Group's of
2024. The tolerances of these two cases are that difference and are not to be tightened.
"""

from __future__ import annotations

from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import quark_masses as engine

_BINDING = "https://en.wikipedia.org/wiki/Quantum_chromodynamics_binding_energy"
_PROTON = Source(
    cite="Wikipedia, “Quantum chromodynamics binding energy”, Source of mass",
    url=_BINDING,
    quote="For protons, the sum of the rest masses of the three valence quarks (two up quarks and one down quark) is approximately "
    "9.4 MeV/c2, while the proton's total mass is about 938.3 MeV/c2.",
)
_NEUTRON = Source(
    cite="Wikipedia, “Quantum chromodynamics binding energy”, Source of mass",
    url=_BINDING,
    quote="For neutrons, the sum of the rest masses of the three valence quarks (two down quarks and one up quark) is approximately "
    "11.9 MeV/c2, while the neutron's total mass is about 939.6 MeV/c2.",
)
_MATTER = Source(
    cite="Wikipedia, “Quantum chromodynamics binding energy”, Source of mass",
    url=_BINDING,
    quote="this means that about 99% of the mass of everyday matter (baryonic matter) is, in fact, chromodynamic binding energy.",
)
_QUARKS = Source(
    cite="S. Navas and others (Particle Data Group), Phys. Rev. D 110, 030001 (2024), Quarks summary table",
    url="https://pdg.lbl.gov/2024/tables/rpp2024-sum-quarks.pdf",
    quote="m_u = 2.16 ± 0.07 MeV, CL = 90% … m_d = 4.70 ± 0.07 MeV, CL = 90%",
)
_IRON = Source(
    cite="Wikipedia, “Iron-56”",
    url="https://en.wikipedia.org/wiki/Iron-56",
    quote="With a binding energy of 8.79 MeV per nucleon, iron-56 is one of the most tightly bound nuclei.",
)
_WATER = Source(
    cite="Wikipedia, “Avogadro constant”",
    url="https://en.wikipedia.org/wiki/Avogadro_constant",
    quote="the average mass of one molecule of water is about 18.0153 daltons, and an amount of one mole of water has a corresponding "
    "macroscopic mass of about 18.0153 grams.",
)
_CODATA = "https://physics.nist.gov/cuu/Constants/Table/allascii.txt"
_HBAR_C = Source(
    cite="NIST, CODATA 2022",
    url=_CODATA,
    quote="reduced Planck constant times c in MeV fm 197.326 980 4... (exact) MeV fm",
)
_RADIUS = Source(cite="NIST, CODATA 2022", url=_CODATA, quote="proton rms charge radius 8.4075 e-16 0.0064 e-16 m")
_MASSLESS = Source(
    cite="Wikipedia, “Mass–energy equivalence”",
    url="https://en.wikipedia.org/wiki/Mass%E2%80%93energy_equivalence",
    quote="For photons where m0 = 0, the equation reduces to Erel = pc.",
)

_BODY = engine.Setup(stage="quarks")
_STEEL = engine.Setup(thing="iron", mass_kg=1.0, stage="nucleons")
_LITRE = engine.Setup(thing="water", mass_kg=1.0, stage="atoms")


def _bound_mev() -> float:
    """What the loose nucleons of a kilogram of iron are heavier by, a nucleon, MeV/c²."""
    shown = engine.figures(_STEEL)
    return shown.gained_kg / engine.U_KG * engine.U_MEV / (shown.protons + shown.neutrons)


CASES: tuple[Case, ...] = (
    Case(
        key="proton",
        unit="MeV/c²",
        expected=lambda: 9.4,
        measured=lambda: engine.quarks_mev(2, 1),
        # Older quark masses there: 9.02 with those of 2024.
        tolerance=0.041,
        sources=(_PROTON, _QUARKS),
        setting={},
    ),
    Case(
        key="neutron",
        unit="MeV/c²",
        expected=lambda: 11.9,
        measured=lambda: engine.quarks_mev(1, 2),
        # As the proton's: 11.56.
        tolerance=0.029,
        sources=(_NEUTRON, _QUARKS),
        setting={},
    ),
    Case(
        key="matter",
        unit="%",
        expected=lambda: 99.0,
        measured=lambda: 100 * engine.figures(_BODY).missing_share,
        # "About": 98.88.
        tolerance=0.0013,
        sources=(_MATTER,),
        setting=asdict(_BODY),
    ),
    Case(
        key="iron",
        unit="MeV",
        expected=lambda: 8.79,
        measured=_bound_mev,
        # The source rounds: 8.7904.
        tolerance=1e-4,
        sources=(_IRON,),
        setting=asdict(_STEEL),
    ),
    Case(
        key="water",
        unit="",
        expected=lambda: 3 * 6.02214076e23 * 1000 / 18.0153,
        measured=lambda: engine.figures(_LITRE).atoms,
        # The page takes the most common isotopes alone: a molecule of 18.0106 u.
        tolerance=3e-4,
        sources=(_WATER,),
        derived=True,
        setting=asdict(_LITRE),
    ),
    Case(
        key="cage",
        unit="MeV",
        expected=lambda: 197.3269804 / 0.84075,
        measured=lambda: engine.confined_mev(engine.PROTON_FM),
        tolerance=1e-6,
        sources=(_HBAR_C, _RADIUS, _MASSLESS),
        derived=True,
        setting={},
    ),
)
