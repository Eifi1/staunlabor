"""Four gyros turn a space station (the page ``spacegyros``): the figures its texts state, in which times the turn works, the integral
against a stepping of the equation of motion, the status line's cases, the refusals and the checks."""

import json
import math
import re
from dataclasses import astuple, replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import control_moment_gyros as engine
from staunlabor.domain.experiments.control_moment_gyros import Turn, course, moment, needs

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/spacegyros"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
PAGE = Turn()
FULL = 4 * engine.GYRO_NMS
#: About the axis of the turn, kg·m².
INERTIA = engine.ACROSS * engine.SLUG_FT2

# What the sources say of the real station; the page repeats it and computes nothing with it.
#: "Mass [lbs] 465,873" (NASA/CP-2007-214158, table 1).
MASS_LB = 465_873
#: "The maneuver duration was 10000sec"; "consumed 110lbs of propellant"; "does not exceed 76% of capacity"; "using only 3 CMGs".
FLOWN_S, FUEL_LB, FLOWN_SHARE, FLOWN_GYROS = 10_000, 110, 76, 3
KG_PER_LB = 0.45359237


def _works(turn_by: float, gyros: int) -> list[int]:
    return [engine.QUICKEST_MIN + i for i, most in enumerate(needs(turn_by)) if most < gyros * engine.GYRO_NMS]


def test_the_page_starts_with_a_turn_upside_down_in_eighty_minutes() -> None:
    assert astuple(PAGE) == (180, 80, 4, "on")
    assert course(PAGE).capacity_nms == 19_040
    assert course(PAGE).full_s is None
    assert f"{INERTIA / 1e6:.1f}" == "37.9"
    assert f"{math.tau / engine.ORBIT_RAD_S / 60:.0f}" == "91"


def test_two_large_shares_leave_a_small_rest() -> None:
    times = [60 * i for i in range(81)]
    shown = [moment(PAGE, t) for t in times]
    assert [round(max(m.given_nms for m in shown), -2), round(max(m.turning_nms for m in shown), -2)] == [
        60_400,
        49_600,
    ]
    assert round(course(PAGE).most_nms, -2) == 14_800
    half = moment(PAGE, 2400)
    assert (half.angle_deg, half.rate_deg_min) == (pytest.approx(90), pytest.approx(4.5))
    # Up to upright gravity drives the turn, from there on it brakes it.
    assert all(m.pull_nm > 0 for m in shown[1:40])
    assert all(m.pull_nm < 0 for m in shown[41:80])
    assert course(PAGE).held_nms[-1] == pytest.approx(0, abs=1e-6)


def test_the_gyros_alone_turn_it_by_less_than_two_degrees_a_minute() -> None:
    assert f"{60 * math.degrees(FULL / INERTIA):.1f}" == "1.7"


def test_the_turn_works_neither_quickly_nor_slowly() -> None:
    four = _works(180, 4)
    assert four == list(range(73, 87))
    assert _works(180, 3) == [82]
    assert _works(180, 2) == []
    # Upright, the second half is missing: never, on this path.
    assert _works(90, 4) == []
    quick, slow = course(replace(PAGE, minutes=60)).full_s, course(replace(PAGE, minutes=120)).full_s
    assert quick is not None
    assert slow is not None
    assert [f"{t / 60:.0f}" for t in (quick, slow)] == ["12", "41"]
    # Too quick: the turning has filled them; too slow: gravity.
    assert moment(replace(PAGE, minutes=60), quick).tilt_deg == pytest.approx(-90, abs=1e-3)
    assert moment(replace(PAGE, minutes=120), slow).tilt_deg == pytest.approx(90, abs=1e-3)


def test_without_gravity_it_takes_more_than_three_hours_on_this_path() -> None:
    # The path is twice as fast in the middle as on average; a turn at an even rate would take half as long.
    shortest = 2 * INERTIA * math.pi / FULL / 60
    assert f"{shortest:.1f}" == "208.5"
    assert course(Turn(minutes=208, pull="off")).full_s is not None
    assert course(Turn(minutes=209, pull="off")).full_s is None


