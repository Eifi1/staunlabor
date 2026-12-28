"""The applause's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the page's thousand at four claps a second with a
spread of 0.58, which would need a heed of 0.93 and has 0.65; at half the pace 0.29 and 0.46; the beat there some ten
seconds after the change and 81 % in the end; lost for good beyond 2.8 claps a second; half as many claps in time; the
evening's 6, 12 and 16 seconds; the paper's simulation on both sides of its limit; what no hall can be; and the checks'
figures held to their words. What the page says was measured (``PUPILS``, ``SPREAD_RATIO``, ``FIGURE_3_HZ``) is the
paper's own, "D_I/D_II ≈ 2.5", and read off its figure 3; the seven texts are held to it, no figure of the engine is.
"""

from __future__ import annotations

import itertools
import json
import math
import re
import statistics
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import clapping_rhythm as applause

pytestmark = pytest.mark.unit

PAGE = applause.Hall()
SECOND = round(1 / applause.STEP_S)
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/applause"
#: Néda and others 2000: the pupils who clapped one by one; how many times smaller the slow paces' spread is than the fast ones'.
PUPILS = 73
SPREAD_RATIO = 2.5
#: Read by us off their figure 3: fast and slow claps a second.
FIGURE_3_HZ = (4, 2)
#: Their simulation's coupling, a second.
PAPER_K = 0.8


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_the_texts_state_what_the_paper_measured(code: str):
    words = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8"))["experiments"]
    comma = code in ("es", "fr", "it", "hu")

    def numbers(text: str) -> set[str]:
        found = re.findall(r"\d+(?:,\d+)?" if comma else r"\d+(?:\.\d+)?", text)
        return {number.replace(",", ".") for number in found}

    assert numbers(words["applause"]["model"]["measured"]) == {str(n) for n in (PUPILS, SPREAD_RATIO, *FIGURE_3_HZ)}
    why = numbers(words["checks"]["cases"]["applause"]["paper"]["why"])
    assert {str(PAPER_K), f"{PAPER_K / (2 * math.pi):.3f}"} <= why


@pytest.fixture(scope="module")
def evening() -> list[applause.Run]:
    """The page's applause from its start, second by second, once through."""
    runs = [applause.begin(PAGE.count, applause.EXHIBIT_SEED)]
    for _ in range(34):
        runs.append(applause.advance(runs[-1], PAGE, SECOND))
    return runs


def figures_of(hall: applause.Hall) -> applause.ApplauseFigures:
    return applause.figures(applause.begin(hall.count, 1), hall)


def test_the_page_s_thousand_clap_four_times_a_second_and_would_need_more_heed_than_they_have():
    assert (PAGE.count, PAGE.rate_hz, PAGE.spread_pct, PAGE.heed_hz) == (1000, 4.0, 14.5, 0.65)
    fast = figures_of(replace(PAGE, mode="fast"))
    assert fast.pace_hz == 4.0
    assert f"{fast.spread_hz:.2f}" == "0.58" and f"{fast.limit_hz:.2f}" == "0.93"
    assert fast.limit_hz > PAGE.heed_hz and fast.settles == 0.0


def test_at_half_the_pace_the_spread_and_the_limit_halve_and_81_per_cent_agree():
    fast, half = figures_of(replace(PAGE, mode="fast")), figures_of(replace(PAGE, mode="half"))
    assert half.pace_hz == 2.0
    assert half.spread_hz == pytest.approx(fast.spread_hz / 2, rel=1e-15)
    assert half.limit_hz == pytest.approx(fast.limit_hz / 2, rel=1e-15)
    assert f"{half.limit_hz:.2f}" == "0.46" and half.limit_hz < PAGE.heed_hz
    assert f"{100 * half.settles:.0f}" == "81"
    # Two neighbours at 4 and 5 claps a second leave out every second one.
    assert (4 / 2, 5 / 2) == (2.0, 2.5)


