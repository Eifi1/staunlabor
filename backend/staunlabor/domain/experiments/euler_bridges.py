"""Seven bridges, one walk: whether a walk over every bridge, each just once, exists,
told from the number of bridges at each piece of land; the walk itself; and the
shortest one where some have to be crossed twice.

**A net** (:class:`Net`) is a number of places, counted from 0, and the bridges between
them, each a pair of places; two bridges may join the same two. Nothing else of a town
matters: "the choice of route inside each land mass is irrelevant" (English Wikipedia,
"Seven Bridges of Königsberg"), after L. Euler, *Solutio problematis ad geometriam situs
pertinentis*, Commentarii 8 (for 1736), 128–140, read in M. Behrend's transcription and
translation.

**The nets of the page** (:data:`SITES`, :data:`START`). Königsberg has ten sites for a
bridge: the seven of Euler's time, the Kaiserbrücke of 1905 and two this site made up;
*old* starts with the seven, *today* with the five sites still bridged. The other
drawings have dots, and room for two lines between any two of them: the house drawn in
one stroke, the five-pointed star in its pentagon, Euler's own example of six places and
fifteen bridges (§15), and an empty sheet.

**The rule** (:func:`starts`). With more than two places where an odd number of bridges
ends there is no walk; with exactly two it begins at one of them; with none it begins
anywhere and ends where it began (§20). The bridges must hang together
(:func:`pieces`), which Euler takes for granted. That the walk then exists he states;
C. Hierholzer proved it (1873). Euler's own sum, :func:`letters`: how often each place
has to stand in the list of places passed, at least.

**The walk** (:func:`route`) is Hierholzer's: on over unused bridges until none is left,
then back along the way, and wherever one is still open a further loop is put in. Each
bridge is taken up once and laid down once.

**Where there is none** (:func:`twice`, :func:`shortest`): the fewest bridges to cross a
second time, by pairing the odd places along shortest ways, two of them left out as start
and end (the route inspection or Chinese postman problem, every bridge counted as long
as any other). All pairings are tried, which does for six places.

**How many walks** (:func:`ways`, :func:`attempts`), counted, not calculated: two
parallel bridges make two walks, and a walk and its reverse are two.

**What it leaves out.** The length of the ways, streets of one direction, and everything
that is a town's: the page's river is a drawing, not a map.
"""

from __future__ import annotations

from collections import Counter
from collections.abc import Sequence
from dataclasses import dataclass
from functools import cache, lru_cache
from itertools import combinations, pairwise

MOST_PLACES = 6
MOST_BRIDGES = 16

Pair = tuple[int, int]


def _pairs(places: int) -> tuple[Pair, ...]:
    """Room for two lines between any two dots; line ``2k`` and ``2k + 1`` join the same."""
    return tuple(pair for pair in combinations(range(places), 2) for _ in range(2))


#: Königsberg: 0 the Altstadt on the north bank, 1 the Kneiphof, 2 the Vorstadt on the
#: south bank, 3 the Lomse. In turn: Krämer-, Schmiede-, Grüne, Köttel-, Honig-, Holz-,
#: Hohe Brücke; the Kaiserbrücke of 1905; one of ours in the west and one in the east.
_TOWN: tuple[Pair, ...] = ((0, 1), (0, 1), (1, 2), (1, 2), (1, 3), (0, 3), (2, 3), (2, 3), (0, 2), (0, 3))

NETS = ("old", "today", "house", "star", "euler", "own")
PLACES = {"old": 4, "today": 4, "house": 5, "star": 5, "euler": 6, "own": 6}
#: Where a bridge can stand, by net.
SITES: dict[str, tuple[Pair, ...]] = {name: _TOWN if PLACES[name] == 4 else _pairs(PLACES[name]) for name in NETS}


