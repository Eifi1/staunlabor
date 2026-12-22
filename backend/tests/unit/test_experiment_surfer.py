"""The surfer who throws dice: the eleven pages against the exact solution, for
any d; the paper's numbers and its two slips; a link's worth by where it comes
from; dead ends, traps and the limit d → 1; the rounds; the run; the farm; the
refusals; the checks and every figure the words state."""

from __future__ import annotations

import math
import statistics

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import birthday
from staunlabor.domain.experiments import page_rank as p

ELEVEN, THREE, RING = (p.NETWORKS[name] for name in ("eleven", "three", "ring"))
A, B, C, _, E, F, G, _, _, J, K = range(11)


def _percent(links: p.Links, d: float = p.USUAL_D) -> list[float]:
    return [round(100 * v, 1) for v in p.shares(links, d)]


def _polynomials(d: float) -> list[float]:
    """The solution for any d as Wikimedia Commons prints it with the drawing."""
    rest = -2 * (d + 1) * (d * d - 6) * (d - 1)
    pair = 2 * (d + 1) * (7 * d * d + 2 * d + 6) * (d - 1)
    rows = [
        (d + 1) * (7 * d**3 + 6 * d + 12) * (d - 1),
        -9 * d**3 - 18 * d**2 - 46 * d - 12,
        -11 * d**4 - 12 * d - 12 - 18 * d**3 - 32 * d**2,
        pair,
        12 * (d + 1) * (4 * d * d - 3 * d - 1),
        pair,
        *[rest] * 5,
    ]
    return [v / ((d + 1) * (7 * d**4 + 28 * d * d + 12 * d - 132)) for v in rows]


def test_the_eleven_pages_have_the_shares_printed_with_the_drawing() -> None:
    exact = [19002201, 222822800, 198772220, 22657320, 46886400, 22657320, *[9372840] * 5]
    assert p.shares(ELEVEN, 0.85) == pytest.approx([v / 579662461 for v in exact], rel=1e-12)
    assert _percent(ELEVEN) == [3.3, 38.4, 34.3, 3.9, 8.1, 3.9, 1.6, 1.6, 1.6, 1.6, 1.6]


@pytest.mark.parametrize("d", [0.0, 0.2, 0.5, 0.85, 0.99])
def test_they_follow_the_printed_solution_for_any_d(d: float) -> None:
    assert p.shares(ELEVEN, d) == pytest.approx(_polynomials(d), rel=1e-10)


def test_every_web_is_shared_out_whole_and_one_more_round_changes_nothing() -> None:
    webs = [p.web(links, farm) for links in p.NETWORKS.values() for farm in (0, 1, 12)]
    for links in webs:
        for d in (0.0, 0.5, 0.85, 1.0):
            x = p.shares(links, d)
            assert sum(x) == pytest.approx(1)
            assert p.distance(p.hand_on(links, d, x), x) < 1e-8


def test_one_link_from_the_first_page_outweighs_six_from_small_ones() -> None:
    shown = p.figures(ELEVEN, 0.85)
    assert [shown.links_in[page] for page in (B, C, E)] == [7, 1, 6]
    assert ELEVEN[B] == (C,), "B has no second link for C to share with"
    assert shown.order[:3] == (B, C, E)
    from_jumps = (1 - 0.85 + 0.85 * shown.shares[A]) / 11
    assert round(from_jumps, 4) == 0.0162 and round(shown.shares[B], 4) == 0.3844
    assert round(from_jumps + 0.85 * shown.shares[B], 4) == round(shown.shares[C], 4) == 0.3429
    lifted = _percent(p.toggle(ELEVEN, B, K))
    assert lifted[K] == lifted[C] == 13.3
    assert _percent(p.toggle(ELEVEN, J, K))[K] == 2.3


def test_the_papers_formula_without_the_n_gives_numbers_that_add_up_to_n() -> None:
    n = len(ELEVEN)
    as_printed = [n * v for v in p.shares(ELEVEN, 0.85)]
    # The paper's PR(C) = (1 − d) + d·PR(B)/1, with the dead end's part of A.
    assert as_printed[C] == pytest.approx(0.15 + 0.85 * as_printed[A] / n + 0.85 * as_printed[B])
    assert round(as_printed[B], 2) == 4.23
    assert sum(as_printed) == pytest.approx(11)


