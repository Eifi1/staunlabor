"""Important, seen from where: the lecture's web of four pages; the shares by
rounds of handing on; the views and their mean; the link farm, what it makes of
a share that comes in and what of naught; the run; the refusals; the checks and
every figure the page's words state."""

from __future__ import annotations

import itertools
import statistics

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import page_rank
from staunlabor.domain.experiments import trusted_start as t

A, B, C, D, E, F, G, H, CALENDAR, J = range(10)
SETUPS = [
    t.Web(homes=homes, farm=farm, caught=caught, d=d)
    for homes in ((), (A,), (B,), (C, G), (J,), tuple(range(10)))
    for farm, caught, d in ((0, False, 0.85), (8, False, 0.85), (10, True, 0.95), (1, True, 0.5))
]


def _percent(web: t.Web) -> list[str]:
    return [f"{100 * v:.1f}" for v in t.shares(web)[:10]]


def _round(web: t.Web, held: tuple[float, ...]) -> list[float]:
    """One round by hand: every page hands ``d`` of its share on along its links, the rest starts over."""
    out = t.links(web)
    starts = web.homes or range(len(out))
    after = [(1 - web.d) / len(starts) if page in starts else 0.0 for page in range(len(out))]
    for page, targets in enumerate(out):
        for to in targets:
            after[to] += web.d * held[page] / len(targets)
    return after


@pytest.mark.parametrize(
    ("homes", "d", "printed"),
    [
        ((0,), 0.8, (0.29, 0.11, 0.32, 0.26)),
        ((0, 1), 0.8, (0.26, 0.20, 0.29, 0.23)),
        ((0, 1, 2), 0.8, (0.17, 0.13, 0.38, 0.30)),
        ((), 0.8, (0.13, 0.10, 0.39, 0.36)),
        ((0,), 0.9, (0.17, 0.07, 0.40, 0.36)),
        ((0,), 0.7, (0.39, 0.14, 0.27, 0.19)),
    ],
)
def test_the_lectures_four_pages_have_the_shares_its_slide_prints(homes, d, printed):
    # Some rounded, some cut off after two digits: within a hundredth either way.
    assert t.shares(t.Web("four", d, 0, False, homes)) == pytest.approx(printed, abs=0.01)


def test_and_to_three_digits_where_it_prints_three():
    x = t.shares(t.Web("four", 0.8, 0, False, (0,)))
    assert [f"{v:.3f}" for v in x] == ["0.294", "0.118", "0.327", "0.261"]


@pytest.mark.parametrize("web", SETUPS)
def test_the_shares_add_up_to_one_and_one_more_round_changes_nothing(web):
    x = t.shares(web)
    assert sum(x) == pytest.approx(1)
    assert _round(web, x) == pytest.approx(list(x), abs=1e-14)


def test_with_every_page_a_start_it_is_the_ranking_of_the_other_page():
    for farm in (0, 8):
        web = t.Web(farm=farm)
        assert t.shares(web) == pytest.approx(page_rank.shares(t.links(web), 0.85), rel=1e-12)


@pytest.mark.parametrize("web", [t.Web(), t.Web(caught=True, farm=3), t.Web(farm=0, d=0.5)])
def test_the_ranking_of_all_is_the_mean_of_every_pages_view(web):
    seen = t.views(web)
    weights = [1] * 10 + [web.farm]
    # A farm page's own view differs from its sisters' only among themselves, so the own pages are compared.
    for page in range(10):
        mean = sum(w * view[page] for w, view in zip(weights, seen, strict=False)) / (10 + web.farm)
        assert mean == pytest.approx(t.shares(web)[page], abs=1e-14)
    for homes in itertools.combinations(range(10), 3):
        some = t.shares(t.Web(web.web, web.d, web.farm, web.caught, homes))
        assert some == pytest.approx([statistics.fmean(v) for v in zip(*(seen[h] for h in homes), strict=True)])


def test_with_a_vote_for_every_page_the_farm_puts_the_shop_in_front():
    assert t.Web() == t.Web("town", 0.85, 8, False, ())
    f = t.figures(t.Web())
    assert (f.first, f.level, f.place, f.never) == (J, 1, 1, 0)
    assert _percent(t.Web())[J] == "23.4" and _percent(t.Web())[B] == "10.9"
    plain = t.figures(t.Web(farm=0))
    assert (plain.first, plain.place, plain.boost) == (B, 9, None)
    assert _percent(t.Web(farm=0))[J] == "1.5" and _percent(t.Web(farm=0))[B] == "21.5"
    # Nine of the eighteen votes are the shop's own: seen from itself and from each farm page.
    seen = t.views(t.Web())
    assert len(t.links(t.Web())) == 18
    assert (f"{100 * seen[J][J]:.1f}", f"{100 * seen[10][J]:.1f}") == ("54.1", "45.9")
    assert seen[J][J] == pytest.approx(1 / 1.85) and seen[10][J] == pytest.approx(0.85 / 1.85)
    assert all(view[J] == 0 for view in seen[:J])


def test_seen_from_a_page_that_no_link_leads_on_from_to_the_shop_the_farm_is_worth_nothing():
    for farm in (0, 1, 8, 10):
        x = t.shares(t.Web(homes=(A,), farm=farm))
        assert x[J] == 0 and all(v == 0 for v in x[10:])
    assert _percent(t.Web(homes=(A,)))[:3] == ["16.7", "21.4", "18.2"]
    f = t.figures(t.Web(homes=(A,)))
    assert (f.first, f.never, f.entering, f.place_everywhere) == (B, 2, 0, 1)
    assert f"{f.restart:.1f}" == "6.7"
    # The nine others together do as well.
    assert t.shares(t.Web(homes=tuple(range(9))))[J] == 0


