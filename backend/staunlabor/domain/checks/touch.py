"""The finger in the field, checked: the fingertip as a plate, against the worked example of
Microchip's *Capacitive Touch Sensor Design Guide* (AN2934); what a finger leaves of a crossing,
against the guide's equation 2-1 worked by hand; what a glove leaves of the contact, against a
patent's layers in series; the wire under a finger, against the range of Microchip's TB3064;
a finger beside a wire, against the centre of gravity worked out by hand (derived); and the
four crossings of two fingers' columns and rows, against TB3064's own example.

The task named Wikipedia's articles; they say what happens but give no numbers, so the figures
come from the two notes and the patent. No source gives a grid's field in closed form (the
guide says so): the Gaussian spread over the crossings is this page's assumption, and the
picofarads of the crossings are its, not a phone's.

There is no time loop: the page draws the browser port (``simulate/touch.ts``), held to this
engine by ``engine-cases.json``. The expected values are worked by hand here, with the sources'
constants written out again, never by the engine's functions.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import touchscreen as engine

_CITE_GUIDE = "Microchip Technology, Capacitive Touch Sensor Design Guide, AN2934 (DS00002934B, 2020)"
_URL_GUIDE = "https://circuits.mit.edu/_static/S25/labs/rc/touchsensor_design.pdf"
_CITE_TB = "T. O'Connor, mTouch Projected Capacitive Touch Screen Sensing Theory of Operation, Microchip TB3064 (2010)"
_URL_TB = "https://ww1.microchip.com/downloads/en/DeviceDoc/93064a.pdf"

_PLATE = Source(
    cite=f"{_CITE_GUIDE}, §1.2.1",
    url=_URL_GUIDE,
    quote="Fingertip area model: 8 mm diameter disc • Touch cover: 1 mm plastic with relative permittivity ϵr = 2 "
    "• The vacuum permittivity ϵ0 is given as 8.85 × 10−12 F/m → The resulting capacitance is calculated as: … = 0.89pF",
)
_EQUATION = Source(
    cite=f"{_CITE_GUIDE}, §2.1, equation 2-1",
    url=_URL_GUIDE,
    quote="To model touch effects in the circuit, the sensor capacitance Cxy is replaced with an equivalent overall "
    "capacitance formed by two capacitors in series each of value 2Cxy. … The touch capacitance Ct forms a ground "
    "return path via Ch - human body model (HBM) capacitance - and Cg (ground-to-earth capacitance), which reduces the "
    "amount of charge transferred from X to Y, causing an apparent decrease in the X–Y capacitance. … where Cf is the "
    "series combination of Ct, Ch and Cg.",
)
_NOT_SIMPLE = Source(
    cite=f"{_CITE_GUIDE}, §2.2.1",
    url=_URL_GUIDE,
    quote="Unlike for self-capacitance measurements, there is no simple way to approximate the expected touch "
    "capacitance for a given mutual sensor layout. The parallel plate approximation is not applicable",
)
_GLOVE = Source(
    cite="Touch sensor device and electronic apparatus, US patent 8,766,948 B2 (Google Patents)",
    url="https://patents.google.com/patent/US8766948B2/en",
    quote="Since the glove and the cover glass are present between the finger tip and the transparent conductive "
    "layer, the capacitance is the serially-connected capacitances stored in the glove and the cover glass.",
)
_STRONG = Source(
    cite=f"{_CITE_TB}, table 1",
    url=_URL_TB,
    quote="Strong Electrode Touch 0.5 to 1.0 pF; Weak Electrode Touch 0.05 pF … The Strong Electrode Touch capacitance "
    "is the change in capacitance from a touch directly over an electrode. The Weak Electrode Touch capacitance is the "
    "change in capacitance from a touch next to an electrode.",
)
_FINER = Source(
    cite=f"{_CITE_TB}, §Resolution",
    url=_URL_TB,
    quote="if the electrodes are spaced 5 mm apart on the sensor, then the course touch resolution is 5 mm. … The touch "
    "resolution can be greatly improved from the course sensor's electrode pitch by more finely interpolating touch "
    "positions between adjacent electrodes.",
)
_FOUR = Source(
    cite=f"{_CITE_TB}, §Dual Touch Example",
    url=_URL_TB,
    quote="Identify the touched X electrodes as X02 and X05 … Identify the touched Y electrodes as Y03 and Y07 … "
    "Identify two peaks from the four mutual measurements, in order to correlate the four touched electrodes (X02, X05, "
    "Y03, and Y07) into two unique (X,Y) touch locations",
)

#: The sources' and the page's numbers, written out again.
_EPS0 = 8.85e-12
_AREA = math.pi * 4e-3**2
#: Body and phone, 100 pF each, in series.
_EARTH = 50.0
#: The fingertip behind 1 mm of glass (ε = 4), pF.
_BARE = 8.8541878128 * 4 * math.pi * 16 / 1 * 1e-3
#: The Gaussian that falls to a tenth over 5 mm, summed over wires 5 mm apart: the wire's share under the finger.
_TOP = math.sqrt(2 * math.log(10) / (2 * math.pi))
#: The finger's place between two wires in the case ``between``, mm: 1 mm beside the wire at 22.5.
_BESIDE = 23.5


def _taken(over_x: float, over_y: float) -> float:
    """What a finger takes from a crossing of 1 pF, pF, by the guide's equation and the bridge's star."""
    here = _BARE * over_x * over_y
    cf = here * _EARTH / (here + _EARTH)
    bridge = _BARE * over_x / 2 * _BARE * over_y / 2 / (_BARE + _EARTH)
    return 1 - 4 / (4 + cf) - bridge


def _centre() -> float:
    """The centre of gravity of nine crossings round 22.5 mm, a finger 1 mm to the right of it."""
    across = [_TOP * 10 ** (-(((x - _BESIDE) / 5) ** 2)) for x in (17.5, 22.5, 27.5)]
    down = [_TOP * 0.1, _TOP, _TOP * 0.1]
    columns = [sum(_taken(a, b) for b in down) for a in across]
    return sum(c * x for c, x in zip(columns, (17.5, 22.5, 27.5), strict=True)) / sum(columns)


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: one bare finger on a crossing, no drop, no noise."""
    out: dict[str, float | str] = {
        "cover_mm": 1.0,
        "glove_mm": 0.0,
        "pitch_mm": 5.0,
        "noise_ff": 0.0,
        "threshold_pct": 50.0,
        "read": "crossings",
        "fingers": 1.0,
        "x1": 22.5,
        "y1": 22.5,
        "drop": "off",
    }
    out.update(values)
    return out


