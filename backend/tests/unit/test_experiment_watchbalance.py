"""The balance wheel of a watch: every figure the page states, the heavy spot's formula against the full motion, the refusals."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import balance_wheel as b

pytestmark = pytest.mark.unit

PAGE = b.Watch()


def spot(**change: float | str) -> float:
    return b.figures(replace(PAGE, **change)).spot_s


def rate(**change: float | str) -> float:
    return b.figures(replace(PAGE, **change)).rate_s


def _full_rate(watch: b.Watch) -> float:
    """The rate of the full motion ``I·θ'' = −κ·θ − b·g·sin(θ − turn)`` by Runge–Kutta, in the time ``√(I/κ)``: let go at the
    far end, and back at rest after one swing to and fro."""
    share = b.figures(watch).share
    turn = math.radians(watch.turn_deg)

    def pull(x: float) -> float:
        return -x - share * math.sin(x - turn)

    x, v, t, h = math.radians(watch.amplitude_deg), 0.0, 0.0, 2 * math.pi / 4000
    while True:
        k1, l1 = v, pull(x)
        k2, l2 = v + h / 2 * l1, pull(x + h / 2 * k1)
        k3, l3 = v + h / 2 * l2, pull(x + h / 2 * k2)
        k4, l4 = v + h * l3, pull(x + h * k3)
        nx, nv = x + h / 6 * (k1 + 2 * k2 + 2 * k3 + k4), v + h / 6 * (l1 + 2 * l2 + 2 * l3 + l4)
        if t > 5 and v > 0 >= nv:
            # At the turn the speed falls evenly: where it is naught within the step.
            return 86_400 * (2 * math.pi / (t + h * v / (v - nv)) - 1)
        x, v, t = nx, nv, t + h


def test_the_page_s_wheel_swings_four_times_a_second_and_loses_three_seconds_a_day():
    f = b.figures(PAGE)
    assert (f.hz, 2 * f.hz, 28_800 * 24) == (4, 8, 691_200)
    assert f"{f.stiffness_nnm:.0f} {f.spot_s:.1f} {f.over_s:.1f} {f.month_s:.0f}" == "947 -2.9 2.9 -87"
    assert f.warmth_s == 0
    # The heavy spot's pull is one part in 1800 of the spring's at one radian.
    assert round(1 / f.share, -2) == 1800
    # One second a day is a beat in 86 400: twelve millionths.
    assert f"{1e6 / 86_400:.0f}" == "12"


def test_the_heavy_spot_does_nothing_at_220_degrees_and_the_opposite_beyond():
    assert [f"{spot(amplitude_deg=a):.1f}" for a in (180.0, 150.0, 100.0)] == ["4.4", "8.6", "16.0"]
    assert f"{b.STILL_DEG:.1f}" == "219.5"
    assert abs(spot(amplitude_deg=b.STILL_DEG)) < 1e-9
    assert spot(amplitude_deg=219.0) > 0 > spot(amplitude_deg=220.0)
    assert abs(spot(amplitude_deg=220.0)) < 0.05


def test_the_positions_cancel_and_a_watch_lying_flat_feels_no_spot():
    around = [spot(turn_deg=t) for t in (0.0, 90.0, 180.0, 270.0)]
    assert sum(around) == pytest.approx(0, abs=1e-12)
    assert abs(around[1]) < 1e-12
    assert around[2] == pytest.approx(b.figures(PAGE).over_s)
    assert spot(posture="flat") == 0
    assert spot(imbalance_ug_cm=0.0) == 0


def test_a_faster_beat_feels_the_same_spot_less():
    assert [f"{abs(spot(beats_h=n)):.1f}" for n in b.BEATS] == ["7.4", "5.1", "2.9", "1.8"]
    assert spot(beats_h=18_000) / spot(beats_h=36_000) == pytest.approx(4)


def test_warmth_slows_steel_and_brass_and_hardly_touches_the_alloy():
    warm = {"imbalance_ug_cm": 0.0, "temperature_c": 30.0}
    assert f"{rate(spring='steel', **warm):.0f} {rate(**warm):.1f}" == "-87 -2.3"
    assert f"{rate(spring='steel', imbalance_ug_cm=0.0, temperature_c=21.0):.1f}" == "-8.7"
    # Berthoud's 393 s over 60 °F, 312 of them from the elasticity: for each °C, and the elasticity it means.
    assert f"{393 / (60 / 1.8):.1f}" == "11.8"
    assert f"{2 * 312 / (60 / 1.8) / 86_400 * 1e6:.0f}" == "217"
    assert 1.3 < 11.79 / 8.709 < 1.4
    # The alloy's clock: 7 s slow at 4 °C, 4 s fast at 20 °C, 3 s slow at 36 °C.
    clean = {"imbalance_ug_cm": 0.0}
    assert [4 + rate(temperature_c=t, **clean) for t in (4.0, 20.0, 36.0)] == pytest.approx([-7, 4, -3])


@pytest.mark.parametrize(
    "change",
    [
        {},
        {"amplitude_deg": 120.0},
        {"amplitude_deg": 330.0, "turn_deg": 180.0},
        {"amplitude_deg": 180.0, "turn_deg": 60.0},
    ],
)
def test_the_first_order_formula_is_the_full_motion_s_rate(change: dict[str, float]):
    watch = replace(PAGE, **change)
    assert b.figures(watch).spot_s == pytest.approx(_full_rate(watch), rel=0.01)


def test_without_the_spot_the_beat_does_not_depend_on_the_swing():
    for amplitude in (100.0, 340.0):
        assert _full_rate(replace(PAGE, imbalance_ug_cm=0.0, amplitude_deg=amplitude)) == pytest.approx(0, abs=1e-3)


def test_the_wheel_passes_the_middle_eight_times_a_second():
    assert b.wheel_deg(PAGE, 0) == 0
    assert b.wheel_deg(PAGE, 1 / 16) == pytest.approx(270)
    assert b.wheel_deg(PAGE, 1 / 8) == pytest.approx(0, abs=1e-9)
    assert b.wheel_deg(PAGE, 3 / 16) == pytest.approx(-270)


@pytest.mark.parametrize(
    "change",
    [
        {"amplitude_deg": 99.0},
        {"amplitude_deg": math.nan},
        {"imbalance_ug_cm": -1.0},
        {"turn_deg": 361.0},
        {"temperature_c": 37.0},
        {"posture": "tilted"},
        {"beats_h": 10_000},
        {"spring": "gold"},
    ],
)
def test_what_the_engine_refuses(change: dict[str, float | str]):
    with pytest.raises(ValueError, match="the "):
        replace(PAGE, **change)


def test_time_runs_from_the_middle_of_a_swing():
    with pytest.raises(ValueError, match="middle"):
        b.wheel_deg(PAGE, -1)


def test_the_check_cases_hold():
    rows = {row.key: row for row in results("watchbalance")}
    assert set(rows) == {"spring", "spot", "still", "steel", "berthoud", "alloy"}
    assert all(row.deviation <= row.tolerance for row in rows.values())
    said = {key: f"{row.expected:.1f}" for key, row in rows.items()}
    assert said == {
        "spring": "947.5",
        "spot": "4.4",
        "still": "220.0",
        "steel": "-8.7",
        "berthoud": "-11.8",
        "alloy": "-7.0",
    }
