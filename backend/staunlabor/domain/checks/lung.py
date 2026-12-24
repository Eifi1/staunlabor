"""Half a tennis court in the chest, checked: the cheapest shrink factor, found by
trying, against Weibel's cube root of a half; the ends after 23 divisions, against
Weibel's table; the speed of the air in the seventeenth generation, against the
one printed beside that table; the walls of 480 million balls of the mean
alveolus's size (derived); the air in a tree whose tubes shrink by 0.85 (derived
from Sapoval's and Filoche's sum); and the Péclet number in the seventeenth
generation, against the rule by which it falls from one generation to the next.

Read on 2026-12-23: Weibel's "What makes a good lung?" (2009), whole; Ochs' and
Mauroy's abstracts at PubMed; Sapoval and Filoche 2013, Florens and others 2011,
Haut and others 2023, Schmidt and others 2022 and Saab and others 2021, as their
authors or publishers put them up; Wikipedia's "Murray's law" and "Mass diffusivity". Weibel's book of 1963
was not read: its table is taken from two papers that reprint it. Murray 1926 and
Hess 1914 were not read either.

There is no time loop: the page draws the browser port (``simulate/lung.ts``), held
to this engine by ``engine-cases.json``. The expected values are the sources'
formulas worked by hand, never the engine's closed forms.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import branching_lung as engine

_WEIBEL_CITE = "E. R. Weibel, “What makes a good lung?”, Swiss Medical Weekly 139 (2009), 375–386"
_WEIBEL_URL = "https://smw.ch/index.php/smw/article/download/994/991/1976"

_CUBE_ROOT = Source(
    cite=_WEIBEL_CITE + ", p. 380",
    url=_WEIBEL_URL,
    quote="we found, by searching for a basic construction principle, that the diameter of the airways was reduced with "
    "each generation by an approximately constant factor (fig. 10) that, on average, was equal to the cube root of ½ or "
    "0.79 [6]. It turns out that this factor corresponds to an optimised hydrodynamic condition of air flow in a "
    "branched tube system as formulated in the Hess-Murray law",
)
_MURRAY = Source(
    cite="Wikipedia, “Murray's law”, §Derivation in laminar, mass-conservative networks with non-negligible upkeep",
    url="https://en.wikipedia.org/wiki/Murray%27s_law",
    quote="That is, when using as little energy as possible, the mass flowing through the pipe must be proportional to "
    "the cube of the pipe's radius.",
)
_GENERATIONS = Source(
    cite=_WEIBEL_CITE + ", p. 381",
    url=_WEIBEL_URL,
    quote="for a human airway tree with an average of 23 generations of dichotomous branching, generations 0–14 are "
    "conducting airways",
)
_TABLE = Source(
    cite="C. Schmidt, W. Joppek, F. Trinkmann, R. Takors, G. Cattaneo, J. Port, “Investigation of tracer gas transport in a new numerical model of lung acini”, "
    "Medical & Biological Engineering & Computing 60 (2022), 2619, table 2",
    url="https://doi.org/10.1007/s11517-022-02608-x",
    quote="Important parameters of Weibel's anatomical lung model (marked with an asterisk) and the flow velocity "
    "calculated for each generation based on a volume flow in the trachea of QT = 250 ml/s. … [z* | mBr(z)* | mAlv(z)* | "
    "d(z)* | l(z)* | u(z):] 17 | 131,072 | 5 | 0.0543 [cm] | 0.14 [cm] | 0.80 [cm/s] … 23 | 8,388,608 | 17 | 0.0419 | "
    "0.05 | 0.02",
)
_OCHS = Source(
    cite="M. Ochs and others, “The number of alveoli in the human lung”, American Journal of Respiratory and Critical "
    "Care Medicine 169 (2004), 120–124, abstract",
    url="https://doi.org/10.1164/rccm.200308-1107OC",
    quote="In six adult human lungs, the mean alveolar number was 480 million (range: 274-790 million; coefficient of "
    "variation: 37%). … The mean size of a single alveolus was rather constant with 4.2 x 10(6) microm3 (range: "
    "3.3-4.8 x 10(6) microm3; coefficient of variation: 10%), irrespective of the lung size.",
)
_SURFACE = Source(
    cite=_WEIBEL_CITE + ", table 1",
    url=_WEIBEL_URL,
    quote="Total lung volume (60% TLC) 4340 ±285 ml; Alveolar surface area 130 ±12 m2",
)
_SUM = Source(
    cite="B. Sapoval, M. Filoche, “Magic trees in mammalians respiration”, Fractals 21 (2013), 1350024, §2",
    url="https://doi.org/10.1142/S0218348X13500242",
    quote="After p generations, the sizes are reduced by a factor h1 × h2 × · · · × hp−1 so that the total resistance and "
    "volume of a tree with N + 1 generations (indexed 0 to N) can be written … VN = V0 + Σ 2^p (h1 × h2 × · · · × hp)³ V0. "
    "… Although the length over diameter ratio of the intermediate bronchia are only of the order of 3 and end effects "
    "cannot be neglected, this is a reasonable approximation",
)
_TRACHEA = Source(
    cite="M. Florens, B. Sapoval, M. Filoche, “An anatomical and functional model of the human tracheobronchial tree”, "
    "Journal of Applied Physiology 110 (2011), 756–763",
    url="https://doi.org/10.1152/japplphysiol.00984.2010",
    quote="The tree starts at the trachea (generation 0), whose average diameter and length are, respectively, D0 = 1.8 "
    "cm and L0 = 12 cm in the healthy human adult, and ends in the terminal bronchioles. … At rest, an average volume "
    "of 0.5 liter of fresh air, called the tidal volume (VT), is inspired during an average inspiratory time of 2 s.",
)
_PECLET = Source(
    cite="B. Haut, C. Karamaoun, B. Mauroy, B. Sobac, “Water and heat exchanges in mammalian lungs”, Scientific Reports 13 "
    "(2023), 6636",
    url="https://pmc.ncbi.nlm.nih.gov/articles/PMC10126058/",
    quote="The Péclet number of the flow in the airway, written Pe_i, is defined as Pe_i = L_i U_i / D … Pe_i ≫ 1 means "
    "that axial convective transport dominates diffusive axial transport, while Pe_i ≪ 1 means the opposite. … keeping "
    "in mind that L_i/R_i = L_i−1/R_i−1 = β and that R_i = h R_i−1, we have: Pe_i = Pe_i−1/(2h) = Pe_1/(2h)^(i−1)",
)
_SPREAD = Source(
    cite="Wikipedia, “Mass diffusivity”, §Example values",
    url="https://en.wikipedia.org/wiki/Mass_diffusivity",
    quote="Values of diffusion coefficients (gas) … O2 (g) | Air (g) | 25 [°C] | 0.210 [cm²/s]",
)


def _cheapest_by_trying() -> float:
    """The shrink factor at which the engine's cost is least, closed in on from both sides."""
    low, high = 0.6, 1.0
    for _ in range(100):
        third = (high - low) / 3
        if engine.branch_cost(low + third) < engine.branch_cost(high - third):
            high -= third
        else:
            low += third
    return (low + high) / 2


