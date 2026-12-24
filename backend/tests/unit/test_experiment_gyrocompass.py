"""The compass without a magnet (``gyro_compass.py``): every figure its page states, the swing against
the closed form and against small Euler steps, the axle's rest against the turn's parts, the pole, the travel
that takes north away, the refusals and the checks."""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import gyrocompass as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import gyro_compass as engine
from staunlabor.domain.experiments.gyro_compass import Setup, State, advance, begin, figures

pytestmark = pytest.mark.unit

PAGE = Setup()
KNOT_KMH = 1.852
SHIP_KMH = 20 * KNOT_KMH
PLANE_KMH = 900.0
#: Chalmers (1920), of the Anschütz compass of 1910: its undamped swing at the equator, minutes, how many
#: times the bare wheel's that is, and the hours within which its damped swing from nearly 45 degrees was gone.
REAL_SWING_MIN = 61
REAL_TIMES = 334
REAL_REST_H = 3


def rest(**change: float) -> float:
    found = figures(Setup(**change)).rest_deg  # type: ignore[arg-type]
    assert found is not None
    return found


def period(**change: float) -> float:
    found = figures(Setup(**change)).period_s  # type: ignore[arg-type]
    assert found is not None
    return found


def test_the_ground_turns_fifteen_degrees_an_hour_two_thirds_of_it_along_the_ground_at_47():
    whole = figures(Setup(latitude_deg=0.0)).north_deg_h
    assert f"{whole:.0f}" == "15"
    f = figures(PAGE)
    assert f"{f.north_deg_h:.1f}" == "10.3" and f.west_deg_h == 0 and f.turn_deg_h == f.north_deg_h
    assert f"{whole * math.sin(math.radians(47)):.1f}" == "11.0"


def test_the_pull_is_that_of_fourteen_grams_on_a_centimetre():
    assert f"{engine.WHEEL_KG:.1f}" == "4.5" and f"{engine.WHEEL_KG:.2f}" == "4.54"
    assert f"{100 * engine.WHEEL_M:.0f}" == "15" and f"{engine.WHEEL_M / 2:.4f}" == "0.0762"
    moment = figures(PAGE).moment_nm
    assert f"{1000 * moment:.1f}" == "1.4"
    assert f"{1000 * moment / 9.80665 / 0.01:.0f}" == "14"


def test_a_swing_takes_longer_towards_the_pole_and_does_not_ask_for_the_wheel():
    assert f"{period(latitude_deg=0.0):.1f}" == "11.4"
    assert f"{period():.1f}" == "13.8"
    assert f"{period(latitude_deg=80.0):.0f}" == "27"
    assert f"{period(latitude_deg=89.0):.0f}" == "86"
    # Four times the spin, half the time.
    assert period(spin_rpm=5_000.0) == pytest.approx(2 * period())
    # The same from the moment and the inertia of a disc twice as heavy or as wide: both cancel.
    for mass, width in ((1.0, 0.1), (2.0, 0.1), (2.0, 0.2)):
        about = mass * (width / 2) ** 2 / 2
        pull = about * engine.spin_rad_s(PAGE) * engine.turn_parts(PAGE)[0]
        assert 2 * math.pi * math.sqrt(about / 2 / pull) == pytest.approx(period())


def test_the_term_left_out_is_a_hundred_millionth_of_the_pull():
    # Wikipedia's second term, I2·Ω²·cos²λ, against I1·ω·Ω·cos λ, with I2 = I1/2.
    share = engine.ACROSS * engine.EARTH_RAD_S * math.cos(math.radians(47)) / engine.spin_rad_s(PAGE)
    assert 1e-9 < share < 2e-8


