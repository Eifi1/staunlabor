"""There are no half seats: votes become seats, the shares do not come out whole, and
every rule that rounds them pays for it somewhere.

**The rules** (:func:`apportion`). A list's exact share is ``votes · seats / all votes``.
*The largest remainder* (Hare, Hamilton, Niemeyer): "Each party is first allocated a
number of seats equal to their integer", and those with the largest remainders one each
of what is left (English Wikipedia, "Largest remainder method"). *D'Hondt* (Jefferson;
Hagenbach-Bischoff is a shorter way to the same seats) and *Sainte-Laguë* (Webster)
hand out one seat after the other, each to the largest quotient ``votes / (s + 1)`` or
``votes / (2 s + 1)``, ``s`` the seats a list has so far. All in whole numbers, so no
rounding of the machine's decides a seat. Where two stand equal a law draws lots; here
the one named first has it, and :class:`Shared` says so.

**What can go wrong**, each a function of its own. With one seat more a list can lose
one (:func:`losers`, the Alabama paradox): only under the largest remainder, since the
other two never take a seat back. A list can get more than its share rounded up or less
than rounded down (:func:`outside`, the quota rule): never under the largest remainder.
Balinski and Young ("The Theory of Apportionment", IIASA WP-80-131, theorem 6.1) proved
that from four lists on, with at least three seats more than lists, no method always stays
within the rounding and never moves a seat from one list to another whose votes have fallen
behind the first one's. A method that keeps the rounding and loses no seat to a larger council
does exist, theirs of 1974; it fails when the votes change.

**Two real tables.** The 38 states of the census of 1880 (:func:`states`), with the
constitution's one seat at least: 299 seats give Alabama 8, 300 give it 7, as C. W.
Seaton of the Census Bureau found. And the cantons of Switzerland (:func:`cantons`),
by article 17 of the federal act on political rights with the population of the end of 2020,
for the National Council of 2023: a seat each for those under the next whole number
above population by seats, again until none is left under it, then the largest remainder.

**Whom a rule favours** (:func:`bias`): many elections drawn at random, every split of
the votes as likely as any other, and how many seats the largest list, the second, … gets
beyond its share in the mean. Pukelsheim's formula for it (in English Wikipedia, "Seat
bias") is what the check holds it against. The draws are Mulberry32 (galton's and
others', written again here so a change there unchecks nothing here), whose 32-bit steps a
browser repeats bit for bit.

**What it leaves out.** Thresholds, lists that stand together, voters who split their
vote; districts, each with its own rounding, and the double proportional rule that Zurich
has used since 2006 to mend that (:func:`apportion` knows one district); what a rule does
to how people vote.
"""

from __future__ import annotations

from collections.abc import Callable, Sequence
from dataclasses import dataclass

METHODS = ("remainder", "dhondt", "sainte")
LISTS = 4
MOST_VOTES = 1000
MOST_SEATS = 60

#: The bias: so many random elections of so many seats, from this seed, their votes
#: whole numbers that add up to this many.
BIAS_RUNS = 2000
BIAS_SEATS = 30
BIAS_SEED = 1882
BIAS_VOTES = 1_000_000

#: Mulberry32's step, added to the state for every draw, and the 32 bits kept.
_STEP = 0x6D2B79F5
_MASK = 0xFFFFFFFF

#: Seats of the House of Representatives the Census Bureau reckoned with after 1880.
STATES_SEATS = (275, 350)
#: The census of 1880, the 38 states of the time, the largest first.
STATES = {
    **{"NY": 5_082_871, "PA": 4_282_891, "OH": 3_198_062, "IL": 3_077_871, "MO": 2_168_380, "IN": 1_978_301},
    **{"MA": 1_783_085, "KY": 1_648_690, "MI": 1_636_937, "IA": 1_624_615, "TX": 1_591_749, "TN": 1_542_359},
    **{"GA": 1_542_180, "VA": 1_512_565, "NC": 1_399_750, "WI": 1_315_497, "AL": 1_262_505, "MS": 1_131_597},
    **{"NJ": 1_131_116, "KS": 996_096, "SC": 995_577, "LA": 939_946, "MD": 934_943, "CA": 864_694},
    **{"AR": 802_525, "MN": 780_773, "ME": 648_936, "CT": 622_700, "WV": 618_457, "NE": 452_402},
    **{"NH": 346_991, "VT": 332_286, "RI": 276_531, "FL": 269_493, "CO": 194_327, "OR": 174_768},
    **{"DE": 146_608, "NV": 62_266},
}

