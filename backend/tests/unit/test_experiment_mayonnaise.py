"""Oil and water, for good (the page ``mayonnaise``): the figures its texts state, the borders between standing, running and
broken, the merging against its equation, the refusals and the check cases."""

import math
from dataclasses import asdict

import pytest

from staunlabor.domain.checks.mayonnaise import CASES, COARSEST_UM, FINEST_UM, _eq_7
from staunlabor.domain.experiments import emulsion as engine
from staunlabor.domain.experiments.emulsion import Bowl, figures, size_um

PAGE = figures(Bowl())
PINCH = Bowl(yolk_g=1, water_ml=36)
BARE = Bowl(yolk_g=0, water_ml=37)


def test_the_page_opens_with_a_mayonnaise_of_80_per_cent_oil_that_stands() -> None:
    assert (PAGE.state, round(100 * PAGE.share), PAGE.coat) == ("stands", 80, 1)
    assert PAGE.final_um == 5
    assert round(PAGE.stiffness_pa or 0) == 968


def test_one_yolk_covers_1350_square_metres_and_the_drops_have_180() -> None:
    assert round(PAGE.surface_m2) == 180
    assert round(PAGE.covered_m2, -1) == 1350
    # With the 3 mg a square metre at the measured range's end it would still be enough, five times over.
    assert engine.COAT_G_M2 == 0.002
    assert PAGE.covered_m2 * 2 / 3 / PAGE.surface_m2 == pytest.approx(5, abs=0.01)


def test_the_yolk_would_do_for_1_1_litres_but_the_water_ends_it_at_194_or_89() -> None:
    assert round(PAGE.most_by_coat_ml / 1000, 1) == 1.1
    assert round(PAGE.most_by_water_ml) == 194
    assert round(engine.most_by_water_ml(17, 0)) == 89
    # Only with about 200 mL of water does the yolk run short first.
    water = PAGE.most_by_coat_ml * 0.16 / 0.84 - 17
    assert round(water) == 197


def test_a_cup_of_oil_to_a_yolk_without_water_is_beyond_the_limit_and_24_litres_take_coarse_drops() -> None:
    assert round(100 * 240 / (240 + 17)) == 93
    assert round(6 * 0.8 * 24_000 / PAGE.covered_m2) == 85
    # Wikibooks' leanest mix, one part of water to nineteen of oil.
    assert 19 / 20 == 0.95 > engine.CEILING


def test_with_a_gram_of_yolk_the_drops_merge_until_it_covers_them() -> None:
    now = figures(PINCH)
    assert (now.state, round(100 * now.share)) == ("stands", 80)
    assert round(now.covered_m2, 1) == 79.3
    assert round(now.final_um or 0, 1) == 11.3
    assert engine.surface_m2(150, now.final_um or 0) == pytest.approx(now.covered_m2)
    assert round(size_um(PINCH, 3), 1) == 7.7
    # The play's end, 28 lives on, is the end but for a thousandth.
    assert size_um(PINCH, 28) == pytest.approx(now.final_um, rel=1e-3)


def test_without_yolk_the_drops_grow_without_end() -> None:
    now = figures(BARE)
    assert (now.state, now.final_um, now.stiffness_pa, now.coat) == ("splits", None, None, 0)
    assert size_um(BARE, 6) == pytest.approx(5 * math.e**2)


def test_covered_drops_stay_as_the_whisk_made_them() -> None:
    assert [size_um(Bowl(), t) for t in (0, 5, 500)] == [5, 5, 5]


@pytest.mark.parametrize("bowl", [PINCH, BARE, Bowl(oil_ml=1000, yolk_g=3, whisk_um=2)])
def test_the_drops_grow_as_their_equation_says(bowl: Bowl) -> None:
    end = engine.smallest_um(bowl.oil_ml, bowl.yolk_g) or math.inf
    for t in (0.5, 3.0, 8.0):
        size = size_um(bowl, t)
        slope = (size_um(bowl, t + 1e-4) - size_um(bowl, t - 1e-4)) / 2e-4
        assert slope == pytest.approx(size / 3 * (1 - size / end), rel=1e-6)


