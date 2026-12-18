"""The birthday paradox (the page ``birthday``): how many people a room needs
before two of them share a birthday with even odds, and two variants of it.

The exhibit is a classic of chance, not a museum's: people come into a room
one by one and each pins their birthday on a calendar on the wall. How many
until two pins share a day?

**Two share a day** (``"pair"``). With every day equally likely and the
birthdays independent, ``n`` people all have different birthdays with the
chance ``∏_{k=1}^{n−1} (1 − k/365)`` (Wikipedia, "Birthday problem";
Diaconis & Mosteller 1989, their (7.1)), so two share one with ``1`` minus
that: 50.73 % for 23 people, the fewest with more than even odds (22: 47.57 %),
97.04 % for 50, 99.01 % for 57. The trick is the pairs: 23 people make 253 of
them, each a chance of 1 in 365.

**Three share a day** (``"triple"``): the fewest for even odds is 88
(McKinney 1966, as Diaconis & Mosteller give it, with Levin's exact table).

**Someone shares yours** (``"you"``): among ``n`` others, ``1 − (364/365)^n``;
253 others for even odds (Wikipedia), since every comparison has to involve
you.

**Births as they come** (``"real"``): every day's share of the births in the
United States from 2000 to 2014, 62,187,024 of them by the Social Security
Administration's count (FiveThirtyEight's ``US_births_2000-2014_SSA.csv``,
CC BY 4.0), 366 days with the 29th of February. Uneven days only make a
shared one likelier (Wikipedia, after Bloom 1973): 50.79 % for 23 instead of
50.73 %, still 23 for even odds, 87 for three instead of 88, still 253 for
yours.

**Exactly, for any days** (:func:`chances`). The chance that ``k`` people put
at most ``m`` on any day is built day by day: with the day ``d`` added, whose
share is ``p``, ``Q_k ← Q_k + Σ_{j=1}^{m} C(k, j)·p^j·Q_{k−j}``, the ``j``
people born that day chosen from the ``k``. Every term is positive, so nothing
cancels; for even days and ``m = 1`` it is the product above. Derived; for
someone sharing your birthday, your day ``d`` drawn like anyone's,
``1 − Σ_d p_d·(1 − p_d)^n``.

**The first match** (:func:`mean_first`). The people in the room when the first
match comes average ``Σ_{n≥0} Q_n``: ``1 + Q(365)`` = 24.62 for a pair
(Wikipedia, after Knuth and Ramanujan's ``Q``), the days with births (365) for
someone sharing yours.

**One room** comes from a generator of this module's own, Mulberry32
(galton's and the album's, written again here so a change there unchecks
nothing here), whose 32-bit integer steps a browser repeats bit for bit; its
state is the seed plus one step per draw. Person ``i`` takes draw ``i``: the
whole number ``⌊u·W⌋``, ``W`` the days' weights added up, falls on the first
day whose running sum passes it. With "someone shares yours", draw 0 is your
own birthday. A room ``r`` of many is the room of the seed ``seed + r``
(:func:`rooms`).

**What it leaves out.** Twins, and anything else that ties two people's
birthdays together; years whose days differ from the fifteen counted; a
country other than the United States (no source with every day's births in
Switzerland was found). With even days the 29th of February is no one's
birthday, as the sources take it.
"""

from __future__ import annotations

from bisect import bisect_right
from dataclasses import dataclass
from functools import cache

#: What counts as a match: two on one day, three, or one on your own.
VARIANTS = ("pair", "triple", "you")
#: How birthdays fall: every day alike, or as in the United States.
BIRTHS = ("even", "real")
#: The calendar's days, 1 January first, the 29th of February at ``LEAP_DAY``.
MONTH_DAYS = (31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31)
CALENDAR_DAYS = 366
LEAP_DAY = 59

