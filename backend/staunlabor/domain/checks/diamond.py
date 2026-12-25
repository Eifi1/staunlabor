"""Pencil or diamond, checked: both densities out of the crystals' lengths, the weight of one sheet, diamond's bond out of its cube,
what it takes to split diamond where it splits most easily, and the bonds across a cube's face counted by hand.

The expected values are the sources' printed ones, never the engine's. Harkins' paper of 1942, on which 10.6 J/m² goes back, was not
read, only what Freitas says of it; the hold between graphite's sheets is put in as measured and therefore no case.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import carbon_forms as engine

_CARBON = "https://en.wikipedia.org/wiki/Carbon"
_DENSE = Source(
    cite="Wikipedia, “Carbon”, infobox, density near room temperature",
    url=_CARBON,
    quote="diamond: 3.515",
)
_LIGHT = Source(
    cite="Wikipedia, “Carbon”, infobox, density near room temperature",
    url=_CARBON,
    quote="graphite: 2.266",
)
_SHEET = Source(
    cite="Wikipedia, “Graphene”, §Structure",
    url="https://en.wikipedia.org/wiki/Graphene",
    quote="The (two-dimensional) density of graphene is therefore 0.0399/0.0524 = 0.762 mg per square meter.",
)
_BOND = Source(
    cite="Wikipedia, “Allotropes of carbon”, §Diamond",
    url="https://en.wikipedia.org/wiki/Allotropes_of_carbon",
    quote="The bonding occurs through sp3 hybridized orbitals to give a C-C bond length of 154 pm.",
)
_SPLIT = Source(
    cite="R. A. Freitas Jr., “Nanomedicine, Volume I: Basic Capabilities” (1999), §9.3.5.3.2, Cleavage",
    url="https://www.nanomedicine.com/NMI/9.3.5.3.2.htm",
    quote="The weakest diamond cleavage plane with the lowest areal bond density is the {111} crystal plane which has a "
    "cleavage energy of 10.6 J/m2.",
)
_CUBE = Source(
    cite="Wikipedia, “Diamond cubic”, §Mathematical structure",
    url="https://en.wikipedia.org/wiki/Diamond_cubic",
    quote="There are eight points (modulo 4) that satisfy these conditions: (0,0,0), (0,2,2), (2,0,2), (2,2,0), (3,3,3), "
    "(3,1,1), (1,3,1), (1,1,3)",
)
_EDGE = Source(
    cite="Wikipedia, “Material properties of diamond”, infobox, crystal system",
    url="https://en.wikipedia.org/wiki/Material_properties_of_diamond",
    quote="Diamond cubic (a = 3.56683 Å)",
)


def _setting(cut: str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the cut, which says the form too, the sheets as far apart as in nature."""
    return {"cut": cut, "sheets_pm": 335.0}


def _shown(cut: str) -> engine.CarbonFigures:
    return engine.figures(engine.Piece(cut))


CASES: tuple[Case, ...] = (
    Case(
        key="dense",
        unit="g/cm³",
        expected=lambda: 3.515,
        measured=lambda: _shown("face").density,
        # The source has three decimals; the cube's edge is measured to a few parts in ten thousand from stone to stone.
        tolerance=0.001,
        sources=(_DENSE,),
        setting=_setting("face"),
    ),
    Case(
        key="light",
        unit="g/cm³",
        expected=lambda: 2.266,
        measured=lambda: _shown("between").density,
        # The sheets' distance has three digits: 1 pm in 335.
        tolerance=0.004,
        sources=(_LIGHT,),
        setting=_setting("between"),
    ),
    Case(
        key="sheet",
        unit="mg/m²",
        expected=lambda: 0.762,
        # g/cm³ times pm are 10⁻³ mg/m².
        measured=lambda: _shown("between").density * engine.SHEETS_PM / 1000.0,
        # The source takes 12 for the atom's weight and rounds on the way.
        tolerance=0.002,
        sources=(_SHEET,),
        setting=_setting("between"),
    ),
    Case(
        key="bond",
        unit="pm",
        expected=lambda: 154.0,
        measured=lambda: _shown("cube").bond_pm,
        # The source rounds to a whole pm: half of one in 154.
        tolerance=0.0035,
        sources=(_BOND,),
        setting=_setting("cube"),
    ),
    Case(
        key="split",
        unit="J/m²",
        expected=lambda: 10.6,
        measured=lambda: _shown("face").energy or 0.0,
        # The same count of bonds, with an older value for what a bond is worth.
        tolerance=0.02,
        sources=(_SPLIT,),
        setting=_setting("face"),
    ),
    Case(
        key="cube",
        unit="1/nm²",
        expected=lambda: 4.0 / 0.356683**2,
        measured=lambda: _shown("cube").crossing,
        tolerance=1e-6,
        sources=(_CUBE, _EDGE),
        setting=_setting("cube"),
        derived=True,
    ),
)
