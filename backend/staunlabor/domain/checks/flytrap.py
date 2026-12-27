"""The trap that counts to two, checked: how far apart two touches may lie, against the reports; how near one another three must lie and
from which spacing on no number is enough, both derived from the model's three numbers; the typical leaf's shape number, from which
number on a leaf flips, and how long the quick part of the flip takes, by the paper that filmed it.

Read on 2026-12-26: Burri et al., PLoS Biology 18, e3000740 (2020); Böhm et al., Current Biology 26, 286 (2016), both on Europe PMC;
Forterre et al., Nature 433, 421 (2005), the authors' copy.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import flytrap_count as engine

_COUNTS = Source(
    cite="J. Böhm et al., 'The Venus Flytrap Dionaea muscipula Counts Prey-Induced Action Potentials to Induce Sodium Uptake', "
    "Current Biology 26, 286 (2016)",
    url="https://doi.org/10.1016/j.cub.2015.11.057",
    quote="Once two APs are elicited within 15–20 s of each other, the trap lobes close within a fraction of a second",
)
_BURRI = "J. T. Burri et al., 'A single touch can provide sufficient mechanical stimulation to trigger Venus flytrap closure', "
_MODEL = Source(
    cite=_BURRI + "PLoS Biology 18, e3000740 (2020), Materials and methods",
    url="https://doi.org/10.1371/journal.pbio.3000740",
    quote="After an AP has been triggered, a charge Q_AP = 6 μC is transmitted to the STM. … Charges in the STM again exponentially "
    "decrease (same as Eq 8) but with decay constant τ_STM = 39.71 s > τ_RP. If the charge threshold for triggering "
    "Q_STM^th = 1.67 ⋅ Q_AP is reached, trap closure is initiated",
)
_VALUES = Source(
    cite=_BURRI + "PLoS Biology 18, e3000740 (2020), Materials and methods",
    url="https://doi.org/10.1371/journal.pbio.3000740",
    quote="the parameters were selected as τ_RP = 0.64 s, τ_STM = 39.71 s, Q_RP^th = 1 μC, Q_STM^th = 10 μC, and Q_AP = 6 μC, and "
    "t_RP = 1.03 s",
)
_SNAPS = "Y. Forterre, J. M. Skotheim, J. Dumais, L. Mahadevan, 'How the Venus flytrap snaps', Nature 433, 421 (2005)"
_SNAPS_URL = "https://doi.org/10.1038/nature03185"
_TYPICAL = Source(
    cite=_SNAPS,
    url=_SNAPS_URL,
    quote="For a typical leaf α = L⁴κ²/h² ≈ (1 cm)⁴(0.1 cm⁻¹)²/(0.1 cm)² ≈ 1 ≈ α_c, suggesting that the leaves are poised at the "
    "transition between smooth closing and snapping.",
)
_CRITICAL = Source(
    cite=_SNAPS,
    url=_SNAPS_URL,
    quote="A single geometrical parameter (α) determines the nature of closure: if α ≤ α_c ≈ 0.8, the leaf closes smoothly, and if "
    "α > α_c, the leaf snaps rapidly.",
)
_PHASES = Source(
    cite=_SNAPS,
    url=_SNAPS_URL,
    quote="the snapping motion is characterized by three phases: a slow initial phase (20% of total displacement in 1/3 s), a rapid "
    "intermediate phase (60% of total displacement in 1/10 s) and finally a second slow phase (20% of total displacement in 1/3 s)",
)


def _three() -> float:
    """Three signals: 6·(1 + r + r²) = 10, solved for what is left of the charge from one touch to the next."""
    left = (math.sqrt(1 + 4 * (10 / 6 - 1)) - 1) / 2
    return -39.71 * math.log(left)


CASES: tuple[Case, ...] = (
    Case(
        key="window",
        unit="s",
        # The middle of 15 to 20 s; the model gives 39.71·ln 1.5 = 16.1.
        expected=lambda: 17.5,
        measured=lambda: engine.longest_gap_s(2),
        # From the middle to either end of what the source reports.
        tolerance=2.5 / 17.5,
        sources=(_COUNTS, _MODEL),
        setting={"by": "clock", "gap_s": 16.0, "bulge_per_m": 10.0},
    ),
    Case(
        key="three",
        unit="s",
        expected=_three,
        measured=lambda: engine.longest_gap_s(3),
        tolerance=1e-6,
        sources=(_MODEL, _VALUES),
        derived=True,
        setting={"by": "clock", "gap_s": 31.0, "bulge_per_m": 10.0},
    ),
    Case(
        key="never",
        unit="s",
        # Endlessly many: 6/(1 − r) = 10, so r = 0.4.
        expected=lambda: 39.71 * math.log(2.5),
        measured=engine.hopeless_gap_s,
        tolerance=1e-6,
        sources=(_MODEL, _VALUES),
        derived=True,
        setting={"by": "clock", "gap_s": 36.5, "bulge_per_m": 10.0},
    ),
    Case(
        key="typical",
        unit="",
        expected=lambda: 1.0,
        measured=lambda: engine.stretch(10.0),
        tolerance=1e-9,
        sources=(_TYPICAL,),
        setting={"by": "clock", "gap_s": 5.0, "bulge_per_m": 10.0},
    ),
    Case(
        key="critical",
        unit="",
        expected=lambda: 0.8,
        measured=engine.critical_alpha,
        # The source gives one digit; the page's search finds 0.80002.
        tolerance=0.01,
        sources=(_CRITICAL,),
        setting={"by": "clock", "gap_s": 5.0, "bulge_per_m": 8.9},
    ),
    Case(
        key="quick",
        unit="s",
        expected=lambda: 0.1,
        measured=lambda: engine.closing(engine.Setup()).quick_s,
        # "1/10 s" is a rounded figure, and "the quantitative values may vary".
        tolerance=0.1,
        sources=(_PHASES,),
        setting={"by": "clock", "gap_s": 5.0, "bulge_per_m": 10.0},
    ),
)