#: The births in the United States from 2000 to 2014 on each day of the
#: calendar, 1 January first, added over the fifteen years: the Social Security
#: Administration's counts as FiveThirtyEight published them (CC BY 4.0).
US_BIRTHS = (
    116_030, 144_083, 170_115, 171_663, 166_682, 164_167, 167_622, 163_078, 163_838, 171_353,
    170_299, 165_975, 159_289, 168_390, 161_300, 163_044, 169_280, 168_555, 161_843, 162_332,
    164_719, 162_851, 167_275, 171_684, 169_222, 164_093, 162_595, 165_496, 161_292, 165_439,
    168_984, 169_444, 166_066, 163_254, 166_661, 163_391, 166_125, 173_627, 170_915, 164_291,
    165_466, 168_381, 166_773, 162_957, 179_978, 172_798, 165_174, 163_089, 167_037, 162_690,
    167_262, 170_500, 171_365, 164_932, 163_266, 167_594, 163_313, 166_548, 170_927, 41_869,
    171_698, 164_841, 166_872, 164_685, 167_257, 167_603, 171_634, 169_037, 164_696, 164_649,
    163_429, 168_054, 163_494, 172_129, 169_076, 164_018, 167_609, 164_085, 166_721, 169_955,
    173_095, 168_874, 164_082, 164_130, 164_548, 165_840, 167_368, 171_550, 166_675, 163_623,
    161_634, 154_737, 168_693, 168_316, 174_347, 168_654, 162_287, 163_074, 163_080, 165_299,
    166_771, 171_436, 168_896, 157_511, 163_144, 163_083, 166_774, 167_526, 170_365, 167_745,
    163_566, 162_374, 162_558, 165_528, 166_650, 170_685, 167_615, 162_582, 162_544, 160_991,
    163_919, 169_438, 171_861, 168_072, 162_243, 166_073, 163_325, 166_789, 168_607, 170_670,
    170_894, 164_192, 165_193, 159_795, 169_045, 171_529, 174_965, 171_265, 165_771, 165_141,
    167_876, 172_074, 173_607, 178_891, 174_916, 166_475, 154_955, 159_894, 161_719, 165_097,
    169_548, 165_525, 171_348, 171_526, 168_576, 171_559, 171_822, 173_566, 172_165, 168_962,
    167_096, 168_219, 170_388, 172_764, 171_122, 174_340, 169_104, 169_648, 169_293, 173_961,
    171_835, 177_985, 174_078, 169_511, 169_315, 169_441, 174_558, 175_103, 179_952, 178_489,
    173_792, 173_842, 177_820, 180_817, 175_346, 132_229, 161_091, 176_278, 183_246, 179_420,
    180_238, 180_936, 183_410, 178_705, 170_080, 175_676, 176_148, 179_766, 180_276, 182_886,
    177_966, 174_276, 175_720, 174_622, 178_421, 178_750, 181_972, 178_278, 174_187, 174_153,
    173_548, 176_980, 177_177, 183_254, 178_928, 173_219, 174_071, 174_444, 177_008, 178_909,
    186_328, 181_514, 175_301, 175_218, 176_153, 175_084, 180_133, 185_391, 182_187, 176_471,
    176_013, 174_576, 180_359, 179_467, 183_835, 180_161, 174_864, 174_832, 174_655, 179_733,
    183_202, 185_073, 182_411, 177_376, 163_979, 165_886, 167_330, 172_536, 178_833, 175_863,
    176_509, 181_846, 184_662, 186_668, 175_491, 191_024, 183_131, 182_875, 182_974, 181_365,
    185_792, 186_387, 190_435, 188_123, 181_071, 179_829, 180_319, 182_777, 183_073, 186_322,
    182_576, 175_661, 173_932, 172_323, 179_334, 178_548, 181_481, 177_327, 172_521, 170_513,
    169_674, 172_969, 171_801, 180_271, 174_393, 169_006, 162_310, 167_291, 172_428, 171_885,
    176_021, 172_822, 166_444, 166_994, 166_381, 171_230, 170_999, 175_840, 173_330, 167_233,
    167_019, 167_608, 168_606, 166_644, 153_942, 176_290, 170_473, 168_772, 167_638, 171_722,
    171_454, 175_619, 172_970, 167_177, 167_194, 168_687, 170_386, 166_498, 175_402, 174_530,
    169_573, 168_713, 168_878, 173_247, 177_926, 180_074, 160_582, 148_131, 150_369, 149_677,
    155_791, 150_190, 157_291, 167_069, 166_427, 170_255, 168_725, 171_088, 169_826, 173_695,
    169_540, 164_548, 164_440, 163_318, 168_432, 168_774, 179_554, 168_793, 167_888, 168_638,
    170_252, 176_237, 180_913, 186_685, 186_593, 179_645, 172_148, 155_501, 120_516, 96_568,
    148_113, 182_839, 182_888, 181_021, 178_769, 158_230,
)  # fmt: skip

