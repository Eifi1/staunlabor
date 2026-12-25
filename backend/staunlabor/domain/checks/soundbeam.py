"""Sound that takes aim, checked: radartutorial's worked example of a radar whose eight elements aim at 40°, the turn from
one element to the next; the second beam that same row must have, worked out from Wikipedia's condition for grating
lobes (derived: the radar page names none); the direction a delay gives, from the shorter way and the speed of sound
(derived); the first silence beside the beam, from Wikipedia's array factor (derived); the strongest side beam, against
the 13 dB of Shannon Blunt's lecture notes; and eight loudspeakers in step against one, in decibels (derived).

The sources are about aerials: a row of loudspeakers follows the same sums with the speed of sound in place of light's,
which Wikipedia's "Beamforming" says outright ("The same technique can be carried out in air using loudspeakers"). The
example's 10 cm of wavelength are 3430 Hz in air. The expected values are worked out here by hand, never taken from the
engine.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import speaker_array as engine

_RADAR = Source(
    cite="Radartutorial, “Phased Array Antenna”, Calculation of the phase shift",
    url="https://www.radartutorial.eu/06.antennas/en/an29.en.html",
    quote="A radar set operates at a wavelength of λ = 10 cm . The distance between the radiators is d = 15 cm . … The "
    "angle to be steered should be Θs = 40° . … Δφ =(360°·15 cm/10 cm)·sin(40°) = 347.1° .",
)
_WAY = Source(
    cite="Radartutorial, “Phased Array Antenna”, Calculation of the phase shift",
    url="https://www.radartutorial.eu/06.antennas/en/an29.en.html",
    quote="The hypotenuse is the distance between two radiators. The third side is an auxiliary line perpendicular to "
    "the beam direction of the previous radiator. … x = d · sin ΘS",
)
_SOUND = Source(
    cite="Wikipedia, “Speed of sound”",
    url="https://en.wikipedia.org/wiki/Speed_of_sound",
    quote="At 20 °C (68 °F), the speed of sound in air is about 343 m/s",
)
_LOBES = Source(
    cite="Wikipedia, “Phased array”, §Array factor",
    url="https://en.wikipedia.org/wiki/Phased_array",
    quote="Referring to the exponents in the array factor equation, we can say that major and grating lobes will occur "
    "at integer m, n = 0, 1, 2, … solutions to the following equations: k·dx·sin θ·cos φ + βx = ±2mπ",
)
_FACTOR = Source(
    cite="Wikipedia, “Grating lobes”",
    url="https://en.wikipedia.org/wiki/Grating_lobes",
    quote="The resulting normalized array factor is a function of the phase difference, ψΔ = ψ − ψT. AF = … = "
    "sin(N ψΔ/2) / (N sin(ψΔ/2))",
)
_SIDE = Source(
    cite="S. Blunt, “Conventional Beamforming (for uniform linear arrays)”, lecture notes, University of Kansas (2020)",
    url="https://www.ittc.ku.edu/~sdblunt/644/Conventional%20Beamforming%20notes.pdf",
    quote="this filter produces spatial sidelobes that follow a sinc-like shape as a function of θ, which tend to be "
    "rather high (the first and largest sidelobe is only 13 dB down from the mainlobe)",
)
_DECIBEL = Source(
    cite="Wikipedia, “Line array”, §Theory",
    url="https://en.wikipedia.org/wiki/Line_array",
    quote="The ratio between two acoustic pressures in deciBels is expressed by the equation dB = 20log(p1/p2)",
)


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: its start, in step, and what the case changes."""
    out: dict[str, float | str] = {
        "speakers": 8.0,
        "spacing_cm": 17.0,
        "tone_hz": 1000.0,
        "delay_us": 0.0,
        "seat_deg": 30.0,
    }
    out.update(values)
    return out


#: The delay that aims the example's row at 40°: 15 cm · sin 40° of way at 343 m/s, µs.
_AT_40_US = 1e6 * 0.15 * math.sin(math.radians(40)) / 343
_RADAR_ROW = engine.Setup(spacing_cm=15.0, tone_hz=3430.0, delay_us=_AT_40_US, seat_deg=40.0)
_RADAR_SETTING = {"spacing_cm": 15.0, "tone_hz": 3430.0, "delay_us": _AT_40_US}

CASES: tuple[Case, ...] = (
    Case(
        key="radar",
        unit="°",
        expected=lambda: 347.1,
        measured=lambda: engine.figures(_RADAR_ROW).phase_deg,
        # The source rounds 347.105° to a tenth.
        tolerance=1e-3,
        sources=(_RADAR,),
        setting=_setting(**_RADAR_SETTING, seat_deg=40.0),
    ),
    Case(
        key="second",
        unit="°",
        # One turn less from neighbour to neighbour: sin θ = sin 40° − 10/15.
        expected=lambda: math.degrees(math.asin(math.sin(math.radians(40)) - 10 / 15)),
        measured=lambda: engine.figures(_RADAR_ROW).beams_deg[1],
        tolerance=1e-6,
        sources=(_LOBES, _RADAR),
        derived=True,
        setting=_setting(**_RADAR_SETTING, seat_deg=-1.0),
    ),
    Case(
        key="direction",
        unit="°",
        # In 250 µs sound goes 8.575 cm, half of the 17.15 cm from neighbour to neighbour: sin θ = 1/2.
        expected=lambda: math.degrees(math.asin(343 * 250e-6 / 0.1715)),
        measured=lambda: engine.figures(engine.Setup(spacing_cm=17.15, delay_us=250.0)).aim_deg or 0.0,
        tolerance=1e-6,
        sources=(_WAY, _SOUND),
        derived=True,
        setting=_setting(spacing_cm=17.15, delay_us=250.0),
    ),
    Case(
        key="silence",
        unit="°",
        # N·ψ/2 = π, so d·sin θ = λ/8; with d = λ/2 = 17.15 cm, sin θ = 1/4.
        expected=lambda: math.degrees(math.asin(1 / 4)),
        measured=lambda: engine.figures(engine.Setup(spacing_cm=17.15)).right_deg or 0.0,
        tolerance=1e-6,
        sources=(_FACTOR,),
        derived=True,
        setting=_setting(spacing_cm=17.15, seat_deg=math.degrees(math.asin(1 / 4))),
    ),
    Case(
        key="sidebeam",
        unit="dB",
        expected=lambda: -13.0,
        measured=lambda: engine.figures(engine.Setup()).side_db or 0.0,
        # The source's 13 dB is rounded, and for many elements (13.26 dB in the limit); eight have 12.80.
        tolerance=0.03,
        sources=(_SIDE,),
        setting=_setting(),
    ),
    Case(
        key="eight",
        unit="dB",
        expected=lambda: 20 * math.log10(8 / 1),
        measured=lambda: engine.figures(engine.aimed(engine.Setup())).gain_db or 0.0,
        tolerance=1e-6,
        sources=(_DECIBEL,),
        derived=True,
        setting=_setting(delay_us=1e6 * 0.17 * 0.5 / 343),
    ),
)
