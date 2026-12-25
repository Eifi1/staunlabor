"""The engine of the blind moment against what its page states.

Every figure in the page's sentences is asserted here: at 100 ms a sign and three signs on the second digit waits 300 ms, 49 % of its
trace is left and 37 % are kept against 75 % without the first task; 49 % right after the first, 32 % at the lowest, a good 200 ms
on; the fit's 2.6 and 6.8 percentage points, and that no other three times on the fit's grid do better; the measured 51, 33, 70 and
75 %; one blind guess in seven; Wilson's interval as the equation on the page has it; the checks' deviations.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import attentionblink as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import attentional_blink as engine
from staunlabor.domain.experiments import (
    attentionblink_figures,
    attentionblink_row,
    attentionblink_session,
    attentionblink_span,
    attentionblink_tally,
)

pytestmark = pytest.mark.unit

PAGE = engine.Setup()
SEEDS = range(1, 400)


def _pct(share: float) -> str:
    return f"{100 * share:.0f}"


def _off(measured: tuple[float, ...], pace_ms: float) -> float:
    """The model's root mean square distance from eight measured shares at its group's pace, percentage points."""
    model = [attentionblink_figures(replace(PAGE, pace_ms=pace_ms, gap=gap)).seen for gap in range(1, 9)]
    return 100 * math.sqrt(sum((a - b) ** 2 for a, b in zip(model, measured, strict=True)) / 8)


def test_the_pages_second_digit_waits_and_fades():
    shown = attentionblink_figures(PAGE)
    assert (PAGE.pace_ms, PAGE.gap, PAGE.busy_ms, PAGE.fade_ms, engine.DOOR_MS) == (100, 3, 600, 420, 120)
    assert (shown.after_ms, shown.wait_ms) == (300, 300)
    assert (_pct(shown.left), _pct(shown.seen), f"{100 * shown.slip:.1f}") == ("49", "37", "0.2")
    # 74.5, which the page rounds up.
    assert engine.ALONE == 0.745
    assert _pct(attentionblink_figures(replace(PAGE, gap=1)).seen) == "49"


def test_the_lowest_point_comes_a_good_200_ms_after_the_first():
    seen, after = min((engine.at(ms, 600, 420).seen, ms) for ms in range(1001))
    assert _pct(seen) == "32"
    assert 200 < after < 215


def test_the_first_way_closes_before_the_second_gets_good():
    """Between the two neither carries half of the digits, though both ends do."""
    assert engine.at(50, 600, 420).slip > 0.8
    assert engine.at(550, 600, 420).left > 0.8
    assert max(engine.at(230, 600, 420).slip, engine.at(230, 600, 420).left) < 0.5


def test_without_the_first_task_the_gap_does_not_matter():
    for gap in range(1, 9):
        assert attentionblink_figures(replace(PAGE, busy_ms=0.0, gap=gap)).seen == pytest.approx(engine.ALONE)


@pytest.mark.parametrize(
    "busy, fade, pace", list(itertools.product((0.0, 300.0, 1000.0), (100.0, 2000.0), (60.0, 120.0)))
)
def test_never_more_is_kept_than_without_the_first_task(busy, fade, pace):
    for gap in range(1, 9):
        shown = attentionblink_figures(engine.Setup(pace, gap, busy, fade))
        assert 0 <= shown.seen <= engine.ALONE + 1e-12


def test_the_trace_is_down_to_37_percent_after_its_time():
    assert _pct(engine.at(0, 420, 420).left) == "37"


def test_the_measured_shares_are_the_sources():
    both, alone = engine.MEASURED["both"], engine.MEASURED["alone"]
    assert (both[0], both[1], both[2], both[6]) == (0.51, 0.33, 0.33, 0.70)
    assert pytest.approx(sum(alone) / 8) == engine.ALONE
    assert pytest.approx((85.71 + 100) / 2, abs=0.01) == engine.MEASURED_PACE_MS
    assert f"{engine.MEASURED_PACE_MS:.0f}" == "93"
    table = checks.CASES[0].sources[0].quote
    for lag in (1, 3, 5, 6):
        row = " ".join(
            f"{shares[lag - 1]:.2f}".lstrip("0") for shares in (alone, both, engine.MEASURED["second_lab"])
        ).split()
        said = table.split(f"Lag {lag} ")[1].split()
        assert [said[0], said[2], said[6]] == row


def test_the_three_times_are_the_best_of_their_grid_and_miss_by_what_the_page_says():
    assert f"{_off(engine.MEASURED['both'], engine.MEASURED_PACE_MS):.1f}" == "2.6"
    assert f"{_off(engine.MEASURED['second_lab'], engine.SECOND_LAB_PACE_MS):.1f}" == "6.8"

    def squares(busy: float, fade: float, door: float) -> float:
        total = 0.0
        for k, share in enumerate(engine.MEASURED["both"]):
            t = (k + 1) * engine.MEASURED_PACE_MS
            slip = math.exp(-((t / door) ** 2))
            total += (engine.ALONE * (slip + (1 - slip) * math.exp(-max(0.0, busy - t) / fade)) - share) ** 2
        return total

    grid = itertools.product(range(400, 801, 10), range(100, 701, 10), range(80, 161, 5))
    assert min(grid, key=lambda times: squares(*times)) == (600, 420, 120)


def test_every_row_has_two_different_digits_the_right_gap_apart():
    for seed in SEEDS:
        for gap in engine.GAPS:
            row = attentionblink_row(seed, gap)
            digits = [k for k, sign in enumerate(row.signs) if sign in engine.DIGITS]
            assert digits == [row.first, row.first + gap]
            assert row.signs[digits[0]] != row.signs[digits[1]]
            assert 5 <= row.first <= 9 and len(row.signs) == row.first + gap + 5
            assert all(a != b for a, b in itertools.pairwise(row.signs))
            assert all(a != b for a, b in zip(row.signs, row.signs[2:], strict=False))


def test_letters_and_digits_are_not_taken_for_one_another():
    assert not set("IOQSZBG") & set(engine.LETTERS)
    assert set(engine.DIGITS) == set("23456789")
    # The two digits differ: a blind guess at the second has seven to choose from.
    assert len(engine.DIGITS) - 1 == 7


def test_a_run_has_every_gap_as_often():
    for count in engine.COUNTS:
        gaps = attentionblink_session(7, count)
        assert sorted(gaps) == sorted(engine.GAPS * (count // 3))
        assert gaps != attentionblink_session(8, count)


def test_only_rows_whose_first_digit_was_named_are_counted():
    answers = [engine.Answer(3, True, True), engine.Answer(3, True, False), engine.Answer(3, False, True)]
    assert attentionblink_tally(answers) == (engine.Tally(1, 0, 0), engine.Tally(3, 2, 1), engine.Tally(8, 0, 0))


def test_wilsons_interval_is_the_pages_formula():
    for hits, rows in ((0, 5), (3, 8), (8, 8), (30, 90)):
        p, z = hits / rows, 1.96
        root = z / (2 * rows) * math.sqrt(4 * rows * p * (1 - p) + z * z)
        whole = 1 + z * z / rows
        by_hand = tuple((p + z * z / (2 * rows) + sign * root) / whole for sign in (-1, 1))
        assert attentionblink_span(hits, rows) == pytest.approx(by_hand, abs=1e-12)
    # Its ends solve Wilson's own equation, (p - p^)² = z²·p(1 - p)/n.
    for end in attentionblink_span(3, 8):
        assert (end - 3 / 8) ** 2 == pytest.approx(1.96**2 * end * (1 - end) / 8)


@pytest.mark.parametrize(
    "change, says",
    [
        ({"pace_ms": 59.0}, "60 to 120 ms"),
        ({"gap": 9}, "1 to 8 signs"),
        ({"gap": True}, "1 to 8 signs"),
        ({"busy_ms": math.nan}, "0 to 1000 ms"),
        ({"fade_ms": 99.0}, "100 to 2000 ms"),
    ],
)
def test_a_setting_out_of_bounds_is_refused(change, says):
    with pytest.raises(ValueError, match=says):
        attentionblink_figures(replace(PAGE, **change))


def test_what_the_test_does_not_have_is_refused():
    with pytest.raises(ValueError, match="after the first"):
        engine.at(-1, 600, 420)
    with pytest.raises(ValueError, match="1, 3 and 8"):
        attentionblink_row(1, 2)
    with pytest.raises(ValueError, match="24 or 48"):
        attentionblink_session(1, 25)
    with pytest.raises(ValueError, match="at least one row"):
        attentionblink_span(2, 1)


def test_the_checks_say_what_their_tiles_say():
    checked = {r.key: r for r in results("attentionblink")}
    assert all(r.deviation <= r.tolerance for r in checked.values())
    said = {
        "direct": "0.510",
        "deep": "0.330",
        "back": "0.660",
        "second_lab": "0.300",
        "control": "0.750",
        "by_hand": "0.365",
    }
    assert {key: f"{r.expected:.3f}" for key, r in checked.items()} == said
    off = {key: (_pct(r.deviation), _pct(r.tolerance)) for key, r in checked.items()}
    assert (off["deep"], off["back"], off["second_lab"]) == (("6", "8"), ("2", "4"), ("22", "36"))
    # More than one standard error, 18 %, as the tile says.
    assert _pct(checked["second_lab"].tolerance / 2) == "18"
    assert all(checked[key].measured > checked[key].expected for key in ("deep", "back", "second_lab"))


def test_the_sources_have_the_figures_the_page_takes_from_them():
    said = {case.key: " ".join(source.quote for source in case.sources) for case in checks.CASES}
    assert "N = 98" in said["direct"] and "N = 29" in said["second_lab"]
    assert "85.71 ms and 100 ms" in said["direct"]
    assert "60 Hz for all participants" in said["second_lab"] and engine.SECOND_LAB_PACE_MS == 100
    assert "200-500 ms" in said["deep"]
    assert "target 2 can not get to stage 2" in said["by_hand"]
