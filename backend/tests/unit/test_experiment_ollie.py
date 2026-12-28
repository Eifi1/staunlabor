"""The board sticks to the feet (the page ``ollie``): the figures its texts state, the strike against the laws of impact, the levelled board
against the motion's own differences, when the legs fit and when not, the refusals and the check cases."""

import itertools
import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import ollie as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments.skateboard_ollie import (
    BASE_M,
    BOUNCE,
    DROP_M,
    FLAT_M,
    G0,
    INERTIA_KG_M2,
    LEGS_M,
    MASS_KG,
    PANELS,
    TAIL_DEG,
    TAIL_M,
    TRUCK_M,
    WHEEL_M,
    Ollie,
    figures,
    moment,
    strike,
)

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/ollie"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
PAGE = Ollie()
#: The study: its year, its strike, degrees a second, the heights of its board and of its rider's jump, m. Wikipedia, "Ollie
#: (skateboarding)": Gelfand's year and Mullen's.
STUDY_YEAR, STUDY_DEG_S, STUDY_BOARD_M, STUDY_JUMP_M = 2023, 1082, 0.876, 0.266
GELFAND, MULLEN = 1978, 1982


def level_cm(**change: float) -> float | None:
    level = figures(replace(PAGE, **change)).level_m
    return None if level is None else 100 * level


def test_the_strike_of_the_pages_jump() -> None:
    hit = strike(PAGE.tail_m_s)
    assert (PAGE.tail_m_s, PAGE.grip, 100 * PAGE.jump_m, BOUNCE) == (2.3, 0.8, 20, 0.8)
    assert (
        f"{hit.steep_deg:.0f} {hit.rise_before_m_s:.1f} {hit.rise_after_m_s:.1f} {hit.impulse_ns:.1f}"
        == "34 1.8 2.9 2.7"
    )
    # More than half of the rise is there before the blow: the kick gives it, not the ground alone.
    assert hit.rise_before_m_s > hit.rise_after_m_s / 2
    assert f"{hit.turn_before_deg_s:.0f} {hit.turn_after_deg_s:.0f}" == "634 167"


def test_the_pages_jump() -> None:
    shown = figures(PAGE)
    assert shown.level_s is not None and shown.level_m is not None and shown.legs_m is not None
    assert f"{shown.level_s:.2f} {100 * shown.level_m:.0f} {100 * shown.legs_m:.0f}" == "0.26 45 82"
    assert shown.level_s < shown.air_s
    assert LEGS_M[0] < shown.legs_m < LEGS_M[1]
    steepest = max(moment(PAGE, shown.level_s * k / 500).tilt_deg for k in range(501))
    assert f"{steepest:.0f}" == "40"
    # The legs reach at that moment, and here until the board is down; a rider who jumps 10 cm higher loses it on the way.
    for jump, held in ((PAGE, True), (replace(PAGE, jump_m=0.3), False)):
        ends = figures(jump)
        last = moment(jump, ends.down_s)
        assert LEGS_M[0] < (ends.legs_m or 0) < LEGS_M[1]
        assert (last.rider_m - last.height_m - DROP_M < LEGS_M[1]) is held
    # Of 100 N there.
    down, back = 100 * math.cos(math.radians(steepest)), 100 * PAGE.grip * math.sin(math.radians(steepest))
    assert f"{down:.0f} {back:.0f}" == "76 52"
    assert f"{math.degrees(math.atan(1 / PAGE.grip)):.0f}" == "51"
    # The board's centre of mass rises further than the rider's.
    top = max(moment(PAGE, shown.down_s * k / 500).height_m for k in range(501))
    assert top - (WHEEL_M + TRUCK_M - DROP_M) > 2 * PAGE.jump_m
    assert moment(PAGE, shown.air_s / 2).rider_m - moment(PAGE, 0).rider_m == pytest.approx(PAGE.jump_m)


def test_without_a_front_foot_the_board_turns_past_the_vertical() -> None:
    free = replace(PAGE, foot_n=0.0)
    shown = figures(free)
    assert (shown.level_s, shown.level_m, shown.legs_m) == (None, None, None)
    assert f"{moment(free, shown.down_s).tilt_deg:.0f}" == "121"


