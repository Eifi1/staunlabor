"""The rocket that throws itself away (the page ``staging``): every figure its texts state."""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import rocket_stages as e
from staunlabor.domain.experiments.rocket_stages import Rocket, burn, figures, moment, most_payload, stages_of

#: NASA SP-4029, Apollo 11, in lb: each stage's total weight at ignition, and what went with it when it was dropped.
STAGE_TOTALS = (5023648, 1058140, 262613)
WITH_IT = (11477, 8076 + 8910, 4275)
BURNT = (4660140, 962812, 69225 + 156679)
SPACECRAFT = 3951 + 33278 + 63507
TOTAL_VEHICLE = 6477875
#: The Falcon 9's upper stage, a good kerosene engine, and the RD-0124, one of the best: their specific
#: impulses in empty space in s (English Wikipedia, "Falcon 9" and "RD-0124").
FALCON_UPPER_S = 348
RD_0124_S = 359
#: How long Apollo 11's first stage burnt, in s (NASA SP-4029, "Ascent Data").
FIRST_STAGE_BURN_S = 168.03
#: What it takes to stay in a low orbit, and what gravity and air take on the way up, in km/s ("Delta-v budget").
IN_ORBIT = 7.8
LOSSES = (1.5, 2.0)

START = Rocket()
SATURN = Rocket(rocket="saturn")


def test_the_start_is_88_t_of_fuel_just_under_10_t_empty_and_2_t_of_payload() -> None:
    f = figures(START)
    assert f.launch_t == pytest.approx(100)
    assert f.fuel_t == pytest.approx(88.2)
    assert f.empty_t == pytest.approx(9.8)
    assert f.payload_t == pytest.approx(2)
    assert f.dropped_t == pytest.approx(9.26, abs=0.005)


def test_the_goal_is_the_orbit_s_speed_with_the_losses_and_3_2_more_to_the_moon() -> None:
    assert IN_ORBIT + LOSSES[0] <= e.ORBIT_KM_S <= IN_ORBIT + LOSSES[1]
    assert pytest.approx(3.2) == e.MOON_KM_S - e.ORBIT_KM_S
    assert pytest.approx(30, abs=0.5) == (IN_ORBIT * 1000) ** 2 / 2 / 1e6, "MJ in every kilogram"


def test_one_piece_reaches_7_3_two_stages_10_1_three_10_9_four_11_2_each_adding_less() -> None:
    speeds = [figures(Rocket(stages=n)).total_km_s for n in (1, 2, 3, 4)]
    assert speeds == pytest.approx([7.3, 10.1, 10.9, 11.2], abs=0.05)
    gains = [b - a for a, b in itertools.pairwise(speeds)]
    assert gains == sorted(gains, reverse=True)


def test_a_rocket_that_keeps_its_tanks_is_no_faster_than_one_in_one_piece() -> None:
    whole = figures(Rocket(stages=1)).total_km_s
    for n in (2, 3, 4):
        kept = figures(Rocket(stages=n, tanks="keep"))
        assert kept.total_km_s == pytest.approx(whole)
        assert kept.kept_km_s == pytest.approx(whole)
        assert kept.dropped_t == 0


def test_the_first_half_of_the_fuel_gives_2_0_and_the_second_5_3() -> None:
    one = Rocket(stages=1)
    first = moment(one, 0.5).speed_km_s
    assert first == pytest.approx(2.0, abs=0.05)
    assert moment(one, 1).speed_km_s - first == pytest.approx(5.3, abs=0.05)


def test_ten_times_lighter_gives_twice_what_a_good_three_times_lighter_gives() -> None:
    assert math.log(10) == pytest.approx(2 * math.log(math.sqrt(10)))
    assert 3.1 < math.sqrt(10) < 3.2


def test_in_one_piece_without_payload_it_stops_at_7_8_and_needs_under_6_3_per_cent() -> None:
    assert 3.4 * math.log(1 / 0.1) == pytest.approx(7.8, abs=0.05)
    assert math.exp(-9.4 / 3.4) == pytest.approx(0.063, abs=0.0005)
    assert most_payload(1, 0.064, 3.4) == 0
    assert most_payload(1, 0.062, 3.4) > 0


def test_each_of_three_stages_carries_on_0_27_of_its_weight_and_gives_3_6() -> None:
    assert START.payload ** (1 / 3) == pytest.approx(0.27, abs=0.005)
    f = figures(START)
    assert f.speeds_km_s[0] == pytest.approx(3.6, abs=0.05)
    assert f.total_km_s == pytest.approx(3 * f.speeds_km_s[0])
    closed = 3 * 3.4 * math.log(1 / (0.1 + 0.9 * START.payload ** (1 / 3)))
    assert f.total_km_s == pytest.approx(closed, rel=1e-12)


def test_to_orbit_go_0_2_8_3_6_3_9_t_and_never_more_than_4_6() -> None:
    shares = [100 * most_payload(n, 0.1, 3.4) for n in (1, 2, 3, 4)]
    assert shares == pytest.approx([0, 2.8, 3.6, 3.9], abs=0.05)
    assert 100 * most_payload(math.inf, 0.1, 3.4) == pytest.approx(4.6, abs=0.05)
    assert most_payload(100_000, 0.1, 3.4) == pytest.approx(most_payload(math.inf, 0.1, 3.4), rel=1e-4)


def test_with_hydrogen_one_piece_brings_2_6_and_two_stages_7_8_t() -> None:
    assert 100 * most_payload(1, 0.1, 4.5) == pytest.approx(2.6, abs=0.05)
    assert 100 * most_payload(2, 0.1, 4.5) == pytest.approx(7.8, abs=0.05)


