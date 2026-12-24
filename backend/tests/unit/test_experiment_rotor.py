"""The field that turns (``rotating_field.py``): every figure its page states, the field
against its closed form, the torque's halves, the speeds at which the wheel settles against the
quadratic worked by hand, the run against small Euler steps, the wires swapped on the run, the
sliders' ends, the refusals and the checks."""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks import rotor as checks
from staunlabor.domain.experiments import rotating_field as rotor
from staunlabor.domain.experiments.rotating_field import REST, Setup, State, advance, torque
from staunlabor.domain.experiments.rotating_field import figures as rotor_figures

pytestmark = pytest.mark.unit

PAGE = Setup()
#: Wikipedia (German), "Drehstrom-Asynchronmaschine": the slip of real motors in use, per cent.
REAL_SLIP = (1, 8)
#: Wikipedia, "Induction motor", of the American standard's common design B: the torque on the standing wheel,
#: per cent of the rated torque.
LOCKED_ROTOR = (75, 275)


def strength(s: Setup, cycles: float) -> float:
    f = rotor.field(s, cycles)
    return math.hypot(f.x, f.y)


def heading(s: Setup, cycles: float) -> float:
    """Where the field points, in turns from coil 1 towards coil 2."""
    f = rotor.field(s, cycles)
    return math.atan2(f.y, f.x) / (2 * math.pi) % 1


def test_three_coils_make_a_field_of_one_and_a_half_that_turns_evenly():
    for i in range(48):
        c = i / 48
        assert strength(PAGE, c) == pytest.approx(1.5, abs=1e-12)
        assert math.cos(2 * math.pi * (heading(PAGE, c) - c)) == pytest.approx(1, abs=1e-12)
        # Three wires suffice: what flows in through one comes back through the others.
        assert sum(rotor.currents(PAGE, c)) == pytest.approx(0, abs=1e-12)


def test_two_coils_a_quarter_cycle_apart_turn_a_field_of_one_and_their_currents_need_a_way_back():
    two = Setup(phases=2)
    for i in range(24):
        c = i / 24
        assert strength(two, c) == pytest.approx(1, abs=1e-12)
        assert math.cos(2 * math.pi * (heading(two, c) - c)) == pytest.approx(1, abs=1e-12)
    assert max(abs(sum(rotor.currents(two, i / 24))) for i in range(24)) > 1.4


def test_two_wires_swapped_turn_the_field_the_other_way():
    for phases in (2, 3):
        back = Setup(phases=phases, swapped=True)
        for c in (0.0, 0.1, 0.4, 0.9):
            assert math.cos(2 * math.pi * (heading(back, c) + c)) == pytest.approx(1, abs=1e-12)
    # Three wires: the second and the third coil have changed their currents.
    a, b, c3 = rotor.currents(PAGE, 0.1)
    assert rotor.currents(Setup(swapped=True), 0.1) == pytest.approx((a, c3, b), abs=1e-12)


def test_one_coil_only_swings_and_is_two_halves_that_turn_against_each_other():
    one = Setup(phases=1)
    assert rotor.halves(one) == (0.5, 0.5)
    for i in range(24):
        c = i / 24
        f = rotor.field(one, c)
        assert f.y == 0
        ahead, against = rotor.halves(one)
        assert f.x == pytest.approx((ahead + against) * math.cos(2 * math.pi * c), abs=1e-12)
    assert strength(one, 0.25) == pytest.approx(0, abs=1e-12)
    # The halves of the other arrangements add up to theirs.
    assert rotor.halves(PAGE) == (1.5, 0.0) and rotor.halves(Setup(phases=2)) == (1.0, 0.0)


def test_the_field_turns_3000_times_a_minute_and_half_as_often_with_twice_the_poles():
    assert [rotor.synchronous_rpm(50, p) for p in (1, 2, 3)] == [3000, 1500, 1000]
    assert rotor.synchronous_rpm(60, 1) == 3600
    assert rotor.SYNC_RPM == 3000
    # The Rostock motor: 1450 of 1500, a slip of 3.3 %.
    assert f"{100 * (1500 - 1450) / 1500:.1f}" == "3.3"
    assert f"{10_000 / (2 * math.pi * 1450 / 60):.1f}" == "65.9"
    assert PAGE.breakdown_nm == 2 * 65.9