def test_too_gently_and_too_hard() -> None:
    assert level_cm(foot_n=6.15) is None
    assert level_cm(foot_n=6.2) is not None
    best = max((level_cm(foot_n=n / 10) or 0, n / 10) for n in range(60, 1001))
    assert f"{best[0]:.0f} {best[1]:.0f}" == "46 16"
    hard = figures(replace(PAGE, foot_n=50.0))
    assert f"{level_cm(foot_n=50.0):.0f}" == "35"
    assert (hard.level_s or 0) < (figures(PAGE).level_s or 0)
    assert f"{level_cm(grip=0.0):.0f}" == "32"


def test_the_studys_strike_on_the_pages_board() -> None:
    back = (FLAT_M - BASE_M) / 2 + TAIL_M * math.cos(math.radians(TAIL_DEG))
    up = TRUCK_M + TAIL_M * math.sin(math.radians(TAIL_DEG))
    tail = math.radians(STUDY_DEG_S) * math.sqrt(back**2 + up**2 - WHEEL_M**2)
    assert strike(tail).turn_before_deg_s == pytest.approx(STUDY_DEG_S)
    shown = figures(replace(PAGE, tail_m_s=tail, jump_m=STUDY_JUMP_M))
    assert f"{100 * (shown.level_m or 0):.0f}" == "116"
    assert (shown.legs_m or 0) < LEGS_M[0]


@pytest.mark.parametrize("tail", [1.0, 2.3, 4.0])
def test_the_tail_comes_back_with_its_share_of_the_speed(tail: float) -> None:
    hit = strike(tail)
    steep = math.radians(hit.steep_deg)
    # The tip from the centre of mass, along the ground and upwards: it stands on the ground.
    along = FLAT_M / 2 + TAIL_M * math.cos(math.radians(TAIL_DEG))
    over = DROP_M + TAIL_M * math.sin(math.radians(TAIL_DEG))
    assert hit.height_m - along * math.sin(steep) + over * math.cos(steep) == pytest.approx(0, abs=1e-12)
    lever = along * math.cos(steep) + over * math.sin(steep)
    before = hit.rise_before_m_s - math.radians(hit.turn_before_deg_s) * lever
    after = hit.rise_after_m_s - math.radians(hit.turn_after_deg_s) * lever
    assert before == pytest.approx(-tail)
    assert after == pytest.approx(BOUNCE * tail)
    # The blow gives the momentum, and the loss is what is missing of the energy.
    assert MASS_KG * (hit.rise_after_m_s - hit.rise_before_m_s) == pytest.approx(hit.impulse_ns)

    def energy(rise: float, turn: float) -> float:
        return MASS_KG * rise**2 / 2 + INERTIA_KG_M2 * math.radians(turn) ** 2 / 2

    lost = energy(hit.rise_before_m_s, hit.turn_before_deg_s) - energy(hit.rise_after_m_s, hit.turn_after_deg_s)
    assert lost == pytest.approx(hit.lost_j)


@pytest.mark.parametrize("change", [{}, {"foot_n": 50.0}, {"grip": 0.0}, {"tail_m_s": 4.0, "foot_n": 8.0}])
def test_the_foot_gives_the_accelerations_of_the_motion(change: dict[str, float]) -> None:
    """Height and tilt by second differences against the forces the page prints."""
    jump, h = replace(PAGE, **change), 1e-3
    level = figures(jump).level_s
    assert level is not None
    for share in (0.2, 0.5, 0.9):
        before, now, after = (moment(jump, share * level + dt) for dt in (-h, 0, h))
        tilt = math.radians(now.tilt_deg)
        force = jump.foot_n * (jump.grip * math.sin(tilt) - math.cos(tilt))
        rises = (after.height_m - 2 * now.height_m + before.height_m) / h**2
        assert rises == pytest.approx(force / MASS_KG - G0, abs=1e-2)
        turns = math.radians(after.tilt_deg - 2 * now.tilt_deg + before.tilt_deg) / h**2
        assert turns == pytest.approx(-jump.foot_n * jump.foot_m / INERTIA_KG_M2, rel=1e-4)


def test_the_catch_stops_the_turning_and_costs_speed() -> None:
    h, level = 1e-6, figures(PAGE).level_s
    assert level is not None
    late, at, on = (moment(PAGE, level + dt) for dt in (-h, 0, h))
    assert at.tilt_deg == on.tilt_deg == 0
    turning = math.radians(late.tilt_deg) / h
    slower = (at.height_m - late.height_m) / h - (on.height_m - at.height_m) / h
    assert slower == pytest.approx(INERTIA_KG_M2 * turning / (MASS_KG * FLAT_M / 2), rel=1e-3)


