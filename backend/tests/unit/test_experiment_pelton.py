"""The Pelton wheel's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: Bieudron's jet, 191 m/s and 5.1 m³ a second; the wheel at
a quarter, half and three quarters of its speed; the usual bucket's 98.3 %, the flat board's half; the push that falls as
the wheel speeds up; the energy's account; the water that drops out with no speed; what a wheel does without a load and
how wide it has to be; the plant's own figures; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import pelton_wheel as engine

pytestmark = pytest.mark.unit

PAGE = engine.Wheel()
HALF = replace(PAGE, speed_pct=50.0)
ROUND = replace(PAGE, turn_deg=180.0)


def test_one_of_bieudron_s_jets_comes_at_689_km_h_with_94_mw():
    f = engine.figures(PAGE)
    assert (PAGE.speed_pct, PAGE.turn_deg, PAGE.kept_pct) == (25.0, 165.0, 100.0)
    assert (PAGE.head_m, PAGE.jet_mm) == (1869.0, 184.7)
    assert f"{f.jet_m_s:.0f}" == "191" and f"{f.jet_m_s * 3.6:.0f}" == "689"
    assert f"{f.flow_m3_s:.1f}" == "5.1" and f"{f.jet_w / 1e6:.0f}" == "94"
    # What the head gives each kilogram, by another way.
    assert f.jet_w == pytest.approx(1000 * f.flow_m3_s * 9.80665 * 1869, rel=1e-12)


def test_at_a_quarter_of_the_speed_the_page_s_wheel_gets_74_percent():
    f = engine.figures(PAGE)
    assert f"{f.bucket_m_s:.0f}" == "48" and f"{f.force_n / 1000:.0f}" == "1448"
    assert f"{f.force_n / 9.80665 / 1000:.0f}" == "148"
    assert f"{f.power_w / 1e6:.0f}" == "69" and f"{100 * f.caught:.0f}" == "74" and f"{100 * f.left:.0f}" == "26"
    assert f"{f.leaves_m_s:.0f}" == "98" and f.along_m_s < 0


def test_at_half_the_speed_the_usual_bucket_leaves_1_7_percent_and_a_full_turn_nothing():
    f = engine.figures(HALF)
    assert f"{100 * f.caught:.1f}" == "98.3" and f"{100 * f.left:.1f}" == "1.7"
    assert f"{f.leaves_m_s:.0f}" == "25" and f.across_m_s > 7 * f.along_m_s > 0
    whole = engine.figures(replace(ROUND, speed_pct=50.0))
    assert whole.caught == pytest.approx(1.0, abs=1e-15) and whole.leaves_m_s == pytest.approx(0.0, abs=1e-12)


@pytest.mark.parametrize("speed", [25.0, 75.0])
def test_a_quarter_and_three_quarters_leave_the_water_half_its_speed_and_a_quarter_of_its_energy(speed: float):
    f = engine.figures(replace(ROUND, speed_pct=speed))
    assert f.leaves_m_s == pytest.approx(f.jet_m_s / 2, rel=1e-12)
    assert f.left == pytest.approx(0.25, rel=1e-12) and f.caught == pytest.approx(0.75, rel=1e-12)
    assert (f.along_m_s < 0) == (speed < 50)


def test_half_the_speed_is_best_for_every_bucket_with_and_without_friction():
    for turn in (90.0, 120.0, 165.0, 180.0):
        for kept in (70.0, 90.0, 100.0):
            wheel = engine.Wheel(turn_deg=turn, kept_pct=kept)
            shares = [engine.figures(replace(wheel, speed_pct=float(p))).caught for p in range(101)]
            assert max(range(101), key=shares.__getitem__) == 50
            assert engine.figures(wheel).best == pytest.approx(shares[50], rel=1e-15)
    # A flat board that only turns the water aside: half at the most, with friction too.
    for kept in (70.0, 100.0):
        assert engine.figures(replace(HALF, turn_deg=90.0, kept_pct=kept)).caught == pytest.approx(0.5, rel=1e-12)


def test_the_push_is_greatest_on_a_standing_wheel_and_falls_straight_to_naught():
    stands = engine.figures(replace(PAGE, speed_pct=0.0))
    assert f"{stands.force_n / 1000:.0f}" == "1931" and stands.power_w == 0.0 and stands.caught == 0.0
    assert stands.free_ratio is None
    for p in range(0, 101, 10):
        f = engine.figures(replace(PAGE, speed_pct=float(p)))
        assert f.force_n == pytest.approx(stands.force_n * (1 - p / 100), rel=1e-12, abs=1e-6)
    keeps_up = engine.figures(replace(PAGE, speed_pct=100.0))
    assert keeps_up.force_n == 0.0 and keeps_up.power_w == 0.0
    assert keeps_up.left == pytest.approx(1.0, rel=1e-12)


def test_what_the_jet_brings_is_caught_taken_along_or_rubbed_away():
    for speed in (0.0, 13.0, 46.0, 50.0, 88.0, 100.0):
        for turn in (90.0, 140.0, 165.0, 180.0):
            for kept in (70.0, 90.0, 100.0):
                f = engine.figures(engine.Wheel(speed, turn, kept))
                assert f.caught + f.left + f.rubbed == pytest.approx(1.0, rel=1e-12)
                assert f.power_w == pytest.approx(f.caught * f.jet_w, rel=1e-12, abs=1e-6)
                # The push is the momentum along the jet the water has lost.
                lost = 1000 * f.flow_m3_s * (f.jet_m_s - f.along_m_s)
                assert f.force_n == pytest.approx(lost, rel=1e-12, abs=1e-6)
    # The page's example: a bucket that keeps 90 % of the speed.
    f = engine.figures(replace(HALF, kept_pct=90.0))
    assert [f"{100 * v:.1f}" for v in (f.caught, f.left, f.rubbed)] == ["93.5", "1.8", "4.7"]


def test_the_head_changes_the_speeds_and_not_the_share():
    low = engine.figures(replace(PAGE, head_m=100.0))
    assert f"{low.jet_m_s:.0f}" == "44" and low.caught == engine.figures(PAGE).caught


def test_without_a_load_the_wheel_runs_as_fast_as_the_jet_twice_the_best_speed():
    assert engine.figures(HALF).free_ratio == 2.0
    assert f"{engine.figures(replace(PAGE, speed_pct=engine.PRACTICE_PCT)).free_ratio:.1f}" == "2.2"
    # ABB's runaway speed over the rated one.
    assert f"{800 / engine.GRID_RPM:.1f}" == "1.9"


def test_at_428_6_turns_a_minute_the_jet_has_to_meet_a_circle_of_3_9_m():
    assert engine.PRACTICE_PCT == 46.0 and engine.GRID_RPM == 428.6
    f = engine.figures(replace(PAGE, speed_pct=46.0))
    assert f"{f.circle_m:.1f}" == "3.9" and f.circle_m < 4.65
    assert math.pi * f.circle_m * 428.6 / 60 == pytest.approx(f.bucket_m_s, rel=1e-12)
    # So near to half it hardly costs anything.
    assert f"{100 * f.caught:.1f}" == "97.7"


def test_the_plant_s_423_mw_are_92_percent_of_what_25_m3_a_second_bring():
    assert f"{100 * 423e6 / (1000 * 25 * 9.80665 * 1869):.0f}" == "92"


def test_it_refuses_what_the_page_cannot_set():
    for change, words in (
        ({"speed_pct": 101.0}, "0 to 100"),
        ({"speed_pct": math.nan}, "0 to 100"),
        ({"turn_deg": 89.0}, "90 to 180"),
        ({"kept_pct": 69.0}, "70 to 100"),
        ({"head_m": 1901.0}, "50 to 1900"),
        ({"jet_mm": 19.0}, "20 to 200"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(PAGE, **change)


def test_the_six_checks_hold_and_say_what_their_words_say():
    found = {r.key: r for r in results("pelton")}
    assert list(found) == ["quarter", "usual", "jet", "brings", "free", "board"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.key for r in found.values() if r.derived] == ["board"]
    assert found["quarter"].expected == 0.75 and found["board"].expected == 0.5
    assert f"{100 * found['usual'].expected:.1f}" == "98.3"
    assert f"{found['jet'].measured:.2f}" == "191.46"
    assert f"{found['brings'].measured / 1e6:.1f}" == "91.6"
    assert f"{found['brings'].setting['jet_mm']:.1f}" == "182.3"
    assert f"{found['free'].expected:.2f}" == "1.87" and f"{found['free'].measured:.2f}" == "2.17"
    assert f"{100 * found['free'].deviation:.0f}" == "16"
