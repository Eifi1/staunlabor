"""The microphone that howls, checked: the spacing of the tones that fit and the growth a second, against the worked numbers of
RaneNote 158 (10 ms: 100 Hz and, with half a decibel a turn, 50 dB a second; 3 dB too little at 15 ms: minus 200 dB a second); half the
distance, against the 6.02 dB of Wikipedia's "Inverse-square law"; a cardioid from the side, against HyperPhysics' -6 dB worked out from
its two halves (derived); and the turns to the loudspeaker's limit, counted one by one (derived).

What is measured is the engine's :func:`figures`, the numbers the page shows; it draws the port (``simulate/feedbackhowl.ts``). RaneNote
158's 15 feet and 15 ms are a foot a millisecond, rounded; the case sets the distance that gives 15 ms at the page's speed of sound.
The favourite frequency is set on a tone that fits, so that the equipment takes nothing away.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import audio_feedback as engine

_URL_RANE = "https://www.ranecommercial.com/legacy/note158.html"
_CITE_RANE = (
    "D. Troxel, “Understanding Acoustic Feedback & Suppressors”, RaneNote 158 (2005), §Gaining Insight into Feedback"
)

_SPACING = Source(
    cite=_CITE_RANE,
    url=_URL_RANE,
    quote="This means that the potential feedback frequency spacing = 1 / delay time (in seconds). … 1 / 0.010 sec. = 100 Hz spacing "
    "(for 10 ms of delay, shown below)",
)
_GROWTH = Source(
    cite=_CITE_RANE,
    url=_URL_RANE,
    quote="If you have 10 ms of delay between the microphone and loudspeaker and +0.5 dB of transfer function gain at a potential "
    "feedback frequency, then feedback will grow at a rate of 0.5 dB / 10 ms or +50 dB / second.",
)
_DECAY = Source(
    cite=_CITE_RANE,
    url=_URL_RANE,
    quote="If you reduce the gain by 3 dB (below the stability point of unity) it will decay at a rate of 200 dB / second.",
)
_FIFTEEN = Source(
    cite=_CITE_RANE,
    url=_URL_RANE,
    quote="As an example if you estimate that feedback is growing at a rate of 6 dB / second and you know that the distance from the "
    "loudspeaker to microphone is 15 feet then you know that the gain is roughly only (6 x 0.015) or 0.09 dB above unity gain.",
)
_SOUND = Source(
    cite="Wikipedia, “Speed of sound”",
    url="https://en.wikipedia.org/wiki/Speed_of_sound",
    quote="T20 is 293.15 K (= 20 °C = 68 °F), giving a value of 343.2 m/s",
)
_DISTANCE = Source(
    cite="Wikipedia, “Inverse-square law”, §Sound in a gas",
    url="https://en.wikipedia.org/wiki/Inverse-square_law",
    quote="In acoustics, the sound pressure of a spherical wavefront radiating from a point source decreases by 50% as the distance r is "
    "doubled; measured in dB, the decrease is still 6.02 dB, since dB represents an intensity ratio.",
)
_CARDIOID = Source(
    cite="Wikipedia, “Microphone”, §Cardioid, hypercardioid, supercardioid, subcardioid",
    url="https://en.wikipedia.org/wiki/Microphone",
    quote="The cardioid is effectively a superposition of an omnidirectional (pressure) and a figure-8 (pressure gradient) microphone; for "
    "sound waves coming from the back, the negative signal from the figure-8 cancels the positive signal from the omnidirectional "
    "element, whereas, for sound waves coming from the front, the two add to each other.",
)
_SIDE = Source(
    cite="R. Nave, HyperPhysics, “Directional Patterns of Microphones” (table, column Cardioid)",
    url="https://hyperphysics.gsu.edu/hbase/Audio/mic3.html",
    quote="Relative output at 90° in dB: -6",
)
_LOOP = Source(
    cite="Wikipedia, “Audio feedback”, §History and theory",
    url="https://en.wikipedia.org/wiki/Audio_feedback",
    quote="If the small-signal gain is greater than 1 for some frequency, then the system will start to oscillate at that frequency because "
    "noise at that frequency will be amplified. Sound will be produced without anyone actually playing. The sound level will increase "
    "until the output starts clipping, reducing the loop gain to exactly unity.",
)

#: The sources' speed of sound, m/s, written out again.
_C = 343.2


def _setting(distance_m: float, loop_db: float, favourite_hz: float, angle_deg: float = 0.0) -> dict[str, float | str]:
    """The page's sliders for a loop of ``loop_db`` at ``distance_m``: the amplifier makes good what the way takes."""
    return {
        "distance_m": distance_m,
        "gain_db": loop_db + 20 * math.log10(distance_m),
        "angle_deg": angle_deg,
        "pattern": "cardioid",
        "favourite_hz": favourite_hz,
    }