#: Seats a National Council can be reckoned for here; it has 200.
CANTONS_SEATS = (100, 300)
#: The permanent resident population at the end of 2020, in the order of the constitution.
CANTONS = {
    **{"ZH": 1_553_423, "BE": 1_043_132, "LU": 416_347, "UR": 36_819, "SZ": 162_157, "OW": 38_108},
    **{"NW": 43_520, "GL": 40_851, "ZG": 128_794, "FR": 325_496, "SO": 277_462, "BS": 196_735},
    **{"BL": 290_969, "SH": 83_107, "AR": 55_309, "AI": 16_293, "SG": 514_504, "GR": 200_096},
    **{"AG": 694_072, "TG": 282_909, "TI": 350_986, "VD": 814_762, "VS": 348_503, "NE": 175_894},
    **{"GE": 506_343, "JU": 73_709},
}


@dataclass(frozen=True)
class Task:
    """The page's start: the votes of four lists, the seats and the rule."""

    votes: tuple[int, ...] = (780, 410, 190, 120)
    seats: int = 20
    method: str = "remainder"

    def __post_init__(self) -> None:
        if len(self.votes) != LISTS or any(v > MOST_VOTES for v in self.votes):
            raise ValueError(f"there are {LISTS} lists of at most {MOST_VOTES} votes")
        if self.seats > MOST_SEATS:
            raise ValueError(f"there are at most {MOST_SEATS} seats")
        apportion(self.method, self.votes, self.seats)


@dataclass(frozen=True)
class Shared:
    """The seats, each list's, in the order of the votes."""

    seats: tuple[int, ...]
    #: Whether two stood equal at the last seat, so that lots would be drawn.
    lots: bool


# ── the three rules ──────────────────────────────────────────────────────────


def _checked(votes: Sequence[int], seats: int) -> int:
    if any(v < 0 for v in votes) or sum(votes) <= 0:
        raise ValueError("somebody has to vote, and nobody less than not at all")
    if seats < 1:
        raise ValueError("there is at least one seat")
    return sum(votes)


def shares(votes: Sequence[int], seats: int) -> tuple[float, ...]:
    """What each list would get if seats could be cut."""
    total = _checked(votes, seats)
    return tuple(v * seats / total for v in votes)