def test_a_beat_lasts_up_to_2_8_claps_a_second():
    edge = figures_of(PAGE).holds_to_hz
    assert f"{edge:.1f}" == "2.8"
    spread = PAGE.spread_pct / 100
    assert applause.steady(PAGE.heed_hz / (0.99 * edge * spread)) > 0.1
    assert applause.steady(PAGE.heed_hz / (1.01 * edge * spread)) == 0.0


def test_the_beat_comes_some_ten_seconds_after_the_change_and_is_lost_again(evening: list[applause.Run]):
    order = [applause.figures(run, PAGE).order for run in evening]
    assert max(order[1:7]) < 0.1
    assert order[11] < 0.2 and order[13] > 0.5 and order[16] > 0.78
    assert all(value > 0.75 for value in order[16:21])
    assert max(order[29:]) < 0.1
    # The preview's moment, 15 s in.
    assert order[15] > 0.7


def test_in_time_there_are_half_as_many_claps(evening: list[applause.Run]):
    early, late = applause.figures(evening[5], PAGE), applause.figures(evening[18], PAGE)
    assert early.claps_hz == pytest.approx(4, rel=0.01)
    assert late.claps_hz == pytest.approx(2, rel=0.01)


def test_the_evening_is_6_seconds_fast_12_at_half_the_pace_and_16_faster_and_faster():
    assert (applause.FAST_S, applause.SLOW_S, applause.HURRY_S) == (6.0, 12.0, 16.0)
    assert applause.FAST_S + applause.SLOW_S + applause.HURRY_S == 34.0
    shares = [applause.share_at("evening", t) for t in (0.0, 5.99, 6.0, 17.99, 18.0, 26.0, 33.99, 34.0, 41.0)]
    assert shares == pytest.approx([1, 1, 0.5, 0.5, 0.5, 0.75, 1, 1, 0.5], abs=1e-3)
    assert applause.share_at("fast", 10.0) == 1.0 and applause.share_at("half", 1.0) == 0.5
    assert applause.STEP_S == 0.02 and SECOND == 50


def test_the_paper_s_simulation_lies_on_both_sides_of_its_limit():
    """70 rotators, ω = 2π/s, D = 2π/6.9 a second, K = 0.8 a second: out of step fast, in step at half the pace."""
    heed = PAPER_K / (2 * math.pi)
    hall = applause.Hall(70, 1.0, 100 / 6.9, heed, "half")
    f = figures_of(hall)
    assert f"{100 / 6.9:.1f}" == "14.5" and f"{heed:.3f}" == "0.127"
    assert f.limit_hz < heed < f.fast_limit_hz
    assert f"{f.fast_limit_hz:.3f}" == "0.231" and f"{f.limit_hz:.3f}" == "0.116"
    # Taken with D and K both in radians a second, their equation (4) would have them in step from the start.
    assert math.sqrt(2 / math.pi**3) * 2 * math.pi / 6.9 < PAPER_K


def test_the_draw_is_a_bell_curve_and_everyone_somewhere_in_a_clap():
    run = applause.begin(1000, 1)
    assert statistics.fmean(run.offsets) == pytest.approx(0, abs=0.1)
    assert statistics.pstdev(run.offsets) == pytest.approx(1, abs=0.05)
    # "About two people in three" lie within one spread.
    assert 0.63 < sum(abs(far) < 1 for far in run.offsets) / 1000 < 0.73
    assert max(map(abs, run.offsets)) <= applause.WIDEST
    assert all(0 <= angle < 2 * math.pi for angle in run.angles)
    assert applause.begin(10, 1) != applause.begin(10, 2)


