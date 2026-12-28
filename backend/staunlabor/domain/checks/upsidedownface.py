"""The face with its eyes and mouth turned over, checked: how far apart the two ways' tippings lie against the 15° of 2000
(sourced); by hand (derived), the angle at which the face tips on the way to upright, how far apart a late hand marks the two
ways and that it leaves their middle alone, and how many changed pairs of 2014 were really told apart, upright and upside down.

Read on 2026-12-28: the abstract of Stürzel and Spillmann 2000 (Europe PMC; the paper itself is not free), Psalta and others 2014
(PubMed Central).
"""

from __future__ import annotations

from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import thatcher_effect as engine

_TIPS = Source(
    cite="F. Stürzel, L. Spillmann, “Thatcher illusion: dependence on angle of rotation”, Perception 29 (2000) 937–942, abstract",
    url="https://doi.org/10.1068/p2888",
    quote="Mean thresholds for eighteen observers were found to lie between 94 degrees and 100 degrees relative to the vertical with "
    "an average overlap of about 15 degrees between an observer's ascending and descending thresholds.",
)
_PAIRS = "L. Psalta, A. W. Young, P. Thompson, T. J. Andrews, “Orientation-sensitivity to facial features explains the Thatcher "
_PAIRS += "illusion”, Journal of Vision 14(12):9 (2014), Experiment 1"
_PAIRS_URL = "https://doi.org/10.1167/14.12.9"
_UPRIGHT = Source(
    cite=_PAIRS, url=_PAIRS_URL, quote="comparing normal-Thatcherized (83.7% ± 4.0%) to normal (94.6% ± 1.0%)"
)
_INVERTED = Source(
    cite=_PAIRS,
    url=_PAIRS_URL,
    quote="lower accuracy in normal-Thatcherized condition (14.8% ± 4.3%) compared to normal-normal [93.4% ± 0.1%",
)

_PROMPT = engine.Turning(delay_s=0.0)
_LATE = engine.Turning()


def _marked_middle() -> float:
    shown = engine.figures(_LATE)
    return engine.read_marks((shown.marked_toward_deg,), (shown.marked_away_deg,)).centre_deg


def _told(inverted: bool) -> float:
    """The whole face's two percentages, upright or upside down."""
    whole = engine.RIGHT_2014_PCT[0]
    return engine.told_apart(*(whole[2:] if inverted else whole[:2]))


CASES: tuple[Case, ...] = (
    Case(
        key="apart",
        unit="°",
        expected=lambda: 15.0,
        measured=lambda: engine.figures(_PROMPT).marked_overlap_deg,
        tolerance=1e-9,
        sources=(_TIPS,),
        setting=asdict(_PROMPT),
    ),
    Case(
        key="toward",
        unit="°",
        expected=lambda: (94 + 100) / 2 - 15 / 2,
        measured=lambda: engine.figures(_PROMPT).tips_toward_deg,
        tolerance=1e-9,
        sources=(_TIPS,),
        setting=asdict(_PROMPT),
        derived=True,
    ),
    Case(
        key="hand",
        unit="°",
        expected=lambda: 15 + 2 * 12 * 0.4,
        measured=lambda: engine.figures(_LATE).marked_overlap_deg,
        tolerance=1e-9,
        sources=(_TIPS,),
        setting=asdict(_LATE),
        derived=True,
    ),
    Case(
        key="middle",
        unit="°",
        expected=lambda: (94 + 100) / 2,
        measured=_marked_middle,
        tolerance=1e-9,
        sources=(_TIPS,),
        setting=asdict(_LATE),
        derived=True,
    ),
    Case(
        key="upright",
        unit="%",
        expected=lambda: 100 * (83.7 - 5.4) / (100 - 5.4),
        measured=lambda: _told(inverted=False),
        tolerance=1e-9,
        sources=(_UPRIGHT,),
        setting={"face_deg": 0.0},
        derived=True,
    ),
    Case(
        key="inverted",
        unit="%",
        expected=lambda: 100 * (14.8 - 6.6) / (100 - 6.6),
        measured=lambda: _told(inverted=True),
        tolerance=1e-9,
        sources=(_INVERTED,),
        setting={"face_deg": 180.0},
        derived=True,
    ),
)
