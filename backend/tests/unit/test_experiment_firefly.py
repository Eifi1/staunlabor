"""The fireflies' engine against the paper's theory and the figures the page states.

Every figure in the page's catalogue sentences is asserted here: a thousand as one after ten rounds, twenty seconds;
three in a hundred at most at once in the first round; what a push does early in a round and halfway; the two
fireflies that a straight rise never brings closer, unless one push is enough at the start, and the crowd that it brings
together, four times as slowly; the short
sight, the meadow in parts; the mean and the span of a hundred fireflies' draws; the pace against Smith's trees; the
sources' numbers as quoted; the refusals; and the checks.
"""

from __future__ import annotations

import math
from itertools import pairwise

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import firefly_sync as f

pytestmark = pytest.mark.unit

# As the sources have it, quoted on the page.
SMITH_ROUND_S = 2 / 3  # "about three times in two seconds"
PAPER_ROUNDS, PAPER_COUNT = 9, 100  # Mirollo and Strogatz 1990, Fig. 5
WAVER_MALACCAE, WAVER_PYRALIS = 1 / 200, 1 / 20  # the same, § 4.1.4: standard deviation over mean period


def until_one(swarm: f.Swarm, seed: int = f.EXHIBIT_SEED, most: float = 100.0) -> f.Run:
    seen = f.sights(swarm)
    run = f.begin(swarm, seed)
    while run.together_at is None and run.time < most:
        run = f.advance(run, swarm, seen, 1.0)
    return run


def test_a_thousand_flash_as_one_after_ten_rounds_and_go_on_so():
    swarm = f.Swarm()
    assert (swarm.count, swarm.push, swarm.bend, swarm.reach_pct) == (1000, 0.15, 3.0, 100.0)
    first = f.figures(f.advance(f.begin(swarm), swarm, None, 1.0), swarm, 1)
    assert f"{100 * first.largest:.0f}" == "3" and first.flashes > 700 and first.together_s is None
    run = until_one(swarm)
    assert f"{run.together_at:.0f}" == "10" and f"{f.figures(run, swarm, 1).together_s:.0f}" == "20"
    later = f.advance(run, swarm, None, 20.0)
    assert {many for _, many in later.flashes} == {1000}
    # Together nobody pushes anybody: the common round is one firefly's own, two seconds.
    times = [time for time, _ in later.flashes]
    assert all(b - a == pytest.approx(1) for a, b in pairwise(times))
    assert len(times) == f.REMEMBERED


def test_the_groups_grow_faster_the_larger_they_are():
    swarm = f.Swarm()
    run, shares = f.begin(swarm), []
    for _ in range(4):
        run = f.advance(run, swarm, None, 1.0)
        shares.append(f"{100 * f.figures(run, swarm, 1).largest:.0f}")
    assert shares == ["3", "9", "27", "66"]


def test_the_same_push_moves_a_clock_further_the_later_it_is():
    swarm = f.Swarm()
    shown = f.figures(f.begin(swarm), swarm, 1)
    assert (f.EARLY, f.LATE) == (0.1, 0.5)
    assert f"{100 * shown.early:.0f}" == "9" and f"{100 * shown.late:.0f}" == "31"
    level = f.figures(f.begin(swarm), f.Swarm(bend=0.0), 1)
    assert level.early == pytest.approx(0.15) and level.late == pytest.approx(0.15)
    # The closed form is the paper's g(f(p) + e) with f of its eq. (2.15).
    for clock in (0.0, 0.2, 0.55):
        ready = math.log1p(math.expm1(3) * clock) / 3 + 0.15
        assert f.pushed(clock, 0.15, 3.0) == pytest.approx(math.expm1(3 * ready) / math.expm1(3))
    assert f.pushed(0.95, 0.15, 3.0) == 1.0