def test_the_page_s_motor_runs_a_little_slower_than_its_field():
    assert (PAGE.phases, PAGE.swapped, PAGE.load_nm) == (3, False, 10.0)
    assert (PAGE.breakdown_nm, PAGE.breakdown_slip) == (131.8, 0.124)
    f = rotor_figures(PAGE)
    assert f.run_rpm is not None and f"{f.run_rpm:.0f}" == "2986"
    assert f.slip is not None and f"{100 * f.slip:.1f}" == "0.5"
    assert f.run_up_s is not None and f"{f.run_up_s:.2f}" == "0.33"
    # That is to 95 % of the speed it settles at.
    assert rotor.ARRIVED == 0.95
    assert advance(PAGE, REST, f.run_up_s).rpm == pytest.approx(0.95 * f.run_rpm, rel=2e-3)
    # Slowed down 25 times the field goes round twice a second, the run-up takes some 8 s.
    assert rotor.SYNC_RPM / 60 / 25 == 2 and 8 < 25 * f.run_up_s < 9
    # In the slowed picture the wheel falls behind by a full turn in some 100 s, at the rated load in 15.
    assert 1 / (2 * f.slip) == pytest.approx(106, abs=1)
    rated = rotor_figures(Setup(load_nm=65.9))
    assert rated.slip is not None and f"{1 / (2 * rated.slip):.0f}" == "15"


def test_it_carries_four_times_what_it_can_start_with():
    f = rotor_figures(PAGE)
    assert f"{f.start_nm:.0f}" == "32" and f"{f.most_nm:.0f}" == "132"
    assert 4 < f.most_nm / f.start_nm < 4.2
    # About half the rated load; real cage motors pull harder from rest.
    assert f"{100 * f.start_nm / 65.9:.0f}" == "49" and LOCKED_ROTOR[0] > 49
    for load, starts, carries in ((32, True, True), (33, False, True), (131, False, True), (132, False, False)):
        g = rotor_figures(Setup(load_nm=load))
        assert (g.starts, g.carries) == (starts, carries)
    rated = rotor_figures(Setup(load_nm=65.9))
    assert rated.run_rpm is not None and f"{rated.run_rpm:.0f}" == "2900"
    assert rated.slip is not None and f"{100 * rated.slip:.1f}" == "3.3"
    assert REAL_SLIP[0] < 100 * rated.slip < REAL_SLIP[1]
    assert rated.power_w is not None and f"{rated.power_w / 1000:.0f}" == "20"


def test_two_coils_pull_four_ninths_and_one_needs_a_push():
    two, one = rotor_figures(Setup(phases=2)), rotor_figures(Setup(phases=1))
    assert two.most_nm / rotor_figures(PAGE).most_nm == pytest.approx(4 / 9)
    assert f"{two.start_nm:.0f}" == "14" and f"{two.most_nm:.0f}" == "59" and two.starts
    assert one.start_nm == 0 and not one.starts and one.carries
    assert f"{one.most_nm:.1f}" == "12.7"
    assert one.run_rpm is not None and f"{one.run_rpm:.0f}" == "2810"
    # It stands without a push, and follows one that is strong enough, either way.
    free = Setup(phases=1, load_nm=0.0)
    assert advance(free, REST, 2).rpm == 0
    for way in (1, -1):
        assert advance(free, State(0, 0, way * 1000.0), 5).rpm == pytest.approx(way * 2977, abs=1)
        # Under the page's load one push of 1000 turns a minute does not do, three do.
        assert advance(Setup(phases=1), State(0, 0, way * 1000.0), 5).rpm == 0
        assert advance(Setup(phases=1), State(0, 0, way * 3000.0), 5).rpm == pytest.approx(way * 2810, abs=1)