def test_it_is_stiff_from_64_per_cent_on_and_breaks_above_84() -> None:
    assert (engine.JAMMED, engine.CEILING) == (0.64, 0.84)
    assert engine.stiffness_pa(0.64, 5) == 0
    thin = figures(Bowl(oil_ml=50, water_ml=60))
    assert (thin.state, thin.stiffness_pa, round(100 * thin.share)) == ("runs", 0, 39)
    assert [figures(Bowl(oil_ml=oil)).state for oil in (65, 66, 194, 195, 400)] == ["runs", "stands", "stands"] + [
        "breaks"
    ] * 2
    assert figures(Bowl(oil_ml=400)).stiffness_pa is None


def test_just_above_64_per_cent_it_springs_back_but_would_run_out_of_a_tilted_glass() -> None:
    now = figures(Bowl(oil_ml=66))
    assert (now.state, round(now.stiffness_pa or 0)) == ("stands", 4)
    # It yields at a strain of about 0.03 (arXiv:1305.5182, fig. 1); a layer of a centimetre at 25 degrees pulls harder.
    assert 0.03 * (now.stiffness_pa or 0) < 0.01 * 950 * 9.81 * 0.01 * math.sin(math.radians(25))


def test_drops_half_as_large_make_it_twice_as_stiff() -> None:
    assert figures(Bowl(whisk_um=2.5)).stiffness_pa == pytest.approx(2 * (PAGE.stiffness_pa or 0))


def test_a_measured_mayonnaise_is_half_as_stiff_as_the_formula_says() -> None:
    measured = 1984.1 * FINEST_UM**-1.10
    formula = engine.stiffness_pa(0.76, FINEST_UM)
    assert (round(measured), round(formula)) == (377, 749)
    assert formula / measured == pytest.approx(2, abs=0.02)
    # The line is that of slow shearing: for sample M3, drops of 5.34 µm, table 4 has 315 Pa at 0.63 rad/s, 476 at 62.8.
    slow, fast = 315.34, 475.62
    line = 1984.1 * 5.34**-1.10
    assert line == pytest.approx(slow, rel=0.01)
    assert engine.stiffness_pa(0.76, 5.34) / fast < 1.5 < engine.stiffness_pa(0.76, 5.34) / slow
    assert round(COARSEST_UM / FINEST_UM, 2) == 1.51


def test_the_papers_two_formulas_agree_within_ten_per_cent_at_the_page_s_bowl() -> None:
    assert abs((PAGE.stiffness_pa or 0) / _eq_7(PAGE.share, 5) - 1) < 0.1
    # Its value for a dry emulsion, 0.88 in units of the tension over the radius.
    assert round(_eq_7(1, 5) * 2.5e-6 / engine.TENSION_N_M, 2) == 0.88


def test_the_assumptions_are_the_ones_the_page_names() -> None:
    assert round(100 * engine.PROTEIN) == 16
    assert round(1000 * engine.TENSION_N_M, 1) == 11.6


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"oil_ml": 5}, "oil_ml must be 10 to 1000"),
        ({"yolk_g": -1}, "yolk_g must be 0 to 34"),
        ({"water_ml": math.nan}, "water_ml must be 5 to 200"),
        ({"whisk_um": 101}, "whisk_um must be 2 to 100"),
    ],
)
def test_a_bowl_out_of_bounds_is_refused(change: dict[str, float], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        Bowl(**(asdict(Bowl()) | change))


@pytest.mark.parametrize("lives", [-1.0, math.inf, math.nan])
def test_a_time_before_the_start_or_without_end_is_refused(lives: float) -> None:
    with pytest.raises(ValueError, match="naught or more"):
        size_um(Bowl(), lives)


@pytest.mark.parametrize("case", CASES, ids=lambda case: case.key)
def test_each_check_case_holds(case) -> None:
    assert abs(case.measured() / case.expected() - 1) <= case.tolerance
    assert set(case.setting) == set(asdict(Bowl()))


def test_the_check_cases_state_these_values() -> None:
    found = {case.key: case.expected() for case in CASES}
    assert {key: round(value, 2) for key, value in found.items() if key != "stiff"} == {
        "surface": 100,
        "coat": 11.35,
        "merge": 7.74,
        "finer": 1.58,
        "ceiling": 194.25,
    }
    assert round(found["stiff"], -2) == 1000
