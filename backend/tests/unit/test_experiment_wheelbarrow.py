"""The wheelbarrow (the page ``wheelbarrow``): the figures its texts state, the kerb's law against the balance of forces and moments about
the edge, the best place against a search, the refusals and the checks."""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import wheelbarrow_lever as e

pytestmark = pytest.mark.unit

PAGE = e.Barrow()
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/wheelbarrow"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")


def at(place: float, way: str = "level", **change: float) -> e.BarrowFigures:
    return e.figures(replace(PAGE, load_m=place, way=way, **change))


def words(code: str) -> dict:
    """The page's own words, their hard spaces as plain ones."""
    text = (LOCALES / f"{code}.json").read_text(encoding="utf8").replace("\u00a0", " ")
    return json.loads(text)["experiments"]


def test_on_level_ground_the_hands_lift_188_n_at_40_cm_and_47_at_10():
    f = e.figures(PAGE)
    assert (PAGE.total_kg, PAGE.load_m, PAGE.hands_m, PAGE.wheel_m, PAGE.handle_m, PAGE.kerb_m) == (
        60,
        0.4,
        1.25,
        0.2,
        0.6,
        0.05,
    )
    assert f"{f.weight_n:.0f}" == "588" and f"{f.hand_n:.0f}" == "188" and f"{f.wheel_n:.0f}" == "400"
    assert f"{100 * f.hand_n / f.weight_n:.0f}" == "32"
    assert f"{at(0.1).hand_n:.0f}" == "47"
    # Over the axle the wheel has it all; midway to the hands it is half and half.
    assert at(0.0).hand_n == 0 and at(0.0).wheel_n == f.weight_n
    assert at(0.625).hand_n == pytest.approx(at(0.625).wheel_n, rel=1e-12)
    assert f.best_m == 0 and f.best_n == 0 and f.along_n == 0


def test_at_the_kerb_pulling_beats_pushing_unless_the_load_lies_far_back():
    push, pull = at(0.4, "push"), at(0.4, "pull")
    assert f"{push.hand_n:.0f}" == "493" and f"{push.up_n:.0f}" == "31" and f"{push.along_n:.0f}" == "492"
    assert f"{pull.hand_n:.0f}" == "390" and f"{pull.up_n:.0f}" == "276"
    near = at(0.1, "push")
    assert f"{near.hand_n:.0f}" == "685" and near.hand_n > near.weight_n
    assert f"{near.up_n:.0f}" == "-166"
    assert f"{at(0.1, 'pull').hand_n:.0f}" == "408"
    assert f"{at(0.8, 'push').hand_n:.0f}" == "392" and f"{at(0.8, 'pull').hand_n:.0f}" == "448"
    assert f"{push.lean_deg:.1f}" == "41.4"


def test_the_best_place_is_34_8_cm_pulling_74_5_pushing_389_n_both_times():
    push, pull = at(0.4, "push"), at(0.4, "pull")
    assert f"{100 * push.best_m:.1f}" == "74.5" and f"{100 * pull.best_m:.1f}" == "34.8"
    assert push.best_n == pytest.approx(pull.best_n, rel=1e-12) and f"{push.best_n:.0f}" == "389"
    for way, best in (("push", push), ("pull", pull)):
        assert at(best.best_m, way).hand_n == pytest.approx(best.best_n, rel=1e-12)


@pytest.mark.parametrize("way", e.WAYS)
@pytest.mark.parametrize(
    "barrow", [PAGE, e.Barrow(83, 0.37, 1.13, 0.19, 0.57, 0.06), e.Barrow(20, 0.7, 1.5, 0.25, 0.2, 0.08)]
)
def test_the_best_place_is_the_least_of_every_place_on_the_bed(way: str, barrow: e.Barrow):
    best = e.figures(replace(barrow, way=way))
    search = min(e.figures(replace(barrow, way=way, load_m=k / 1000)).hand_n for k in range(901))
    assert best.best_n <= search + 1e-9
    assert best.best_n == pytest.approx(search, rel=1e-4, abs=1e-9)
    assert 0 <= best.best_m <= 0.9