def test_let_go_in_the_east_it_passes_north_and_is_calm_after_45_seconds():
    f = figures(PAGE)
    assert f.rest_deg == 0 and f.settled_s is not None and f.settled_s == pytest.approx(44.5)
    y, seen = begin(PAGE), []
    for _ in range(1200):
        y = advance(PAGE, y, 0.05)
        seen.append(y.heading_deg)
    assert min(seen) < -30
    after = round(f.settled_s / 0.05)
    assert abs(seen[after - 2]) > 1 and all(abs(a) <= 1 for a in seen[after:])
    # The preview's moment, 2 s after letting go: on its way.
    assert 60 < advance(PAGE, begin(PAGE), 2.0).heading_deg < 75


def test_the_loop_agrees_with_small_euler_steps_and_keeps_its_energy_without_damping():
    s = Setup(latitude_deg=30.0, damping_per_s=0.3, start_deg=-120.0, speed_kmh=700.0, course_deg=40.0)
    pull, goal = engine.stiffness(s), math.radians(rest(latitude_deg=30.0, speed_kmh=700.0, course_deg=40.0))
    angle, rate, h = math.radians(-120.0), 0.0, 1e-4
    for _ in range(100_000):
        rate += h * (-pull * math.sin(angle - goal) - 0.3 * rate)
        angle += h * rate
    assert advance(s, begin(s), 10.0).heading_deg == pytest.approx(math.degrees(angle), abs=0.02)
    free = Setup(damping_per_s=0.0)
    y = advance(free, begin(free), 1000.0)
    energy = math.radians(y.rate_deg_s) ** 2 / 2 - engine.stiffness(free) * math.cos(math.radians(y.heading_deg))
    assert energy == pytest.approx(0, abs=1e-5)


def test_a_path_is_the_run_sampled():
    course = engine.path(PAGE, begin(PAGE), 12.0, 6)
    assert len(course) == 7 and course[0] == 90
    assert course[-1] == pytest.approx(advance(PAGE, begin(PAGE), 12.0).heading_deg)


def test_a_ship_is_off_by_a_degree_or_two_and_an_airliner_by_38():
    assert f"{SHIP_KMH:.0f}" == "37" and pytest.approx(37.04) == SHIP_KMH
    assert f"{-rest(latitude_deg=0.0, speed_kmh=SHIP_KMH):.1f}" == "1.3"
    assert f"{-rest(speed_kmh=SHIP_KMH):.1f}" == "1.9"
    assert f"{-rest(speed_kmh=PLANE_KMH):.0f}" == "38"
    # Going south it is as far off to the east; going east or west not at all.
    assert rest(speed_kmh=PLANE_KMH, course_deg=180.0) == pytest.approx(-rest(speed_kmh=PLANE_KMH))
    for course in (90.0, 270.0):
        assert rest(speed_kmh=PLANE_KMH, course_deg=course) == pytest.approx(0, abs=1e-9)
    # Christou's formula, with the ground's speed.
    v, c = PLANE_KMH / 3.6, math.radians(35)
    ground = engine.EARTH_RAD_S * engine.EARTH_M * math.cos(math.radians(47))
    by_hand = math.degrees(math.atan(v * math.cos(c) / (ground + v * math.sin(c))))
    assert -rest(speed_kmh=PLANE_KMH, course_deg=35.0) == pytest.approx(by_hand)


def test_flying_west_with_the_ground_takes_north_away_and_faster_turns_it_round():
    ground = 3.6 * engine.EARTH_RAD_S * engine.EARTH_M * math.cos(math.radians(47))
    assert f"{ground:.0f}" == "1141"
    level = figures(Setup(speed_kmh=ground, course_deg=270.0))
    assert level.turn_deg_h < 1e-9
    assert abs(rest(speed_kmh=1100.0, course_deg=270.0)) < 1e-6
    assert abs(rest(speed_kmh=1200.0, course_deg=270.0)) == pytest.approx(180)


def test_at_the_pole_nothing_directs_it_but_travel():
    pole = figures(Setup(latitude_deg=90.0))
    assert pole.rest_deg is None and pole.period_s is None and pole.settled_s is None
    assert pole.moment_nm == pytest.approx(0, abs=1e-15)
    assert advance(Setup(latitude_deg=90.0), State(20.0, 0.0), 60.0).heading_deg == pytest.approx(20)
    assert figures(Setup(latitude_deg=90.0, speed_kmh=500.0)).rest_deg is not None


