"""Why mountains have roots, checked: an iceberg with the densities Wikipedia gives beside
Lomonosov's explanation, nine tenths under water; Tibet's crust as a lecture in Edmonton works it out, 82 km, and as thick as the
earthquakes find it; a kilometre off the top, a sixth of a kilometre lost, as Molnar and
England reckon; the root of a mountain range twice as high as the Alps, against
Schlunegger and Kissling's 30 km (derived); the time the mantle takes, King's 12,000
years; and the Gulf of Bothnia, still rising by about 11 mm a year (derived).

The task's references were written from memory. The 89.5 % of an iceberg, the root of five
to six heights and the 150 to 200 m lost for a kilometre hold. The Alps' crust reaches
down to 50 to 60 km, but Airy's rule gives only 42.5 under their mean height: the page
says so, and what is held to be the reason. Wagner and others 2012 (a robot check at the
library) and Spada and others 2013 were not read; the depths are Michailos and others'
of 2023.

There is no time loop: the page draws the browser port (``simulate/iceberg.ts``), held to
this engine by ``engine-cases.json``. The expected values are the sources' own numbers,
never the engine's functions.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import isostasy as engine

_LOMONOSOV = Source(
    cite="Wikipedia (de), “Eisberg”",
    url="https://de.wikipedia.org/wiki/Eisberg",
    quote="Da die Dichte des Eises 0,920 Kilogramm pro Liter beträgt (Meerwasser 1,025 Kilogramm/Liter), müssen sich "
    "90 % des Volumens der Eisberge unter der Wasseroberfläche befinden.",
)
_TIBET = Source(
    cite="M. Unsworth, “325 B8. Isostacy and the structure of the Earth” (University of Alberta, 2005)",
    url="https://sites.ualberta.ca/~unsworth/UA-classes/325/B/325B8-2005.pdf",
    quote="How deep a root is needed to support a 5 km plateau, such as the Tibetan Plateau? Assume ρc = 2800 kg m-3 "
    "and ρm = 3100 kg m-3 ? You should be able to show that this gives r = 47 km and the crustal thickness = h + t + r "
    "= 82 km. … Modern seismic exploration has shown that the crustal thickness in Southern Tibet is in the range of "
    "75-85 km.",
)
_AIRY = Source(
    cite="Wikipedia, “Isostasy”, §Airy",
    url="https://en.wikipedia.org/wiki/Isostasy",
    quote="where ρm is the density of the mantle (ca. 3,300 kg m−3) and ρc is the density of the crust (ca. 2,750 kg "
    "m−3). Thus, generally: b1 ≅ 5⋅h1",
)
_MOLNAR = Source(
    cite="P. Molnar, P. England, “Late Cenozoic uplift of mountain ranges and global climate change: chicken or egg?”, "
    "Nature 346 (1990), 29",
    url="https://doi.org/10.1038/346029a0",
    quote="for each 1 km of material removed from the range, the isostatic response is a lowering of the mean "
    "elevation by only -0.17 km (Fig. 2).",
)
_ROLLBACK = Source(
    cite="F. Schlunegger, E. Kissling, “Slab rollback orogeny in the Alps and evolution of the Swiss Molasse basin”, "
    "Nat. Commun. 6 (2015), 8605",
    url="https://doi.org/10.1038/ncomms9605",
    quote="to maintain the Alpine topography at relatively moderate mean elevations of 1,000–2,500 m above sea level. "
    "… In the simplest case of Airy–Heiskanen isostasy where the local accommodation of crustal thicknesses conditions "
    "the topographic heights, the buoyancy of a ca. 30-km-thick crustal root would maintain a mountain belt twice as "
    "high as the current Alps if these forces were not balanced by a downward directed load force.",
)
_KING = Source(
    cite="S. D. King, “Mathematics of the Not-So-Solid Solid Earth”, in: Mathematics of Planet Earth (Springer, 2019), "
    "§2.2 (the author's manuscript, Virginia Tech)",
    url="https://doi.org/10.1007/978-3-030-22044-0_2",
    quote="Using reasonable values for the density of the solid Earth, ρ = 3,300 kg m−3, the acceleration due to "
    "gravity, g = 10 m s−2, and the spatial scale of the ice sheet, λ = 1,000 km, … the viscosity of the mantle to be "
    "on the order of η ∼ 10²¹ Pa-s. … the characteristic time of GIA, 4πµ/(λgρ), is approximately 12,000 years.",
)
_BOTHNIA = Source(
    cite="Wikipedia, “Post-glacial rebound”",
    url="https://en.wikipedia.org/wiki/Post-glacial_rebound",
    quote="Results of GPS data show a peak rate of about 11 mm/year in the north part of the Gulf of Bothnia",
)
_ICE_GONE = Source(
    cite="Wikipedia (de), “Isostasie”",
    url="https://de.wikipedia.org/wiki/Isostasie",
    quote="Skandinavien war in der letzten Kaltzeit noch bis vor 10.000 Jahren von einem Eispanzer bedeckt.",
)
_VISCOSITY = Source(
    cite="J. Mey and others, “Glacial isostatic uplift of the European Alps”, Nat. Commun. 7 (2016), 13382",
    url="https://doi.org/10.1038/ncomms13382",
    quote="it is lower than the viscosity estimated for an old craton (3–10 × 10²⁰ Pa s, Fennoscandia)",
)

#: What the cases set.
_LOMONOSOVS_ICE = engine.Block(50.0, 920.0, 1025.0)
_PLATEAU = engine.Block(5000.0, 2800.0, 3100.0)
_MOUNTAIN = engine.Block()
_TWICE_THE_ALPS = engine.Block(5000.0)
_KINGS_SHEET = engine.Sheet(3000.0, 3300.0, 1000.0, 1e21)
_SCANDINAVIA = engine.Sheet()


def _block(thing: str, b: engine.Block, cut_m: float = 0.0) -> dict[str, float | str]:
    """What the page's "Set it up" sets for a floating block, and what then comes off it."""
    return {"thing": thing, "height_m": b.height_m, "density": b.density, "under": b.under, "cut_m": cut_m}


