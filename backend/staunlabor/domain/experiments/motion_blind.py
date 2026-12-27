"""The dots that vanish when all else turns (the page ``vanishingdots``): motion-induced blindness.

Y. Bonneh, A. Cooperman and D. Sagi described it in 2001: still, bright dots go out of sight for a second or two while a
pattern moves round them. The page lets the reader watch and tell when a dot is gone, and sets beside it what five
persons told in a laboratory (Y. Bonneh, T. Donner, A. Cooperman, D. Heeger, D. Sagi, *PLoS ONE* 9(3), e92894, 2014,
experiment 2, figure 3 as corrected in e101913): one dot, seven brightnesses, a pattern that turns fast, turns slowly, stands
still, or is not there.

**The study's numbers** (:func:`study`). It prints no table; the shares and the numbers a minute were read off the corrected
figure, to a tenth of an event a minute and a hundredth of the time.

**From two numbers all** (:func:`figures`). With ``p`` the share of the time a dot is gone and ``N`` how often a minute it
goes, it is gone for ``60 p/N`` seconds and seen for ``60 (1 − p)/N`` on average.

**Three dots.** The study showed one. The authors write that patterns vanish independently of one another; taking that at its
word, at least one of ``n`` dots is gone for ``1 − (1 − p)ⁿ`` of the time and all for ``pⁿ``, and a time without all of them
begins ``n N (1 − p)ⁿ⁻¹`` times a minute: whenever one goes while the others stand.

**A minute by lot** (:func:`minute`). Each dot is seen and gone by turns, each time for an exponentially distributed while,
the simplest chance there is (the authors' own model in *J. Vision* 10(14):22, 2010, is a Poisson process too, which the
eye's small jumps alter; the measured whiles were distributed like a gamma).

**The reader's own run** (:func:`read`): the share, the number and the mean while of what he told.

**What it leaves out.** Why a dot goes: the brain weighs the still against the moving, but how is not settled. The dot's size,
its distance from the middle, the small jumps of the eye that tend to bring it back, how far persons differ, and the time a
finger needs.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass

from staunlabor.domain.experiments.random_walk import uniforms

#: How the pattern turns: turns a second. ``none`` is no pattern at all, only the dots.
TURNS_PER_S = {"fast": 0.37, "slow": 0.023, "static": 0.0, "none": 0.0}

#: The brightness steps: each lifts the dot's light above the ground's by 0.15 of a decade.
STEPS = (1, 7)
STEP_DECADES = 0.15
#: How many dots the page can show.
DOTS = (1, 3)
#: The picture's width on the reader's screen, cm, and a dot's, degrees.
WIDE_CM = (4.0, 40.0)
DOT_DEG = (0.3, 1.2)

#: The study's picture, degrees at the eye: a dot's distance from the middle, a cross and its spacing, and the empty disc
#: round a dot and round the middle. The page's picture shows this many degrees.
OUT_DEG = 5.45
CROSS_DEG = 0.8
SPACING_DEG = 1.2
CLEAR_DEG = 1.8
PICTURE_DEG = 15.0

#: The reader's run, s; one that he ends sooner than this tells nothing.
LENGTH_S = 30.0
LEAST_S = 10.0
#: The whiles drawn for one dot of a lot's minute: many times those that fit.
WHILES = 80

#: Figure 3 d and b, corrected: the share of the time the dot was gone, percent, and how often a minute it went, by step.
SHARES_PCT = {
    "fast": (58, 47, 39, 31, 26, 25, 25),
    "slow": (57, 44, 37, 22, 15, 10, 10),
    "static": (52, 34, 22, 12, 7, 6, 3),
    "none": (33, 23, 15, 10, 6, 5, 4),
}
RATES = {
    "fast": (6.6, 7.7, 8.3, 8.8, 9.0, 9.2, 10.9),
    "slow": (4.8, 4.8, 5.3, 5.5, 5.5, 4.3, 4.5),
    "static": (4.1, 3.7, 4.2, 3.5, 2.8, 2.8, 1.7),
    "none": (4.8, 4.3, 4.1, 3.1, 2.2, 2.7, 2.2),
}


@dataclass(frozen=True)
class Setup:
    pattern: str = "fast"
    #: The dot's brightness, 1 to 7.
    step: int = 7
    #: n: one dot, as in the study, or three.
    dots: int = 3
    #: w: how wide the picture is on the reader's screen.
    wide_cm: float = 15.0
    #: How wide a dot is drawn. The study tried one size only, so no number follows it.
    dot_deg: float = 0.6

    def __post_init__(self) -> None:
        if self.pattern not in TURNS_PER_S:
            raise ValueError("the pattern turns fast or slow, is static, or none")
        if self.step not in range(STEPS[0], STEPS[1] + 1):
            raise ValueError(f"a brightness step {STEPS[0]} to {STEPS[1]}")
        if self.dots not in DOTS:
            raise ValueError("one dot or three")
        for name, value, (low, high) in (
            ("the picture is", self.wide_cm, WIDE_CM),
            ("a dot is", self.dot_deg, DOT_DEG),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} {low:g} to {high:g} wide")


# ── the laboratory ───────────────────────────────────────────────────────────


@dataclass(frozen=True)
class Told:
    step: int
    #: p: the share of the time the dot was gone.
    share: float
    #: N: how often a minute it went.
    per_min: float


def study(pattern: str) -> tuple[Told, ...]:
    """The seven brightnesses with one pattern."""
    rows = zip(SHARES_PCT[pattern], RATES[pattern], strict=True)
    return tuple(Told(step, pct / 100, rate) for step, (pct, rate) in enumerate(rows, start=STEPS[0]))


@dataclass(frozen=True)
class VanishingdotsFigures:
    #: Of the time, at least one of the dots shown is gone; how often a minute that begins; how long it lasts, and how long
    #: all are seen in between, on average. With one dot this is the study's dot.
    share: float
    per_min: float
    gone_s: float
    seen_s: float
    #: Of the time, all the dots shown are gone at once.
    all_share: float
    #: One turn of the pattern, None if it stands, and how fast it goes past the dots.
    turn_s: float | None
    past_deg_s: float
    #: How far from the screen the picture has the study's angles.
    away_cm: float


def figures(s: Setup) -> VanishingdotsFigures:
    one = study(s.pattern)[s.step - 1]
    seen = 1 - one.share
    share = 1 - seen**s.dots
    per_min = s.dots * one.per_min * seen ** (s.dots - 1)
    turns = TURNS_PER_S[s.pattern]
    return VanishingdotsFigures(
        share=share,
        per_min=per_min,
        gone_s=60 * share / per_min,
        seen_s=60 * (1 - share) / per_min,
        all_share=one.share**s.dots,
        turn_s=1 / turns if turns > 0 else None,
        past_deg_s=2 * math.pi * OUT_DEG * turns,
        away_cm=s.wide_cm / (2 * math.tan(math.radians(PICTURE_DEG / 2))),
    )


# ── times without a dot ──────────────────────────────────────────────────────

#: From when to when a dot is gone, seconds from the start.
Span = tuple[float, float]


@dataclass(frozen=True)
class Reading:
    share: float
    count: int
    per_min: float
    #: The mean while; None if nothing was ever gone.
    gone_s: float | None


def read(spans: Sequence[Span], length_s: float) -> Reading:
    """What a run of ``length_s`` comes to, its spans in order and apart."""
    if not (math.isfinite(length_s) and length_s >= LEAST_S):
        raise ValueError(f"a run of at least {LEAST_S:g} s")
    before = 0.0
    for start, end in spans:
        if not before <= start <= end <= length_s:
            raise ValueError("the times gone lie in order inside the run")
        before = end
    total = sum(end - start for start, end in spans)
    count = len(spans)
    return Reading(total / length_s, count, 60 * count / length_s, total / count if count else None)


def minute(s: Setup, seed: int) -> tuple[tuple[Span, ...], ...]:
    """A run of the reader's length by lot, for each dot shown: when it is gone. Every dot is there at the start."""
    one = study(s.pattern)[s.step - 1]
    means = (60 * (1 - one.share) / one.per_min, 60 * one.share / one.per_min)
    draws = uniforms(seed, WHILES * s.dots)
    out = []
    for dot in range(s.dots):
        now = 0.0
        spans: list[Span] = []
        for i in range(WHILES):
            # 1 − u lies above naught, whatever is drawn.
            then = now - means[i % 2] * math.log(1 - draws[dot * WHILES + i])
            if i % 2 == 1:
                spans.append((now, min(then, LENGTH_S)))
            now = then
            if now >= LENGTH_S:
                break
        out.append(tuple(spans))
    return tuple(out)


def together(dots: Sequence[Sequence[Span]]) -> tuple[Span, ...]:
    """When at least one of the dots is gone: their spans laid over one another."""
    out: list[Span] = []
    for start, end in sorted(span for spans in dots for span in spans):
        if out and start <= out[-1][1]:
            out[-1] = (out[-1][0], max(out[-1][1], end))
        else:
            out.append((start, end))
    return tuple(out)