def _of(places: int, lines: str) -> tuple[int, ...]:
    """The sites of lines written as pairs of letters, A for place 0; a pair again is its second line."""
    seen: Counter[Pair] = Counter()
    sites = []
    for line in lines.split():
        a, b = sorted("ABCDEF".index(letter) for letter in line)
        sites.append(_pairs(places).index((a, b)) + seen[a, b])
        seen[a, b] += 1
    return tuple(sorted(sites))


#: The sites with a bridge as the page opens a net. The house: A and B on the ground,
#: C over B, D over A, E the ridge. Euler's example: his §15, "EaFbBcFdAeFfCgAhCiDkAmEnApBqElD".
START: dict[str, tuple[int, ...]] = {
    "old": (0, 1, 2, 3, 4, 5, 6),
    "today": (0, 2, 4, 5, 6),
    "house": _of(5, "AB BC CD DA AC BD CE DE"),
    "star": _of(5, "AB AC AD AE BC BD BE CD CE DE"),
    "euler": _of(6, "EF FB BF FA AF FC CA AC CD DA AE EA AB BE ED"),
    "own": (),
}


@dataclass(frozen=True)
class Task:
    """The page's start: which net lies on the sheet."""

    net: str = "old"

    def __post_init__(self) -> None:
        if self.net not in NETS:
            raise ValueError(f"the nets are {', '.join(NETS)}")


@dataclass(frozen=True)
class Net:
    places: int
    bridges: tuple[Pair, ...]

    def __post_init__(self) -> None:
        if not 2 <= self.places <= MOST_PLACES:
            raise ValueError(f"a net has 2 to {MOST_PLACES} places")
        if any(a == b or not {a, b} <= set(range(self.places)) for a, b in self.bridges):
            raise ValueError("a bridge joins two places of the net")


@dataclass(frozen=True)
class Walk:
    """Where a walk begins and the bridges it crosses, in turn, by their place in the net."""

    start: int
    bridges: tuple[int, ...]


def net_of(name: str, built: Sequence[int] | None = None) -> Net:
    """The net of these sites, or as the page opens it."""
    sites = SITES[Task(name).net]
    built = START[name] if built is None else built
    if len(built) > MOST_BRIDGES:
        raise ValueError(f"a net has at most {MOST_BRIDGES} bridges")
    if any(not 0 <= site < len(sites) for site in built) or len(set(built)) != len(built):
        raise ValueError("a bridge stands on a site of its own")
    return Net(PLACES[name], tuple(sites[site] for site in built))


# ── what the numbers of bridges say ──────────────────────────────────────────


def counts(net: Net) -> tuple[int, ...]:
    """How many bridges end at each place."""
    return tuple(sum(place in bridge for bridge in net.bridges) for place in range(net.places))


def odd(net: Net) -> tuple[int, ...]:
    """The places where an odd number of bridges ends; there is always an even number of them."""
    return tuple(place for place, count in enumerate(counts(net)) if count % 2)


def pieces(net: Net) -> int:
    """Into how many parts the bridges fall; places without a bridge do not count."""
    group = list(range(net.places))
    for a, b in net.bridges:
        group = [group[a] if g == group[b] else g for g in group]
    return len({group[a] for a, _ in net.bridges})


