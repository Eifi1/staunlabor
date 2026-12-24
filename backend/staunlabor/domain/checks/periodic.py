"""Why the table has such gaps, checked: the seats of a level, where the sixth row ends, how many
elements sit otherwise than the rule says, and Slater's rules: the charge iron's outermost
electron feels, neon's ionisation energy against NIST's (a quarter off), and sodium's (derived).

Slater's paper was read as a scan in the Internet Archive, NIST's table on its own site. The expected
values are worked by hand from the sources' numbers and formulas, never taken from the engine.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import shell_filling as engine

_WIKI = "https://en.wikipedia.org/wiki/"

_LEVEL = Source(
    cite="Wikipedia, “Aufbau principle”",
    url=f"{_WIKI}Aufbau_principle",
    quote="The maximum number of electrons in any shell is 2n², where n is the principal quantum number. The maximum "
    "number of electrons in a subshell is equal to 2(2ℓ + 1)",
)
_ROWS = Source(
    cite="Wikipedia, “Periodic table”, §Electron configurations, Order of subshell filling",
    url=f"{_WIKI}Periodic_table",
    quote="electrons enter orbitals in order of increasing n + ℓ, and if two orbitals are available with the same "
    "value of n + ℓ, the one with lower n is occupied first. … Thus, with the exception of the first row, each period "
    "length appears twice: 2, 8, 8, 18, 18, 32, 32, ...",
)
_TWENTY = Source(
    cite="Wikipedia, “Aufbau principle”, §Madelung energy ordering rule",
    url=f"{_WIKI}Aufbau_principle",
    quote="There are twenty elements (eleven in the d-block and nine in the f-block) for which the Madelung rule "
    "predicts an electron configuration that differs from that determined experimentally",
)
_NIST = Source(
    cite="NIST, “Atomic Spectra Database”, Ground States and Ionization Energies, H–Hs I",
    url="https://physics.nist.gov/PhysRefData/ASD/ionEnergy.html",
    quote="10 Ne I Neon 1s2.2s2.2p6 … 21.564541 … 24 Cr I Chromium [Ar].3d5.4s",
)
_CHARGE = Source(
    cite="J. C. Slater, “Atomic Shielding Constants”, Phys. Rev. 36 (1930), p. 58",
    url="https://doi.org/10.1103/PhysRev.36.57",
    quote="As a second example, we take Fe, Z = 26. … 4s: 26 − 1(0.35) − 14(0.85) − 10(1.00) = 3.75.",
)
_ENERGY = Source(
    cite="J. C. Slater, “Atomic Shielding Constants”, Phys. Rev. 36 (1930), p. 59",
    url="https://doi.org/10.1103/PhysRev.36.57",
    quote="The total energy of an atom or ion—the negative of the energy required to remove all electrons from the "
    "nucleus to an infinite distance—is found by Zener to be accurately given by the sum of the quantities "
    "−((Z − s)/n*)² for all electrons of the atom",
)


def _setting(electrons: int, order: engine.Order = "rule") -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {"electrons": electrons, "order": order}


def _estimate(electrons: int) -> float:
    """Slater's estimate, for an element whose value at NIST is measured and not itself worked out."""
    found = engine.figures(engine.State(electrons)).estimate_ev
    assert found is not None and electrons not in engine.BRACKETED
    return found


CASES: tuple[Case, ...] = (
    Case(
        key="level",
        unit="",
        # 2 · 3² = 18.
        expected=lambda: 2 * 3**2,
        measured=lambda: float(engine.figures(engine.State(28, "levels")).row_seats),
        tolerance=1e-12,
        sources=(_LEVEL,),
        setting=_setting(28, "levels"),
    ),
    Case(
        key="radon",
        unit="",
        # The first six rows together.
        expected=lambda: 2 + 8 + 8 + 18 + 18 + 32,
        measured=lambda: float(engine.closings("rule")[5]),
        tolerance=1e-12,
        sources=(_ROWS,),
        setting=_setting(86),
    ),
    Case(
        key="exceptions",
        unit="",
        expected=lambda: 11 + 9,
        measured=lambda: float(len(engine.exceptions())),
        tolerance=1e-12,
        sources=(_TWENTY, _NIST),
        setting=_setting(24, "measured"),
    ),
    Case(
        key="iron",
        unit="",
        expected=lambda: 26 - 1 * 0.35 - 14 * 0.85 - 10 * 1.00,
        measured=lambda: engine.felt_charge(26),
        tolerance=1e-12,
        sources=(_CHARGE,),
        setting=_setting(26),
    ),
    Case(
        key="neon",
        unit="eV",
        expected=lambda: 21.564541,
        measured=lambda: _estimate(10),
        # Slater's rules are rough: 16.0 for 21.6 eV.
        tolerance=0.3,
        sources=(_NIST, _ENERGY),
        setting=_setting(10),
    ),
    Case(
        key="sodium",
        unit="eV",
        # 11 − 8 · 0.85 − 2 = 2.2, and 13.6057 · (2.2/3)² = 7.317: the inner electrons do not notice the outer one.
        expected=lambda: 13.605693 * ((11 - 8 * 0.85 - 2 * 1.00) / 3) ** 2,
        measured=lambda: _estimate(11),
        tolerance=1e-6,
        sources=(_CHARGE, _ENERGY),
        setting=_setting(11),
        derived=True,
    ),
)
