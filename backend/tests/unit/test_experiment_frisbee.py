"""The disc that does not tip over against the physics its page states: every figure of the prose is asserted here."""

from __future__ import annotations

import math
from dataclasses import replace
from itertools import pairwise

import pytest

from staunlabor.domain.checks import frisbee as checks
from staunlabor.domain.experiments import flying_disc as engine

pytestmark = pytest.mark.unit

PAGE = engine.Throw()
F = engine.figures(PAGE)
SHOWN, STILL, STONE = engine.flights(PAGE)


def _speed_at_the_end(flight: engine.Flight) -> float:
    a, b = flight.moments[-3], flight.moments[-2]
    return math.dist((a.x_m, a.y_m, a.z_m), (b.x_m, b.y_m, b.z_m)) / (b.t_s - a.t_s)


def test_the_page_throws_the_source_s_disc_with_eight_turns_a_second():
    assert (PAGE.speed_m_s, PAGE.path_deg, PAGE.nose_deg, PAGE.bank_deg, PAGE.spin_hz) == (14.0, 6.0, 5.0, 0.0, 8.0)
    assert f"{50 / (2 * math.pi):.0f}" == "8"
    assert f"{100 * engine._DIAMETER_M:.0f}" == "27" and engine.MASS_KG == 0.175 and engine.HAND_M == 1.0
    assert (engine.SPIN_KG_M2, engine.CROSS_KG_M2, engine.AIR_KG_M3) == (0.002352, 0.001219, 1.23)
    assert (engine.PITCH_DAMPING, engine.ROLL_DAMPING) == (-0.0144, -0.0125)
    assert f"{engine.G_M_S2:.2f}" == "9.79"


def test_with_a_spin_it_glides_26_metres_without_one_15_and_a_stone_flies_9():
    assert f"{F.range_m:.1f}" == "25.6" and f"{F.still_range_m:.1f}" == "15.3" and f"{F.stone_range_m:.1f}" == "8.7"


def test_without_a_spin_the_nose_sinks_from_11_degrees_up_to_19_down_in_1_3_seconds():
    assert f"{STILL.moments[0].pitch_deg:.0f}" == "11" and f"{STILL.moments[-1].pitch_deg:.0f}" == "-19"
    assert f"{STILL.time_s:.1f}" == "1.3" and f"{F.still_tip_deg:.0f}" == "30"


def test_with_a_spin_the_nose_stays_between_10_and_11_degrees_up():
    pitches = [m.pitch_deg for m in SHOWN.moments]
    assert min(pitches) > 10 and f"{max(pitches):.0f}" == "11"
    assert f"{F.greatest_tip_deg:.0f}" == "11"


def test_the_right_side_sinks_first_then_from_nine_degrees_on_it_rises():
    assert F.roll_deg_s is not None and f"{F.roll_deg_s:.0f}" == "3"
    turn = next(m for m in SHOWN.moments if m.angle_deg >= 9)
    assert f"{turn.t_s:.1f}" == "1.4"
    leans = {m.t_s: m.lean for m in SHOWN.moments}
    assert max(leans, key=lambda t: leans[t]) == pytest.approx(turn.t_s, abs=0.05)
    assert SHOWN.moments[-1].lean < 0 < max(leans.values())


def test_the_angle_to_the_way_grows_as_the_disc_slows_and_sinks():
    late = [m for m in SHOWN.moments if m.t_s >= 0.4]
    assert all(b.angle_deg > a.angle_deg for a, b in pairwise(late))


def test_twice_the_spin_halves_the_roll():
    slow, fast = (engine.figures(replace(PAGE, spin_hz=hz)).roll_deg_s for hz in (4.0, 8.0))
    assert slow is not None and fast is not None
    assert slow == pytest.approx(2 * fast, rel=1e-12)
    assert engine.figures(replace(PAGE, spin_hz=0.0)).roll_deg_s is None


def test_the_unspun_disc_rears_up_where_the_nose_stands_15_degrees_above_the_way():
    reared = engine.fly(replace(PAGE, nose_deg=15.0, spin_hz=0.0))
    assert reared.moments[-1].pitch_deg > reared.moments[0].pitch_deg
    assert f"{reared.greatest_tip_deg:.0f}" == "78" and f"{reared.range_m:.1f}" == "17.4"
    for nose in range(13):
        dived = engine.fly(replace(PAGE, nose_deg=float(nose), spin_hz=0.0))
        assert dived.moments[-1].pitch_deg < dived.moments[0].pitch_deg


@pytest.mark.parametrize(
    ("path", "nose"), [(0.0, 15.0), (6.0, 14.0), (6.0, 15.0), (12.0, 14.0), (12.0, 15.0), (20.0, 14.0), (20.0, 15.0)]
)
def test_at_11_m_s_it_rears_up_past_upside_down_where_its_pitch_jumps(path: float, nose: float):
    moments = engine.fly(engine.Throw(11.0, path, nose, 0.0, 0.0)).moments
    steps = [(b.pitch_deg - a.pitch_deg + 180) % 360 - 180 for a, b in pairwise(moments)]
    # The page's sentence sums the steps: up all the way, though the last pitch stands below the first.
    assert sum(steps) > 160 and min(steps) > -0.5
    assert moments[-1].pitch_deg < moments[0].pitch_deg


def test_the_page_s_throw_leaves_the_wind_tunnel_s_angles_0_7_seconds_before_the_ground():
    beyond = next(m for m in SHOWN.moments if m.angle_deg > engine.FORCE_DEG[-1])
    assert f"{SHOWN.time_s - beyond.t_s:.1f}" == "0.7" and f"{SHOWN.range_m - beyond.x_m:.1f}" == "2.8"
    assert all(m.angle_deg > engine.FORCE_DEG[-1] for m in SHOWN.moments if m.t_s >= beyond.t_s)


