"""Why carrots are orange, checked: the main absorption peaks of phytoene, of lycopene and of
lutein as P. Gupta and others measured them in one apparatus; Kuhn's formula worked by hand for
seven double bonds; and, derived, the bare box's jump at nine of them from the textbook's levels
and how much light one centimetre of raw carrot's beta-carotene lets through.

The task's references were written from memory. Two of them hold as they are (Wikipedia's
"Conjugated system" and "Particle in a box"); "Cyanine" and "Beta-Carotene" have no series of
measured peaks, so these come from the paper above. Kuhn's V₀ is fitted to five of its peaks, phytoene's
and lycopene's among them: these two cases say how well one number does for all, not that the
theory foretold them. Lutein's is not fitted: it follows from the straight chains and
beta-carotene's rings.

There is no time loop: the page draws the browser port (``simulate/dyecolour.ts``), held to this
engine by ``engine-cases.json``; what is measured here is the engine's :func:`figures`. The
expected values are the sources' numbers and formulas worked by hand, never the engine's own.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import dye_colour as engine

_PEAKS = Source(
    cite="P. Gupta, Y. Sreelakshmi, R. Sharma, “A rapid and sensitive method for determination of carotenoids in "
    "plant tissues by high performance liquid chromatography”, Plant Methods 11, 5 (2015), table 1",
    url="https://doi.org/10.1186/s13007-015-0051-0",
    quote="λ (nm) found … 15-cis-phytoene … (277.0), 286.0, (298.0) … All-trans-phytofluene … 332.0, 348.0, 367.0 … "
    "All-trans- ζ-carotene … 380.0, 403.0, 426.0 … All-trans-neurosporene … 416.0, 440.0, 469.0 … "
    "All-trans-lycopene … 446.0, 472.0, 503.0",
)
_RINGED = Source(
    cite="P. Gupta, Y. Sreelakshmi, R. Sharma, Plant Methods 11, 5 (2015), table 1",
    url="https://doi.org/10.1186/s13007-015-0051-0",
    quote="λ (nm) found … All-trans lutein … (424.0), 445.0, 474.0 … All-trans- β-carotene … (425.0), 452.0, 479.0",
)
_COUNTS = Source(
    cite="A. J. Meléndez-Martínez, C. M. Stinco, P. Mapelli-Brahm, “Skin Carotenoids in Public Health and "
    "Nutricosmetics”, Nutrients 11, 1093 (2019), table 2",
    url="https://doi.org/10.3390/nu11051093",
    quote="Carotenoid | Colour | c.d.b. (in rings) … Lycopene | Red | 11 (0) … β-Carotene | Orange | 11 (2) … Lutein | "
    "Yellow | 10 (1) … Phytofluene | Colourless | 5 (0) … Phytoene | Colourless | 3 (0)",
)
_KUHN = Source(
    cite="H. Kuhn, “A Quantum-Mechanical Theory of Light Absorption of Organic Dyes and Similar Compounds”, "
    "J. Chem. Phys. 17, 1198 (1949), abstract",
    url="https://doi.org/10.1063/1.1747143",
    quote="In the case of polyenes and related compounds (Carotenes, …) a description by means of a free-electron gas "
    "model is no longer permissible. … the π-electrons are considered placed in a one-dimensional potential having a "
    "sine curve periodicity. The wave-length λ1 is expressed by λ1=[V0hc(1−1N)+h8mcN+1L2]−1,where V0 is the amplitude "
    "of the sine-shaped potential along the chain.",
)
_LENGTH = Source(
    cite="Lakehead University, CHEM 3451 laboratory manual, experiment 6, “Absorption Spectra of Conjugated Dyes”",
    url="https://lakeheadu.ca/sites/default/files/uploads/31/CHEM_3451_lab_manual_F2013_UV-Vis.pdf",
    quote="Kuhn assumed that L was the length of the conjugated system plus one C-C bond distance on each side … For "
    "conjugated carbon-carbon bonds the value for benzene, l=1.39 Å, is used",
)
_LEVELS = Source(
    cite="Wikipedia, “Conjugated system”, §In pigments",
    url="https://en.wikipedia.org/wiki/Conjugated_system",
    quote="In this model the lowest possible absorption energy corresponds to the energy difference between the highest "
    "occupied molecular orbital (HOMO) and the lowest unoccupied molecular orbital (LUMO). For a chain of n C=C bonds "
    "or 2n carbon atoms in the molecular ground state, there are 2n π electrons occupying n molecular orbitals",
)
_CARROT = Source(
    cite="Wikipedia, “Carrot”, table “Carrots, raw”, nutritional value per 100 g",
    url="https://en.wikipedia.org/wiki/Carrot",
    quote="Carrots, raw … Nutritional value per 100 g (3.5 oz) … beta-Carotene … 8285 μg",
)
_STRENGTH = Source(
    cite="PhotochemCAD’s beta-carotene in hexane, at S. Prahl, Oregon Medical Laser Center",
    url="https://omlc.org/spectra/PhotochemCAD/html/041.html",
    quote="These measurements were scaled to make the molar extinction coefficient match the value of 139,500cm-1/M at "
    "451.0nm (Zechmeister, 1943; Zechmeister, 1962).",
)

#: The sources' numbers and the SI's, written out again by hand, not taken from the engine.
_H = 6.62607015e-34
_C = 299_792_458.0
_E = 1.602176634e-19
_KG = 9.1093837139e-31


def _setting(bonds: int, rings: int = 0, amount: float = 1.0) -> dict[str, float | str]:
    return {"bonds": float(bonds), "rings": float(rings), "amount": amount}


def _at(bonds: int, rings: int = 0) -> engine.DyecolourFigures:
    return engine.figures(engine.Setup(bonds, rings))


def _kuhn_by_hand(electrons: int) -> float:
    """The abstract's formula, V₀ of 1.90 eV, the chain ``N + 1`` bonds of 1.39 Å long, nm."""
    long = (electrons + 1) * 1.39e-10
    gap = 1.90 * _E / (_H * _C) * (1 - 1 / electrons)
    return 1e9 / (gap + _H / (8 * _KG * _C) * (electrons + 1) / long**2)


