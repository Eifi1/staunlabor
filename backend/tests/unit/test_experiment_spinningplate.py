"""The plate on a stick (the page ``spinningplate``): the figures its texts state, the least turning against the run itself, the run
against the energy and the angular momentum about the upright, the plate that hangs, the refusals and the checks."""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import plate_spinning as e

pytestmark = pytest.mark.unit

PAGE = e.Plate()
G = 9.80665
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/spinningplate"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")


def needed(**change: object) -> float:
    return e.figures(replace(PAGE, **change), 0.0).needed_turns_s


def slides_off(plate: e.Plate, seconds: int = 60) -> tuple[float | None, float, float]:
    """When it slides off (None: not in that time), its turning then, and the furthest it leaned, looked at every 10 ms."""
    motion, most = e.start(plate), 0.0
    for k in range(1, 100 * seconds + 1):
        motion = e.advance(plate, motion, 10)
        most = max(most, e.tilt_deg(motion))
        if motion.off:
            return k / 100, e.turning(plate, motion), most
    return None, e.turning(plate, motion), most


def test_the_page_s_plate_needs_0_84_turns_a_second_more_the_higher_its_middle_lies():
    assert (PAGE.turns_s, PAGE.height_m, PAGE.radius_m, PAGE.shape, PAGE.point_m) == (3, 0.01, 0.12, "disc", 0.003)
    assert f"{needed():.2f}" == "0.84" and f"{needed() * math.tau:.1f}" == "5.3"
    assert [f"{needed(height_m=h):.2f}" for h in (0.0025, 0.02, 0.04)] == ["0.42", "1.24", "2.00"]
    # A quarter of the height: about half.
    assert needed(height_m=0.0025) / needed() == pytest.approx(0.5, abs=0.01)
    assert f"{needed(shape='hoop'):.2f}" == "0.59"
    # A wider plate needs less.
    assert f"{needed(radius_m=0.2):.2f}" == "0.50"
    # The drawing's chart keeps inside its frame of 2.5 turns a second.
    assert needed(height_m=0.05) < 2.5


@pytest.mark.parametrize("shape", e.SHAPES)
def test_a_plate_whose_middle_hangs_or_lies_on_the_point_needs_no_turning(shape: str):
    for height in (-0.03, -0.001, 0.0):
        plate = replace(PAGE, height_m=height, shape=shape, turns_s=0.5)
        assert e.figures(plate, 0.0).needed_turns_s == 0
        assert e.figures(plate, 0.5).left_s is None
        off, turns, most = slides_off(plate, 20)
        assert off is None and most < 5 and turns == pytest.approx(0, abs=1e-5)


def test_it_loses_0_13_turns_a_second_each_second_and_slides_off_after_17_8_s():
    f = e.figures(PAGE, 3.0)
    assert f"{f.loss_turns_s2:.2f}" == "0.13" and f"{f.left_s:.1f}" == "16.6"
    off, turns, most = slides_off(PAGE)
    assert f"{off:.1f}" == "17.8" and turns < f.needed_turns_s and f"{most:.0f}" == "27"
    assert f"{e.figures(replace(PAGE, point_m=0.006), 3.0).left_s:.1f}" == "8.3"
    assert slides_off(replace(PAGE, turns_s=0.0))[0] == 0.64
    # The limit is the slope on which wood begins to slide on wood.
    assert f"{math.degrees(math.atan(e.STICKING)):.0f}" == "27"


def test_the_run_itself_finds_the_least_turning():
    """A small lean, no rubbing: just above the least turning it stays small, just below it grows."""
    still = replace(PAGE, point_m=0.0, lean_deg=0.05)
    above = slides_off(replace(still, turns_s=1.02 * needed()), 20)[2]
    below = slides_off(replace(still, turns_s=0.98 * needed()), 20)[2]
    assert above < 0.5 and below > 20


def test_a_plate_set_down_at_10_degrees_needs_about_6_percent_more():
    tilted = replace(PAGE, point_m=0.0, lean_deg=10.0)
    assert slides_off(replace(tilted, turns_s=1.05 * needed()), 20)[0] is not None
    assert slides_off(replace(tilted, turns_s=1.06 * needed()), 20)[0] is None


def test_at_the_sliders_end_it_slides_off_before_its_turning_is_down_to_the_least_one():
    """The page's status has a line of its own for this: at 10° the least turning is not enough."""
    plate = replace(PAGE, turns_s=1.7, height_m=0.03, lean_deg=10.0)
    f = e.figures(plate, 1.7)
    off, turns, _ = slides_off(plate)
    assert f"{f.needed_turns_s:.2f} {f.left_s:.1f}" == "1.61 0.7"
    assert f"{off:.1f} {turns:.2f}" == "0.4 1.65"


