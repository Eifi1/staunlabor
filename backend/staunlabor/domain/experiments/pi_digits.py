"""Your birthday in π (the page ``pi``): is a date among the first million
decimals of π, and how likely was it to be?

The exhibit is a computer station: type six digits, a birthday or a car's
number, and it finds them among the decimals of π. Written as day, month and
year, a date is six digits (``DDMMYY``) or eight (``DDMMYYYY``).

**The digits.** The first million decimals are computed here, once a process,
by the Chudnovskys' series

    1/π = 12 · Σ_k (−1)^k (6k)! (13591409 + 545140134 k) / ((3k)! (k!)³ 640320^(3k + 3/2)),

each term worth some 14.18 more decimals, summed by binary splitting: the
terms ``a … b`` as three whole numbers ``P``, ``Q``, ``T``, two halves joined
by ``P = P₁P₂``, ``Q = Q₁Q₂``, ``T = Q₂T₁ + P₁T₂``, so that
``π = 426880 · √10005 · Q / T``. Below :data:`_SPLIT` terms the halves are
Python's integers; above, ``decimal``'s, whose products of a million digits
take a number-theoretic transform where Python's integers take Karatsuba
(the integers alone took 13 s for the million, the two together some 5 s on
the machine it was written on, 2026-12-10). The joins are exact: ``P``, ``Q``
and ``T`` are whole numbers in a context wide enough for any of them. The
square root is Newton's for ``1/√10005``, the precision doubled each step;
the last steps and the division are rounded to :data:`_GUARD` digits beyond
the decimals asked, and the decimals are read off before them.

:func:`million` keeps the million for the process: the first call computes it
under a lock, and a call meanwhile waits for it, so no number of questions
makes a process compute it twice. A million ASCII digits are a string of
1 000 041 bytes.

**The search.** Where a string of digits first stands (its first digit's
decimal place, counted from the first after the point, as the Feynman point's
six 9s from the 762nd), how often it stands there in all (overlapping finds
counted: ``11`` stands twice in ``111``), and the digits around it.

**The chance.** If π's decimals behave like independent, evenly drawn digits
(π is not known to be normal; nobody has proved it), each of the ``N − k + 1``
places where a ``k``-digit string could start holds it with the chance
``10^−k``, and the chance to find it at all is, very nearly,
``1 − exp(−(N − k + 1)/10^k)``: 63.2 % for six digits in a million decimals,
1.0 % for eight, 99.995 % for six in ten million. A string that overlaps
itself (``111111``, ``121212``) comes in clumps and waits longer on average:
the expected number of digits read until it first appears is the sum of
``10^L`` over the lengths ``L`` of its borders, the ends that are also its
beginnings (``10^6 + 10^5 + … + 10 = 1 111 110`` for ``111111``, ``10^6`` for
``123456``), the fair casino's payout of the ABRACADABRA problem.

**What it leaves out.** Whether π is normal: the chances assume it, the
counts of the real digits test it only as far as a million go. The chance
formula is the Poisson approximation, which treats the places as independent;
for a string that overlaps itself the clumps make it a little too high. And a
date written another way (``D.M.YY``, without the zeros) is another string.
"""

from __future__ import annotations

import math
import threading
from dataclasses import dataclass
from datetime import date, timedelta
from decimal import MAX_EMAX, MAX_PREC, MIN_EMIN, Context, Decimal

#: The decimals the page searches: the first million after the point.
DECIMALS = 1_000_000
#: The decimals the exhibit's station searches: ten million, which the page
#: compares with its own million.
STATION_DECIMALS = 10_000_000
#: The digits shown on each side of a find, and the most places an answer lists.
CONTEXT = 20
MOST_POSITIONS = 10
#: The longest string a search takes.
LONGEST = 12
#: A date's two strings: day, month and the year's last two digits, or all four.
SHORT_DATE = 6
LONG_DATE = 8
#: The strings the page tabulates, from none of its ends being a beginning
#: (``123456``) to all of them (``111111``).
EXAMPLES = ("123456", "111111", "121212", "123123", "999999")
#: The page's first date, and the years its random dates and its shares span.
EXHIBIT_DAY = 15
EXHIBIT_MONTH = 7
EXHIBIT_YEAR = 1970
FIRST_YEAR = 1925
LAST_YEAR = 2024

#: The series' constants (the Chudnovskys'), and 640320³/24, which each
#: term's ``Q`` carries.
_A = 13591409
_B = 545140134
_C = 640320
_C3_24 = _C**3 // 24
#: Decimals each term adds: log10(640320³/1728) = 14.18…
_PER_TERM = math.log10(_C**3 / 1728)
#: Below this many terms the halves are Python's integers.
_SPLIT = 64
#: Digits computed beyond the decimals asked for, read off before them.
_GUARD = 20
#: Exact for any whole number the split makes: as wide as ``decimal`` goes.
_EXACT = Context(prec=MAX_PREC, Emax=MAX_EMAX, Emin=MIN_EMIN)


