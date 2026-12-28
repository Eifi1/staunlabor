"""The crowd at a door: one person alone against the equation of motion solved by hand, two against the paper's forces, the surveys
against crowds run anew, the checks, and every figure the page's texts state."""

from __future__ import annotations

import math
import statistics
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import crowd_flow as crowd
from tests.unit.written_files import words_of

PAGE = crowd.Setup()


def _last(setup: crowd.Setup) -> tuple[float | None, crowd.Crowd]:
    """When the last one was out, or ``None`` where the door shut; and the crowd at the end."""
    people = crowd.start(setup)
    crowd.advance(people, setup, 10**9)
    return (people.out_s[-1] if crowd.over(people) == "out" else None), people


def _means(times: tuple[tuple[float | None, ...], ...]) -> list[float]:
    return [statistics.mean(t for t in row if t is not None) for row in times]


def test_the_crowd_stands_in_rows_clear_of_the_walls_and_the_pillar() -> None:
    for seed in range(1, 11):
        people = crowd.start(replace(PAGE, seed=seed))
        assert len(people.x) == 120
        assert all(0.25 <= r <= 0.35 for r in people.r)
        assert max(people.x) + 0.35 < -crowd.GAP_M[1] - 2 * crowd.PILLAR_RADIUS_M + 0.1
        assert max(abs(y) for y in people.y) + 0.35 < 5
    # Another seed is another crowd; the draws are Mulberry32's published first one from seed 1.
    assert crowd._draws(1, 1)[0] == pytest.approx(0.6270739405881613, rel=1e-15)


def test_someone_alone_gets_up_to_the_pace_as_the_equation_says() -> None:
    # v = v₀·(1 − e^(−t/τ)), far from every wall; the steps of 2 ms leave a fraction of a percent.
    people = crowd.start(PAGE)
    people.x[0], people.y[0] = -4.0, 0.0
    people.here, people.pairs = [0], []
    crowd.advance(people, PAGE, 250)
    assert people.vx[0] == pytest.approx(1.5 * (1 - math.exp(-1)), rel=2e-3)


def test_the_exponential_made_of_products_holds_to_six_digits() -> None:
    for u in (-5.0, -2.5, -0.1, 0.0, 0.4, 1.5):
        assert crowd._exp(u) == pytest.approx(math.exp(u), rel=3e-6)


def test_two_push_each_other_apart_and_their_bodies_join_in_once_they_touch() -> None:
    assert crowd.push_n(0.0) == 2000
    assert crowd.push_n(-0.08) == pytest.approx(2000 / math.e, rel=1e-6)
    assert crowd.push_n(0.02) == pytest.approx(2000 * math.exp(0.25) + 2400, rel=1e-6)
    # Beyond where two feel each other next to nothing is left.
    assert crowd.push_n(-crowd.FEEL_M) < 14


def test_what_one_does_to_the_other_comes_back() -> None:
    """Sixty touching pairs' forces add up to naught: only the wish, the walls and the pillar change the crowd's momentum."""
    setup = replace(PAGE, pace_m_s=4.0)
    people = crowd.start(setup)
    crowd.advance(people, setup, 2000)
    outside = sum(crowd._alone(people, setup, i, None)[0] for i in people.here)
    before = sum(people.vx)
    crowd._step(people, setup, None)
    gained = (sum(people.vx) - before) * crowd.MASS_KG / crowd.STEP_S
    assert gained == pytest.approx(outside, rel=1e-6)


def test_the_way_to_the_door_leads_past_the_pillar() -> None:
    setup = crowd.Setup(4.0, "middle", 1.0)
    pillar = crowd.pillar_at(setup)
    assert pillar == (-1.3, 0.0)
    assert crowd.pillar_at(PAGE) is None
    # Straight behind it: round it on one side; beside it: straight on.
    assert abs(crowd._aim(-3.0, 0.0, 0.3, pillar)[1]) > 0.2
    assert crowd._aim(-3.0, 0.0, 0.3, None) == (1.0, 0.0)
    assert crowd._aim(-3.0, 3.0, 0.3, pillar) == crowd._aim(-3.0, 3.0, 0.3, None)
    assert crowd._aim(0.1, 0.2, 0.3, pillar) == (1.0, 0.0)


def test_a_surveyed_crowd_run_anew_takes_the_surveyed_time() -> None:
    # The others of the first seed are run again by the port, which follows this engine to the last bit.
    time, people = _last(crowd.Setup(pace_m_s=2.0))
    assert time == pytest.approx(crowd.PACE_TIMES_S[crowd.PACES.index(2.0)][0], abs=1e-6)
    assert people.out_s == sorted(people.out_s) and all(people.out)
    assert crowd.longest_s(people.out_s, people.steps * crowd.STEP_S) == pytest.approx(2.308, abs=1e-3)


def test_the_longest_wait_counts_the_one_still_running() -> None:
    assert crowd.longest_s([], 5.0) == 0
    assert crowd.longest_s([1.0, 3.0, 4.0], 5.0) == 2
    assert crowd.longest_s([1.0, 3.0, 4.0], 64.0) == 60


def test_a_door_is_shut_once_nobody_got_through_for_a_minute() -> None:
    people = crowd.start(PAGE)
    people.steps, people.out_s = 30_000, [1.0]
    assert crowd.over(people) is None
    people.steps = 30_500
    assert crowd.over(people) == "shut"
    crowd.advance(people, PAGE, 5)
    assert people.steps == 30_500


