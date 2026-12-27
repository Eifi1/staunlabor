"""Stand on the right, walk on the left?, checked: what one side carries, standing and walking, by Davis and Dutta's sums of 2002; both sides
standing by Transport for London's of 2015; the escalator on which 40 in 100 walk, the way up and the crowd from which walkers lose, derived.

Read on 2026-12-26: Davis and Dutta's paper in the Internet Archive's copy; TfL's *Report on Holborn Pilot* as it was released under FOI-2590-1920,
its page 12 as a picture, since its formulas and its graph do not come out as text. TfL's "27.8 %" is not a case: it divides by the larger number.

The expected values are the sources' numbers worked by hand, never the engine's code.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import escalator_flow as engine

_DAVIS = "P. Davis and G. Dutta, “Estimation of Capacity of Escalators in London Underground” (2002)"
_DAVIS_URL = (
    "https://web.archive.org/web/20040103004552/http://www.iimahd.ernet.in/publications/data/2002-11-01GoutamDutta.pdf"
)
_TFL = (
    "C. Harrison and others, “Report on Holborn Pilot for Standing on Both Sides of Escalators”, Transport for London"
)
_TFL_URL = "https://foi.tfl.gov.uk/FOI-2590-1920/2590-1920-Report%20on%20Holborn%20Station%20Pilot_Redacted.pdf"
_STAND = Source(
    cite=f"{_DAVIS}, section 5.1: v = 43.2 metres/minute, D = 0.40 metres, qs = 0.50, Cs = 54.00 ppm",
    url=_DAVIS_URL,
    quote="assuming that on average people stand on every other step.",
)
_WALK = Source(
    cite=f"{_DAVIS}, section 5.2.1: v = 43.2 and u = 36 metres/minute, D = 0.40 metres, 66.00 people per minute",
    url=_DAVIS_URL,
    quote="assuming that on average people require three steps each to walk up.",
)
_BOTH = Source(
    cite=f"{_TFL}, section 5.1: 0.75 m/s and a step of 0.4 m; 56.25 + 56.25 = 112.5 passengers a minute",
    url=_TFL_URL,
    quote="Theoretically, passengers standing on left and right of escalator at Holborn should increase number of passengers per minute "
    "by 27.8%",
)
_FORTY = Source(
    cite=f"{_TFL}, section 5.1",
    url=_TFL_URL,
    quote="At Holborn the escalator rise is 24 m which gives an estimated amount of 40% of customers willing to walk.",
)
_EMPTY = Source(
    cite=f"{_DAVIS}, section 5.3",
    url=_DAVIS_URL,
    quote="Capacity on the walking side can only be achieved where there are enough passengers wishing to walk.",
)
_SLOPE = Source(
    cite=f"{_DAVIS}, section 2",
    url=_DAVIS_URL,
    quote="All London Underground escalators are at a 30 degrees angle of inclination in keeping with all modern railway escalators.",
)
_CRUSH = Source(
    cite=f"{_DAVIS}, section 5.3",
    url=_DAVIS_URL,
    quote="In the crush situation, there appears to be no separation of those wishing to stand and those wishing to walk.",
)

_PAGE = engine.Setup()
_LONDON = engine.Setup(belt_m_s=0.72, walk_m_s=0.6)


def _setting(s: engine.Setup) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {
        "people": float(s.people),
        "share": s.share,
        "queue": s.queue,
        "rise_m": s.rise_m,
        "belt_m_s": s.belt_m_s,
        "walk_m_s": s.walk_m_s,
        "stand_steps": s.stand_steps,
    }


CASES: tuple[Case, ...] = (
    Case(
        key="standing",
        unit="1/min",
        # 43.2 m a minute are 108 steps, a person on every other one.
        expected=lambda: 43.2 / 0.4 * 0.5,
        measured=lambda: engine.figures(_LONDON).stand_min,
        tolerance=1e-9,
        sources=(_STAND,),
        setting=_setting(_LONDON),
    ),
    Case(
        key="walking",
        unit="1/min",
        # 43.2 and 36 m a minute are 198 steps, a person on every third.
        expected=lambda: (43.2 + 36) / 0.4 / 3,
        measured=lambda: engine.figures(_LONDON).walk_min,
        tolerance=1e-9,
        sources=(_WALK,),
        setting=_setting(_LONDON),
    ),
    Case(
        key="both",
        unit="1/min",
        # TfL's 112.5 steps a minute, half of them taken, on two sides.
        expected=lambda: 56.25 + 56.25,
        measured=lambda: engine.figures(_PAGE).all_min,
        tolerance=1e-9,
        sources=(_BOTH,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="forty",
        unit="1/min",
        # Of 100 people 60 stand: at 56.25 a minute they need 1.0667 minutes, the 40 walkers less.
        expected=lambda: 100 / max(60 / 56.25, 40 / 62.5),
        measured=lambda: engine.figures(_PAGE).keep_min,
        tolerance=1e-9,
        sources=(_FORTY, _BOTH, _EMPTY),
        derived=True,
        setting=_setting(_PAGE),
    ),
    Case(
        key="ride",
        unit="s",
        # Twice 24 m at 0.75 m/s.
        expected=lambda: 2 * 24 / 0.75,
        measured=lambda: engine.figures(_PAGE).ride_s,
        tolerance=1e-9,
        sources=(_SLOPE, _FORTY),
        derived=True,
        setting=_setting(_PAGE),
    ),
    Case(
        key="walkers",
        unit="",
        # Walking saves 64 - 38.4 s. A person in the crowd costs 60/93.75 s against 60/112.5, on average half of it.
        expected=lambda: (64 - 38.4) / ((60 / 93.75 - 60 / 112.5) / 2),
        measured=lambda: engine.figures(_PAGE).walkers_from or 0.0,
        tolerance=1e-9,
        sources=(_CRUSH, _SLOPE, _BOTH),
        derived=True,
        setting=_setting(_PAGE),
    ),
)
