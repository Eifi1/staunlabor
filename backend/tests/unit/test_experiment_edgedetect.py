"""Nine numbers draw the outlines (``edgedetect``): the grids over the drawn pictures, the noise against a count of random draws, and
the figures the page states, in seven languages."""

from __future__ import annotations

import json
import math
import statistics
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import edgedetect as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import convolution_filter as engine
from staunlabor.domain.experiments import edgedetect_figures, edgedetect_filtered, edgedetect_picture

pytestmark = pytest.mark.unit

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
COMMA = ("es", "fr", "it", "hu")
HOUSE = engine.Setup()


def _with(kernel: str, **change) -> engine.Setup:
    weights, divisor = engine.KERNELS[kernel]
    return replace(HOUSE, weights=weights, divisor=divisor, **change)


def _row(kernel: str, name: str) -> list[float]:
    """The middle row's answers of a picture of stripes."""
    return list(edgedetect_filtered(_with(kernel, picture=name, x=3, y=2))[14:21])


def test_the_copy_leaves_the_picture_and_the_blur_its_average():
    house = edgedetect_picture("house")
    assert (house.width, house.height, len(house.greys)) == (48, 36, 1728)
    assert list(edgedetect_filtered(_with("copy"))) == list(house.greys)
    average = statistics.mean(edgedetect_filtered(_with("blur")))
    assert average == pytest.approx(statistics.mean(house.greys))
    assert average == pytest.approx(138.9, abs=0.05)


def test_the_blur_makes_differences_smaller_and_the_sharpening_makes_them_larger():
    spread = {name: statistics.pstdev(edgedetect_filtered(_with(name))) for name in ("copy", "blur", "sharpen")}
    assert spread["blur"] < spread["copy"] < spread["sharpen"]


def test_the_grids_that_keep_an_even_area_add_up_to_one_and_the_edge_finders_to_nought():
    sums = {name: sum(weights) / divisor for name, (weights, divisor) in engine.KERNELS.items()}
    assert sums == {"copy": 1, "blur": 1, "sharpen": 1, "outline": 0, "upright": 0, "level": 0}


@pytest.mark.parametrize("kernel", ["outline", "upright", "level"])
def test_an_even_area_answers_with_nought_be_it_light_or_dark(kernel):
    for x, y in ((4, 4), (38, 7), (19, 10)):
        shown = edgedetect_figures(_with(kernel, x=x, y=y))
        assert len(set(shown.patch)) == 1
        assert (shown.answer, shown.drawn) == (0, 0)


def test_a_straight_edge_answers_with_its_step_and_a_level_one_is_missed():
    wall = edgedetect_figures(HOUSE)
    assert wall.patch == (150, 205, 205) * 3
    assert wall.answer == 55 == 205 - 150
    assert wall.edge == engine.Edge(55, 0, 55)
    # The wall's right end: the same edge the other way round, drawn the same.
    turned = edgedetect_figures(replace(HOUSE, x=30))
    assert (turned.answer, turned.drawn) == (-55, 55)
    # The house's foot: a level edge.
    foot = _with("upright", x=22, y=28)
    assert edgedetect_figures(foot).answer == 0
    assert edgedetect_figures(replace(foot, weights=engine.KERNELS["level"][0])).answer != 0


def test_the_level_grid_is_the_upright_one_given_a_quarter_turn():
    upright, level = engine.KERNELS["upright"][0], engine.KERNELS["level"][0]
    assert level == tuple(upright[3 * column + row] for row in range(3) for column in range(3))
    # Half a turn only changes the sign.
    assert all(grid[::-1] == tuple(-w for w in grid) for grid in (upright, level))


def test_a_slanting_edge_answers_six_per_cent_more_strongly_than_a_straight_one():
    roof = edgedetect_figures(_with("upright", x=14, y=10))
    assert set(roof.patch) == {150, 60}
    assert (abs(roof.edge.across), abs(roof.edge.down)) == (67.5, 67.5)
    assert roof.edge.strength == pytest.approx(95.5, abs=0.05)
    assert round(100 * (roof.edge.strength / 90 - 1)) == 6


def test_each_grid_leaves_the_disc_open_on_two_sides_and_both_together_close_it():
    disc = edgedetect_picture("disc")
    ends = {"left": (4, 12), "right": (20, 12), "top": (12, 4), "bottom": (12, 20)}
    found = {name: engine.edge(disc, *place) for name, place in ends.items()}
    assert [found[side].across for side in ("top", "bottom")] == [0, 0]
    assert [found[side].down for side in ("left", "right")] == [0, 0]
    assert all(one.strength == 140 for one in found.values())


def test_the_hard_edge_answers_more_strongly_than_the_soft_one():
    # The two rows of pixels as Wikipedia, "Edge detection", has them.
    assert engine.STRIPES["sharp"] == (5, 7, 6, 4, 152, 148, 149)
    assert engine.STRIPES["soft"] == (5, 7, 6, 61, 113, 148, 149)
    assert max(map(abs, _row("upright", "sharp"))) == 146
    assert max(map(abs, _row("upright", "soft"))) == 107


def test_the_answer_is_the_step_only_between_two_even_areas():
    for left, right in ((150, 205), (0, 255), (90, 20)):
        patch = (left, right, right) * 3
        weights, divisor = engine.KERNELS["upright"]
        assert sum(w * f for w, f in zip(weights, patch, strict=True)) / divisor == right - left
    # The soft edge is just as straight, and never answers with its whole step.
    row = engine.STRIPES["soft"]
    assert max(map(abs, _row("upright", "soft"))) < max(row) - min(row)


