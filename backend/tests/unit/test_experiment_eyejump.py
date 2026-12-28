"""The hand that stands still: every figure its page states, the filling in worked out by hand, the faster clock beside the
measured excesses, the reader's clock, and what the engine refuses."""

from __future__ import annotations

import math
import statistics

import pytest

from staunlabor.domain.checks import eyejump as checks
from staunlabor.domain.experiments import chronostasis as engine

PAGE = engine.Look()

#: Yarrow and others (2001): people, the mean length of the jumps of 22° and 55°, what seemed a second after them and with a
#: resting eye (figure 1B), ms; experiment 3 (figure 3B): the eye resting, the counter where it was, moved and noticed, moved unnoticed;
#: "predates this by up to 120 ms".
PEOPLE_2001 = 30
JUMPS_MS = {22.0: 72.0, 55.0: 139.0}
SECOND_MS = {22.0: 880.0, 55.0: 811.0}
RESTING_MS = (1020.0, 993.0)
THIRD_MS = {"resting": 956.0, "jump": 822.0, "noticed": 936.0, "unnoticed": 889.0}
FURTHEST_MS = 120.0
#: Yarrow, Haggard and Rothwell (2004), experiment 1: people, the jumps' mean length, how one person's four estimates scattered at
#: a second, resting and after a jump; a transiently faster clock must be back to normal "by 100 ms after saccade termination".
PEOPLE_2004 = 20
JUMP_2004_MS = 57.0
SCATTER_MS = (134.0, 150.0)
BACK_TO_NORMAL_MS = 100.0
#: Baloh and others (1975), as Duchowski and others (2017) give their line: 37 ms and 2.7 ms a degree.
STEEPER = (37.0, 2.7)


def test_the_jumps_last_69_and_142_ms_near_the_72_and_139_measured():
    assert engine.jump_ms(22.0) == pytest.approx(69.4)
    assert engine.jump_ms(55.0) == pytest.approx(142.0)
    for angle, measured in JUMPS_MS.items():
        assert engine.jump_ms(angle) == pytest.approx(measured, abs=3.0)


def test_another_line_gives_96_ms_for_22_degrees():
    assert STEEPER[0] + STEEPER[1] * 22 == pytest.approx(96, abs=0.5)


def test_the_first_step_seems_119_ms_longer_at_the_pages_start():
    f = engine.figures(PAGE)
    assert f.jump_ms + PAGE.lead_ms == f.effect_ms == pytest.approx(119.4)
    assert f.felt_ms == pytest.approx(1119.4)
    assert f.equal_ms == pytest.approx(880.6)


def test_a_first_step_of_the_equal_length_seems_as_long_as_the_next():
    for angle in (5.0, 22.0, 55.0):
        f = engine.figures(engine.Look(angle_deg=angle, next_ms=700.0))
        again = engine.figures(engine.Look(angle_deg=angle, next_ms=700.0, first_ms=f.equal_ms))
        assert again.felt_ms == pytest.approx(700.0)


def test_the_equal_length_is_always_on_the_slider():
    shortest = engine.figures(engine.Look(angle_deg=55.0, lead_ms=120.0, next_ms=engine.NEXTS_MS[0])).equal_ms
    longest = engine.figures(engine.Look(next_ms=engine.NEXTS_MS[1], way="still")).equal_ms
    assert engine.FIRSTS_MS[0] <= shortest <= longest <= engine.FIRSTS_MS[1]


def test_the_jump_grew_by_67_ms_and_the_illusion_by_69():
    assert JUMPS_MS[55.0] - JUMPS_MS[22.0] == 67
    assert SECOND_MS[22.0] - SECOND_MS[55.0] == 69


def test_from_the_resting_eye_the_illusion_is_140_and_182_ms_and_grows_by_42():
    # Figure 1B: 1020 beside the jump of 22°, 993 beside that of 55°.
    near, far = (rest - second for rest, second in zip(RESTING_MS, SECOND_MS.values(), strict=True))
    assert (near, far, far - near) == (140, 182, 42)
    # The piece before the jump would then not be one number.
    assert (near - JUMPS_MS[22.0], far - JUMPS_MS[55.0]) == (68, 43)


def test_the_measured_seconds_give_the_50_ms_before_the_jump():
    for angle, second in SECOND_MS.items():
        assert 1000 - second - JUMPS_MS[angle] == pytest.approx(PAGE.lead_ms, abs=2.0)