def test_the_largest_payload_reaches_just_the_orbit() -> None:
    for n in (2, 3, 4):
        f = figures(Rocket(stages=n, payload=most_payload(n, 0.1, 3.4)))
        assert f.over_km_s == pytest.approx(0, abs=1e-9)


def test_kerosene_s_exhaust_is_about_3_4_km_s_and_the_best_engines_just_over_3_5() -> None:
    assert pytest.approx(3.4, abs=0.05) == FALCON_UPPER_S * e.G0 / 1000
    assert pytest.approx(3.52, abs=0.005) == RD_0124_S * e.G0 / 1000


def test_the_first_stage_is_empty_after_a_few_minutes() -> None:
    assert 2 < FIRST_STAGE_BURN_S / 60 < 3


def test_the_saturn_v_s_stages_are_nasa_s_table() -> None:
    for (fuel, empty, _), total, with_it, burnt in zip(e.SATURN_STAGES, STAGE_TOTALS, WITH_IT, BURNT, strict=True):
        assert fuel == burnt
        assert empty == total - burnt + with_it
    assert SPACECRAFT == e.SATURN_PAYLOAD_LB
    assert sum(fuel + empty for fuel, empty, _ in e.SATURN_STAGES) + e.SATURN_PAYLOAD_LB == TOTAL_VEHICLE


def test_the_saturn_v_weighs_2938_t_nine_tenths_fuel_and_carries_46_t() -> None:
    f = figures(SATURN)
    assert f.launch_t == pytest.approx(2938, abs=0.5)
    assert f.fuel_t / f.launch_t == pytest.approx(0.90, abs=0.005)
    assert f.payload_t == pytest.approx(46, abs=0.5)


def test_the_saturn_v_gets_3_3_and_4_6_and_4_0_together_11_8_and_7_7_with_all_its_tanks() -> None:
    f = figures(SATURN)
    each = [b - a for a, b in itertools.pairwise((0.0, *f.speeds_km_s))]
    assert each == pytest.approx([3.3, 4.6, 4.0], abs=0.05)
    assert f.total_km_s == pytest.approx(11.8, abs=0.05)
    assert f.total_km_s < e.MOON_KM_S
    kept = figures(Rocket(rocket="saturn", tanks="keep"))
    assert kept.total_km_s == pytest.approx(7.7, abs=0.05)
    assert kept.total_km_s < IN_ORBIT, "not even an orbit's speed without any losses"


def test_the_checks_state_their_figures() -> None:
    by = {r.key: r for r in results("staging")}
    assert all(r.deviation <= r.tolerance for r in by.values())
    assert by["three"].measured == pytest.approx(16.42, abs=0.005)
    assert by["single"].measured == pytest.approx(7.44, abs=0.005)
    assert by["single"].measured < by["three"].measured / 2
    assert by["saturn"].deviation == pytest.approx(0.06, abs=0.005)
    assert by["moon_burn"].expected == pytest.approx(3.16, abs=0.005)
    assert by["moon_burn"].measured == pytest.approx(3.10, abs=0.005)
    assert by["moon_burn"].deviation == pytest.approx(0.02, abs=0.005)
    assert 100 * by["most"].setting["payload"] == pytest.approx(2.81, abs=0.005)  # type: ignore[operator]
    assert math.exp(-4.7 / 3.4) == pytest.approx(0.251, abs=0.0005)
    assert by["split"].expected == 0.5
    assert pytest.approx((7.79, 10.83), abs=0.005) == (25567.9 * 0.3048 / 1000, 35545.6 * 0.3048 / 1000)
    assert pytest.approx(143, abs=0.5) == (1097229 - 626909) * 0.3048 / 1000
    assert pytest.approx(4.16, abs=0.005) == 424 * e.G0 / 1000


def test_a_burn_is_the_sum_of_many_small_throws() -> None:
    first = stages_of(START)[0]
    mass, speed, steps = 100.0, 0.0, 100_000
    for _ in range(steps):
        bit = first.fuel_t / steps
        speed += first.exhaust_km_s * bit / (mass - bit / 2)
        mass -= bit
    assert speed == pytest.approx(burn(100.0, first.fuel_t, first.exhaust_km_s), rel=1e-8)


def test_a_moment_runs_through_without_a_jump_in_speed_and_drops_the_tank_s_weight() -> None:
    before, after = moment(START, 1 - 1e-9), moment(START, 1)
    assert after.speed_km_s == pytest.approx(before.speed_km_s, abs=1e-6)
    assert before.mass_t - after.mass_t == pytest.approx(stages_of(START)[0].empty_t, abs=1e-6)
    assert moment(START, 3).mass_t == pytest.approx(2 + stages_of(START)[2].empty_t)
    assert moment(START, 3).left == 0


@pytest.mark.parametrize(
    "change",
    [
        {"rocket": "ariane"},
        {"tanks": "lost"},
        {"stages": 0},
        {"stages": 5},
        {"structure": 0.02},
        {"structure": math.nan},
        {"payload": 0.0},
        {"payload": 0.21},
        {"exhaust_km_s": 1.9},
        {"exhaust_km_s": math.inf},
    ],
)
def test_a_rocket_outside_the_bounds_is_refused(change: dict[str, float | str]) -> None:
    with pytest.raises(ValueError):
        Rocket(**change)  # type: ignore[arg-type]


def test_a_burn_of_more_than_the_rocket_and_a_moment_past_the_end_are_refused() -> None:
    with pytest.raises(ValueError, match="less than it weighs"):
        burn(10, 10, 3)
    with pytest.raises(ValueError, match="burnt runs"):
        moment(START, 3.1)