def test_the_upright_grid_tells_an_edge_from_noise_better_than_the_outlines():
    gains = {name: engine.gain(*engine.KERNELS[name]) for name in ("blur", "outline", "upright")}
    assert gains["blur"] == pytest.approx(1 / 3)
    assert gains["outline"] == pytest.approx(8.49, abs=0.005)
    assert gains["upright"] == pytest.approx(0.87, abs=0.005)
    # A straight edge of the step 55: three times and once.
    outline = edgedetect_figures(_with("outline")).answer
    assert outline == 3 * 55
    better = (55 / gains["upright"]) / (outline / gains["outline"])
    assert better == pytest.approx(3.3, abs=0.05)


@pytest.mark.parametrize("kernel", ["blur", "outline", "upright", "level"])
def test_the_noise_drawn_leaves_as_much_in_the_answers_as_the_formula_says(kernel):
    still = edgedetect_filtered(_with(kernel))
    noisy = edgedetect_filtered(_with(kernel, noise=10.0))
    inner = [n for n in range(len(still)) if 0 < n % 48 < 47 and 0 < n // 48 < 35]
    left = statistics.pstdev(noisy[n] - still[n] for n in inner)
    assert left / 10 == pytest.approx(engine.gain(*engine.KERNELS[kernel]), rel=0.08)


def test_the_noise_stays_within_black_and_white_and_is_the_same_every_time():
    loud = edgedetect_picture("house", 40.0)
    assert min(loud.greys) >= 0
    assert max(loud.greys) <= 255
    assert loud == edgedetect_picture.__wrapped__("house", 40.0)
    assert len(edgedetect_picture("soft", 5.0).greys) == 35


def test_an_answer_is_drawn_without_its_sign_only_if_the_weights_add_up_to_nought():
    assert engine.drawn(-67.5, engine.KERNELS["upright"][0]) == 68
    assert engine.drawn(-67.5, engine.KERNELS["sharpen"][0]) == 0
    assert engine.drawn(456, engine.KERNELS["outline"][0]) == 255


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"picture": "cat"}, "no such picture"),
        ({"noise": -1.0}, "0 to 40"),
        ({"noise": math.nan}, "0 to 40"),
        ({"weights": (1, 2)}, "nine numbers"),
        ({"weights": (10,) * 9}, "-9 to 9"),
        ({"weights": (0.5,) * 9}, "-9 to 9"),
        ({"divisor": 0}, "1 to 16"),
        ({"divisor": 1.5}, "1 to 16"),
        ({"x": 48}, "not in the picture"),
        ({"y": -1}, "not in the picture"),
        ({"picture": "disc", "y": 25}, "not in the picture"),
    ],
)
def test_the_engine_refuses_what_the_page_cannot_set(change, message):
    with pytest.raises(ValueError, match=message):
        replace(HOUSE, **change)


def test_the_check_cases_hold(monkeypatch):
    monkeypatch.setattr("staunlabor.domain.checks._registry", lambda: {"edgedetect": checks.CASES})
    found = {r.key: r for r in results("edgedetect")}
    wanted = {"place": 4.5, "even": 0, "average": 138.9, "step": 55, "slant": 95.5, "noise": 0.333}
    assert {key: r.expected for key, r in found.items()} == pytest.approx(wanted, abs=0.05)
    assert all(r.deviation <= case.tolerance for r, case in zip(found.values(), checks.CASES, strict=True))


@pytest.mark.parametrize("code", CODES)
def test_every_language_states_the_figures(code):
    text = (LOCALES / "exhibits/edgedetect" / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    words = json.loads(text)["experiments"]
    page, cases = words["edgedetect"], words["checks"]["cases"]["edgedetect"]

    def states(line: str, *values: float) -> None:
        for value in values:
            written = str(value).replace(".", ",") if code in COMMA else str(value)
            assert written in line, (written, line)

    states(page["at"]["pixels"], 0, 255)
    states(page["model"]["difference"], 150, 205, 55)
    # Wikipedia, "Sobel operator": the talk of 1968.
    states(page["model"]["upright"], 1968, 4)
    states(page["model"]["both"], 45, 6)
    states(page["model"]["compare"], 8.49, 0.87, 3.3)
    states(page["computed"]["pictures"], 48, 36)
    states(page["sweet"]["limits"], 146, 107)
    # Krizhevsky, Sutskever and Hinton, NIPS 2012: "96 kernels of size 11 × 11 × 3", "1.2 million training images".
    states(page["sweet"]["network"], 2012, 96, "11 × 11")
    assert "120 万" in page["sweet"]["network"] if code == "zh" else True
    if code != "zh":
        states(page["sweet"]["network"], 1.2)
    states(cases["place"]["why"], 4, 5, 4.5)
    states(cases["average"]["reads"], 1728)
    states(cases["average"]["why"], 138.9)
    states(cases["step"]["why"], 55)
    states(cases["slant"]["why"], 95.5, 90)
    states(cases["slant"]["step"], 67.5, 95.5)
    states(cases["noise"]["why"], 0.333)
    assert set(cases) == {case.key for case in checks.CASES}
    assert all(("step" in cases[case.key]) == case.derived for case in checks.CASES)
    assert set(page["pictures"]) == set(engine.SIZES)
    assert set(page["kernels"]) == {*engine.KERNELS, "own"}
