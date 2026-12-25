"""The car on two wheels: every figure the page states, the model against its own equations and the paper's conditions,
and the bounds."""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks._catalogue_twentysecond import TWENTYSECOND_CASES
from staunlabor.domain.experiments import gyro_car, gyrocar_figures

START = gyro_car.Drive()
FREE = replace(START, frame="free")
WORDS = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/gyrocar"
#: The car written out again: what topples it, N·m, its moment of inertia and its frame's, kg·m², and the wheel's.
W = 2.75 * 1016.047 * 9.80665 * 0.8
A = 2.75 * 1016.047 * (0.8**2 + 0.5**2)
J = 60.0
WHEEL = 12 * 50.80235 * 0.508**2 / 2


def _fell(drive: gyro_car.Drive) -> str:
    fell = gyro_car.end(drive).fell_s
    assert fell is not None
    return f"{fell:.0f}" if fell >= 10 else f"{fell:.1f}"


def _stands(drive: gyro_car.Drive) -> tuple[float, float]:
    """The car's lean and the wheel's tip, degrees, at the end of a run in which it came to rest."""
    found = gyro_car.end(drive)
    assert found.fell_s is None
    assert found.lean[1] - found.lean[0] < 1e-6
    return math.degrees(found.lean[1]), math.degrees(found.tip[1])


def test_the_car_is_shilovskys_as_far_as_the_sources_give_it() -> None:
    assert f"{gyro_car.CAR_KG / 1000:.1f}" == "2.8"
    assert (f"{gyro_car.WHEEL_KG:.1f}", f"{100 * gyro_car.WHEEL_M:.0f}") == ("609.6", "102")
    assert f"{WHEEL:.1f}" == "78.7"
    assert (gyro_car.HEIGHT_M, gyro_car.BOARD_M, gyro_car.STOP_DEG, gyro_car.SIDE_WHEEL_DEG) == (0.8, 0.8, 50.0, 12.0)
    assert gyro_car.START_DEG == 1.0


def test_the_car_stands_with_the_motor_and_falls_without_it() -> None:
    lean, tip = _stands(START)
    assert abs(lean) < 1e-6 and abs(tip) < 1e-6
    assert _fell(replace(START, frame="locked")) == "1.1"
    assert _fell(FREE) == "28"


def test_a_held_frame_is_as_bad_as_a_wheel_that_stands_still() -> None:
    held, still = replace(START, frame="locked"), replace(START, spin_rpm=0.0)
    assert gyro_car.end(held).fell_s == gyro_car.end(still).fell_s
    # An upturned pendulum let go at rest: φ₀·cosh(t·√(W/A)), as long as the lean is small.
    after = gyro_car.advance(held, gyro_car.start(), 100)
    assert after.lean == pytest.approx(math.radians(1) * math.cosh(0.5 * math.sqrt(W / A)), rel=1e-3)


def test_the_free_wheel_falls_at_every_setting_the_sliders_have() -> None:
    slowest = replace(FREE, spin_rpm=3_000.0, brake_nms=0.0)
    assert (gyro_car.end(slowest).fell_s or math.inf) < 61
    assert gyro_car.end(FREE).tip[1] == pytest.approx(math.radians(50))


def test_drawing_the_wheel_back_throws_the_car_over_sooner_than_leaving_it() -> None:
    assert _fell(replace(START, centre_nm_deg=-100.0)) == "13"


def test_braking_alone_does_harm_and_no_brake_at_all_too() -> None:
    assert _fell(replace(FREE, brake_nms=2_000.0)) == "16"
    assert _fell(replace(FREE, brake_nms=0.0)) == "42"
    assert _fell(replace(START, brake_nms=0.0)) == "17"


def test_the_two_conditions_are_not_enough_a_strong_push_hardly_braked_shakes_the_car_over() -> None:
    drive = replace(START, push_nm_deg=600.0, brake_nms=50.0)
    f = gyrocar_figures(drive)
    assert drive.centre_nm_deg > 0 and f.least_push_nm_deg is not None and drive.push_nm_deg > f.least_push_nm_deg
    assert f.least_rpm is not None and drive.spin_rpm > f.least_rpm
    assert _fell(drive) == "12"
    # The push of the start with as little brake, and the strong push with the start's brake: both stand.
    _stands(replace(START, push_nm_deg=600.0))
    assert gyro_car.end(replace(START, brake_nms=50.0)).fell_s is None


def test_the_wheel_must_be_fast_enough() -> None:
    _stands(replace(START, spin_rpm=800.0))
    assert _fell(replace(START, spin_rpm=600.0)) == "5.7"
    assert f"{gyrocar_figures(START).least_rpm:.0f}" == "479"
    assert f"{J * W / 1e6:.1f} {A * math.degrees(100) / 1e6:.1f}" == "1.3 14.2"
    assert f"{math.sqrt(J * W + A * math.degrees(100)):.0f}" == "3945"


def test_the_car_leans_away_from_a_load() -> None:
    for kg, words in ((75.0, ("-1.5", "3.8")), (300.0, ("-6.1", "15.3"))):
        lean, tip = _stands(replace(START, load_kg=kg))
        assert (f"{lean:.1f}", f"{tip:.1f}") == words
        assert math.tan(math.radians(lean)) == pytest.approx(-kg / gyro_car.CAR_KG, rel=1e-6)


