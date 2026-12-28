"""Mass that is not in the parts (the page ``protonmass``): a thing on the scales, taken apart into atoms, nucleons and quarks.

**The model.** Masses, looked up and added. A thing is so much of each element, every element by its most common isotope: so many atoms, each with
``Z`` protons, ``Z`` electrons and ``A − Z`` neutrons. Weighed apart, the nucleons and electrons are 0.8 to 0.9 % heavier than the thing, the
nuclei's binding energy over ``c²``. A proton is two up quarks and a down quark, a neutron one up and two down; the masses of these three
"valence" quarks come to about 1 % of the nucleon's. What is missing is energy inside the nucleons, motion and field, by ``m = E/c²``.

**From the sources.** The atoms: AME2020 (``mass_1.mas20``, IAEA). Proton, neutron, electron, atomic mass constant: CODATA 2022 (NIST). The quarks:
Particle Data Group 2024, "current" masses in the MS-bar scheme at 2 GeV, each ± 0.07 MeV at 90 % confidence. The body: the six most frequent
elements in Wikipedia's "Composition of the human body", 97.5 % of its mass there, scaled to the whole. The proton's mass by its parts
(:data:`PARTS_PCT`): the lattice calculation of Y.-B. Yang and others, Phys. Rev. Lett. 121, 212001 (2018), as the text of arXiv:1808.08677 has it.

**An estimate, not a theory** (:func:`confined_mev`): a massless particle shut in a ball of the proton's radius, with ``p ≈ ħ/r`` and ``E = pc``.

**Left out.** That quarks cannot be taken out singly; the sea of further quarks and antiquarks, which the plain sum of three masses does
not hold; rarer isotopes; the chemical bonds, whose mass no such scales would show; the electrons' binding.
"""

from __future__ import annotations

from dataclasses import dataclass

#: CODATA 2022: the atomic mass constant, kg and MeV/c²; proton, neutron and electron, u; ħc, MeV·fm; the proton's charge radius, fm.
U_KG = 1.66053906892e-27
U_MEV = 931.49410372
PROTON_U = 1.0072764665789
NEUTRON_U = 1.00866491606
ELECTRON_U = 5.485799090441e-4
HBAR_C_MEV_FM = 197.3269804
PROTON_FM = 0.84075

#: The up and the down quark, MeV/c², and what either may be off by (Particle Data Group 2024).
UP_MEV = 2.16
DOWN_MEV = 4.70
QUARK_ERROR_MEV = 0.07

#: Each element's most common isotope: protons, nucleons, the atom's mass, u (AME2020).
ATOMS: dict[str, tuple[int, int, float]] = {
    "H": (1, 1, 1.007825031898),
    "C": (6, 12, 12.0),
    "N": (7, 14, 14.00307400425),
    "O": (8, 16, 15.99491461926),
    "P": (15, 31, 30.97376199768),
    "Ca": (20, 40, 39.96259085),
    "Fe": (26, 56, 55.934935537),
    "Au": (79, 197, 196.966570103),
}

#: What each thing is made of, parts by mass; they need not add up to anything.
THINGS: dict[str, dict[str, float]] = {
    "body": {"O": 65.0, "C": 18.5, "H": 9.5, "N": 2.6, "Ca": 1.3, "P": 0.6},
    "water": {"O": ATOMS["O"][2], "H": 2 * ATOMS["H"][2]},
    "iron": {"Fe": 1.0},
    "gold": {"Au": 1.0},
}
STAGES = ("whole", "atoms", "nucleons", "quarks")
MASS_KG = (0.5, 150.0)

#: The proton's mass by its parts, per cent, and what each may be off by, the source's two errors as one: the quark masses' part (with the sea's),
#: the quarks' motion, the gluons' field, the "trace anomaly".
PARTS_PCT = (9.0, 32.0, 36.0, 23.0)
PARTS_ERROR_PCT = (2.2, 5.7, 6.4, 1.4)


@dataclass(frozen=True)
class Setup:
    """The thing, how heavy it is, kg, and how far it is taken apart."""

    thing: str = "body"
    mass_kg: float = 70.0
    stage: str = "whole"

    def __post_init__(self) -> None:
        if self.thing not in THINGS:
            raise ValueError(f"the thing is one of {', '.join(THINGS)}")
        if self.stage not in STAGES:
            raise ValueError(f"the stage is one of {', '.join(STAGES)}")
        if not MASS_KG[0] <= self.mass_kg <= MASS_KG[1]:
            raise ValueError(f"the mass, kg, is {MASS_KG[0]:g} to {MASS_KG[1]:g}")


@dataclass(frozen=True)
class ProtonmassFigures:
    #: How many atoms, protons (as many electrons) and neutrons.
    atoms: float
    protons: float
    neutrons: float
    #: What the scales show at this stage, kg.
    shown_kg: float
    #: How much heavier the loose nucleons and electrons are than the thing, kg.
    gained_kg: float
    #: The valence quarks' masses added up, what that may be off by, and the electrons', kg.
    quark_kg: float
    quark_error_kg: float
    electron_kg: float
    #: What quarks and electrons lack of the thing's mass, kg and as a share.
    missing_kg: float
    missing_share: float
    #: The thing's mass by the proton's parts, kg (:data:`PARTS_PCT`).
    parts_kg: tuple[float, ...]
    #: What each of them may be off by, kg.
    parts_error_kg: tuple[float, ...]


def quarks_mev(up: int, down: int) -> float:
    """The masses of so many up and down quarks added up, MeV/c²."""
    return up * UP_MEV + down * DOWN_MEV


def confined_mev(radius_fm: float) -> float:
    """The energy of a massless particle shut in so small a ball, roughly: ``ħc/r``, MeV."""
    return HBAR_C_MEV_FM / radius_fm


def figures(s: Setup) -> ProtonmassFigures:
    recipe = THINGS[s.thing]
    whole = sum(recipe.values())
    atoms = protons = neutrons = 0.0
    for element, part in recipe.items():
        z, a, mass_u = ATOMS[element]
        count = s.mass_kg * part / whole / (mass_u * U_KG)
        atoms += count
        protons += count * z
        neutrons += count * (a - z)
    electron_kg = protons * ELECTRON_U * U_KG
    nucleons_kg = (protons * PROTON_U + neutrons * NEUTRON_U) * U_KG + electron_kg
    quark_kg = (protons * quarks_mev(2, 1) + neutrons * quarks_mev(1, 2)) / U_MEV * U_KG
    loose_kg = quark_kg + electron_kg
    shown = {"whole": s.mass_kg, "atoms": s.mass_kg, "nucleons": nucleons_kg, "quarks": loose_kg}
    return ProtonmassFigures(
        atoms=atoms,
        protons=protons,
        neutrons=neutrons,
        shown_kg=shown[s.stage],
        gained_kg=nucleons_kg - s.mass_kg,
        quark_kg=quark_kg,
        # Both quarks off the same way, the worst there is.
        quark_error_kg=(protons + neutrons) * 3 * QUARK_ERROR_MEV / U_MEV * U_KG,
        electron_kg=electron_kg,
        missing_kg=s.mass_kg - loose_kg,
        missing_share=1 - loose_kg / s.mass_kg,
        parts_kg=tuple(s.mass_kg * pct / 100 for pct in PARTS_PCT),
        parts_error_kg=tuple(s.mass_kg * pct / 100 for pct in PARTS_ERROR_PCT),
    )