_QUIET = engine.Setup(noise_ff=0.0)
_LINES = engine.Setup(noise_ff=0.0, read="lines")
_ON = ((22.5, 22.5),)
#: TB3064's two touches on this grid: columns 2 and 5, rows 3 and 7 (5 mm apart, the first at 2.5 mm).
_TWO = ((7.5, 32.5), (22.5, 12.5))

CASES: tuple[Case, ...] = (
    Case(
        key="plate",
        unit="pF",
        # 8.85e-12 · 2 · π·(4 mm)²/1 mm = 0.89 pF; 2 mm of glass (ε = 4) are 1 mm of the example's plastic (ε = 2).
        expected=lambda: 1e12 * _EPS0 * 2 * _AREA / 1e-3,
        measured=lambda: engine.figures(engine.Setup(cover_mm=2.0, noise_ff=0.0), _ON).contact_pf,
        # The source rounds ε₀ to 8.85: 0.05 %.
        tolerance=1e-3,
        sources=(_PLATE,),
        setting=_setting(cover_mm=2.0),
    ),
    Case(
        key="crossing",
        unit="fF",
        # Ct = 1.780 · 0.7329 = 1.305 pF, Cf = 1.272 pF, 1 − 4/5.272 = 0.2412, less a bridge of 0.0112 pF: 230 fF.
        expected=lambda: 1000 * _taken(_TOP, _TOP),
        measured=lambda: max(map(max, engine.figures(_QUIET, _ON).crossings_ff)),
        # The same formula by another hand.
        tolerance=1e-9,
        sources=(_EQUATION, _NOT_SIMPLE),
        setting=_setting(),
    ),
    Case(
        key="glove",
        unit="",
        # 1 mm of glass (ε = 4) counts 0.25, 1 mm of glove (ε = 2) 0.5: 0.25/0.75, a third.
        expected=lambda: 1 / 3,
        measured=lambda: (
            engine.figures(engine.Setup(glove_mm=1.0, noise_ff=0.0), _ON).contact_pf
            / engine.figures(_QUIET, _ON).contact_pf
        ),
        tolerance=1e-9,
        sources=(_GLOVE,),
        setting=_setting(glove_mm=1.0),
    ),
    Case(
        key="wire",
        unit="pF",
        # The middle of the source's range, 0.75 pF; the model's wire under the finger gains 0.751 pF.
        expected=lambda: 0.75,
        measured=lambda: max(engine.figures(_LINES, _ON).column_ff) / 1000,
        # The range itself: 0.5 to 1.0 pF is 0.75 pF give or take a third.
        tolerance=1 / 3,
        sources=(_STRONG,),
        setting=_setting(read="lines"),
    ),
    Case(
        key="between",
        unit="mm",
        # Three columns' readings weigh 17.5, 22.5 and 27.5 mm: 23.42 mm for a finger at 23.5 mm.
        expected=_centre,
        measured=lambda: engine.figures(_QUIET, ((_BESIDE, 22.5),)).touches[0].x_mm,
        tolerance=1e-9,
        sources=(_FINER, _EQUATION),
        derived=True,
        setting=_setting(x1=_BESIDE),
    ),
    Case(
        key="ghosts",
        unit="",
        # Two columns times two rows.
        expected=lambda: 4.0,
        measured=lambda: float(len(engine.figures(_LINES, _TWO).touches)),
        tolerance=0.0,
        sources=(_FOUR,),
        setting=_setting(read="lines", fingers=2.0, x1=7.5, y1=32.5, x2=22.5, y2=12.5),
    ),
)