def letters(net: Net) -> int:
    """Euler's sum: how often the places have to be named, at least, in a walk over all."""
    return sum((count + 1) // 2 for count in counts(net))


def starts(net: Net) -> tuple[int, ...]:
    """The places from which a walk over every bridge, each once, can begin."""
    ends = odd(net)
    if pieces(net) != 1 or len(ends) > 2:
        return ()
    return ends or tuple(place for place, count in enumerate(counts(net)) if count)


# ── how many walks ───────────────────────────────────────────────────────────


@lru_cache(maxsize=16)
def ways(net: Net) -> tuple[int, ...]:
    """From each place, the number of walks over every bridge, each once."""
    # In turn for every choice of bridges: over one of them first, then the ways over the others.
    table = [[1] * net.places]
    for chosen in range(1, 1 << len(net.bridges)):
        row = [0] * net.places
        for k, (a, b) in enumerate(net.bridges):
            if chosen >> k & 1:
                rest = table[chosen ^ (1 << k)]
                row[a] += rest[b]
                row[b] += rest[a]
        table.append(row)
    return tuple(table[-1])


def attempts(net: Net) -> tuple[int, ...]:
    """Every walk, from anywhere, until no unused bridge leads on: how many end after no
    bridge, after one, two, … after all."""

    @cache
    def on(place: int, left: int) -> tuple[int, ...]:
        ends = [0] * (len(net.bridges) + 1)
        for k, bridge in enumerate(net.bridges):
            if left >> k & 1 and place in bridge:
                ends = [x + y for x, y in zip(ends, on(sum(bridge) - place, left ^ (1 << k)), strict=True)]
        if not any(ends):
            ends[len(net.bridges) - left.bit_count()] = 1
        return tuple(ends)

    every = (1 << len(net.bridges)) - 1
    return tuple(map(sum, zip(*(on(place, every) for place in range(net.places)), strict=True)))


# ── the walk ─────────────────────────────────────────────────────────────────


def _open(net: Net, used: set[int], place: int) -> int | None:
    return next((k for k, bridge in enumerate(net.bridges) if k not in used and place in bridge), None)


def _hierholzer(net: Net, start: int) -> Walk:
    used: set[int] = set()
    trail: list[tuple[int, int]] = [(start, -1)]
    done: list[int] = []
    while trail:
        place, came = trail[-1]
        bridge = _open(net, used, place)
        if bridge is None:
            trail.pop()
            done.append(came)
        else:
            used.add(bridge)
            trail.append((sum(net.bridges[bridge]) - place, bridge))
    return Walk(start, tuple(done[-2::-1]))


def route(net: Net, start: int) -> Walk:
    """A walk over every bridge, each once, from one of :func:`starts`."""
    if start not in starts(net):
        raise ValueError("no walk over every bridge begins here")
    return _hierholzer(net, start)


def _way(net: Net, a: int, b: int) -> tuple[int, ...]:
    """The bridges of a shortest way from one place to another."""
    ways_to: dict[int, tuple[int, ...]] = {a: ()}
    queue = [a]
    for place in queue:
        for k, bridge in enumerate(net.bridges):
            there = sum(bridge) - place
            if place in bridge and there not in ways_to:
                ways_to[there] = (*ways_to[place], k)
                queue.append(there)
    return ways_to[b]


def _paired(net: Net, places: tuple[int, ...]) -> tuple[int, ...]:
    """The fewest bridges that join these places two by two."""
    if not places:
        return ()
    first, others = places[0], places[1:]
    tries = [(*_way(net, first, other), *_paired(net, tuple(p for p in others if p != other))) for other in others]
    return min(tries, key=len)


def twice(net: Net, round_trip: bool = False) -> tuple[int, ...]:
    """The fewest bridges to cross a second time in a walk over all, or in a round trip."""
    if pieces(net) != 1:
        raise ValueError("the bridges do not hang together")
    ends = odd(net)
    if round_trip:
        return _paired(net, ends)
    if len(ends) <= 2:
        return ()
    rests = [tuple(p for p in ends if p not in pair) for pair in combinations(ends, 2)]
    return min((_paired(net, rest) for rest in rests), key=len)


def _turns(walk: Walk) -> int:
    """How often the walker turns round on the far bank and goes back over the same bridge."""
    return sum(a == b for a, b in pairwise(walk.bridges))


def shortest(net: Net) -> Walk:
    """A walk over every bridge with as few as possible crossed twice; of those found from
    either end the one that turns round on the spot less often."""
    again = twice(net)
    # The second crossings first: the walk then takes them early and seldom back at once.
    own = (*again, *range(len(net.bridges)))
    whole = Net(net.places, tuple(net.bridges[k] for k in own))
    walks = [_hierholzer(whole, start) for start in starts(whole)]
    return min((Walk(walk.start, tuple(own[k] for k in walk.bridges)) for walk in walks), key=_turns)
