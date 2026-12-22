"""The shortest round trip (the page ``salesman``): a string round the pins of a
board, every pin once and back to the first, as short as it goes.

What is modelled. A board is a set of pins and the lengths between any two:
twelve Swiss towns in the plane of the national grid, pins thrown at random on a
square, pins on a circle, and ``burma14``, the fourteen towns of the TSPLIB with
the lengths its documentation prescribes. On it

* every round trip tried one after the other (:func:`go_on`): the first pin
  stays, the others run through their orders, and of a trip and its reverse only
  one is tried, so there are ``(n − 1)!/2``;
* the shortest one for certain (:func:`shortest`), by Bellman's and by Held and
  Karp's dynamic programming of 1962: for every set of pins and every last pin
  the shortest way there, ``(n − 1)(n − 2)·2^(n−3)`` additions;
* two quick rules: always on to the nearest pin (:func:`nearest`), and two legs
  taken out and put back the other way round as long as that is shorter
  (:func:`untangle`, 2-opt, Croes 1958);
* a length no round trip can go below (:func:`lower_bound`), Held and Karp's of
  1970: the first pin's two shortest legs and the shortest net over the others,
  with tolls on the pins that move the net towards a round trip.

Sources: Wikipedia, "Travelling salesman problem", "Held–Karp algorithm",
"2-opt"; Johnson and McGeoch, "The Traveling Salesman Problem: A Case Study in
Local Optimization" (1997, the authors' version of 1995); Reinelt, "TSPLIB 95".
The towns' places are those of their articles in the German Wikipedia, put on the
grid by swisstopo's approximate formulas, to 0.1 km.

What it leaves out: roads, railways, mountains, lakes and timetables (a leg is as
the crow flies), one-way legs, and the methods by which the large boards are
solved. Lengths alike to 10⁻⁹ count as alike and the earlier one stands, so a
board with several shortest trips gives the same one here and in the browser.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass

Point = tuple[float, float]
Tour = tuple[int, ...]
Lengths = tuple[tuple[float, ...], ...]

#: The towns and their places on the national grid, km east and north, the first
#: two million and one million metres left out.
SWISS: tuple[tuple[str, float, float], ...] = (
    ("zurich", 683.4, 247.4),
    ("geneva", 500.5, 117.3),
    ("basel", 611.2, 267.5),
    ("bern", 600.7, 199.7),
    ("lausanne", 538.3, 152.3),
    ("lucerne", 665.9, 211.6),
    ("st_gallen", 746.3, 254.3),
    ("chur", 759.7, 190.7),
    ("lugano", 717.5, 96.3),
    ("sion", 594.0, 120.2),
    ("neuchatel", 561.3, 204.5),
    ("schaffhausen", 689.7, 283.6),
)
#: ``burma14``: latitude and longitude as degrees and, behind the point, minutes.
BURMA: tuple[Point, ...] = (
    (16.47, 96.10),
    (16.47, 94.44),
    (20.09, 92.54),
    (22.39, 93.37),
    (25.23, 97.24),
    (22.00, 96.05),
    (20.47, 97.02),
    (17.20, 96.29),
    (16.30, 97.38),
    (14.05, 98.12),
    (16.53, 97.38),
    (21.52, 95.59),
    (19.41, 97.13),
    (20.09, 94.55),
)
BOARDS = ("swiss", "random", "ring", "burma", "hundred")
#: How many pins a board may have, the largest, and the most the exact method takes.
LEAST_PINS, MOST_PINS, HUNDRED, MOST_EXACT = 4, 12, 100, 14
#: The square of the random boards and the circle's radius, km.
SIDE_KM = 200.0
RADIUS_KM = 100.0
#: Two of a few thrown pins stand at least so far apart, or a finger could not tell them.
APART_KM = 22.0
EXHIBIT_PINS = 10
EXHIBIT_SEED = 1954
#: The bars the tried lengths are sorted into, from 0 to twice their average.
BINS = 50
#: The TSPLIB's π and its radius of the earth, km.
_TSPLIB_PI, _TSPLIB_KM = 3.141592, 6378.388
#: Lengths nearer than this are alike.
_ALIKE = 1e-9
#: The steps of the bound: so many, halved after so many without a gain.
_BOUND_ROUNDS, _PATIENCE = 100, 8
_MASK, _STEP = 0xFFFFFFFF, 0x6D2B79F5


@dataclass(frozen=True)
class Board:
    """The pins' places for the drawing, km east and north, and the lengths between them, km."""

    points: tuple[Point, ...]
    km: Lengths