def _by_remainder(votes: Sequence[int], seats: int) -> Shared:
    total = sum(votes)
    whole = [v * seats // total for v in votes]
    rest = [v * seats % total for v in votes]
    # Sorted stably: of two equal the one named first.
    order = sorted(range(len(votes)), key=lambda k: -rest[k])
    left = seats - sum(whole)
    for k in order[:left]:
        whole[k] += 1
    return Shared(tuple(whole), left > 0 and rest[order[left - 1]] == rest[order[left]])


def _by_quotient(votes: Sequence[int], seats: int, divisor: Callable[[int], int]) -> Shared:
    has = [0] * len(votes)
    lots = False
    for _ in range(seats):
        best = 0
        lots = False
        for k in range(1, len(votes)):
            # Two quotients compared crosswise, in whole numbers.
            mine, theirs = votes[k] * divisor(has[best]), votes[best] * divisor(has[k])
            if mine > theirs:
                best, lots = k, False
            elif mine == theirs:
                lots = True
        has[best] += 1
    return Shared(tuple(has), lots)


def apportion(method: str, votes: Sequence[int], seats: int) -> Shared:
    """``seats`` shared out among lists with so many ``votes`` by one of the ``METHODS``."""
    _checked(votes, seats)
    if method == "remainder":
        return _by_remainder(votes, seats)
    if method == "dhondt":
        return _by_quotient(votes, seats, lambda s: s + 1)
    if method == "sainte":
        return _by_quotient(votes, seats, lambda s: 2 * s + 1)
    raise ValueError(f"the rule is one of {', '.join(METHODS)}")


# ── what can go wrong ────────────────────────────────────────────────────────


def losers(method: str, votes: Sequence[int], seats: int) -> tuple[int, ...]:
    """The lists that have fewer seats than if there were one seat less to give."""
    if seats == 1:
        return ()
    now, before = apportion(method, votes, seats).seats, apportion(method, votes, seats - 1).seats
    return tuple(k for k in range(len(votes)) if now[k] < before[k])


def outside(method: str, votes: Sequence[int], seats: int) -> tuple[int, ...]:
    """For each list 1 above its share rounded up, -1 below its share rounded down, else 0."""
    total = _checked(votes, seats)
    has = apportion(method, votes, seats).seats
    return tuple(int(a > -(-v * seats // total)) - int(a < v * seats // total) for a, v in zip(has, votes, strict=True))


@dataclass(frozen=True)
class Size:
    """A council of so many seats: who has how many, who lost one to its last seat, who
    has more or less than the share rounded up or down."""

    seats: tuple[int, ...]
    lots: bool
    losers: tuple[int, ...]
    outside: tuple[int, ...]


def sizes(method: str, votes: Sequence[int]) -> tuple[Size, ...]:
    """Every council from one seat to ``MOST_SEATS``."""
    out = []
    for seats in range(1, MOST_SEATS + 1):
        shared = apportion(method, votes, seats)
        out.append(Size(shared.seats, shared.lots, losers(method, votes, seats), outside(method, votes, seats)))
    return tuple(out)


# ── two real tables ──────────────────────────────────────────────────────────


@dataclass(frozen=True)
class Place:
    """A state or a canton: its population over the whole's by seats, and what it got."""

    code: str
    share: float
    seats: int
    #: It was under one seat and has one all the same.
    given: bool
    #: Its remainder was large enough for one more.
    extra: bool


def _places(
    people: dict[str, int], given: dict[str, int], whole: dict[str, int], size: int, seats: int
) -> tuple[Place, ...]:
    """The largest remainder of ``people`` per ``size``, some with a seat ``given`` beforehand."""
    rest = {code: people[code] - whole[code] * size for code in whole}
    order = sorted(rest, key=lambda code: -rest[code])
    extra = set(order[: seats - sum(whole.values()) - sum(given.values())])
    return tuple(
        Place(code, n / size, given.get(code, 0) or whole[code] + (code in extra), code in given, code in extra)
        for code, n in people.items()
    )


def states(seats: int) -> tuple[Place, ...]:
    """The House of Representatives after the census of 1880, had it so many seats."""
    if not STATES_SEATS[0] <= seats <= STATES_SEATS[1]:
        raise ValueError(f"the House is reckoned for {STATES_SEATS[0]} to {STATES_SEATS[1]} seats")
    total = sum(STATES.values())
    # In units of a person times ``seats``, so that a seat's worth is a whole number.
    people = {code: n * seats for code, n in STATES.items()}
    given = {code: 1 for code, n in people.items() if n < total}
    whole = {code: n // total for code, n in people.items() if code not in given}
    return _places(people, given, whole, total, seats)


def cantons(seats: int) -> tuple[Place, ...]:
    """The National Council of 2023, had it so many seats."""
    if not CANTONS_SEATS[0] <= seats <= CANTONS_SEATS[1]:
        raise ValueError(f"the National Council is reckoned for {CANTONS_SEATS[0]} to {CANTONS_SEATS[1]} seats")
    left = dict(CANTONS)
    given: dict[str, int] = {}
    while True:
        # "The next whole number above the result": one more even where it comes out whole.
        size = sum(left.values()) // (seats - len(given)) + 1
        small = [code for code, n in left.items() if n < size]
        if not small:
            break
        for code in small:
            given[code] = 1
            del left[code]
    return _places(CANTONS, given, {code: n // size for code, n in left.items()}, size, seats)


# ── whom a rule favours ──────────────────────────────────────────────────────


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in [0, 1)."""
    state = (seed + (index + 1) * _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK
    return (t ^ (t >> 14)) / 4294967296


def election(run: int) -> tuple[int, ...]:
    """Random votes for ``LISTS`` lists, the most first: a line cut at places drawn blindly,
    which makes every split of the votes as likely as any other."""
    cuts = sorted(int(_draw(BIAS_SEED, run * (LISTS - 1) + k) * BIAS_VOTES) for k in range(LISTS - 1))
    parts = [b - a for a, b in zip([0, *cuts], [*cuts, BIAS_VOTES], strict=True)]
    return tuple(sorted(parts, reverse=True))


@dataclass(frozen=True)
class Bias:
    #: Seats beyond the share in the mean, for the largest list, the second, …
    beyond: tuple[float, ...]
    #: In how many of the elections some list lay outside its share rounded up and down.
    outside: int


def bias(method: str) -> Bias:
    """What a rule gives beyond the share, over ``BIAS_RUNS`` random elections."""
    # Summed as whole numbers, seats times all votes, so that no order of adding matters.
    beyond = [0] * LISTS
    broken = 0
    for run in range(BIAS_RUNS):
        votes = election(run)
        has = apportion(method, votes, BIAS_SEATS).seats
        beyond = [b + a * BIAS_VOTES - v * BIAS_SEATS for b, a, v in zip(beyond, has, votes, strict=True)]
        broken += any(outside(method, votes, BIAS_SEATS))
    return Bias(tuple(b / (BIAS_RUNS * BIAS_VOTES) for b in beyond), broken)
