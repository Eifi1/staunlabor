"""Two clear liquids that wait before they turn dark blue (the page ``iodineclock``): the iodine clock of iodide and
persulfate, two beakers beside each other.

**The slow reaction** makes iodine, ``S₂O₈²⁻ + 2 I⁻ → 2 SO₄²⁻ + I₂``, at the rate ``r = k·[S₂O₈²⁻]·[I⁻]``, first order in
both (A. Deoudes, *The Rate of a Chemical Reaction: A Clock Reaction*, a laboratory report published by Montgomery College,
2010; the scheme also in H. Cartwright's experiment 5.02, Oxford University, 2006). **The fast one** takes it away again,
``2 S₂O₃²⁻ + I₂ → 2 I⁻ + S₄O₆²⁻``: thiosulfate, the page's "helper". It is taken as instant. So long as there is helper no
iodine is left over, and the iodide used comes back: ``[I⁻]`` stands still and the persulfate falls as ``e^(−k·[I⁻]·t)``.
The helper is gone once half as much iodine was made as there was helper: ``t = ln(P/(P − T/2))/(k·I)`` (derived).

**After it** the iodine stays: ``dy/dt = k·(P₁ − y)·(I − 2y)``, solved in closed form (:func:`_free`). Starch shows it from
20 µmol/l on (Wikipedia, "Iodine–starch test"): that is the moment the page calls blue (:func:`_seen_after`).

**The rate constant** is the report's line through its four temperatures, ``ln k = 15.583 − 6218.4 K/T`` (283 to 313 K,
51.7 kJ/mol; Ahmed, Uddin and Jafri measured 51.39 kJ/mol in 1979). At 21 °C the page's times are 22
to 28 % longer than the report's times, each the mean of two runs, at its other three temperatures within 4 %.

**Left out**: the binding of iodine to iodide as triiodide; that salt speeds this reaction up (the report kept its amount
alike with salts that do not react); the mixing; the starch's own pace and that its blue fades in the warmth; the outer
temperatures, 5 to 10 and 40 to 45 °C, are carried on from the measured line.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The report's Arrhenius line: ``ln A`` (A in l/(mol·s)) and ``E/R``, K.
LN_A = 15.583
SLOPE_K = 6218.4
GAS_J = 8.314
ZERO_C = 273.15
#: From here on starch shows iodine, mmol/l.
SEEN = 0.020
#: The report's runs with 42.1 mmol/l iodide and 21.1 mmol/l persulfate: temperature, K, and the time to the blue, s.
MEASURED = ((283.0, 459.0), (294.0, 159.5), (303.0, 107.8), (313.0, 52.0))
#: The settings' ends: iodide and persulfate, thiosulfate, mmol/l, and the temperature, °C.
LEAST, MOST = 20.0, 60.0
MOST_HELPER = 2.5
COLDEST_C, WARMEST_C = 5.0, 45.0


@dataclass(frozen=True)
class Setup:
    """A beaker right after pouring together, mmol/l and °C: the page's start, the report's run 3."""

    iodide: float = 21.1
    persulfate: float = 42.1
    thiosulfate: float = 1.26
    celsius: float = 20.85

    def __post_init__(self) -> None:
        if not (LEAST <= self.iodide <= MOST and LEAST <= self.persulfate <= MOST):
            raise ValueError(f"iodide and persulfate are {LEAST:g} to {MOST:g} mmol/l")
        if not 0 <= self.thiosulfate <= MOST_HELPER:
            raise ValueError(f"the thiosulfate is naught to {MOST_HELPER:g} mmol/l")
        if not COLDEST_C <= self.celsius <= WARMEST_C:
            raise ValueError(f"the beaker is {COLDEST_C:g} to {WARMEST_C:g} °C warm")


#: The beaker on the left, the report's run 1: twice the iodide of the page's start.
REFERENCE = Setup(iodide=42.1)


def _k(celsius: float) -> float:
    """``k = A·e^(−E/RT)``, l/(mol·s)."""
    return math.exp(LN_A - SLOPE_K / (celsius + ZERO_C))


def _pace(setup: Setup) -> float:
    """``k`` for concentrations in mmol/l: l/(mmol·s)."""
    return _k(setup.celsius) / 1000


def _gone_s(setup: Setup) -> float:
    """When the helper is used up: ``ln(P/(P − T/2))/(k·I)``, s."""
    half = setup.thiosulfate / 2
    return math.log1p(half / (setup.persulfate - half)) / (_pace(setup) * setup.iodide)


def _free(setup: Setup, seconds: float) -> float:
    """The iodine left over so long after the helper's end, mmol/l: ``y = P₁·I·g/(1 + 2·P₁·g)`` with
    ``g = (e^(k·d·t) − 1)/d`` and ``d = 2·P₁ − I``; at ``d = 0`` its limit ``g = k·t``."""
    left = setup.persulfate - setup.thiosulfate / 2
    d = 2 * left - setup.iodide
    kt = _pace(setup) * seconds
    g = math.expm1(kt * d) / d if d else kt
    return left * setup.iodide * g / (1 + 2 * left * g)


def _seen_after(setup: Setup) -> float:
    """How long after the helper's end there is iodine enough to see, s: :func:`_free` turned round."""
    left = setup.persulfate - setup.thiosulfate / 2
    d = 2 * left - setup.iodide
    g = SEEN / (left * (setup.iodide - 2 * SEEN))
    return (math.log1p(d * g) / d if d else g) / _pace(setup)