def _terms(a: int, b: int) -> tuple[int, int, int]:
    """``P``, ``Q``, ``T`` of the terms ``a … b − 1`` in whole numbers."""
    if b - a == 1:
        if a == 0:
            p = q = 1
        else:
            p = (6 * a - 5) * (2 * a - 1) * (6 * a - 1)
            q = a * a * a * _C3_24
        t = p * (_A + _B * a)
        return p, q, -t if a & 1 else t
    m = (a + b) // 2
    p1, q1, t1 = _terms(a, m)
    p2, q2, t2 = _terms(m, b)
    return p1 * p2, q1 * q2, q2 * t1 + p1 * t2


def _split(a: int, b: int) -> tuple[Decimal, Decimal, Decimal]:
    """``P``, ``Q``, ``T`` of the terms ``a … b − 1`` as ``decimal``'s whole
    numbers."""
    if b - a <= _SPLIT:
        p, q, t = _terms(a, b)
        return Decimal(p), Decimal(q), Decimal(t)
    m = (a + b) // 2
    p1, q1, t1 = _split(a, m)
    p2, q2, t2 = _split(m, b)
    mul = _EXACT.multiply
    return mul(p1, p2), mul(q1, q2), _EXACT.add(mul(q2, t1), mul(p1, t2))


def _series(terms: int) -> tuple[Decimal, Decimal]:
    """``Q`` and ``T`` of the first ``terms`` terms: the topmost ``P`` is never
    used, so it is not formed (a product of a million digits)."""
    m = terms // 2
    p1, q1, t1 = _split(0, m)
    _, q2, t2 = _split(m, terms)
    mul = _EXACT.multiply
    return mul(q1, q2), _EXACT.add(mul(q2, t1), mul(p1, t2))


