"""The golden ratio, measured: the engine against what its page states.

Every figure in the page's sentences is asserted here: the pentagram's three hits at every tolerance; the Parthenon's 14 lengths
and 91 pairs, its 2 hits at 2 %, how little a finer tolerance says of whole feet, the 4 of √3, the ratios 2.25, 1.72, 1.56 and 1.625; the chance of a pair
of sticks against a count over a fine grid and against many draws; two draws in three with a hit among ten sticks; the page's
texts held to these numbers; the refusals; and the checks.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import golden_ratio as e
from staunlabor.domain.experiments import goldenratio_figures

pytestmark = pytest.mark.unit

PHI = 1.618033988749895
STAR = e.Setup()
FRONT = e.Setup("parthenon")
STICKS = e.Setup("sticks")
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/goldenratio"

#: The places of the Parthenon's lengths: the widths, then the heights from one level to a higher one.
LOW_STEP, TOP_STEP = 0, 1
STEPS, TO_CAPITAL, TO_APEX = 4, 5, 7
STEP_TO_BEAM, STEP_TO_APEX, CAPITAL_TO_APEX = 9, 10, 12


def _hits(setup: e.Setup, tolerance: float, target: e.Target = "phi") -> list[tuple[int, int]]:
    return goldenratio_figures(replace(setup, tolerance_pct=tolerance, target=target)).hits


def _ratio(first: int, second: int) -> float:
    return goldenratio_figures(replace(FRONT, first=first, second=second)).ratio


def test_the_pentagram_s_line_is_cut_in_the_golden_ratio_three_times_over():
    shown = goldenratio_figures(STAR)
    assert shown.lengths == pytest.approx([1, 1 / PHI, 1 / PHI**2, 1 / PHI**3], abs=1e-12)
    assert shown.ratio == pytest.approx(PHI, abs=1e-12) and abs(shown.off_pct) < 1e-9
    for tolerance in (0.01, 0.1, 1.0, 2.0, 10.0):
        assert _hits(STAR, tolerance) == [(0, 1), (1, 2), (2, 3)]
    assert len(shown.ratios) == 6
    # Another ratio finds the golden one within a tenth of it, or nothing.
    assert len(_hits(STAR, 10, "threehalves")) == 3 and _hits(STAR, 2, "root2") == []


def test_the_longer_part_is_as_long_as_the_pentagon_s_side_and_the_triangles_are_alike():
    corners, near, far = e.pentagram()
    side = math.dist(corners[0], corners[1])
    whole = math.dist(corners[0], corners[2])
    assert side == pytest.approx(math.dist(corners[0], far), abs=1e-12)
    assert whole / side == pytest.approx(side / (whole - side), rel=1e-12)
    # Both cuts lie on the line, at the same distance from its two ends.
    assert math.dist(corners[0], near) == pytest.approx(math.dist(far, corners[2]), abs=1e-12)
    assert math.dist(near, corners[1]) == pytest.approx(math.dist(near, corners[0]), abs=1e-12)


def test_at_the_parthenon_it_depends_on_where_the_tape_lies():
    assert f"{_ratio(TOP_STEP, STEP_TO_BEAM):.2f}" == "2.25"
    assert f"{_ratio(TOP_STEP, STEP_TO_APEX):.2f}" == "1.72"
    assert f"{_ratio(TOP_STEP, TO_APEX):.2f}" == "1.56"
    assert _ratio(TOP_STEP, TO_APEX) < PHI < _ratio(TOP_STEP, STEP_TO_APEX)
    lengths = goldenratio_figures(FRONT).lengths
    assert lengths[TOP_STEP] == pytest.approx(30.88, abs=0.005)
    assert lengths[TO_APEX] == pytest.approx(19.81, abs=0.005)
    assert lengths[LOW_STEP] > lengths[TOP_STEP] and lengths[STEPS] == pytest.approx(6 * 0.3048)


def test_the_parthenon_s_two_hits_are_one_division():
    shown = goldenratio_figures(FRONT)
    assert (len(shown.lengths), len(shown.ratios)) == (14, 91)
    assert shown.hits == [(TO_CAPITAL, TO_APEX), (TO_CAPITAL, CAPITAL_TO_APEX)]
    assert _ratio(TO_APEX, TO_CAPITAL) == pytest.approx(1.625, rel=1e-12)
    assert _ratio(TO_CAPITAL, CAPITAL_TO_APEX) == pytest.approx(1.6, rel=1e-12)


def test_below_one_percent_the_rounding_to_whole_feet_decides_what_hits(monkeypatch: pytest.MonkeyPatch):
    # Rounded to whole feet, 65 feet are known to within 0.8 %, 40 to within 1.2 %.
    assert [f"{100 * 0.5 / feet:.1f}" for feet in (65, 40)] == ["0.8", "1.2"]
    assert _hits(FRONT, 0.4) == []
    # The outer columns are 10.43 m high (German Wikipedia, "Parthenon"), not 34 feet: now both hits stay at 0.4 %.
    ground, step, _, beam, apex = e.LEVELS_FT
    monkeypatch.setattr(e, "LEVELS_FT", (ground, step, step + 10.43 / 0.3048, beam, apex))
    assert _hits(FRONT, 0.4) == [(TO_CAPITAL, TO_APEX), (TO_CAPITAL, CAPITAL_TO_APEX)]


def test_another_ratio_hits_more_often_at_the_parthenon():
    assert len(_hits(FRONT, 2, "root3")) == 4 > len(_hits(FRONT, 2))


def test_sticks_drawn_by_lot_hit_as_often_as_the_formula_says():
    shown = goldenratio_figures(STICKS)
    assert len(shown.ratios) == 91 and f"{shown.expected:.2f}" == "2.25"
    assert f"{100 * shown.expected / 91:.2f}" == "2.47"
    # Every pair of a fine grid of lengths counted.
    grid = [(k + 0.5) / 1500 for k in range(1500)]
    hit = sum(abs(max(a, b) / min(a, b) / PHI - 1) <= 0.02 for a in grid for b in grid)
    assert hit / 1500**2 == pytest.approx(shown.expected / 91, rel=0.01)
    draws = [goldenratio_figures(e.Setup("sticks", 14, seed)) for seed in range(2000)]
    assert sum(len(d.hits) for d in draws) / 2000 == pytest.approx(2.25, abs=0.12)


def test_ten_sticks_have_a_hit_in_two_draws_of_three():
    draws = [goldenratio_figures(e.Setup("sticks", 10, seed)) for seed in range(4000)]
    assert len(draws[0].ratios) == 45
    assert sum(bool(d.hits) for d in draws) / 4000 == pytest.approx(2 / 3, abs=0.04)


def test_three_to_two_is_hit_eight_percent_more_often_than_the_golden_ratio():
    more = [goldenratio_figures(replace(STICKS, target=target)).expected for target in ("threehalves", "phi")]
    assert f"{100 * (more[0] / more[1] - 1):.0f}" == "8"


def test_the_sticks_lie_between_nothing_and_a_metre_and_a_draw_repeats():
    for seed in (0, 1, 9999):
        lengths = goldenratio_figures(e.Setup("sticks", 20, seed)).lengths
        assert len(lengths) == 20 and all(0 < long <= 1 for long in lengths)
        assert lengths == goldenratio_figures(e.Setup("sticks", 20, seed)).lengths


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_the_texts_have_the_model_s_numbers(code: str):
    page = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " "))
    words = page["experiments"]["goldenratio"]
    point = "." if code in ("de-CH", "en", "zh") else ","

    def says(text: str, *numbers: str) -> None:
        for number in numbers:
            assert number.replace(".", point) in text, (number, text)

    says(words["at"]["claim"], "1.618")
    says(words["sweet"]["numbers"], "14", "91", "2.25", "1")
    says(words["trick"]["caption"], "1")
    says(words["sweet"]["others"], "√3", "4")
    says(words["model"]["tape"], "101", "2.25", "1.72", "1.56", "1.618")
    says(words["model"]["disputed"], "65", "40", "1.625")
    says(words["computed"]["numbers"], "2.47", "10", "45", "8")
    says(words["trick"]["pentagram"], "6")
    says(words["trick"]["parthenon"], "91")


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"thing": "pyramid"}, "the pentagram, the Parthenon or the sticks"),
        ({"target": "pi"}, "one of the page's five"),
        ({"sticks": 1}, "2 to 20 sticks"),
        ({"sticks": 21}, "2 to 20 sticks"),
        ({"seed": -1}, "0 to 9999"),
        ({"seed": 10_000}, "0 to 9999"),
        ({"tolerance_pct": 0.0}, "0.01 to 10 percent"),
        ({"tolerance_pct": math.nan}, "0.01 to 10 percent"),
    ],
)
def test_a_setup_out_of_range_is_refused(change: dict[str, object], says: str):
    with pytest.raises(ValueError, match=says):
        replace(STAR, **change)


@pytest.mark.parametrize(("first", "second"), [(0, 0), (-1, 1), (0, 4)])
def test_the_two_lengths_are_two_of_the_thing_s(first: int, second: int):
    with pytest.raises(ValueError, match="two of the thing's"):
        goldenratio_figures(replace(STAR, first=first, second=second))


def test_every_check_holds():
    found = results("goldenratio")
    assert [r.key for r in found] == ["cosine", "cuts", "front", "gable", "column", "lots"]
    for r in found:
        assert abs(r.measured - r.expected) <= r.tolerance * abs(r.expected), r.key
