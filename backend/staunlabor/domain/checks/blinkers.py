"""Two indicators in step, checked: the time from one meeting to the next, by the beat's formula; ten flashes against nine, as on
a vernier's slide; by turns half-way (derived); the quickest against the slowest a UN regulation allows (derived); and the second
one starting late, by the vernier's rule (derived).

What is measured is the engine's :func:`figures` and :func:`moment`, the caliper's :func:`vernier` beside them, which the browser port (``simulate/blinkers.ts``) is held to.
None of the sources watched two cars: what is checked is the reckoning, not how steadily real indicators flash.
"""

from __future__ import annotations

from dataclasses import asdict, replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import vernier_beat as engine

_BEAT = Source(
    cite="Wikipedia, “Beat (acoustics)”, introduction",
    url="https://en.wikipedia.org/wiki/Beat_(acoustics)",
    quote="a periodic variation in volume, the rate of which is the difference of the two frequencies.",
)
_HALF = Source(
    cite="J. Wolfe, “Interference beats and Tartini tones”, Physclips, University of New South Wales",
    url="https://www.animations.physics.unsw.edu.au/jw/beats.htm",
    quote="eventually gets one half cycle out of phase. … After an equal interval of time, they get back in step again",
)
_SCALE = Source(
    cite="Wikipedia, “Vernier scale”, introduction",
    url="https://en.wikipedia.org/wiki/Vernier_scale",
    quote="has for instance ten divisions equal in distance to nine divisions on the main scale.",
)
_SHIFT = Source(
    cite="Wikipedia, “Vernier scale”, §Functioning",
    url="https://en.wikipedia.org/wiki/Vernier_scale",
    quote="If we move it 2/10, the second pair aligns, since these are the only ones originally misaligned by that amount.",
)
_RATE = Source(
    cite="UN Regulation No. 48, paragraph 6.5.9, as printed in Australian Design Rule 13/00",
    url="https://www.legislation.gov.au/F2005L03991/2017-11-18/2017-11-18/text/original/epub/OEBPS/document_1/document_1.html",
    quote="The light shall be a flashing light flashing 90 ± 30 times per minute.",
)

_PAGE = engine.Pair()
_ENDS = replace(_PAGE, first_s=0.5, second_s=1.0)
_LATE = replace(_PAGE, late_s=0.16)


def _meet_s(pair: engine.Pair) -> float:
    return engine.figures(pair).meet_s or 0.0


CASES: tuple[Case, ...] = (
    Case(
        key="beat",
        unit="s",
        # 1/0.72 s − 1/0.80 s = 0.1389 a second: once in 7.2 s.
        expected=lambda: 1 / (1 / 0.72 - 1 / 0.80),
        measured=lambda: _meet_s(_PAGE),
        tolerance=1e-9,
        sources=(_BEAT,),
        setting=asdict(_PAGE) | {"at_s": 7.2},
    ),
    Case(
        key="ten",
        unit="",
        # 0.72 s is nine tenths of 0.80 s, as a slide's mark is of a millimetre: ten of the one on nine of the other.
        expected=lambda: 10.0,
        measured=lambda: engine.figures(_PAGE).first_flashes or 0.0,
        tolerance=1e-9,
        sources=(_SCALE,),
        setting=asdict(_PAGE) | {"at_s": 0.0},
    ),
    Case(
        key="half",
        unit="",
        # Half of 7.2 s after a meeting: half a round apart.
        expected=lambda: 0.5,
        measured=lambda: engine.moment(_PAGE, 3.6).apart,
        tolerance=1e-9,
        sources=(_HALF, _BEAT),
        derived=True,
        setting=asdict(_PAGE) | {"at_s": 3.6},
    ),
    Case(
        key="ends",
        unit="s",
        # 120 and 60 a minute: 60 rounds a minute gained, one a second.
        expected=lambda: 60.0 / ((90 + 30) - (90 - 30)),
        measured=lambda: _meet_s(_ENDS),
        tolerance=1e-9,
        sources=(_RATE, _BEAT),
        derived=True,
        setting=asdict(_ENDS) | {"at_s": 0.0},
    ),
    Case(
        key="late",
        unit="s",
        # 0.16 s is two of the ten steps of 0.08 s, as 0.2 mm is on the caliper, whose second mark then meets the rule; eight
        # steps are left, each a flash of 0.72 s.
        expected=lambda: (10 - engine.vernier(0.16 / 0.80).mark) * 0.72,
        measured=lambda: engine.figures(_LATE).meetings_s[0],
        tolerance=1e-9,
        sources=(_SHIFT, _SCALE),
        derived=True,
        setting=asdict(_LATE) | {"at_s": 5.76},
    ),
)
