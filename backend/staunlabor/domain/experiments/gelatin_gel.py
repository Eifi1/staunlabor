"""Water that stands (the page ``jelly``): how a gram or two of gelatine turn a hundred grams of water into something
that stands on a plate, and why it runs again in the mouth.

Gelatine is collagen taken apart: long single chains. In the cold, short stretches of them wind round one another again
in threes, as in collagen, and these stretches are the knots of a net. The page follows one jelly, set in the cold for
four days and then slowly warmed.

**The helices** (:func:`wound`). Which share ``χ`` of the gelatine is wound after a hundred hours, by the temperature it
set at: M. Djabourov, J. Leblond and P. Papon, "Gelation of aqueous gelatin solutions. I", J. Phys. France 49, 319
(1988), table I for 4.7 % gelatine, and two values read off their figure 4 (5 °C and 28.2 °C); straight lines between.
On warming they melt: the peak lies on the line through their 25.5 °C (set at 10 °C) and collagen's 36 °C, its width on
the line through 9 °C and collagen's 2 °C, read off their figure 7. The melted share is an S-curve of that middle and
that width; its form (logistic) is the page's own choice.

**The net** (:func:`figures`). Part II of the same work (J. Phys. France 49, 333) found the net hangs together once 7 %
of 4.7 g in 100 g are wound: 0.33 g of helices in 100 g. Beyond it the stiffness grows as ``G = G₂·(h/h₀ − 1)^t`` with
``t = 1.82``; ``G₂`` from their 1500 dyn/cm² at 14 %. That the *grams* of helices decide, for other amounts of gelatine
too, is what later work found (C. Joly-Duhamel et al., Langmuir 18, 7158, 2002: one master curve; its abstract read).

**The mesh** ``ξ = (kT/G)^(1/3)`` (T. Baumberger, C. Caroli and D. Martina, arXiv:cond-mat/0607113). **On the plate**
(:func:`figures`): a piece five centimetres high is pressed together by its own weight by ``ρgH/6G`` of its height, half
its foot's pressure over three times its stiffness against shearing (derived; for small shares only).

**What it leaves out.** Time: a jelly goes on setting for weeks, and one warmed for hours loses more helices than
one warmed slowly past. The few helices that hold longest: gels set at 20 to 28 °C had a second peak of melting around
36 °C, and 10 to 15 % of the helices were left at 30 to 34 °C, where the step here has fewer; so a richer jelly set in
the room runs at a lower temperature here than it should. Colder than it set, more helices would form; here the coldest temperature is the one it
set at. The page's stiffness for more than a few grams runs far beyond what part II measured. How strong gelatines
differ, sugar, acid and salt, sticking to the plate, breaking, and fresh pineapple, whose enzyme cuts the chains.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from itertools import pairwise

G0 = 9.80665
BOLTZMANN = 1.380649e-23
KELVIN = 273.15
WATER_KG_M3 = 1000.0

#: Set at, °C, and the share of the gelatine wound into helices after a hundred hours.
WOUND: tuple[tuple[float, float], ...] = ((5.0, 0.615), (10.0, 0.58), (20.0, 0.445), (26.5, 0.275), (28.2, 0.19))
#: Collagen's own melting, and its peak's width; and those of a jelly set at 10 °C, °C.
COLLAGEN_C = 36.0
COLLAGEN_WIDTH_C = 2.0
COOL_C = 10.0
COOL_MELTS_C = 25.5
COOL_WIDTH_C = 9.0
#: A logistic step's slope is half its highest over 3.53 of its lengths, 2·ln(3 + √8).
HALF_WIDTHS = 2 * math.log(3 + math.sqrt(8))

#: Helices in 100 g, g, from which the net hangs together: 7 % of 4.7 g.
THRESHOLD_G = 0.07 * 4.7
#: The stiffness at twice the threshold, Pa, and the exponent.
TWICE_PA = 150.0
EXPONENT = 1.82
#: Water held fast by each gram of gelatine, g.
BOUND_G_G = 0.45
#: The piece on the plate, m high.
HEIGHT_M = 0.05
#: Losing more of its height than this it no longer counts as standing: the page's own line.
MOST_SAG = 0.3

LEAST_G = 0.2
MOST_G = 10.0
COLDEST_C = 5.0
WARMEST_SET_C = 28.0
HOTTEST_C = 45.0

#: The picture's knots at the threshold, half a knot for each of its forty chains, and the most it holds.
KNOTS_AT_THRESHOLD = 20
MOST_KNOTS = 120


@dataclass(frozen=True)
class Jelly:
    #: Gelatine in 100 g of jelly, g.
    gelatine_g: float = 2.0
    #: The temperature it set at, and the one it has now, °C.
    set_c: float = 5.0
    now_c: float = 5.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.gelatine_g) and LEAST_G <= self.gelatine_g <= MOST_G):
            raise ValueError("0.2 to 10 g of gelatine in 100 g")
        if not (math.isfinite(self.set_c) and COLDEST_C <= self.set_c <= WARMEST_SET_C):
            raise ValueError("it sets at 5 to 28 °C")
        if not (math.isfinite(self.now_c) and self.set_c <= self.now_c <= HOTTEST_C):
            raise ValueError("it has the temperature it set at, or up to 45 °C")


def wound(set_c: float) -> float:
    """``χ_s``: the share of the gelatine wound into helices after a hundred hours at ``set_c``."""
    for (cold, more), (warm, less) in pairwise(WOUND):
        if set_c <= warm:
            return more + (less - more) * (set_c - cold) / (warm - cold)
    raise ValueError("it sets at 5 to 28 °C")


def melting_c(set_c: float) -> float:
    """``T_m``: the temperature round which the helices of a jelly set at ``set_c`` melt."""
    return COLLAGEN_C - (COLLAGEN_C - set_c) * (COLLAGEN_C - COOL_MELTS_C) / (COLLAGEN_C - COOL_C)


def _step_c(set_c: float) -> float:
    """``s``: the length of the melting step, from its peak's width at half its height."""
    width = COLLAGEN_WIDTH_C + (COLLAGEN_C - set_c) * (COOL_WIDTH_C - COLLAGEN_WIDTH_C) / (COLLAGEN_C - COOL_C)
    return width / HALF_WIDTHS