@dataclass(frozen=True)
class Shortest:
    """The shortest round trip, its length and the additions it took to be sure."""

    tour: Tour
    km: float
    steps: int


@dataclass(frozen=True)
class Search:
    """Trying every round trip: the one next to be tried, how many were, the best
    so far, the sum of the lengths and how many fell into each bar."""

    order: Tour
    tried: int
    best: Tour
    best_km: float
    sum_km: float
    bins: tuple[int, ...]
    done: bool


# ── the boards ────────────────────────────────────────────────────────────────


def _apart(a: Point, b: Point) -> float:
    dx, dy = a[0] - b[0], a[1] - b[1]
    return math.sqrt(dx * dx + dy * dy)


def flat(points: Sequence[Point]) -> Board:
    """The board whose lengths are the straight ones between its pins."""
    places = tuple(points)
    return Board(places, tuple(tuple(_apart(a, b) for b in places) for a in places))


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in [0, 1)."""
    state = (seed + (index + 1) * _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t ^= (t + ((t ^ (t >> 7)) * (t | 61))) & _MASK
    return (t ^ (t >> 14)) / 2**32


def thrown(seed: int, n: int, apart: float) -> tuple[Point, ...]:
    """``n`` pins thrown on the square, to 0.1 km; one nearer than ``apart`` to another is thrown again."""
    points: list[Point] = []
    index = 0
    while len(points) < n:
        x, y = (math.floor(10 * SIDE_KM * _draw(seed, index + k)) / 10 for k in (0, 1))
        index += 2
        if all(_apart((x, y), p) >= apart for p in points):
            points.append((x, y))
    return tuple(points)


def _burma() -> Board:
    def radians(v: float) -> float:
        degrees = math.floor(v)
        return _TSPLIB_PI * (degrees + 5 * (v - degrees) / 3) / 180

    places = [(radians(lat), radians(lon)) for lat, lon in BURMA]

    def km(a: Point, b: Point) -> float:
        if a == b:
            return 0.0
        q1, q2, q3 = math.cos(a[1] - b[1]), math.cos(a[0] - b[0]), math.cos(a[0] + b[0])
        return float(math.floor(_TSPLIB_KM * math.acos(0.5 * ((1 + q1) * q2 - (1 - q1) * q3)) + 1))

    middle = math.cos(sum(lat for lat, _ in places) / len(places))
    points = tuple((_TSPLIB_KM * middle * lon, _TSPLIB_KM * lat) for lat, lon in places)
    return Board(points, tuple(tuple(km(a, b) for b in places) for a in places))


def board(name: str, n: int = EXHIBIT_PINS, seed: int = EXHIBIT_SEED) -> Board:
    """A board by its name; ``n`` counts for the towns, the thrown pins and the circle, ``seed`` for the throws."""
    if name not in BOARDS:
        raise ValueError(f"a board is one of {', '.join(BOARDS)}")
    if not LEAST_PINS <= n <= MOST_PINS:
        raise ValueError(f"a board has {LEAST_PINS} to {MOST_PINS} pins to choose")
    if not 0 <= seed < 2**32:
        raise ValueError("a seed is a whole number of 32 bits")
    if name == "swiss":
        return flat([(east, north) for _, east, north in SWISS[:n]])
    if name == "random":
        return flat(thrown(seed, n, APART_KM))
    if name == "ring":
        turns = [2 * math.pi * k / n for k in range(n)]
        return flat([(RADIUS_KM * math.sin(a), RADIUS_KM * math.cos(a)) for a in turns])
    return _burma() if name == "burma" else flat(thrown(seed, HUNDRED, 0.0))


# ── counting ──────────────────────────────────────────────────────────────────


def _check_pins(n: int) -> None:
    if n < 3:
        raise ValueError("a round trip has at least 3 pins")


def tours(n: int) -> int:
    """The round trips through ``n`` pins: ``(n − 1)!/2``, the way round not counted."""
    _check_pins(n)
    return math.factorial(n - 1) // 2


def steps(n: int) -> int:
    """The additions of the exact method: ``(n − 1)(n − 2)·2^(n−3)``."""
    _check_pins(n)
    return (n - 1) * (n - 2) * 2 ** (n - 3)


# ── a round trip ──────────────────────────────────────────────────────────────


def _check_tour(km: Lengths, tour: Sequence[int]) -> None:
    if sorted(tour) != list(range(len(km))):
        raise ValueError("a round trip takes every pin once")


def length(km: Lengths, tour: Sequence[int]) -> float:
    """The string's length, back to the first pin."""
    _check_tour(km, tour)
    return sum(km[tour[k - 1]][tour[k]] for k in range(len(tour)))


