"""The surfer who throws dice (the page ``surfer``): how a search engine tells
which page matters from the links alone, after Brin and Page's PageRank of 1998.

**The surfer.** Somebody follows, with probability ``d``, one of the links of
the page they are on, each as likely; else they are bored and start again on any
page of the web, each as likely ("The Anatomy of a Large-Scale Hypertextual Web
Search Engine", 1998, §2.1.2). A page without links leaves them no choice: they
start again (Wikipedia, "PageRank"). A page's share is how often they are there
in the long run.

**The shares** (:func:`shares`) solve ``x_i = (1 − d)/N + d·Σ x_j/L_j`` over the
pages ``j`` that link to ``i``, a page without links counting as one that links
to all ``N``. They add up to one. The paper prints ``1 − d`` without the ``N``
and says they add up to one; so written they add up to ``N``. It also calls
``d`` the probability of getting bored, which its own formula makes ``1 − d``.

**Rounds** (:func:`rounds`) are the way it is done for a real web: from equal
shares, every page hands its share on along its links, again and again (the power
iteration). What is still wrong shrinks by the factor ``d`` a round or faster
(Haveliwala and Kamvar 2003: the second eigenvalue is at most ``d``).

**The run** (:func:`surf`) throws the dice, Mulberry32 from a seed, one draw a
click, and counts; its counts near the shares as ``1/√n``.

**Never bored** (``d = 1``): then the surfer ends in a loop of pages that link
only to each other, and the rounds may swing for ever. The shares are taken there
as the limit ``d → 1`` (computed at ``1 − 10⁻⁹``), which is the average over a
long time from an even start (Abel's mean is Cesàro's).

**The link farm** (:func:`web`): the web's last page swaps its links for ones to
``m`` new pages, each of which links back to it only (Leskovec, Rajaraman and
Ullman, "Mining of Massive Datasets", §5.4.1).

Left out: everything else a search looks at (the words asked for, the words of
the links, the page's age and place), links that count more than others, pages
that come and go; and the surfer is nobody: no reader clicks like that.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

Links = tuple[tuple[int, ...], ...]

#: The webs the page offers: for each page, from A on, the pages it links to.
#: Eleven pages, the example Wikipedia draws; three, the paper's own (Page, Brin,
#: Motwani and Winograd 1999, figure 3); six in a ring, for the reader's own links.
NETWORKS: dict[str, Links] = {
    "eleven": ((), (2,), (1,), (0, 1), (1, 3, 5), (1, 4), (1, 4), (1, 4), (1, 4), (4,), (4,)),
    "three": ((1, 2), (2,), (0,)),
    "ring": ((1,), (2,), (3,), (4,), (5,), (0,)),
}
#: The paper's: "We usually set d to 0.85".
USUAL_D = 0.85
#: The run the page opens with: the year of the paper.
EXHIBIT_SEED = 1998
MOST_PAGES = 32
MOST_FARM = 12
MOST_CLICKS = 100_000
MOST_ROUNDS = 200
#: Where a run writes down how far its counts are from the shares: these times a power of ten.
CHECKPOINTS = (10, 15, 20, 30, 50, 70)

#: ``d = 1`` is taken this far short of it.
_SHORT_OF_ONE = 1e-9
_MASK = 0xFFFFFFFF
_STEP = 0x6D2B79F5


@dataclass(frozen=True)
class Walk:
    """A run of the surfer: the clicks so far, where they are and were, whether
    the last click was a jump, the jumps, the visits of each page, and the
    distance from the shares at each checkpoint."""

    seed: int
    clicks: int
    page: int
    came_from: int
    jumped: bool
    jumps: int
    visits: tuple[int, ...]
    trail: tuple[tuple[int, float], ...]


@dataclass(frozen=True)
class Figures:
    #: The shares, one a page, and how many links lead to each.
    shares: tuple[float, ...]
    links_in: tuple[int, ...]
    #: The pages from the largest share to the smallest; alike, in their order.
    order: tuple[int, ...]
    #: The rounds until less than a thousandth of the share lies wrong; None if it never does.
    rounds: int | None


def _check_links(links: Links) -> None:
    n = len(links)
    if not 2 <= n <= MOST_PAGES:
        raise ValueError(f"a web has 2 to {MOST_PAGES} pages")
    for page, out in enumerate(links):
        if any(not 0 <= to < n for to in out):
            raise ValueError("a link leads to a page of the web")
        if page in out:
            raise ValueError("a page does not link to itself")
        if len(set(out)) != len(out):
            raise ValueError("a page links to another once")


def _check_d(d: float) -> None:
    if not 0 <= d <= 1:
        raise ValueError("d is a probability, 0 to 1")


def toggle(links: Links, page: int, to: int) -> Links:
    """The web with the link from ``page`` to ``to`` put in, or taken out if it was there."""
    _check_links(links)
    if not 0 <= page < len(links):
        raise ValueError("a link starts from a page of the web")
    out = links[page]
    changed = tuple(k for k in out if k != to) if to in out else tuple(sorted((*out, to)))
    after = (*links[:page], changed, *links[page + 1 :])
    _check_links(after)
    return after


def web(links: Links, farm: int) -> Links:
    """The web with a link farm of ``farm`` pages for its last page."""
    _check_links(links)
    if isinstance(farm, bool) or not isinstance(farm, int) or not 0 <= farm <= MOST_FARM:
        raise ValueError(f"a link farm has 0 to {MOST_FARM} pages")
    if farm == 0:
        return links
    n = len(links)
    return (*links[:-1], tuple(range(n, n + farm)), *(((n - 1),) for _ in range(farm)))


def shares(links: Links, d: float) -> tuple[float, ...]:
    """The long run's share of each page: ``(I − d·S)·x = (1 − d)/N·1`` by
    elimination (its columns' diagonals outweigh the rest, so no rows are swapped)."""
    _check_links(links)
    _check_d(d)
    n = len(links)
    keep = min(d, 1 - _SHORT_OF_ONE)
    rows = [[1.0 if i == j else 0.0 for j in range(n)] + [(1 - keep) / n] for i in range(n)]
    for j, out in enumerate(links):
        targets = out if out else range(n)
        for i in targets:
            rows[i][j] -= keep / len(targets)
    for k in range(n):
        for i in range(k + 1, n):
            factor = rows[i][k] / rows[k][k]
            for j in range(k, n + 1):
                rows[i][j] -= factor * rows[k][j]
    x = [0.0] * n
    for k in range(n - 1, -1, -1):
        rest = rows[k][n]
        for j in range(k + 1, n):
            rest -= rows[k][j] * x[j]
        x[k] = rest / rows[k][k]
    total = 0.0
    for v in x:
        total += v
    return tuple(v / total for v in x)


def hand_on(links: Links, d: float, held: tuple[float, ...]) -> tuple[float, ...]:
    """One round: every page hands its share on along its links, the bored part to all alike."""
    n = len(links)
    spread = 0.0
    for page, out in enumerate(links):
        if not out:
            spread += held[page]
    after = [((1 - d) + d * spread) / n] * n
    for page, out in enumerate(links):
        for to in out:
            after[to] += d * held[page] / len(out)
    return tuple(after)


def distance(one: tuple[float, ...], other: tuple[float, ...]) -> float:
    """How much of the share lies on the wrong page: half the differences' sum."""
    total = 0.0
    for a, b in zip(one, other, strict=True):
        total += abs(a - b)
    return total / 2


def rounds(links: Links, d: float, most: int) -> tuple[float, ...]:
    """How much lies wrong after 0, 1, … ``most`` rounds from equal shares."""
    if not 0 <= most <= MOST_ROUNDS:
        raise ValueError(f"0 to {MOST_ROUNDS} rounds")
    end = shares(links, d)
    held = (1 / len(links),) * len(links)
    out = [distance(held, end)]
    for _ in range(most):
        held = hand_on(links, d, held)
        out.append(distance(held, end))
    return tuple(out)


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in [0, 1)."""
    state = (seed + (index + 1) * _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK
    return ((t ^ (t >> 14)) & _MASK) / 4294967296


def _checkpoint(clicks: int) -> bool:
    power = 1
    while clicks >= 100 * power:
        power *= 10
    return clicks % power == 0 and clicks // power in CHECKPOINTS


def begin(links: Links, seed: int) -> Walk:
    """The surfer on the page the first draw gives them, before the first click."""
    _check_links(links)
    if isinstance(seed, bool) or not isinstance(seed, int) or not 0 <= seed <= _MASK:
        raise ValueError("a seed is a whole number of 32 bits")
    page = math.floor(_draw(seed, 0) * len(links))
    return Walk(seed, 0, page, page, False, 0, (0,) * len(links), ())


def surf(links: Links, d: float, walk: Walk, clicks: int) -> Walk:
    """The run gone on by ``clicks`` clicks, up to ``MOST_CLICKS`` in all.

    One draw a click: below ``d`` it picks the link, its place in ``0 … d`` the
    link's; above it the page jumped to. A page without links always jumps."""
    _check_links(links)
    _check_d(d)
    if clicks < 0 or len(walk.visits) != len(links):
        raise ValueError("a run goes on, on the web it began on")
    n = len(links)
    end = shares(links, d)
    visits = list(walk.visits)
    trail = list(walk.trail)
    page, before, jumped, jumps = walk.page, walk.came_from, walk.jumped, walk.jumps
    done = walk.clicks
    last = min(MOST_CLICKS, walk.clicks + clicks)
    while done < last:
        done += 1
        u = _draw(walk.seed, done)
        out = links[page]
        before = page
        jumped = not out or u >= d
        if not out:
            page = math.floor(u * n)
        elif u < d:
            page = out[min(len(out) - 1, math.floor(u / d * len(out)))]
        else:
            page = min(n - 1, math.floor((u - d) / (1 - d) * n))
        jumps += jumped
        visits[page] += 1
        if _checkpoint(done):
            trail.append((done, distance(tuple(v / done for v in visits), end)))
    return Walk(walk.seed, done, page, before, jumped, jumps, tuple(visits), tuple(trail))


def figures(links: Links, d: float) -> Figures:
    """What the page shows of a web without a throw."""
    x = shares(links, d)
    links_in = [0] * len(links)
    for out in links:
        for to in out:
            links_in[to] += 1
    wrong = rounds(links, d, MOST_ROUNDS)
    return Figures(
        shares=x,
        links_in=tuple(links_in),
        # Rounded, so pages alike by the model are not parted by the last digit.
        order=tuple(sorted(range(len(x)), key=lambda page: (-round(x[page] * 1e9), page))),
        rounds=next((k for k, w in enumerate(wrong) if w < 1e-3), None),
    )