def _left(set_c: float, now_c: float) -> float:
    """The share of the helices still wound at ``now_c``: one where it set."""
    middle, step = melting_c(set_c), _step_c(set_c)
    return (1 + math.exp((set_c - middle) / step)) / (1 + math.exp((now_c - middle) / step))


def _runs_c(jelly: Jelly) -> float | None:
    """The temperature at which the net falls apart on warming; None where it never held."""
    middle, step = melting_c(jelly.set_c), _step_c(jelly.set_c)
    times = jelly.gelatine_g * wound(jelly.set_c) / THRESHOLD_G
    if times <= 1:
        return None
    return middle + step * math.log(times * (1 + math.exp((jelly.set_c - middle) / step)) - 1)


@dataclass(frozen=True)
class JellyFigures:
    #: χ: the share of the gelatine wound, and h: the helices in 100 g, g.
    share: float
    helices_g: float
    #: G, Pa; naught where it is liquid.
    stiffness_pa: float
    #: ξ, nm, and the share of its height the piece on the plate loses; None where it is liquid.
    mesh_nm: float | None
    sag: float | None
    #: "liquid", "soft" (a net, but no piece that stands) or "stands".
    state: str
    #: The middle of the melting, and where the net falls apart, °C; None where it never held.
    melting_c: float
    runs_c: float | None
    #: The least gelatine that sets at this temperature, g in 100 g.
    least_g: float
    #: Of 100 g: the water held fast by the gelatine, and all the rest, g.
    bound_g: float
    free_g: float
    #: Knots in the picture.
    knots: int


def figures(jelly: Jelly) -> JellyFigures:
    """The page's numbers for one jelly."""
    share = wound(jelly.set_c) * _left(jelly.set_c, jelly.now_c)
    helices = jelly.gelatine_g * share
    times = helices / THRESHOLD_G
    stiff = TWICE_PA * max(0.0, times - 1) ** EXPONENT
    sag = WATER_KG_M3 * G0 * HEIGHT_M / (6 * stiff) if stiff > 0 else None
    bound = BOUND_G_G * jelly.gelatine_g
    return JellyFigures(
        share=share,
        helices_g=helices,
        stiffness_pa=stiff,
        mesh_nm=1e9 * (BOLTZMANN * (KELVIN + jelly.now_c) / stiff) ** (1 / 3) if stiff > 0 else None,
        sag=sag,
        state="liquid" if sag is None else "soft" if sag > MOST_SAG else "stands",
        melting_c=melting_c(jelly.set_c),
        runs_c=_runs_c(jelly),
        least_g=THRESHOLD_G / wound(jelly.set_c),
        bound_g=bound,
        free_g=100 - jelly.gelatine_g - bound,
        knots=min(MOST_KNOTS, math.floor(KNOTS_AT_THRESHOLD * times + 0.5)),
    )
