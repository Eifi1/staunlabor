"""A voice breaks a glass, checked: the glass's own note against the 650 Hz Skeldon, Nadeau and Adams reckon for a wall of 1 mm and
a rim of 3 cm; the width of the resonance against their linewidth ``f/Q``; how long it rings against their 1.5 s; the swing at
105 dB against the one at 125 dB, by what a decibel is (derived); the stress of the bent rim against the curvature of the bent
curve itself (derived); and what a scratched rim bears against Wiederhorn's toughness and the edge crack (derived).

How loud a glass needs it is the one number the engine takes from a measurement (125 dB for 2 mm), so no case checks it; the same
paper's 0.25 mm at about 120 dB, noted while the swing was still growing, is told in ``docs/experiments.md`` and on the page.
"""

from __future__ import annotations

import math
from dataclasses import replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import shattering_glass as engine

_CITE = (
    "K. D. Skeldon, V. J. Nadeau, C. Adams, “The resonant excitation of a wineglass using positive feedback with optical "
    "sensing”, American Journal of Physics 66, 851 (1998)"
)
_URL = "https://doi.org/10.1119/1.19031"

_NOTE = Source(
    cite=f"{_CITE}, Fig. 5 and Eq. (8)",
    url=_URL,
    quote="Vibration spectrum for a wineglass with a = 1 mm and R = 3 cm showing the n = 2, n = 3, n = 4, and n = 5 modes of "
    "vibration. The n = 2 frequency from French's energy analysis is plotted (650 Hz) …",
)
_WIDTH = Source(
    cite=f"{_CITE}, Eq. (10)",
    url=_URL,
    quote="The linewidth of the response curve Δf is related to the Q for a particular mode via Δf = f_r/Q, where f_r is the "
    "resonant frequency of the mode. … This has to be compared with typical linewidths of around only 0.25 Hz for this mode",
)
_RING = Source(
    cite=f"{_CITE}, §III C",
    url=_URL,
    quote="the actual Q value for the glass in Fig. 8 is closer to 3000. … τ is the amplitude decay constant for the glass; "
    "τ = 1.5 s for the glass used here.",
)
_LOUD = Source(
    cite=f"{_CITE}, §I and note 7",
    url=_URL,
    quote="we have found that thin-walled glasses shatter typically when SPL = 125 dB at the glass … Recall that each additional "
    "10 dB of sound pressure level is equivalent to a tenfold increase in acoustic power flux",
)
_WEAKEST = Source(
    cite=f"{_CITE}, §III E",
    url=_URL,
    quote="Some could be made to resonate with a maximum peak to peak rim displacement of almost 1 cm while others would shatter "
    "when the rim deformed by not much more than 2 mm.",
)
_VOICE = Source(
    cite="K. Schrock, “Fact or Fiction?: An Opera Singer's Piercing Voice Can Shatter Glass”, Scientific American (2007)",
    url="https://www.scientificamerican.com/article/fact-or-fiction-opera-singer-can-shatter-glass/",
    quote="Vendera's glass-breaking wail registered at 105 decibels—almost as loud as a jackhammer.",
)
_TOUGH = Source(
    cite="S. M. Wiederhorn, “Strength of Glass – A Fracture Mechanics Approach”, NBSIR 74-485, National Bureau of Standards (1974)",
    url="https://nvlpubs.nist.gov/nistpubs/Legacy/IR/nbsir74-485.pdf",
    quote="soda lime silicate glass (K_IC = 0.75 MN/m^(3/2))",
)
_EDGE = Source(
    cite="Wikipedia, “Stress intensity factor”, §Edge crack in a plate under uniaxial stress",
    url="https://en.wikipedia.org/wiki/Stress_intensity_factor",
    quote="K_I = σ√(πa) [1.122 − 0.231(a/b) + 10.55(a/b)² − 21.71(a/b)³ + 30.382(a/b)⁴]",
)

_PAGE = engine.Song()
_SPEAKER = replace(_PAGE, level_db=125.0)


def _setting(song: engine.Song) -> dict[str, float | str]:
    return {
        "level_db": song.level_db,
        "off_hz": song.off_hz,
        "quality": song.quality,
        "wall_mm": song.wall_mm,
        "scratch_um": song.scratch_um,
    }


def _width() -> float:
    """Twice the distance from the note at which half the power, 1/√2 of the settled swing, is left: by halving."""
    top = engine.settled_mm(_SPEAKER)
    low, high = 0.0, 5.0
    for _ in range(60):
        off = (low + high) / 2
        above = engine.settled_mm(replace(_SPEAKER, off_hz=off)) > top / math.sqrt(2)
        low, high = (off, high) if above else (low, off)
    return 2 * high


def _curved() -> float:
    """The stress at the wall's surface from the curvature of ``r = R + A·cos 2θ`` itself, where it swings most: ``1/r +
    4A/r²``. The mean of the swing outwards and inwards, a wall of 1 mm and 60 GPa."""
    radius, swing = 0.03, 0.001
    out, inwards = (1 / (radius + a) + 4 * a / (radius + a) ** 2 for a in (swing, -swing))
    return 60e9 * 0.0005 * (out - inwards) / 2 / 1e6


CASES: tuple[Case, ...] = (
    Case(
        key="note",
        unit="Hz",
        # The figure caption's 650 Hz.
        expected=lambda: 650.0,
        measured=lambda: engine.figures(_PAGE).own_hz,
        # The paper gives no height of the bowl and rounds its glass's stiffness.
        tolerance=0.006,
        sources=(_NOTE,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="width",
        unit="Hz",
        # Δf = f/Q with the engine's own note.
        expected=lambda: engine.own_hz(1.0) / 3000,
        measured=_width,
        tolerance=1e-6,
        sources=(_WIDTH,),
        setting=_setting(_SPEAKER),
    ),
    Case(
        key="ring",
        unit="s",
        # The storage time told in the text.
        expected=lambda: 1.5,
        measured=lambda: engine.figures(_PAGE).ring_s,
        # Their glass rang at about 630 Hz, and both of their numbers are rounded.
        tolerance=0.03,
        sources=(_RING,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="voice",
        unit="mm",
        # 20 dB less: a hundredth of the power, a tenth of the pressure and of the swing: 0.2 mm.
        expected=lambda: 2.0 * math.sqrt(10 ** ((105 - 125) / 10)),
        measured=lambda: engine.settled_mm(_PAGE),
        tolerance=1e-6,
        sources=(_LOUD, _WEAKEST, _VOICE),
        derived=True,
        setting=_setting(_PAGE),
    ),
    Case(
        key="bend",
        unit="MPa",
        # 100.4 against the engine's 100.
        expected=_curved,
        measured=lambda: engine.stress_mpa(2.0, 1.0),
        # The engine keeps the first power of the swing; the bent curve has the third as well.
        tolerance=0.006,
        sources=(_NOTE,),
        derived=True,
        setting=_setting(_SPEAKER),
    ),
    Case(
        key="scratch",
        unit="MPa",
        # 0.75 MPa√m/(1.122·√(π·15 µm)) = 97.4.
        expected=lambda: 0.75 / (1.122 * math.sqrt(math.pi * 15e-6)),
        measured=lambda: engine.figures(_SPEAKER).stress_mpa,
        tolerance=1e-6,
        sources=(_TOUGH, _EDGE),
        derived=True,
        setting=_setting(_SPEAKER),
    ),
)
