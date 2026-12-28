"""The hit that turns (the page ``airhockeyspin``): the blow against a contact worked out in small steps, the books of momentum, turning and
energy, the figures the page's texts state, the lodged bullet, the refusals and the checks."""

import json
import math
import re
from dataclasses import replace
from itertools import product
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments.offcentre_hit import MASS_G, SHAPES, TRACK_MM, WAYS, WIDE_MM, Blow, Setup, blow

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/airhockeyspin"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
PAGE = Setup()
SWING = Setup(way="swing")
#: A bullet that sticks, as far as this model has one: light, and no bounce.
BULLET = Setup(way="swing", hammer_g=2, bounce=0)
SETUPS = [
    Setup(shape, way, offset, hammer, 75, bounce)
    for shape, way, offset, hammer, bounce in product(SHAPES, WAYS, (0, 7, 30, 45), (2, 100, 500), (0, 0.6, 1))
]


def struck(s: Setup) -> Blow:
    return blow(s, s.offset_mm)


def inertia(s: Setup) -> float:
    """g·m²."""
    return MASS_G * (WIDE_MM / 1000) ** 2 / (8 if s.shape == "disc" else 12)


def omega(after: Blow) -> float:
    return 2 * math.pi * after.turns / after.track_s


def test_the_page_starts_with_a_disc_struck_30_mm_beside_its_centre_by_the_same_push() -> None:
    assert Setup("disc", "push", 30, 100, 75, 0.6) == PAGE
    assert (MASS_G, WIDE_MM, TRACK_MM) == (50, 90, 600)


@pytest.mark.parametrize("shape", SHAPES)
@pytest.mark.parametrize("offset", [0, 15, 45])
def test_a_springy_contact_in_small_steps_gives_the_same_blow(shape: str, offset: float) -> None:
    """A stiff spring between hammer and body, no loss: the bodies' equations of motion, stepped until they part."""
    s = Setup(shape, "swing", offset, 100, 75, 1)
    m, big, b, turning = MASS_G, s.hammer_g, offset / 1000, inertia(s)
    u, v, w, squeezed, dt, stiff = 0.75, 0.0, 0.0, 0.0, 1e-7, 1e8
    while True:
        squeezed += (u - v - w * b) * dt
        if squeezed < 0:
            break
        force = stiff * squeezed
        u, v, w = u - force / big * dt, v + force / m * dt, w + force * b / turning * dt
    after = struck(s)
    assert after.flight_cm_s == pytest.approx(100 * v, rel=2e-3)
    assert omega(after) == pytest.approx(w, rel=2e-3, abs=1e-9)
    assert after.kept_mj == pytest.approx(big * u * u / 2, rel=5e-3, abs=1e-3)


@pytest.mark.parametrize("s", SETUPS)
def test_momentum_turning_and_energy_add_up(s: Setup) -> None:
    after = struck(s)
    coming = after.hammer_cm_s / 100
    left = coming - after.push_mns / s.hammer_g
    assert MASS_G * after.flight_cm_s / 100 == pytest.approx(after.push_mns)
    assert inertia(s) * omega(after) == pytest.approx(after.push_mns * s.offset_mm / 1000)
    # Newton's law of restitution at the place that is struck.
    assert after.spot_cm_s / 100 - left == pytest.approx(s.bounce * coming)
    assert after.flight_mj + after.spin_mj + after.kept_mj + after.heat_mj == pytest.approx(s.hammer_g * coming**2 / 2)
    # What the body gets is the push over the way its struck place gives: J times half that place's speed.
    assert after.flight_mj + after.spin_mj == pytest.approx(after.push_mns * after.spot_cm_s / 200)
    assert after.push_mns == pytest.approx((1 + s.bounce) * coming / (1 / s.hammer_g + 1 / after.answers_g))


@pytest.mark.parametrize("s", SETUPS)
def test_the_same_push_flies_as_fast_and_the_same_swing_never_faster(s: Setup) -> None:
    centre, beside = blow(s, 0), struck(s)
    assert centre.turns == 0
    assert centre.hammer_cm_s == pytest.approx(s.speed_cm_s)
    if s.way == "push":
        assert beside.flight_cm_s == pytest.approx(centre.flight_cm_s)
        assert beside.hammer_cm_s >= centre.hammer_cm_s - 1e-9
    else:
        assert beside.hammer_cm_s == pytest.approx(centre.hammer_cm_s)
        assert beside.flight_cm_s < centre.flight_cm_s or s.offset_mm == 0


def test_the_figures_of_the_start() -> None:
    centre, beside = blow(PAGE, 0), struck(PAGE)
    assert centre.push_mns == pytest.approx(40)
    assert centre.flight_cm_s == pytest.approx(80)
    assert beside.flight_cm_s == pytest.approx(80)
    assert round(beside.turns, 1) == 2.8
    assert round(beside.hammer_cm_s) == 119
    assert round(beside.spot_cm_s) == 151
    assert centre.spot_cm_s == pytest.approx(80)
    assert (round(centre.flight_mj, 1), round(beside.flight_mj, 1), round(beside.spin_mj, 1)) == (16, 16, 14.2)
    assert round(PAGE.hammer_g * (centre.hammer_cm_s / 100) ** 2 / 2, 1) == 28.1
    assert round(PAGE.hammer_g * (beside.hammer_cm_s / 100) ** 2 / 2, 1) == 71.3
    assert round(beside.answers_g, 1) == 26.5


