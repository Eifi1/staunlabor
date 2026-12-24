"""Two liquids boiled apart (the page ``still``): the vapour over a boiling
mixture holds more of the liquid that boils more easily; caught, cooled and boiled
again it holds more still. Benzene and toluene come apart that way as far as one
likes, ethanol and water do not: at some 96 per cent the vapour is as strong as the
liquid, and no further boiling helps.

**When it boils** (:func:`boiling_c`). Each liquid presses out of the mixture with
its share of the molecules ``x``, times the vapour pressure it has alone (Antoine's
equation), times how much more eagerly it leaves than from its own kind, the
activity coefficient ``γ`` (Raoult's law as amended for real solutions). The mixture
boils where the two together reach one atmosphere, 101 325 Pa. **What rises**
(:func:`vapour_pct`): each liquid's part of that pressure.

**How eagerly** (:func:`eagerness`): van Laar's equation, with the two coefficients
for ethanol and water that English Wikipedia's "Van Laar equation" prints after
Perry's *Chemical Engineers' Handbook*, 1.6798 and 0.9227; for benzene and toluene,
which are alike, ``γ = 1`` ("Distillation", ibid.: "The idealized model is accurate
in the case of chemically similar liquids, such as benzene and toluene").

**Again and again** (:func:`figures`): the vapour becomes the next liquid, ``w → y(w)``.
That is the staircase McCabe and Thiele draw between the curve and the diagonal, for a
column that lets all its liquid run back; a perfect plate is one boiling. Shares are by
weight throughout, as :data:`MEASURED` gives them; the staircase has as many steps by
molecules.

**Beside the measurements.** The 46 pairs of liquid and vapour in :data:`MEASURED` are
Cornell and Montonna's (Ind. Eng. Chem. 25, 1331, 1933) as scipython.com prints them; the
engine stays within 2.2 percentage points of each, 0.6 on average. Where the vapour is no
stronger than the liquid they have 95.5 per cent, English Wikipedia's "Azeotrope" 95.63
per cent and 78.2 °C; the engine 96.5 per cent and 78.22 °C.

**Left out.** That a pot runs down: only the first vapour over a full pot is as strong
as reckoned here. That a real plate does less than a perfect one, and that a column whose
product is drawn off needs more of them. Any other pressure. All that is in wine beside
water and alcohol. The vapour is taken for an ideal gas. Ethanol's coefficients are given
from −57 to 80 °C and used up to 100 °C, where the second set of the same table differs by
0.2 per cent; benzene's (to 81 °C) are used up to toluene's boiling point, 111 °C.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Antoine's three coefficients of a liquid, for °C, the pressure they make at one atmosphere, its molar
#: mass in g/mol: mmHg (English Wikipedia, "Antoine equation") for the first pair, bar and kelvin
#: (NIST WebBook, after Willingham, Taylor et al. 1945; 273.15 added here) for the second.
LIQUIDS: dict[str, tuple[float, float, float, float, float]] = {
    "ethanol": (8.20417, 1642.89, 230.300, 760.0, 46.069),
    "water": (8.07131, 1730.63, 233.426, 760.0, 18.015),
    "benzene": (4.01814, 1203.835, 219.924, 1.01325, 78.114),
    "toluene": (4.07827, 1343.943, 219.377, 1.01325, 92.141),
}
#: Each pair: the liquid that boils more easily first, and van Laar's two coefficients, naught where alike.
PAIRS: dict[str, tuple[str, str, float, float]] = {
    "spirit": ("ethanol", "water", 1.6798, 0.9227),
    "alike": ("benzene", "toluene", 0.0, 0.0),
}
#: Ethanol in the boiling liquid and in the vapour over it, per cent by weight, one atmosphere:
#: Cornell and Montonna 1933, without the two ends.
MEASURED: tuple[tuple[float, float], ...] = (
    (0.76, 6.15),
    (1.27, 10.97),
    (2.02, 19.98),
    (2.27, 19.78),
    (3.01, 26.20),
    (3.50, 29.03),
    (4.96, 37.48),
    (6.15, 42.31),
    (6.86, 44.80),
    (8.48, 49.22),
    (10.08, 53.10),
    (13.60, 58.87),
    (15.09, 61.03),
    (17.16, 63.01),
    (18.99, 64.64),
    (19.38, 65.11),
    (20.96, 66.30),
    (22.69, 67.74),
    (25.30, 69.04),
    (26.92, 69.64),
    (29.89, 71.31),
    (32.90, 72.28),
    (33.23, 72.84),
    (36.56, 73.70),
    (38.08, 74.01),
    (41.17, 74.77),
    (45.07, 75.90),
    (48.84, 76.78),
    (52.86, 77.64),
    (56.94, 78.62),
    (61.24, 79.85),
    (65.57, 80.85),
    (68.52, 81.70),
    (70.89, 82.60),
    (74.77, 83.90),
    (77.99, 85.05),
    (81.51, 86.51),
    (83.96, 87.64),
    (85.99, 88.79),
    (87.97, 89.96),
    (90.06, 91.24),
    (92.77, 93.26),
    (94.20, 94.29),
    (95.50, 95.50),
    (96.27, 96.14),
    (98.07, 97.90),
)
#: How weak and how strong the liquid in the pot may be at the start, per cent by weight.
START_PCT = (0.1, 99.9)
#: How often it is boiled at most.
MOST_TIMES = 20

#: Between these every mixture here boils, °C, and the halvings that find where, to 10⁻¹¹ °C.
_COLDEST_C = 60.0
_HOTTEST_C = 120.0
_HALVINGS = 42


@dataclass(frozen=True, slots=True)
class Still:
    """What is boiled, how strong it is, and how often it has been boiled."""

    pair: str = "spirit"
    start_pct: float = 10.0
    times: int = 0

    def __post_init__(self) -> None:
        if self.pair not in PAIRS:
            raise ValueError("the pair is spirit or alike")
        if not START_PCT[0] <= self.start_pct <= START_PCT[1]:
            raise ValueError("the pot holds 0.1 to 99.9 per cent of the first liquid")
        if self.times != int(self.times) or not 0 <= self.times <= MOST_TIMES:
            raise ValueError("it is boiled a whole number of times, up to 20")


@dataclass(frozen=True, slots=True)
class StillFigures:
    #: The liquid after so many boilings, where it boils, and the vapour over it, per cent by weight.
    liquid_pct: float
    boils_c: float
    vapour_pct: float
    #: What one more boiling adds, in percentage points: below naught where the vapour is the weaker.
    gain: float
    #: What is left of the second liquid.
    other_pct: float
    #: How many times as easily the first liquid leaves as the second.
    ease: float
    #: The liquid whose vapour is no stronger than itself, and where it boils: none for the pair that is alike.
    stop_pct: float | None
    stop_c: float | None
    #: The liquid at the start and after every boiling so far.
    steps_pct: tuple[float, ...]


def _known(pair: str, pct: float) -> None:
    if pair not in PAIRS:
        raise ValueError("the pair is spirit or alike")
    if not 0 <= pct <= 100:
        raise ValueError("a share is 0 to 100 per cent")


def _of_molecules(pair: str, pct: float) -> float:
    """The first liquid's share of the molecules: ``x = (w/M₁)/(w/M₁ + (1 − w)/M₂)``."""
    first, second = (LIQUIDS[name][4] for name in PAIRS[pair][:2])
    ours, others = pct / first, (100 - pct) / second
    return ours / (ours + others)


