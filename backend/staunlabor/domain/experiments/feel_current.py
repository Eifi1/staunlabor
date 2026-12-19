"""Feeling a current: two fingertips on two metal contacts, a knob that raises
the voltage, a meter that shows the current; from which current one feels it,
and how much voltage that takes with dry or with wet fingers.

What is felt is the current through the skin under the contact, not the
voltage: "the initial perception of current flow will arise from stimulation
of cutaneous receptors immediately under the electrodes, since this is the
region of greatest current density" (H. S. Turner, *Human responses to
electricity: a literature review*, NASA-CR-128422, 1972, the review every
threshold below is read from). The voltage it takes is set by the skin.

**The circuit** (:func:`resistance_ohm`, :func:`current_ma`). Between the two
contacts the body is the inside and two skins in series: "the very low
(approximately 300 Ω) internal body resistance plus the 2 skin contact
resistances" (R. M. Fish & L. A. Geddes, *Eplasty* 9:e44, 2009). A fingertip's
contact is Ralph H. Lee's "wire touched by finger", 40 kΩ to 1 MΩ dry and
4 kΩ to 15 kΩ wet (Lee 1971, as T. R. Kuphaldt's *Lessons in Electric
Circuits*, vol. I, ch. 3, gives them). Who lays the fingers on is unknown, and
so is their skin: at the knob's voltage ``U`` the current lies between
``U/(R_i + 2·R_max)`` and ``U/(R_i + 2·R_min)``, Ohm's law. Lee's figures are
held constant over the knob's range.

**The thresholds** (:data:`THRESHOLDS`). Alternating current: Thompson's 70
adults, 60 Hz, the tip of the forefinger tapping a metal surface, the other
hand in salt water (Turner, Table 5): the 28 women from 0.20 to 0.40 mA, 0.27
on average; the 42 men from 0.20 to 0.80 mA, 0.40. IEC TS 60479-1 (2005) takes
its 50/60 Hz values as holding from 15 to 100 Hz, so they stand for the page's
50 Hz. Direct current: Carter and Coulter, the balls of the thumb and the
forefinger each on 1 cm² of brass, dry (Turner, Table 1): the means of six
age groups, 0.157 to 0.360 mA, the 59 subjects' 0.306 mA weighted by the
groups' sizes (the review's "Average" 0.291 is the six means' plain mean,
0.2917); no person's own threshold is given, and the women not apart.

**The voltage it takes** (:func:`volts_to_feel`). The first of a group may
feel it where its lowest threshold flows through the least resistance,
``U = I_min·(R_i + 2·R_min)``; every one of them does once its highest
threshold flows through the most, ``U = I_max·(R_i + 2·R_max)``. Each person of
the group feels it somewhere between.

**The standard's lines** (EMF-Portal's account of IEC TS 60479-1 (2005), AC
15 to 100 Hz): up to 0.5 mA "not or nearly not perceived independent of the
duration of current flow"; the let-go threshold "in the range of 5 mA at
duration of current flow of more than 6 seconds". The knob stops at 25 V, the
touch voltage the same page gives as the limit for children ("25 V AC or 60 V
DC").

**Beyond the knob**, for the page's text: one person's two dry fingertips,
22 N on some 250 mm², 50 Hz (Biegelmeier, as German Wikipedia's
"Körperwiderstand" gives them), 67.3 kΩ at 25 V down to 3.8 kΩ at 200 V,
between the table's voltages interpolated in ``ln Z`` (derived); and
Thompson's larger contacts, a pinch, a grip round a rod, a hand in salt
water. Dalziel and Mansfield's whole hand (115 men, salt-wet: DC 5.2 mA,
60 Hz 1.072 mA) and how the threshold rises with the frequency (Carter and
Coulter, 100 Hz to 48 kHz) the page tells in words only.

**What it leaves out.** How the skin gives way as the voltage rises (Lee's
figures are held over the knob's 25 V, where Biegelmeier's table begins); the
skin's capacitance at the entry and the exit, through which alternating
current also passes (German Wikipedia's "Körperwiderstand"): the page takes
one resistance for both currents; how hard and how long the
finger presses, and the sweat a current brings out; age, but for the direct
current's groups; the museum's own circuit, whose limits are not published.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from itertools import pairwise

#: The knob's end, volts: EMF-Portal's limit for children's touch voltage.
KNOB_V = 25.0
#: The body's inside between the contacts (Fish & Geddes).
INSIDE_OHM = 300.0
#: Lee's "wire touched by finger": one contact, its least and its most, ohms.
TIP_OHM: dict[str, tuple[float, float]] = {
    "dry": (40_000.0, 1_000_000.0),
    "wet": (4_000.0, 15_000.0),
}
SKINS = ("dry", "wet")
KINDS = ("ac", "dc")
#: The standard's lines for AC 15 to 100 Hz, mA: hardly perceived up to, and
#: the let-go threshold for a flow of more than 6 s; for alternating current only.
IEC_LINES_MA: tuple[float, float] = (0.5, 5.0)


@dataclass(frozen=True)
class Group:
    """People measured together: their lowest, mean and highest threshold, mA, and how many."""

    key: str
    low_ma: float
    mean_ma: float
    high_ma: float
    count: int


#: Thompson (Turner, Table 5), 60 Hz, by how the right hand touched: women, men.
THOMPSON: dict[str, tuple[Group, Group]] = {
    "tap": (Group("women", 0.20, 0.27, 0.40, 28), Group("men", 0.20, 0.40, 0.80, 42)),
    "pinch": (Group("women", 0.20, 0.59, 1.20, 28), Group("men", 0.25, 0.87, 2.40, 42)),
    "grip": (Group("women", 0.50, 0.84, 1.40, 28), Group("men", 0.28, 1.19, 3.00, 42)),
    "immersion": (Group("women", 0.80, 0.88, 1.80, 28), Group("men", 0.44, 1.39, 3.00, 42)),
}

#: Carter and Coulter (Turner, Table 1), DC, thumb and forefinger on 1 cm²:
#: the age groups, their subjects, mean threshold (mA) and mean resistance (kΩ).
CARTER_DC: tuple[tuple[str, int, float, float], ...] = (
    ("17-24", 13, 0.252, 72.720),
    ("25-35", 21, 0.304, 116.660),
    ("36-45", 11, 0.360, 111.360),
    ("46-55", 8, 0.346, 105.710),
    ("56-65", 4, 0.331, 92.500),
    ("66-75", 2, 0.157, 110.000),
)

#: Biegelmeier's two dry fingertips, 50 Hz, 22 N on some 250 mm²: volts, ohms.
FINGERTIPS: tuple[tuple[float, float], ...] = (
    (25.0, 67_300.0),
    (50.0, 44_900.0),
    (75.0, 24_800.0),
    (100.0, 10_900.0),
    (125.0, 8_000.0),
    (150.0, 5_200.0),
    (175.0, 4_300.0),
    (200.0, 3_800.0),
)


def _skin(skin: str) -> None:
    if skin not in SKINS:
        raise ValueError("the fingers are dry or wet")


def _kind(kind: str) -> None:
    if kind not in KINDS:
        raise ValueError("the current is alternating (ac) or direct (dc)")


def _volts(volts: float) -> None:
    if not (math.isfinite(volts) and 0 <= volts <= KNOB_V):
        raise ValueError(f"the knob gives naught to {KNOB_V:g} V")


@dataclass(frozen=True)
class Touch:
    #: U: the knob's voltage.
    volts: float = 0.0
    #: The fingers: dry or wet.
    skin: str = "dry"
    #: The current: alternating at 50 Hz, or direct.
    kind: str = "ac"

    def __post_init__(self) -> None:
        _volts(self.volts)
        _skin(self.skin)
        _kind(self.kind)


def pooled_ma(groups: tuple[Group, ...]) -> float:
    """``Σ n·Ī / Σ n``: the groups' mean threshold, each weighted by its people."""
    if not groups or any(g.count <= 0 for g in groups):
        raise ValueError("a mean needs groups with people in them")
    return sum(g.count * g.mean_ma for g in groups) / sum(g.count for g in groups)


