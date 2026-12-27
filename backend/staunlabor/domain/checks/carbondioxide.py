"""The gas that swallows heat, checked: the bend's note and that of the swing in step, against Wordsworth, Seeley and Shine's
ball-and-spring formulas with Herzberg's force constants; the bend with a carbon-13 atom, against the line HITRAN has for it;
how often a bent molecule gives its portion back, against HITRAN's Einstein coefficient (derived: the page starts from a band
strength measured in km/mol); how long a molecule waits for a portion of the ground's heat, against the same coefficient by
Einstein's balance (derived); and nitrogen, which takes up nothing.

The page's notes at 667 and 1333 per centimetre are measured inputs, so the first two cases test the springs worked out from
them; the third tests what the springs then say about another atom. HITRAN's lines are quoted as the records its server
returns for the narrow range in the address; read on 2026-12-25.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import co2_vibration as engine

_CITE_W = (
    "R. Wordsworth, J. T. Seeley, K. P. Shine, “Fermi Resonance and the Quantum Mechanical Basis of Global Warming”"
)
_URL_W = "https://arxiv.org/abs/2401.15177"
_IN_STEP = Source(
    cite=f"{_CITE_W} (2024), §3, eq. 9",
    url=_URL_W,
    quote="For the symmetric stretch mode, we simply have oscillatory motion of each O atom, leading to ν1 = (1/2π)√(k/mO) (9) "
    "where mO is the mass of an oxygen atom. The value k = 1680 N m−1 yields ν1 = 40.1 THz (1337 cm−1).",
)
_BEND = Source(
    cite=f"{_CITE_W} (2024), §3, eq. 10",
    url=_URL_W,
    quote="The bending mode frequency is ν2 = (1/2π)√((2/mO)(1 + 2 mO/mC) kδ/ae²) (10) where mC is the mass of a carbon atom "
    "(Herzberg 1945). For kδ = 7.7 × 10−19 N m and ae = 116 pm (Table 1), the value of ν2 is 20.0 THz (667 cm−1).",
)
_TABLE = Source(
    cite=f"{_CITE_W} (2024), Table 1",
    url=_URL_W,
    quote="Mass of oxygen atom mO 16 mu; Mass of carbon atom mC 12 mu; … CO2 symmetric stretch force constant k 1680 N m−1; "
    "CO2 bending mode force constant kδ/ae² 57 N m−1 … 1 mu = 1.66 × 10−27 kg",
)
_STRENGTH = Source(
    cite=f"{_CITE_W} (2024), footnote 10",
    url=_URL_W,
    quote="In HITRAN notation (Šimečková et al. 2006), we would write S̃mn = (Amn/8πcν̃²mn)O(T)",
)
_HITRAN = "The HITRAN database (I. E. Gordon et al. 2022), the record of the bend’s line Q(2)"
_LINE_12 = Source(
    cite=f"{_HITRAN}, ¹²C¹⁶O₂: wavenumber, intensity, Einstein A (1.527 a second)",
    url="https://hitran.org/lbl/api?iso_ids_list=7&numin=667.3861&numax=667.3862",
    quote="21 667.386141 7.436E-20 1.527E+00.09050.123 2.34130.69-.000383 0 1 1 01 0 0 0 01 Q 2e",
)
_LINE_13 = Source(
    cite=f"{_HITRAN}, ¹³C¹⁶O₂: wavenumber, intensity, Einstein A",
    url="https://hitran.org/lbl/api?iso_ids_list=8&numin=648.4843&numax=648.4844",
    quote="22 648.484330 7.800E-22 1.362E+00.09050.123 2.34140.69-.000383 0 1 1 01 0 0 0 01 Q 2e",
)
_NIST = Source(
    cite="NIST Computational Chemistry Comparison and Benchmark Database, carbon dioxide, vibrational levels",
    url="https://cccbdb.nist.gov/exp2x.asp?casno=124389&charge=0",
    quote="1 Σg 1333 1351 1945Herzberg unperturbed value CO2 s-stretch; 2 Σu 2349 2396 1945Herzberg 665.0 1969Dav/Orv:163 "
    "CO2 a-stretch; 3 Πu 667 672 1945Herzberg 54.2 1982vibint bend",
)
_NITROGEN = Source(
    cite="Wikipedia, “Greenhouse effect”",
    url="https://en.wikipedia.org/wiki/Greenhouse_effect",
    quote="Gases with only one atom (such as argon, Ar) or with two identical atoms (such as nitrogen, N2, and oxygen, O2) are "
    "not infrared active. They are transparent to longwave radiation, and, for practical purposes, do not absorb or emit "
    "longwave radiation.",
)
_PLANCK = Source(
    cite="Wikipedia, “Einstein coefficients”, §Detailed balance",
    url="https://en.wikipedia.org/wiki/Einstein_coefficients",
    quote="From Planck's law of black-body radiation at temperature T we have for the spectral radiance … at frequency ν "
    "ρν(ν, T) = F(ν) · 1/(e^(hν/kT) − 1), where F(ν) = 2hν³/c² … Therefore, the three Einstein coefficients are interrelated by "
    "A21/B21 = F(ν) and B21/B12 = g1/g2.",
)

#: The first source's own round values, not the engine's.
_UNIT_KG = 1.66e-27
_LIGHT_CM_S = 2.99792458e10
#: hc/k, cm·K, and HITRAN's Einstein coefficient, 1/s.
_C2 = 1.438777
_A = 1.527


def _per_cm(newton_m: float, lever: float) -> float:
    """``√(k·lever/m_O)/(2πc)``, 1/cm."""
    return math.sqrt(newton_m * lever / (16 * _UNIT_KG)) / (2 * math.pi * _LIGHT_CM_S)


def _own(molecule: str, key: str) -> float:
    return next(m.wavenumber_cm for m in engine.figures(engine.Light(molecule=molecule)).modes if m.key == key)


def _setting(molecule: str = "co2", wavelength_um: float = 14.99) -> dict[str, float | str]:
    return {"molecule": molecule, "wavelength_um": wavelength_um, "celsius": 15.0}


def _shown(value: float | None) -> float:
    if value is None:
        raise ValueError("carbon dioxide has a bend")
    return value


CASES: tuple[Case, ...] = (
    Case(
        key="bend",
        unit="1/cm",
        # (1/2πc)·√(2·57·(1 + 32/12)/(16·1.66e-27)) = 666.1.
        expected=lambda: _per_cm(2 * 57, 1 + 2 * 16 / 12),
        measured=lambda: _own("co2", "bend"),
        # The force constant has two digits: a hundredth in it is half of that in the note.
        tolerance=0.005,
        sources=(_BEND, _TABLE),
        setting=_setting(),
    ),
    Case(
        key="in_step",
        unit="1/cm",
        # (1/2πc)·√(1680/(16·1.66e-27)) = 1335.2.
        expected=lambda: _per_cm(1680, 1),
        measured=lambda: _own("co2", "in_step"),
        tolerance=0.005,
        sources=(_IN_STEP, _TABLE),
        setting=_setting(wavelength_um=7.5),
    ),
    Case(
        key="carbon13",
        unit="1/cm",
        expected=lambda: 648.48433,
        # 648.02: the springs of ordinary carbon dioxide with a heavier atom between.
        measured=lambda: _own("c13o2", "bend"),
        # The page's note for carbon-12, 667, is rounded, and the springs are not quite harmonic.
        tolerance=0.002,
        sources=(_LINE_13, _BEND),
        setting=_setting("c13o2", 15.43),
    ),
    Case(
        key="gives_back",
        unit="1/s",
        expected=lambda: _A,
        # 8πc·667²·9.0e-18/2 = 1.508.
        measured=lambda: _shown(engine.figures(engine.Light()).gives_back_s),
        # Two laboratories' strengths of one band, and the hot bands counted in one of them.
        tolerance=0.05,
        sources=(_LINE_12, _STRENGTH, _NIST),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="wait",
        unit="s",
        # (e^(1.4388·667.39/288.15) − 1)/1.527 = 17.7; the stretch's one portion in thirty left out.
        expected=lambda: math.expm1(_C2 * 667.386 / 288.15) / _A,
        measured=lambda: _shown(engine.figures(engine.Light()).wait_s),
        tolerance=0.05,
        sources=(_LINE_12, _PLANCK),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="nitrogen",
        unit="",
        expected=lambda: 0.0,
        measured=lambda: engine.figures(engine.Light(molecule="n2", wavelength_um=4.29)).catch,
        tolerance=1e-12,
        sources=(_NITROGEN,),
        setting=_setting("n2", 4.29),
    ),
)
