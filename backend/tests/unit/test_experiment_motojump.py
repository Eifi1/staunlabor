"""Throttle in the air (the page ``motojump``): the figures its texts state, the angular momentum that stays, what throttle and brake can add
and what no longer helps, the moment that fits the slope, the refusals and the check cases."""

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import motojump as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments.throttle_in_air import (
    G0,
    RADIUS_M,
    Jump,
    figures,
    flight_s,
    moment,
    spin_s,
)

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/motojump"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
PAGE = Jump()
THROTTLE = replace(PAGE, action="throttle")
BRAKE = replace(PAGE, action="brake")
#: What the DART study states for its car: the most its nose can be raised in a flight of 1 s, degrees; its mass, kg; its wheel speeds'
#: margin, rad/s, and what it allows, degrees a second.
STUDY_DEG, STUDY_KG, STUDY_MARGIN, STUDY_RATE = 12.4, 1383, (70, 95), (9, 13)


def test_the_pages_jump_with_nothing_done() -> None:
    shown = figures(PAGE)
    assert (PAGE.speed_m_s * 3.6, PAGE.top_m_s * 3.6, PAGE.ramp_deg, PAGE.slope_deg) == (54, 108, 25, 20)
    assert (PAGE.wheel_kg_m2, PAGE.body_kg_m2, PAGE.torque_nm, 100 * RADIUS_M) == (0.638, 60, 300, 29.7)
    assert f"{shown.flight_s:.2f} {shown.range_m:.1f} {shown.peak_m:.2f}" == "1.29 17.6 2.05"
    assert f"{shown.land_deg:.1f} {shown.untouched_deg:.1f} {shown.off_deg:.1f}" == "-33.2 -33.2 -13.2"
    assert (shown.spin_s, shown.gain_deg_s) == (0, 0)
    lip = moment(PAGE, 0)
    assert f"{lip.wheel_nms:.1f} {lip.body_nms:.1f} {shown.total_nms:.1f}" == "32.2 47.1 79.3"
    assert f"{G0:.2f}" == "9.81"


def test_throttle_raises_the_nose_and_the_brake_lowers_it() -> None:
    gas, brake = figures(THROTTLE), figures(BRAKE)
    assert f"{gas.gain_deg_s:.1f} {gas.land_deg:.1f} {gas.off_deg:.1f}" == "30.9 -4.1 15.9"
    assert f"{brake.gain_deg_s:.1f} {brake.land_deg:.1f}" == "-30.0 -61.4"
    assert moment(THROTTLE, gas.flight_s).rim_m_s == pytest.approx(30)
    assert moment(BRAKE, brake.flight_s).rim_m_s == pytest.approx(0, abs=1e-12)
    # The arc is the same whatever is done.
    for share in (0.3, 0.8, 1.0):
        t = share * gas.flight_s
        assert (moment(THROTTLE, t).x_m, moment(THROTTLE, t).y_m) == (moment(PAGE, t).x_m, moment(PAGE, t).y_m)


@pytest.mark.parametrize("rate", [-90.0, -45.0, 0.0, 90.0])
@pytest.mark.parametrize("action", ["none", "throttle", "brake"])
def test_wheel_and_bike_together_keep_their_angular_momentum(action: str, rate: float) -> None:
    jump = Jump(rate_deg_s=rate, action=action, torque_nm=100.0)  # type: ignore[arg-type]
    before = moment(jump, 0)
    for k in range(41):
        now = moment(jump, flight_s(jump) * k / 40)
        assert now.wheel_nms + now.body_nms == pytest.approx(before.wheel_nms + before.body_nms)


def test_the_turnings_are_the_rates_of_the_angles() -> None:
    """The angle of the bike and the wheel's turns, from their speeds by differences: while the wheel runs up, and after."""
    h = 1e-6
    for jump in (THROTTLE, BRAKE):
        for t in (0.1, 0.35, 0.9):
            before, now, after = (moment(jump, t + dt) for dt in (-h, 0.0, h))
            assert (after.pitch_deg - before.pitch_deg) / (2 * h) == pytest.approx(now.rate_deg_s, rel=1e-5)
            wheel = (after.turned_rad - before.turned_rad) / (2 * h)
            assert jump.wheel_kg_m2 * wheel == pytest.approx(now.wheel_nms, rel=1e-5)
            assert now.rim_m_s == pytest.approx(RADIUS_M * (wheel + math.radians(now.rate_deg_s)), rel=1e-5, abs=1e-7)