def test_a_round_of_the_axis_is_the_run_s_own_and_goes_the_other_way_round_for_a_plate_that_hangs():
    for height in (0.01, -0.02):
        plate = replace(PAGE, height_m=height, point_m=0.0)
        motion, seen, turned = e.start(plate), 0.0, 0.0
        for _ in range(2000):
            before = motion
            motion = e.advance(plate, motion, 20)
            (x0, y0, _), (x1, y1, _) = before.axis, motion.axis
            turned += math.atan2(x0 * y1 - y0 * x1, x0 * x1 + y0 * y1)
            seen += 0.02
        one = e.figures(plate, 3.0).round_s
        assert one is not None
        assert seen / (abs(turned) / math.tau) == pytest.approx(one, rel=0.04)
        assert (turned > 0) == (height > 0)


def test_without_rubbing_the_energy_and_the_upright_part_of_the_angular_momentum_stay():
    plate = replace(PAGE, turns_s=0.8, point_m=0.0, lean_deg=5.0)
    along, across = 0.12**2 / 2, 0.12**2 / 4 + 0.01**2

    def kept(m: e.Motion) -> tuple[float, float]:
        spin = sum(a * b for a, b in zip(m.momentum, m.axis, strict=True))
        aside = sum(v * v for v in m.momentum) - spin**2
        return aside / (2 * across) + spin**2 / (2 * along) + G * 0.01 * m.axis[2], m.momentum[2]

    first = e.start(plate)
    last = e.advance(plate, first, 1500)
    assert e.tilt_deg(last) > 6 or e.tilt_deg(last) < 4.9
    assert kept(last) == pytest.approx(kept(first), rel=1e-9)


def test_spun_again_it_has_its_turning_back_and_staggers_as_before():
    late = e.advance(PAGE, e.start(PAGE), 5000)
    again = e.spun(PAGE, late)
    assert e.turning(PAGE, late) < 2.4
    assert e.turning(PAGE, again) == pytest.approx(3.0, rel=1e-12) and again.axis == late.axis


def test_one_that_slid_off_stays_as_it_was():
    off = e.advance(PAGE, e.start(replace(PAGE, turns_s=0.0)), 5000)
    assert off.off and e.advance(PAGE, off, 100) == off


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"turns_s": 31}, "turns_s must be 0 to 30"),
        ({"height_m": 0.3}, r"height_m must be -0\.1 to 0\.2"),
        ({"radius_m": 0}, r"radius_m must be 0\.03 to 0\.5"),
        ({"point_m": math.nan}, r"point_m must be 0 to 0\.02"),
        ({"lean_deg": 0}, r"lean_deg must be 0\.01 to 20"),
        ({"shape": "bowl"}, "one of: disc, hoop"),
    ],
)
def test_the_engine_refuses_what_no_plate_can_be(change: dict, says: str):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


@pytest.mark.parametrize("turns", [-0.1, 31, math.nan])
def test_the_figures_refuse_a_turning_out_of_bounds(turns: float):
    with pytest.raises(ValueError, match="0 to 30 turns a second"):
        e.figures(PAGE, turns)


def test_the_six_checks_hold_with_the_figures_their_words_state():
    found = {r.key: r for r in results("spinningplate")}
    assert list(found) == ["needed", "hoop", "lasts", "nod", "round", "hangs"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [r.derived for r in found.values()] == [True, True, True, False, False, True]
    assert f"{found['needed'].expected * math.tau:.2f}" == "5.29" and f"{found['needed'].expected:.3f}" == "0.842"
    assert f"{found['hoop'].expected * math.tau:.2f}" == "3.72"
    assert f"{found['lasts'].expected:.2f}" == "16.59"
    assert f"{found['nod'].expected:.0f}" == "23"
    assert f"{found['round'].measured:.2f}" == "1.88"
    assert f"{found['hangs'].expected:.3f}" == "0.897"
    loss = 2 / 3 * 0.3 * G * 0.003 / 0.0072
    assert f"{loss:.3f}" == "0.817" and f"{loss / math.tau:.3f}" == "0.130"


@pytest.mark.parametrize("code", CODES)
def test_the_texts_state_these_figures_in_every_language(code: str):
    comma = code in ("es", "fr", "it", "hu")
    text = (LOCALES / f"{code}.json").read_text(encoding="utf8").replace("\u00a0", " ")
    page = json.loads(text)["experiments"]["spinningplate"]
    figures = {
        ("sweet", "numbers"): ("0.84", "1.24", "2.00", "0.59", "20 cm", "0.50"),
        ("model", "least"): ("10°", "6"),
        ("model", "numbers"): ("0.0072", "0.0037", "5.3", "0.84", "2.5", "0.42"),
        ("model", "rub_numbers"): ("0.3", "0.13", "16.6", "17.8", "8.3"),
        ("model", "end"): ("27", "0.64"),
    }
    for (part, key), numbers in figures.items():
        for number in numbers:
            assert (number.replace(".", ",") if comma else number) in page[part][key], (part, key, number)
