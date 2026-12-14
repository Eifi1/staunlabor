"""The sticker album (the page ``album``): how many packets fill an album
alone, and how many each of a group of friends who swap their doubles.

The exhibit is a classic of chance, the coupon collector's problem, in the
shape every football tournament brings back: an album of ``n`` stickers (680
here), sold in packets of ``k`` different ones (five). Every sticker is as
likely as any other in every packet. How many packets until the album is full?

**Alone, one sticker at a time** (``k = 1``). With ``i − 1`` different
stickers in the album, a sticker bought is new with the chance
``(n − i + 1)/n``, so the ``i``-th new one takes ``n/(n − i + 1)`` stickers on
average, a geometric wait. Added up, ``E(T) = n·H_n``, ``H_n`` the ``n``-th
harmonic number, about ``n·ln n + γ·n + 1/2``: 4828 stickers for 680. The
waits are independent, so their variances add up too, to
``Var(T) = n²·H_n^(2) − n·H_n`` (Wikipedia, "Coupon collector's problem").

**Packets of ``k`` different stickers** change it a little, since a packet
never brings the same sticker twice. Computed exactly by the chain of the
number ``c`` of different stickers in the album: a packet brings ``j`` new ones
with the hypergeometric chance ``C(n − c, j)·C(c, k − j)/C(n, k)``; the mean
and the variance of the packets still to buy are worked backwards from the
full album (``spread``), the variance by the law of total variance: the
geometric wait for the next packet with anything new, and what it brings.
Sardy & Velenik's 930.84 packets for an album of 660 stickers in packets of
five (Stadje 1990's alternating sum) is this chain's mean. The chance that
the album is still not full after ``p`` packets is worked forwards, packet by
packet, the whole distribution over ``c`` (``beyond``).

**Friends who swap.** ``m`` collectors buy packets together and swap until
all ``m`` albums are full; a sticker fills as many albums as it has copies,
at most ``m`` (Sardy & Velenik's "optimal swapping", every double going to a
friend who lacks it). Round ``r``: each collector opens one packet. Each
sticker is in a given packet with the chance ``q = k/n``, independently of
the other packets, so its copies after ``t = m·r`` packets are binomial,
``B(t, q)``, exactly. The share of the ``m`` albums filled is the mean of
``min(B, m)/m`` (``share``), exact by the linearity of the mean. For the
rounds until every album is full (``each``) the chance that every sticker has
its ``m`` copies is taken as the product of each one's own chance,
``P(B ≥ m)^n``, as if the stickers came independently of one another: each
one's count is exact, only that a packet holds exactly ``k`` is left out. That
makes the stickers' counts slightly negatively dependent, so the product is a
little too likely to be full and the rounds a little too few: alone, 0.06 %
below the chain for 680 stickers, at most 0.9 % for the smallest albums the
page offers. So alone the chain counts, and the product only with friends.

**One collection** comes from a generator of this module's own, Mulberry32
(galton's, dice's and the others', written again here so a change there
unchecks nothing here), whose 32-bit integer steps a browser repeats bit for
bit; its state is the seed plus one step per draw. Packet ``i`` takes the
draws ``k·i`` to ``k·i + k − 1``, the ``j``-th taking the place ``⌊(n − j)·u⌋``
among the stickers not yet in the packet, in their order; in round ``r`` the
``m`` collectors open packets ``m·r`` to ``m·r + m − 1`` (``collect``).

**What it leaves out.** Rare stickers: Sardy & Velenik counted 6000 stickers
from twelve boxes and found nothing against all of them being equally
common. Boxes of different stickers, and buying the last missing ones from
the publisher, which their note counts in and this model does not. Swapping
that is not perfect (each one swapping his own doubles for what he lacks,
less cost-effective by their account), and collectors who give up.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The exhibit: an album of 680 stickers in packets of five different ones,
#: filled alone; a packet for a franc, Sardy & Velenik's Swiss price; and its
#: first collection's seed, the year of their note.
EXHIBIT_STICKERS = 680
EXHIBIT_PACKET = 5
EXHIBIT_COLLECTORS = 1
EXHIBIT_PRICE_CHF = 1.0
EXHIBIT_SEED = 2010
#: The albums, packets and groups the page offers.
FEWEST_STICKERS = 50
MOST_STICKERS = 1000
MOST_PACKET = 10
MOST_COLLECTORS = 20
#: The most rounds one collection runs: alone, with single stickers and the
#: largest album, the chance to need more is about 1000·e^(−50), never seen.
MOST_ROUNDS = 50_000
#: Where ``each`` stops: once the chance that some sticker still lacks a copy
#: is below this for every group, the rounds left add nothing a double holds.
_NEGLIGIBLE = 1e-17
#: The least chance ``beyond`` carries at the short end of the album: below
#: it a double turns subnormal, which changes no printed digit and made the
#: largest album with single stickers some twenty times slower in a browser.
_FLOOR = 1e-300

_MASK = 0xFFFFFFFF
#: Mulberry32's step, added to the state for every draw.
_STEP = 0x6D2B79F5


@dataclass(frozen=True)
class Spread:
    """Packets bought alone until the album holds the stickers asked for:
    their mean and their standard deviation."""

    mean: float
    sd: float


@dataclass(frozen=True)
class Collection:
    """One collection of a group, round by round."""

    #: The places filled in the group's albums after each round; a sticker's
    #: copies beyond the group's size are doubles nobody needs.
    filled: tuple[int, ...]
    #: Each sticker's copies after the last round.
    copies: tuple[int, ...]
    #: The round that filled every album, if one did.
    full: int | None


def _checked(stickers: int, packet: int, collectors: int = 1) -> None:
    if not FEWEST_STICKERS <= stickers <= MOST_STICKERS:
        raise ValueError(f"an album has {FEWEST_STICKERS} to {MOST_STICKERS} stickers")
    if not 1 <= packet <= MOST_PACKET:
        raise ValueError(f"a packet holds 1 to {MOST_PACKET} stickers")
    if not 1 <= collectors <= MOST_COLLECTORS:
        raise ValueError(f"1 to {MOST_COLLECTORS} collectors")


def _choose(a: int, b: int) -> float:
    """``a`` choose ``b`` as a float, multiplied out in one order, so a
    browser's doubles round as these do."""
    if b < 0 or b > a:
        return 0.0
    out = 1.0
    for i in range(1, b + 1):
        out = out * (a - b + i) / i
    return out


