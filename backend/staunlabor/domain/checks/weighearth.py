"""Weighing the Earth, checked: how far the lead drew Cavendish's arm aside, against his own readings of September 1797
(experiments 6 to 8); how many times its weight is more than the lead's pull, against his 1 : 8 739 000 D; what the far lead
ball takes away, against his 0.9983; the wire's stiffness from the swing, against Wikipedia's torsion pendulum; the Earth's
density, against the accepted 5.514 g/cm3; and a steady draught, which must drop out of the two readings (derived).

Cavendish's paper was read from the scan of the Philosophical Transactions, its table from the page's image. His "time of
vibration" is half a swing: he sets it against the pendulum of 39.14 inches that beats seconds.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import cavendish_balance as engine

_PAPER = "https://doi.org/10.1098/rstl.1798.0022"
_CITE = "H. Cavendish, “Experiments to determine the Density of the Earth”, Phil. Trans. R. Soc. 88, 469 (1798)"
_CAVENDISH = "https://en.wikipedia.org/wiki/Cavendish_experiment"

_TABLE = Source(
    cite=f"{_CITE}, table on p. 520",
    url=_PAPER,
    quote="6: m. to −, 3,03, corr. 2,9; − to +, 5,9, corr. 5,71 … 7: m. to −, 3,15, corr. 3,03; − to +, 6,1, corr. 5,9 "
    "… 8: m. to −, 3,13, corr. 3,00; − to +, 5,72, corr. 5,54 … Time vib. 7,4 by mean. Do. corr. 6,57",
)
_SCALE = Source(
    cite=f"{_CITE}, p. 509",
    url=_PAPER,
    quote="But the ivory scale at the end of the arm is 38,3 inches from the centre of motion, and each division is 1/20 "
    "of an inch",
)
_SECONDS = Source(
    cite=f"{_CITE}, p. 509",
    url=_PAPER,
    quote="The distance of the centres of the two balls from each other is 73,3 inches, and therefore the distance of each "
    "from the centre of motion is 36,65, and the length of a pendulum vibrating seconds, in this climate, is 39,14",
)
_SHARE = Source(
    cite=f"{_CITE}, p. 511",
    url=_PAPER,
    quote="if the mean density of the earth is to that of water as D to 1, the attraction of the weight on the ball is "
    "1/(8739000 D) of the weight of that ball",
)
_BAILY = Source(
    cite="Wikipedia, “Cavendish experiment”, §The experiment",
    url=_CAVENDISH,
    quote="Cavendish found that the Earth's density was 5.448±0.033 times that of water (although due to a simple "
    "arithmetic error, found in 1821 by Francis Baily, the erroneous value 5.480±0.038 appears in his paper). The current "
    "accepted value is 5.514 g/cm³.",
)
_FAR = Source(
    cite=f"{_CITE}, p. 515",
    url=_PAPER,
    quote="therefore the effect of the attraction of the weight on both balls, is to that of its attraction on the nearest "
    "ball :: ,9983 : 1",
)
_TORSION = Source(
    cite="Wikipedia, “Torsion spring”, §Torsional harmonic oscillators",
    url="https://en.wikipedia.org/wiki/Torsion_spring",
    quote="If the damping is low, this can be obtained by measuring the natural resonant frequency of the balance, since "
    "the moment of inertia of the balance can usually be calculated from its geometry, so: κ = (2πf_n)² I",
)
_INERTIA = Source(
    cite="Wikipedia, “Cavendish experiment”, §Derivation of G and the Earth's mass",
    url=_CAVENDISH,
    quote="Treating them as point masses, each at L/2 from the axis, gives: I = m(L/2)² + m(L/2)² = 2m(L/2)² = mL²/2",
)
_DENSITY = Source(
    cite="Wikipedia, “Cavendish experiment”, §Derivation of G and the Earth's mass",
    url=_CAVENDISH,
    quote="ρ_earth = M_earth/(4/3 π R_earth³) = 3g/(4π R_earth G)",
)
_HALF = Source(
    cite=f"{_CITE}, p. 470",
    url=_PAPER,
    quote="the weights were to be removed to the other side of the case, so as to draw the arm the contrary way, and the "
    "position of the arm was to be again determined; and, consequently, half the difference of these positions would shew "
    "how much the arm was drawn aside by the attraction of the weights",
)

#: His lead weight, 2 439 000 grains, and 8.85 inches to the middle of the case.
_HIS = {"lead_kg": 2_439_000 * 6.479891e-5, "gap_cm": 8.85 * 2.54}
_WIRE_MIN = 13.9
_BALANCE = engine.Balance(**_HIS, swing_min=_WIRE_MIN)
_PAGE = engine.Balance()
_DRAUGHT = 30.0


def _aside_mm() -> float:
    """Half the mean way between the two near positions, 5.9, 6.1 and 5.72 divisions, as a way of the ball."""
    return (5.9 + 6.1 + 5.72) / 3 / 2 * 25.4 / 20 * 36.65 / 38.3


def _stiffness() -> float:
    """``kappa = (2 pi/T)^2 m L^2/2`` with 11 262 grains, 73.3 inches and 13.9 minutes, in millionths of N m."""
    return (2 * math.pi / (_WIRE_MIN * 60)) ** 2 * 11_262 * 6.479891e-5 * (73.3 * 0.0254) ** 2 / 2 * 1e6


def _drawn_with_draught() -> float:
    balance = engine.Balance(push_nn=_DRAUGHT)
    seen = engine.weigh(balance, engine.rest_mm(balance, -1), engine.rest_mm(balance, 1))
    return seen.density_g_cm3 if seen else math.nan


def _setting(balance: engine.Balance) -> dict[str, float | str]:
    return {
        "lead_kg": balance.lead_kg,
        "gap_cm": balance.gap_cm,
        "swing_min": balance.swing_min,
        "push_nn": balance.push_nn,
    }


CASES: tuple[Case, ...] = (
    Case(
        key="aside",
        unit="mm",
        # 5.907 divisions between the two sides, half of it 2.953, a division 1.215 mm at the ball: 3.59 mm.
        expected=_aside_mm,
        measured=lambda: engine.rest_mm(_BALANCE, 1) or math.nan,
        # The arm, the rods and the weights' place, left out here, take 3.7 %; his readings spread by 3 % to either side.
        tolerance=0.08,
        sources=(_TABLE, _SCALE, _SECONDS),
        setting=_setting(_BALANCE),
    ),
    Case(
        key="share",
        unit="",
        # 8.739 million times his density, 5.448: 47.6 million.
        expected=lambda: 8.739 * 5.448,
        measured=lambda: engine.figures(_BALANCE).weight_millions,
        # His weights stood a little beside the balls (2.2 % less pull), and his density is 1 % below today's.
        tolerance=0.03,
        sources=(_SHARE, _BAILY),
        setting=_setting(_BALANCE),
    ),
    Case(
        key="far",
        unit="",
        expected=lambda: 1 - 0.9983,
        measured=lambda: engine.figures(_BALANCE).far_share,
        # His figure has two digits: 0.0017.
        tolerance=0.03,
        sources=(_FAR,),
        setting=_setting(_BALANCE),
    ),
    Case(
        key="wire",
        unit="µN·m/rad",
        expected=_stiffness,
        measured=lambda: engine.figures(_PAGE).wire_unm_rad,
        tolerance=1e-9,
        sources=(_TORSION, _INERTIA),
        setting=_setting(_PAGE),
    ),
    Case(
        key="density",
        unit="g/cm³",
        expected=lambda: 5.514,
        measured=lambda: engine.figures(_PAGE).earth.density_g_cm3,
        # The Earth taken as a ball that does not turn, with standard gravity: 0.15 % off.
        tolerance=0.003,
        sources=(_BAILY, _DENSITY),
        setting=_setting(_PAGE),
    ),
    Case(
        key="draught",
        unit="g/cm³",
        # Half the difference of the two places does not know the draught: the density of the air at rest.
        expected=lambda: 3 * 9.80665 / (4 * math.pi * 6.371e6 * 6.6743e-11) / 1000,
        measured=_drawn_with_draught,
        # Two places of rest found by halving, to the last bits.
        tolerance=1e-9,
        sources=(_HALF, _DENSITY),
        derived=True,
        setting=_setting(engine.Balance(push_nn=_DRAUGHT)),
    ),
)
