"""The crack before the shot, checked against R. C. Maher's papers on gunshots in recordings: the cone of a rifle bullet, a shot measured in
the open with the time between crack and bang and the place the crack was sent from, a distance worked out from the time between, and a
bullet's mean speed over 135 m. The longest time between the two is derived: no source states one.

κ, the braking, is fitted to the same bullet's two speeds that the mean is made of, so the case ``brake`` checks the time worked out from
them, not the law. The recorded shots of the paper of 2025 are those at a public rally in July 2024; only its reckoning is used here.

The expected values are the papers', or their numbers worked by hand, never the engine's. Read: Maher's note of 2006 but for its reflections, of
his report of 2025 the acoustics, the first estimate and the bullet's data, of Boatright's paper only the part on the drag. The task's
Wikipedia article "Gunfire locator" gives the principle and no figure to check.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import bullet_crack as engine

_NOTE_CITE = "R. C. Maher, “Summary of Gun Shot Acoustics”, Montana State University (2006)"
_NOTE_URL = "https://www.montana.edu/rmaher/publications/maher_aac_0406.pdf"
_PAPER_CITE = (
    "R. C. Maher, “Audio Forensic Interpretation of the Trump Rally Assassination Attempt (July 13, 2024)”, Journal of the Audio "
    "Engineering Society 73, 782–790 (2025)"
)
_PAPER_URL = "https://doi.org/10.17743/jaes.2022.0230"


def _note(quote: str) -> Source:
    return Source(cite=_NOTE_CITE, url=_NOTE_URL, quote=quote)


def _paper(quote: str) -> Source:
    return Source(cite=_PAPER_CITE, url=_PAPER_URL, quote=quote)


_SHOT = _note(
    "The bullet speed (V) for the particular ammunition used was 2728 ft/sec (831.5 m/sec) and the speed of sound (c) was 1075 ft/sec (328 "
    "m/sec) at approximately 20°F (-7°C). The resulting Mach number (V/c) was 2.54, giving a Mach cone angle (θM) of 23.2°."
)
_PLACE = _note(
    "The rifle was fired from shoulder height (approximately 1.6 meters above the ground) at a distance of 6.3 meters from the plane of the "
    "microphones. The bullet crossed the microphone plane 3.7 meters from the nearest (“left”) microphone."
)
_BULLET = _paper(
    "Published velocity information for an example 223 Hornady BTHP Match 75 grain bullet indicates a muzzle speed of 841 m/s, slowing "
    "uniformly to 749.5 m/s at a distance of 135 m [10]. The average example bullet speed is therefore 795 m/s"
)
_DRAG = Source(
    cite="J. A. Boatright, “A Coning Theory of Bullet Motions”, arXiv 1205.2071 (2018)",
    url="https://arxiv.org/abs/1205.2071",
    quote="the bullet’s supersonic drag is approximately proportional to the 3/2-power of its airspeed",
)
#: The temperature at which sound goes at the note's 328 m/s; its "approximately 20 °F" is a degree or two colder.
_COLD_C = -5.4


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's start, and what the case changes."""
    start: dict[str, float | str] = {
        "along_m": 400.0,
        "beside_m": 20.0,
        "muzzle_m_s": 840.0,
        "temperature_c": 20.0,
        "air": "brakes",
    }
    return {**start, **values}


_OPEN = engine.Setup(along_m=6.3, beside_m=3.7, muzzle_m_s=831.5, temperature_c=_COLD_C, air="even")
_OPEN_SETTING = _setting(along_m=6.3, beside_m=3.7, muzzle_m_s=831.5, temperature_c=_COLD_C, air="even")


def _number(value: float | None) -> float:
    return math.nan if value is None else value


def _longest_by_hand() -> float:
    """The way on which the bullet is faster than sound, from the roots of three speeds, and sound's time for it less the bullet's, in ms."""
    sound = 331.3 * math.sqrt(293.15 / 273.15)
    way = 135 * (math.sqrt(840) - math.sqrt(sound)) / (math.sqrt(841) - math.sqrt(749.5))
    return 1000 * (way / sound - way / math.sqrt(840 * sound))


CASES: tuple[Case, ...] = (
    Case(
        key="cone",
        unit="°",
        expected=lambda: 23.2,
        measured=lambda: _number(engine.figures(_OPEN).cone_deg),
        # Three digits.
        tolerance=0.003,
        sources=(_SHOT,),
        setting=_OPEN_SETTING,
    ),
    Case(
        key="recorded",
        unit="ms",
        expected=lambda: 4.39,
        measured=lambda: 1000 * _number(engine.figures(_OPEN).gap_s),
        # The sizes are given to 10 cm: 0.3 ms of sound's way. Maher's own reckoning is 4.4, from a way of 7.35 m where 6.3 and 3.7 give 7.31.
        tolerance=0.02,
        sources=(
            _note("Blast arrival relative to Shock 4.39 ms"),
            _PLACE,
        ),
        setting=_OPEN_SETTING,
    ),
    Case(
        key="sent",
        unit="m",
        expected=lambda: 4.75,
        measured=lambda: _number(engine.figures(_OPEN).sent_m),
        # As above: the sizes are given to 10 cm.
        tolerance=0.01,
        sources=(
            _note("Bullet: muzzle to X 4.75 m"),
            _note("The shock wave ray that reaches the microphone is launched when the bullet reaches position X."),
        ),
        setting=_OPEN_SETTING,
    ),
    Case(
        key="estimate",
        unit="m",
        # 217 ms at 350 m/s: 135 m with a bullet of 800 m/s; were it one of 600, the gun would stand 182 m away.
        expected=lambda: 135.0,
        measured=lambda: _number(
            engine.figures(engine.Setup(182.0, 0.0, 600.0, 31.7, "even")).estimate_m,
        ),
        tolerance=0.004,
        sources=(
            _paper("gives the estimate that the firearm causing shots A, B, and C was 135 m from the podium."),
            _paper(
                "Note that if the actual average supersonic bullet speed over the path from the firearm to the microphone was as slow as 600 "
                "m/s or as fast as 900 m/s (Mach 1.7–2.6), the distance estimate would be between 182 and 124 m"
            ),
        ),
        setting=_setting(along_m=182.0, beside_m=0.0, muzzle_m_s=600.0, temperature_c=31.7, air="even"),
    ),
    Case(
        key="brake",
        unit="ms",
        # 135 m at the paper's mean speed of 795 m/s.
        expected=lambda: 1000 * 135 / 795,
        measured=lambda: 1000 * _number(engine.figures(engine.Setup(135.0, 0.0, 841.0)).crack_s),
        # The paper's mean is the middle of the two speeds, the model's a little less.
        tolerance=0.002,
        sources=(_BULLET,),
        setting=_setting(along_m=135.0, beside_m=0.0, muzzle_m_s=841.0),
    ),
    Case(
        key="longest",
        unit="ms",
        expected=_longest_by_hand,
        measured=lambda: 1000 * _number(engine.figures(engine.Setup(1000.0, 0.0)).gap_s),
        tolerance=1e-9,
        sources=(_DRAG, _BULLET),
        derived=True,
        setting=_setting(along_m=1000.0, beside_m=0.0),
    ),
)
