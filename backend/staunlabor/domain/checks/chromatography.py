"""The black pen drawn apart by water, checked: the water's height after a quarter
of the paper's own time, against the square root of time; a dye held three times
as long as it rides, against English Wikipedia's ``1/(1 + k)``; molecules drawn by
lot over a hundred pieces of way, against the binomial spread of a hundred fair
tosses (derived); how well two neighbours are apart, against LibreTexts'
resolution; the same two after four times the way, against its square root of the
plates; and two bell curves at a resolution of 1.5, against its 0.13 %.

The task's references were written from memory. Read were English Wikipedia's
"Paper chromatography", "Retardation factor", "Washburn's equation", "Resolution
(chromatography)", "Binomial distribution" and "Mikhail Tsvet", German Wikipedia's
"Papierchromatographie", David Harvey's *Instrumental Analysis* at LibreTexts, two
open articles on paper devices for the water's speed, and a preprint of 2025 on
Giddings and Eyring's theory, which itself was not read (a paywall). A table of
real pen dyes' retardation factors on paper in water was not found: the page's
pens are invented, and no case claims to check them.

There is no time loop: the page draws the browser port
(``simulate/chromatography.ts``), held to this engine by ``engine-cases.json``. The
expected values are the sources' formulas worked by hand.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import paper_chromatography as engine

_LIBRE = "https://chem.libretexts.org/Bookshelves/Analytical_Chemistry/Instrumental_Analysis_(LibreTexts)/26%3A_Introduction_to_Chromatographic_Separations"
_URL_ZONE = f"{_LIBRE}/26.03%3A_Zone_Broadening_and_Column_Efficiency"
_URL_RES = f"{_LIBRE}/26.04%3A_Optimization_and_Column_Performance"
_CITE_ZONE = "D. Harvey, Instrumental Analysis (LibreTexts), 26.3, “Zone Broadening and Column Efficiency”"
_CITE_RES = "D. Harvey, Instrumental Analysis (LibreTexts), 26.4, “Optimization and Column Performance”"

_FLOW = Source(
    cite="A. Espinosa et al., “Fabrication of paper-based microfluidic devices using a 3D printer and a "
    "commercially-available wax filament”, Talanta Open 6, 100142 (2022), §2.1",
    url="https://pmc.ncbi.nlm.nih.gov/articles/PMC9454060/",
    quote="GE Healthcare Life Science (Sigma-Aldrich) Whatman chromatography paper grade 1 (1 CHR) with a thickness "
    "of 0.18 mm was used as the primary material for the manufacture of microfluidic paper-based analytical devices "
    "(μPADS). This chromatography paper’s linear flow rate (water) is 130 mm/30 min.",
)
_ROOT = Source(
    cite="B. Kalish, M. K. Tan, H. Tsutsui, “Modifying Wicking Speeds in Paper-Based Microfluidic Devices by "
    "Laser-Etching”, Micromachines 11, 773 (2020), §1",
    url="https://par.nsf.gov/servlets/purl/10199059",
    quote="Fluid flow in paper is frequently described by the Lucas–Washburn equation, which models paper as a bundle "
    "of capillary tubes, and describes the position of the liquid front L being proportional to the square root of "
    "time t … the Lucas–Washburn model works reasonably well at predicting the flow",
)
_RETARDATION = Source(
    cite="Wikipedia, “Retardation factor”, §Relationship with retention factor",
    url="https://en.wikipedia.org/wiki/Retardation_factor",
    quote="In terms of retention factor (k), retardation factor (R) is defined as follows: R = 1/(1 + k)",
)
_RF = Source(
    cite="Wikipedia, “Retardation factor”, §Planar chromatography",
    url="https://en.wikipedia.org/wiki/Retardation_factor",
    quote="RF = migration distance of substance / migration distance of solvent front",
)
_WALK = Source(
    cite=_CITE_ZONE,
    url=_URL_ZONE,
    quote="As the sample passes through the column, the individual solute particles move in and out of the stationary "
    "phase, remaining in place when in the stationary phase and moving down the column when in the mobile phase. "
    "Because some solute particles will, on average, spend more time in the mobile phase and some will, on average, "
    "spend more time in the stationary phase, the original rectangular band increases in width and takes on a "
    "Gaussian shape",
)
_PLATES = Source(
    cite=_CITE_ZONE,
    url=_URL_ZONE,
    quote="Martin and Synge divided the chromatographic column into discrete sections, which they called theoretical "
    "plates. Within each theoretical plate Martin and Synge assumed that there is an equilibrium between the solute "
    "present in the stationary phase and the solute present in the mobile phase",
)
_FOUR = Source(
    cite=_CITE_ZONE,
    url=_URL_ZONE,
    quote="For a Gaussian peak shape, the width at the baseline, w, is four times its standard deviation, τ.",
)
_BINOMIAL = Source(
    cite="Wikipedia, “Binomial distribution”, §Expected value and variance",
    url="https://en.wikipedia.org/wiki/Binomial_distribution",
    quote="The variance is: Var(X) = npq = np(1 − p).",
)
_RESOLUTION = Source(
    cite=_CITE_RES,
    url=_URL_RES,
    quote="The resolution between two chromatographic peaks, R_AB, is a quantitative measure of their separation, and "
    "is defined as R_AB = (t_r,B − t_r,A)/(0.5(w_B + w_A)) = 2Δt_r/(w_B + w_A)",
)
_PLATE_ROOT = Source(
    cite=_CITE_RES,
    url=_URL_RES,
    quote="R_AB = √N_B/4 × (t_r,B − t_r,A)/t_r,B … How can we double the number of theoretical plates? The easiest way "
    "is to double the length of the column",
)
_OVERLAP = Source(
    cite=_CITE_RES,
    url=_URL_RES,
    quote="If the areas under the two peaks are identical … then a resolution of 1.50 corresponds to an overlap of "
    "only 0.13% for the two elution profiles.",
)

#: The page's piece of way and the stroke's height, in mm.
_PIECE = 0.5
_START = 15.0
#: Twenty lots of the page's 150 molecules.
_LOTS = 20


def _minutes(way_mm: float) -> float:
    """When the water is ``way_mm`` past the stroke, by 130 mm in 30 minutes and the root of the time."""
    return 30 * ((way_mm + _START) / 130) ** 2


def _strip(pen: str, way_mm: float, stroke_mm: float = 0.0, hold: float = 1.0) -> engine.Strip:
    return engine.Strip(pen=pen, time_min=_minutes(way_mm), hold=hold, step_mm=_PIECE, stroke_mm=stroke_mm)


def _setting(pen: str, time_min: float, stroke_mm: float = 0.0, hold: float = 1.0) -> dict[str, float | str]:
    return {"pen": pen, "time_min": time_min, "hold": hold, "step_mm": _PIECE, "stroke_mm": stroke_mm}


def _lot_width_mm() -> float:
    """Four standard deviations of three thousand molecules of the red pen, drawn by lot."""
    strip = _strip("red", 50.0)
    ups = [up for lot in range(_LOTS) for up, _ in engine.drawn(strip, 0, engine.EXHIBIT_SEED + 1000 * lot)]
    mean = sum(ups) / len(ups)
    return 4 * math.sqrt(sum((up - mean) ** 2 for up in ups) / len(ups))


def _apart_by_hand(way_mm: float, first: float, second: float) -> float:
    """The source's ``2Δ/(w_A + w_B)``, each width four times ``√(n·R·(1 − R))`` pieces."""
    pieces = way_mm / _PIECE
    widths = [4 * _PIECE * math.sqrt(pieces * r * (1 - r)) for r in (first, second)]
    return 2 * (first - second) * way_mm / sum(widths)