def test_never_bored_the_surfer_ends_between_b_and_c_and_always_bored_all_are_alike() -> None:
    assert _percent(ELEVEN, 1.0) == [0, 50, 50, *[0] * 8]
    assert set(_percent(ELEVEN, 0.0)) == {9.1}
    walk = p.surf(ELEVEN, 1.0, p.begin(ELEVEN, 7), 1000)
    late = p.surf(ELEVEN, 1.0, walk, 500)
    assert [page for page in range(11) if late.visits[page] > walk.visits[page]] == [B, C]
    assert late.jumps == walk.jumps


def test_the_limit_at_d_one_is_the_long_average_from_an_even_start() -> None:
    # Two loops nothing leads out of, and a page that leads into one: the average keeps what each began with.
    loops = ((1,), (0,), (3,), (2,), (0,))
    for links in (ELEVEN, loops):
        held, total = (1 / len(links),) * len(links), [0.0] * len(links)
        for _ in range(20_000):
            total = [a + b for a, b in zip(total, held, strict=True)]
            held = p.hand_on(links, 1.0, held)
        assert p.shares(links, 1.0) == pytest.approx([v / 20_000 for v in total], abs=1e-3)
    assert _percent(loops, 1.0) == [30, 30, 20, 20, 0]


def test_each_round_leaves_at_most_d_times_the_error() -> None:
    for d in (0.3, 0.85, 0.95):
        wrong = p.rounds(ELEVEN, d, 60)
        assert all(e <= d**k * wrong[0] * (1 + 1e-9) + 1e-15 for k, e in enumerate(wrong))
    wrong = p.rounds(ELEVEN, 0.85, 60)
    assert p.figures(ELEVEN, 0.85).rounds == 29 and wrong[28] > 1e-3 > wrong[29]
    # One digit more: some 14 rounds.
    assert round(math.log(0.1) / math.log(0.85)) == 14
    assert round(0.85**52, 4) == 0.0002


def test_never_bored_the_rounds_swing_between_b_and_c_for_ever() -> None:
    held = (1 / 11,) * 11
    for _ in range(500):
        held = p.hand_on(ELEVEN, 1.0, held)
    swapped = p.hand_on(ELEVEN, 1.0, held)
    assert swapped[B] == pytest.approx(held[C]) and swapped[C] == pytest.approx(held[B])
    assert abs(held[B] - held[C]) > 0.2
    assert p.figures(ELEVEN, 1.0).rounds is None


def test_the_run_nears_the_shares_ten_times_in_a_hundred_times_the_clicks() -> None:
    def missed(clicks: int, runs: int) -> float:
        walks = [p.surf(ELEVEN, 0.85, p.begin(ELEVEN, seed), clicks) for seed in range(runs)]
        return 100 * statistics.mean(walk.trail[-1][1] for walk in walks)

    assert missed(100, 400) == pytest.approx(9, abs=0.5)
    assert missed(10_000, 40) == pytest.approx(0.9, abs=0.1)


def test_a_page_comes_round_after_one_over_its_share_clicks() -> None:
    x = p.shares(ELEVEN, 0.85)
    assert round(1 / x[B], 1) == 2.6 and round(1 / x[G]) == 62
    seen, last = [], None
    walk = p.begin(ELEVEN, 3)
    for _ in range(4000):
        walk = p.surf(ELEVEN, 0.85, walk, 1)
        if walk.page == B:
            if last is not None:
                seen.append(walk.clicks - last)
            last = walk.clicks
    assert statistics.mean(seen) == pytest.approx(2.6, rel=0.05)


def test_the_run_is_one_draw_a_click_and_the_same_in_pieces() -> None:
    assert [p._draw(1998, k) for k in range(50)] == [birthday._draw(1998, k) for k in range(50)]
    whole = p.surf(ELEVEN, 0.85, p.begin(ELEVEN, 1998), 1234)
    pieces = p.begin(ELEVEN, 1998)
    for clicks in (1, 33, 0, 1200):
        pieces = p.surf(ELEVEN, 0.85, pieces, clicks)
    assert pieces == whole
    assert sum(whole.visits) == whole.clicks == 1234
    # The bored part, and every click from the dead end A.
    assert whole.jumps / whole.clicks == pytest.approx(0.15 + 0.85 * p.shares(ELEVEN, 0.85)[A], abs=0.03)
    assert [k for k, _ in whole.trail] == [10, 15, 20, 30, 50, 70, 100, 150, 200, 300, 500, 700, 1000]
    assert p.surf(ELEVEN, 0.85, whole, p.MOST_CLICKS).clicks == p.MOST_CLICKS


