"""The transistor, checked: the voltage the fully opened 2N7000 loses, against its data
sheet's typical value; the current once the channel is pinched off, against the square
law; the lamp's working point, against the channel summed piece by piece; the pair's
output, against the two currents set equal; what is left 0.2 V below the threshold,
against the least swing of 60 mV; and the energy of one switching up and down.

K is taken from the data sheet's transconductance and threshold; its on-voltage was not
used for that, so the first case holds the law to the part. The expected values are the
sources' formulas worked by hand, by sums and halving, never the engine's closed forms.
"""

from __future__ import annotations

import math
from collections.abc import Callable

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import transistor_switch as engine

_URL_MOS = "https://en.wikipedia.org/wiki/MOSFET"
_SHEET = "https://www.onsemi.com/pdf/datasheet/nds7002a-d.pdf"
_CITE_SHEET = "onsemi, 2N7000, 2N7002, NDS7002A, data sheet NDS7002A/D, rev. 11 (March 2025)"
_MIT = "https://ocw.mit.edu/courses/6-012-microelectronic-devices-and-circuits-fall-2005/"

_ON = Source(
    cite=f"{_CITE_SHEET}, “On characteristics”, p. 3",
    url=_SHEET,
    quote="VDS(on) Drain−Source On−Voltage … VGS = 4.5 V, ID = 75 mA [2N7000] − 0.14 0.4 [Min Typ Max, V]",
)
_GM = Source(
    cite=f"{_CITE_SHEET}, “On characteristics”, pp. 2–3",
    url=_SHEET,
    quote="VGS(th) Gate Threshold Voltage VDS = VGS, ID = 1 mA 2N7000 0.8 2.1 3 V … "
    "gFS Forward Transconductance VDS = 10 V, ID = 200 mA 2N7000 100 320 − mS",
)
_CISS = Source(
    cite=f"{_CITE_SHEET}, “Dynamic characteristics”, p. 3",
    url=_SHEET,
    quote="Ciss Input Capacitance VDS = 25 V, VGS = 0 V, f = 1.0 MHz All − 20 50 pF",
)
_SQUARE = Source(
    cite="Wikipedia, “MOSFET”, §Saturation or active mode",
    url=_URL_MOS,
    quote="The drain current is now weakly dependent upon drain voltage and controlled primarily by the gate-source "
    "voltage, and modeled approximately as: I_D = (μn Cox/2)(W/L)[V_GS − V_th]²[1 + λV_DS].",
)
_LINEAR = Source(
    cite="Wikipedia, “MOSFET”, §Triode mode or linear region",
    url=_URL_MOS,
    quote="The MOSFET operates like a resistor, controlled by the gate voltage relative to both the source and drain "
    "voltages. The current from drain to source is modeled as: I_D = μn Cox (W/L)((V_GS − V_th)V_DS − V_DS²/2)",
)
_CHANNEL = Source(
    cite="MIT OpenCourseWare, 6.012 Microelectronic Devices and Circuits, fall 2005, lecture 9, slides 11–12",
    url=f"{_MIT}5c5960f14ae37d0a65478c4f3f628d98_lec9.pdf",
    quote="Simple linear first-order differential equation with one unknown, the channel voltage Vc(y). … Solve by "
    "separating variables: ID dy = W µnCox (VGS − Vc − VT) dVc",
)
_PAIR = Source(
    cite="MIT OpenCourseWare, 6.012 Microelectronic Devices and Circuits, fall 2009, lecture 15, slides 5 and 8",
    url="https://ocw.mit.edu/courses/6-012-microelectronic-devices-and-circuits-fall-2009/"
    "585bb75af34ebaad61ffa16a3b972718_MIT6_012F09_lec15.pdf",
    quote="Transistor operating condition in each region: … II saturation linear … NOTE: We design CMOS inverters to "
    "have Kn = Kp and VTn = -VTp to obtain the optimum symmetrical characteristic.",
)
_POWER = Source(
    cite="MIT OpenCourseWare, 6.012 Microelectronic Devices and Circuits, fall 2009, lecture 15, slide 1",
    url=_PAIR.url,
    quote="Power: Pave, static + Pave, dynamic (= IONVDD/2 + f CLVDD²)",
)
_SWING = Source(
    cite="Wikipedia, “Subthreshold slope”",
    url="https://en.wikipedia.org/wiki/Subthreshold_slope",
    quote="S_s-th,min = ln(10) kT/q (known as thermionic limit) and 60 mV/dec at room temperature (300 K). … "
    "A dec (decade) corresponds to a 10 times increase of the drain current ID.",
)

