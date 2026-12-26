"""Why cells are small, checked: the time a way takes by the mean squared displacement; the pressure in a ball's middle by
Gerard's formula of 1931; the core without oxygen against a value printed by Grimes and others; the widest ball against the use
measured on single cells, a second experiment (derived); the widest thread (derived); and the fed share of a football as its
surface times a skin (derived).

Read on 2026-12-26: Wikipedia's "Mean squared displacement"; Gerard 1931 as the Internet Archive's scan; Grimes and others,
both papers of 2014, at Europe PMC, their formulas as the articles' MathML (the first paper's stand there as pictures, the
second repeats them as text).

The expected values are the sources' formulas worked by hand, never the engine's code; the numbers of the page's cell are
written out again here.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import cell_diffusion as engine

_MSD = Source(
    cite="Wikipedia, “Mean squared displacement”, §Derivation for n dimensions",
    url="https://en.wikipedia.org/wiki/Mean_squared_displacement",
    quote="Hence, the final result of mean squared displacement in n-dimensional Brownian motion is: MSD = 2nDt.",
)
_GERARD = Source(
    cite="R. W. Gerard, “Oxygen diffusion into cells”, Biol. Bull. 60, 245 (1931), p. 246, equation (2): C₀ = A·r₀²/(6D)",
    url="https://archive.org/details/biostor-6972",
    quote="at the surface, r = r₀, the critical concentration of oxygen needed to just insure a supply at the center",
)
_SPHEROID = Source(
    cite="D. R. Grimes, C. Kelly, K. Bloch, M. Partridge, “A method for estimating the oxygen consumption rate in "
    "multicellular tumour spheroids”, J. R. Soc. Interface 11, 20131124 (2014), §2",
    url="https://doi.org/10.1098/rsif.2013.1124",
    quote="There must also be a certain spheroid size where the partial pressure of oxygen just reaches zero at the "
    "centre, which is the greatest radius the spheroid can obtain and still be entirely viable.",
)
_SINGLE = Source(
    cite="D. R. Grimes, C. Kelly, K. Bloch, M. Partridge, J. R. Soc. Interface 11, 20131124 (2014), §6",
    url="https://doi.org/10.1098/rsif.2013.1124",
    quote="each cell consumes 1.25 × 10−18 m3 of oxygen every second. … individual DLD1 cells were suspended and their "
    "area were measured under a microscope. This yielded a mean value for suspended cell radius of 6.97 ± 0.68 μm",
)
_TABLE = Source(
    cite="D. R. Grimes, A. G. Fletcher, M. Partridge, “Oxygen consumption dynamics in steady-state tumour models”, "
    "R. Soc. Open Sci. 1, 140080 (2014), table 1: a = 2.5×10⁻⁷, ro = 750, rn = 487",
    url="https://doi.org/10.1098/rsos.140080",
    quote="Comparison of anoxic radii (rn and rn∗) and average difference in oxygen partial pressure (Δ¯p) for constant "
    "and hyperbolic consumption rate models in spherical geometry.",
)

#: Written out again: oxygen's diffusion, m²/s; the measured use, m³/(kg·s); mmHg·kg/m³; mmHg outside.
_D, _USE, _HENRY, _OUTSIDE = 2.0e-9, 7.29e-7, 3.0318e7, 100.0
#: How long the oxygen in the cell lasts, s.
_STOCK = _OUTSIDE / (_USE * _HENRY)


def _single_cells_um() -> float:
    """``2·sqrt(6·D·p₀/(Ω·a))`` with ``a`` from single cells: 1.25·10⁻¹⁸ m³/s over the mass of a ball of 6.97 µm radius."""
    use = 1.25e-18 / (4 / 3 * math.pi * 6.97e-6**3 * 1000)
    return 2e6 * math.sqrt(6 * _D * _OUTSIDE / (_HENRY * use))


def _setting(cell: engine.Cell) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {
        "shape": cell.shape,
        "diameter_um": cell.diameter_um,
        "use": cell.use,
        "outside_mmhg": cell.outside_mmhg,
    }


_PAGE = engine.Cell()
_FIFTH = engine.Cell(diameter_um=200.0)
_HUNGRY = engine.Cell(diameter_um=1500.0, use=2.5 / 7.29)
_LIMIT = engine.Cell(diameter_um=466.0)
_THREAD = engine.Cell(shape="thread", diameter_um=380.5)
_FOOTBALL = engine.Cell(diameter_um=220_000.0)


CASES: tuple[Case, ...] = (
    Case(
        key="way",
        unit="ms",
        # (7 µm)² over 6·2·10⁻⁹ m²/s: 4.08 ms.
        expected=lambda: 1000 * 7e-6**2 / (2 * 3 * _D),
        measured=lambda: 1000 * engine.figures(_PAGE).way_s,
        tolerance=1e-9,
        sources=(_MSD,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="middle",
        unit="mmHg",
        # 0.1 mm deep the use takes 18.4 mmHg.
        expected=lambda: _OUTSIDE - _USE * _HENRY * 1e-4**2 / (6 * _D),
        measured=lambda: engine.figures(_FIFTH).middle_mmhg,
        tolerance=1e-9,
        sources=(_GERARD,),
        setting=_setting(_FIFTH),
    ),
    Case(
        key="core",
        unit="µm",
        expected=lambda: 487.0,
        measured=lambda: _HUNGRY.diameter_um / 2 - engine.figures(_HUNGRY).rim_um,
        # Printed to the micrometre, by the look of it cut and not rounded: 487.7 here.
        tolerance=1 / 487,
        sources=(_TABLE,),
        setting=_setting(_HUNGRY),
    ),
    Case(
        key="limit",
        unit="µm",
        expected=_single_cells_um,
        measured=lambda: engine.figures(_LIMIT).widest_um,
        # The single cells' radius is known to 9.8 %; its third power goes into the use, whose root into the width: 14.6 %.
        tolerance=0.15,
        sources=(_SINGLE, _SPHEROID),
        derived=True,
        setting=_setting(_LIMIT),
    ),
    Case(
        key="thread",
        unit="µm",
        # Two directions instead of three: 2·sqrt(4·D·τ) = 380.5 µm.
        expected=lambda: 2e6 * math.sqrt(2 * 2 * _D * _STOCK),
        measured=lambda: engine.figures(_THREAD).widest_um,
        tolerance=1e-9,
        sources=(_MSD, _GERARD),
        derived=True,
        setting=_setting(_THREAD),
    ),
    Case(
        key="skin",
        unit="%",
        # 27.3 m² of surface for each m³, times a skin of 134.5 µm.
        expected=lambda: 100 * (3 / 0.11) * math.sqrt(2 * _D * _STOCK),
        measured=lambda: 100 * engine.figures(_FOOTBALL).fed,
        # The skin taken as flat: the ball's bend changes it by its share of the radius, a thousandth.
        tolerance=2e-3,
        sources=(_MSD, _SPHEROID),
        derived=True,
        setting=_setting(_FOOTBALL),
    ),
)