def _of(value: float | None) -> float:
    assert value is not None
    return value


CASES: tuple[Case, ...] = (
    Case(
        key="water",
        unit="mm",
        # A quarter of the 30 minutes, half of the 130 mm.
        expected=lambda: 130 / 2,
        measured=lambda: engine.figures(engine.Strip(time_min=7.5)).front_mm,
        tolerance=1e-12,
        sources=(_ROOT, _FLOW),
        setting=_setting("black", 7.5, stroke_mm=2.0),
    ),
    Case(
        key="held",
        unit="mm",
        # k = 3: 1/(1 + 3) of 100 mm.
        expected=lambda: 100 / (1 + 3),
        measured=lambda: engine.figures(_strip("red", 100.0, hold=3.0)).spots[0].way_mm,
        tolerance=1e-12,
        sources=(_RETARDATION, _RF),
        setting=_setting("red", _minutes(100.0), hold=3.0),
    ),
    Case(
        key="tosses",
        unit="mm",
        # A hundred fair tosses: √(100 · ½ · ½) = 5 pieces of ½ mm, four times that.
        expected=lambda: 4 * 5 * _PIECE,
        measured=_lot_width_mm,
        # Three thousand molecules: their spread scatters by 1.3 %.
        tolerance=0.04,
        sources=(_WALK, _PLATES, _BINOMIAL, _FOUR),
        setting=_setting("red", _minutes(50.0)),
        derived=True,
    ),
    Case(
        key="neighbours",
        unit="",
        # 2 · 20 mm/(12.96 mm + 14.14 mm) = 1.476.
        expected=lambda: _apart_by_hand(100.0, 0.7, 0.5),
        measured=lambda: _of(engine.figures(_strip("black", 100.0)).resolution),
        tolerance=1e-9,
        sources=(_RESOLUTION, _FOUR),
        setting=_setting("black", _minutes(100.0)),
    ),
    Case(
        key="four_times",
        unit="",
        # 30 mm: 1.690; four times the way, four times the plates, twice that.
        expected=lambda: 2 * _apart_by_hand(30.0, 0.7, 0.3),
        measured=lambda: _of(engine.figures(_strip("green", 120.0)).resolution),
        tolerance=1e-9,
        sources=(_PLATE_ROOT,),
        setting=_setting("green", _minutes(120.0)),
    ),
    Case(
        key="overlap",
        unit="",
        # Two equal bell curves at 1.5: 0.13 % of each beyond the middle.
        expected=lambda: 0.0013,
        measured=lambda: _of(engine.figures(_strip("green", 24.0, stroke_mm=0.8)).astray),
        # The source gives two digits: 0.135 is within 5 %.
        tolerance=0.05,
        sources=(_OVERLAP,),
        setting=_setting("green", _minutes(24.0), stroke_mm=0.8),
    ),
)