def test_the_rider_lands_where_he_left_and_stands() -> None:
    jump = replace(PAGE, jump_m=0.05)
    shown = figures(jump)
    assert shown.level_s is not None
    assert shown.air_s < shown.level_s
    assert moment(jump, shown.air_s + 0.1).rider_m == pytest.approx(moment(jump, 0).rider_m)


def test_legs_too_short_and_too_long() -> None:
    assert (figures(replace(PAGE, tail_m_s=3.5)).legs_m or 9) < LEGS_M[0]
    assert (figures(replace(PAGE, tail_m_s=1.0)).legs_m or 0) > LEGS_M[1]


def test_every_board_comes_down_again_and_none_is_level_under_the_ground() -> None:
    ends = ((1.0, 1.7, 4.0), (0.0, 7.0, 20.0, 100.0), (0.1, 0.285), (0.0, 1.5))
    for tail, push, place, grip in itertools.product(*ends):
        jump = Ollie(tail, push, place, grip)
        shown = figures(jump)
        hit = strike(tail)
        # Inside the time that is searched.
        assert (
            0 < shown.down_s < 2 * (hit.rise_after_m_s + math.sqrt(hit.rise_after_m_s**2 + 2 * G0 * hit.height_m)) / G0
        )
        assert shown.level_m is None or shown.level_m > 0


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"tail_m_s": 0.9}, "tail_m_s must be 1 to 4"),
        ({"foot_n": math.nan}, "foot_n must be 0 to 100"),
        ({"foot_m": 0.3}, "foot_m must be 0.1 to 0.285"),
        ({"grip": -0.1}, "grip must be 0 to 1.5"),
        ({"jump_m": 0.6}, "jump_m must be 0 to 0.5"),
    ],
)
def test_it_refuses_what_the_page_does_not_give(change: dict[str, float], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


@pytest.mark.parametrize("t", [-0.01, 3.1, math.nan])
def test_it_refuses_a_moment_outside_the_jump(t: float) -> None:
    with pytest.raises(ValueError, match="t_s must be 0 to 3"):
        moment(PAGE, t)


def test_the_checks_hold_and_have_the_values_the_docs_state() -> None:
    held = {r.key: r for r in results("ollie")}
    assert all(r.deviation <= r.tolerance for r in held.values())
    assert [r.key for r in held.values() if r.derived] == ["kept", "level"]
    said = {"turning": "285.556", "rise": "4.979", "loss": "1.803", "rider": "2.284", "kept": "2.917", "level": "0.451"}
    assert {key: f"{r.measured:.3f}" for key, r in held.items()} == said
    assert f"{100 * held['loss'].deviation:.1f}" == "1.4"
    quotes = " ".join(source.quote for case in checks.CASES for source in case.sources)
    for figure in ("1082 to 286", "3 to 5 m", "e = 0.8", "2.377 0.122 1.778", "0.266 2.261", "0.444, 0.13"):
        assert figure in quotes


@pytest.mark.parametrize("code", CODES)
def test_the_figures_stand_in_every_language(code: str) -> None:
    words = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf8"))["experiments"]["ollie"]
    comma = code in ("es", "fr", "it", "hu")

    def has(text: str, *figures_: str) -> None:
        for figure in figures_:
            assert (figure.replace(".", ",") if comma else figure) in text, f"{code}: {figure}"

    model, computed, sweet = words["model"], words["computed"], words["sweet"]
    has(words["at"]["history"], str(GELFAND), str(MULLEN))
    has(model["blow"], "0.8")
    has(model["numbers"], "2.3", "34", "1.8", "2.7", "2.9", "634", "167")
    has(model["foot"], "121")
    has(model["grip"], "0.8", "51", "40", "100", "76", "52")
    has(model["rider"], "20", "45", "82")
    has(model["chosen"], "2.377", "0.122", "46.6", "1.13", str(STUDY_YEAR))
    assert (MASS_KG, INERTIA_KG_M2, LEGS_M) == (2.377, 0.122, (0.466, 1.13))
    has(computed["tilt"], "0.26")
    has(computed["height"], str(PANELS))
    has(computed["left_out"], f"{100 * DROP_M:.1f}")
    has(computed["study"], f"{100 * STUDY_BOARD_M:.0f}", f"{100 * STUDY_JUMP_M:.0f}", str(STUDY_DEG_S), "116")
    has(sweet["force"], "6.2", "16", "46", "50", "35")
    has(sweet["glue"], "32", "45")
    has(words["symbols"]["g"], f"{G0:.2f}")