def _rows(stickers: int, packet: int) -> list[list[float]]:
    """For each count ``c`` of different stickers in the album, the chance
    that a packet brings ``j`` new ones, ``j`` from 0."""
    total = _choose(stickers, packet)
    return [
        [_choose(stickers - c, j) * _choose(c, packet - j) / total for j in range(min(packet, stickers - c) + 1)]
        for c in range(stickers + 1)
    ]


def spread(stickers: int, packet: int, target: int | None = None, start: int = 0) -> Spread:
    """The packets bought alone from ``start`` different stickers until the
    album holds at least ``target`` (all of them unless asked): the chain worked
    backwards from the target, the mean and the variance by the law of total
    variance."""
    _checked(stickers, packet)
    goal = stickers if target is None else target
    if not 0 <= start < goal <= stickers:
        raise ValueError("the album starts with fewer stickers than it is to hold, and holds at most all")
    rows = _rows(stickers, packet)
    mean = [0.0] * (stickers + 1)
    var = [0.0] * (stickers + 1)
    for c in range(goal - 1, start - 1, -1):
        row = rows[c]
        leave = 0.0
        for j in range(1, len(row)):
            leave += row[j]
        ahead = ahead_sq = ahead_var = 0.0
        for j in range(1, len(row)):
            w = row[j] / leave
            ahead += w * mean[c + j]
            ahead_sq += w * mean[c + j] * mean[c + j]
            ahead_var += w * var[c + j]
        mean[c] = 1.0 / leave + ahead
        var[c] = row[0] / (leave * leave) + ahead_var + max(0.0, ahead_sq - ahead * ahead)
    return Spread(mean=mean[start], sd=math.sqrt(var[start]))


def beyond(stickers: int, packet: int, packets: int) -> float:
    """The chance that ``packets`` packets bought alone leave the album short:
    the chain worked forwards, the whole distribution packet by packet, the
    album's short counts added up (not one minus the full, which would lose the
    digits of a small chance). The fewest stickers whose chance has fallen
    below ``_FLOOR`` are dropped from the count."""
    _checked(stickers, packet)
    if not 0 <= packets <= MOST_ROUNDS:
        raise ValueError(f"0 to {MOST_ROUNDS} packets")
    rows = _rows(stickers, packet)
    dist = [0.0] * (stickers + 1)
    dist[0] = 1.0
    low = high = 0
    for _ in range(packets):
        after = [0.0] * (stickers + 1)
        for c in range(low, high + 1):
            mass = dist[c]
            if mass == 0.0:
                continue
            row = rows[c]
            for j in range(len(row)):
                after[c + j] += mass * row[j]
        high = min(stickers, high + packet)
        while low < high and after[low] <= _FLOOR:
            low += 1
        dist = after
    short = 0.0
    for c in range(low, stickers):
        short += dist[c]
    return short


