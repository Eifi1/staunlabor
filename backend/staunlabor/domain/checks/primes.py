"""The sieve of primes, checked: 25 numbers left up to 100 after four rounds and
168 up to 1000 after eleven, the 35 pairs of twins among them; the logarithmic
integral at 1000 against Wikipedia's table; the smaller factor of Euclid's
30,031; and the eighth prime of the Euclid–Mullin sequence.

The task's references were written from memory; all of its figures hold. Read
were Euclid IX, 20 on David Joyce's pages, OEIS A006880, A007508 and A000945,
GIMPS' announcement of 21 October 2024, and Wikipedia's articles from their
wikitext.

The page runs the browser port (``simulate/primes.ts``), held to this engine by
``engine-cases.json``.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import prime_sieve as engine

_COUNTED = Source(
    cite="OEIS A006880, “Number of primes < 10^n”",
    url="https://oeis.org/A006880",
    quote="0, 4, 25, 168, 1229, 9592, 78498, 664579, 5761455, 50847534",
)
_STOPS = Source(
    cite="Wikipedia, “Sieve of Eratosthenes”, §Overview",
    url="https://en.wikipedia.org/wiki/Sieve_of_Eratosthenes",
    quote="This means that the algorithm is allowed to terminate in step 4 when p² is greater than n.",
)
_TWINS = Source(
    cite="OEIS A007508, “Number of twin prime pairs below 10^n”",
    url="https://oeis.org/A007508",
    quote="2, 8, 35, 205, 1224, 8169",
)
_TABLE = Source(
    cite="Wikipedia, “Prime number theorem”, §Table of π(x), x / log x, and li(x): the row 10³ (x; π(x); "
    "π(x) − x/log x; li(x) − π(x))",
    url="https://en.wikipedia.org/wiki/Prime_number_theorem",
    quote="10³ | 168 | 23 | 10",
)
_EUCLID = Source(
    cite="Euclid, Elements IX, Proposition 20 (D. E. Joyce's text)",
    url="https://mathcs.clarku.edu/~djoyce/java/elements/bookIX/propIX20.html",
    quote="Prime numbers are more than any assigned multitude of prime numbers.",
)
_COMPOSITE = Source(
    cite="Wikipedia, “Euclid number”, §Properties",
    url="https://en.wikipedia.org/wiki/Euclid_number",
    quote="E₆ = 13# + 1 = 30031 = 59 × 509 is the first composite Euclid number",
)
_MULLIN = Source(
    cite="OEIS A000945, “Euclid-Mullin sequence: a(1) = 2, a(n+1) is smallest prime factor of 1 + Product_{k=1..n} a(k)”",
    url="https://oeis.org/A000945",
    quote="2,3,7,43,13,53,5,6221671,38709183810571",
)

_FOUR = (2, 3, 5, 7)
_ELEVEN = (*_FOUR, 11, 13, 17, 19, 23, 29, 31)


def _setting(highest: int, columns: int, taken: tuple[int, ...]) -> dict[str, float | str]:
    return {"highest": float(highest), "columns": float(columns), "taken": ",".join(map(str, taken))}


CASES: tuple[Case, ...] = (
    Case(
        key="hundred",
        unit="",
        expected=lambda: 25.0,
        measured=lambda: float(engine.sieve(100, _FOUR).left),
        tolerance=0.0,
        sources=(_COUNTED, _STOPS),
        setting=_setting(100, 10, _FOUR),
    ),
    Case(
        key="thousand",
        unit="",
        expected=lambda: 168.0,
        measured=lambda: float(engine.sieve(1000, _ELEVEN).left),
        tolerance=0.0,
        sources=(_COUNTED, _STOPS),
        setting=_setting(1000, 30, _ELEVEN),
    ),
    Case(
        key="twins",
        unit="",
        expected=lambda: 35.0,
        measured=lambda: float(engine.sieve(1000, _ELEVEN).twins),
        tolerance=0.0,
        sources=(_TWINS,),
        setting=_setting(1000, 6, _ELEVEN),
    ),
    Case(
        key="integral",
        unit="",
        # The table gives how far li lies above the count, to the nearest whole number: half of one is allowed.
        expected=lambda: 168.0 + 10.0,
        measured=lambda: engine.log_integral(1000),
        tolerance=0.5 / 178.0,
        sources=(_TABLE,),
        setting=_setting(1000, 30, ()),
    ),
    Case(
        key="euclid",
        unit="",
        expected=lambda: 59.0,
        measured=lambda: float(engine.missing((2, 3, 5, 7, 11, 13)).factors[0]),
        tolerance=0.0,
        sources=(_COMPOSITE, _EUCLID),
        setting={"primes": "2,3,5,7,11,13"},
    ),
    Case(
        key="mullin",
        unit="",
        expected=lambda: 6_221_671.0,
        measured=lambda: float(engine.euclid_mullin(8)[-1]),
        tolerance=0.0,
        sources=(_MULLIN,),
        setting={"primes": "2,3,7,43,13,53,5"},
    ),
)