def _carter_groups() -> Group:
    """Carter and Coulter's DC as one group: the age groups' least and greatest
    mean, and the 59's mean weighted by the groups' sizes (derived)."""
    means = [m for _, _, m, _ in CARTER_DC]
    count = sum(n for _, n, _, _ in CARTER_DC)
    mean = sum(n * m for _, n, m, _ in CARTER_DC) / count
    return Group("ages", min(means), mean, max(means), count)


#: The fingertip's thresholds the page draws: AC Thompson's tap, DC Carter and Coulter.
THRESHOLDS: dict[str, tuple[Group, ...]] = {"ac": THOMPSON["tap"], "dc": (_carter_groups(),)}


def resistance_ohm(skin: str) -> tuple[float, float]:
    """``R_i + 2·R_min`` and ``R_i + 2·R_max``: the least and the most between two fingertips."""
    _skin(skin)
    low, high = TIP_OHM[skin]
    return INSIDE_OHM + 2 * low, INSIDE_OHM + 2 * high


def current_ma(volts: float, skin: str) -> tuple[float, float]:
    """``U/(R_i + 2·R_max)`` to ``U/(R_i + 2·R_min)``: the current at the knob's voltage, mA."""
    _volts(volts)
    least, most = resistance_ohm(skin)
    return 1000 * volts / most, 1000 * volts / least