def test_more_breakdown_slip_starts_harder_and_lags_more():
    f = rotor_figures(Setup(breakdown_slip=0.4, load_nm=65.9))
    assert f"{f.start_nm:.0f}" == "91" and f.starts
    assert f.slip is not None and f"{100 * f.slip:.0f}" == "11"
    assert f.most_nm == pytest.approx(131.8)


def test_the_wheel_settles_where_the_quadratic_by_hand_says():
    for load, most, slip in itertools.product((0.0, 10.0, 55.0), (60.0, 131.8, 200.0), (0.04, 0.124, 0.6)):
        f = rotor_figures(Setup(3, False, load, most, slip))
        r = most / load if load else math.inf
        want = slip * (r - math.sqrt(r * r - 1)) if load else 0.0
        assert f.slip == pytest.approx(want, abs=1e-9)
        assert f.run_rpm is not None and torque(Setup(3, False, load, most, slip), f.run_rpm) == pytest.approx(
            load, abs=1e-6
        )
        assert f.most_nm == pytest.approx(most)


def test_a_single_coil_s_strongest_pull_is_found():
    for slip in (0.04, 0.124, 0.6):
        s = Setup(phases=1, load_nm=0.0, breakdown_slip=slip)
        best = max(torque(s, 3000 * i / 20_000) for i in range(20_001))
        assert rotor_figures(s).most_nm == pytest.approx(best, rel=1e-6)


def test_the_torque_is_the_same_the_other_way_round():
    for phases, rpm in itertools.product((1, 2, 3), (-3000.0, -700.0, 0.0, 1200.0, 2900.0)):
        ahead, back = Setup(phases=phases), Setup(phases=phases, swapped=True)
        assert torque(back, -rpm) == pytest.approx(-torque(ahead, rpm), abs=1e-12)
    # A wheel driven past the field is held back: the motor has become a generator.
    assert torque(PAGE, 3100) < 0


def test_the_run_is_the_same_as_small_euler_steps_of_the_same_balance():
    for s, seconds in ((PAGE, 0.3), (Setup(load_nm=32), 1.5), (Setup(2, False, 5.0, 200.0, 0.3), 0.2)):
        omega, h = 0.0, 1e-5
        for _ in range(round(seconds / h)):
            slip = 1 - omega / (100 * math.pi)
            share = 1 if s.phases == 3 else 4 / 9
            pull = 2 * share * s.breakdown_nm / (slip / s.breakdown_slip + s.breakdown_slip / slip)
            omega += h * (pull - s.load_nm) / 0.05
        assert advance(s, REST, seconds).rpm == pytest.approx(omega * 30 / math.pi, rel=2e-3)


def test_swapping_two_wires_brakes_the_running_wheel_and_turns_it_back():
    y = advance(PAGE, REST, 2)
    assert y.rpm == pytest.approx(2986, abs=1)
    back = Setup(swapped=True)
    speeds = [y.rpm]
    for _ in range(400):
        y = advance(back, y, 0.005)
        speeds.append(y.rpm)
    assert all(b <= a + 1e-9 for a, b in itertools.pairwise(speeds))
    assert speeds[-1] == pytest.approx(-2986, abs=1)
    # Too heavy a load to start with: it is braked to a stop, and stands.
    heavy = advance(Setup(swapped=True, load_nm=60.0), State(0, 0, 2900.0), 3)
    assert heavy.rpm == 0


def test_too_heavy_a_load_pulls_the_running_wheel_to_a_stop():
    y = advance(Setup(load_nm=140.0), State(0, 0, 2986.0), 5)
    assert y.rpm == 0
    # Overloaded once, it does not start again under the rated load it carried before.
    assert advance(Setup(load_nm=65.9), y, 5).rpm == 0


