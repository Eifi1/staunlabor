"""The leaning tower of Pisa: every figure the page's prose states, and the model against what it was derived from.

The words themselves are read here too: the numbers in the seven catalogues are the ones asserted below.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import leaning_tower as engine
from staunlabor.domain.experiments.leaning_tower import Tower, figures

PAGE = Tower()
SAVED = replace(PAGE, eased_arcsec=1800.0)
LOCALES = Path(__file__).resolve().parents[3] / "frontend/src/shared/i18n/locales"
#: What the page's prose takes from its sources and the engine does not reckon. Burland, Jamiolkowski, Viggiani 2003:
#: "FS = 0.36 for the Winkler springs"; "A total of 6.9 MN of ingots were installed"; "by the end of July it had
#: increased to 48″"; their stiffness on the way back, "= 188423 MNm"; the weight of 1278, "N = 135 MN" (Fig. 3); "at
#: which stage the inclination was about 0.6°".
WINKLER_FS = 0.36
WINKLER_K = 0.157
LEAD_MN = 6.9
LEAD_ARCSEC = 48
BACK_MNM = 188423
#: The formula prints 6.96 MN at 6.3 m, where the text has 6.9 MN.
LEAD_FORMULA = (6.96, 6.3)
WEIGHT_1278_MN = 135
LEAN_1278_DEG = 0.6
#: The same authors 2009: "about 6 arc seconds per year which is equivalent to a horizontal movement at the top of about
#: 1.5mm per year"; "the pressure at the south edge was about 1000kPa … at the north edge was close to zero"; "back to
#: the situation that existed at the beginning of the XIX century … will be at least 200 years".
CREEP_ARCSEC = 6
CREEP_MM = 1.5
SOUTH_KPA = 1000
YEARS = 200
#: English Wikipedia, "Leaning Tower of Pisa": "Angle of slant: 3.97 degrees".
SLANT_DEG = 3.97


def test_the_tower_of_1990_leans_five_and_a_half_degrees_with_its_centre_far_inside_the_edge():
    shown = figures(PAGE)
    assert shown.outcome == "stands"
    assert shown.now_deg == pytest.approx(5.5, abs=0.05)
    assert shown.offset_m == pytest.approx(2.2, abs=0.05)
    assert shown.room_m == pytest.approx(9.8, abs=0.05)
    assert shown.edge_deg == pytest.approx(23.4, abs=0.05)
    assert shown.moment_mnm == pytest.approx(307, abs=0.5)


def test_the_ground_holds_1_12_times_as_fast_and_3_3_metres_more_would_end_it():
    shown = figures(PAGE)
    assert shown.safety == pytest.approx(1.12, abs=0.005)
    assert shown.safety == pytest.approx(1.116, abs=0.0005)
    assert shown.critical_m == pytest.approx(61.7, abs=0.05)
    assert shown.critical_m - engine.FULL_M == pytest.approx(3.3, abs=0.05)
    assert figures(replace(PAGE, height_m=engine.FULL_M + 3.35)).outcome == "ground"
    assert figures(replace(PAGE, height_m=63.36)).outcome == "ground"


def test_the_ground_turns_back_as_hard_as_the_weight_turns_over_where_the_tower_rests():
    for tower in (PAGE, replace(PAGE, height_m=60.0), replace(PAGE, flaw_deg=2.0), Tower(42.5, 17.3, 3.3, 0.9)):
        shown = figures(tower)
        lean, flaw = math.radians(shown.lean_deg), math.radians(tower.flaw_deg)
        back = tower.ground_mpa * tower.width_m**3 / 6 * (lean - flaw)
        assert back == pytest.approx(shown.moment_mnm, rel=1e-12)


def test_where_the_ground_holds_faster_the_tower_comes_back_from_a_push_and_beyond_it_never():
    """The two turns either side of the rest: the ground's is the smaller below it and the greater above."""
    lean = math.radians(figures(PAGE).lean_deg)
    flaw = math.radians(PAGE.flaw_deg)
    safety = figures(PAGE).safety
    assert safety * (lean * 0.99 - flaw) < math.sin(lean * 0.99)
    assert safety * (lean * 1.01 - flaw) > math.sin(lean * 1.01)


