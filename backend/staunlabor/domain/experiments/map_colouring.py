"""Four colours are enough: a map to paint so that no two neighbours share a
colour, by hand, by rules without a second look, and by a search that takes
back what was wrong.

**The map** (:func:`atlas`). A sheet of hexagons, each belonging to one country
or to none. Two countries are neighbours if two of their hexagons share a side.
At a corner of the sheet only three hexagons meet and each two of them share a
side, so the case that does not count, "merely a corner where three or more
regions meet" (English Wikipedia, "Four color theorem"), cannot arise. Every
country is in one piece, as the theorem asks. What is left of a map for its
colours is the net (:attr:`Atlas.net`): who borders on whom.

**Switzerland** (:data:`SWISS`). 26 cantons, the hexagons laid by this site so
that exactly those touch that share a border in swisstopo's swissBOUNDARIES3D
(read on 2026-12-23 through api3.geo.admin.ch; the lengths of the shared lines
are in ``tests/unit/test_experiment_fourcolours.py``). Exclaves are left out:
the theorem speaks of countries in one piece. That costs one border, Obwalden
and Uri, who touch only at Engelberg: 56 instead of 57. A small canton gets
three hexagons, more than its size.

**Without a second look** (:func:`paint_in_order`). The countries in some order,
each in the first colour that no painted neighbour has. How many colours that
takes hangs on the order (English Wikipedia, "Greedy coloring"). An unlucky one
(:func:`unlucky_order`) is the worst of 300 shuffled ones. For Switzerland it takes
six, and the tests show by search that no order takes seven. The peeled order
(:func:`peeled_order`) lifts the country with the fewest neighbours
off, then the next off what is left, and paints them back the other way round.
A net drawn without crossings has always a country with at most five neighbours
(from Euler's formula), so no country meets more than five painted ones and six
colours do for every map. On this map of Switzerland no canton meets more than
three, so four do: a proof without a computer.

**With a second look** (:func:`search`). One country after the other, each time
the first colour that fits; where none does, the last one painted is taken back
and gets its next. A new colour is only opened after all those before it, since
swapping two colours changes nothing. When every way has been tried, the colours
in the pot are too few, which is a proof.

**How many ways** (:func:`ways`). The number of colourings with ``k`` colours,
Birkhoff's chromatic polynomial (1912) at ``k``. Counted country by country: of
the painted ones only those with unpainted neighbours matter, and of these only
who shares a colour with whom. With ``m`` colours on them a new country takes one
of these where no neighbour has it, or one of the ``k − m`` others.

**What it leaves out.** Why four colours always do: Appel and Haken's proof of
1976 needed a computer, and this search only finds the four for the map before
it. Countries in several pieces, which may need more. The sea, which is no
country here.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass

#: The sheet, in hexagons; its rows 0, 2, 4, … are set half a hexagon to the right.
COLS = 23
ROWS = 17
#: Outside every country.
SEA = -1
MAPS = ("swiss", "ring", "twelve", "drawn")
#: The countries of a drawn map.
LEAST_COUNTRIES = 5
MOST_COUNTRIES = 40
#: The colours in the pot.
LEAST_COLOURS = 3
MOST_COLOURS = 7
MOST_SEED = 2**32 - 1
#: The shuffled orders of which the unlucky one is the worst.
TRIES = 300

#: The cantons as the Federal Constitution lists them; on :data:`SWISS` the letters A to Z.
CANTONS = (
    "ZH",
    "BE",
    "LU",
    "UR",
    "SZ",
    "OW",
    "NW",
    "GL",
    "ZG",
    "FR",
    "SO",
    "BS",
    "BL",
    "SH",
    "AR",
    "AI",
    "SG",
    "GR",
    "AG",
    "TG",
    "TI",
    "VD",
    "VS",
    "NE",
    "GE",
    "JU",
)
SWISS = (
    ".............NNT.......",
    "........LL...ANTTT.....",
    "........LMSSAAATQQQ....",
    "......ZZMMSSSAAAQOOQ...",
    ".....ZZKKSSSIAAQOPPQ...",
    ".....XZKKBCCCIEQQQPQ...",
    "....XXBBBBCCCIEHHQQ....",
    "....XXBBBBBCCEEEHHQRRR.",
    "..VVJJBBBBFFGGDDRRRRRRR",
    "..VVVJJBBBBFBGDDRRRRRRR",
    ".VVVJJJBBBBBBDUURRRRRRR",
    ".VVVVJJBBBBBBDUURRRRRRR",
    "VV..VVBBWWWWWUUURRRRRR.",
    "YY...VWWWWWW.UUUUR.....",
    "Y...WWWWWWW..UUUU......",
    ".....WWWWWW............",
    ".....WWWWW.............",
)
#: One country and five round it.
RING = (
    "..........BBB..........",
    "........BBBBBBBB.......",
    ".......FBBBBBBBC.......",
    "......FFFBBBBBBCCC.....",
    ".....FFFFBBBBBCCCC.....",
    ".....FFFFFBAABCCCCC....",
    ".....FFFFAAAAACCCC.....",
    ".....FFFFAAAAAACCCC....",
    "....FFFFFAAAAACCCCC....",
    ".....FFFFAAAAAACCCC....",
    ".....FEEEAAAAADDDC.....",
    ".....EEEEEEAADDDDDD....",
    ".....EEEEEEEDDDDDD.....",
    "......EEEEEEDDDDDD.....",
    ".......EEEEEDDDD.......",
    "........EEEEDDDD.......",
    "..........EED..........",
)
#: Twelve countries, each with exactly five neighbours: a dodecahedron pressed flat.
TWELVE = (
    ".......LLLLLLLLL.......",
    "......LLLLLKGLLLLL.....",
    ".....LLLKKKGGGGLLL.....",
    ".....LLLKKKKGGGGLLL....",
    "....LLKKKKBBBGGGGLL....",
    "....LLKKKFBBBBCGGGLL...",
    "...LLLKKFFBBBCCGGLLL...",
    "....LLJJFFFAACCCHHLL...",
    "...LLJJJFFAAACCHHHLL...",
    "....LLJJFEEAADDCHHLL...",
    "...LLLJJEEEEDDDHHLLL...",
    "....LLJJJEEEDDDHHHLL...",
    "....LLJJJIEEDIHHHLL....",
    ".....LLLJIIIIIIHLLL....",
    ".....LLLIIIIIIILLL.....",
    "......LLLLLIILLLLL.....",
    ".......LLLLLLLLL.......",
)
_DRAWN_ON = {"swiss": SWISS, "ring": RING, "twelve": TWELVE}

_MASK = 2**32 - 1
_STEP = 0x6D2B79F5

Net = tuple[tuple[int, ...], ...]


@dataclass(frozen=True)
class Task:
    """The page's start: which map, how many countries if it is a drawn one and
    from which seed, and the colours in the pot."""

    name: str = "swiss"
    countries: int = 20
    seed: int = 1
    colours: int = 4

    def __post_init__(self) -> None:
        if self.name not in MAPS:
            raise ValueError(f"the maps are {', '.join(MAPS)}")
        if not LEAST_COUNTRIES <= self.countries <= MOST_COUNTRIES:
            raise ValueError(f"a drawn map has {LEAST_COUNTRIES} to {MOST_COUNTRIES} countries")
        if not 0 <= self.seed <= MOST_SEED:
            raise ValueError("a seed is a whole number below 2³²")
        _check_pot(self.colours)


@dataclass(frozen=True)
class Atlas:
    """A map: whose each hexagon is, row by row, and who borders on whom."""

    cells: tuple[int, ...]
    #: For each country its neighbours, the smallest number first.
    net: Net


@dataclass(frozen=True)
class Attempt:
    """What was done, country by country, and how it ended."""

    #: ``(country, colour)`` in turn; colour 0 takes the country's colour back.
    steps: tuple[tuple[int, int], ...]
    #: Whether every country has its colour at the end.
    done: bool
    #: The country for which no colour was left, or -1.
    stuck: int


def _check_pot(colours: int) -> None:
    if not LEAST_COLOURS <= colours <= MOST_COLOURS:
        raise ValueError(f"the pot holds {LEAST_COLOURS} to {MOST_COLOURS} colours")


# ── the maps ─────────────────────────────────────────────────────────────────


def _beside(cell: int) -> list[int]:
    """The hexagons that share a side with this one."""
    row, col = divmod(cell, COLS)
    shift = 1 - row % 2
    places = (
        (row, col - 1),
        (row, col + 1),
        (row - 1, col - 1 + shift),
        (row - 1, col + shift),
        (row + 1, col - 1 + shift),
        (row + 1, col + shift),
    )
    return [r * COLS + c for r, c in places if 0 <= r < ROWS and 0 <= c < COLS]


def net_of(cells: Sequence[int]) -> Net:
    """Who borders on whom: countries with two hexagons side by side."""
    net: list[set[int]] = [set() for _ in range(max(cells) + 1)]
    for cell, country in enumerate(cells):
        for other in (cells[b] for b in _beside(cell)):
            if country != SEA and other != SEA and other != country:
                net[country].add(other)
    return tuple(tuple(sorted(n)) for n in net)


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in [0, 1)."""
    state = (seed + (index + 1) * _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t ^= (t + ((t ^ (t >> 7)) * (t | 61))) & _MASK
    return (t ^ (t >> 14)) / 2**32


def _drawn(countries: int, seed: int) -> tuple[int, ...]:
    """Countries grown from a hexagon each until the sheet is full: a free hexagon beside
    one of them is drawn and joins it, so every country is in one piece."""
    cells = [SEA] * (COLS * ROWS)
    free: list[tuple[int, int]] = []
    index = 0

    def claim(cell: int, country: int) -> None:
        cells[cell] = country
        free.extend((b, country) for b in _beside(cell) if cells[b] == SEA)

    country = 0
    while country < countries:
        cell = math.floor(COLS * ROWS * _draw(seed, index))
        index += 1
        if cells[cell] == SEA:
            claim(cell, country)
            country += 1
    while free:
        pick = math.floor(len(free) * _draw(seed, index))
        index += 1
        cell, country = free[pick]
        free[pick] = free[-1]
        free.pop()
        if cells[cell] == SEA:
            claim(cell, country)
    return tuple(cells)


def atlas(name: str, countries: int = 20, seed: int = 1) -> Atlas:
    """One of the :data:`MAPS`; the two numbers matter for a drawn one only."""
    Task(name=name, countries=countries, seed=seed)
    if name == "drawn":
        cells = _drawn(countries, seed)
    else:
        cells = tuple(SEA if c == "." else ord(c) - ord("A") for row in _DRAWN_ON[name] for c in row)
    return Atlas(cells, net_of(cells))


def borders(net: Net) -> int:
    """How many pairs of neighbours there are."""
    return sum(len(n) for n in net) // 2


def clashes(net: Net, colours: Sequence[int]) -> tuple[tuple[int, int], ...]:
    """The pairs of neighbours in one colour; 0 is unpainted."""
    return tuple((a, b) for a, near in enumerate(net) for b in near if a < b and colours[a] == colours[b] != 0)


# ── without a second look ────────────────────────────────────────────────────


def listed_order(net: Net) -> tuple[int, ...]:
    """The countries as they are numbered."""
    return tuple(range(len(net)))


def peeled_order(net: Net) -> tuple[int, ...]:
    """The country with the fewest neighbours lifted off again and again (of several the
    one with the highest number), then all put back the other way round."""
    left = set(range(len(net)))
    lifted = []
    while left:
        country = min(left, key=lambda c: (sum(1 for n in net[c] if n in left), -c))
        left.remove(country)
        lifted.append(country)
    return tuple(reversed(lifted))


def painted_before(net: Net, order: Sequence[int]) -> tuple[int, ...]:
    """For each country in turn: how many of its neighbours come before it."""
    place = {country: i for i, country in enumerate(order)}
    return tuple(sum(1 for n in net[country] if place[n] < i) for i, country in enumerate(order))


def paint_in_order(net: Net, order: Sequence[int], colours: int) -> Attempt:
    """Each country in the first colour no painted neighbour has, until one finds none."""
    _check_pot(colours)
    painted = [0] * len(net)
    steps = []
    for country in order:
        taken = {painted[n] for n in net[country]}
        colour = next((c for c in range(1, colours + 1) if c not in taken), 0)
        if colour == 0:
            return Attempt(tuple(steps), False, country)
        painted[country] = colour
        steps.append((country, colour))
    return Attempt(tuple(steps), True, -1)


def unlucky_order(net: Net, seed: int = 1) -> tuple[int, ...]:
    """Of :data:`TRIES` shuffled orders the first in which the rule takes the most colours."""
    worst: tuple[int, ...] = ()
    most = 0
    index = 0
    for _ in range(TRIES):
        order = list(range(len(net)))
        for last in range(len(net) - 1, 0, -1):
            pick = math.floor((last + 1) * _draw(seed, index))
            index += 1
            order[last], order[pick] = order[pick], order[last]
        used = _first_fits(net, order)
        if used > most:
            worst, most = tuple(order), used
    return worst


def _first_fits(net: Net, order: Sequence[int]) -> int:
    """How many colours the rule takes in this order when the pot never runs dry."""
    painted = [0] * len(net)
    for country in order:
        taken = {painted[n] for n in net[country]}
        painted[country] = next(c for c in range(1, len(net) + 1) if c not in taken)
    return max(painted)


# ── with a second look ───────────────────────────────────────────────────────


def _tight_order(net: Net) -> list[int]:
    """Next always the country with the most neighbours already in line, of several the
    one with the most neighbours, then the first."""
    order: list[int] = []
    while len(order) < len(net):
        rest = [c for c in range(len(net)) if c not in order]
        order.append(max(rest, key=lambda c: (sum(1 for n in net[c] if n in order), len(net[c]), -c)))
    return order


def search(net: Net, colours: int) -> Attempt:
    """Paint one after the other and take back what leads nowhere, until all are painted
    or every way has been tried."""
    _check_pot(colours)
    order = _tight_order(net)
    painted = [0] * len(net)
    steps: list[tuple[int, int]] = []
    #: How many colours were open before each country in line.
    opened = [0]
    at = 0
    while 0 <= at < len(order):
        country = order[at]
        before = painted[country]
        if before:
            painted[country] = 0
            steps.append((country, 0))
        taken = {painted[n] for n in net[country]}
        most = min(colours, opened[at] + 1)
        colour = next((c for c in range(before + 1, most + 1) if c not in taken), 0)
        if colour:
            painted[country] = colour
            steps.append((country, colour))
            opened[at + 1 :] = [max(opened[at], colour)]
            at += 1
        else:
            at -= 1
    return Attempt(tuple(steps), at == len(order), -1)


def _from_west(sheet: Atlas) -> list[int]:
    """The countries from west to east, by the mean column of their hexagons: so few of the
    painted ones have unpainted neighbours at any time."""
    columns: list[list[int]] = [[] for _ in sheet.net]
    for cell, country in enumerate(sheet.cells):
        if country != SEA:
            columns[country].append(cell % COLS)
    return sorted(range(len(sheet.net)), key=lambda c: (sum(columns[c]) / len(columns[c]), c))


def ways(sheet: Atlas, colours: int) -> int:
    """The number of colourings with at most ``colours`` colours, clashes excluded."""
    net, order = sheet.net, _from_west(sheet)
    tallies: dict[tuple[int, ...], int] = {(): 1}
    active: list[int] = []
    for at, country in enumerate(order):
        rest = set(order[at + 1 :])
        still = [c for c in (*active, country) if any(n in rest for n in net[c])]
        beside = [i for i, c in enumerate(active) if c in net[country]]
        following: dict[tuple[int, ...], int] = {}
        for groups, count in tallies.items():
            in_use = len(set(groups))
            barred = {groups[i] for i in beside}
            for group in range(in_use + 1):
                weight = 1 if group < in_use else colours - in_use
                if group in barred or weight <= 0:
                    continue
                now = dict(zip((*active, country), (*groups, group), strict=True))
                key = _renamed([now[c] for c in still])
                following[key] = following.get(key, 0) + count * weight
        tallies, active = following, still
    return sum(tallies.values())


def _renamed(groups: Sequence[int]) -> tuple[int, ...]:
    """The groups numbered as they first come, so that equal cases are counted as one."""
    names: dict[int, int] = {}
    return tuple(names.setdefault(g, len(names)) for g in groups)


def fewest(sheet: Atlas) -> int:
    """The smallest number of colours that does."""
    return next(k for k in range(1, len(sheet.net) + 1) if ways(sheet, k) > 0)