def mean_length(km: Lengths) -> float:
    """The average over all round trips: each leg is in ``2/(n − 1)`` of them."""
    n = len(km)
    _check_pins(n)
    return 2 / (n - 1) * sum(km[i][j] for i in range(n) for j in range(i + 1, n))


def _side(a: Point, b: Point, c: Point) -> float:
    return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])


def crossings(points: Sequence[Point], tour: Sequence[int]) -> tuple[Point, ...]:
    """Where the string runs over itself, legs that only share a pin left out."""
    legs = [(points[tour[k - 1]], points[tour[k]]) for k in range(len(tour))]
    found: list[Point] = []
    for i, (a, b) in enumerate(legs):
        for c, d in legs[i + 1 :]:
            one, other = _side(c, d, a), _side(c, d, b)
            if one * other < 0 and _side(a, b, c) * _side(a, b, d) < 0:
                u = one / (one - other)
                found.append((a[0] + u * (b[0] - a[0]), a[1] + u * (b[1] - a[1])))
    return tuple(found)


# ── the quick rules ───────────────────────────────────────────────────────────


def nearest(km: Lengths, start: int) -> Tour:
    """From ``start`` always on to the nearest pin not yet visited."""
    n = len(km)
    _check_pins(n)
    if not 0 <= start < n:
        raise ValueError("a round trip starts at a pin of the board")
    tour = [start]
    left = [k for k in range(n) if k != start]
    while left:
        here = km[tour[-1]]
        following = left[0]
        for k in left[1:]:
            if here[k] < here[following] - _ALIKE:
                following = k
        left.remove(following)
        tour.append(following)
    return tuple(tour)


def untangle(km: Lengths, tour: Sequence[int]) -> Tour:
    """The two legs taken out and put back the other way round that shorten the
    string most; the same trip if no two do."""
    _check_tour(km, tour)
    n = len(tour)
    gain, cut = -_ALIKE, None
    for i in range(n - 2):
        a, b = tour[i], tour[i + 1]
        for j in range(i + 2, n if i else n - 1):
            c, d = tour[j], tour[(j + 1) % n]
            change = km[a][c] + km[b][d] - km[a][b] - km[c][d]
            if change < gain:
                gain, cut = change - _ALIKE, (i, j)
    if cut is None:
        return tuple(tour)
    i, j = cut
    return (*tour[: i + 1], *reversed(tour[i + 1 : j + 1]), *tour[j + 1 :])


def untangled(km: Lengths, tour: Sequence[int]) -> tuple[Tour, int]:
    """:func:`untangle` until nothing more is gained, and how often that was."""
    held, moves = tuple(tour), 0
    while (after := untangle(km, held)) != held:
        held, moves = after, moves + 1
    return held, moves


# ── the shortest one ──────────────────────────────────────────────────────────


def shortest(km: Lengths) -> Shortest:
    """The shortest round trip by dynamic programming, from the last pin's set to the first's.

    ``way[s][k]`` is the shortest way from the first pin over all of the set ``s``
    (a bit for each other pin) that ends at ``k``: of all the orders of a set only
    the best is carried on.
    """
    n = len(km)
    _check_pins(n)
    if n > MOST_EXACT:
        raise ValueError(f"the exact method takes at most {MOST_EXACT} pins")
    others = n - 1
    way = [[math.inf] * others for _ in range(1 << others)]
    came = [[-1] * others for _ in range(1 << others)]
    count = 0
    for k in range(others):
        way[1 << k][k] = km[0][k + 1]
    for s in range(1, 1 << others):
        members = [k for k in range(others) if s >> k & 1]
        if len(members) < 2:
            continue
        for k in members:
            before = way[s ^ 1 << k]
            for j in members:
                if j == k:
                    continue
                count += 1
                total = before[j] + km[j + 1][k + 1]
                if total < way[s][k] - _ALIKE:
                    way[s][k], came[s][k] = total, j
    s = (1 << others) - 1
    last = 0
    for k in range(1, others):
        if way[s][k] + km[k + 1][0] < way[s][last] + km[last + 1][0] - _ALIKE:
            last = k
    tour, k = [0], last
    while k >= 0:
        tour.append(k + 1)
        s, k = s ^ 1 << k, came[s][k]
    return Shortest(tuple(tour), length(km, tour), count)


