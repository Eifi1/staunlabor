"""A picture in pieces, checked: one piece at a time takes a round trip each, against the window's throughput in Wikipedia; the
window's growth and its halving, against RFC 5681; the waits that double when no answer comes, against RFC 6298; and, derived,
how many pieces are sent when only lost ones go again and when the whole picture does.

The task named Wikipedia's "Packet switching" and "Transmission Control Protocol"; both were read for the page's words, the
rules themselves are taken from the two standards.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import packet_routing as engine

_THROUGHPUT = Source(
    cite="Wikipedia, “TCP tuning”, §Window size",
    url="https://en.wikipedia.org/wiki/TCP_tuning",
    quote="Because TCP transmits data up to the window size before waiting for the acknowledgements, the full bandwidth of "
    "the network may not always get used. The limitation caused by window size can be calculated as follows: "
    "Throughput ≤ RWIN/RTT",
)
_CITE_5681 = "M. Allman, V. Paxson, E. Blanton, “TCP Congestion Control”, RFC 5681, 2009, §3.1"
_URL_5681 = "https://www.rfc-editor.org/rfc/rfc5681.txt"
_GROWS = Source(
    cite=_CITE_5681,
    url=_URL_5681,
    quote="During slow start, a TCP increments cwnd by at most SMSS bytes for each ACK received that cumulatively "
    "acknowledges new data.",
)
_HALVES = Source(
    cite=_CITE_5681,
    url=_URL_5681,
    quote="ssthresh = max (FlightSize / 2, 2*SMSS) … where, as discussed above, FlightSize is the amount of outstanding data "
    "in the network.",
)
_DOUBLES = Source(
    cite="V. Paxson, M. Allman, J. Chu, M. Sargent, “Computing TCP's Retransmission Timer”, RFC 6298, 2011, §5",
    url="https://www.rfc-editor.org/rfc/rfc6298.txt",
    quote='The host MUST set RTO <- RTO * 2 ("back off the timer").',
)
_TRIALS = Source(
    cite="Wikipedia, “Geometric distribution”",
    url="https://en.wikipedia.org/wiki/Geometric_distribution",
    quote="Its probability mass function depends on its parameterization and support. When supported on ℕ, the probability "
    "mass function is P(X=k)=(1−p)^(k−1) p where k=1,2,3,… is the number of trials and p is the probability of success in "
    "each trial.",
)

_PAGE: dict[str, float | str] = {"loss_percent": 2.0, "most": 64.0, "seed": 4.0, "cut": ""}


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {**_PAGE, **values}


def _one_by_one() -> float:
    """The shorter way there and back, from the lines' table: 1 + 2, 3 + 4, 3 + 6, 3 + 4 and 1 + 2 ms there; the answer
    takes 2 + 4 + 6 + 4 + 2 ms. The last piece need not wait for its answer."""
    there = (1 + 2) + (3 + 4) + (3 + 6) + (3 + 4) + (1 + 2)
    back = 2 + 4 + 6 + 4 + 2
    return 143 * (there + back) + there


def _whole_ms() -> float:
    state = engine.begin(engine.Setup(loss_percent=0, most=1))
    engine.advance(state, 10_000)
    return float(state.whole_ms)


def _window_after(ms: int) -> float:
    state = engine.begin(engine.Setup(loss_percent=0))
    engine.advance(state, ms)
    return state.window


def _first_fall() -> float:
    """The page's start: the window right after its first fall."""
    state = engine.begin(engine.Setup())
    engine.advance(state, 500)
    sizes = [window for _, window in state.history]
    at = next(i for i in range(1, len(sizes)) if sizes[i] < sizes[i - 1])
    return sizes[at]


def _fourth_try() -> float:
    state = engine.begin(engine.Setup(), (1, 2))
    engine.advance(state, 1_000)
    return float(state.history[3][0])


def _mean_tries(success: float) -> float:
    """The mean number of tries until the first success, added up term by term."""
    total, chance = 0.0, success
    for tries in range(1, 5_000):
        total += tries * chance
        chance *= 1 - success
    return total


def _through_at_once() -> float:
    chance = 1.0
    for _ in range(144):
        chance *= 0.98
    return chance


CASES: tuple[Case, ...] = (
    Case(
        key="one_by_one",
        unit="ms",
        expected=_one_by_one,
        measured=_whole_ms,
        # Whole milliseconds on both sides.
        tolerance=1e-9,
        sources=(_THROUGHPUT,),
        derived=True,
        setting=_setting(loss_percent=0.0, most=1.0),
    ),
    Case(
        key="doubling",
        unit="",
        expected=lambda: 1.0 + 1 + 2 + 4 + 8,
        # Four round trips are 188 ms, the fifth's first answer comes at 235 ms.
        measured=lambda: _window_after(230),
        tolerance=1e-9,
        sources=(_GROWS,),
        setting=_setting(loss_percent=0.0),
    ),
    Case(
        key="halving",
        unit="",
        # The window of 32 is full; the answer that gives the loss away leaves 31 pieces under way.
        expected=lambda: max((32 - 1) / 2, 2),
        measured=_first_fall,
        tolerance=1e-9,
        sources=(_HALVES,),
        setting=_setting(),
    ),
    Case(
        key="backoff",
        unit="ms",
        expected=lambda: 100.0 + 200 + 400,
        measured=_fourth_try,
        tolerance=1e-9,
        sources=(_DOUBLES,),
        setting=_setting(cut="1 2"),
    ),
    Case(
        key="in_pieces",
        unit="",
        expected=lambda: 144 * _mean_tries(0.98),
        measured=lambda: engine.odds(engine.Setup()).in_pieces,
        # A sum against a closed form: rounding only.
        tolerance=1e-9,
        sources=(_TRIALS,),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="whole",
        unit="",
        expected=lambda: 144 * _mean_tries(_through_at_once()),
        measured=lambda: engine.odds(engine.Setup()).as_whole,
        tolerance=1e-9,
        sources=(_TRIALS,),
        derived=True,
        setting=_setting(),
    ),
)