@pytest.mark.parametrize("way", ["still", "moved"])
def test_nothing_is_filled_in_for_a_resting_eye_or_a_clock_seen_to_move(way):
    f = engine.figures(engine.Look(way=way))
    assert (f.effect_ms, f.felt_ms, f.equal_ms, f.chance) == (0.0, 1000.0, 1000.0, 0.0)
    assert f.jump_ms == (0.0 if way == "still" else engine.jump_ms(22.0))


def test_unnoticed_the_measured_value_lay_between():
    assert THIRD_MS["jump"] < THIRD_MS["unnoticed"] < THIRD_MS["noticed"] < THIRD_MS["resting"]


def test_the_sources_numbers_are_the_pages():
    assert (PEOPLE_2001, PEOPLE_2004) == (30, 20)
    assert RESTING_MS == (1020, 993)
    assert SCATTER_MS == (134, 150)
    assert engine.LEADS_MS[1] == FURTHEST_MS == 120
    assert BACK_TO_NORMAL_MS == 100


def test_the_four_measured_excesses_have_a_mean_of_107_and_the_model_says_115():
    excess = [ms for _, ms in engine.MEASURED_MS]
    assert excess == [87, 95, 126, 119]
    assert statistics.mean(excess) == pytest.approx(106.75)
    assert engine.figures(engine.Look(angle_deg=engine.MEASURED_DEG)).effect_ms == pytest.approx(115.0)
    # With the jumps as they were measured there the 50 ms fit.
    assert engine.jump_ms(20.0) == pytest.approx(65.0)
    assert JUMP_2004_MS + PAGE.lead_ms == pytest.approx(statistics.mean(excess), abs=0.5)


def test_a_clock_12_percent_faster_gives_the_four_predictions_of_the_study():
    assert engine.FASTER == 1.12
    for (length, _), predicted in zip(engine.MEASURED_MS, (36, 71, 107, 143), strict=True):
        # A step shorter by that much seems as long as the whole to the faster clock.
        assert (length - engine.faster_ms(length)) * engine.FASTER == pytest.approx(length)
        assert engine.faster_ms(length) == pytest.approx(predicted, abs=0.6)


def test_the_same_amount_fits_the_measured_better_than_a_faster_clock():
    same = engine.figures(engine.Look(angle_deg=20.0)).effect_ms
    off = [(ms - same, ms - engine.faster_ms(length)) for length, ms in engine.MEASURED_MS]
    assert sum(a * a for a, _ in off) < sum(b * b for _, b in off) / 2


def test_about_one_look_in_eight_shows_it():
    chance = engine.figures(PAGE).chance
    assert chance == pytest.approx(0.119, abs=5e-4)
    assert round(1 / chance) == 8


def test_the_reader_who_sets_off_with_the_step_sees_1050_ms():
    # He lands a jump's length after the step, sees what is left of it, and fills in.
    f = engine.figures(PAGE)
    assert engine.TICK_MS - f.jump_ms + f.effect_ms == pytest.approx(1050.0)
    assert SCATTER_MS[0] > 1050 - engine.TICK_MS


def test_the_cross_goes_out_200_ms_before_a_step_once_in_five_seconds():
    gone = [t for t in range(10_000) if engine.ticking(t - 1 if t else 0).cross and not engine.ticking(t).cross]
    assert gone == [2800, 7800]
    assert engine.ticking(2999).steps == 2
    assert engine.ticking(3000).steps == 3
    assert engine.ticking(5000).cross


@pytest.mark.parametrize(
    "bad",
    [
        {"way": "blink"},
        {"angle_deg": 4.0},
        {"angle_deg": math.nan},
        {"lead_ms": 121.0},
        {"first_ms": 199.0},
        {"next_ms": 1401.0},
    ],
)
def test_it_refuses_what_it_does_not_model(bad):
    with pytest.raises(ValueError):
        engine.Look(**bad)


def test_a_length_and_a_time_must_be_real():
    for bad in (-1.0, math.inf):
        with pytest.raises(ValueError):
            engine.faster_ms(bad)
        with pytest.raises(ValueError):
            engine.ticking(bad)


@pytest.mark.parametrize("case", checks.CASES, ids=lambda c: c.key)
def test_every_check_holds(case):
    expected, measured = case.expected(), case.measured()
    assert abs(measured - expected) / abs(expected) <= case.tolerance


def test_there_are_six_checks():
    assert len(checks.CASES) == 6
