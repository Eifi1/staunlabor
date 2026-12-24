"""The beat in the head, checked: how neighbouring intervals are related if only the hand scatters (Wing and
Kristofferson's −1/2), and by hand for a clock and a hand alike (derived); the slope of the variance over the
square of the beat for Baer et al.'s musicians and the mean interval of their untrained tappers; the scatter about the click against
Delignières et al.'s measured one; and the drift alone, against the variances carried on beat by beat (derived).

Read on 2026-12-24: Wing and Kristofferson 1973 whole (the publisher's scan; the quote's Greek letters set right by
hand against the page); Baer et al. 2013, van der Steen and Keller 2013 and Delignières, Torre and Lemoine 2009 in Europe PMC's
text, in the parts used. What is measured is the engine's :func:`figures`.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import beat_keeping as engine

_WING = "A. M. Wing, A. B. Kristofferson, “Response delays and the timing of discrete motor responses”, Perception & "
_WING_URL = "https://doi.org/10.3758/BF03198607"
_HALF = Source(
    cite=_WING + "Psychophysics 14 (1973) 5–12, p. 6",
    url=_WING_URL,
    quote="For example, the special case for which the timekeeper has no variability (σ_C² = 0) would lead to ρ_I(1) of "
    "negative one half.",
)
_CORRELATION = Source(
    cite=_WING + "Psychophysics 14 (1973) 5–12, p. 5",
    url=_WING_URL,
    quote="Thus, for the two-process timing mechanism, the lag one serial correlation is given by: "
    "ρ_I(1) = −σ_D²/(σ_C² + 2σ_D²)",
)
_BAER = (
    "L. H. Baer, J. L. N. Thibodeau, T. M. Gralnick, K. Z. H. Li, V. B. Penhune, “The role of musical training in "
    "emergent and event-based timing”, Frontiers in Human Neuroscience 7 (2013) 191, "
)
_BAER_URL = "https://doi.org/10.3389/fnhum.2013.00191"
_SLOPE = Source(
    cite=_BAER + "Results",
    url=_BAER_URL,
    quote="Pairwise comparisons showed that musicians had significantly smaller slopes than non-musicians for tapping "
    "(M = 0.00124 and 0.00236 respectively; p < 0.05",
)
_PLOT = Source(
    cite=_BAER + "Methods",
    url=_BAER_URL,
    quote="It can be shown that by plotting the variance against the square of the interval duration, the slope of the "
    "resulting line gives an estimate of the variance that is related to timing",
)
_PACE = Source(
    cite=_BAER + "Table 1, non-musicians, tapping, 700 ms, unpaced",
    url=_BAER_URL,
    quote="675.18 (34.88)",
)
_TOGETHER = Source(
    cite="D. Delignières, K. Torre, L. Lemoine, “Long-range correlation in synchronization and syncopation tapping: a linear "
    "phase correction model”, PLoS ONE 4 (2009) e7822, Table 1, experimental, synchronization",
    url="https://doi.org/10.1371/journal.pone.0007822",
    quote="44.45 (±14.63)",
)
_CATCH = Source(
    cite="M. C. van der Steen, P. E. Keller, “The ADaptation and Anticipation Model (ADAM) of sensorimotor "
    "synchronization”, Frontiers in Human Neuroscience 7 (2013) 253, Figure 2",
    url="https://doi.org/10.3389/fnhum.2013.00253",
    quote="In the examples, α and β are both equal to 0.5, which is a value that fits within the typical range of "
    "empirical α and β estimates (0.2–0.8).",
)

_START = engine.Tapper()
_HAND = engine.Tapper(clock_pct=0.0, hand_ms=10.0)
_ALIKE = engine.Tapper(beat_ms=400.0, clock_pct=5.0, hand_ms=20.0)
_MUSICIAN = engine.Tapper(beat_ms=850.0, clock_pct=3.52)
_SHORT = engine.Tapper(tempo_pct=-3.55)
_SLOWER = engine.Tapper(beat_ms=800.0)


def _setting(t: engine.Tapper) -> dict[str, float | str]:
    return {
        "beat_ms": t.beat_ms,
        "clock_pct": t.clock_pct,
        "hand_ms": t.hand_ms,
        "catch": t.catch,
        "tempo_pct": t.tempo_pct,
    }


def _related(t: engine.Tapper) -> float:
    related = engine.figures(t).related
    assert related is not None
    return related


def _slope() -> float:
    """The variance of the intervals at 400 and 850 ms, its rise over that of the beat's square."""
    fast = engine.figures(engine.Tapper(beat_ms=400.0, clock_pct=_MUSICIAN.clock_pct)).interval_ms
    return (engine.figures(_MUSICIAN).interval_ms ** 2 - fast**2) / (850**2 - 400**2)


def _carried() -> float:
    """The start's variances carried on beat by beat: long with the click, then 30 beats without."""
    clock, hand, own = (0.0486 * 700) ** 2, 5.0**2, 0.0
    for _ in range(200):
        own = 0.25 * own + 0.25 * hand + clock
    for _ in range(30):
        own += clock
    return math.sqrt(own + hand)


CASES: tuple[Case, ...] = (
    Case(
        key="half",
        unit="",
        expected=lambda: -0.5,
        measured=lambda: _related(_HAND),
        tolerance=1e-12,
        sources=(_HALF,),
        setting=_setting(_HAND),
    ),
    Case(
        key="alike",
        unit="",
        # The clock 5 % of 400 ms = 20 ms, the hand 20 ms: −400/(400 + 800) = −1/3.
        expected=lambda: -1 / 3,
        measured=lambda: _related(_ALIKE),
        tolerance=1e-12,
        sources=(_CORRELATION,),
        derived=True,
        setting=_setting(_ALIKE),
    ),
    Case(
        key="slope",
        unit="",
        expected=lambda: 0.00124,
        measured=_slope,
        # The page's share has two decimals: 0.0352² = 0.001239, 0.08 % less.
        tolerance=0.001,
        sources=(_SLOPE, _PLOT),
        setting=_setting(_MUSICIAN),
    ),
    Case(
        key="pace",
        unit="ms",
        expected=lambda: 675.18,
        measured=lambda: engine.figures(_SHORT).pace_ms,
        # The slider's −3.55 % gives 675.15 ms.
        tolerance=1e-4,
        sources=(_PACE,),
        setting=_setting(_SHORT),
    ),
    Case(
        key="together",
        unit="ms",
        expected=lambda: 44.45,
        measured=lambda: engine.figures(_SLOWER).together_ms,
        # Ten people whose scatters differ by 14.63 ms: their mean is known to 14.63/√10 = 4.6 ms, 10.4 %.
        tolerance=0.104,
        sources=(_TOGETHER, _CATCH),
        setting=_setting(_SLOWER),
    ),
    Case(
        key="alone",
        unit="ms",
        expected=_carried,
        measured=lambda: engine.figures(_START).alone_ms,
        tolerance=1e-9,
        sources=(_CORRELATION, _CATCH),
        derived=True,
        setting=_setting(_START),
    ),
)