def test_gravity_fills_the_gyros_of_a_station_held_aslant() -> None:
    aslant = course(Turn(angle_deg=45, minutes=30)).hold_nm
    assert f"{aslant:.1f}" == "57.4"
    assert f"{FULL / aslant / 60:.1f}" == "5.5"
    # At one metre from the nut: the weight of just under 6 kg.
    assert 5.8 < aslant / 9.80665 < 6
    assert f"{FULL / (aslant * math.sin(math.radians(2))) / 3600:.1f}" == "2.6"
    for angle in (90.0, 180.0):
        assert course(Turn(angle_deg=angle)).hold_nm == 0
    assert all(course(Turn(angle_deg=float(a))).hold_nm <= aslant for a in range(10, 181, 5))


def test_a_small_turn_works_but_cannot_be_held() -> None:
    turn = Turn(angle_deg=10, minutes=30)
    full = course(turn).full_s
    assert full is not None
    assert f"{full / 60:.0f}" == "31"
    assert moment(turn, full).held_nms == pytest.approx(FULL)


def test_the_balance_is_tilted_by_eight_degrees() -> None:
    assert f"{engine.equilibrium_deg():.1f}" == "8.2"


@pytest.mark.parametrize(
    "turn", [PAGE, Turn(minutes=120), Turn(angle_deg=45, minutes=30), Turn(angle_deg=150, minutes=70)]
)
def test_the_equation_of_motion_gives_the_same_momentum(turn: Turn) -> None:
    """``Ḣ = M − J·θ̈``, stepped, with the turn's acceleration written out and the tensor turned by hand."""
    span, whole = 60 * turn.minutes, math.radians(turn.angle_deg)
    along, upright, skew = (v * engine.SLUG_FT2 for v in (engine.ALONG, engine.UPRIGHT, engine.SKEW))
    askew = math.radians(engine.equilibrium_deg())
    steps = 20_000
    dt, held, worst = span / steps, 0.0, 0.0
    for i in range(steps):
        tau = (i + 0.5) / steps
        angle = whole * (tau - math.sin(math.tau * tau) / math.tau) + askew
        # Down in the station's own axes, and 3n² times down cross the tensor times down.
        x, z = math.sin(angle), math.cos(angle)
        torque = 3 * engine.ORBIT_RAD_S**2 * (x * (skew * x + upright * z) - z * (along * x + skew * z))
        held += (torque - INERTIA * whole * math.tau / span**2 * math.sin(math.tau * tau)) * dt
        worst = max(worst, abs(held))
    shown = course(turn)
    assert held == pytest.approx(shown.held_nms[-1], abs=2)
    assert worst == pytest.approx(shown.most_nms, rel=1e-3)


def test_every_turn_ends_as_the_status_line_says() -> None:
    """Held to the end and not in balance, the gyros are full within the half hour; in balance they are empty; and filled the other way it
    is the turning or, late in a long turn, gravity that pulls back."""
    back = 0
    for angle in range(10, 181, 10):
        for minutes in range(20, 241, 4):
            for pull in ("on", "off"):
                turn = Turn(angle_deg=angle, minutes=minutes, pull=pull)
                shown = course(turn)
                if shown.full_s is None:
                    assert shown.hold_nm == 0
                    assert shown.held_nms[-1] == pytest.approx(0, abs=1e-6)
                    continue
                assert shown.full_s <= 60 * minutes + engine.HOLD_S
                now = moment(turn, shown.full_s)
                assert abs(now.tilt_deg) == pytest.approx(90, abs=1e-3)
                if now.held_nms < 0 and -now.given_nms > now.turning_nms:
                    back += 1
                    assert angle > 90
                    assert now.pull_nm < 0
    assert back > 0


