"""The ship that sails with cylinders (``flettner_rotor.py``): the page's start, the ship close to the wind and with its drums the
wrong way round, the trial trips, the fits and where they end, the one balance, every figure the page's text states, the refusals,
and the checks."""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import flettner_rotor as e

pytestmark = pytest.mark.unit

PAGE = e.Trip()
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/flettner"
#: Tillig and Ringsberg: the drag measured at a spin ratio of a half, full and model scale.
DRAG_AT_A_HALF = (0.5, 0.8)
#: Rizzo, 1925: the rotors' height, m, his propulsive coefficient, his resistance at 12 knots, lb, and the speeds reported, knots.
RIZZO_HEIGHT_M, RIZZO_EFFICIENCY, RIZZO_LB, REPORTED_KN = 18.5, 0.55, 12450, (5, 6)


def test_the_page_s_start_goes_eight_and_a_half_knots_on_three_kilowatts():
    assert (PAGE.wind_m_s, PAGE.wind_deg, PAGE.turns_min) == (6.0, 90.0, 120.0)
    f = e.figures(PAGE)
    assert f.state == "rotors"
    assert f"{f.speed_kn:.1f} {f.motor_w / 1e3:.1f} {f.propeller_w / 1e3:.1f}" == "8.5 3.1 123.1"
    assert f"{f.push.thrust_n / 1e3:.1f} {f.push.side_n / 1e3:.1f}" == "14.2 16.8"
    assert f"{f.push.felt_m_s:.1f} {f.push.felt_deg:.0f} {f.push.ratio:.1f} {f.surface_m_s:.1f}" == "7.4 54 2.4 17.6"
    assert f.least_deg is not None and f"{f.least_deg:.1f}" == "15.3"


def test_the_drums_the_other_way_round_push_backwards_and_at_rest_they_do_not_push_ahead():
    back, still = e.figures(replace(PAGE, turns_min=-120.0)), e.figures(replace(PAGE, turns_min=0.0))
    assert back.state == still.state == "held" and back.least_deg is None and still.least_deg is None
    assert back.push.thrust_n < 0 and back.push.lift_n < 0
    assert still.push.thrust_n == pytest.approx(0.0, abs=1e-9) and still.push.drag_n > 0
    # From behind, the wind's drag alone moves the ship, and a force across the wind has no share ahead.
    behind = e.Trip(6.0, 180.0, 0.0)
    assert e.figures(behind).state == "drag"
    turned = e.figures(replace(behind, turns_min=-120.0))
    assert turned.push.thrust_n == pytest.approx(turned.push.drag_n)


def test_close_to_the_wind_a_propeller_would_take_less_and_closer_still_the_ship_stands():
    f = e.figures(e.Trip(6.0, 20.0, 120.0))
    assert f"{f.speed_kn:.1f} {f.motor_w / 1e3:.1f} {f.propeller_w / 1e3:.1f}" == "2.2 3.1 2.1"
    assert e.figures(e.Trip(6.0, 15.0, 120.0)).state == "held"
    assert e.figures(e.Trip(6.0, 16.0, 120.0)).state == "rotors"


def test_the_trials_with_the_propeller_and_with_the_rotors():
    assert (e.TRIAL_KN, e.TRIAL_HP, e.ROTOR_TRIAL_KN, e.ROTOR_TRIAL_HP) == (7.85, 134.0, 8.2, 33.4)
    assert pytest.approx(0.25, abs=0.001) == e.ROTOR_TRIAL_HP / e.TRIAL_HP
    kilowatts = e.ROTOR_TRIAL_HP * e.HP_W / 1000
    assert f"{kilowatts:.1f}" == "24.6" and f"{e.TRIAL_HP * e.HP_W:.0f}" == "98557"
    assert f"{kilowatts * 1000 / e.figures(PAGE).motor_w:.0f}" == "8"
    # The rotors' power on the propeller, by the cube.
    assert f"{e.TRIAL_KN * (e.ROTOR_TRIAL_HP / e.TRIAL_HP) ** (1 / 3):.1f}" == "4.9"
    assert f"{e.figures(e.Trip(5.7, 90.0, 120.0)).speed_kn:.1f}" == "8.2"
    trial = e.TRIAL_KN * e.KNOT_M_S
    assert f"{e.resistance_n(trial) / 1e3:.1f} {trial:.2f}" == "12.2 4.04"
    # Force times speed is the half of the power.
    assert e.resistance_n(trial) * trial == pytest.approx(e.propeller_w(e.TRIAL_KN) / 2)


def test_with_fifty_five_per_cent_taking_effect_the_ship_goes_eight_knots(monkeypatch: pytest.MonkeyPatch):
    monkeypatch.setattr(e, "EFFICIENCY", RIZZO_EFFICIENCY)
    assert f"{e.figures(PAGE).speed_kn:.1f}" == "8.1"