def test_a_link_farm_of_six_brings_the_last_page_to_the_front() -> None:
    assert _percent(ELEVEN)[K] == 1.6
    five, six = p.figures(p.web(ELEVEN, 5), 0.85), p.figures(p.web(ELEVEN, 6), 0.85)
    assert five.order[0] == B and six.order[:2] == (K, B)
    assert round(100 * six.shares[K], 1) == 21.4
    # The textbook's two numbers, "3.6" and "0.46".
    assert round(1 / (1 - 0.85**2), 1) == 3.6 and round(0.85 / 1.85, 2) == 0.46
    # Its formula, in a web without a dead end: what comes from outside is what the last page has of its own.
    for links, farm in ((RING, 1), (RING, 12), (THREE, 7)):
        x = p.shares(p.web(links, farm), 0.85)
        n, last = len(x), len(links) - 1
        outside = 0.15 / n + sum(0.85 * x[j] / len(links[j]) for j in range(last) if last in links[j])
        assert x[last] == pytest.approx(3.6036036 * outside + 0.85 / 1.85 * farm / n, rel=1e-7)


def test_the_largest_web_the_page_can_draw_has_23_pages() -> None:
    assert len(p.web(ELEVEN, p.MOST_FARM)) == 23 <= p.MOST_PAGES


def test_a_link_goes_in_and_comes_out_again() -> None:
    with_link = p.toggle(ELEVEN, B, K)
    assert with_link[B] == (C, K)
    assert p.toggle(with_link, B, K) == ELEVEN


def test_it_refuses_what_is_no_web_no_probability_and_no_run() -> None:
    with pytest.raises(ValueError, match="2 to 32 pages"):
        p.shares(((),), 0.5)
    with pytest.raises(ValueError, match="does not link to itself"):
        p.toggle(ELEVEN, B, B)
    with pytest.raises(ValueError, match="leads to a page of the web"):
        p.toggle(ELEVEN, B, 11)
    with pytest.raises(ValueError, match="starts from a page of the web"):
        p.toggle(ELEVEN, 11, B)
    with pytest.raises(ValueError, match="to another once"):
        p.shares(((1, 1), ()), 0.5)
    for d in (-0.1, 1.1, float("nan")):
        with pytest.raises(ValueError, match="a probability"):
            p.shares(ELEVEN, d)
    for farm in (-1, 13, True):
        with pytest.raises(ValueError, match="0 to 12 pages"):
            p.web(ELEVEN, farm)
    with pytest.raises(ValueError, match="0 to 200 rounds"):
        p.rounds(ELEVEN, 0.5, 201)
    with pytest.raises(ValueError, match="a seed"):
        p.begin(ELEVEN, -1)
    with pytest.raises(ValueError, match="on the web it began on"):
        p.surf(ELEVEN, 0.5, p.begin(RING, 1), 1)


def test_the_checks_hold_and_say_the_figures_their_words_do() -> None:
    found = {r.key: r for r in checks.results("surfer")}
    assert list(found) == ["eleven", "half", "three", "farm", "rate", "run"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    said = {key: round(found[key].measured, 1) for key in ("eleven", "half", "three", "farm", "run")}
    assert said == {"eleven": 38.4, "half": 15.2, "three": 40.0, "farm": 41.7, "run": 38.5}
    assert [r.key for r in found.values() if r.derived] == ["farm"]
    assert _percent(RING)[F] == 16.7


def test_a_run_of_a_hundred_thousand_scatters_by_an_eighth_of_a_point() -> None:
    # From 40 runs of 10 000, by 1/√n.
    counts = [p.surf(ELEVEN, 0.85, p.begin(ELEVEN, seed), 10_000).visits[B] / 100 for seed in range(40)]
    spread = statistics.stdev(counts) / 10**0.5
    assert spread == pytest.approx(0.12, abs=0.03)
    assert 3 < 0.01 * 38.44 / 0.12 < 4