def test_a_flawless_ground_leaves_the_tower_upright_until_the_critical_height():
    straight = replace(PAGE, flaw_deg=0.0)
    assert figures(straight).lean_deg == 0
    critical = figures(straight).critical_m
    assert figures(replace(straight, height_m=critical - 0.01)).outcome == "stands"
    assert figures(replace(straight, height_m=critical + 0.01)).outcome == "ground"


def test_a_tower_can_pass_the_edge_before_the_ground_would_catch_it():
    shown = figures(replace(PAGE, height_m=61.6, flaw_deg=2.0))
    assert shown.safety > 1
    assert shown.outcome == "edge"
    assert shown.lean_deg is None


def test_the_hold_falls_with_the_square_of_the_height_and_grows_with_the_cube_of_the_width():
    assert figures(replace(PAGE, height_m=29.18)).safety == pytest.approx(4 * figures(PAGE).safety)
    narrow, wide = replace(PAGE, width_m=15.0), replace(PAGE, width_m=30.0)
    assert figures(wide).safety == pytest.approx(8 * figures(narrow).safety)
    assert figures(wide).weight_mn == figures(narrow).weight_mn


def test_the_push_under_the_edges_carries_the_weight_and_its_moment_until_the_north_edge_lifts():
    shown = figures(PAGE)
    assert shown.south_kpa == pytest.approx(886, abs=0.5)
    assert shown.north_kpa == pytest.approx(54, abs=0.5)
    # Summed over strips of the round base: the weight, and the weight's moment.
    radius, n = PAGE.width_m / 2, 20000
    force = moment = 0.0
    for k in range(n):
        x = -radius + (k + 0.5) * 2 * radius / n
        share = (x + radius) / (2 * radius)
        push = (shown.north_kpa + (shown.south_kpa - shown.north_kpa) * share) / 1000
        area = 2 * math.sqrt(radius**2 - x**2) * 2 * radius / n
        force += push * area
        moment += push * area * x
    assert force == pytest.approx(shown.weight_mn, rel=1e-5)
    assert moment == pytest.approx(shown.moment_mnm, rel=1e-5)
    # The north edge lifts where the centre is an eighth of the width out: at 6.2°.
    lift = math.degrees(math.asin(PAGE.width_m / 8 / engine.CENTRE_M))
    assert lift == pytest.approx(6.2, abs=0.05)
    for flaw, lifted in ((0.65, False), (0.67, True)):
        near = figures(replace(PAGE, flaw_deg=flaw))
        assert (near.now_deg > lift) is lifted
        assert (near.north_kpa is None) is lifted
        assert (near.south_kpa is None) is lifted


def test_the_soil_taken_out_is_half_a_degree_and_never_turns_the_tower_past_upright():
    assert figures(PAGE).lean_deg - figures(SAVED).now_deg == pytest.approx(0.5)
    assert figures(SAVED).now_deg == pytest.approx(engine.HISTORY[-1][1], abs=0.05)
    assert figures(replace(PAGE, height_m=30.0, eased_arcsec=3600.0)).now_deg == 0
    # At 1990's pace the 1800 arc seconds took longer than the 200 years the engineers put as the least.
    assert 1800 / CREEP_ARCSEC > YEARS


def test_the_top_moves_a_millimetre_and_a_half_a_year():
    assert 1000 * engine.FULL_M * math.radians(CREEP_ARCSEC / 3600) == pytest.approx(CREEP_MM, abs=0.25)


def test_the_bed_of_springs_gives_0_36():
    springs = math.pi * PAGE.width_m**4 / 64 * WINKLER_K / (engine.WEIGHT_MN * engine.CENTRE_M)
    assert springs == pytest.approx(WINKLER_FS, abs=0.006)


def test_the_real_ground_was_53_times_as_stiff_on_the_way_back():
    force, arm = LEAD_FORMULA
    back = force * arm / math.radians(LEAD_ARCSEC / 3600)
    assert back == pytest.approx(BACK_MNM, rel=1e-3)
    assert force == pytest.approx(LEAD_MN, abs=0.07)
    assert back / (PAGE.ground_mpa * PAGE.width_m**3 / 6) == pytest.approx(53, abs=0.5)


