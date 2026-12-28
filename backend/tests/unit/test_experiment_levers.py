"""The three kinds of lever (the page ``levers``): the figures its texts state, the trade of force for way on every lever of the sliders,
the kinds by the order of the three points, the refusals and the checks."""

from __future__ import annotations

import itertools
import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import lever_classes as e

pytestmark = pytest.mark.unit

PAGE = e.Lever()
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/levers"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")


def tool(name: str) -> e.LeverFigures:
    return e.figures(e.Lever(*e.TOOLS[name]))


def words(code: str) -> dict:
    """The page's own words, their hard spaces as plain ones."""
    text = (LOCALES / f"{code}.json").read_text(encoding="utf8").replace("\u00a0", " ")
    return json.loads(text)["experiments"]


def test_the_page_starts_with_the_nutcracker_at_70_n_and_8_mm():
    assert (PAGE.across, PAGE.hand_cm, PAGE.load_cm) == e.TOOLS["nutcracker"] == (False, 14.0, 3.5)
    assert (PAGE.hand_n, PAGE.way_mm) == (70.0, 8.0)


@pytest.mark.parametrize(
    ("name", "kind", "gain", "load_n", "load_mm", "joint_n", "need", "cracks"),
    [
        ("scissors", 1, 2.0, 140, 4, 210, "137.0", False),
        ("nutcracker", 2, 4.0, 280, 2, 210, "68.5", True),
        ("tweezers", 3, 0.4, 28, 20, 42, "684.9", False),
    ],
)
def test_the_three_tools_give_the_figures_of_the_texts(
    name: str, kind: int, gain: float, load_n: float, load_mm: float, joint_n: float, need: str, cracks: bool
):
    f = tool(name)
    assert f.kind == kind and f.cracks is cracks and f"{f.need_n:.1f}" == need
    assert (f.gain, f.load_n, f.load_mm, f.joint_n) == pytest.approx((gain, load_n, load_mm, joint_n), rel=1e-12)
    assert f.work_j == pytest.approx(0.56, rel=1e-12)


def test_tweezers_ask_ten_times_the_nutcrackers_force_for_the_same_walnut():
    assert tool("tweezers").need_n / tool("nutcracker").need_n == pytest.approx(10, rel=1e-12)
    assert f"{e.WALNUT_N:.0f}" == "274" and f"{tool('tweezers').need_n:.0f}" == "685"


def test_the_order_of_the_three_points_makes_the_kind():
    assert [e.figures(replace(PAGE, load_cm=b)).kind for b in (3.5, 13.9, 14.0, 14.1)] == [2, 2, 0, 3]
    # With the pivot in the middle force can be gained or lost; at the hand's distance nothing is.
    assert [e.figures(e.Lever(True, 8.0, b)).gain for b in (4.0, 8.0, 16.0)] == [2.0, 1.0, 0.5]
    assert {e.figures(e.Lever(True, 8.0, b)).kind for b in (4.0, 8.0, 16.0)} == {1}


def test_what_is_gained_in_force_is_paid_in_way_on_every_lever():
    for across, a, b, n, s in itertools.product(
        (True, False), (3.0, 7.3, 16.0), (1.5, 7.3, 16.0), (5.0, 150.0), (2.0, 8.0)
    ):
        lever = e.Lever(across, a, b, n, s)
        f = e.figures(lever)
        # The moments, and the work at both places.
        assert n * a == pytest.approx(f.load_n * b, rel=1e-12)
        assert f.load_n * f.load_mm / 1000 == pytest.approx(f.work_j, rel=1e-12)
        # Both places turn through the same angle.
        turn = math.radians(f.turn_deg)
        assert (turn * 10 * a, turn * 10 * b) == pytest.approx((s, f.load_mm), rel=1e-12)
        # The forces on one arm add up to naught: the load pushes back outwards, the hand inwards.
        # Across the joint the arm runs on to the other side, and there both push the same way.
        push = f.load_n if across else -f.load_n
        assert abs(n + push) == pytest.approx(f.joint_n, rel=1e-12, abs=1e-9)
        # The kind and the gain agree.
        if f.kind == 2:
            assert f.gain > 1
        if f.kind == 3:
            assert f.gain < 1


def test_the_walnut_breaks_from_the_force_it_needs():
    need = e.figures(PAGE).need_n
    assert not e.figures(replace(PAGE, hand_n=need - 0.01)).cracks
    assert e.figures(replace(PAGE, hand_n=need + 0.01)).cracks


def test_the_chart_runs_from_four_times_to_half():
    assert [e.figures(e.Lever(False, 8.0, b)).gain for b in (2.0, 8.0, 16.0)] == [4.0, 1.0, 0.5]


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"hand_cm": 2.0}, "hand_cm must be 3 to 20"),
        ({"load_cm": 0.0}, "load_cm must be 1 to 20"),
        ({"hand_n": 400.0}, "hand_n must be 1 to 300"),
        ({"way_mm": math.nan}, "way_mm must be 1 to 10"),
    ],
)
def test_the_engine_refuses_what_is_out_of_bounds(change: dict, says: str):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_the_six_checks_hold_with_the_figures_their_words_state():
    found = {r.key: r for r in results("levers")}
    assert list(found) == ["nut", "joint", "scissors", "half", "way", "walnut"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [r.derived for r in found.values()] == [False] * 5 + [True]
    assert [f"{r.expected:.1f}" for r in found.values()] == ["613.9", "533.8", "140.0", "10.0", "16.0", "684.9"]
    assert f"{5.75 / 0.75:.2f}" == "7.67" and f"{18 * 4.4482216152605:.1f}" == "80.1"
    assert (f"{5.75 * 2.54:.1f}", f"{0.75 * 2.54:.1f}") == ("14.6", "1.9")


@pytest.mark.parametrize("code", CODES)
def test_the_texts_state_these_figures_in_every_language(code: str):
    comma = code in ("es", "fr", "it", "hu")
    text = words(code)
    page, cases = text["levers"], text["checks"]["cases"]["levers"]
    figures = {
        page["sweet"]["answer"]: ("70 N", "280 N", "28 N", "68.5 N", "685 N"),
        page["sweet"]["why"]: ("20 mm", "8 mm", "2 mm"),
        page["model"]["force_numbers"]: ("14 cm", "3.5 cm", "4 cm", "10 cm", "0.4", "8 cm"),
        page["model"]["way_numbers"]: ("70 N", "0.56 J", "280 N", "28 N", "140 N", "20 mm", "4 mm"),
        page["model"]["joint"]: ("210 N", "42 N"),
        page["model"]["left_out"]: ("274 N",),
        # The legend sets the unit beside the words, in brackets.
        page["symbols"]["W"]: ("273.96",),
        cases["nut"]["reads"]: ("7.67",),
        cases["nut"]["why"]: ("613.9 N",),
        cases["joint"]["why"]: ("533.8 N",),
        cases["scissors"]["title"]: ("140 N",),
        cases["way"]["title"]: ("16 mm",),
        cases["walnut"]["title"]: ("684.9 N",),
    }
    for sentence, numbers in figures.items():
        for number in numbers:
            written = number.replace(".", ",") if comma else number
            # Hungarian hangs its endings on: "20 mm-t"; the number and its unit stand all the same.
            assert written in sentence, (written, sentence)