def volts_to_feel(threshold_ma: float, resistance: float) -> float:
    """``U = I·R``: the voltage that drives ``threshold_ma`` through ``resistance`` ohms."""
    if not (math.isfinite(threshold_ma) and threshold_ma > 0 and math.isfinite(resistance) and resistance > 0):
        raise ValueError("a threshold and a resistance are more than naught")
    return threshold_ma / 1000 * resistance


def fingertips_ohm(volts: float) -> float:
    """Biegelmeier's two dry fingertips at ``volts``: the table's value, and
    between its voltages ``ln Z`` straight in ``U`` (derived)."""
    lowest, highest = FINGERTIPS[0][0], FINGERTIPS[-1][0]
    if not (math.isfinite(volts) and lowest <= volts <= highest):
        raise ValueError(f"the table runs from {lowest:g} to {highest:g} V")
    for (u0, z0), (u1, z1) in pairwise(FINGERTIPS):
        # A table voltage gives the table's own value, not one rounded through exp and ln.
        if volts == u0:
            return z0
        if volts < u1:
            share = (volts - u0) / (u1 - u0)
            return math.exp(math.log(z0) + share * (math.log(z1) - math.log(z0)))
    return FINGERTIPS[-1][1]


@dataclass(frozen=True)
class GroupFigures:
    #: Who, and their lowest, mean and highest threshold, mA.
    key: str
    low_ma: float
    mean_ma: float
    high_ma: float
    #: The voltage where the first of them may feel it, and where every one does.
    first_v: float
    all_v: float
    #: At the knob's voltage: "none" feels it yet, "some" may, or "all" do.
    state: str


def group_figures(group: Group, skin: str, volts: float) -> GroupFigures:
    """Where ``group`` feels a current through two fingertips of ``skin``."""
    least, most = resistance_ohm(skin)
    first = volts_to_feel(group.low_ma, least)
    every = volts_to_feel(group.high_ma, most)
    state = "all" if volts >= every else "some" if volts >= first else "none"
    return GroupFigures(group.key, group.low_ma, group.mean_ma, group.high_ma, first, every, state)


@dataclass(frozen=True)
class FeelFigures:
    #: U and the band of currents it drives, mA.
    volts: float
    low_ma: float
    high_ma: float
    #: Each group's thresholds and voltages, and all of them together's mean threshold.
    groups: tuple[GroupFigures, ...]
    pooled_ma: float


def figures(t: Touch) -> FeelFigures:
    """The page's numbers for ``t``: the current's band and who feels it. The
    standard's lines (:data:`IEC_LINES_MA`) hold for alternating current only;
    the page draws none for direct current."""
    low, high = current_ma(t.volts, t.skin)
    return FeelFigures(
        volts=t.volts,
        low_ma=low,
        high_ma=high,
        groups=tuple(group_figures(g, t.skin, t.volts) for g in THRESHOLDS[t.kind]),
        pooled_ma=pooled_ma(THRESHOLDS[t.kind]),
    )