def test_a_clearly_tilted_disc_flies_towards_its_lower_side():
    for bank in (-30.0, -20.0, -10.0):
        assert engine.fly(replace(PAGE, bank_deg=bank)).side_m < -2
        assert engine.fly(replace(PAGE, bank_deg=-bank)).side_m > 2


def test_the_air_presses_the_nose_down_below_nine_degrees_and_lifts_it_above():
    assert engine._air(9.0)[2] == 0
    assert all(engine._air(float(a))[2] < 0 for a in range(-10, 9))
    assert all(engine._air(float(a))[2] > 0 for a in range(10, 31))


def test_at_five_degrees_the_lift_is_three_times_the_drag():
    lift, drag, _moment = engine._air(5.0)
    assert (lift, drag) == pytest.approx((0.45, 0.15), abs=1e-12)


def test_twice_the_speed_gives_four_times_the_push():
    assert engine._push_n(20.0) == pytest.approx(4 * engine._push_n(10.0))


def test_at_10_4_metres_a_second_the_lift_carries_the_weight():
    assert f"{F.level_m_s:.1f}" == "10.4" and f"{F.level_m_s * 3.6:.0f}" == "38"
    assert engine._push_n(F.level_m_s) * 0.45 == pytest.approx(engine.MASS_KG * engine.G_M_S2)
    # Thrown faster and level, the disc climbs at first.
    assert engine.fly(replace(PAGE, path_deg=0.0)).top_m > engine.HAND_M


def test_beyond_the_wind_tunnel_the_air_ends_at_a_plate_square_to_the_wind():
    for end in (-10.0, 30.0):
        beyond = engine._air(end + math.copysign(1e-9, end))
        assert beyond == pytest.approx(engine._air(end), abs=1e-6)
    for square in (-90.0, 90.0):
        assert engine._air(square) == pytest.approx((0, engine.PLATE, 0), abs=1e-12)


def test_the_source_s_simulated_throw_comes_out_alike_but_for_its_end():
    throw = engine.fly(replace(PAGE, spin_hz=50 / (2 * math.pi)))
    assert throw.range_m == pytest.approx(25, rel=0.03) and throw.top_m == pytest.approx(2.55, rel=0.02)
    assert throw.time_s == pytest.approx(3.5, rel=0.02)
    assert f"{throw.range_m:.1f}" == "25.6" and f"{throw.top_m:.2f}" == "2.58"
    # Hummel's ends under 4 m/s.
    assert _speed_at_the_end(throw) == pytest.approx(4.8, abs=0.1)


def test_with_the_smaller_damping_the_unspun_disc_turns_over_and_lands_on_its_back_after_9_metres(
    monkeypatch: pytest.MonkeyPatch,
):
    # Hummel's table 3-2, the short flights.
    monkeypatch.setattr(engine, "PITCH_DAMPING", -0.005)
    monkeypatch.setattr(engine, "ROLL_DAMPING", -0.0055)
    over = engine.fly(replace(PAGE, spin_hz=0.0))
    assert f"{over.range_m:.0f}" == "9" and abs(over.moments[-1].pitch_deg) > 90
    # The spinning disc hardly minds.
    assert engine.fly(PAGE).range_m == pytest.approx(F.range_m, rel=0.01)


def test_without_air_it_flies_the_parabola_and_keeps_its_stand():
    assert STONE.greatest_tip_deg == pytest.approx(0, abs=1e-5)
    way = math.radians(PAGE.path_deg)
    assert f"{14 * math.cos(way):.2f}" == "13.92" and f"{14 * math.sin(way):.2f}" == "1.46"
    assert f"{STONE.time_s:.3f}" == "0.625"


def test_every_throw_within_the_bounds_lands_before_the_time_is_up():
    for speed in engine.SPEED_M_S:
        for path in engine.PATH_DEG:
            for nose in engine.NOSE_DEG:
                for spin in (0.0, 1.0, 3.0, 15.0):
                    flight = engine.fly(engine.Throw(speed, path, nose, 0.0, spin))
                    assert flight.time_s < engine.LONGEST_S and flight.moments[-1].y_m == pytest.approx(0, abs=1e-9)


@pytest.mark.parametrize(
    ("wrong", "words"),
    [
        ({"speed_m_s": 7.9}, "8 to 20 m/s"),
        ({"speed_m_s": math.nan}, "8 to 20 m/s"),
        ({"path_deg": 21.0}, "0 to 20 degrees"),
        ({"nose_deg": -1.0}, "0 to 15 degrees"),
        ({"bank_deg": 31.0}, "up to 30 degrees"),
        ({"spin_hz": 15.1}, "0 to 15 times"),
    ],
)
def test_a_throw_out_of_bounds_is_refused(wrong: dict[str, float], words: str):
    with pytest.raises(ValueError, match=words):
        engine.Throw(**wrong)


def test_the_checks_hold_and_their_steps_state_what_they_reckon():
    for case in checks.CASES:
        assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance), case.key
    values = {case.key: case.expected() for case in checks.CASES}
    assert f"{checks._moment_n_m():.5f}" == "-0.00617"
    assert f"{values['roll']:.2f}" == "3.01" and f"{math.radians(values['roll']):.4f}" == "0.0525"
    assert f"{values['nose']:.0f}" == "-290" and f"{math.radians(values['nose']):.2f}" == "-5.06"
    assert f"{values['stone']:.2f}" == "8.71"