def test_the_view_depends_on_the_start():
    telescope = t.figures(t.Web(homes=(G,)))
    assert telescope.first == G
    assert (_percent(t.Web(homes=(G,)))[G], _percent(t.Web(homes=(G,)))[B]) == ("38.4", "5.9")
    # From the kitchen no way leads to the stars, to the news, to the market or to the shop.
    bread = t.shares(t.Web(homes=(B,)))
    assert [page for page in range(10) if bread[page] == 0] == [A, E, F, G, H, CALENDAR, J]
    assert t.figures(t.Web(homes=(B,))).never == 7


def test_one_link_from_a_page_taken_in_lets_the_farm_multiply_again():
    web = t.Web(homes=(A,), caught=True)
    f = t.figures(web)
    assert f"{100 * f.entering:.1f}" == "3.1" and f"{f.boost:.1f}" == "3.6"
    assert f"{100 * f.shares[J]:.1f}" == "11.1" and f.place == 5
    assert f.shares[J] == pytest.approx(f.boost * f.entering)
    # The soup's share, a third of it, 85 percent of that.
    assert f.entering == pytest.approx(0.85 * f.shares[C] / 3)
    # Without the farm the same link would bring the shop what comes in, and no more.
    bare = t.figures(t.Web(homes=(A,), caught=True, farm=0))
    assert bare.shares[J] == pytest.approx(bare.entering)
    assert f"{100 * bare.shares[J]:.1f}" == "3.7"


def test_what_enters_counts_the_new_starts_on_the_shop_too():
    for homes, entering in (((), 0.15 / 18), ((J,), 0.15), ((A, J), 0.075)):
        assert t.figures(t.Web(homes=homes)).entering == pytest.approx(entering)


def test_giving_only_the_ten_a_vote_leaves_the_shop_its_own():
    web = t.Web(homes=tuple(range(10)))
    assert _percent(web)[J] == "5.4" and t.figures(web).place == 7


def test_equal_pages_are_told_apart_from_a_single_first():
    # d = 0.5, two pages that link only to each other, both as starts.
    f = t.figures(t.Web("four", 0.5, 0, False, (2, 3)))
    assert (f.first, f.level, f.never, f.place) == (2, 2, 2, 1)
    assert f.shares == pytest.approx((0, 0, 0.5, 0.5))


def test_the_surfer_is_met_as_often_as_the_shares_say_and_starts_over_only_at_home():
    web = t.Web(homes=(A,))
    walk = t.begin(web, 1998)
    assert (walk.page, walk.clicks) == (A, 0)
    for _ in range(300):
        after = t.surf(web, walk, 1)
        if after.jumped:
            assert after.page == A
        else:
            assert after.page in t.links(web)[walk.page]
        assert after.came_from == walk.page
        walk = after
    assert walk == t.surf(web, t.begin(web, 1998), 300)
    long = t.surf(web, walk, t.MOST_CLICKS)
    assert long.clicks == t.MOST_CLICKS == sum(long.visits)
    assert [v / long.clicks for v in long.visits] == pytest.approx(t.shares(web), abs=0.004)
    assert long.clicks / long.jumps == pytest.approx(6.67, abs=0.05)
    assert t.surf(web, long, 5) == long


def test_the_reports_two_views():
    # Page, Brin, Motwani and Winograd, table 2: percentiles of the page of J. Mitchell, who worked at the same
    # department as J. McCarthy, seen from McCarthy's home page and from Netscape's.
    from_mccarthy, from_netscape = 100.00, 93.89
    assert from_mccarthy - from_netscape > 6


def test_the_engine_refuses_what_the_page_does_not_offer():
    for bad, words in (
        ({"web": "six"}, "town or four"),
        ({"d": 0.49}, r"0\.5 to 0\.95"),
        ({"d": float("nan")}, r"0\.5 to 0\.95"),
        ({"farm": 11}, "0 to 10 pages"),
        ({"farm": True}, "0 to 10 pages"),
        ({"web": "four"}, "only the town's web"),
        ({"web": "four", "farm": 0, "caught": True}, "only the town's web"),
        ({"homes": (10,)}, "start pages"),
        ({"homes": (3, 1)}, "start pages"),
        ({"homes": (1, 1)}, "start pages"),
    ):
        with pytest.raises(ValueError, match=words):
            t.Web(**bad)
    for seed in (-1, 2**32, True):
        with pytest.raises(ValueError, match="32 bits"):
            t.begin(t.Web(), seed)
    walk = t.begin(t.Web(), 1)
    with pytest.raises(ValueError, match="the web it began on"):
        t.surf(t.Web(farm=3), walk, 1)
    with pytest.raises(ValueError, match="the web it began on"):
        t.surf(t.Web(), walk, -1)


def test_the_six_checks_hold_and_their_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in checks.results("pagerank")}
    assert list(found) == ["one", "pair", "all", "boost", "farm", "blend"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.key for r in found.values() if r.derived] == ["farm"]
    assert [f"{found[k].measured:.1f}" for k in ("one", "pair", "all")] == ["29.4", "29.4", "39.7"]
    assert f"{found['boost'].measured:.4f}" == "3.6036"
    assert f"{found['farm'].expected:.1f}" == "23.4"
    # Its two parts: the shop's own jumps, multiplied, and the farm's.
    assert f"{100 * 0.15 / 18 * 3.6036:.1f}" == "3.0" and f"{100 * 0.85 / 1.85 * 8 / 18:.1f}" == "20.4"
    assert f"{found['blend'].expected:.1f}" == "20.7"
    singles = [100 * t.shares(t.Web(farm=0, homes=(page,)))[B] for page in (C, G)]
    assert [f"{v:.1f}" for v in singles] == ["35.6", "5.9"]