def test_the_same_swing_of_the_start_gives_63_percent() -> None:
    centre, beside = blow(SWING, 0), struck(SWING)
    assert round(beside.flight_cm_s, 1) == 50.2
    assert round(100 * beside.flight_cm_s / centre.flight_cm_s) == 63
    heavy = replace(SWING, hammer_g=500)
    assert round(100 * struck(heavy).flight_cm_s / blow(heavy, 0).flight_cm_s) == 55


def test_the_turning_has_twice_the_flights_energy_at_the_discs_rim_and_three_times_at_the_bars_end() -> None:
    for shape, times in (("disc", 2), ("bar", 3)):
        after = struck(Setup(shape, offset_mm=45))
        assert after.spin_mj / after.flight_mj == pytest.approx(times)


def test_the_turns_on_the_way_do_not_depend_on_how_hard_the_blow_was() -> None:
    turns = struck(PAGE).turns
    for s in (SWING, BULLET, replace(PAGE, speed_cm_s=200), replace(PAGE, bounce=0)):
        assert struck(s).turns == pytest.approx(turns)


def test_a_light_hammer_that_does_not_bounce_is_the_lodged_bullet() -> None:
    centre, beside = blow(BULLET, 0), struck(BULLET)
    assert round(100 * beside.flight_cm_s / centre.flight_cm_s) == 97
    coming = BULLET.hammer_g * (BULLET.speed_cm_s / 100) ** 2 / 2
    assert (round(100 * centre.heat_mj / coming), round(100 * beside.heat_mj / coming)) == (96, 93)
    for s, after in ((BULLET, centre), (BULLET, beside)):
        # The centre of body and bullet together flies alike, wherever it struck: the bullet's momentum over both masses.
        bullet = s.speed_cm_s - 100 * after.push_mns / s.hammer_g
        common = (MASS_G * after.flight_cm_s + s.hammer_g * bullet) / (MASS_G + s.hammer_g)
        assert common == pytest.approx(s.hammer_g * s.speed_cm_s / (MASS_G + s.hammer_g))
        # It has lodged: it moves with the place it struck.
        assert bullet == pytest.approx(after.spot_cm_s)


def test_a_sixth_of_its_length_beside_the_centre_the_bars_far_end_stays() -> None:
    after = struck(Setup("bar", offset_mm=15))
    assert after.flight_cm_s - omega(after) * WIDE_MM / 20 == pytest.approx(0, abs=1e-9)


def test_the_engine_refuses_what_the_sliders_cannot_set() -> None:
    bad = (
        {"shape": "ring"},
        {"way": "kick"},
        {"offset_mm": -1},
        {"offset_mm": 46},
        {"hammer_g": 1},
        {"hammer_g": 501},
        {"speed_cm_s": 19},
        {"speed_cm_s": 201},
        {"bounce": 1.1},
        {"bounce": math.nan},
    )
    for change in bad:
        with pytest.raises(ValueError, match="must be"):
            replace(PAGE, **change)
    with pytest.raises(ValueError, match="offset_mm must be 0 to 45"):
        blow(PAGE, 50)


def test_every_check_case_holds() -> None:
    cases = results("airhockeyspin")
    assert [c.key for c in cases] == ["same", "three", "disc", "lump", "still", "ball"]
    for case in cases:
        assert case.deviation <= case.tolerance, case.key
    ball = next(c for c in cases if c.key == "ball")
    assert ball.derived
    assert round(ball.expected, 1) == 30.3
    # The source's sheet: 0.5 · 12 = 3.75 ω − 0.5 · (4 ± 5/12 · ω), then 5 v = 12 + (4 − 5/12 · ω). It writes 0.6 for the 6, takes the plus, and
    # divides 3.54 by 2.6 instead of the other way round: 1.36 rad/s and 3.09 m/s. All put right it is the page's 3.03.
    sheet, right = (3.75 - 5 / 24) / (0.6 + 2), (6 + 2) / (3.75 + 5 / 24)
    assert (round(sheet, 2), round((16 - 5 / 12 * sheet) / 5, 2)) == (1.36, 3.09)
    assert (round(right, 2), round((16 - 5 / 12 * right) / 5, 2)) == (2.02, 3.03)


#: What the prose may state, decimals with a point: the page's numbers, each asserted above or set by the page.
STATED = [
    "1",
    "2",
    "3",
    "16",
    "14.2",
    "26.5",
    "28.1",
    "30",
    "40",
    "45",
    "50",
    "55",
    "60",
    "63",
    "71.3",
    "75",
    "80",
    "90",
    "93",
    "96",
    "97",
    "100",
    "119",
    "151",
    "500",
    "0.6",
    "50.2",
]


@pytest.mark.parametrize("code", CODES)
def test_the_prose_states_no_number_that_is_not_held_here(code: str) -> None:
    words = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8"))["experiments"]["airhockeyspin"]
    for part in ("at", "sweet", "model", "computed", "energy", "chart"):
        text = re.sub(r"\{\{\w+\}\}", "", " ".join(words[part].values())).replace("\u00a0", " ")
        for number in re.findall(r"\d+(?:[.,]\d+)?", text):
            assert number.replace(",", ".") in STATED, f"{code} {part}: {number}"