def test_the_model_is_faster_than_rizzo_reckoned_and_than_was_reported():
    speed = e.figures(e.Trip(5.0, 90.0, 120.0)).speed_kn
    assert f"{speed:.1f} {speed:.2f}" == "7.6 7.60" and f"{100 * (speed / 5.90 - 1):.0f}" == "29"
    assert speed > max(REPORTED_KN)
    # His taller rotors and his greater resistance, at the same speed.
    assert RIZZO_HEIGHT_M > e.HEIGHT_M
    rizzo_n = RIZZO_LB * 4.4482216
    assert rizzo_n == pytest.approx(55400, rel=1e-3) and rizzo_n > e.resistance_n(12 * e.KNOT_M_S)


def test_the_fits_end_at_five_and_are_too_low_in_drag_at_a_half():
    assert f"{e.HEIGHT_M / e.ACROSS_M:.1f} {e.ROTORS * e.HEIGHT_M * e.ACROSS_M:.0f}" == "5.4 84"
    assert f"{e.coefficients(0.5)[1]:.1f}" == "0.2" and e.coefficients(0.5)[1] < DRAG_AT_A_HALF[0]
    at_five, beyond = e.coefficients(5.0), e.coefficients(10.0)
    assert beyond[:2] == at_five[:2] and beyond[2] == pytest.approx(8 * at_five[2])
    # So beyond it the motor takes the same whatever the wind.
    assert e.motor_w(10.0, 2.0) == pytest.approx(e.motor_w(20.0, 1.0))
    assert e.coefficients(0.0) == (0.0, 0.6375, 0.0) and e.coefficients(0.02)[0] == 0.0
    assert all(e.coefficients(r / 100)[0] > 0 for r in range(4, 500))
    lift, drag, _ = e.coefficients(e.surface_m_s(120.0) / 8)
    assert f"{lift:.2f} {drag:.2f} {e.surface_m_s(120.0) / 8:.1f}" == "6.91 1.66 2.2"


@pytest.mark.parametrize("wind", [2.0, 6.0, 12.0])
@pytest.mark.parametrize("turns", [-150.0, 0.0, 10.0, 60.0, 120.0, 150.0])
def test_there_is_one_balance_and_none_where_the_ship_at_rest_is_held(wind: float, turns: float):
    for deg in range(0, 181, 12):
        trip = e.Trip(wind, float(deg), turns)
        speed = e.sailing_m_s(trip)
        ahead = [e.push(trip, v / 20).thrust_n > e.resistance_n(v / 20) for v in range(1, 400)]
        assert ahead == sorted(ahead, reverse=True), deg
        if speed == 0:
            assert not any(ahead)
        else:
            assert e.push(trip, speed).thrust_n == pytest.approx(e.resistance_n(speed), rel=1e-6)


def test_the_forces_ahead_and_athwart_are_the_wind_s_two_turned_round():
    p = e.push(e.Trip(8.0, 70.0, 100.0), 3.0)
    assert math.hypot(p.thrust_n, p.side_n) == pytest.approx(math.hypot(p.lift_n, p.drag_n))
    # Running before the wind as fast as it blows, the ship feels none.
    calm = e.push(e.Trip(4.0, 180.0, 100.0), 4.0)
    assert calm.felt_m_s == pytest.approx(0.0, abs=1e-12) and calm.thrust_n == pytest.approx(0.0, abs=1e-9)
    assert e.apparent(3.0, 90.0, 4.0)[0] == pytest.approx(5.0)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"wind_m_s": 1.9}, "2 to 12 m/s"),
        ({"wind_deg": math.nan}, "0 to 180 degrees"),
        ({"turns_min": 151.0}, "-150 to 150 times"),
    ],
)
def test_it_refuses_trips_outside_the_bounds(change: dict[str, float], says: str):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_every_check_holds_and_the_words_say_what_the_page_gets():
    held = {r.key: r for r in results("flettner")}
    assert list(held) == ["trial", "lift", "ratio", "speed", "balance", "close"]
    assert all(r.deviation <= r.tolerance for r in held.values())
    says = {"trial": "4.57", "lift": "9.52", "ratio": "3.52", "speed": "7.60", "close": "13.5"}
    for key, text in says.items():
        assert f"{held[key].measured:.{len(text.split('.')[1])}f}" == text, key
    assert f"{held['balance'].measured / 1e3:.1f} {e.figures(PAGE).speed_kn:.2f}" == "14.2 8.45"
    assert f"{e.figures(e.Trip(4.56, 90.0, 120.0)).push.ratio:.1f}" == "3.0"


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_the_words_carry_the_page_s_figures_in_every_language(code: str):
    words = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf8"))["experiments"]["flettner"]
    text = json.dumps([words["sweet"], words["model"], words["computed"]], ensure_ascii=False)
    if code in {"es", "fr", "it", "hu"}:
        text = text.replace(",", ".")
    for figure in (
        "14.2",
        "8.5",
        "3.1",
        "123.1",
        "7.85",
        "134",
        "8.2",
        "33.4",
        "4.9",
        "24.6",
        "2.2",
        "7.4",
        "54°",
        "2.4",
        "15.3",
    ):
        assert figure in text, figure
    for figure in ("12.2", "55", "8.1", "5.4", "0.5", "0.2", "0.8", "18.5", "7.6", "5.9"):
        assert figure in text, figure