def _step(terms: list[float], q: float) -> None:
    """The binomial chances of 0 to ``len(terms) − 1`` copies, one packet on."""
    keep = 1.0 - q
    for i in range(len(terms) - 1, 0, -1):
        terms[i] = terms[i] * keep + terms[i - 1] * q
    terms[0] *= keep


def _short(below: float, stickers: int) -> float:
    """The chance that some sticker is short, ``1 − (1 − below)^n``, with the
    stickers taken as independent; ``expm1`` and ``log1p`` keep a small one's
    digits."""
    if below >= 1.0:
        return 1.0
    return -math.expm1(stickers * math.log1p(-below))


def each(stickers: int, packet: int, most: int = MOST_COLLECTORS) -> tuple[float, ...]:
    """The rounds (packets each) until every album of a group is full, for
    groups of 1 to ``most`` collectors: alone the chain's mean, with friends
    the product of the stickers' own chances, ``Σ_r (1 − P(B_r ≥ m)^n)``, one
    pass over the packets for every group."""
    _checked(stickers, packet, most)
    q = packet / stickers
    terms = [1.0] + [0.0] * (most - 1)
    sums = [0.0] * most
    packets = 0
    while True:
        below = 0.0
        for m in range(1, most + 1):
            below += terms[m - 1]
            if packets % m == 0:
                sums[m - 1] += _short(below, stickers)
        if packets > 0 and stickers * below < _NEGLIGIBLE:
            break
        _step(terms, q)
        packets += 1
    sums[0] = spread(stickers, packet).mean
    return tuple(sums)


def _filled(terms: list[float], collectors: int) -> float:
    below = partial = 0.0
    for i, p in enumerate(terms):
        below += p
        partial += i * p
    return (partial + collectors * (1.0 - below)) / collectors


def share(stickers: int, packet: int, collectors: int, rounds: int) -> tuple[float, ...]:
    """The share of the group's albums filled on average after 0 to ``rounds``
    rounds: the mean of ``min(B, m)/m`` with ``B`` binomial, exact."""
    _checked(stickers, packet, collectors)
    if not 0 <= rounds <= MOST_ROUNDS:
        raise ValueError(f"0 to {MOST_ROUNDS} rounds")
    q = packet / stickers
    terms = [1.0] + [0.0] * (collectors - 1)
    out = [_filled(terms, collectors)]
    for _ in range(rounds):
        for _ in range(collectors):
            _step(terms, q)
        out.append(_filled(terms, collectors))
    return tuple(out)


def _seeded(seed: int) -> None:
    if not 0 <= seed <= _MASK:
        raise ValueError("a seed is a whole number from 0 to 2³² − 1")


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in ``[0, 1)``: its
    state is the seed plus ``index + 1`` steps."""
    state = (seed + (index + 1) * _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
    return ((t ^ (t >> 14)) & _MASK) / 4294967296


def _contents(stickers: int, packet: int, seed: int, index: int) -> tuple[int, ...]:
    chosen: list[int] = []
    for j in range(packet):
        place = int(_draw(seed, packet * index + j) * (stickers - j))
        for taken in sorted(chosen):
            if taken <= place:
                place += 1
        chosen.append(place)
    return tuple(chosen)


def contents(stickers: int, packet: int, seed: int, index: int) -> tuple[int, ...]:
    """Packet ``index`` (from 0) of the collection from ``seed``: its stickers,
    numbered from 0, in the order drawn, all different."""
    _checked(stickers, packet)
    _seeded(seed)
    if not 0 <= index < MOST_ROUNDS * MOST_COLLECTORS:
        raise ValueError("no such packet")
    return _contents(stickers, packet, seed, index)


def collect(stickers: int, packet: int, collectors: int, seed: int, rounds: int) -> Collection:
    """``rounds`` rounds of a group's collection from ``seed``, or fewer if
    every album is full before: each collector opens a packet a round, and
    the group's copies fill as many albums as they reach."""
    _checked(stickers, packet, collectors)
    _seeded(seed)
    if not 0 <= rounds <= MOST_ROUNDS:
        raise ValueError(f"0 to {MOST_ROUNDS} rounds")
    copies = [0] * stickers
    filled: list[int] = []
    places = 0
    full = None
    for r in range(rounds):
        for who in range(collectors):
            for s in _contents(stickers, packet, seed, collectors * r + who):
                places += copies[s] < collectors
                copies[s] += 1
        filled.append(places)
        if places == stickers * collectors:
            full = r + 1
            break
    return Collection(filled=tuple(filled), copies=tuple(copies), full=full)