def test_without_a_push_from_the_middle_the_wheel_stays_tipped() -> None:
    lean, tip = _stands(replace(START, centre_nm_deg=0.0))
    assert abs(lean) < 0.1 < 0.5 < tip
    assert gyro_car.end(replace(START, centre_nm_deg=0.0, load_kg=75.0)).fell_s is not None


def test_the_figures_of_the_text() -> None:
    f = gyrocar_figures(START)
    assert f"{f.topples_nm:.0f}" == "383"
    assert f.yields_rad_s is not None and f"{math.degrees(f.yields_rad_s):.1f}" == "1.1"
    assert f"{f.momentum_nms:.0f}" == "20594" and f"{f.momentum_nms / 1000:.1f}" == "20.6"
    assert f"{2 * math.pi * 2_500 / 60:.1f}" == "261.8"
    assert f"{math.degrees(250 / f.momentum_nms):.1f}" == "0.7"
    assert f"{f.least_push_nm_deg:.1f}" == "9.3"
    assert f.turn_rad_s is not None and f"{math.degrees(f.turn_rad_s):.1f}" == "15.9"
    assert f"{30 / 3.6 / f.turn_rad_s:.0f}" == "30"


def test_figures_that_do_not_apply_are_left_out() -> None:
    free = gyrocar_figures(FREE)
    assert (free.least_push_nm_deg, free.least_rpm, free.turn_rad_s) == (None, None, None)
    back = gyrocar_figures(replace(START, centre_nm_deg=-100.0))
    assert (back.least_rpm, back.turn_rad_s) == (None, None) and back.least_push_nm_deg is not None
    still = gyrocar_figures(replace(START, spin_rpm=0.0))
    assert (still.yields_rad_s, still.least_push_nm_deg, still.turn_rad_s) == (None, None, None)


def test_a_push_of_the_motor_rights_the_car_beyond_the_upright() -> None:
    car, least = gyro_car.start(), 0.0
    for _ in range(100):
        car = gyro_car.advance(START, car, 20)
        least = min(least, car.lean)
    assert -0.5 < math.degrees(least) < -0.1


def test_the_run_keeps_the_roll_equation_as_a_balance() -> None:
    """A·φ' + H·sin α grows by the toppling torque alone, whatever the frame, the motor and the stop do."""
    for drive in (START, FREE, replace(START, load_kg=150.0), replace(START, frame="locked")):
        spin = WHEEL * 2 * math.pi * 2_500 / 60
        load = drive.load_kg * 9.80665 * 0.8
        car, pushed = gyro_car.start(), 0.0
        for _ in range(160):
            before = W * math.sin(car.lean) + load * math.cos(car.lean)
            car = gyro_car.advance(drive, car, 1)
            pushed += (before + W * math.sin(car.lean) + load * math.cos(car.lean)) / 2 * gyro_car.STEP_S
        assert A * car.lean_rate + spin * math.sin(car.tip) == pytest.approx(pushed, rel=1e-3)


def test_the_run_agrees_with_the_papers_conditions_where_they_decide_slowly() -> None:
    """Just on either side of ``c = 0``: the wheel comes back a little, or drifts away."""

    def tips(centre: float) -> tuple[float, float]:
        drive = replace(START, centre_nm_deg=centre)
        early = gyro_car.advance(drive, gyro_car.start(), 4_000)
        return early.tip, gyro_car.advance(drive, early, 4_000).tip

    early, late = tips(10.0)
    assert 0 < late < early
    early, late = tips(-10.0)
    assert 0 < early < late


def test_a_car_on_its_side_wheel_stays_there() -> None:
    down = gyro_car.advance(replace(START, frame="locked"), gyro_car.start(), 1_000)
    assert down.down and math.degrees(down.lean) == pytest.approx(12)
    assert gyro_car.advance(START, down, 1_000) == down


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"frame": "loose"}, "locked, free or driven"),
        ({"spin_rpm": 3_001.0}, "0 to 3000"),
        ({"push_nm_deg": 601.0}, "0 to 600"),
        ({"centre_nm_deg": -201.0}, "-200 to 200"),
        ({"brake_nms": math.nan}, "0 to 2000"),
        ({"load_kg": -1.0}, "0 to 300"),
    ],
)
def test_a_setting_out_of_bounds_is_refused(change: dict[str, float | str], words: str) -> None:
    with pytest.raises(ValueError, match=words):
        gyro_car.Drive(**change)  # type: ignore[arg-type]


def test_the_checks_hold() -> None:
    cases = TWENTYSECOND_CASES["gyrocar"]
    assert len(cases) == 6
    for case in cases:
        assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance), case.key
    assert f"{cases[1].expected():.3f}" == "0.405"


def test_the_german_text_states_these_figures() -> None:
    words = json.loads((WORDS / "de-CH.json").read_text(encoding="utf-8"))["experiments"]["gyrocar"]
    text = json.dumps(words, ensure_ascii=False).replace("\u00a0", " ")
    for figure in (
        "nach 13 s auf dem Stützrad",
        "28 s dauert",
        "383 N·m",
        "um 1.1° pro Sekunde",
        "0.7° pro Sekunde",
        "nach 16 s",
        "nach 42 s",
        "fällt nach 17 s",
        "bei 600 N·m je Grad und einer Bremse von 50 N·m·s nach 12 s",
        "bei 600 fällt der Wagen nach 5.7 s",
        "um 1.5° nach links",
        "um 3.8° gekippt",
        "6.1° und 15.3°",
        "15.9° pro Sekunde",
        "30 m Radius",
    ):
        assert figure in text, figure