CASES: tuple[Case, ...] = (
    Case(
        key="phytoene",
        unit="nm",
        expected=lambda: 286.0,
        measured=lambda: _at(3).wavelength_nm,
        # One fitted number for five chains leaves 9 nm at the worst of them, 2.6 % there.
        tolerance=3e-2,
        sources=(_PEAKS, _COUNTS),
        setting=_setting(3),
    ),
    Case(
        key="lycopene",
        unit="nm",
        expected=lambda: 472.0,
        measured=lambda: _at(11).wavelength_nm,
        tolerance=3e-2,
        sources=(_PEAKS, _COUNTS),
        setting=_setting(11),
    ),
    Case(
        key="lutein",
        unit="nm",
        expected=lambda: 445.0,
        measured=lambda: _at(10, 1).wavelength_nm,
        # Not fitted; held to the same 3 %.
        tolerance=3e-2,
        sources=(_RINGED, _COUNTS),
        setting=_setting(10, 1),
    ),
    Case(
        key="kuhn",
        unit="nm",
        expected=lambda: _kuhn_by_hand(14),
        measured=lambda: _at(7).wavelength_nm,
        # The same formula by another hand.
        tolerance=1e-9,
        sources=(_KUHN, _LENGTH),
        setting=_setting(7),
    ),
    Case(
        key="levels",
        unit="eV",
        # Nine levels filled with 18 electrons in 19 bonds of 0.139 nm: (100 − 81)·h²/(8mL²).
        expected=lambda: (10**2 - 9**2) * _H**2 / (8 * _KG * (19 * 1.39e-10) ** 2) / _E,
        measured=lambda: _at(9).box_ev,
        tolerance=1e-9,
        sources=(_LEVELS, _LENGTH),
        derived=True,
        setting=_setting(9),
    ),
    Case(
        key="carrot",
        unit="",
        # 8.285 mg in 0.1 L are 0.1543 mmol/L of C₄₀H₅₆ (536.888 g/mol); times 139,500 and 1 cm: 21.53.
        expected=lambda: 139_500 * (8285e-6 / 536.888) / 0.1 * 1.0,
        measured=lambda: _at(11, 2).absorbance,
        tolerance=1e-9,
        sources=(_CARROT, _STRENGTH),
        derived=True,
        setting=_setting(11, 2),
    ),
)