def test_two_go_to_one_flash_from_either_side_of_the_standoff():
    swarm = f.Swarm(2, 0.15, 3.0)
    still = f.standoff(0.15, 3.0)
    assert f"{still:.2f}" == "0.62"
    assert f.duel(still - 0.01, swarm, 50)[-1] == 0.0 and f.duel(still + 0.01, swarm, 50)[-1] == 1.0
    assert f.duel(still, swarm, 3) == pytest.approx([still] * 4)
    shown = f.figures(f.begin(swarm), swarm, 1)
    assert f"{shown.growth:.1f}" == "2.5"
    assert f.duel(still + 0.01, swarm, 1)[1] - still == pytest.approx(0.01 * shown.growth)


def test_the_run_of_two_is_the_closed_forms():
    swarm = f.Swarm(2, 0.1, 3.0)
    run = f.advance(f.begin(swarm), swarm, None, 0.1)
    assert run.second is not None
    expected = f.duel(run.second, swarm, 20)
    seen = [run.second]
    while run.together_at is None:
        run = f.advance(run, swarm, None, 0.05)
        if run.second != seen[-1]:
            seen.append(run.second)
    assert seen == pytest.approx(expected)


def test_with_a_straight_rise_two_meet_only_where_one_push_is_enough_at_the_start():
    two = f.Swarm(2, 0.15, 0.0)
    met = 0
    for seed in range(100):
        first, second = sorted(f.begin(two, seed).clocks)
        # Whoever is ahead flashes first and lifts the other by 0.15: enough if she is no further behind.
        near = second - first <= 0.15
        run = until_one(two, seed, most=30.0)
        assert (run.together_at is not None) == near
        assert run.together_at is None or run.together_at <= 1
        met += near
    assert 0 < met < 50 and until_one(two, 5).together_at is not None


def test_a_straight_rise_keeps_two_apart_for_ever_but_not_a_crowd():
    two = f.Swarm(2, 0.15, 0.0)
    assert until_one(two, most=300.0).together_at is None
    assert f.duel(0.4, two, 100) == pytest.approx([0.4] * 101)
    assert f.standoff(0.15, 0.0) == pytest.approx(0.575)
    # Groups of different sizes push each other differently, so a crowd drifts together all the same, slowly.
    crowd = until_one(f.Swarm(bend=0.0))
    assert crowd.together_at is not None and f"{crowd.together_at:.0f}" == "43"


def test_without_a_push_everyone_keeps_her_own_time():
    alone = f.Swarm(100, 0.0, 3.0)
    run = f.advance(f.begin(alone), alone, None, 50.0)
    assert f.figures(run, alone, 1).flashes == 100 and run.together_at is None
    assert run.clocks == pytest.approx(f.begin(alone).clocks, abs=1e-9)


def test_with_short_sight_it_takes_longer_and_a_meadow_in_parts_does_not_agree():
    near = until_one(f.Swarm(reach_pct=5.0))
    assert near.together_at is not None and f"{near.together_at:.0f}" == "19"
    assert f.islands(f.sights(f.Swarm(reach_pct=5.0))) == 1
    assert f.islands(f.sights(f.Swarm(reach_pct=2.0))) == 14
    assert f.islands(f.sights(f.Swarm(count=10, reach_pct=5.0))) == 10
    parts = f.Swarm(100, 0.15, 3.0, 4.0)
    run = until_one(parts, most=60.0)
    assert f.islands(f.sights(parts)) == 57 and run.together_at is None


def test_everyone_seeing_everyone_is_the_same_whether_listed_or_not():
    swarm = f.Swarm(30, 0.2, 2.0)
    listed = tuple(tuple(j for j in range(30) if j != i) for i in range(30))
    assert f.advance(f.begin(swarm), swarm, listed, 9.5).clocks == pytest.approx(
        f.advance(f.begin(swarm), swarm, None, 9.5).clocks
    )
    assert f.sights(swarm) is None and f.islands(listed) == 1


