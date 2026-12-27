"""The peg and the shallow line: every figure the page's prose states, and the engine against ways of its own."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks.tentpeg import CASES
from staunlabor.domain.experiments import tent_guy as engine
from staunlabor.domain.experiments import tentpeg_figures

PAGE = engine.Pitch()
PEGS = tuple(engine.GRIPS_LBF)
#: Jordan's table 1, the third column: the pull at 45 degrees, pounds-force.
ASKEW_LBF = {"loam_long": 16.3, "loam_short": 8.5, "sand_long": 13.0, "sand_short": 4.0}
#: The American Rental Association's figure 7: the peak force at 60 and at 45 degrees, pounds-force, at its seven sites.
RENTAL_LBF = ((1992, 2514), (448, 692), (1476, 2396), (332, 698), (576, 1056), (1014, 1356), (134, 688))
#: The same study in words, per cent less at 60 degrees than at 45: "typical … ranging from 10% to 50%", "highest … reached 81%".
RENTAL_TYPICAL, RENTAL_HIGHEST = (10, 50), 81
#: Jordan's article: "Each test was repeated 6 times", "Standard error percentages were 15 to 25%".
TRIALS, STANDARD_ERROR = 6, (15, 25)


def at(line_deg: float, lean_deg: float = 0.0, peg: str = "loam_long", wind_n: float = 40.0) -> engine.TentpegFigures:
    return tentpeg_figures(engine.Pitch(wind_n, line_deg, lean_deg, peg))


def test_the_page_starts_with_a_long_upright_peg_in_loam_that_holds():
    assert (PAGE.wind_n, PAGE.line_deg, PAGE.lean_deg, PAGE.peg) == (40.0, 45.0, 0.0, "loam_long")
    f = tentpeg_figures(PAGE)
    assert f"{f.pull_n:.0f} {f.hold_n:.0f} {f.most_wind_n:.0f}" == "57 75 53" and f.holds
    assert f.lift_n == pytest.approx(40) and f.reach_m == pytest.approx(1)


def test_a_steep_line_pulls_harder_than_a_flat_one():
    assert [f"{at(line).pull_n:.0f}" for line in (30, 60)] == ["46", "80"]
    pulls = [at(line).pull_n for line in range(15, 71)]
    assert pulls == sorted(pulls)


def test_an_upright_peg_is_far_easier_to_draw_out_lengthwise_than_sideways():
    along, across = engine.GRIPS_LBF["loam_long"]
    assert f"{along * engine.LBF_N:.0f} {across * engine.LBF_N:.0f}" == "54 243"
    shares = [b / a for a, b in engine.GRIPS_LBF.values()]
    assert f"{min(shares):.1f} {max(shares):.1f}" == "2.4 4.5"


def test_with_an_upright_peg_the_flat_line_wins_twice():
    steep, flat = at(60), at(30)
    assert f"{steep.most_wind_n:.0f} {flat.most_wind_n:.0f}" == "31 88"
    assert f"{flat.most_wind_n / steep.most_wind_n:.1f}" == "2.8"
    for peg in PEGS:
        most = [at(line, peg=peg).most_wind_n for line in range(15, 71)]
        assert most == sorted(most, reverse=True)
        holds = [at(line, peg=peg).hold_n for line in range(15, 71)]
        assert holds == sorted(holds, reverse=True)


def test_the_model_meets_the_four_pulls_at_45_degrees_to_between_2_and_14_per_cent():
    off = [abs(at(45, peg=peg).hold_n / (ASKEW_LBF[peg] * engine.LBF_N) - 1) for peg in PEGS]
    assert f"{100 * min(off):.0f} {100 * max(off):.0f}" == "2 14"
    # What the page says of Jordan's means is what the checks quote from him.
    said = " ".join(source.quote for case in CASES for source in case.sources)
    low, high = STANDARD_ERROR
    assert f"repeated {TRIALS} times" in said and f"Standard error percentages were {low} to {high}%" in said


@pytest.mark.parametrize("peg", PEGS)
def test_the_peg_gives_way_where_the_squares_of_the_two_shares_make_one(peg: str):
    along, across = (pounds * engine.LBF_N for pounds in engine.GRIPS_LBF[peg])
    for line, lean in ((45, 0), (60, 20), (30, -10), (70, 70)):
        limit = at(line, lean, peg).most_wind_n
        if not 0 < limit <= 300:
            continue
        f = at(line, lean, peg, limit)
        depth = math.cos(math.radians(lean))
        assert (f.along_n / along / depth) ** 2 + (f.across_n / across / depth) ** 2 == pytest.approx(1, rel=1e-12)
        assert f.pull_n == pytest.approx(f.hold_n, rel=1e-12)
        assert at(line, lean, peg, 0.99 * limit).holds and not at(line, lean, peg, 1.01 * limit).holds


@pytest.mark.parametrize("peg", PEGS)
def test_the_best_lean_is_the_one_a_search_finds_a_little_short_of_square(peg: str):
    for line in (15.0, 30.0, 45.0, 60.0, 70.0):
        best = engine.best_lean_deg(peg, line)
        found = max((k / 100 for k in range(-2000, 7001)), key=lambda lean: engine.hold_n(peg, line, lean))
        assert best == pytest.approx(found, abs=0.011)
        assert 0 < best < line


def test_the_best_leans_the_page_names():
    assert f"{at(45).best_lean_deg:.0f} {at(45, peg='sand_short').best_lean_deg:.0f}" == "42 35"


def test_leaning_past_square_gains_nothing():
    for peg in PEGS:
        holds = [engine.hold_n(peg, 30.0, lean) for lean in range(30, 71)]
        assert holds == sorted(holds, reverse=True)
    assert at(30, 50).along_n < 0 < at(50, 30).along_n
    assert at(45, 45).along_n == pytest.approx(0, abs=1e-12)


def test_the_handbook_and_the_model_disagree_about_a_lean_of_30_degrees():
    guide = dict(engine.MEASURED_LEAN)
    assert guide[0.0] == guide[15.0] == 1.0 and f"{100 * (1 - guide[30.0]):.0f}" == "23"
    for peg in PEGS:
        assert at(45, 30, peg).hold_n / at(45, 0, peg).hold_n > 1.3
        # The lean's chart ends at 2.5 times the upright peg's hold.
        assert max(at(45, lean, peg).hold_n for lean in range(61)) / at(45, 0, peg).hold_n < 2.5


def test_model_and_measurements_have_a_steeper_line_hold_less():
    # The handbook writes 53 degrees for a line that rises 3 over 2, which is 56.
    slope = math.degrees(math.atan(3 / 2))
    assert f"{slope:.0f}" == "56"
    assert [f"{at(line).hold_n / at(45).hold_n:.2f}" for line in (slope, 53)] == ["0.86", "0.89"]
    losses = [1 - steep / flat for steep, flat in RENTAL_LBF]
    assert len(losses) == 7 and min(losses) > 0
    # The study rounds its last site, 80.5 per cent, up; so does this.
    assert f"{100 * min(losses):.0f} {math.floor(100 * max(losses) + 0.5)}" == f"21 {RENTAL_HIGHEST}"
    model = 100 * (1 - at(60).hold_n / at(45).hold_n)
    low, high = RENTAL_TYPICAL
    assert f"{model:.0f}" == "17" and low < model < (low + high) / 2


def test_the_checks_hold():
    found = {result.key: result for result in results("tentpeg")}
    assert list(found) == ["pull", "loam_long", "loam_short", "sand_long", "steeper", "square"]
    assert all(result.deviation <= result.tolerance for result in found.values())
    assert [f"{found[k].expected:.1f} {found[k].measured:.1f}" for k in ("loam_long", "loam_short", "sand_long")] == [
        "72.5 74.9",
        "37.8 33.2",
        "57.8 49.9",
    ]
    assert found["pull"].measured == pytest.approx(60) and f"{found['square'].measured:.0f}" == "172"
    assert f"{math.cos(math.radians(45)):.2f}" == "0.71"


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"wind_n": -1.0}, "0 to 300 N"),
        ({"wind_n": math.nan}, "0 to 300 N"),
        ({"line_deg": 14.0}, "15 to 70 degrees"),
        ({"line_deg": 71.0}, "15 to 70 degrees"),
        ({"lean_deg": -21.0}, "-20 to 70 degrees"),
        ({"lean_deg": 71.0}, "-20 to 70 degrees"),
        ({"peg": "snow_long"}, "in loam or in sand"),
    ],
)
def test_what_the_engine_refuses(change: dict[str, float | str], says: str):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)