def test_the_moment_decides_and_the_force_hardly() -> None:
    fits = figures(THROTTLE).match_s
    assert fits is not None
    assert f"{fits:.2f}" == "0.81"
    assert figures(replace(THROTTLE, at_s=fits)).off_deg == pytest.approx(0, abs=1e-9)
    late = figures(replace(THROTTLE, at_s=1.0))
    assert f"{late.off_deg:.1f}" == "-5.8"
    gentle, hard = (replace(THROTTLE, torque_nm=m) for m in (100.0, 600.0))
    assert f"{figures(gentle).gain_deg_s:.1f} {figures(hard).gain_deg_s:.1f}" == "30.9 30.9"
    assert f"{spin_s(gentle):.2f} {spin_s(hard):.2f}" == "0.32 0.05"
    assert f"{figures(gentle).land_deg:.1f} {figures(hard).land_deg:.1f}" == "-7.5 -3.3"


def test_the_earlier_the_action_the_further_the_landing_is_from_the_untouched_one() -> None:
    for jump in (THROTTLE, BRAKE):
        apart = [abs(f.land_deg - f.untouched_deg) for f in (figures(replace(jump, at_s=k / 20)) for k in range(25))]
        assert apart == sorted(apart, reverse=True) and apart[-1] > 0
    # Not the turning itself: with throttle the nose, dropping from the lip on, turns the less the earlier.
    turned = [PAGE.ramp_deg - figures(replace(THROTTLE, at_s=k / 20)).land_deg for k in range(25)]
    assert turned == sorted(turned)


def test_the_fitting_moment_in_every_case() -> None:
    # The brake makes a nose that is too low lower still; nothing done never fits.
    assert figures(BRAKE).match_s is None
    assert figures(PAGE).match_s is None
    # Too much to make up in this flight.
    assert figures(replace(THROTTLE, rate_deg_s=-90.0)).match_s is None
    # So little that the landing comes while the wheel is still running up.
    short = replace(THROTTLE, torque_nm=50.0, slope_deg=32.0)
    at = figures(short).match_s
    assert at is not None
    assert flight_s(short) - at < spin_s(short)
    assert figures(replace(short, at_s=at)).off_deg == pytest.approx(0, abs=1e-9)
    # A nose that is too high: the brake.
    high = replace(BRAKE, rate_deg_s=-20.0)
    at = figures(high).match_s
    assert at is not None
    assert figures(replace(high, at_s=at)).off_deg == pytest.approx(0, abs=1e-9)


def test_what_does_nothing() -> None:
    # The gear already at its end, and an action after the landing.
    ended = figures(replace(THROTTLE, top_m_s=10.0))
    assert (ended.spin_s, ended.gain_deg_s, ended.land_deg) == (0, 0, pytest.approx(ended.untouched_deg))
    late = figures(replace(THROTTLE, at_s=2.0))
    assert (late.gain_deg_s, late.land_deg) == (0, pytest.approx(late.untouched_deg))
    # Once the wheel changes no more, the turning stays to the landing.
    done = PAGE.at_s + spin_s(THROTTLE)
    assert moment(THROTTLE, done + 0.01).rate_deg_s == moment(THROTTLE, flight_s(PAGE)).rate_deg_s


def test_a_whole_turn_counts_as_none() -> None:
    assert figures(replace(PAGE, speed_m_s=20.0, ramp_deg=40.0, rate_deg_s=90.0)).off_deg == pytest.approx(
        40 + 90 * flight_s(Jump(speed_m_s=20.0, ramp_deg=40.0)) + 20 - 360
    )


def test_the_landing_formula_the_page_prints() -> None:
    gain = PAGE.wheel_kg_m2 * (30 / RADIUS_M - 15 / RADIUS_M + math.pi / 4) / (60 + PAGE.wheel_kg_m2)
    lasts, flight = 60 * gain / 300, 2 * 15 * math.sin(math.radians(25)) / G0
    said = math.radians(25) - math.pi / 4 * flight + gain * (flight - 0.3 - lasts / 2)
    assert math.degrees(said) == pytest.approx(figures(THROTTLE).land_deg)