@pytest.mark.parametrize("way", ["push", "pull"])
@pytest.mark.parametrize("barrow", [PAGE, e.Barrow(83, 0.37, 1.13, 0.19, 0.57, 0.06), e.Barrow(120, 0.0, 1.0)])
def test_the_forces_balance_and_nothing_turns_about_the_edge(way: str, barrow: e.Barrow):
    """Forwards is +x, up is +y, the edge the origin: hands, weight and the edge's own force."""
    barrow = replace(barrow, way=way)
    f = e.figures(barrow)
    side = 1 if way == "push" else -1
    r, h = barrow.wheel_m, barrow.kerb_m
    axle = (-side * math.sqrt(r**2 - (r - h) ** 2), r - h)
    hand = (axle[0] - barrow.hands_m, axle[1] + barrow.handle_m - r)
    force = (side * f.along_n, f.up_n)
    turning = hand[0] * force[1] - hand[1] * force[0] - (axle[0] - barrow.load_m) * f.weight_n
    assert turning == pytest.approx(0, abs=1e-9 * f.weight_n)
    # The edge gives the rest, and it points at the axle.
    edge = (-force[0], f.weight_n - force[1])
    assert math.hypot(*edge) == pytest.approx(f.wheel_n, rel=1e-12)
    assert edge[0] * axle[1] - edge[1] * axle[0] == pytest.approx(0, abs=1e-9 * f.weight_n)


def test_a_kerb_of_naught_is_level_ground():
    for way in ("push", "pull"):
        flat, level = at(0.4, way, kerb_m=0.0), at(0.4)
        assert flat.hand_n == pytest.approx(level.hand_n, rel=1e-12) and flat.wheel_n == level.wheel_n


def test_a_larger_wheel_and_longer_handles_ask_less():
    assert at(0.4, "pull", wheel_m=0.25).hand_n < at(0.4, "pull").hand_n
    assert at(0.4, "push", wheel_m=0.25).hand_n < at(0.4, "push").hand_n
    assert at(0.4, hands_m=1.5).hand_n < at(0.4).hand_n


@pytest.mark.parametrize("way", ["push", "pull"])
def test_every_place_of_the_sliders_gives_an_answer(way: str):
    for hands in (1.0, 1.5):
        for wheel in (0.16, 0.25):
            for handle in (0.2, 0.65):
                for kerb in (0.01, 0.08):
                    f = e.figures(e.Barrow(150, 0.0, hands, wheel, handle, kerb, way))
                    assert f.along_n > 0 and math.isfinite(f.hand_n)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"total_kg": 0}, "total_kg must be 1 to 300"),
        ({"load_m": 1.0}, r"load_m must be 0 to 0\.9"),
        ({"hands_m": 0.5}, "hands_m must be 1 to 2"),
        ({"wheel_m": math.nan}, r"wheel_m must be 0\.1 to 0\.4"),
        ({"handle_m": 1.2}, r"handle_m must be 0\.1 to 1"),
        ({"kerb_m": -0.1}, r"kerb_m must be 0 to 0\.2"),
        ({"way": "over"}, "one of these ways: level, push, pull"),
        ({"kerb_m": 0.11}, "at most half the wheel's radius"),
    ],
)
def test_the_engine_refuses_what_no_barrow_can_be(change: dict, says: str):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_a_push_too_high_and_too_near_never_brings_the_wheel_up():
    with pytest.raises(ValueError, match="no push at handles so high"):
        e.figures(e.Barrow(hands_m=1.0, handle_m=0.9, kerb_m=0.1, way="push"))


def test_the_six_checks_hold_with_the_figures_their_words_state():
    found = {r.key: r for r in results("wheelbarrow")}
    assert list(found) == ["book", "ground", "school", "step", "handles", "least"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [r.derived for r in found.values()] == [False, False, False, False, True, True]
    assert [f"{found[key].expected:.0f}" for key in ("step", "handles", "least")] == ["519", "493", "389"]
    assert f"{100 * math.sqrt(0.2**2 - 0.15**2):.1f}" == "13.2"
    assert f"{math.sqrt(1 - 0.75**2):.3f}" == "0.661"


@pytest.mark.parametrize("code", CODES)
def test_the_texts_state_these_figures_in_every_language(code: str):
    comma = code in ("es", "fr", "it", "hu")
    text = words(code)
    page, cases = text["wheelbarrow"], text["checks"]["cases"]["wheelbarrow"]
    figures = {
        page["sweet"]["flat"]: ("188 N", "47 N"),
        page["sweet"]["kerb"]: ("685", "408 N", "34.8", "74.5", "389 N", "392 N", "448 N"),
        page["model"]["lever_numbers"]: ("588 N", "1.25", "188 N", "32", "400 N"),
        page["model"]["lean"]: ("41.4°",),
        page["model"]["kerb_numbers"]: ("493 N", "31 N", "390 N", "276 N", "166 N"),
        cases["handles"]["step"]: ("13.2", "492 N", "31 N", "493 N"),
        cases["least"]["step"]: ("588 N", "0.661"),
        cases["step"]["title"]: ("519 N",),
    }
    for sentence, numbers in figures.items():
        for number in numbers:
            assert (number.replace(".", ",") if comma else number) in sentence, (number, sentence)
