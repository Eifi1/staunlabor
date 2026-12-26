"""The words of a list, place by place, checked: Atkinson and Shiffrin's own predictions for the first word of twenty and for the
middle of forty, the measured end of Postman and Phillips's twenty after half a minute of counting, Murdock's mean number of words out
of fifteen, and two values by hand (derived): how likely the tenth word is still kept going, and how long the first one was.

Read on 2026-12-26: Atkinson and Shiffrin's reports 110 (the draft of their chapter of 1968), section 5.2, and 79 (1965), the pages on free recall, both from
Stanford's Suppes corpus; Murdock's paper of 1962 whole. Postman and Phillips's paper was not read: their figures are Atkinson and
Shiffrin's account of it. The model was fitted to the curves of their Table 1, so the first three cases show that it is built
right, not that it is right. ``first`` is held to the row whose lists were followed by counting, as its setting is; for forty words there
is only Murdock's row, asked for at once, of which the authors left out the last fifteen places. Murdock's fifteen words were not among them.

There is no time loop: what is measured is the engine's :func:`figures`, the numbers the page shows.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import serial_position as engine

_CITE = (
    "R. C. Atkinson and R. M. Shiffrin, “Human Memory: A Proposed System and Its Control Processes”, Technical Report 110, "
    "Institute for Mathematical Studies in the Social Sciences, Stanford University; the draft of the chapter in The Psychology of "
    "Learning and Motivation 2 (1968) 89–195"
)
_URL = "https://suppescorpus.stanford.edu/sites/g/files/sbiybj32751/files/media/file/imsss_110.pdf"

_FIT = Source(
    cite=f"{_CITE}, p. 154",
    url=_URL,
    quote="The parameters giving the best fit to the data were as follows: r = 4, θ = .04, and R = 34. The predictions also are "
    "presented in Table 1.",
)
_BUFFER = Source(
    cite=f"{_CITE}, p. 153",
    url=_URL,
    quote="One by one the initial items fill up the buffer, and thereafter each succeeding item knocks out of the buffer a randomly "
    "chosen item.",
)
_COUNTING = Source(
    cite=f"{_CITE}, p. 153",
    url=_URL,
    quote="In conditions where arithmetic is used following presentation, it is assumed that the arithmetic operations knock items "
    "from the buffer at the same rate as new incoming items.",
)


_EMPTIED = Source(
    cite=f"{_CITE}, p. 154",
    url=_URL,
    quote="The probability of a correct response from the buffer is zero for the results in Table 1 because the contents of the buffer "
    "have been emptied experimentally by intervening arithmetic, or because the recency data (which represents recovery from the "
    "buffer) has been omitted.",
)


def _row(row: str) -> Source:
    return Source(cite=f"{_CITE}, Table 1, p. 157", url=_URL, quote=row)


_MURDOCK = Source(
    cite="B. B. Murdock, “The serial position effect of free recall”, Journal of Experimental Psychology 64 (1962) 482–488, Table 1",
    url="https://doi.org/10.1037/h0045106",
    quote="MEAN NUMBER OF WORDS RECALLED. Group 15-2, N 19, Mean 8.25, SD 1.40",
)


def _setting(words: int, pace_s: float, pause_s: float, place: int) -> dict[str, float | str]:
    return {"words": float(words), "pace_s": pace_s, "pause_s": pause_s, "place": float(place)}


def _figures(words: int, pace_s: float, pause_s: float, place: int) -> engine.Figures:
    return engine.figures(engine.Setup(words, pace_s, pause_s, place))


CASES: tuple[Case, ...] = (
    Case(
        key="first",
        unit="",
        expected=lambda: 0.45,
        measured=lambda: _figures(20, 1.0, 30.0, 1).word.recall,
        # Printed to two decimals: half a hundredth of 0.45 is 1.1 %.
        tolerance=0.012,
        sources=(_row("P-20-1: Point 1, Obs. .47, Pred. .45"), _FIT),
        setting=_setting(20, 1.0, 30.0, 1),
    ),
    Case(
        key="middle",
        unit="",
        expected=lambda: 0.14,
        measured=lambda: _figures(40, 1.0, 30.0, 20).word.recall,
        # Half a hundredth of 0.14 is 3.6 %.
        tolerance=0.036,
        sources=(_row("M-40-1: Asymptote, Obs. .12, Pred. .14, Number of Points 22"), _EMPTIED, _FIT),
        setting=_setting(40, 1.0, 30.0, 20),
    ),
    Case(
        key="gone",
        unit="",
        # The mean of the places from the fourth on, measured; the last place is one of them.
        expected=lambda: 0.22,
        measured=lambda: _figures(20, 1.0, 30.0, 20).word.recall,
        # Half a hundredth of 0.22 is 2.3 %.
        tolerance=0.023,
        sources=(_row("P-20-1: Asymptote, Obs. .22, Pred. .22, Number of Points 17"),),
        setting=_setting(20, 1.0, 30.0, 20),
    ),
    Case(
        key="total",
        unit="",
        expected=lambda: 8.25,
        measured=lambda: _figures(15, 2.0, 0.0, 8).recalled,
        # The model's own error: over Murdock's six groups it is up to 10 % off.
        tolerance=0.1,
        sources=(_MURDOCK,),
        setting=_setting(15, 2.0, 0.0, 8),
    ),
    Case(
        key="kept",
        unit="",
        # Five words come after the tenth of fifteen; each leaves it in place three times out of four.
        expected=lambda: (3 / 4) ** 5,
        measured=lambda: _figures(15, 2.0, 0.0, 10).word.kept,
        tolerance=1e-9,
        sources=(_BUFFER,),
        derived=True,
        setting=_setting(15, 2.0, 0.0, 10),
    ),
    Case(
        key="going",
        unit="s",
        # Four steps until the places are full and the first newcomer pushes, then three more in the mean, were the counting endless;
        # it ends after 26 pushes. A step is two seconds.
        expected=lambda: 2.0 * (4 + 3 * (1 - (3 / 4) ** 26)),
        measured=lambda: _figures(15, 2.0, 30.0, 1).word.going_s,
        tolerance=1e-9,
        sources=(_BUFFER, _COUNTING),
        derived=True,
        setting=_setting(15, 2.0, 30.0, 1),
    ),
)