def _sheet(s: engine.Sheet, years: float) -> dict[str, float | str]:
    """What it sets for the ice sheet, ``years`` after the ice has gone."""
    return {
        "thing": "sheet",
        "ice_m": s.ice_m,
        "under": s.under,
        "width_km": s.width_km,
        "viscosity": s.viscosity,
        "years": years,
    }


CASES: tuple[Case, ...] = (
    Case(
        key="nine_tenths",
        unit="%",
        # The source's 90; 920/1025 is 89.76.
        expected=lambda: 90.0,
        measured=lambda: engine.block_figures(_LOMONOSOVS_ICE).below_percent,
        # The source is rounded to whole per cents.
        tolerance=0.006,
        sources=(_LOMONOSOV,),
        setting=_block("berg", _LOMONOSOVS_ICE),
    ),
    Case(
        key="tibet",
        unit="km",
        # 5 + 30 + 5·2800/300 = 81.67, in the source 82.
        expected=lambda: 82.0,
        measured=lambda: engine.block_figures(_PLATEAU).crust_km,
        # The source is rounded to whole kilometres.
        tolerance=0.007,
        sources=(_TIBET, _AIRY),
        setting=_block("mountain", _PLATEAU),
    ),
    Case(
        key="slice",
        unit="km",
        # 1/6 of a kilometre, in the source 0.17.
        expected=lambda: 0.17,
        measured=lambda: engine.top_lower_m(_MOUNTAIN, 1000.0) / 1000,
        # The source has two figures.
        tolerance=0.03,
        sources=(_MOLNAR, _AIRY),
        setting=_block("mountain", _MOUNTAIN, 1000.0),
    ),
    Case(
        key="alps",
        unit="km",
        # The source's 30 km of root, for twice the Alps' 2500 m.
        expected=lambda: 30.0,
        measured=lambda: engine.block_figures(_TWICE_THE_ALPS).root_m / 1000,
        # "Twice as high" and "ca. 30 km" are round numbers.
        tolerance=0.2,
        sources=(_ROLLBACK, _AIRY),
        derived=True,
        setting=_block("mountain", _TWICE_THE_ALPS),
    ),
    Case(
        key="clock",
        unit="a",
        # 4π·10²¹/(3300·10·10⁶) s is 12,067 years, in the source 12,000.
        expected=lambda: 12_000.0,
        measured=lambda: engine.sheet_figures(_KINGS_SHEET, 0.0).relax_years,
        # The source takes g = 10, the page 9.81, and rounds.
        tolerance=0.03,
        sources=(_KING,),
        setting=_sheet(_KINGS_SHEET, engine.TODAY_YEARS),
    ),
    Case(
        key="bothnia",
        unit="mm/a",
        # The source's 11, measured by satellite.
        expected=lambda: 11.0,
        measured=lambda: engine.sheet_figures(_SCANDINAVIA, engine.TODAY_YEARS).rate_mm_a,
        # The viscosity is known to a factor of three, and the load's width is assumed.
        tolerance=0.3,
        sources=(_BOTHNIA, _ICE_GONE, _VISCOSITY, _KING),
        derived=True,
        setting=_sheet(_SCANDINAVIA, engine.TODAY_YEARS),
    ),
)