def _inverse_root(n: int, digits: int) -> Decimal:
    """``1/√n`` to ``digits`` digits: Newton's ``x ← x + x·(1 − n·x²)/2`` from
    a float's sixteen, the precision doubled each step."""
    steps = [digits]
    while steps[-1] > 30:
        steps.append(steps[-1] // 2 + 5)
    x = Decimal(1 / math.sqrt(n))
    for prec in reversed(steps):
        c = Context(prec=prec, Emax=MAX_EMAX, Emin=MIN_EMIN)
        x = c.add(x, c.multiply(x, c.divide(c.subtract(1, c.multiply(n, c.multiply(x, x))), 2)))
    return x


def decimals(count: int) -> str:
    """The first ``count`` decimals of π, after the point."""
    if not 1 <= count <= DECIMALS:
        raise ValueError(f"1 to {DECIMALS} decimals")
    q, t = _series(int(count / _PER_TERM) + 2)
    c = Context(prec=count + _GUARD, Emax=MAX_EMAX, Emin=MIN_EMIN)
    pi = c.divide(c.multiply(c.multiply(q, 426880 * 10005), _inverse_root(10005, count + _GUARD)), t)
    return str(pi)[2 : 2 + count]


_KEPT: list[str] = []
_KEEPING = threading.Lock()


def million() -> str:
    """The first :data:`DECIMALS` decimals, computed by the first call of the
    process and kept; a call while it runs waits for it (the module's
    docstring)."""
    if not _KEPT:
        with _KEEPING:
            if not _KEPT:
                _KEPT.append(decimals(DECIMALS))
    return _KEPT[0]


@dataclass(frozen=True)
class Find:
    """Where ``string`` stands among the decimals searched."""

    string: str
    #: Its first digit's decimal place, from 1; ``None`` where it is not there.
    first: int | None
    #: How often it stands there, overlapping finds counted.
    count: int
    #: Its first places, at most :data:`MOST_POSITIONS`.
    positions: tuple[int, ...]
    #: Up to :data:`CONTEXT` decimals before and after its first find.
    before: str
    after: str


def _string(string: str) -> str:
    if not 1 <= len(string) <= LONGEST or not string.isascii() or not string.isdigit():
        raise ValueError(f"a string of 1 to {LONGEST} digits")
    return string


def find_in(text: str, string: str) -> Find:
    """Where ``string`` stands in the decimals ``text``."""
    _string(string)
    positions: list[int] = []
    count = 0
    at = text.find(string)
    first = at
    while at >= 0:
        count += 1
        if len(positions) < MOST_POSITIONS:
            positions.append(at + 1)
        at = text.find(string, at + 1)
    if first < 0:
        return Find(string, None, 0, (), "", "")
    end = first + len(string)
    return Find(
        string=string,
        first=first + 1,
        count=count,
        positions=tuple(positions),
        before=text[max(0, first - CONTEXT) : first],
        after=text[end : end + CONTEXT],
    )


def search(string: str) -> Find:
    """Where ``string`` stands among the first million decimals."""
    return find_in(million(), _string(string))


def date_strings(day: int, month: int, year: int) -> tuple[str, str]:
    """A date as ``DDMMYY`` and ``DDMMYYYY``; a day the calendar does not
    have is refused."""
    if not 1 <= year <= 9999:
        raise ValueError("a year from 1 to 9999")
    date(year, month, day)  # raises ValueError for 31 February
    return f"{day:02d}{month:02d}{year % 100:02d}", f"{day:02d}{month:02d}{year:04d}"


@dataclass(frozen=True)
class DateFinds:
    """What the page asks: a date both ways, and the strings it tabulates."""

    decimals: int
    short: Find
    long: Find
    examples: tuple[Find, ...]


def date_search(day: int, month: int, year: int) -> DateFinds:
    """A date as six and as eight digits among the first million decimals,
    and :data:`EXAMPLES` beside it."""
    short, long = date_strings(day, month, year)
    return DateFinds(
        decimals=DECIMALS,
        short=search(short),
        long=search(long),
        examples=tuple(search(s) for s in EXAMPLES),
    )


def found_chance(count: int, length: int) -> float:
    """The chance that a string of ``length`` digits stands among ``count``
    random decimals: ``1 − exp(−(N − k + 1)/10^k)``, the Poisson
    approximation over the ``N − k + 1`` places it could start."""
    if not 1 <= length <= LONGEST:
        raise ValueError(f"a string of 1 to {LONGEST} digits")
    if count < 0:
        raise ValueError("a count of decimals is not negative")
    places = count - length + 1
    return -math.expm1(-places / 10**length) if places > 0 else 0.0


def borders(string: str) -> tuple[int, ...]:
    """The lengths ``L`` from 1 to ``k − 1`` whose first ``L`` digits are also
    its last: where a second copy can start inside the first."""
    _string(string)
    return tuple(n for n in range(1, len(string)) if string[:n] == string[-n:])


def expected_wait(string: str) -> int:
    """How many random digits are read on average until ``string`` first
    appears: ``10^k`` plus ``10^L`` for each of its borders."""
    return 10 ** len(string) + sum(10**n for n in borders(string))


def digit_counts() -> tuple[int, ...]:
    """How often each digit 0 … 9 stands among the first million decimals."""
    text = million()
    return tuple(text.count(str(d)) for d in range(10))


def string_share(length: int) -> float:
    """The share of the ``10^k`` strings of ``length`` digits that stand among
    the first million decimals (up to six digits: a byte for each string)."""
    if not 1 <= length <= SHORT_DATE:
        raise ValueError(f"a string of 1 to {SHORT_DATE} digits")
    text = million()
    seen = bytearray(10**length)
    for i in range(len(text) - length + 1):
        seen[int(text[i : i + length])] = 1
    return sum(seen) / 10**length


@dataclass(frozen=True)
class DatesFound:
    """The days of a span of years, and how many stand among the first million
    decimals as six digits and as eight."""

    days: int
    short: int
    long: int


def dates_found(first_year: int, last_year: int) -> DatesFound:
    """Every day from 1 January ``first_year`` to 31 December ``last_year``
    (at most a hundred years, so no two days share their six digits)."""
    if not 1 <= first_year <= last_year <= 9999 or last_year - first_year >= 100:
        raise ValueError("a span of 1 to 100 years from 1 to 9999")
    text = million()
    # Every place where eight digits could be a day and a month: about one in
    # thirty, so a set of them is small where a set of every eight would not be.
    windows = {
        text[i : i + LONG_DATE] for i in range(len(text) - LONG_DATE + 1) if text[i] <= "3" and text[i + 2] <= "1"
    }
    six = {w[:SHORT_DATE] for w in windows}
    # A six-digit date also stands where the eight would run past the end.
    tail = len(text) - LONG_DATE + 1
    six.update(text[i : i + SHORT_DATE] for i in range(tail, len(text) - SHORT_DATE + 1))
    days = short = long = 0
    day = date(first_year, 1, 1)
    while day.year <= last_year:
        a, b = date_strings(day.day, day.month, day.year)
        days += 1
        short += a in six
        long += b in windows
        if day == date.max:
            break
        day += timedelta(days=1)
    return DatesFound(days=days, short=short, long=long)
