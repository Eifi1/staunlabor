"""The hall that wraps you in, checked: where the Royal Albert Hall gets quieter than 0 dB, the level 40 m away that Barron's
criterion allows, the first 10 dB of the decay and the clarity at 20 m, all against Barron's paper of 2013; and derived, the
ceiling's reflection on a triangle of whole numbers and the half width of the 80 ms ellipse.

Read on 2026-12-26: M. Barron, "Objective assessment of concert hall acoustics using Temporal Energy Analysis" (*Applied
Acoustics* 74, 936, 2013) and "Theory and measurement of early, late and total sound levels in concert spaces" (*JASA* 137,
2015), both whole at akutek.info. The Institute of Acoustics' copies of his older papers were not to be had there.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import early_reflections as engine

_BARRON = "M. Barron, “Objective assessment of concert hall acoustics using Temporal Energy Analysis”, Applied Acoustics 74, 936 (2013)"
_URL = "https://www.akutek.info/Papers/MB_Objective_Assessment_2013.pdf"

_ALBERT = Source(
    cite=f"{_BARRON}, §6.2 (Royal Albert Hall)",
    url=_URL,
    quote="For the total sound, one observes that measured results for all positions beyond a source-receiver distance of 20 m "
    "are below the criterion of 0 dB. This figure however shows that theory predicts this behaviour beyond 17 m.",
)
_ALBERT_T = Source(
    cite=f"{_BARRON}, §6.2 (Royal Albert Hall)",
    url=_URL,
    quote="These are surprising observations given the long occupied mid-frequency reverberation time of 2.4 s.",
)
_ALBERT_V = Source(
    cite="M. Barron, “Theory and measurement of early, late and total sound levels in concert spaces”, Journal of the "
    "Acoustical Society of America 137 (2015), Table I",
    url="https://www.akutek.info/Papers/MB_ConcertHall_SoundLevels.pdf",
    quote="Royal Albert Hall, London. 1871 5090 86 650 2.99",
)
_FORTY = Source(
    cite=f"{_BARRON}, §3.2",
    url=_URL,
    quote="The revised criterion for the minimum acceptable total level is a function of source-receiver distance, d: "
    "G = 10 · log (100/d² + 2.08e^(−0.02d)); this takes the value of G = 0 dB at a distance of 40 m.",
)
_DECAY = Source(
    cite=f"{_BARRON}, §5.3",
    url=_URL,
    quote="The EDT is measured over the first 10 dB of a decay, which corresponds to the first 330 ms for a reverberation "
    "time of 2.0 s.",
)
_FORMULAS = Source(
    cite=f"{_BARRON}, Appendix A",
    url=_URL,
    quote="d = 100/r²; er = (31,200T/V)e^(−0.04r/T) · (1 − e^(−1.11/T)); l = (31,200T/V)e^(−0.04r/T) · e^(−1.11/T) … "
    "C80 = 10 · log [(d + er)/l] dB",
)
_MIRROR = Source(
    cite="Wikipedia, “Plane mirror”",
    url="https://en.wikipedia.org/wiki/Plane_mirror",
    quote="A straight line drawn from part of an object to the corresponding part of its image makes a right angle with, and "
    "is bisected by, the surface of the plane mirror.",
)
_LAW = Source(
    cite="Wikipedia, “Reflection (physics)”",
    url="https://en.wikipedia.org/wiki/Reflection_(physics)",
    quote="The law of reflection says that for specular reflection (for example at a mirror) the angle at which the wave is "
    "incident on the surface equals the angle at which it is reflected.",
)
_ELLIPSE = Source(
    cite="Wikipedia, “Ellipse”, §Definition as locus of points",
    url="https://en.wikipedia.org/wiki/Ellipse",
    quote="Given two fixed points F₁, F₂ called the foci and a distance 2a which is greater than the distance between the "
    "foci, the ellipse is the set of points P such that the sum of the distances |PF₁|, |PF₂| is equal to 2a",
)
_EIGHTY = Source(
    cite=f"{_BARRON}, §4.2",
    url=_URL,
    quote="‘Early’ here includes the direct sound and reflections that arrive before 80 ms after the direct sound.",
)


def _seat_for(r: float, width: float) -> float:
    """The seat's place along the hall that is ``r`` from the players."""
    return math.sqrt(r**2 - (engine.ASIDE * width) ** 2)


