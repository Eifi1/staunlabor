"""The branching lung's engine against the figures its page states.

Every number the page's prose names is asserted here (CLAUDE.md: the prose
states only what a test asserts), the sources' measured values among them.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import branching_lung as lung
from staunlabor.domain.experiments import lung_figures

FULL = lung_figures(lung.Lung(depth=23, alveoli=True))
SMOOTH = lung_figures(lung.Lung(depth=23))
#: Sources' values the page quotes and the engine does not need: Weibel's 2009 spread of the
#: surface; the 70 to 80 m² of Wikipedia's "Pulmonary alveolus".
SPREAD_M2 = 12.0
WIKIPEDIA_M2 = (70.0, 80.0)


def test_the_alveoli_hold_two_litres_and_one_ball_of_them_has_a_wall_of_770_square_centimetres():
    assert f"{lung.SACS_L:.1f}" == "2.0"
    assert f"{lung.surface_m2(1):.3f}" == "0.077"
    assert f"{lung.PER_END:.0f}" == "57"
    assert f"{(480e6) ** (1 / 3):.0f}" == "783"


def test_23_divisions_make_8_4_million_ends_with_15_7_square_metres_and_the_alveoli_60():
    assert SMOOTH.ends == 8_388_608 and f"{SMOOTH.ends / 1e6:.1f}" == "8.4"
    assert f"{SMOOTH.surface_m2:.1f}" == "15.7" and f"{SMOOTH.piece_mm:.2f}" == "0.77"
    assert FULL.pieces == pytest.approx(480e6, rel=1e-12)
    assert f"{FULL.surface_m2:.1f}" == "60.4" and f"{FULL.piece_mm:.1f}" == "0.2"
    assert f"{100 * FULL.court:.0f}" == "23"


def test_the_page_starts_with_five_divisions_and_32_smooth_ends():
    start = lung_figures(lung.Lung())
    assert start.ends == 32 and f"{start.surface_m2:.2f}" == "0.25"
    assert start.cost == 1.0 and start.fits and start.turn is None


def test_measured_is_half_a_court_and_more_than_wikipedia_says():
    court = lung.COURT_M[0] * lung.COURT_M[1]
    assert f"{court:.0f}" == "261" and f"{100 * lung.MEASURED_M2 / court:.0f}" == "50"
    assert lung.MEASURED_M2 - SPREAD_M2 > WIKIPEDIA_M2[1] > WIKIPEDIA_M2[0] > FULL.surface_m2
    assert 2 * FULL.surface_m2 < lung.MEASURED_M2


def test_the_balls_wall_is_no_lower_limit_an_open_half_ball_has_less():
    # A half ball of the same content, open at its flat side: 2πr² of wall, 2πr³/3 of room.
    r = (3 * lung.ALVEOLUS_UM3 / (2 * math.pi)) ** (1 / 3)
    open_m2 = lung.ALVEOLI * 2 * math.pi * r**2 * 1e-12
    assert open_m2 < FULL.surface_m2 and f"{open_m2:.0f}" == "48"


def test_three_divisions_double_the_walls_and_halve_the_speed_of_the_cheapest_tree():
    cheap = lung.Lung(depth=23)
    for z in range(1, 21):
        now, later = lung.tube(cheap, z), lung.tube(cheap, z + 3)
        assert later.wall_cm2 == pytest.approx(2 * now.wall_cm2, rel=1e-12)
        assert later.speed_cm_s == pytest.approx(now.speed_cm_s / 2, rel=1e-12)
        assert later.holds_ml == pytest.approx(now.holds_ml, rel=1e-12)
        assert lung.surface_m2(2 ** (z + 3)) == pytest.approx(2 * lung.surface_m2(2**z), rel=1e-12)
    assert f"{2 * lung.CHEAPEST**2:.2f}" == "1.26"
    assert f"{lung.tube(cheap, 5).holds_ml:.1f}" == "13.7"


def test_the_cheapest_tree_holds_a_third_of_a_litre_on_three_square_metres():
    assert f"{SMOOTH.tubes_l:.2f}" == "0.35" and f"{SMOOTH.tubes_m2:.1f}" == "3.0"
    windpipe = lung.tube(lung.Lung(), 0)
    assert f"{windpipe.holds_ml:.1f}" == "30.5" and f"{windpipe.wall_cm2:.0f}" == "68"
    assert f"{1000 * SMOOTH.tubes_l / windpipe.holds_ml:.0f}" == "11"
    assert f"{1e4 * SMOOTH.tubes_m2 / windpipe.wall_cm2:.0f}" == "442"


def test_a_factor_of_085_costs_little_a_branch_but_its_tree_does_not_fit():
    wide = lung_figures(lung.Lung(shrink=0.85, depth=23))
    assert f"{100 * (wide.cost - 1):.1f}" == "1.8"
    assert f"{2 * 0.85**3:.2f}" == "1.23"
    assert 1.9 < wide.tubes_l / lung.LUNG_L < 2
    assert f"{wide.tubes_l:.1f}" == "8.3" and not wide.fits
    assert f"{lung.LUNG_L:.1f}" == "4.3"
    # Weibel's 4340 mL are at 60 % of the total capacity: a lung filled to the brim holds less than the tree, too.
    assert wide.tubes_l > lung.LUNG_L / 0.6
    assert f"{lung_figures(lung.Lung(shrink=0.65)).cost:.2f}" == "1.19"


def test_the_cost_is_least_at_the_cube_root_of_a_half():
    assert f"{lung.CHEAPEST:.3f}" == "0.794" and f"{lung.CHEAPEST:.2f}" == "0.79"
    tried = [0.6 + k / 1000 for k in range(400)]
    assert min(tried, key=lung.branch_cost) == pytest.approx(0.794, abs=1e-9)
    assert all(lung.branch_cost(h) >= 1 for h in tried)


def test_the_air_slows_from_98_centimetres_to_half_a_centimetre_a_second_here_and_a_fifth_of_a_millimetre_in_the_table():
    assert f"{lung.tube(lung.Lung(), 0).speed_cm_s:.0f}" == "98"
    assert f"{SMOOTH.last_mm_s:.1f}" == "4.8" and f"{SMOOTH.table_mm_s:.1f}" == "0.2"
    last = lung.table_tube(23, 250.0)
    assert f"{last.section_cm2 / 1e4:.1f}" == "1.2" and f"{lung.table_tube(0, 250.0).section_cm2:.1f}" == "2.5"
    assert f"{lung.table_tube(3, 250.0).section_cm2:.1f}" == "2.0"


def test_from_the_seventeenth_generation_oxygen_is_faster_by_itself():
    assert SMOOTH.turn == 17 and SMOOTH.table_turn == 17
    assert lung.tube(lung.Lung(), 16).peclet > 1 > lung.tube(lung.Lung(), 17).peclet
    assert lung_figures(lung.Lung(shrink=0.85, depth=23)).turn == 15
    assert lung.table_turn(1000.0) == 19 and lung.table_turn(5000.0) == 21
    assert lung_figures(lung.Lung(depth=23, flow_ml_s=1000.0)).turn == 20
    assert lung_figures(lung.Lung(shrink=0.65, depth=23)).turn is None
    assert lung_figures(lung.Lung(depth=23, flow_ml_s=5000.0)).turn is None
    assert lung_figures(lung.Lung(depth=16)).turn is None


def test_the_tables_tubes_stop_narrowing_and_its_alveoli_are_weibels_300_million():
    assert f"{lung.TABLE_MM[16][0]:.1f}" == "0.6" and f"{lung.TABLE_MM[23][0]:.1f}" == "0.4"
    assert f"{SMOOTH.last_mm:.2f}" == "0.09"
    count = sum(2 ** (17 + k) * n for k, n in enumerate(lung.TABLE_ALVEOLI))
    assert f"{count / 1e6:.0f}" == "298"


def test_the_models_conducting_tubes_hold_more_than_the_tables():
    leading = sum(lung.tube(lung.Lung(), z).holds_ml for z in range(15))
    assert f"{leading:.0f}" == "223"
    assert f"{sum(lung.table_tube(z, 250.0).holds_ml for z in range(15)):.0f}" == "121"


def test_what_is_out_of_range_is_refused():
    for bad, words in (
        ({"shrink": 0.6}, "0.65 to 0.9"),
        ({"shrink": math.nan}, "0.65 to 0.9"),
        ({"depth": 0}, "1 to 23"),
        ({"depth": 2.5}, "1 to 23"),
        ({"depth": True}, "1 to 23"),
        ({"flow_ml_s": 10.0}, "50 to 5000"),
    ):
        with pytest.raises(ValueError, match=words):
            lung.Lung(**bad)
    with pytest.raises(ValueError, match="generations are"):
        lung.tube(lung.Lung(), 24)
    with pytest.raises(ValueError, match="generations are"):
        lung.table_tube(-1, 250.0)
    with pytest.raises(ValueError, match="no wider"):
        lung.branch_cost(1.5)
    with pytest.raises(ValueError, match="one piece or more"):
        lung.surface_m2(0.0)


def test_the_six_checks_hold_and_are_what_their_words_state():
    found = {r.key: r for r in results("lung")}
    assert list(found) == ["cheapest", "ends", "speed", "balls", "wide", "spreading"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found.values()] == [False, False, False, True, True, False]
    assert f"{found['speed'].measured:.2f}" == "8.24" and f"{100 * found['speed'].deviation:.1f}" == "3.0"
    assert f"{found['balls'].expected:.1f}" == "60.4" and f"{found['wide'].expected:.2f}" == "8.32"
    assert f"{found['spreading'].expected:.2f}" == "0.98"
    assert f"{(6 * 4.2e6 / math.pi) ** (1 / 3):.0f}" == "200"
