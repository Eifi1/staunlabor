"""Important, seen from where (the page ``pagerank``): the surfer who starts
over on pages the visitor chose, and why a link farm then gets nothing.

**What stands already.** The page ``surfer`` (``page_rank.py``) has PageRank as
it was published first: the surfer who, once bored, jumps to any page at all.
This page is about that jump. Page, Brin, Motwani and Winograd ("The PageRank
Citation Ranking: Bringing Order to the Web", 1998, §6) already let him return
to a few chosen pages, or one, and called the outcome personalized PageRank;
Haveliwala ("Topic-Sensitive PageRank", 2003) chose the pages by topic;
Gyöngyi, Garcia-Molina and Pedersen's TrustRank (2004) lets people choose pages
they have looked at, against spam (Wikipedia, "TrustRank").

**The shares** (:func:`shares`). With probability ``d`` the surfer follows one
of the links of the page he is on, each as likely; else he starts over on one of
the start pages ``S``, each as likely. A page's share, how often he is there in
the long run, solves

    ``x_i = (1 − d)·v_i + d·Σ x_j/L_j``   over the pages ``j`` that link to ``i``,

``v_i = 1/|S|`` on a start page and naught elsewhere. With no page chosen every
page is a start page, the link farm's pages too: the ranking of 1998. A page no
way of links leads to from ``S`` has the share naught, exactly.

**The views** (:func:`views`): the shares seen from each single page. The
equation is linear in ``v``, so the shares from several start pages are the mean
of their single views (Haveliwala's equation 10), and the ranking of 1998 is the
mean of all of them: every page has one vote, a farm's page as good as another.

**The link farm** (:func:`links`): ``m`` pages that link only to the shop, while
the shop links only to them. What comes to the shop, ``x``, is multiplied by
``1/(1 − d²)``, 3.6 at 0.85 (Leskovec and Ghashami's lecture, "Spam farming"),
and every farm page adds its own jumps. From start pages that no link leads on
to the shop ``x`` is naught, and naught times 3.6 is naught. One link from a
page the surfer reaches (``caught``: a page taken in, or a comment somebody left
on it) lets it in again, and then the farm multiplies as before.

**The run** (:func:`begin`, :func:`surf`): the surfer throws dice, Mulberry32
from a seed (the colour words' :func:`~stroop_effect.draw`), one draw a click.

**The webs.** ``town`` is the site's own: a news page, four on cooking, four on
the stars, a shop. From the kitchen no link leads to the stars, on purpose: who
starts there never learns of them. ``four`` is the lecture's example.

Left out: everything else a search looks at; how start pages are found and
checked, which is TrustRank's real work; pages without links (every page here
has one, else the mean above would not hold); links that count more than
others. What a search engine does today is not public.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

from staunlabor.domain.experiments.cart_pole_matrix import solve
from staunlabor.domain.experiments.stroop_effect import draw

Links = tuple[tuple[int, ...], ...]

#: For each page, from A on, the pages it links to. ``town``: A news; B bread,
#: C soup, D spices, E market; F moon, G telescope, H planets, I calendar; J shop.
WEBS: dict[str, Links] = {
    "town": ((1, 5), (2,), (1, 3), (1,), (2, 3), (6,), (5, 7), (0, 5, 8), (6,), (0,)),
    "four": ((1, 2), (0,), (3,), (2,)),
}
#: The page a farm may be built for is the web's last; the page it takes in: C, soup.
CAUGHT_PAGE = 2
MOST_FARM = 10
#: The probability of following a link: the slider's ends.
LEAST_D = 0.5
MOST_D = 0.95
MOST_CLICKS = 100_000
#: A share under this is naught: no way of links leads there.
NOTHING = 1e-12

_MASK = 0xFFFFFFFF


@dataclass(frozen=True)
class Web:
    """What the visitor sets. ``homes`` are the start pages, none for every page."""

    web: str = "town"
    d: float = 0.85
    farm: int = 8
    caught: bool = False
    homes: tuple[int, ...] = ()

    def __post_init__(self) -> None:
        if self.web not in WEBS:
            raise ValueError("the web is town or four")
        if not (math.isfinite(self.d) and LEAST_D <= self.d <= MOST_D):
            raise ValueError(f"d, the probability of following a link, is {LEAST_D} to {MOST_D}")
        if isinstance(self.farm, bool) or not isinstance(self.farm, int) or not 0 <= self.farm <= MOST_FARM:
            raise ValueError(f"a link farm has 0 to {MOST_FARM} pages")
        if self.web != "town" and (self.farm or self.caught):
            raise ValueError("only the town's web has a shop with a link farm")
        own = len(WEBS[self.web])
        if list(self.homes) != sorted(set(self.homes)) or any(not 0 <= page < own for page in self.homes):
            raise ValueError("the start pages are pages of the web, each once, in order")


def links(web: Web) -> Links:
    """The web with the farm's pages after its own, and the link of the page taken in."""
    out = list(WEBS[web.web])
    shop = len(out) - 1
    if web.caught:
        out[CAUGHT_PAGE] = (*out[CAUGHT_PAGE], shop)
    if web.farm:
        out[shop] = tuple(range(shop + 1, shop + 1 + web.farm))
        out += [(shop,)] * web.farm
    return tuple(out)


