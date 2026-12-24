"""Where the sound comes from, checked: a click from the side, against the round
head's formula in MIT's lecture; a very deep tone from the side, against Kuhn's
low-pitch limit as Carlini and others work it out; the smallest angle heard,
against Mills's one degree as Akeroyd reports it; the tone whose swings arrive
half a swing apart, against Hartmann and Macaulay's 45 degrees; a high tone's
pressure at the ear that faces it, against a flat wall's doubling (derived); and
what a turn of the head changes for the two places one delay fits (derived).

The task's references were written from memory. Its 0.65 ms and "about 1° = 10 µs"
hold; its gap "about 1.5–2 kHz" is given as 1500 to 4000 Hz by Carlini and others,
with the smallest angle largest near 2000 Hz. Kuhn 1977, Mills 1958, Woodworth and
Wallach were not read themselves, only as the open papers and the lecture quoted
here report them; Aaronson and Hartmann's paper on Woodworth's formula stood
behind a browser check and was not read.

There is no time loop: the page draws the browser port (``simulate/locate.ts``),
held to this engine by ``engine-cases.json``. The expected values are the
sources' formulas and numbers worked by hand, never the engine's closed forms.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import sound_location as engine

_URL_MIT = (
    "https://ocw.mit.edu/courses/6-551j-acoustics-of-speech-and-hearing-fall-2004/"
    "5d477f7380c5b24a6c6f5e739036f9a2_lec_4_2004.pdf"
)
_URL_HARTMANN = "https://doi.org/10.3389/fnins.2014.00034"
_URL_CARLINI = "https://doi.org/10.3389/fpsyg.2024.1408073"
_URL_AKEROYD = "https://doi.org/10.1177/2331216514560442"
_URL_MCANALLY = "https://doi.org/10.3389/fnins.2014.00210"

_WAY_ROUND = Source(
    cite="MIT OpenCourseWare 6.551J, Acoustics of Speech and Hearing (2004), lecture 4, fig. 4.13",
    url=_URL_MIT,
    quote="The Geometric model of Interaural Time Difference (ITD) produced by a source in the horizontal plane for a "
    "spherical head of radius a: ITD = a/c (θ + sin θ).",
)
_SIDE = Source(
    cite="Wikipedia, “Interaural time difference”",
    url="https://en.wikipedia.org/wiki/Interaural_time_difference",
    quote="The maximum ITD of 660 μs occurs when a sound source is positioned at 90° azimuth to one ear.",
)
_DEEP = Source(
    cite="Carlini, Bordeau & Ambard, “Auditory localization: a comprehensive practical review”, Front. Psychol. 15 "
    "(2024) 1408073, §3.1",
    url=_URL_CARLINI,
    quote="considering the spherical model of a human head with radius Rh = 8.75 cm combined with a sound speed "
    "Vs = 34,300 cm/s (at 20°C), we obtain an ITD threshold value = (3*Rh/Vs)*sin(90°) = 765.3 μs",
)
_LIMIT = Source(
    cite="Hartmann & Macaulay, “Anatomical limits on interaural time differences”, Front. Neurosci. 8 (2014) 34, §1.2",
    url=_URL_HARTMANN,
    quote="Figure 2 shows it as the low-frequency limit of the head diffraction formula ITD = (3a/v) sin(90°) = 763μs. "
    "Here a (8.75 cm) is the radius of the typical human head (Hartley and Fry, 1921; Algazi et al., 2001), and v "
    "(34,400 cm/s), is the speed of sound in room-temperature air.",
)
_ANGLE = Source(
    cite="Akeroyd, “An overview of the major phenomena of the localization of sound sources”, Trends in Hearing 18 "
    "(2014)",
    url=_URL_AKEROYD,
    quote="The JND for actual direction (known as the minimum audible angle, MAA) is, at best, about 1°. This is found "
    "for pure-tone stimuli at around 750 Hz, using sound sources directly ahead and for changes in direction limited "
    "to the horizontal plane (e.g., Mills, 1958).",
)
_DELAY = Source(
    cite="Akeroyd, “An overview of the major phenomena of the localization of sound sources”, Trends in Hearing 18 "
    "(2014)",
    url=_URL_AKEROYD,
    quote="For pure-tone stimuli, the JND is about 60 μs for a frequency of 250 Hz, 10 μs for 1000 Hz, 20 μs for "
    "1250 Hz, but then essentially becomes unmeasurably large for frequencies above about 1500 Hz",
)
_WRONG_SIDE = Source(
    cite="Hartmann & Macaulay, “Anatomical limits on interaural time differences”, Front. Neurosci. 8 (2014) 34, §4",
    url=_URL_HARTMANN,
    quote="By contrast, the binaural system has remained highly sensitive to 1000-Hz tones because they are more "
    "reliable. They lead to wrong-sided images only when the azimuth is greater than 45°.",
)
_HALF = Source(
    cite="Hartmann & Macaulay, “Anatomical limits on interaural time differences”, Front. Neurosci. 8 (2014) 34, §1.1",
    url=_URL_HARTMANN,
    quote="When the azimuth increases enough that the interaural phase difference (IPD) becomes equal to 180°, the "
    "ongoing information from the ITD becomes totally ambiguous.",
)
_FACING = Source(
    cite="MIT OpenCourseWare 6.551J, Acoustics of Speech and Hearing (2004), lecture 4, fig. 4.6",
    url=_URL_MIT,
    quote="When the source is pointed directly at the measurements point on the sphere’s surface, θ=90° and the sound "
    "pressure is a maximum.",
)
_CONE = Source(
    cite="Carlini, Bordeau & Ambard, “Auditory localization: a comprehensive practical review”, Front. Psychol. 15 "
    "(2024) 1408073, fig. 3",
    url=_URL_CARLINI,
    quote="A sound emitted from any point on the dotted line will give rise to the same ITD because the difference "
    "between the distances to the ears is constant. This set of points forms the “cone of confusion.”",
)
_TURN = Source(
    cite="McAnally & Martin, “Sound localization with head movement”, Front. Neurosci. 8 (2014) 210",
    url=_URL_MCANALLY,
    quote="Wallach (1940) suggested that dynamic ITDs and ILDs associated with movement of the head should resolve "
    "confusion regarding the front/back hemifield of a sound source.",
)

#: The sources' head and air: 8.75 cm, 343 m/s; the time sound takes for one radius, a/c, in µs.
_A_OVER_C = 0.0875 / 343 * 1e6


def _of(**changes: float | str) -> engine.Listening:
    return engine.Listening(**changes)  # type: ignore[arg-type]


def _setting(**changes: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's start and what the case changes."""
    out: dict[str, float | str] = {
        "source_deg": 40.0,
        "turn_deg": 0.0,
        "before_deg": 0.0,
        "radius_cm": 8.75,
        "kind": "click",
        "pitch_hz": 500.0,
    }
    out.update(changes)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="side",
        unit="µs",
        # 255.1 µs · (π/2 + 1) = 655.8 µs.
        expected=lambda: _A_OVER_C * (math.pi / 2 + 1),
        measured=lambda: engine.figures(_of(source_deg=90.0)).click_us,
        # The same formula by another hand.
        tolerance=1e-9,
        sources=(_WAY_ROUND, _SIDE),
        setting=_setting(source_deg=90.0),
    ),
    Case(
        key="deep",
        unit="µs",
        # 3 · 0.0875 m / 343 m/s = 765.3 µs.
        expected=lambda: 765.3,
        measured=lambda: engine.figures(_of(source_deg=90.0, kind="tone", pitch_hz=50.0)).tone.late_us,
        # 50 Hz is not yet the limit: the ball's sum gives 766.4.
        tolerance=0.005,
        sources=(_DEEP, _LIMIT),
        setting=_setting(source_deg=90.0, kind="tone", pitch_hz=50.0),
    ),
    Case(
        key="one_degree",
        unit="°",
        expected=lambda: 1.0,
        measured=lambda: engine.figures(_of(source_deg=0.0)).step_deg,
        # Two rounded measurements, "about 1°" and "10 μs", held together by the click's formula: 1.12°.
        tolerance=0.15,
        sources=(_ANGLE, _DELAY, _WAY_ROUND),
        setting=_setting(source_deg=0.0),
    ),
    Case(
        key="half_swing",
        unit="°",
        expected=lambda: 180.0,
        measured=lambda: engine.figures(_of(source_deg=45.0, kind="tone", pitch_hz=1000.0)).tone.phase_deg,
        # The source reads its 45° off a figure whose ears sit between 90° and 110°; ours at 90°: 174.7°.
        tolerance=0.05,
        sources=(_WRONG_SIDE, _HALF),
        setting=_setting(source_deg=45.0, kind="tone", pitch_hz=1000.0),
    ),
    Case(
        key="doubled",
        unit="",
        # A wave short against the head meets a wall: what comes and what goes back add up to twice the pressure.
        expected=lambda: 2.0,
        measured=lambda: engine.figures(_of(source_deg=90.0, kind="tone", pitch_hz=8000.0)).tone.right,
        # At 8000 Hz the wave is 4.3 cm long, half the head's radius: 1.977.
        tolerance=0.02,
        sources=(_FACING,),
        derived=True,
        setting=_setting(source_deg=90.0, kind="tone", pitch_hz=8000.0),
    ),
    Case(
        key="turned",
        unit="µs",
        # In front the bird is 20° off the nose, behind it would be 60° off the middle:
        # 255.1 · ((π/3 + √3/2) − (π/9 + sin 20°)) = 311.8 µs apart.
        expected=lambda: _A_OVER_C * (math.pi / 3 + math.sqrt(3) / 2 - math.pi / 9 - math.sin(math.pi / 9)),
        measured=lambda: (lambda f: f.mirror_us - f.click_us)(engine.figures(_of(turn_deg=20.0))),
        # The same formula, taken twice.
        tolerance=1e-9,
        sources=(_WAY_ROUND, _CONE, _TURN),
        derived=True,
        setting=_setting(turn_deg=20.0),
    ),
)