#: The data sheet's typical values, written out again by hand.
_VT = 2.1
_K = 0.32**2 / (2 * 0.2)


def _halved(excess: Callable[[float], float], low: float, high: float) -> float:
    """Where ``excess``, below naught at ``low``, passes it."""
    for _ in range(200):
        middle = (low + high) / 2
        if excess(middle) < 0:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def _summed(over: float, drain: float, pieces: int = 200) -> float:
    """``I = K·∫(V_GS − V_T − V) dV`` by the middle of each piece, exact for a straight line."""
    step = drain / pieces
    return _K * step * math.fsum(over - (i + 0.5) * step for i in range(pieces))


def _lamp(over: float, supply: float, ohm: float) -> float:
    """The drain's voltage where the channel's current is the lamp's."""
    drain = _halved(lambda v: _summed(over, v) - (supply - v) / ohm, 0.0, over)
    return (supply - drain) / ohm


def _output(in_v: float, supply: float = 5.0) -> float:
    """Below half the supply: the lower pinched off, the upper linear, their currents equal."""
    through = _K / 2 * (in_v - _VT) ** 2
    over = supply - in_v - _VT
    return supply - _halved(lambda v: _summed(over, v) - through, 0.0, over)


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's lamp and supply, and what the case changes."""
    out: dict[str, float | str] = {"kind": "one", "gate_v": 5.0, "supply_v": 5.0, "load_ohm": 50.0}
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="open",
        unit="V",
        # The sheet's typical 0.14 V at 75 mA; the page's lamp lets 75 mA through at 3.9 V.
        expected=lambda: 0.14,
        measured=lambda: engine.figures(engine.Setup(gate_v=4.5, supply_v=3.9)).drain_v,
        # The law leaves out the resistance of the leads: 10 % too little, and single parts stray more.
        tolerance=0.15,
        sources=(_ON, _GM),
        setting=_setting(gate_v=4.5, supply_v=3.9),
    ),
    Case(
        key="pinched",
        unit="A",
        # 0.256/2 · (2.5 − 2.1)² = 20.5 mA; λ is naught in this model.
        expected=lambda: _K / 2 * (2.5 - _VT) ** 2,
        measured=lambda: engine.figures(engine.Setup(gate_v=2.5)).current_a,
        tolerance=1e-9,
        sources=(_SQUARE, _GM),
        setting=_setting(gate_v=2.5),
    ),
    Case(
        key="lamp",
        unit="A",
        # The channel summed in 200 pieces and the lamp's (5 V − V)/50 Ω made equal by halving: 97.3 mA.
        expected=lambda: _lamp(5 - _VT, 5.0, 50.0),
        measured=lambda: engine.figures(engine.Setup(gate_v=5.0)).current_a,
        tolerance=1e-9,
        sources=(_CHANNEL, _LINEAR),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="pair",
        unit="V",
        # At 2.3 V: the lower's 5.1 mA through the upper, 0.6 V over its threshold: 4.97 V.
        expected=lambda: _output(2.3),
        measured=lambda: engine.pair(2.3).out_v,
        tolerance=1e-9,
        sources=(_PAIR, _LINEAR, _SQUARE),
        derived=True,
        setting=_setting(kind="pair", gate_v=2.3),
    ),
    Case(
        key="seep",
        unit="",
        # 10^(−200 mV / 59.5 mV) = 1/2289.
        expected=lambda: 10 ** (-0.2 / (math.log(10) * 1.380649e-23 * 300 / 1.602176634e-19)),
        measured=lambda: engine.figures(engine.Setup(gate_v=1.9)).left or 0.0,
        # k/q is rounded to ten digits in the engine.
        tolerance=1e-8,
        sources=(_SWING,),
        setting=_setting(gate_v=1.9),
    ),
    Case(
        key="energy",
        unit="J",
        # 40 pF · (5 V)² = 1 nJ: the two gates of a next pair filled and emptied once.
        expected=lambda: 40e-12 * 5.0**2,
        measured=lambda: engine.pair(0.0).energy_j,
        tolerance=1e-9,
        sources=(_POWER, _CISS),
        setting=_setting(kind="pair", gate_v=0.0),
    ),
)