def _net(km: Lengths, toll: Sequence[float]) -> tuple[float, list[int]]:
    """The shortest net over all pins but the first, with the first pin's two
    shortest legs; how many legs meet at each pin."""
    n = len(km)
    key, joined, taken = [math.inf] * n, [1] * n, [False] * n
    legs = [0] * n
    key[1], total = 0.0, 0.0
    for _ in range(n - 1):
        here = -1
        for k in range(1, n):
            if not taken[k] and (here < 0 or key[k] < key[here]):
                here = k
        taken[here] = True
        if here != 1:
            legs[here] += 1
            legs[joined[here]] += 1
            total += key[here]
        for k in range(1, n):
            cost = km[here][k] + toll[here] + toll[k]
            if not taken[k] and cost < key[k]:
                key[k], joined[k] = cost, here
    first = sorted((km[0][k] + toll[0] + toll[k], k) for k in range(1, n))[:2]
    for cost, k in first:
        total += cost
        legs[k] += 1
    legs[0] = 2
    return total - 2 * sum(toll), legs


def lower_bound(km: Lengths, upper: float) -> float:
    """A length no round trip can go below; ``upper``, a known trip's, sets the pace.

    A round trip is a net of this kind itself, so it is never shorter than the
    shortest net; a toll on a pin is paid twice by every round trip, so it may be
    set at will: up where more than two legs meet, down where only one ends.
    """
    n = len(km)
    _check_pins(n)
    toll, best = [0.0] * n, 0.0
    pace, waited = 2.0, 0
    for _ in range(_BOUND_ROUNDS):
        value, legs = _net(km, toll)
        if value > best + _ALIKE:
            best, waited = value, 0
        else:
            waited += 1
            if waited == _PATIENCE:
                pace, waited = pace / 2, 0
        off = sum((k - 2) * (k - 2) for k in legs)
        if off == 0:
            return best
        step = pace * (upper - value) / off
        toll = [t + step * (k - 2) for t, k in zip(toll, legs, strict=True)]
    return best


# ── trying them all ───────────────────────────────────────────────────────────


def begin(km: Lengths) -> Search:
    """Nothing tried yet; next is the trip in the pins' own order."""
    n = len(km)
    _check_pins(n)
    return Search(tuple(range(n)), 0, (), math.inf, 0.0, (0,) * BINS, False)


def _advance(order: list[int]) -> bool:
    """The next order of all pins but the first, by the size of its numbers; False after the last."""
    n = len(order)
    i = n - 2
    while i > 0 and order[i] >= order[i + 1]:
        i -= 1
    if i == 0:
        return False
    j = n - 1
    while order[j] <= order[i]:
        j -= 1
    order[i], order[j] = order[j], order[i]
    order[i + 1 :] = reversed(order[i + 1 :])
    return True


def go_on(km: Lengths, search: Search, count: int) -> Search:
    """The next ``count`` round trips tried, or as many as are left."""
    n = len(km)
    if len(search.order) != n or count < 0:
        raise ValueError("a search goes on, on the board it began on")
    order, bins = list(search.order), list(search.bins)
    tried, best, best_km, total, done = search.tried, search.best, search.best_km, search.sum_km, search.done
    width = 2 * mean_length(km) / BINS
    for _ in range(count):
        if done:
            break
        here = 0.0
        for k in range(n):
            here += km[order[k - 1]][order[k]]
        tried += 1
        total += here
        bins[min(BINS - 1, int(here / width))] += 1
        if here < best_km - _ALIKE:
            best, best_km = tuple(order), here
        # A trip and its reverse are one: only that with the smaller number behind the first pin.
        # Once the largest stands there none is left.
        while True:
            done = not _advance(order) or order[1] == n - 1
            if done or order[1] < order[-1]:
                break
    return Search(tuple(order), tried, best, best_km, total, tuple(bins), done)
