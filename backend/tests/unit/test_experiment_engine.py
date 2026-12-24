"""The petrol engine (the page ``engine``): every figure its texts state.

The closed forms are held to the torque curve summed in small steps, and the
flywheel's speed to its equation of motion stepped by hand.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import otto_cycle as o
from staunlabor.domain.experiments.otto_cycle import Motor, efficiency, figures, speeds_rpm, total_torque_nm

pytestmark = pytest.mark.unit

PAGE = Motor()
START = figures(PAGE)
#: Grams of air for a gram of petrol (Wikipedia, "Air-fuel ratio": "about 14.7:1"), and petrol's lower
#: heating value: 43 MJ/kg as commonly given (no source read), 46.7 by Wikipedia, "Gasoline".
AIR_TO_PETROL, PETROL_MJ_KG = 14.7, (43.0, 46.7)


def _celsius(kelvin: float) -> str:
    return f"{kelvin - o.ZERO_K:.0f}"


def test_the_start_is_one_cylinder_of_half_a_litre_squeezed_ten_times() -> None:
    assert (PAGE.ratio, PAGE.cylinders, PAGE.wheel_kg) == (10.0, 1, 10.0)
    assert (o.BORE_MM, o.STROKE_MM, o.ROD_MM, o.WHEEL_MM, o.SPEED_RPM) == (86.0, 86.0, 145.0, 300.0, 1000.0)
    assert f"{o.volume_l(10, 180) - o.volume_l(10, 0):.2f}" == "0.50"
    assert o.volume_l(10, 180) / o.volume_l(10, 0) == pytest.approx(10, rel=1e-12)
    assert (o.AIR_BAR, o.AIR_K, o.CV_KJ, o.GAMMA, o.HEAT_KJ_KG) == (1.0, 300.0, 0.717, 1.4, 800.0)


def test_of_516_joules_311_become_work_and_205_leave_with_the_gas() -> None:
    assert [f"{v:.0f}" for v in (START.heat_j, START.work_j, START.lost_j)] == ["516", "311", "205"]
    assert f"{100 * START.efficiency:.0f}" == "60"
    assert START.work_j + START.lost_j == pytest.approx(START.heat_j, rel=1e-12)
    # What leaves is what the gas still holds above the air's 27 °C.
    kept = (START.spent_k - o.AIR_K) / (START.hottest_k - START.squeezed_k)
    assert kept == pytest.approx(1 - START.efficiency, rel=1e-12)


def test_a_cylinder_full_of_petrol_mixture_would_get_three_to_four_times_the_heat() -> None:
    for heat in PETROL_MJ_KG:
        assert 3.5 < heat * 1000 / AIR_TO_PETROL / o.HEAT_KJ_KG < 4
    # The share that becomes work asks only for the ratio.
    assert START.efficiency == efficiency(PAGE.ratio)


def test_the_gas_burns_at_1596_degrees_and_leaves_at_471() -> None:
    assert _celsius(o.AIR_K) == "27"
    assert [_celsius(v) for v in (START.squeezed_k, START.hottest_k, START.spent_k)] == ["480", "1596", "471"]
    assert [f"{v:.0f}" for v in (START.squeezed_k, START.hottest_k, START.spent_k)] == ["754", "1869", "744"]
    assert [f"{v:.0f}" for v in (START.squeezed_bar, START.peak_bar)] == ["25", "62"]
    assert f"{START.spent_bar:.1f}" == "2.5"
    # Ten times the room: down to 40 % of the absolute temperature.
    assert f"{100 * START.spent_k / START.hottest_k:.0f}" == "40"


def test_the_heat_is_not_in_the_efficiency_the_squeezing_is() -> None:
    assert [f"{100 * efficiency(r):.0f}" for r in (4, 5, 8, 10, 12, 16)] == ["43", "47", "56", "60", "63", "67"]
    assert f"{100 * efficiency(10, o.BURNT_GAMMA):.0f}" == "50"
    # Road cars, by the source: below even that. Their engines mostly squeeze 8 to 12 times.
    assert o.ROAD_SHARE == (0.2, 0.4) and max(o.ROAD_SHARE) < efficiency(10, o.BURNT_GAMMA)
    assert o.USUAL_RATIO == (8.0, 12.0)
    for a, b in itertools.pairwise((4.0, 6.0, 9.0, 16.0)):
        assert figures(Motor(ratio=a)).efficiency < figures(Motor(ratio=b)).efficiency
        assert figures(Motor(ratio=a)).spent_k > figures(Motor(ratio=b)).spent_k
    # Between the same ends Carnot would reach 84 %.
    assert f"{100 * START.carnot:.0f}" == "84"
    # And the engine reaches Carnot's between the air and the squeezed gas.
    assert START.efficiency == pytest.approx(1 - o.AIR_K / START.squeezed_k, rel=1e-12)


def test_the_push_gives_470_joules_and_the_squeezing_takes_160_back() -> None:
    assert f"{START.pushed_j:.0f}" == "470"
    assert f"{START.taken_j:.0f}" == "160"
    assert START.pushed_j - START.taken_j == pytest.approx(START.work_j, rel=1e-12)
    assert 1 / 3 < START.taken_j / START.pushed_j < 0.35
    assert f"{START.mean_nm:.0f}" == "25"
    assert f"{START.most_nm:.0f}" == "444"
    assert f"{START.least_nm:.0f}" == "-172"
    assert f"{START.most_nm / START.mean_nm:.0f}" == "18"


def test_only_one_stroke_in_four_pushes() -> None:
    pushing = [i for i in range(720) if o.torque_nm(10, i + 0.5) > 0]
    assert pushing == list(range(360, 540))
    assert all(o.torque_nm(10, i + 0.5) == 0 for i in [*range(180), *range(540, 720)])
    assert all(o.torque_nm(10, i + 0.5) < 0 for i in range(180, 360))


@pytest.mark.parametrize("ratio", [4.0, 10.0, 16.0])
def test_the_work_given_is_the_torque_s_sum(ratio: float) -> None:
    fine = 40
    step = math.pi / 180 / fine
    given = 0.0
    for i in range(720 * fine):
        given += o.torque_nm(ratio, (i + 0.5) / fine) * step
        if (i + 1) % (90 * fine) == 0:
            assert o.given_j(ratio, (i + 1) / fine - 1e-9) == pytest.approx(given, abs=0.01)
    assert given == pytest.approx(figures(Motor(ratio=ratio)).work_j, abs=0.01)


def test_the_torque_is_the_pressure_times_the_room_s_growth() -> None:
    for angle in (200.0, 300.0, 350.0, 365.0, 400.0, 500.0):
        h = 1e-4
        growth = (o.volume_l(10, angle + h) - o.volume_l(10, angle - h)) / (2 * math.radians(h))
        assert o.torque_nm(10, angle) == pytest.approx((o.pressure_bar(10, angle) - 1) * 100 * growth, rel=1e-6)


def test_a_quarter_turn_takes_the_piston_past_half_way() -> None:
    assert f"{o.depth_mm(90):.1f}" == "49.5"
    assert o.depth_mm(90) > o.STROKE_MM / 2
    assert o.depth_mm(0) == 0
    assert o.depth_mm(180) == pytest.approx(86, abs=1e-12)
    # The law of cosines: crank, rod and the pin's distance make a triangle.
    for angle in (10, 75, 130, 250):
        x = 43 + 145 - o.depth_mm(angle)
        assert 43**2 + x**2 - 2 * 43 * x * math.cos(math.radians(angle)) == pytest.approx(145**2, rel=1e-12)


def test_the_flywheel_carries_403_joules_with_one_cylinder_and_175_with_six() -> None:
    swings = [figures(Motor(cylinders=n)).swing_j for n in range(1, 7)]
    assert [f"{s:.0f}" for s in swings] == ["403", "350", "305", "259", "214", "175"]
    assert f"{START.stored_j:.0f}" == "617"
    assert [f"{figures(Motor(cylinders=n)).interval_deg:.0f}" for n in (1, 4, 6)] == ["720", "180", "120"]
    # Of what the engine gives in a round, six cylinders need a tenth through the wheel, one more than all.
    assert f"{swings[0] / START.work_j:.1f}" == "1.3"
    assert f"{100 * swings[5] / (6 * START.work_j):.0f}" == "9"


def test_the_speed_swings_from_837_to_1163_turns_and_less_with_six() -> None:
    def ends(m: Motor) -> tuple[str, str]:
        f = figures(m)
        assert f.slowest_rpm is not None and f.fastest_rpm is not None
        return f"{f.slowest_rpm:.0f}", f"{f.fastest_rpm:.0f}"

    assert ends(PAGE) == ("837", "1163")
    assert ends(Motor(cylinders=6)) == ("929", "1071")
    assert ends(Motor(wheel_kg=40)) == ("959", "1041")
    assert ends(Motor(wheel_kg=2)) == ("183", "1817")


def test_with_a_flywheel_of_one_kilo_one_to_four_cylinders_stop() -> None:
    for n in range(1, 7):
        light = figures(Motor(cylinders=n, wheel_kg=1))
        assert (light.slowest_rpm is None) == (light.fastest_rpm is None) == (n <= 4)
        assert (speeds_rpm(Motor(cylinders=n, wheel_kg=1)) == []) == (n <= 4)
        assert figures(Motor(cylinders=n, wheel_kg=2)).slowest_rpm is not None
        for ratio in (4.0, 16.0):
            assert figures(Motor(ratio, n, 3.0)).slowest_rpm is not None
    # It stops just as a cylinder has been squeezed and lit.
    for n in range(1, 7):
        since_lit = (figures(Motor(cylinders=n)).emptiest_deg - 360) % (720 / n)
        assert 0 < since_lit <= 3


@pytest.mark.parametrize("motor", [PAGE, Motor(cylinders=3, wheel_kg=5), Motor(ratio=12, cylinders=6, wheel_kg=2)])
def test_the_speed_follows_the_equation_of_motion(motor: Motor) -> None:
    """``J·ω·dω/dθ = M(θ) - M_mean`` stepped by the midpoint of every hundredth of a degree."""
    speeds = speeds_rpm(motor)
    inertia = motor.wheel_kg * 0.15**2 / 2
    mean = figures(motor).mean_nm
    square = (speeds[0] * math.pi / 30) ** 2
    fine = 100
    for i in range(720 * fine):
        if i % (60 * fine) == 0:
            assert math.sqrt(square) * 30 / math.pi == pytest.approx(speeds[i // fine], rel=1e-4)
        square += 2 * (total_torque_nm(motor, (i + 0.5) / fine) - mean) * math.radians(1 / fine) / inertia
    assert (max(speeds) + min(speeds)) / 2 == pytest.approx(1000, rel=1e-9)


def test_the_gas_obeys_the_ideal_gas_s_law_and_a_shut_cylinder_s() -> None:
    assert o.temperature_k(10, 90) is None and o.temperature_k(10, 600) is None
    assert o.pressure_bar(10, 90) == o.pressure_bar(10, 600) == 1.0
    assert o.temperature_k(10, 180) == pytest.approx(300)
    assert o.temperature_k(10, 360) == pytest.approx(START.hottest_k)
    assert o.pressure_bar(10, 360) == pytest.approx(START.peak_bar)
    for angle in (200, 340, 370, 500):
        t = o.temperature_k(10, angle)
        assert t is not None
        curve = t * o.volume_l(10, angle) ** 0.4
        base = 300.0 if angle < 360 else START.spent_k
        assert curve == pytest.approx(base * o.volume_l(10, 180) ** 0.4, rel=1e-12)


def test_the_engine_refuses_what_no_exhibit_can_be() -> None:
    for ratio in (3.9, 16.1, math.nan):
        with pytest.raises(ValueError, match="squeezed"):
            Motor(ratio=ratio)
    for cylinders in (0, 7):
        with pytest.raises(ValueError, match="1 to 6 cylinders"):
            Motor(cylinders=cylinders)
    for odd in (1.5, True):
        with pytest.raises(ValueError, match="whole cylinders"):
            Motor(cylinders=odd)  # type: ignore[arg-type]
    for wheel in (0.5, 41.0, math.inf):
        with pytest.raises(ValueError, match="flywheel weighs"):
            Motor(wheel_kg=wheel)
    with pytest.raises(ValueError, match="some angle"):
        o.depth_mm(math.nan)
    with pytest.raises(ValueError, match="above 1"):
        efficiency(10, 1.0)


def test_the_six_checks_hold() -> None:
    found = {r.key: r for r in results("engine")}
    assert list(found) == ["six", "spent", "net", "rod", "torque", "wheel"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
        assert not r.derived
    assert f"{found['six'].measured:.4f}" == "0.5116"
    assert f"{found['spent'].measured:.1f}" == "785.7"
    assert f"{found['net'].measured:.1f}" == "451.8"
    assert f"{found['rod'].expected:.2f}" == "49.52"
    assert f"{math.sqrt(145**2 - 43**2):.2f}" == "138.48"
    assert f"{found['torque'].expected:.1f}" == "98.9"
    # By hand: 6.22 bar over the 1.998 litres of four cylinders, every second turn.
    swept = o.volume_l(10, 180) - o.volume_l(10, 0)
    assert f"{START.work_j / swept / 100:.2f}" == "6.22" and f"{4 * swept:.3f}" == "1.998"
    assert f"{6.22e5 * 0.001998 * 0.5 / (2 * math.pi):.1f}" == "98.9"
    assert f"{found['wheel'].expected:.0f}" == "617"