def test_undamped_it_never_rests_and_strongly_damped_it_creeps_in():
    assert figures(Setup(damping_per_s=0.0)).settled_s is None
    s = Setup(damping_per_s=1.0)
    assert min(engine.path(s, begin(s), 60.0, 600)) > -0.01
    assert figures(Setup(start_deg=0.0)).settled_s == 0
    # Let go exactly against its rest it stays there: a balance, not a rest.
    against = Setup(latitude_deg=90.0, speed_kmh=500.0, start_deg=90.0)
    assert figures(against).settled_s is None


def test_a_settling_never_leaves_the_degree_again():
    for s in (
        Setup(latitude_deg=80.0, spin_rpm=1_000.0),
        Setup(latitude_deg=89.0),
        Setup(damping_per_s=0.05, start_deg=175.0),
        Setup(speed_kmh=2_000.0, course_deg=265.0, start_deg=-90.0),
    ):
        f = figures(s)
        assert f.settled_s is not None and f.rest_deg is not None
        y = advance(s, begin(s), f.settled_s + 1e-6)
        for _ in range(400):
            assert abs(engine.off(y.heading_deg - f.rest_deg)) <= 1.001, s
            y = advance(s, y, 0.5)


def test_a_real_compass_is_hundreds_of_times_slower():
    assert REAL_SWING_MIN * 60 / period(latitude_deg=0.0) == pytest.approx(REAL_TIMES, rel=0.05)
    settled = figures(PAGE).settled_s
    assert settled is not None and 200 * settled < REAL_REST_H * 3600


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"latitude_deg": -1.0}, "the latitude is"),
        ({"latitude_deg": math.nan}, "the latitude is"),
        ({"spin_rpm": 0.0}, "the wheel spins"),
        ({"damping_per_s": 1.5}, "the damping is"),
        ({"start_deg": 180.0}, "the axle starts"),
        ({"speed_kmh": -1.0}, "the stand travels"),
        ({"course_deg": 400.0}, "the course is"),
    ],
)
def test_the_engine_refuses_what_no_setting_here_can_be(change: dict[str, float], words: str):
    with pytest.raises(ValueError, match=words):
        Setup(**change)  # type: ignore[arg-type]


def test_the_engine_refuses_times_it_does_not_run():
    for seconds in (-1.0, 1201.0, math.nan):
        with pytest.raises(ValueError, match="a run is"):
            advance(PAGE, begin(PAGE), seconds)


def test_the_six_checks_hold_and_say_what_their_words_say():
    found = {r.key: r for r in results("gyrocompass")}
    assert list(found) == ["equator", "latitude", "ship", "fast", "moment", "damped"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found.values()] == [False] * 5 + [True]
    assert f"{found['equator'].measured:.2f}" == "11.37"
    assert f"{found['latitude'].expected:.2f}" == "16.08"
    assert found["latitude"].measured == pytest.approx(math.sqrt(2) * period(latitude_deg=0.0))
    assert f"{found['ship'].measured:.2f}" == "2.54" and f"{found['fast'].measured:.2f}" == "5.12"
    assert f"{1000 * found['moment'].expected:.2f}" == "2.34"
    assert f"{1000 * found['moment'].measured:.2f}" == "2.01"
    assert f"{100 * found['moment'].deviation:.0f}" == "14"
    assert f"{found['damped'].expected:.2f}" == "1.57" and f"{found['damped'].measured:.2f}" == "1.57"
    swing = 2 * math.pi / math.sqrt(engine.stiffness(Setup(latitude_deg=0.0)) - 0.2**2 / 4)
    assert f"{swing:.2f}" == "11.56"
    assert len(checks.CASES) == 6