#: The exhibit's room: two on one day, every day alike, its first seed the
#: year Richard von Mises first published the problem.
EXHIBIT_VARIANT = "pair"
EXHIBIT_BIRTHS = "even"
EXHIBIT_SEED = 1939
#: The most people a room holds, the others with "someone shares yours": with
#: even days the chance that none of 2000 shares yours is 0.4 %.
MOST_PEOPLE = 2000
#: The rooms run at a press, and the most run together.
ROOMS_A_PRESS = 1000
MOST_ROOMS = 10_000
#: Above this chance the room's odds are "even or better".
EVEN = 0.5

_MASK = 0xFFFFFFFF
#: Mulberry32's step, added to the state for every draw.
_STEP = 0x6D2B79F5
#: How many on one day make a match.
_MATCH = {"pair": 2, "triple": 3, "you": 2}


@dataclass(frozen=True)
class Match:
    """The first match in a room."""

    #: The people in the room when it comes; with "someone shares yours", the others.
    people: int
    #: The day it falls on, counted from 1 January as 0 (the 29th of February is 59).
    day: int
    #: Who was born that day before, numbered as :func:`birthdays` draws them;
    #: with "someone shares yours", 0 is you.
    earlier: tuple[int, ...]


def _variant(variant: str) -> None:
    if variant not in VARIANTS:
        raise ValueError(f"a match is one of {', '.join(VARIANTS)}")


def _births(births: str) -> None:
    if births not in BIRTHS:
        raise ValueError(f"births are {' or '.join(BIRTHS)}")


def _people(people: int) -> None:
    if isinstance(people, bool) or not isinstance(people, int) or not 0 <= people <= MOST_PEOPLE:
        raise ValueError(f"a room holds 0 to {MOST_PEOPLE} people")


def _seeded(seed: int) -> None:
    if isinstance(seed, bool) or not isinstance(seed, int) or not 0 <= seed <= _MASK:
        raise ValueError("a seed is a whole number from 0 to 2³² − 1")


def weights(births: str) -> tuple[int, ...]:
    """Each calendar day's weight: 1 for every day but the 29th of February with
    even days, the births counted on it with real ones."""
    _births(births)
    if births == "real":
        return US_BIRTHS
    return tuple(0 if day == LEAP_DAY else 1 for day in range(CALENDAR_DAYS))


@cache
def _shares(births: str) -> tuple[float, ...]:
    """Each day's chance to be a birthday, its weight over the sum."""
    w = weights(births)
    total = sum(w)
    return tuple(x / total for x in w)


def _without(births: str, most: int, people: int) -> list[float]:
    """``Q_k`` for ``k`` = 0 to ``people``: the chance that ``k`` people put at
    most ``most`` on any day, built day by day, downwards in place so the
    smaller ``k`` are still the last day's."""
    q = [1.0] + [0.0] * people
    held = 0
    for p in _shares(births):
        if p == 0:
            continue
        held = min(people, held + most)
        for k in range(held, 0, -1):
            term = 1.0
            add = 0.0
            for j in range(1, min(most, k) + 1):
                term = term * (k - j + 1) / j * p
                add += term * q[k - j]
            q[k] += add
    return q


def _missed(births: str, people: int) -> list[float]:
    """The chance that none of ``n`` others shares your birthday, ``n`` = 0 to
    ``people``: ``Σ_d p_d·(1 − p_d)^n``, your day drawn like anyone's."""
    shares = [p for p in _shares(births) if p > 0]
    out = []
    for n in range(people + 1):
        total = 0.0
        for p in shares:
            total += p * (1 - p) ** n
        out.append(total)
    return out


def _no_match(variant: str, births: str, people: int) -> list[float]:
    """The chance of no match among 0 to ``people``. Fewer people than a match
    needs (with yours, nobody else) have none for certain: 1 exactly, where the
    days' shares, added up, come to 1 only within a few units in the
    fifteenth place, and a single person showed a chance of 3·10⁻¹⁵."""
    if variant == "you":
        q, certain = _missed(births, people), 0
    else:
        q, certain = _without(births, _MATCH[variant] - 1, people), _MATCH[variant] - 1
    for k in range(min(certain, people) + 1):
        q[k] = 1.0
    return q