def _tree_l(shrink: float, divisions: int) -> float:
    """The source's sum, with a windpipe longer than its daughters: 12 cm by 1.8 cm, then 3 to 1."""
    windpipe = math.pi / 4 * 1.8**2 * 12
    alike = math.pi / 4 * 1.8**2 * (3 * 1.8)
    return (windpipe + sum(2**p * shrink ** (3 * p) * alike for p in range(1, divisions + 1))) / 1000


def _peclet_17() -> float:
    """``Pe₁/(2h)¹⁶``, ``Pe₁ = l₁·u₁/D`` of the first two bronchi at 250 mL/s, with ``h`` the cube root of a half."""
    h = 0.5 ** (1 / 3)
    wide = 1.8 * h
    speed = 250 / (2 * math.pi / 4 * wide**2)
    return 3 * wide * speed / 0.21 / (2 * h) ** 16


def _setting(**values: float) -> dict[str, float | str]:
    """What "Set it up" sets: the cheapest tree at its full depth, smooth ends, a breath at rest."""
    out: dict[str, float | str] = {"shrink": engine.CHEAPEST, "depth": 23.0, "alveoli": 0.0, "flow_ml_s": 250.0}
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="cheapest",
        unit="",
        # The cube root of a half, 0.7937.
        expected=lambda: 0.5 ** (1 / 3),
        measured=_cheapest_by_trying,
        # A flat minimum: trying settles it to about 1e-8.
        tolerance=1e-6,
        sources=(_CUBE_ROOT, _MURRAY),
        setting=_setting(),
    ),
    Case(
        key="ends",
        unit="",
        expected=lambda: 8_388_608.0,
        measured=lambda: float(engine.figures(engine.Lung(depth=23)).ends),
        tolerance=1e-12,
        sources=(_GENERATIONS, _TABLE),
        setting=_setting(),
    ),
    Case(
        key="speed",
        unit="mm/s",
        # 0.80 cm/s; the column's other values show it rounded to one digit.
        expected=lambda: 8.0,
        measured=lambda: engine.figures(engine.Lung(depth=17)).table_mm_s,
        # Half a unit of that digit: 0.05 in 0.8.
        tolerance=0.0625,
        sources=(_TABLE,),
        setting=_setting(depth=17.0),
    ),
    Case(
        key="balls",
        unit="m²",
        # π·d² with d = (6·4.2e6/π)^(1/3) = 200.2 µm: 0.1259 mm² each, 60.4 m² together.
        expected=lambda: 480e6 * math.pi * ((6 * 4.2e6 / math.pi) ** (1 / 3)) ** 2 * 1e-12,
        measured=lambda: engine.figures(engine.Lung(depth=23, alveoli=True)).surface_m2,
        tolerance=1e-9,
        sources=(_OCHS, _SURFACE),
        derived=True,
        setting=_setting(alveoli=1.0),
    ),
    Case(
        key="wide",
        unit="L",
        expected=lambda: _tree_l(0.85, 23),
        measured=lambda: engine.figures(engine.Lung(shrink=0.85, depth=23)).tubes_l,
        tolerance=1e-9,
        sources=(_SUM, _TRACHEA, _SURFACE),
        derived=True,
        setting=_setting(shrink=0.85),
    ),
    Case(
        key="spreading",
        unit="",
        expected=_peclet_17,
        measured=lambda: engine.figures(engine.Lung(depth=17)).last_peclet,
        tolerance=1e-9,
        sources=(_PECLET, _SPREAD, _TRACHEA),
        setting=_setting(depth=17.0),
    ),
)