def test_a_run_in_pieces_is_the_run_in_one():
    swarm = f.Swarm(60, 0.1, 3.0, 20.0)
    seen = f.sights(swarm)
    whole = f.advance(f.begin(swarm), swarm, seen, 6.0)
    run = f.begin(swarm)
    for _ in range(600):
        run = f.advance(run, swarm, seen, 0.01)
    assert run.clocks == pytest.approx(whole.clocks, abs=1e-6)
    assert [many for _, many in run.flashes] == [many for _, many in whole.flashes]


def test_a_hundred_need_nine_rounds_on_average_and_five_to_twenty_seven_in_single_draws():
    swarm = f.Swarm(PAPER_COUNT, 0.3, 0.7)
    rounds = [until_one(swarm, seed).together_at or math.inf for seed in range(1, 41)]
    assert f"{sum(rounds) / 40:.1f}" == "8.6"
    assert f"{min(rounds):.0f}" == "5" and f"{max(rounds):.0f}" == "27"
    assert sum(rounds) / 40 == pytest.approx(PAPER_ROUNDS, rel=0.1)
    # The bend that halves the rise's slope over a round, as the paper's S0 = 2, gamma = 1 do.
    assert f"{math.log(2):.1f}" == "0.7"
    # Read as the push of each single flash, 0.3 would lift anybody from naught to the flash in four.
    clock = 0.0
    for _ in range(4):
        clock = f.pushed(clock, 0.3, 0.7)
    assert clock == 1.0


def test_the_page_is_three_times_as_slow_as_smiths_trees_and_flashes_every_two_seconds():
    assert f.ROUND_S == 2.0
    assert pytest.approx(3) == f.ROUND_S / SMITH_ROUND_S
    assert pytest.approx(10) == WAVER_PYRALIS / WAVER_MALACCAE


def test_the_meadow_is_filled_evenly_with_the_first_in_the_middle():
    places = f.meadow(1000)
    assert places[0] == (1.0, 0.5)
    assert all(0 <= x < 2 and 0 <= y < 1 for x, y in places)
    nearest = min(math.dist(a, b) for i, a in enumerate(places[:200]) for b in places[i + 1 : 200])
    assert nearest > 0.05


def test_it_refuses_what_is_no_meadow():
    for count in (1, 1001, 2.5):
        with pytest.raises(ValueError, match="2 to 1000 fireflies"):
            f.Swarm(count=count)  # type: ignore[arg-type]
    for push in (-0.01, 0.51, math.nan):
        with pytest.raises(ValueError, match="the push"):
            f.Swarm(push=push)
    for bend in (-0.1, 5.1, math.nan):
        with pytest.raises(ValueError, match="the bend"):
            f.Swarm(bend=bend)
    for reach in (1.0, 101.0, math.nan):
        with pytest.raises(ValueError, match="across the meadow"):
            f.Swarm(reach_pct=reach)
    swarm = f.Swarm(count=10)
    for seed in (-1, 2**32):
        with pytest.raises(ValueError, match="a seed"):
            f.begin(swarm, seed)
    for rounds in (-1.0, math.inf, math.nan):
        with pytest.raises(ValueError, match="time goes forwards"):
            f.advance(f.begin(swarm), swarm, None, rounds)
    with pytest.raises(ValueError, match="another meadow"):
        f.advance(f.begin(swarm), f.Swarm(count=9), None, 1.0)


def test_every_check_case_holds():
    shown = {r.key: r for r in results("firefly")}
    assert set(shown) == {"crowd", "standoff", "growth", "product", "straight", "meeting"}
    for r in shown.values():
        assert r.deviation <= r.tolerance, r.key
    assert f"{shown['standoff'].measured:.4f}" == "0.5822"
    assert f"{shown['growth'].measured:.3f}" == "1.822"
    assert f"{shown['product'].measured:.3f}" == "2.226"
    assert f"{shown['straight'].measured:.3f}" == "0.509"
    assert shown["meeting"].measured == 13