def _alone_atm(name: str, celsius: float) -> float:
    """The vapour pressure of a liquid by itself: ``10^(A − B/(C + T))``."""
    a, b, c, atmosphere, _ = LIQUIDS[name]
    return float(10 ** (a - b / (c + celsius)) / atmosphere)


def eagerness(pair: str, pct: float) -> tuple[float, float]:
    """The activity coefficients ``γ₁`` and ``γ₂`` of a liquid ``pct`` strong, after van Laar:
    ``ln γ₁ = A₁₂·(A₂₁x₂/(A₁₂x₁ + A₂₁x₂))²``, and the other way round."""
    _known(pair, pct)
    _, _, first, second = PAIRS[pair]
    if first == 0:
        return 1.0, 1.0
    x = _of_molecules(pair, pct)
    ours, others = first * x, second * (1 - x)
    both = ours + others
    return math.exp(first * (others / both) ** 2), math.exp(second * (ours / both) ** 2)


def boiling_c(pair: str, pct: float) -> float:
    """Where ``x₁γ₁p₁(T) + x₂γ₂p₂(T)`` is one atmosphere, by halving."""
    of_first, of_second = eagerness(pair, pct)
    x = _of_molecules(pair, pct)
    first, second = PAIRS[pair][:2]
    low, high = _COLDEST_C, _HOTTEST_C
    for _ in range(_HALVINGS):
        middle = (low + high) / 2
        pressure = x * of_first * _alone_atm(first, middle) + (1 - x) * of_second * _alone_atm(second, middle)
        if pressure > 1:
            high = middle
        else:
            low = middle
    return (low + high) / 2


def ease(pair: str, pct: float) -> float:
    """How many times as easily the first liquid leaves the boiling mixture as the second, the
    relative volatility ``α = γ₁p₁/(γ₂p₂)``: above 1 the vapour is stronger than the liquid."""
    celsius = boiling_c(pair, pct)
    of_first, of_second = eagerness(pair, pct)
    first, second = PAIRS[pair][:2]
    return of_first * _alone_atm(first, celsius) / (of_second * _alone_atm(second, celsius))


def vapour_pct(pair: str, pct: float) -> float:
    """The first liquid's share of the vapour, by weight. What ``α`` does to the ratio of the
    molecules it does to the ratio of the weights: ``y/(1 − y) = α·w/(1 − w)``."""
    alpha = ease(pair, pct)
    return 100 * alpha * pct / (alpha * pct + 100 - pct)


def stop_pct(pair: str) -> float | None:
    """The azeotrope: the liquid at which ``α`` falls to 1, by halving; none where it never does."""
    if ease(pair, 100.0) >= 1:
        return None
    low, high = 0.0, 100.0
    for _ in range(_HALVINGS):
        middle = (low + high) / 2
        if ease(pair, middle) > 1:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def figures(still: Still) -> StillFigures:
    """The liquid boiled ``times`` times, each time the first vapour caught, and the next boiling."""
    steps = [still.start_pct]
    for _ in range(still.times):
        steps.append(vapour_pct(still.pair, steps[-1]))
    liquid = steps[-1]
    vapour = vapour_pct(still.pair, liquid)
    stop = stop_pct(still.pair)
    return StillFigures(
        liquid_pct=liquid,
        boils_c=boiling_c(still.pair, liquid),
        vapour_pct=vapour,
        gain=vapour - liquid,
        other_pct=100 - liquid,
        ease=ease(still.pair, liquid),
        stop_pct=stop,
        stop_c=None if stop is None else boiling_c(still.pair, stop),
        steps_pct=tuple(steps),
    )