def wait_s(setup: Setup) -> float:
    """From pouring together to the blue one can see, s."""
    return _gone_s(setup) + _seen_after(setup)


@dataclass(frozen=True)
class Moment:
    """What is in the beaker, mmol/l: ``iodine`` left over, and ``made`` all that was ever made."""

    persulfate: float
    iodide: float
    thiosulfate: float
    iodine: float
    made: float


def moment(setup: Setup, seconds: float) -> Moment:
    """The beaker so long after pouring together."""
    if not (math.isfinite(seconds) and seconds >= 0):
        raise ValueError("the time is naught or more")
    gone = _gone_s(setup)
    if seconds < gone:
        made = -setup.persulfate * math.expm1(-_pace(setup) * setup.iodide * seconds)
        return Moment(setup.persulfate - made, setup.iodide, setup.thiosulfate - 2 * made, 0.0, made)
    free = _free(setup, seconds - gone)
    made = setup.thiosulfate / 2 + free
    return Moment(setup.persulfate - made, setup.iodide - 2 * free, 0.0, free, made)


@dataclass(frozen=True)
class IodineclockFigures:
    #: k, l/(mol·s), and the activation energy, kJ/mol.
    k: float
    energy_kj: float
    #: When the helper is gone, when the blue is seen, and the time between, s.
    gone_s: float
    wait_s: float
    turn_s: float
    #: The left beaker's wait, s, and how many times as long this one waits.
    reference_s: float
    ratio: float
    #: Iodine made a second at the start, µmol/l, and made and taken away again in all, µmol/l.
    rate: float
    undone: float
    #: The persulfate used up when the helper is gone, as a share.
    used: float
    #: How many times as fast the slow reaction is 10 °C warmer.
    ten_degrees: float


def figures(setup: Setup) -> IodineclockFigures:
    """The page's numbers for one beaker, beside the left one."""
    gone, wait, reference = _gone_s(setup), wait_s(setup), wait_s(REFERENCE)
    return IodineclockFigures(
        k=_k(setup.celsius),
        energy_kj=SLOPE_K * GAS_J / 1000,
        gone_s=gone,
        wait_s=wait,
        turn_s=wait - gone,
        reference_s=reference,
        ratio=wait / reference,
        rate=1000 * _pace(setup) * setup.persulfate * setup.iodide,
        undone=1000 * setup.thiosulfate / 2,
        used=setup.thiosulfate / 2 / setup.persulfate,
        ten_degrees=_k(setup.celsius + 10) / _k(setup.celsius),
    )