def test_without_heed_everyone_keeps_her_own_pace():
    hall = applause.Hall(10, 4.0, 10.0, 0.0, "fast")
    run = applause.begin(10, 3)
    after = applause.advance(run, hall, 100)
    for far, start, end in zip(run.offsets, run.angles, after.angles, strict=True):
        turned = start + 2 * math.pi * 4 * (1 + 0.1 * far) * 2
        assert math.cos(end - turned) == pytest.approx(1, abs=1e-12)
    assert sum(after.claps) == sum(
        math.floor((start + 2 * math.pi * 8 * (1 + 0.1 * far)) / (2 * math.pi))
        for far, start in zip(run.offsets, run.angles, strict=True)
    )


def test_someone_a_quarter_of_a_clap_behind_is_hurried_by_the_heed():
    """``K·r·sin(ψ − θ)`` with everyone else exactly together: of a thousand, the one behind hardly counts."""
    angles = [0.0] * 999 + [-math.pi / 2]
    turning = applause._turning(angles, [0.0] * 1000, 2 * math.pi * 0.65)
    assert turning[-1] / (2 * math.pi) == pytest.approx(0.65, rel=0.002)


def test_a_smaller_step_changes_nothing_that_is_seen(monkeypatch: pytest.MonkeyPatch):
    hall = applause.Hall(70, mode="half")
    coarse = applause.advance(applause.begin(70, 5), hall, 200)
    monkeypatch.setattr(applause, "STEP_S", 0.01)
    fine = applause.advance(applause.begin(70, 5), hall, 400)
    assert coarse.orders[-1] == pytest.approx(fine.orders[-1], abs=1e-4)
    assert coarse.orders[-1] > 0.5


def test_the_run_keeps_its_last_ten_seconds(evening: list[applause.Run]):
    assert len(evening[5].claps) == 5 * SECOND
    assert len(evening[20].claps) == len(evening[20].orders) == applause.KEPT_S * SECOND
    assert evening[20].claps[: 5 * SECOND] == evening[15].claps[-5 * SECOND :]


def test_the_settled_agreement_grows_with_the_heed_from_the_limit_on():
    edge = math.sqrt(8 / math.pi)
    values = [applause.steady(edge * share) for share in (0.5, 0.999, 1.001, 1.1, 1.5, 3.0, 30.0)]
    assert values[:2] == [0.0, 0.0] and values[-1] > 0.999
    assert all(a < b for a, b in itertools.pairwise(values[1:]))


def test_the_engine_refuses_what_no_hall_can_be():
    for change, words in (
        ({"count": 9}, "10 to 1000"),
        ({"count": 1001}, "10 to 1000"),
        ({"count": 10.5}, "10 to 1000"),
        ({"rate_hz": 0.9}, "1 to 5 claps"),
        ({"rate_hz": math.nan}, "1 to 5 claps"),
        ({"spread_pct": 31.0}, "5 to 30 per cent"),
        ({"heed_hz": -0.1}, r"naught to 1\.5"),
        ({"mode": "slow"}, "the pace is"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(PAGE, **change)
    with pytest.raises(ValueError, match="a seed"):
        applause.begin(10, -1)
    run = applause.begin(10, 1)
    with pytest.raises(ValueError, match="another hall"):
        applause.advance(run, PAGE, 1)
    with pytest.raises(ValueError, match="whole steps"):
        applause.advance(run, replace(PAGE, count=10), -1)


def test_the_six_checks_hold_and_their_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("applause")}
    assert list(found) == ["limit", "paper", "settled", "near", "crowd", "quieter"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found.values()] == [False, False, False, False, False, True]
    assert f"{found['limit'].expected:.3f}" == "0.926"
    assert f"{found['paper'].expected:.3f}" == "0.231"
    assert f"{found['settled'].expected:.3f}" == "0.812"
    assert f"{found['near'].expected:.3f}" == "0.177" and f"{found['near'].measured:.3f}" == "0.175"
    assert f"{100 * found['near'].measured:.0f}" == "18"
    assert f"{found['near'].setting['heed_hz']:.3f}" == "0.467"
    assert f"{found['crowd'].measured:.3f}" == "0.805"
    assert f"{found['quieter'].measured:.2f}" == "1.97" and found["quieter"].expected == 2.0
