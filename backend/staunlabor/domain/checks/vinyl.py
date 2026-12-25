"""Music as a groove, checked: the shortest wave at the record's rim, the recording curve at both ends of the NAB's table,
two channels that make one sideways groove; and, derived, the length of a side from its playing time and the highest tone
the needle follows at the innermost groove.

The row named Wikipedia's "Phonograph record", "RIAA equalization" and "Stereophonic sound". The numbers come from closer
by: the NAB's disc standard of 1964, which prints the curve as a table and both reference levels, and Pspatial Audio's
page on grooves. The two derived cases rest on the engine's 70 µm between silent turns and its ball of 18 µm.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import record_groove as engine

_URL_NAB = "https://www.worldradiohistory.com/Archive-NAB-Publications/NAB-Standards-Disk-Recording-1965.pdf"
_NAB = "NAB Standard, Disc Recording and Reproducing, March 1964"
_URL_GROOVE = "https://pspatialaudio.com/stylus_grooves.htm"

_TURN = Source(
    cite="Pspatial Audio, “Gramophone styli and groove geometries”, §Tracing",
    url=_URL_GROOVE,
    quote="A 10kHz sinewave inscribed in the groove wall has thus a wavelength of (0. 509/10000) = 51μm on the outermost "
    "turn of the groove, and a wavelength on the innermost turn of 20μm.",
)
_TABLE = Source(
    cite=f"{_NAB}, Table 1, “NAB Monophonic and Stereophonic Reproducing Characteristic”",
    url=_URL_NAB,
    quote="10,000 cps - 13.75 db … 1,000 cps 0 … 100 cps + 13.11 db",
)
_INVERSE = Source(
    cite=f"{_NAB}, note to 3.05",
    url=_URL_NAB,
    quote="This characteristic, which has become an international standard, is essentially the inverse of the NAB "
    "recording characteristic originally introduced in the NARTB Recording and Reproducing Standards (June 1953).",
)
_LEVELS = Source(
    cite=f"{_NAB}, 3.10 and 3.15",
    url=_URL_NAB,
    quote="a 1000 cps tone recorded at a peak velocity of 7 centimeters per second. … a 1000 cps tone recorded at a peak "
    "velocity of 5.0 centimeters per second. (Approximately 3 db below the monophonic Reference Recorded Program Level.)",
)
_PHASE = Source(
    cite=f"{_NAB}, 3.50",
    url=_URL_NAB,
    quote="the phase relationship between channels shall be such as to result in lateral groove displacement when the "
    "stereo recording system is driven with equal amplitude and in-phase signals and the groove displacement shall be "
    "vertical when the stereophonic recording system is driven by equal amplitude signals in anti-phase (180°).",
)
_BAND = Source(
    cite="RIAA Bulletin E 4, “Dimensional Characteristics, 33 1/3 RPM Phonograph Records for Home Use”",
    url="https://www.aardvarkmastering.com/riaa.htm",
    quote='Diameter of Outermost Groove at Recording Pitch … 11 1/2" max. … Minimum Inside Diameter of Recording … 4 3/4"',
)
_SPACING = Source(
    cite="Wikipedia (de), “Schallplatte”",
    url="https://de.wikipedia.org/wiki/Schallplatte",
    quote="Der Rillenabstand beträgt hier bei linearem Vorschub ohne Verwendung von Füllschrift etwa 70 µm.",
)
_TIP = Source(
    cite="Pspatial Audio, “Gramophone styli and groove geometries”, §Arrival of stereo",
    url=_URL_GROOVE,
    quote='Stereo styli adopt a radius of 18μm (0.0007") so as to stand a better chance of staying in a vertically '
    "modulated groove",
)
_CURVE = Source(
    cite="M. J. Di Toro, “Distortion in the Reproduction of Hill-and-Dale Recording”, J. Soc. Motion Picture Eng. 29 "
    "(1937) no. 5, abstract",
    url="https://journal.smpte.org/periodicals/Journal%20of%20the%20Society%20of%20Motion%20Picture%20Engineers/29/5/9/",
    quote="it is shown that the maintenance of the minimum radius of curvature of the recorded undulations at least equal "
    "to or larger than the tip radius of the reproducer stylus is an extremely inaccurate criterion of good-quality "
    "reproduction.",
)

#: The innermost and the outermost groove, m, and the turns a second, written out again.
_INNER_M, _OUTER_M = 4.75 * 0.0254 / 2, 11.5 * 0.0254 / 2
_TURNS_S = 5 / 9


def _side_m() -> float:
    """The mean of the outer and the inner speed, for as long as the side plays: its turns lie 70 µm apart and as much
    more as a sideways tone of 1000 Hz and √2·5 cm/s swings to both sides."""
    apart = 70e-6 + 2 * math.sqrt(2) * 0.05 / (2 * math.pi * 1000)
    seconds = (_OUTER_M - _INNER_M) / apart / _TURNS_S
    return math.pi * (_OUTER_M + _INNER_M) * _TURNS_S * seconds


def _highest_hz() -> float:
    """Without the recording curve the tone's speed v stays, and its tightest curve is u²/(2πf·v)."""
    speed = 2 * math.pi * _INNER_M * _TURNS_S
    return speed**2 / (2 * math.pi * 0.05 * 18e-6)