def test_faster_is_slower_beyond_two_metres_a_second_in_the_survey() -> None:
    means = _means(crowd.PACE_TIMES_S)
    assert [round(m) for m in means] == [152, 104, 85, 87, 89, 91, 94, 100]
    assert means.index(min(means)) == crowd.PACES.index(2.0)
    # Far beyond the scatter: the difference between 2 and 5 m/s is more than five of its standard errors.
    best, fast = crowd.PACE_TIMES_S[2], crowd.PACE_TIMES_S[-1]
    error = math.sqrt(statistics.variance(best) / 10 + statistics.variance(fast) / 10)
    assert (means[-1] - means[2]) / error > 5
    found = crowd.survey(best)
    assert (found.out, found.mean_s, found.scatter_s) == (
        10,
        pytest.approx(means[2]),
        pytest.approx(statistics.stdev(best)),
    )
    assert crowd.survey((None, 3.0)) == crowd.Survey(1, None, None)


def test_a_pillar_helps_or_shuts_the_door_by_where_it_stands() -> None:
    near, far = (crowd.survey(crowd.PILLAR_TIMES_S["middle"][i]) for i in (0, 1))
    assert crowd.GAPS[:2] == (0.8, 1.0)
    assert (near.out, round(near.mean_s or 0)) == (10, 84)
    assert (far.out, round(far.mean_s or 0)) == (8, 123)
    assert round(_means(crowd.PACE_TIMES_S)[crowd.PACES.index(crowd.RUSH_M_S)]) == 94


def test_a_pillar_to_the_side_brings_no_clear_gain_and_once_shuts_the_door() -> None:
    free = crowd.survey(crowd.PACE_TIMES_S[crowd.PACES.index(crowd.RUSH_M_S)])
    aside = [crowd.survey(times) for times in crowd.PILLAR_TIMES_S["aside"]]
    assert [found.out for found in aside] == [9, 10, 10, 10]
    assert [round(found.mean_s or 0) for found in aside] == [100, 93, 91, 95]
    # Every mean lies within one scatter of the crowds without a pillar.
    assert all(abs((found.mean_s or 0) - (free.mean_s or 0)) < (free.scatter_s or 0) for found in aside)


def test_the_figures_of_a_pace() -> None:
    assert crowd.figures(1.5).drive_n == 240 and crowd.figures(4.0).drive_n == 640
    assert crowd.figures(1.0).row == 13 and crowd.figures(4.0).row == 4
    for pace in crowd.PACES:
        found = crowd.figures(pace)
        assert crowd.push_n(-found.space_m) == pytest.approx(found.drive_n, rel=1e-5)
        assert (found.row - 1) * found.drive_n < 2000 <= found.row * found.drive_n


def test_the_drills_times() -> None:
    assert [round(v) for v in crowd.drill_s("calm")] == [27, 4]
    assert [round(v) for v in crowd.drill_s("pushing")] == [32, 3]
    # The two ranges overlap, as the page says.
    (calm, one), (pushing, other) = crowd.drill_s("calm"), crowd.drill_s("pushing")
    assert pushing - other < calm + one


def test_the_checks_hold_and_quote_what_the_texts_take_from_them() -> None:
    found = {r.key: r for r in results("exitcrowd")}
    assert set(found) == {"drive", "space", "row", "push", "pushing", "more"}
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [key for key, r in found.items() if not r.derived] == ["push"]
    assert round(found["push"].measured) == 3466
    assert round(100 * found["space"].measured) == 15 and round(found["space"].measured, 3) == 0.147
    assert round(found["pushing"].measured, 1) == 32.3 and round(found["more"].measured) == 19
    assert "180 soldiers" in found["more"].sources[1].quote


@pytest.mark.parametrize(
    "change",
    [{"pace_m_s": 0.9}, {"pace_m_s": math.nan}, {"pillar": "left"}, {"gap_m": 1.6}, {"seed": -1}, {"seed": 2**32}],
)
def test_it_refuses_what_is_no_setting(change: dict[str, float | str]) -> None:
    with pytest.raises(ValueError):
        replace(PAGE, **change)


@pytest.mark.parametrize(
    ("language", "comma"),
    [("de-CH", False), ("en", False), ("es", True), ("fr", True), ("it", True), ("hu", True), ("zh", False)],
)
def test_the_texts_state_these_figures_in_every_language(language: str, comma: bool) -> None:
    words = words_of(language)["experiments"]["exitcrowd"]

    def stated(text: str, *numbers: str) -> None:
        for number in numbers:
            assert (number.replace(".", ",") if comma else number) in text, f"{language}: {number}"

    stated(words["model"]["touch"], "240", "1.5", "640", "4")
    stated(words["model"]["row"], "1", "13", "4")
    # The paper's crowd, and this one's room.
    stated(words["computed"]["own"], "200", "15", "1.5", "10")
    assert crowd.ROOM_M == 10 and crowd.PEOPLE == 120 and crowd.DOOR_M == 1
    stated(words["sweet"]["drill"], "85", "75")
    assert crowd.DRILL_PEOPLE == 85
    stated(words["sweet"]["soldiers"], "180")
    stated(words["sweet"]["pillar"], "40", "80")
    stated(words["play"]["gap_hint"], "60")
    stated(words["play"]["pillars"]["aside"], "40")
    assert crowd.PILLAR_RADIUS_M == 0.3 and crowd.ASIDE_M["aside"] == 0.4
    stated(words["symbols"]["A"], "2000")
    stated(words["symbols"]["B"], "0.08")
    stated(words["symbols"]["tau"], "0.5")
    stated(words["symbols"]["dt"], "0.002")