def _starts(web: Web) -> tuple[int, ...]:
    """The pages the surfer starts over on: the chosen ones, or all, the farm's too."""
    return web.homes or tuple(range(len(WEBS[web.web]) + web.farm))


def shares(web: Web) -> tuple[float, ...]:
    """How often the surfer is on each page in the long run: ``(I − d·M)·x = (1 − d)·v``."""
    out, starts = links(web), _starts(web)
    n = len(out)
    rows = [[1.0 if i == j else 0.0 for j in range(n)] for i in range(n)]
    for page, targets in enumerate(out):
        for to in targets:
            rows[to][page] -= web.d / len(targets)
    right = [(1 - web.d) / len(starts) if page in starts else 0.0 for page in range(n)]
    return tuple(solve(rows, right))


def views(web: Web) -> tuple[tuple[float, ...], ...]:
    """The shares seen from each single page of the web's own, then, if there is a farm, from one of its pages."""
    own = len(WEBS[web.web])
    seen = [shares(replace(web, homes=(page,))) for page in range(own)]
    if web.farm:
        # Not to be chosen by the visitor, so not a home of a Web: one farm page's view is the shop's
        # turned by one click, x = (1 − d)·v + d·(the shop's view).
        shop = seen[own - 1]
        seen.append(tuple(web.d * v + (1 - web.d if page == own else 0.0) for page, v in enumerate(shop)))
    return tuple(seen)


@dataclass(frozen=True)
class Figures:
    #: Every page's share, from the start pages and with every page as one.
    shares: tuple[float, ...]
    everywhere: tuple[float, ...]
    #: The own page in front and how many have as much.
    first: int
    level: int
    #: The web's last page: its place among the web's own, from the start pages and from everywhere.
    place: int
    place_everywhere: int
    #: What comes to the shop from links of pages outside the farm, and by jumps on it; and 1/(1 − d²).
    entering: float
    boost: float | None
    #: Of the web's own pages, those the surfer never sees.
    never: int
    #: Clicks from one new start to the next, on average.
    restart: float


def _place(x: tuple[float, ...], page: int) -> int:
    return 1 + sum(v > x[page] + 1e-9 for v in x)


def figures(web: Web) -> Figures:
    out, x, every = links(web), shares(web), shares(replace(web, homes=()))
    own = len(WEBS[web.web])
    shop = own - 1
    mine, all_ = x[:own], every[:own]
    top = max(mine)
    starts = _starts(web)
    jumps = (1 - web.d) / len(starts) if shop in starts else 0.0
    linked = sum(web.d * x[page] / len(out[page]) for page in range(shop) if shop in out[page])
    return Figures(
        shares=x,
        everywhere=every,
        first=next(page for page, v in enumerate(mine) if v > top - 1e-9),
        level=sum(v > top - 1e-9 for v in mine),
        place=_place(mine, shop),
        place_everywhere=_place(all_, shop),
        entering=jumps + linked,
        boost=1 / (1 - web.d**2) if web.farm else None,
        never=sum(v < NOTHING for v in mine),
        restart=1 / (1 - web.d),
    )


@dataclass(frozen=True)
class Walk:
    """A run of the surfer: the clicks so far, where he is and was, whether the
    last click was a new start, the new starts, and the visits of each page."""

    seed: int
    clicks: int
    page: int
    came_from: int
    jumped: bool
    jumps: int
    visits: tuple[int, ...]


def begin(web: Web, seed: int) -> Walk:
    """The surfer on the start page the first draw gives him, before the first click."""
    if isinstance(seed, bool) or not isinstance(seed, int) or not 0 <= seed <= _MASK:
        raise ValueError("a seed is a whole number of 32 bits")
    starts = _starts(web)
    page = starts[math.floor(draw(seed, 0) * len(starts))]
    return Walk(seed, 0, page, page, False, 0, (0,) * (len(WEBS[web.web]) + web.farm))


def surf(web: Web, walk: Walk, clicks: int) -> Walk:
    """The run gone on by ``clicks`` clicks, up to :data:`MOST_CLICKS` in all: a
    draw below ``d`` picks the link, its place in ``0 … d`` the link's; above it
    the start page."""
    out, starts = links(web), _starts(web)
    if clicks < 0 or len(walk.visits) != len(out):
        raise ValueError("a run goes on, on the web it began on")
    visits = list(walk.visits)
    page, before, jumped, jumps = walk.page, walk.came_from, walk.jumped, walk.jumps
    last = min(MOST_CLICKS, walk.clicks + clicks)
    for done in range(walk.clicks + 1, last + 1):
        u = draw(walk.seed, done)
        before, jumped = page, u >= web.d
        among = starts if jumped else out[page]
        part = (u - web.d) / (1 - web.d) if jumped else u / web.d
        page = among[min(len(among) - 1, math.floor(part * len(among)))]
        jumps += jumped
        visits[page] += 1
    return Walk(walk.seed, max(walk.clicks, last), page, before, jumped, jumps, tuple(visits))
