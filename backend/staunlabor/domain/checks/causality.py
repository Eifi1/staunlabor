"""Did it push, checked: a direct push and a tenth of a second, in two groups, against the study the model is fitted to; the share of all
films judged "caused" against another study of other people; the limit by halving; the momentum that is lacking when the way bends; how far a tossed coin gets, by counting.

Read on 2026-12-28: A. J. Woods, M. Lehet, A. Chatterjee (Frontiers in Psychology 3:371, 2012) and B. Straube, A. Chatterjee (Frontiers in Human
Neuroscience 4:28, 2010), both whole at Europe PMC; Wikipedia, "Momentum", "Psychometric function" and "Fair coin". For the page's text also P. White,
"Michotte's research on perceptual impressions of causality: a registered replication study" (Royal Society Open Science 2025) and K. Meding and
others, "Phenomenal Causality and Sensory Realism" (i-Perception 2020). Scholl and Tremoulet (2000) was not read (only its record is open) and is
not cited.

The first three cases hold the fit to numbers it was fitted to: they say how well a smooth curve does, not that it is right. The fourth is not
fitted. The expected values are the studies' percentages or worked here by hand, never by the engine's code.
"""

from __future__ import annotations

import itertools
import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import causal_launch as engine

_WOODS_CITE = (
    "A. J. Woods, M. Lehet, A. Chatterjee, “Context Modulates the Contribution of Time and Space in Causal Inference”"
)
_WOODS_URL = "https://doi.org/10.3389/fpsyg.2012.00371"


def _table(row: str) -> Source:
    return Source(
        cite=f"{_WOODS_CITE}, Table 2 (angle, delay, experiments 1, 2 and 3)",
        url=_WOODS_URL,
        quote=f"Percent of parameter combinations judged causal by experiment. {row}",
    )


_FILMS = Source(
    cite=f"{_WOODS_CITE}, Materials",
    url=_WOODS_URL,
    quote="Temporal contiguity was parametrically varied between the contact of the blue ball and initial movement of the red ball (seven time "
    "delays: 0, 33, 67, 100, 133, 200, 267 ms). Spatial continuity was parametrically varied by changing the angle of egress of the red ball "
    "(seven angles: 0°, 7.5°, 15°, 22.5°, 30°, 45°, and 60°).",
)
_STRAUBE = Source(
    cite="B. Straube, A. Chatterjee, “Space and Time in Perceptual Causality”, Behavioral results",
    url="https://doi.org/10.3389/fnhum.2010.00028",
    quote="Participants judged about half the events as causal (mean = 51.03%, SD 16%; range 15.31–85.57%).",
)
_HALF = Source(
    cite="Wikipedia, “Psychometric function”",
    url="https://en.wikipedia.org/wiki/Psychometric_function",
    quote="Third, the threshold is identified with the p(yes) = .5, which is just a conventional and arbitrary choice.",
)
_MOMENTUM = Source(
    cite="Wikipedia, “Momentum”, Conservation",
    url="https://en.wikipedia.org/wiki/Momentum",
    quote="In a closed system (one that does not exchange any matter with its surroundings and is not acted on by external forces) the total "
    "momentum remains constant.",
)
_COIN = Source(
    cite="Wikipedia, “Fair coin”",
    url="https://en.wikipedia.org/wiki/Fair_coin",
    quote="In probability theory and statistics, a sequence of independent Bernoulli trials with probability 1/2 of success on each trial is "
    "metaphorically called a fair coin.",
)


def _of(wait_ms: float, angle_deg: float = 0.0, group: int = 2) -> engine.Figures:
    return engine.figures(engine.Setup(wait_ms, angle_deg, group))


def _setting(wait_ms: float, angle_deg: float = 0.0, group: int = 2) -> dict[str, float | str]:
    return {"wait_ms": wait_ms, "angle_deg": angle_deg, "group": group}


def _all_films() -> float:
    """The first group's share over the study's 49 films, each as often as every other."""
    films = [(wait, angle) for wait in engine.WAITS_MS for angle in engine.ANGLES_DEG]
    return 100 * sum(_of(wait, angle).share for wait, angle in films) / len(films)


def _limit_by_halving() -> float:
    """The first group's limit straight on, ms: the wait at which 15.7 % and the logistic share of the rest make one half."""
    low, high = 0.0, 1000.0
    for _ in range(60):
        middle = (low + high) / 2
        if 0.157 + 0.843 / (1 + math.exp(middle / 60 - 2.35)) > 0.5:
            low = middle
        else:
            high = middle
    return low


def _lacking() -> float:
    """After less before, as arrows: the red ball's at 60° to the blue one's, both one long; percent."""
    right, up = math.cos(math.pi / 3) - 1, math.sin(math.pi / 3)
    return 100 * math.hypot(right, up)


def _tossed() -> float:
    """Every way seven tosses can fall, one for each wait: the share without a "pushed" after a "not", percent."""
    ways = list(itertools.product((True, False), repeat=len(engine.WAITS_MS)))
    return 100 * sum(list(way) == sorted(way, reverse=True) for way in ways) / len(ways)


def _guessed() -> float:
    """The engine's share for a reader who answers once for each wait and never contradicts himself, percent."""
    return 100 * engine.own_limit([(wait, wait < 120.0) for wait in engine.WAITS_MS]).guessed


CASES: tuple[Case, ...] = (
    Case(
        key="direct",
        unit="%",
        expected=lambda: 94.0,
        measured=lambda: 100 * _of(0.0).share,
        tolerance=0.05,
        sources=(_table("0 | 0 | 94 ± 4 | 96 ± 1 | 96 ± 0.3"),),
        setting=_setting(0.0),
    ),
    Case(
        key="tenth",
        unit="%",
        expected=lambda: 78.0,
        measured=lambda: 100 * _of(100.0).share,
        # The study's own standard error is 7 of the 78.
        tolerance=0.09,
        sources=(_table("0 | 100 | 78 ± 7 | 47 ± 9 | 52 ± 9"),),
        setting=_setting(100.0),
    ),
    Case(
        key="used",
        unit="%",
        expected=lambda: 52.0,
        measured=lambda: 100 * _of(100.0, group=75).share,
        # The study's own standard error is 9 of the 52.
        tolerance=0.18,
        sources=(_table("0 | 100 | 78 ± 7 | 47 ± 9 | 52 ± 9"),),
        setting=_setting(100.0, group=75),
    ),
    Case(
        key="others",
        unit="%",
        expected=lambda: 51.03,
        measured=_all_films,
        # Sixteen other people: with a spread of 16 their mean is known to 4 of the 51.
        tolerance=0.08,
        sources=(_STRAUBE, _FILMS),
        setting=_setting(0.0),
    ),
    Case(
        key="limit",
        unit="ms",
        expected=_limit_by_halving,
        measured=lambda: _of(0.0).limit_ms or 0.0,
        tolerance=1e-9,
        sources=(_HALF, _FILMS),
        derived=True,
        setting=_setting(160.0),
    ),
    Case(
        key="bend",
        unit="%",
        expected=_lacking,
        measured=lambda: 100 * _of(0.0, 60.0).lacking,
        tolerance=1e-9,
        sources=(_MOMENTUM,),
        derived=True,
        setting=_setting(0.0, 60.0),
    ),
    Case(
        key="coin",
        unit="%",
        expected=_tossed,
        measured=_guessed,
        tolerance=1e-12,
        sources=(_COIN,),
        derived=True,
        setting=_setting(0.0),
    ),
)
