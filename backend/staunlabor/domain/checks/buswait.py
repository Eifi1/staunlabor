"""The bus stop, checked against a worked timetable, the mean wait of buses at random, and the trams of Tokyo counted in 1922;
and derived, how many people come during a long gap, and the page's own stop run for a very long time.

Read on 2026-12-25: the two papers as arXiv keeps them, VanderPlas's article, and Wikipedia's from its wikitext.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import inspection_paradox as engine

_PORTER = "N. Masuda, M. A. Porter, “The Waiting-Time Paradox”, Front. Young Minds 8 (2021), 582433"
_PORTER_URL = "https://arxiv.org/abs/2007.05883"
_TERADA = "N. Masuda, T. Hiraoka, “Waiting-time paradox in 1922”, Northeast J. Complex Syst. 2 (2020)"
_TERADA_URL = "https://arxiv.org/abs/2004.14081"
_VANDERPLAS = "J. VanderPlas, “The Waiting Time Paradox, or, Why Is My Bus Always Late?” (2018)"
_VANDERPLAS_URL = "https://jakevdp.github.io/blog/2018/09/13/waiting-time-paradox/"

_SCHEDULE = Source(
    cite=f"{_PORTER}, section 2.2",
    url=_PORTER_URL,
    quote="in each hour, 6 buses arrive immediately after an inter-event time of 4 minutes (we show this in blue) and 3 buses "
    "arrive immediately after an inter-event time of 12 minutes (we show this in red).",
)
_ACTUAL = Source(
    cite=f"{_PORTER}, section 2.3",
    url=_PORTER_URL,
    quote="the naive guess for how long you should expect to wait (i.e., half of the average inter-event time) is 3 minutes "
    "and 20 seconds, but the actual waiting time is 4 minutes and 24 seconds on average.",
)
_POISSON = Source(
    cite=_VANDERPLAS,
    url=_VANDERPLAS_URL,
    quote="For bus arrivals consistent with a Poisson process, the expected wait time for a passenger is identical to the "
    "average interval between arrivals.",
)
_SEATTLE = Source(
    cite=_VANDERPLAS,
    url=_VANDERPLAS_URL,
    quote="the inspection paradox is confirmed, but the waiting time paradox does not appear to match reality.",
)
_TABLE = Source(
    cite=f"{_TERADA}, table 2",
    url=_TERADA_URL,
    quote="southbound 130.1 1.14 149.4 northbound 146.9 0.69 108.4 Table 2: Mean inter-service time ⟨τ⟩, CV of inter-service "
    "times, and mean waiting time ⟨t⟩.",
)
_BIASED = Source(
    cite=f"{_TERADA}, section 2",
    url=_TERADA_URL,
    quote="t0 is located inside an interval segmented by consecutive events with a probability proportional to the length of "
    "the interval.",
)
_FORMULA = Source(
    cite="Wikipedia (de), “Wartezeitparadoxon”, § Mathematische Formulierung",
    url="https://de.wikipedia.org/wiki/Wartezeitparadoxon",
    quote="Der Erwartungswert beträgt folglich: 1/2 · (μ² + σ²)/μ = μ/2 + σ²/(2μ)",
)

#: The worked timetable: gaps in minutes, as many as come in an hour.
_GAPS = (4.0,) * 6 + (12.0,) * 3
_MEAN = sum(_GAPS) / len(_GAPS)
_SPREAD = math.sqrt(sum((x - _MEAN) ** 2 for x in _GAPS) / len(_GAPS)) / _MEAN
#: The trams, southbound and northbound: the mean gap, s, its spread, and the mean wait, s.
_SOUTH = (130.1, 1.14, 149.4)
_NORTH = (146.9, 0.69, 108.4)
#: The long run of the last case, in mean gaps.
_LONG = 20_000.0


def _wait_min(every_min: float, spread: float) -> float:
    setup = engine.Setup(every_min, spread)
    return engine.figures(engine.fresh(setup), setup).wait_min


def _people_percent(spread: float) -> float:
    """How many people come during a gap longer than the mean one: every such gap counted by its length, slice by slice."""
    slices, width, share = 200_000, 40.0 / 200_000, 0.0
    for i in range(slices):
        # The random part of the gap, in its own mean; from 1 on the whole gap is longer than the mean one.
        e = 1 + (i + 0.5) * width
        share += (1 - spread + spread * e) * math.exp(-e) * width
    return 100 * share


def _long_wait_min() -> float:
    setup = engine.Setup()
    return engine.figures(engine.advance(engine.fresh(setup), setup, _LONG), setup).mean_wait_min or 0.0


def _long_people_percent() -> float:
    setup = engine.Setup(spread=0.5)
    return engine.figures(engine.fresh(setup), setup).long_people_percent


def _setting(every_min: float, spread: float, span: float = 0.0) -> dict[str, float | str]:
    """The page's sliders; ``span`` mean gaps after its start, or 0 for the page's own first picture."""
    return {"every_min": every_min, "spread": spread, "span": span}


CASES: tuple[Case, ...] = (
    Case(
        key="timetable",
        unit="min",
        expected=lambda: 4 + 24 / 60,
        measured=lambda: _wait_min(_MEAN, _SPREAD),
        tolerance=1e-9,
        sources=(_SCHEDULE, _ACTUAL),
        setting=_setting(_MEAN, _SPREAD),
    ),
    Case(
        key="random",
        unit="min",
        expected=lambda: 10.0,
        measured=lambda: _wait_min(10.0, 1.0),
        tolerance=1e-9,
        sources=(_POISSON, _SEATTLE),
        setting=_setting(10.0, 1.0),
    ),
    Case(
        key="south",
        unit="s",
        expected=lambda: _SOUTH[2],
        measured=lambda: 60 * _wait_min(_SOUTH[0] / 60, _SOUTH[1]),
        # The spread is given to two digits.
        tolerance=0.005,
        sources=(_TABLE,),
        setting=_setting(_SOUTH[0] / 60, _SOUTH[1]),
    ),
    Case(
        key="north",
        unit="s",
        expected=lambda: _NORTH[2],
        measured=lambda: 60 * _wait_min(_NORTH[0] / 60, _NORTH[1]),
        tolerance=0.005,
        sources=(_TABLE,),
        setting=_setting(_NORTH[0] / 60, _NORTH[1]),
    ),
    Case(
        key="people",
        unit="%",
        expected=lambda: _people_percent(0.5),
        measured=_long_people_percent,
        tolerance=1e-6,
        sources=(_BIASED,),
        derived=True,
        setting=_setting(10.0, 0.5),
    ),
    Case(
        key="stop",
        unit="min",
        expected=lambda: 10.0 / 2 + 10.0**2 / (2 * 10.0),
        measured=_long_wait_min,
        # A drawn run: some 20 000 buses still waver by about a hundredth.
        tolerance=0.03,
        sources=(_FORMULA,),
        derived=True,
        setting=_setting(10.0, 1.0, _LONG),
    ),
)