@pytest.mark.parametrize("change", [{"gyros": 2}, {"gyros": 3}])
def test_fewer_gyros_hold_less_of_the_same_turn(change: dict[str, int]) -> None:
    fewer = course(replace(PAGE, **change))  # type: ignore[arg-type]
    assert fewer.capacity_nms == change["gyros"] * engine.GYRO_NMS
    assert fewer.most_nms == course(PAGE).most_nms


def test_what_the_page_says_of_the_real_station_is_what_the_sources_say() -> None:
    assert f"{MASS_LB * KG_PER_LB / 1000:.0f}" == "211"
    assert f"{FUEL_LB * KG_PER_LB:.0f}" == "50"
    assert 2.7 < FLOWN_S / 3600 < 2.8
    assert (FLOWN_SHARE, FLOWN_GYROS) == (76, 3)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"angle_deg": 9}, "angle_deg must be 10 to 180"),
        ({"minutes": 241}, "minutes must be 20 to 240"),
        ({"minutes": math.nan}, "minutes must be 20 to 240"),
        ({"gyros": 1}, "gyros must be 2, 3 or 4"),
        ({"pull": "half"}, "pull must be on or off"),
    ],
)
def test_what_is_out_of_bounds_is_refused(change: dict[str, float], says: str) -> None:
    with pytest.raises(ValueError, match=re.escape(says)):
        replace(PAGE, **change)  # type: ignore[arg-type]


@pytest.mark.parametrize("t_s", [-1, 6601, math.nan])
def test_no_moment_outside_the_run(t_s: float) -> None:
    with pytest.raises(ValueError, match="t_s must be 0 to 6600"):
        moment(PAGE, t_s)


@pytest.mark.parametrize("code", CODES)
def test_every_language_states_the_same_figures(code: str) -> None:
    text = (LOCALES / f"{code}.json").read_text(encoding="utf-8")
    words: dict[str, dict[str, str]] = json.loads(text)["experiments"]["spacegyros"]
    comma = code in ("es", "fr", "it", "hu")
    parted = "," if code in ("en", "zh") else "\u00a0"
    # In Chinese large numbers are counted in ten thousands.
    millions = "3790" if code == "zh" else "37.9"
    stated = {
        ("at", "station"): ["6600"],
        ("model", "intro"): ["211", "2007"],
        ("model", "limit"): ["4760", "90", "19040"],
        ("model", "why"): ["45", "57.4", "6", "5.5", "1", "2.6"],
        ("model", "empty"): ["180", "90", "20", "240"],
        ("model", "real"): ["8.2", "8.5", "8"],
        ("computed", "numbers"): [millions, "91"],
        ("computed", "integral"): [str(engine.PIECES)],
        ("computed", "without"): ["180", "208.5"],
        ("sweet", "answer"): ["1.7"],
        ("sweet", "gravity"): ["180", "80", "4.5"],
        ("sweet", "parts"): ["180", "80", "60400", "49600", "14800"],
        ("sweet", "window"): ["60", "12", "120", "41", "73", "86", "82"],
        ("sweet", "flown"): ["180", "10000", "2.7", "76", "50"],
    }
    for (part, key), figures in stated.items():
        plain = re.sub(rf"(?<=\d){parted}(?=\d{{3}}(?!\d))", "", words[part][key])
        found = set(re.findall(r"\d+(?:[.,]\d+)?", plain))
        assert {f.replace(".", ",") if comma else f for f in figures} <= found, f"{part}.{key}"


def test_the_checks_hold() -> None:
    shown = results("spacegyros")
    assert [r.key for r in shown] == ["capacity", "torque", "balance", "hold", "still", "back"]
    for r in shown:
        assert r.deviation <= r.tolerance, r.key
    assert [f"{r.expected:.5g}" for r in shown] == ["18981", "258", "8.5", "57.429", "18999", "0"]
    assert f"{(2 * 57.4294 / (3 * engine.ORBIT_RAD_S**2)) / 1e6:.1f}" == "29.1"