def _run(setting: dict[str, float | str]) -> engine.Figures:
    numbers = {key: float(value) for key, value in setting.items() if key != "pattern"}
    return engine.figures(engine.Setup(**numbers, pattern=str(setting["pattern"])))


def _turns_by_hand(gain_db: float) -> float:
    """From a thousandth of the limit's pressure (-60 dB) up, one turn after the other."""
    pressure, turns = 1e-3, 0
    # The last turn arrives at the limit up to rounding.
    while pressure < 1 - 1e-9:
        pressure *= 10 ** (gain_db / 20)
        turns += 1
    return float(turns)


#: 10 ms, half a decibel too much, a favourite of 25 swings a turn.
_TEN_MS = _setting(0.010 * _C, 0.5, 2500.0)
#: 15 ms, three decibels too little, a favourite of 30 swings a turn.
_FIFTEEN_MS = _setting(0.015 * _C, -3.0, 2000.0)
#: 300 and 600 Hz between the tones: 3000 Hz fits both.
_NEAR = {**_setting(_C / 600, 0.0, 3000.0), "gain_db": 0.0}
_FAR = {**_NEAR, "distance_m": _C / 300}

CASES: tuple[Case, ...] = (
    Case(
        key="spacing",
        unit="Hz",
        expected=lambda: 1 / 0.010,
        measured=lambda: _run(_TEN_MS).spacing_hz,
        # The same quotient by another hand.
        tolerance=1e-9,
        sources=(_SPACING, _SOUND),
        setting=_TEN_MS,
    ),
    Case(
        key="growth",
        unit="dB/s",
        expected=lambda: 0.5 / 0.010,
        measured=lambda: _run(_TEN_MS).per_second_db,
        tolerance=1e-9,
        sources=(_GROWTH, _SOUND),
        setting=_TEN_MS,
    ),
    Case(
        key="decay",
        unit="dB/s",
        expected=lambda: -3 / 0.015,
        measured=lambda: _run(_FIFTEEN_MS).per_second_db,
        tolerance=1e-9,
        sources=(_DECAY, _FIFTEEN, _SOUND),
        setting=_FIFTEEN_MS,
    ),
    Case(
        key="half_way",
        unit="dB",
        # Twice the pressure: 6.02 dB.
        expected=lambda: 20 * math.log10(2),
        measured=lambda: _run(_NEAR).loop_db - _run(_FAR).loop_db,
        tolerance=1e-9,
        sources=(_DISTANCE,),
        setting=_NEAR,
    ),
    Case(
        key="from_the_side",
        unit="dB",
        # Half from the sphere, nothing from the figure of eight: half the pressure, -6.02 dB.
        expected=lambda: 20 * math.log10(0.5 * 1 + 0.5 * 0),
        measured=lambda: _run({**_NEAR, "angle_deg": 90.0}).pattern_db,
        tolerance=1e-9,
        sources=(_CARDIOID, _SIDE),
        setting={**_NEAR, "angle_deg": 90.0},
        derived=True,
    ),
    Case(
        key="turns",
        unit="",
        expected=lambda: _turns_by_hand(0.5),
        measured=lambda: float(_run(_TEN_MS).full_turns or 0),
        # Whole numbers, both.
        tolerance=0.0,
        sources=(_LOOP, _GROWTH),
        setting=_TEN_MS,
        derived=True,
    ),
)