def test_the_studys_car_and_the_pages_bike_in_a_second() -> None:
    """The nose raised within a second of flight, throttle from the lip on."""
    wheels, car = 4.8, 2043.0
    rate, push = math.radians(STUDY_RATE[1]), 4800 / car
    # Its own 13° a second and 135°/s² give its 12.4°.
    assert math.degrees(rate * (1 - rate / push / 2)) == pytest.approx(STUDY_DEG, abs=0.05)
    low, high = (math.degrees(wheels * margin / car) for margin in STUDY_MARGIN)
    assert STUDY_RATE[0] <= low < high <= STUDY_RATE[1]
    level = replace(THROTTLE, rate_deg_s=0.0, at_s=0.0)
    assert f"{moment(level, 1.0).pitch_deg - level.ramp_deg:.1f}" == "28.8"


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"speed_m_s": 4.9}, "speed_m_s must be 5 to 20"),
        ({"ramp_deg": math.nan}, "ramp_deg must be 5 to 40"),
        ({"rate_deg_s": 91.0}, "rate_deg_s must be -90 to 90"),
        ({"at_s": -0.1}, "at_s must be 0 to 3"),
        ({"top_m_s": 61.0}, "top_m_s must be 10 to 60"),
        ({"torque_nm": 49.0}, "torque_nm must be 50 to 5000"),
        ({"wheel_kg_m2": 0.0}, "wheel_kg_m2 must be 0.1 to 10"),
        ({"body_kg_m2": math.inf}, "body_kg_m2 must be 10 to 3000"),
        ({"slope_deg": 41.0}, "slope_deg must be 0 to 40"),
        ({"action": "wheelie"}, "none, throttle, brake"),
    ],
)
def test_it_refuses_what_the_page_does_not_give(change: dict[str, object], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)  # type: ignore[arg-type]


@pytest.mark.parametrize("t", [-0.01, 1.3, math.nan])
def test_it_refuses_a_moment_outside_the_flight(t: float) -> None:
    with pytest.raises(ValueError, match="within the flight"):
        moment(PAGE, t)


def test_the_checks_hold_and_have_the_values_the_docs_state() -> None:
    held = {r.key: r for r in results("motojump")}
    assert all(r.deviation <= r.tolerance for r in held.values())
    assert [r.key for r in held.values() if r.derived] == ["kept", "landing"]
    said = {"flight": "1.293", "rolling": "8.038", "budget": "9.401", "reaction": "134.616", "kept": "79.346"}
    assert {key: f"{r.measured:.3f}" for key, r in held.items() if key != "landing"} == said
    assert f"{held['landing'].measured:.3f}" == "-4.148"
    assert f"{100 * held['budget'].deviation:.2f}" == "0.23"
    assert f"{math.radians(held['reaction'].expected):.2f}" == "2.35"
    quotes = " ".join(source.quote for case in checks.CASES for source in case.sources)
    for figure in ("9–13°/s", "70–95", "2043", "1383", "0.297000", "0.638000", "60 kg m²"):
        assert figure in quotes


@pytest.mark.parametrize("code", CODES)
def test_the_figures_stand_in_every_language(code: str) -> None:
    words = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf8"))["experiments"]["motojump"]
    comma = code in ("es", "fr", "it", "hu")

    def has(text: str, *figures_: str) -> None:
        for figure in figures_:
            assert (figure.replace(".", ",") if comma else figure) in text, f"{code}: {figure}"

    model, sweet = words["model"], words["sweet"]
    has(model["numbers"], "32.2", "47.1", "79.3", "0.3", "108", "30.9", "−4.1", "−33.2", "30.0", "−61.4")
    has(model["car"], str(STUDY_KG), str(STUDY_DEG), "28.8")
    has(model["chosen"], "0.638", "29.7", "60")
    has(sweet["early"], "0.81", "0.3", "15.9", "5.8")
    has(sweet["force"], "100", "600", "30.9", "0.32", "0.05", "−7.5", "−3.3")
    has(words["symbols"]["g"], "9.81")
    has(words["symbols"]["r"], "0.297")
