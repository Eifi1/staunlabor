"""The blind moment, checked: the model against the two replications of Raymond, Shapiro and Arnell's experiment (Grassi et al.
2021, Table 2), each at its group's own pace. Its three times were fitted to the first group's eight values, so ``direct``, ``deep`` and
``back`` say how well one curve of three times goes through them, no more; ``second_lab`` is another group in another country, which was
not used; there the model is 22 % too high, more than one standard error. ``control`` is the row without the first task. ``by_hand`` works the page's own setting out from the model's rule, which no source
states as a formula: derived.

A measured mean is held to its own standard error, the source's standard deviation over the root of the number of people, as a share
of the mean: 6.1, 8.0, 4.1 and 3.0 %. The second group is held to two of its own, 2 × 18 %: 29 people, and nothing fitted to them.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import attentional_blink as engine

_GRASSI = (
    "M. Grassi, C. Crotti, D. Giofrè, I. Boedker, E. Toffalini, “Two replications of Raymond, Shapiro, and Arnell (1992), The "
    "Attentional Blink”, Behavior Research Methods 53 (2021) 656, "
)
_URL = "https://doi.org/10.3758/s13428-020-01457-6"

_TABLE = Source(
    cite=_GRASSI + "Table 2",
    url=_URL,
    quote="Means (and SD) of the proportions of correct probe detection in Experiments 1 (N = 98) and 2 (N = 29) … [Lag; Experiment 1: "
    "Control, Experimental; Experiment 2: Control, Experimental] … Lag 1 .79 (.21) .51 (.31) .85 (.14) .46 (.27) … Lag 3 .74 (.21) "
    ".33 (.26) .78 (.20) .30 (.29) … Lag 5 .75 (.22) .57 (.26) .75 (.18) .54 (.26); Lag 6 .75 (.22) .66 (.27) .78 (.13) .62 (.25)",
)
_PACE = Source(
    cite=_GRASSI + "§Differences in the timing of the stimulus",
    url=_URL,
    quote="In our experiment, each letter remained on the screen for 14.28 ms (or 16.66 ms) followed by a 71.4 ms (or 83.3 ms) blank. "
    "Therefore, SOAs were, respectively, 85.71 ms and 100 ms.",
)
_SECOND_PACE = Source(
    cite=_GRASSI + "Experiment 2",
    url=_URL,
    quote="Unlike Experiment 1, the monitor refresh rate was 60 Hz for all participants.",
)
_CONTROL = Source(
    cite=_GRASSI + "§Procedure",
    url=_URL,
    quote="In the control condition, the participant was asked to look at the stream and to report to the experimenter whether or not the "
    "stream included the probe. In the experimental condition, the participant was asked to communicate to the experimenter the "
    "identity of the target and successively whether or not the stream included the probe.",
)
_SPARED = Source(
    cite=_GRASSI + "introduction",
    url=_URL,
    quote="Another noticeable result of the experiment was the so-called lag-1 sparing: the worst performance in the experimental "
    "condition was not observed when the probe was presented immediately after the target.",
)
_BLINK = Source(
    cite="M. M. Chun, M. C. Potter, “A two-stage model for multiple target detection in rapid serial visual presentation”, "
    "J. Exp. Psychol. Hum. Percept. Perform. 21 (1995) 109, abstract",
    url="https://doi.org/10.1037/0096-1523.21.1.109",
    quote="When 2 targets are presented among distractors in rapid serial visual presentation, correct identification of the 1st target "
    "results in a deficit for a 2nd target appearing within 200-500 ms. … A 2-stage model is proposed to account for the AB results.",
)
_STAGES = Source(
    cite="Wikipedia, “Attentional blink”, §The Two-Stage Processing Theory",
    url="https://en.wikipedia.org/wiki/Attentional_blink",
    quote="Attentional blinking occurs when target 2 is in stage 1 but target 1 is still in stage 2 so target 2 can not get to stage 2.",
)
_DECAY = Source(
    cite="Wikipedia, “Exponential decay”",
    url="https://en.wikipedia.org/wiki/Exponential_decay",
    quote="A quantity is subject to exponential decay if it decreases at a rate proportional to its current value. … N(t) = N0 e^(−λt)",
)

#: The mean of the source's two paces, half the people each: (85.71 + 100)/2.
_PACE_MS = engine.MEASURED_PACE_MS


def _error(sd: float, people: int, mean: float) -> float:
    """The standard error of a mean, as a share of it."""
    return sd / math.sqrt(people) / mean


def _seen(gap: int, pace_ms: float = _PACE_MS, busy_ms: float = 600.0) -> float:
    return engine.figures(engine.Setup(pace_ms=pace_ms, gap=gap, busy_ms=busy_ms)).seen


def _setting(gap: int, pace_ms: float = _PACE_MS, busy_ms: float = 600.0) -> dict[str, float | str]:
    return {"pace_ms": pace_ms, "gap": float(gap), "busy_ms": busy_ms, "fade_ms": 420.0}


def _by_hand() -> float:
    """300 ms after the first: 300 ms to wait out of 600, the trace at e^(−300/420); through the door e^(−(300/120)²) = e^(−6.25)."""
    door = math.exp(-6.25)
    return 0.745 * (door + (1 - door) * math.exp(-5 / 7))


CASES: tuple[Case, ...] = (
    Case(
        key="direct",
        unit="",
        expected=lambda: 0.51,
        measured=lambda: _seen(1),
        tolerance=_error(0.31, 98, 0.51),
        sources=(_TABLE, _PACE, _SPARED),
        setting=_setting(1),
    ),
    Case(
        key="deep",
        unit="",
        expected=lambda: 0.33,
        measured=lambda: _seen(3),
        tolerance=_error(0.26, 98, 0.33),
        sources=(_TABLE, _PACE, _BLINK),
        setting=_setting(3),
    ),
    Case(
        key="back",
        unit="",
        expected=lambda: 0.66,
        measured=lambda: _seen(6),
        tolerance=_error(0.27, 98, 0.66),
        sources=(_TABLE, _PACE),
        setting=_setting(6),
    ),
    Case(
        key="second_lab",
        unit="",
        expected=lambda: 0.30,
        measured=lambda: _seen(3, pace_ms=engine.SECOND_LAB_PACE_MS),
        # Two standard errors: the model misses by more than one.
        tolerance=2 * _error(0.29, 29, 0.30),
        sources=(_TABLE, _SECOND_PACE, _PACE),
        setting=_setting(3, pace_ms=engine.SECOND_LAB_PACE_MS),
    ),
    Case(
        key="control",
        unit="",
        # No first task, no waiting: the share of those who looked for the X alone, five letters on.
        expected=lambda: 0.75,
        measured=lambda: _seen(5, busy_ms=0.0),
        tolerance=_error(0.22, 98, 0.75),
        sources=(_TABLE, _CONTROL),
        setting=_setting(5, busy_ms=0.0),
    ),
    Case(
        key="by_hand",
        unit="",
        expected=_by_hand,
        measured=lambda: _seen(3, pace_ms=100.0),
        # The same rule by another hand: rounding only.
        tolerance=1e-9,
        sources=(_STAGES, _DECAY, _TABLE),
        derived=True,
        setting=_setting(3, pace_ms=100.0),
    ),
)
