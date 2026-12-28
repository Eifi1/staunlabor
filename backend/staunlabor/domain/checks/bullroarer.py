"""The board that roars, checked: how often two of the paper's aluminium slats turned, read off its Fig. 6, against the page's line; the
ceremonial bullroarer's 70 Hz; the level its slats made at 72 turns of the arm a minute; how many turns of the cord the air can hold,
from the greatest torque of the paper's own expression (derived); and how far a tone of 100 Hz is heard over a still field, from the
law of distance and the threshold of hearing (derived).

The two readings are ours, from the scan of the figure, to about half a turn a second. The page's line is the paper's eq. (2), which is
drawn through all of the figure's points, so single points lie off it. The width of the bullroarer the paper recorded is not given; the page
takes 60 mm, the upper end of what the paper calls typical, and the case says so. The level at 72 turns is a test of the exponent: the
page's level is tied to the 72 dB at 120 turns.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import bull_roarer as engine

_PAPER = (
    "N. H. Fletcher, A. Z. Tarnopolsky, J. C. S. Lai, “Rotational aerophones”, J. Acoust. Soc. Am. 111 (2002), 1189"
)
_URL = "https://www.phys.unsw.edu.au/music/people/publications/Fletcheretal2002a.pdf"

_FIGURE = Source(
    cite=f"{_PAPER}, Fig. 6 (its points read off by us)",
    url=_URL,
    quote="FIG. 6. Slat rotation speed f as a function of F/W for a slat of width W whirled at frequency F on a string of "
    "length 70 cm.",
)
_LINE = Source(
    cite=f"{_PAPER}, section II, eq. (2)",
    url=_URL,
    quote="An alternative analysis of the experimental data can be carried out by plotting f against F/W, as is suggested by "
    "later theory. The result, plotted in Fig. 6, gives a regression of the form f ≈ 1.6F/W − 5",
)
_DRONE = Source(
    cite=f"{_PAPER}, section II",
    url=_URL,
    quote="The generally sinusoidal waveform, with a frequency of about 70 Hz, is modulated at about 3 Hz in synchrony with the "
    "arm rotation. Because of the twofold rotation symmetry of the slat, the axial rotation speed is just half the acoustic "
    "frequency, and therefore about 35 Hz or 2100 rpm.",
)
_TYPICAL = Source(
    cite=f"{_PAPER}, section I",
    url=_URL,
    quote="It consists simply of a thin slat of wood, typically 200–400 mm long, 30–60 mm wide and 5–10 mm thick, pierced with a "
    "small hole at one end through which is passed a thin cord about 1 m long",
)
_LEVEL = Source(
    cite=f"{_PAPER}, section II",
    url=_URL,
    quote="The sound pressure level at the measuring position was 60 dB at 72 rpm and 72 dB at 120 rpm with an uncertainty of "
    "about ±1 dB in each case.",
)
_TORQUES = Source(
    cite=f"{_PAPER}, section IV, eqs. (5) and (7)",
    url=_URL,
    quote="Γ1 ≈ −αρW⁴ω², (5) […] where ρ is the density of air and α is a nondimensional constant. […] Γ3 ≈ γρW³ωV, (7) "
    "where γ is another nondimensional constant.",
)
_SPRING = Source(
    cite="Wikipedia, “Torsion spring”",
    url="https://en.wikipedia.org/wiki/Torsion_spring",
    quote="When twisted, it exerts a torque in the opposite direction, proportional to the amount […] it is twisted.",
)
_DISTANCE = Source(
    cite="Wikipedia, “Sound pressure”, §Distance",
    url="https://en.wikipedia.org/wiki/Sound_pressure",
    quote="According to the inverse proportional law, when sound level Lp1 is measured at a distance r1, the sound level Lp2 at the "
    "distance r2 is Lp2 = Lp1 + 20 log10(r1/r2) dB.",
)
_THRESHOLD = Source(
    cite="University of Surrey, IoSR Matlab Toolbox, iosr.auditory.iso226 (ISO 226:2003); 100 Hz is the eighth number of each row",
    url="https://github.com/IoSR-Surrey/MatlabToolbox/blob/master/%2Biosr/%2Bauditory/iso226.m",
    quote="params.f = [20 25 31.5 40 50 63 80 100 125 160 […] params.T_f = [78.5 68.7 59.5 51.1 44.0 37.5 31.5 26.5 22.1 17.9",
)
_POWER = Source(
    cite=f"{_PAPER}, section II, eq. (4)",
    url=_URL,
    quote="The approximate behavior of radiated sound power was thus P = const × Ω^5.4.",
)

_PAGE = engine.Roarer()
_NARROW = engine.Roarer(arm_rpm=96.0, width_mm=40.0)
_WIDE = engine.Roarer(arm_rpm=60.0, width_mm=100.0)
_SLOW = engine.Roarer(arm_rpm=72.0)
_HUNDRED = engine.Roarer(arm_rpm=99.0, width_mm=48.0)


def _held() -> float:
    """α·ρ·H·W⁴·ω·(ω₀ − ω) is greatest at ω₀/2; there it equals the torque of a cord of 2.5e-5 N·m/rad."""
    steady = 2 * math.pi * 35.0
    torque = 0.1 * 1.2 * 0.335 * 0.06**4 * (steady / 2) ** 2
    return torque / 2.5e-5 / (2 * math.pi)


def _far() -> float:
    """100 Hz, 5.4 powers of 99/120 below 72 dB at 4 m, down to 26.5 dB."""
    level = 72.0 + 54.0 * math.log10(99 / 120)
    return 4.0 * 10 ** ((level - 26.5) / 20)


def _reach() -> float:
    reach = engine.figures(_HUNDRED).reach_m
    assert reach is not None
    return reach


CASES: tuple[Case, ...] = (
    Case(
        key="narrow",
        unit="1/s",
        expected=lambda: 56.5,
        measured=lambda: engine.figures(_NARROW).turns_hz,
        # One point beside a line through twelve: 59 against 56.5.
        tolerance=0.05,
        sources=(_FIGURE, _LINE),
        setting=dict(asdict(_NARROW)),
    ),
    Case(
        key="wide",
        unit="1/s",
        expected=lambda: 11.0,
        measured=lambda: engine.figures(_WIDE).turns_hz,
        # The reading's half a turn a second.
        tolerance=0.05,
        sources=(_FIGURE, _LINE),
        setting=dict(asdict(_WIDE)),
    ),
    Case(
        key="drone",
        unit="Hz",
        expected=lambda: 70.0,
        measured=lambda: engine.figures(_PAGE).tone_hz,
        # The paper's "about".
        tolerance=0.05,
        sources=(_DRONE, _TYPICAL),
        setting=dict(asdict(_PAGE)),
    ),
    Case(
        key="softer",
        unit="dB",
        expected=lambda: 60.0,
        measured=lambda: engine.figures(_SLOW).level_db,
        # The paper's ±1 dB.
        tolerance=1 / 60,
        sources=(_LEVEL, _POWER),
        setting=dict(asdict(_SLOW)),
    ),
    Case(
        key="held",
        unit="",
        expected=_held,
        measured=lambda: engine.figures(_PAGE).hold_turns,
        tolerance=1e-9,
        sources=(_TORQUES, _SPRING),
        setting=dict(asdict(_PAGE)),
        derived=True,
    ),
    Case(
        key="far",
        unit="m",
        expected=_far,
        measured=_reach,
        tolerance=1e-9,
        sources=(_DISTANCE, _THRESHOLD, _LEVEL, _POWER),
        setting=dict(asdict(_HUNDRED)),
        derived=True,
    ),
)