def _setting(**changes: float | str) -> dict[str, float | str]:
    out: dict[str, float | str] = {
        "freq_hz": 1000.0,
        "level_db": 0.0,
        "radius_mm": engine.RADII_MM[1],
        "curve": "on",
        "sides": "same",
    }
    return out | changes


CASES: tuple[Case, ...] = (
    Case(
        key="rim",
        unit="µm",
        expected=lambda: 51.0,
        measured=lambda: engine.figures(engine.Tone(freq_hz=10000.0)).wave_um,
        # The source rounds to a micrometre.
        tolerance=0.01,
        sources=(_TURN,),
        setting=_setting(freq_hz=10000.0),
    ),
    Case(
        key="treble",
        unit="dB",
        expected=lambda: 13.75,
        measured=lambda: engine.figures(engine.Tone(freq_hz=10000.0)).gain_db,
        # The table lies 0.02 dB beside its own formula.
        tolerance=0.002,
        sources=(_TABLE, _INVERSE),
        setting=_setting(freq_hz=10000.0),
    ),
    Case(
        key="bass",
        unit="dB",
        expected=lambda: -13.11,
        measured=lambda: engine.figures(engine.Tone(freq_hz=100.0)).gain_db,
        tolerance=0.002,
        sources=(_TABLE, _INVERSE),
        setting=_setting(freq_hz=100.0),
    ),
    Case(
        key="both",
        unit="cm/s",
        expected=lambda: 7.0,
        # The sideways swing, back to a speed at 1000 Hz.
        measured=lambda: engine.figures(engine.Tone()).sideways_um * 1e-4 * 2 * math.pi * 1000,
        # √2 times 5 is 7.07: the standard says "approximately".
        tolerance=0.015,
        sources=(_LEVELS, _PHASE),
        setting=_setting(),
    ),
    Case(
        key="side",
        unit="m",
        expected=_side_m,
        measured=lambda: engine.figures(engine.Tone()).length_m,
        tolerance=1e-9,
        sources=(_BAND, _SPACING, _LEVELS),
        setting=_setting(),
        derived=True,
    ),
    Case(
        key="highest",
        unit="Hz",
        expected=_highest_hz,
        measured=lambda: engine.figures(engine.Tone(radius_mm=engine.RADII_MM[0], curve=False)).highest_hz or 0.0,
        tolerance=1e-9,
        sources=(_TIP, _BAND, _CURVE),
        setting=_setting(freq_hz=_highest_hz(), radius_mm=engine.RADII_MM[0], curve="off"),
        derived=True,
    ),
)
