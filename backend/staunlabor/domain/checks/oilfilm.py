"""How thin is thin, checked: the height of Rayleigh's film of olive oil by his own
division; Franklin's teaspoon over half an acre as the Royal Society of Chemistry
reckons it; the patch of a school's drop from the room Langmuir found an oleic acid
molecule to take; a mole's molecules from Bayreuth's example, molecules as cubes; the
same with Langmuir's shape against Avogadro's number (derived); and what a diameter a
tenth too wide makes of it (derived).

The task's references were written from memory. Franklin's letter was read in the
Royal Society of Chemistry's extracts (the archive's own page answered an empty one),
Rayleigh's paper in his collected papers (archive.org), Langmuir's in the scan at
Zenodo, its Table I off the picture, since the text layer garbles it.

There is no time loop: the page draws the browser port (``simulate/oilfilm.ts``), held
to this engine by ``engine-cases.json``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import oil_monolayer as engine

_URL_RAYLEIGH = "https://archive.org/details/scientificpapers03rayliala"
_URL_RSC = "https://edu.rsc.org/download?ac=11854"
_URL_LANGMUIR = "https://zenodo.org/records/1429064"
_CITE_LANGMUIR = (
    "I. Langmuir, The Constitution and Fundamental Properties of Solids and Liquids. II. Liquids, "
    "J. Am. Chem. Soc. 39 (1917) 1848"
)

_RAYLEIGH = Source(
    cite="Lord Rayleigh, Measurements of the amount of oil necessary in order to check the motions of camphor upon "
    "water, Proc. R. Soc. 47 (1890) 364, in Scientific Papers III, no. 168",
    url=_URL_RAYLEIGH,
    quote="Here 0·81 milligram of oil was found to be very nearly enough to stop the movements. The volume of oil in "
    "cubic centimetres is deduced by dividing 0·00081 by the sp. gr., viz., 0·9. The surface over which this volume of "
    "oil is spread is ¼π × 84² square centimetres; so that the thickness of the oil film … is … 1·63 micro-millimetres.",
)
_FRANKLIN = Source(
    cite="B. Franklin, Phil. Trans. R. Soc. 64 (1774) 445, as the Royal Society of Chemistry quotes it (In Search of "
    "more Solutions, 9: Franklin's teaspoon of oil)",
    url=_URL_RSC,
    quote="the oil, though not more than a teaspoonful, produced an instant calm over a space several yards square, "
    "which spread amazingly, and extending itself gradually till it reached the leeside, making all that quarter of "
    "the pond, perhaps half an acre, as smooth as a looking-glass.",
)
_TEASPOON = Source(
    cite="Royal Society of Chemistry, In Search of more Solutions, 9: Franklin's teaspoon of oil, teacher's guide",
    url=_URL_RSC,
    quote="Half an acre = 2420 yd² … One teaspoonful, say 2 cm³ … Hence the thickness of the film when one teaspoonful "
    "covers one half acre is: (2 x 10–6)/(2420 x 0.9144²) = 9.9 x 10–10 m",
)
_ROOM = Source(
    cite=f"{_CITE_LANGMUIR}, p. 1868",
    url=_URL_LANGMUIR,
    quote="Each oleic acid molecule covers a surface of 46 × 10⁻¹⁶ sq. cm. whereas the saturated acids only cover about "
    "half as great a surface.",
)
_SHAPE = Source(
    cite=f"{_CITE_LANGMUIR}, Table I and p. 1866",
    url=_URL_LANGMUIR,
    quote="Oleic acid … C17H33COOH … 46 × 10⁻¹⁶ … 6.8 × 10⁻⁸ … 11.2 × 10⁻⁸ … each molecule in the surface film "
    "occupies a volume represented by a square prism with its axis vertical.",
)
_CUBES = Source(
    cite="Universität Bayreuth, Didaktik der Chemie, Avogadro-Konstante und Methoden zu ihrer Bestimmung, §2.1.3",
    url="https://daten.didaktikchemie.uni-bayreuth.de/umat/avogadro/Avogadro.docx",
    quote="V eines Tropfens Ölsäure-Lösung (0,05%) = 0,02 cm³ (entspricht 10⁻⁵ cm³ reine Ölsäure), r(Kreis) = 6,5 cm … "
    "Dicke des Films: d = V/A = … 7,53·10⁻⁸ cm … V_Molekül = d³ … N_A = V_mol/V_Molekül = … 7,4·10²³ 1/mol",
)

#: The sources' numbers, written out again by hand; oleic acid's molar mass and density as Wikipedia has them.
_AVOGADRO = 6.02214076e23
_OLEIC_CM3_MOL = 282.468 / 0.895
#: One drop of the school experiment, 10 nL, and the width of its patch.
_DROP_NL = 10.0
_PATCH_M = engine.patch_m("dish", _DROP_NL)
_LANGMUIR_K = 11.2 / 6.8


def _setting(place: str, oil: float, read_m: float, slender: float = 1.0) -> dict[str, float | str]:
    return {"place": place, "oil_nl": oil, "read_m": read_m, "error": 0.05, "slender": slender}


def _shown(place: str, oil: float, read_m: float, slender: float = 1.0) -> engine.OilFigures:
    return engine.figures(engine.Reading(place, oil, read_m, 0.05, slender))


def _patch_by_hand_cm() -> float:
    """The drop's molecules, counted with Avogadro's number, times 46 Å² each, as a circle."""
    molecules = 1e-5 / _OLEIC_CM3_MOL * _AVOGADRO
    return math.sqrt(4 * molecules * 46e-16 / math.pi)


CASES: tuple[Case, ...] = (
    Case(
        key="rayleigh",
        unit="nm",
        expected=lambda: 1.63,
        measured=lambda: _shown("tub", 900.0, 0.84).film_nm,
        # 1.624: his own numbers round to 1.62.
        tolerance=0.005,
        sources=(_RAYLEIGH,),
        setting=_setting("tub", 900.0, 0.84),
    ),
    Case(
        key="franklin",
        unit="nm",
        expected=lambda: 2e-6 / (2420 * 0.9144**2) * 1e9,
        # The page's ruler reads whole metres: half an acre is a circle of 50.76 m.
        measured=lambda: _shown("pond", 2e6, 51.0).film_nm,
        tolerance=0.012,
        sources=(_TEASPOON, _FRANKLIN),
        setting=_setting("pond", 2e6, 51.0),
    ),
    Case(
        key="room",
        unit="cm",
        expected=_patch_by_hand_cm,
        measured=lambda: _shown("dish", _DROP_NL, 0.107).patch_m * 100,
        # Langmuir's height and room are rounded, his density and Avogadro's number a little other.
        tolerance=0.012,
        sources=(_ROOM,),
        setting=_setting("dish", _DROP_NL, 0.107),
    ),
    Case(
        key="cubes",
        unit="10²³/mol",
        expected=lambda: 7.4,
        measured=lambda: _shown("dish", _DROP_NL, 0.13).mole / 1e23,
        tolerance=0.005,
        sources=(_CUBES,),
        setting=_setting("dish", _DROP_NL, 0.13),
    ),
    Case(
        key="shape",
        unit="10²³/mol",
        expected=lambda: _AVOGADRO / 1e23,
        measured=lambda: _shown("dish", _DROP_NL, _PATCH_M, _LANGMUIR_K).mole / 1e23,
        # Langmuir's shape was worked out with Avogadro's number: this asks whether the page's steps lead back.
        tolerance=0.015,
        sources=(_SHAPE,),
        derived=True,
        setting=_setting("dish", _DROP_NL, _PATCH_M, _LANGMUIR_K),
    ),
    Case(
        key="sixth",
        unit="",
        # The film's height falls by 1.1², and the molecules in a mole grow by that three times over.
        expected=lambda: 1.1**6,
        measured=lambda: _shown("dish", _DROP_NL, 1.1 * _PATCH_M).mole / _shown("dish", _DROP_NL, _PATCH_M).mole,
        tolerance=1e-9,
        sources=(_CUBES,),
        derived=True,
        setting=_setting("dish", _DROP_NL, 1.1 * _PATCH_M),
    ),
)
