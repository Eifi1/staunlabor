"""It says red and it is blue, checked: Stroop's own increase, 74.3 %, against his
summary; the model with nothing but the colour to see, against the gambler's ruin with an
unfair coin (its mistakes) and Wald's equation (its mean time); the moment a clashing word stops
pulling harder than the colour, and the delay it leaves behind, against what equations 3 and 4
of Lee and Sewell's revised diffusion model for conflict tasks give by hand (both derived).

Read on 2026-12-23: Stroop 1935 at York University's Classics (its tables are pictures there and
were not read; the figures are those of its text), Lee and Sewell 2024 at Europe PMC, English
Wikipedia's "Gambler's ruin" and "Wald's equation". What is measured is the
engine's walk, carried on step by step, never its closed forms.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import stroop_effect as engine

_STROOP = Source(
    cite="J. R. Stroop, “Studies of interference in serial verbal reactions”, Journal of Experimental Psychology 18 "
    "(1935) 643–662, Summary, 2 (Classics in the History of Psychology, York University)",
    url="https://psychclassics.yorku.ca/Stroop/",
    quote="But the interference of conflicting word stimuli upon the time for naming 100 colors (each color being the "
    "print of a word which names another color) caused an increase of 47.0 seconds or 74.3 percent of the normal time "
    "for naming colors printed in squares.",
)
_RUIN = Source(
    cite="Wikipedia, “Gambler's ruin”, §Unfair coin flipping",
    url="https://en.wikipedia.org/wiki/Gambler%27s_ruin",
    quote="In the event of an unfair coin, where player one wins each toss with probability p, and player two wins "
    "with probability q = 1 − p, then the probability of each ending penniless is: "
    "P₁ = (1 − (p/q)^n₂)/(1 − (p/q)^(n₁+n₂))",
)
_WALD = Source(
    cite="Wikipedia, “Wald's equation”, §Basic version",
    url="https://en.wikipedia.org/wiki/Wald%27s_equation",
    quote="Suppose that N and the Xₙ have finite expectations. Then E[X₁ + … + X_N] = E[N] E[X₁].",
)
_RDMC = Source(
    cite="P.-S. Lee, D. K. Sewell, “A revised diffusion model for conflict tasks”, Psychonomic Bulletin & Review 31 "
    "(2024) 1–31, equations 3 and 4",
    url="https://doi.org/10.3758/s13423-023-02288-0",
    quote="we model changes in automatic channel activation weight using an exponential decay function, "
    "w_a(t) = A₀e^(−kt) and set controlled channel activation to w_c(t) = 1 − w_a(t)",
)

#: Only the colour, from the start: a constant lean of 0.1 and a barrier of 10; of 0.2 and 15.
_WEAK = engine.Reader(word=0.0, colour=0.1, first=0.0, barrier=10)
_PLAIN = engine.Reader(word=0.0, first=0.0)
#: The page's start, and the same reader with the barrier as far as the page's slider goes.
_START = engine.Reader()
_CAREFUL = engine.Reader(barrier=25)


def _setting(r: engine.Reader) -> dict[str, float | str]:
    return {"word": r.word, "colour": r.colour, "first": r.first, "shift_ms": r.shift_ms, "barrier": r.barrier}


def _ruined(up: float, stake: int) -> float:
    odds = up / (1 - up)
    return (1 - odds**stake) / (1 - odds ** (2 * stake))


def _lowest_ms() -> float:
    path = engine.middle_path(_START, False)
    return engine.STEP_MS * path.index(min(path))


CASES: tuple[Case, ...] = (
    Case(
        key="stroop",
        unit="%",
        expected=lambda: 74.3,
        measured=engine.increase_pct,
        tolerance=1e-3,
        sources=(_STROOP,),
        setting=_setting(_START),
    ),
    Case(
        key="wrong",
        unit="%",
        expected=lambda: 100 * _ruined(0.55, 10),
        measured=lambda: 100 * engine.heap(_WEAK, False).wrong,
        tolerance=1e-6,
        sources=(_RUIN,),
        setting=_setting(_WEAK),
    ),
    Case(
        key="time",
        unit="ms",
        # The sum at the end is +15 or −15; a step brings 0.2 on average.
        expected=lambda: 300 + 5 * 15 * (1 - 2 * _ruined(0.6, 15)) / 0.2,
        measured=lambda: engine.heap(_PLAIN, True).mean_ms,
        tolerance=1e-6,
        sources=(_WALD, _RUIN),
        setting=_setting(_PLAIN),
        derived=True,
    ),
    Case(
        key="turn",
        unit="ms",
        # 0.8·e^(−t/T)·(0.3 + 0.2) = 0.2; the walk goes in steps of 5 ms.
        expected=lambda: 80 * math.log(0.8 * (0.3 + 0.2) / 0.2),
        measured=_lowest_ms,
        tolerance=0.1,
        sources=(_RDMC,),
        setting=_setting(_START),
        derived=True,
    ),
    Case(
        key="delay",
        unit="ms",
        expected=lambda: 2 * 0.8 * 0.3 * 80 / 0.2,
        measured=lambda: engine.figures(_CAREFUL).delay_ms,
        tolerance=0.05,
        sources=(_RDMC,),
        setting=_setting(_CAREFUL),
        derived=True,
    ),
)
