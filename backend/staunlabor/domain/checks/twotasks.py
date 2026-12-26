"""Two things at once, checked: the mixing cost of Hirsch and others' means and the 81 ms their second of two tasks lost by a change, the
slope of −1 with which a second answer gains from a later card (Sigman and Dehaene 2006), and, derived from the bottleneck as Sigman and
Dehaene state it in 2005, the second answer of two cards at once and the delay from which nothing waits; last, how many cards of the mixed
block bring a new question.

Read on 2026-12-26: Hirsch and others 2018 at PubMed Central, both papers of Sigman and Dehaene at PLoS Biology, English Wikipedia's "Task
switching (psychology)". What is measured is the engine's second answer and its cards, never its closed form for the delay.
"""

from __future__ import annotations

from dataclasses import asdict, replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import task_switching as engine

_HIRSCH = (
    "P. Hirsch, S. Nolden, M. Declerck, I. Koch, “Common Cognitive Control Processes Underlying Performance in Task-Switching and Dual-Task "
    "Contexts”, Advances in Cognitive Psychology 14 (2018) 62–74, "
)
_HIRSCH_URL = "https://doi.org/10.5709/acp-0239-y"
_MIXING = Source(
    cite=_HIRSCH + "Task-Switching Performance",
    url=_HIRSCH_URL,
    quote="Response times were higher in repetition trials of mixed-task blocks than in single-task trials (800 ms vs. 733 ms) and with "
    "short RSI than with long RSI (807 ms vs. 726 ms), reflecting mixing costs of 67 ms and an RSI effect of 81 ms.",
)
_SECOND = Source(
    cite=_HIRSCH + "Dual-Task Performance",
    url=_HIRSCH_URL,
    quote="reflecting slower responses in T1-T2 switch trials than in T1-T2 repetition trials (1,220 ms vs. 1,139 ms), and thus, switch costs "
    "in T2 of 81 ms.",
)
_SHIFT = Source(
    cite=_HIRSCH + "Task set shifting",
    url=_HIRSCH_URL,
    quote="For response-selection bottleneck models, this finding means that shifting occurs after response selection for T1 and before "
    "response selection for T2",
)
_SLOPE = Source(
    cite="M. Sigman, S. Dehaene, “Dynamics of the Central Bottleneck: Dual-Task and Task Uncertainty”, PLoS Biology 4 (2006) e220, Introduction",
    url="https://doi.org/10.1371/journal.pbio.0040220",
    quote="As SOA increases, the response time to the second task decreases with a slope of −1 until a non-interference regime is reached",
)
_BOTTLENECK = Source(
    cite="M. Sigman, S. Dehaene, “Parsing a Cognitive Task: A Characterization of the Mind's Bottleneck”, PLoS Biology 3 (2005) e37, Figure 1",
    url="https://doi.org/10.1371/journal.pbio.0030037",
    quote="The perceptual and motor stages are fixed and can be carried out in parallel with stages of another task, while the central stage "
    "consists of a noisy integration (a random walk) until a decision threshold is reached. The central stage of task 2 cannot start until "
    "the central stage of task 1 is finished.",
)
_RUNS = Source(
    cite="Wikipedia, “Task switching (psychology)”, §Rogers and Monsell (1995) alternating-task procedure",
    url="https://en.wikipedia.org/wiki/Task_switching_(psychology)",
    quote="the alternating-runs procedure was introduced in which subjects alternate between short runs of different tasks (e.g., AABBAABB)",
)

_START = engine.Pair()
_LATER = engine.Pair(delay_ms=100.0)
_CHANGE = engine.Pair(delay_ms=100.0, switch_ms=81.0)


def _from_the_change() -> float:
    return engine.figures(_CHANGE).second_ms - engine.figures(replace(_CHANGE, switch_ms=0.0)).second_ms


def _first_free_ms() -> float:
    alone = engine.figures(_START).alone_ms
    return float(next(ms for ms in range(1001) if engine.second_ms(_START, ms) == alone))


def _new_pct() -> float:
    mixed = [card.kind for card in engine.session(engine.EXHIBIT_SEED, 32) if card.kind in ("same", "new")]
    return 100 * mixed.count("new") / len(mixed)


CASES: tuple[Case, ...] = (
    Case(
        key="mixing",
        unit="ms",
        expected=lambda: 67.0,
        measured=lambda: engine.published().mixing_ms,
        tolerance=1e-6,
        sources=(_MIXING,),
        setting=asdict(_START),
    ),
    Case(
        key="change",
        unit="ms",
        expected=lambda: 81.0,
        measured=_from_the_change,
        tolerance=1e-6,
        sources=(_SECOND, _SHIFT),
        setting=asdict(_CHANGE),
    ),
    Case(
        key="slope",
        unit="ms",
        # From a delay of 100 ms to one of 300 ms, both short of the 380 ms from which nothing waits.
        expected=lambda: 200.0,
        measured=lambda: engine.second_ms(_LATER, 100.0) - engine.second_ms(_LATER, 300.0),
        tolerance=1e-6,
        sources=(_SLOPE,),
        setting=asdict(_LATER),
    ),
    Case(
        key="second",
        unit="ms",
        expected=lambda: 200.0 + 300.0 + 80.0 + 300.0 + 200.0,
        measured=lambda: engine.figures(_START).second_ms,
        tolerance=1e-6,
        sources=(_BOTTLENECK, _SHIFT),
        setting=asdict(_START),
        derived=True,
    ),
    Case(
        key="free",
        unit="ms",
        expected=lambda: 300.0 + 80.0,
        measured=_first_free_ms,
        tolerance=1e-6,
        sources=(_BOTTLENECK, _SHIFT),
        setting=asdict(engine.Pair(delay_ms=380.0)),
        derived=True,
    ),
    Case(
        key="runs",
        unit="%",
        expected=lambda: 50.0,
        measured=_new_pct,
        tolerance=1e-6,
        sources=(_RUNS,),
        setting=asdict(_START),
        derived=True,
    ),
)
