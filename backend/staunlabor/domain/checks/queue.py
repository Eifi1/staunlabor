"""Why one always waits, checked: the nine people at a till that is busy nine
tenths of its time; Erlang's own table of 1909, by which nine callers in ten find
the operator busy; the wait at two tills with one line, and at two tills that
have only a tenth of a till to spare, as Adan and Resing tabulate them; the line
where every service takes the same time; and how far the shop has come three
hours and twenty minutes after opening, by the table of Abate and Whitt.

The task's references were written from memory. Erlang's paper of 1909 was read in
the translation of 1948 (archived by the Wayback Machine), Little's look back of
2011 in place of his proof of 1961.

The page draws the browser port (``simulate/queue.ts``), held to this engine by
``engine-cases.json``. The expected values are the sources' printed numbers, or
their formulas worked by hand, never the engine's.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import waiting_queue as engine

_ADAN = "I. Adan and J. Resing, Queueing Systems (Eindhoven University of Technology, 2015)"
_URL_ADAN = "https://www.win.tue.nl/~iadan/queueing.pdf"

_MEAN = Source(
    cite="Wikipedia, “M/M/1 queue”, §Average number of customers in the system",
    url="https://en.wikipedia.org/wiki/M/M/1_queue",
    quote="Thus the average number of customers in the system is ρ/(1 − ρ) and the variance of number of customers in "
    "the system is ρ/(1 − ρ)².",
)
_TABLE_41 = Source(
    cite=f"{_ADAN}, table 4.1: Performance characteristics for the M/M/1 with mean service time 1",
    url=_URL_ADAN,
    quote="ρ 0.5: E(W) 1; ρ 0.8: 4; ρ 0.9: 9; ρ 0.95: 19",
)
_TABLE_51 = Source(
    cite=f"{_ADAN}, table 5.1: Performance characteristics for the M/M/c with µ = 1 and ρ = 0.9",
    url=_URL_ADAN,
    quote="c 1: Π_W 0.90, E(W) 9.00; c 2: 0.85, 4.26; c 5: 0.76, 1.53",
)
_TABLE_52 = Source(
    cite=f"{_ADAN}, table 5.2: Performance characteristics for the M/M/c with µ = 1 and a fixed surplus capacity of "
    "0.1 server",
    url=_URL_ADAN,
    quote="c 1: ρ 0.90, E(W) 9.00, E(L) 9; c 2: 0.95, 9.26, 19",
)
_ERLANG = Source(
    cite="A. K. Erlang, “The Theory of Probabilities and Telephone Conversations” (1909), table 1, in The Life and "
    "Works of A. K. Erlang (Copenhagen, 1948), p. 135",
    url="https://web.archive.org/web/20110719122546/http://oldwww.com.dtu.dk/teletraffic/erlangbook/pps131-137.pdf",
    quote="The problem is now to determine the function f (z), f (z) representing the probability of the waiting time "
    "not exceeding z. … Table 1. Values of f(z). … z 0.0, t 0.9: 0.100",
)
_EVEN = Source(
    cite="Wikipedia, “M/D/1 queue”, §Example",
    url="https://en.wikipedia.org/wiki/M/D/1_queue",
    quote="Considering a system that has only one server, with an arrival rate of 20 entities per hour and the service "
    "rate is at a constant of 30 per hour. So the utilization of the server is: ρ=20/30=2/3. Using the metrics shown "
    "above, the results are as following: 1) Average number in line L_Q= 0.6667",
)
_TRANSIENT = Source(
    cite="J. Abate and W. Whitt, “Transient behavior of the M/M/1 queue: starting at the origin”, Queueing Systems 2 "
    "(1987), table 1, p. 48",
    url="https://www.columbia.edu/~ww2040/TransientMM1questa.pdf",
    quote="Numerical values for the first-moment complementary cdf 1 − H_ρ1(t) defined in (2.4), obtained by Laplace "
    "transform inversion. (Time has been scaled.) … t 1.0, ρ=0.90: 0.150",
)


def _setting(arrivals_h: float, tills: int = 1) -> dict[str, float | str]:
    """What the page's "Set it up" sets: one line, by chance, the page's own day."""
    return {"arrivals_h": arrivals_h, "tills": tills, "lines": "one", "chance": "yes", "seed": engine.EXHIBIT_SEED}


def _known(value: float | None) -> float:
    """A long-run mean of a shop that keeps up."""
    if value is None:
        raise ValueError("the queue grows without end")
    return value


CASES: tuple[Case, ...] = (
    Case(
        key="nine",
        unit="",
        # 0.9 / (1 − 0.9); the table has the same nine, as the minutes' wait.
        expected=lambda: 0.9 / (1 - 0.9),
        measured=lambda: _known(engine.figures(engine.Shop(54.0)).people),
        tolerance=1e-9,
        sources=(_MEAN, _TABLE_41),
        setting=_setting(54.0),
    ),
    Case(
        key="telephone",
        unit="%",
        # One caller in ten is answered at once, so the other nine wait.
        expected=lambda: 100 * (1 - 0.100),
        measured=lambda: 100 * engine.figures(engine.Shop(54.0)).must_wait,
        # Printed to three decimals: half of the last is 0.05 of 90 percent.
        tolerance=0.0006,
        sources=(_ERLANG,),
        setting=_setting(54.0),
    ),
    Case(
        key="together",
        unit="min",
        expected=lambda: 4.26,
        measured=lambda: _known(engine.figures(engine.Shop(108.0, tills=2)).wait_min),
        # Printed to a hundredth of a minute.
        tolerance=0.0012,
        sources=(_TABLE_51,),
        setting=_setting(108.0, 2),
    ),
    Case(
        key="spare",
        unit="min",
        expected=lambda: 9.26,
        measured=lambda: _known(engine.figures(engine.Shop(114.0, tills=2)).wait_min),
        tolerance=0.0006,
        sources=(_TABLE_52,),
        setting=_setting(114.0, 2),
    ),
    Case(
        key="even",
        unit="",
        expected=lambda: 0.6667,
        measured=lambda: engine.even_people(2 / 3) - 2 / 3,
        # Printed to four decimals.
        tolerance=0.0001,
        sources=(_EVEN,),
        setting=_setting(40.0),
    ),
    Case(
        key="morning",
        unit="",
        # t = 1 in their time is 2·(1 − ρ)⁻² = 200 services: 9 · (1 − 0.150).
        expected=lambda: 9 * (1 - 0.150),
        measured=lambda: engine.course(engine.Shop(54.0))[20],
        # 0.150 is rounded to three decimals: 0.0045 people of 7.65.
        tolerance=0.0006,
        sources=(_TRANSIENT,),
        setting=_setting(54.0),
    ),
)
