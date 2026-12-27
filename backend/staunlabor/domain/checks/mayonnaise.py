"""Oil and water, for good, checked against a review of limited coalescence, a paper on the stiffness of dense emulsions,
five mayonnaises measured in Athens, a Lund thesis on mayonnaise and Wikipedia; and derived, the drops with too little yolk, the
most oil for one yolk and how fast the drops grow.

Read on 2026-12-25: the Lund thesis, the review, the arXiv paper and the Athens paper (Europe PMC) in full or in the parts used.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import emulsion as engine

_LUND = "E. Widerström and R. Öhman, “Mayonnaise: Quality and Catastrophic Phase Inversion”, Lund University (2017)"
_LUND_URL = "https://lup.lub.lu.se/luur/download?func=downloadFile&recordOId=8916120&fileOId=8916126"
_COAT = Source(
    cite=f"{_LUND}, section 2.2.2.2",
    url=_LUND_URL,
    quote="The surface load of egg yolk at the oil-water interface is around 1-3 mg/m2 and is dependent on both salinity and "
    "pH (Le Denmat et al., 2000).",
)
_CEILING = Source(
    cite=f"{_LUND}, section 2.2.4 (after 2.3.3)",
    url=_LUND_URL,
    quote="The highest oil content that can be used in the production of mayonnaise is 84% (Duncan, 2004). At higher "
    "concentrations the droplets are packed too tightly and the interfacial film becomes very thin and fragile.",
)
_YOLK = Source(
    cite="Wikipedia, “Yolk”, the table “Chicken egg, yolk, raw, fresh”",
    url="https://en.wikipedia.org/wiki/Yolk",
    quote="One large egg contains 17 grams of yolk.",
)
_LIMITED = Source(
    cite="V. Schmitt, M. Destribats and R. Backov, C. R. Physique 15, 761–774 (2014), with its eq. (2)",
    url="https://doi.org/10.1016/j.crhy.2014.09.010",
    quote="Since the particles are irreversibly adsorbed, the coalescence process stops as soon as the oil–water interface is "
    "sufficiently covered [17,57,58]. The resulting emulsions exhibit a drop diameter that is controlled by the mass of "
    "particles and their packing at the interface.",
)
_DENSE = Source(
    cite="F. Scheffold, F. Cardinaux and T. G. Mason, “Linear and nonlinear rheology of dense emulsions: Identifying the glass "
    "and jamming regimes”, eq. (7) and fig. 2",
    url="https://arxiv.org/abs/1305.5182",
    quote="Our result, based on the correct scaling of the excess number of contacts ∆Z, is very close (i.e. within about ±10 "
    "percent) to the latter up to densities of about φ ∼ 0.85.",
)
_ATHENS = Source(
    cite="G. Katsaros, M. Tsoukala, M. Giannoglou and P. Taoukis, Heliyon 6, e05788 (2020), section 3",
    url="https://doi.org/10.1016/j.heliyon.2020.e05788",
    quote="The G and η∗ values were modelled vs ODS [G' = 1984.1∗(ODS)−1.10 (R2 = 0.98) and η∗ = 302.6∗(ODS)−1.04 (R2 = "
    "0.98)].",
)
_SAUTER = Source(
    cite="Wikipedia, “Sauter mean diameter”",
    url="https://en.wikipedia.org/wiki/Sauter_mean_diameter",
    quote="It is defined as the diameter of a sphere that has the same volume/surface area ratio as a particle of interest.",
)

#: The droplets of the finest and the coarsest mayonnaise of the Athens paper, µm, and how its stiffness falls with them.
FINEST_UM, COARSEST_UM = 4.53, 6.85
_FALLS = 1.10


def _bowl(**values: float) -> dict[str, float | str]:
    """The page's start, and what the case changes."""
    return {"oil_ml": 150.0, "yolk_g": 17.0, "water_ml": 20.0, "whisk_um": 5.0, **values}


def _page(**values: float) -> engine.Figures:
    return engine.figures(engine.Bowl(**values))


def _eq_7(share: float, drop_um: float) -> float:
    """The arXiv paper's own formula, its a₁ = 0.25."""
    over = share - 0.64
    bracket = share ** (8 / 3) * over**0.82 + share ** (5 / 3) * over**1.82
    return 6 * 0.25 * bracket * 0.01163 / (drop_um * 1e-6 / 2)


def _merged_um(start: float, end: float, lives: float) -> float:
    """The growth counted in small steps (the midpoint rule), not by the closed formula."""
    steps = 6000
    dt, size = lives / steps, start

    def speed(d: float) -> float:
        return d * (1 - d / end) / 3

    for _ in range(steps):
        size += dt * speed(size + dt / 2 * speed(size))
    return size


#: One gram of yolk to 150 mL of oil: 6·V·Γ/m, with 0.1586 g of protein at 2 mg a square metre.
_PINCH_UM = 6 * 150e-6 * 0.002 / 0.1586 * 1e6
#: How long the growth is followed, in mean lives of a bare drop.
_LIVES = 3.0


CASES: tuple[Case, ...] = (
    Case(
        key="surface",
        unit="m²",
        expected=lambda: 100.0,
        measured=lambda: _page(oil_ml=100.0, whisk_um=6.0).surface_m2,
        tolerance=1e-9,
        sources=(_SAUTER,),
        setting=_bowl(oil_ml=100.0, whisk_um=6.0),
    ),
    Case(
        key="coat",
        unit="µm",
        expected=lambda: _PINCH_UM,
        measured=lambda: _page(yolk_g=1.0, water_ml=36.0).final_um or 0.0,
        tolerance=1e-9,
        sources=(_LIMITED, _COAT, _YOLK),
        derived=True,
        setting=_bowl(yolk_g=1.0, water_ml=36.0),
    ),
    Case(
        key="merge",
        unit="µm",
        expected=lambda: _merged_um(5.0, _PINCH_UM, _LIVES),
        measured=lambda: engine.size_um(engine.Bowl(yolk_g=1.0, water_ml=36.0), _LIVES),
        tolerance=1e-6,
        sources=(_LIMITED,),
        derived=True,
        setting=_bowl(yolk_g=1.0, water_ml=36.0),
    ),
    Case(
        key="stiff",
        unit="Pa",
        expected=lambda: _eq_7(150 / 187, 5.0),
        measured=lambda: _page().stiffness_pa or 0.0,
        # What the paper itself says the two formulas differ by.
        tolerance=0.1,
        sources=(_DENSE,),
        setting=_bowl(),
    ),
    Case(
        key="finer",
        unit="",
        expected=lambda: (COARSEST_UM / FINEST_UM) ** _FALLS,
        measured=lambda: (
            (_page(whisk_um=FINEST_UM).stiffness_pa or 0.0) / (_page(whisk_um=COARSEST_UM).stiffness_pa or 1.0)
        ),
        # The model falls as 1/d, the measured line as d to the power of −1.10.
        tolerance=0.05,
        sources=(_ATHENS,),
        setting=_bowl(whisk_um=FINEST_UM),
    ),
    Case(
        key="ceiling",
        unit="mL",
        expected=lambda: 37 * 84 / 16,
        measured=lambda: _page().most_by_water_ml,
        tolerance=1e-9,
        sources=(_CEILING, _YOLK),
        derived=True,
        setting=_bowl(oil_ml=194.0),
    ),
)