def chances(variant: str, births: str, people: int) -> tuple[float, ...]:
    """The chance of a match among 0 to ``people`` people (with "someone shares
    yours", others): two on one day, three, or one on your birthday."""
    _variant(variant)
    _births(births)
    _people(people)
    return tuple(1.0 - q for q in _no_match(variant, births, people))


def even_odds(variant: str, births: str) -> int:
    """The fewest people (others, for yours) whose chance of a match is above
    one half, looked for among 32, 64, 128 … up to :data:`MOST_PEOPLE`."""
    _variant(variant)
    _births(births)
    reach = 32
    while True:
        found = next((n for n, c in enumerate(chances(variant, births, reach)) if c > EVEN), None)
        if found is not None:
            return found
        if reach == MOST_PEOPLE:
            raise ValueError("no even odds within the room")
        reach = min(MOST_PEOPLE, 2 * reach)


def mean_first(variant: str, births: str) -> float:
    """The people in the room when the first match comes, on average:
    ``Σ_{n≥0} Q_n``. For two or three on a day the sum ends where no more fit
    without a match; for someone sharing yours it is the days with births."""
    _variant(variant)
    _births(births)
    days = sum(1 for p in _shares(births) if p > 0)
    if variant == "you":
        return float(days)
    total = 0.0
    for q in _no_match(variant, births, (_MATCH[variant] - 1) * days):
        total += q
    return total


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in ``[0, 1)``: its
    state is the seed plus ``index + 1`` steps."""
    state = (seed + (index + 1) * _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
    return ((t ^ (t >> 14)) & _MASK) / 4294967296


@cache
def _running(births: str) -> tuple[int, ...]:
    """The weights added up day by day: the first day whose sum passes a
    draw's whole number is that draw's birthday."""
    out = []
    total = 0
    for w in weights(births):
        total += w
        out.append(total)
    return tuple(out)


def _day(births: str, u: float) -> int:
    running = _running(births)
    return bisect_right(running, int(u * running[-1]))


def birthdays(births: str, seed: int, count: int) -> tuple[int, ...]:
    """The first ``count`` birthdays of the room from ``seed``, each a day of
    the calendar from 0 (1 January)."""
    _births(births)
    _seeded(seed)
    if isinstance(count, bool) or not isinstance(count, int) or not 0 <= count <= MOST_PEOPLE + 1:
        raise ValueError(f"0 to {MOST_PEOPLE + 1} birthdays")
    return tuple(_day(births, _draw(seed, i)) for i in range(count))


def first_match(variant: str, births: str, seed: int) -> Match | None:
    """The first match of the room from ``seed``, or none among
    :data:`MOST_PEOPLE` people (others, with "someone shares yours")."""
    _variant(variant)
    _births(births)
    _seeded(seed)
    if variant == "you":
        yours = _day(births, _draw(seed, 0))
        for i in range(1, MOST_PEOPLE + 1):
            if _day(births, _draw(seed, i)) == yours:
                return Match(people=i, day=yours, earlier=(0,))
        return None
    need = _MATCH[variant]
    seen: dict[int, list[int]] = {}
    for i in range(MOST_PEOPLE):
        day = _day(births, _draw(seed, i))
        before = seen.setdefault(day, [])
        if len(before) == need - 1:
            return Match(people=i + 1, day=day, earlier=tuple(before))
        before.append(i)
    return None


def rooms(variant: str, births: str, seed: int, count: int) -> tuple[int | None, ...]:
    """The people at the first match in each of ``count`` rooms, the rooms of
    the seeds ``seed``, ``seed + 1`` …; none for a room without one."""
    _seeded(seed)
    if isinstance(count, bool) or not isinstance(count, int) or not 0 <= count <= MOST_ROOMS:
        raise ValueError(f"0 to {MOST_ROOMS} rooms")
    out = []
    for r in range(count):
        found = first_match(variant, births, (seed + r) & _MASK)
        out.append(None if found is None else found.people)
    return tuple(out)


def date_of(day: int) -> tuple[int, int]:
    """The calendar day ``day`` (from 0) as its month and its day of the month,
    both from 1."""
    if isinstance(day, bool) or not isinstance(day, int) or not 0 <= day < CALENDAR_DAYS:
        raise ValueError(f"a day of the calendar is 0 to {CALENDAR_DAYS - 1}")
    month = 0
    while day >= MONTH_DAYS[month]:
        day -= MONTH_DAYS[month]
        month += 1
    return month + 1, day + 1