def test_time_and_turns_are_counted():
    y = advance(PAGE, REST, 1.0)
    assert y.cycles == pytest.approx(50, abs=1e-9)
    z = advance(PAGE, y, 1.0)
    assert z.turns - y.turns == pytest.approx(2986 / 60, abs=0.01)
    # In parts it is the same run.
    parts = REST
    for _ in range(10):
        parts = advance(PAGE, parts, 0.1)
    assert parts.rpm == pytest.approx(y.rpm, abs=1e-6)
    assert advance(PAGE, y, 0) == y


def test_the_step_is_fine_enough(monkeypatch: pytest.MonkeyPatch):
    steep = Setup(3, False, 0.0, 200.0, 0.04)
    coarse = [advance(s, REST, 0.2).rpm for s in (PAGE, steep)]
    monkeypatch.setattr(rotor, "STEP_S", 1e-4)
    for a, s in zip(coarse, (PAGE, steep), strict=True):
        assert advance(s, REST, 0.2).rpm == pytest.approx(a, abs=0.05)


def test_at_every_setting_figures_and_run_agree():
    for phases, load, most, slip in itertools.product(
        (1, 2, 3), (0.0, 10.0, 60.0, 150.0), (60.0, 200.0), (0.04, 0.124, 0.6)
    ):
        s = Setup(phases, False, load, most, slip)
        f = rotor_figures(s)
        assert 0 <= f.start_nm <= f.most_nm
        assert (f.run_rpm is None) == (not f.carries)
        end = advance(s, REST, 6).rpm
        if f.starts:
            assert f.run_rpm is not None and end == pytest.approx(f.run_rpm, rel=0.01), s
            assert f.run_up_s is not None
        else:
            assert end == 0 and f.run_up_s is None, s


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"phases": 4}, "coils carry a current"),
        ({"phases": True}, "coils carry a current"),
        ({"load_nm": -1.0}, "the load is"),
        ({"load_nm": math.nan}, "the load is"),
        ({"breakdown_nm": 201.0}, "the breakdown torque is"),
        ({"breakdown_slip": 0.0}, "the breakdown slip is"),
        ({"breakdown_slip": 0.7}, "the breakdown slip is"),
    ],
)
def test_the_engine_refuses_what_no_motor_here_can_be(change: dict[str, float], words: str):
    with pytest.raises(ValueError, match=words):
        Setup(**change)  # type: ignore[arg-type]


def test_the_engine_refuses_times_speeds_and_windings_it_cannot_reckon():
    for seconds in (-1.0, 20.1, math.nan):
        with pytest.raises(ValueError, match="a run is"):
            advance(PAGE, REST, seconds)
    with pytest.raises(ValueError, match="the speed is"):
        torque(PAGE, math.inf)
    with pytest.raises(ValueError, match="the time in cycles"):
        rotor.field(PAGE, math.nan)
    for frequency in (0.0, 1001.0, math.nan):
        with pytest.raises(ValueError, match="the frequency is"):
            rotor.synchronous_rpm(frequency, 1)
    for pairs in (0, 1.5, True, 51):
        with pytest.raises(ValueError, match="pairs of poles"):
            rotor.synchronous_rpm(50, pairs)  # type: ignore[arg-type]


def test_the_six_checks_hold_and_say_what_their_words_say():
    found = {r.key: r for r in results("rotor")}
    assert list(found) == ["field", "rated", "start", "curve", "one", "run_up"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found.values()] == [False, False, False, False, True, True]
    assert f"{found['rated'].measured:.2f}" == "3.32"
    assert f"{found['start'].measured:.2f}" == "32.19"
    assert f"{found['curve'].measured:.1f}" == "146.1"
    # Darmstadt rounded its breakdown torque up to 183 Nm.
    assert f"{2 * 183 / 2.5:.1f}" == "146.4"
    assert f"{found['one'].expected:.2f}" == "12.72" and f"{found['one'].measured:.2f}" == "12.72"
    assert f"{131.8 / 9:.2f}" == "14.64"
    assert f"{found['run_up'].expected:.3f}" == "0.262" and f"{found['run_up'].measured:.3f}" == "0.262"
    assert len(checks.CASES) == 6