def test_the_model_does_not_match_the_building_of_1278():
    then = figures(replace(PAGE, height_m=55.5))
    assert then.weight_mn == pytest.approx(WEIGHT_1278_MN, abs=0.5)
    assert then.now_deg == pytest.approx(3.1, abs=0.05)
    assert dict(engine.HISTORY)[1278] == LEAN_1278_DEG


def test_the_first_step_of_the_lower_towers_check_and_where_it_ends():
    low = figures(Tower(height_m=50.0, flaw_deg=1.0))
    assert low.safety == pytest.approx(1.52, abs=0.005)
    assert low.lean_deg == pytest.approx(2.9, abs=0.05)


def test_the_bounds_are_kept():
    for wrong in (
        {"height_m": 71.0},
        {"width_m": 13.0},
        {"ground_mpa": 0.9},
        {"flaw_deg": math.nan},
        {"flaw_deg": -0.1},
        {"eased_arcsec": 3601.0},
    ):
        with pytest.raises(ValueError, match="to"):
            replace(PAGE, **wrong)


def test_every_corner_of_the_sliders_gives_a_tower_that_stands_or_falls():
    for height in engine.HEIGHT_M:
        for width in engine.WIDTH_M:
            for ground in engine.GROUND_MPA:
                for flaw in engine.FLAW_DEG:
                    for eased in engine.EASED_ARCSEC:
                        shown = figures(Tower(height, width, ground, flaw, eased))
                        assert (shown.now_deg is None) == (shown.outcome != "stands")
                        if shown.lean_deg is not None:
                            assert tower_rests_between(shown, flaw)


def tower_rests_between(shown: engine.Figures, flaw: float) -> bool:
    """Its lean is at least the ground's own slant and less than the edge's."""
    return flaw <= shown.lean_deg < shown.edge_deg and 0 <= shown.now_deg <= shown.lean_deg


@pytest.mark.parametrize("result", results("pisa"), ids=lambda r: r.key)
def test_the_checks_hold(result):
    assert result.deviation <= result.tolerance


def test_the_shares_the_checks_words_state():
    shown = figures(PAGE)
    assert 100 * (1 - shown.moment_mnm / 327) == pytest.approx(6, abs=0.5)
    # 327 MNm on 142 MN: the source's centre is 2.3 m out.
    assert pytest.approx(327, abs=1) == 2.3 * 142
    assert 100 * (1 - shown.south_kpa / SOUTH_KPA) == pytest.approx(11, abs=0.5)


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_the_words_state_these_figures(code):
    own = json.loads((LOCALES / f"exhibits/pisa/{code}.json").read_text(encoding="utf-8"))["experiments"]
    words, cases = own["pisa"], own["checks"]["cases"]["pisa"]
    mark = "." if code in ("de-CH", "en", "zh") else ","

    def states(text: str, *figures_: str) -> None:
        for figure in figures_:
            assert figure.replace(".", mark) in text, (figure, text)

    states(words["at"]["tower"], "58 m", "1990", "5.5°", str(CREEP_MM))
    states(words["sweet"]["holds"], "2.2 m", "9.8 m")
    states(words["sweet"]["nearly"], "1.12", "23.4°", "3.3 m")
    states(words["sweet"]["saved"], "1800", "200", "1993")
    states(words["model"]["over"], "22.6 m")
    states(words["model"]["nearly"], "1.12", str(WINKLER_FS))
    states(words["model"]["edge"], "23.4°")
    states(words["model"]["push"], "886", "54", "6.2°", str(SOUTH_KPA))
    states(words["model"]["built"], "55.5 m", "3.1°", f"{LEAN_1278_DEG}°")
    states(words["model"]["digging"], f"{LEAD_MN} MN", str(LEAD_ARCSEC), "53")
    states(words["computed"]["rest"], str(engine.HALVINGS))
    states(words["computed"]["critical"], "61.7 m")
    states(words["computed"]["chosen"], f"{PAGE.flaw_deg}°", f"{SLANT_DEG}°", "5.5°")
    states(words["play"]["ground_hint"], str(PAGE.ground_mpa))
    states(cases["critical"]["step"], "1.116", "58.36 m")
    states(cases["rest"]["step"], "1.52", "2.9°")
    states(cases["edge"]["title"], "23.4°")