#: A box of the Royal Albert Hall's volume: 62 × 50 m, as high as it takes.
_ALBERT_HIGH = 86_650 / (62 * 50)


def _quiet_from() -> float:
    """How far from the players the page's level falls to 0 dB in that box, by halving."""
    near, far = 10.0, 40.0
    for _ in range(60):
        seat = (near + far) / 2
        if engine.figures(engine.Hall(62.0, 50.0, _ALBERT_HIGH, 2.4, seat)).strength_db > 0:
            near = seat
        else:
            far = seat
    return engine.figures(engine.Hall(62.0, 50.0, _ALBERT_HIGH, 2.4, near)).distance_m


#: 2.08 = 31 200·T/V and 0.02 = 0.04/T: a hall of 30 000 m³ and 2 s.
_BIG = engine.Hall(50.0, 30.0, 20.0, 2.0, _seat_for(40.0, 30.0))
#: 16 000 m³, 20 m away.
_MIDDLE = engine.Hall(40.0, 20.0, 20.0, 2.0, _seat_for(20.0, 20.0))
#: The ceiling 10.5 m above the ears: its image is 21 m above them, and 20² + 21² = 29².
_LOW = engine.Hall(40.0, 20.0, 11.7, 2.0, _seat_for(20.0, 20.0))


def _setting(h: engine.Hall) -> dict[str, float | str]:
    return {
        "length_m": h.length_m,
        "width_m": h.width_m,
        "height_m": h.height_m,
        "reverb_s": h.reverb_s,
        "seat_m": h.seat_m,
        "focus_db": h.focus_db,
    }


def _clarity_by_hand() -> float:
    reflected = 31_200 * 2 / 16_000 * math.exp(-0.04 * 20 / 2)
    late = reflected * math.exp(-1.11 / 2)
    return 10 * math.log10((100 / 20**2 + reflected - late) / late)


CASES: tuple[Case, ...] = (
    Case(
        key="albert",
        unit="m",
        # The source gives whole metres; the page 16.94.
        expected=lambda: 17.0,
        measured=_quiet_from,
        tolerance=0.03,
        sources=(_ALBERT, _ALBERT_T, _ALBERT_V),
        setting=_setting(engine.Hall(62.0, 50.0, _ALBERT_HIGH, 2.4, _seat_for(17.0, 50.0))),
    ),
    Case(
        key="forty",
        unit="dB",
        # His rounded 2.08 and 0.02 give −0.013 dB at 40 m.
        expected=lambda: 0.0,
        measured=lambda: engine.figures(_BIG).strength_db,
        tolerance=0.05,
        sources=(_FORTY,),
        setting=_setting(_BIG),
    ),
    Case(
        key="decay",
        unit="dB",
        # 60 dB · 0.33 s/2 s = 9.9 dB; the source rounds.
        expected=lambda: 10.0,
        measured=lambda: engine.rest_db(engine.Hall(), 0.0) - engine.rest_db(engine.Hall(), 330.0),
        tolerance=0.02,
        sources=(_DECAY,),
        setting=_setting(engine.Hall()),
    ),
    Case(
        key="clarity",
        unit="dB",
        expected=_clarity_by_hand,
        measured=lambda: engine.figures(_MIDDLE).clarity_db,
        tolerance=1e-9,
        sources=(_FORMULAS,),
        setting=_setting(_MIDDLE),
    ),
    Case(
        key="ceiling",
        unit="ms",
        expected=lambda: 1000 * (29 - 20) / 343,
        measured=lambda: engine.figures(_LOW).reflections[4].delay_ms,
        tolerance=1e-9,
        sources=(_MIRROR, _LAW),
        derived=True,
        setting=_setting(_LOW),
    ),
    Case(
        key="ellipse",
        unit="m",
        expected=lambda: math.sqrt(((20 + 0.08 * 343) / 2) ** 2 - 10**2),
        measured=lambda: engine.figures(_MIDDLE).half_wide_m,
        tolerance=1e-9,
        sources=(_ELLIPSE, _EIGHTY),
        derived=True,
        setting=_setting(_MIDDLE),
    ),
)
