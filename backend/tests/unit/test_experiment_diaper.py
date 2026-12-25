"""The gel in the glass (``swelling_gel.py``, the page ``diaper``): every figure the page and the docs state."""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import diaper as checks
from staunlabor.domain.experiments import swelling_gel as e

PAGE = e.Glass()
SALTED = replace(PAGE, salt_g_l=9.0)
#: The salts at which Arens et al. swelled the gels besides the two weighings, g/L.
ELSEWHERE = (1.0, 3.0, 35.0)
#: Taken up of 0.9 % solutions of table salt and of calcium chloride by a bentonite composite, g/g (arXiv:1311.6445).
NACL_G, CACL2_G = 77.0, 30.0


def test_two_grams_hold_a_glass_of_pure_water():
    f = e.figures(PAGE)
    assert f.all_held and f.free_ml == 0 and f.held_ml == 200
    assert f.per_gram == 100 and f.inside_g_l == f.outside_g_l == 0


def test_with_salt_half_of_it_runs_out_again():
    f = e.figures(SALTED)
    assert not f.all_held
    assert round(f.held_ml) == 103 and round(f.free_ml) == 97
    assert f.least_g == pytest.approx(4.02, abs=0.005)
    assert f.ion_kpa == pytest.approx(9.9, abs=0.05)


def test_in_sea_water_sixty_millilitres_are_held():
    assert round(e.figures(replace(PAGE, salt_g_l=35.0)).held_ml) == 60


def test_the_ions_push_with_two_thirds_of_the_air_and_the_net_pulls_far_less():
    f = e.figures(PAGE)
    assert round(f.ion_kpa) == 66 and round(f.net_kpa) == 11 and f.mixing_kpa < 0.5
    assert f.ion_kpa / 101.325 == pytest.approx(2 / 3, abs=0.02)


def test_half_a_gram_is_enough_for_a_glass():
    f = e.figures(replace(PAGE, powder_g=0.54))
    assert f.all_held and f.least_g == pytest.approx(0.537, abs=0.0005)


@pytest.mark.parametrize("gel", e.GELS)
def test_each_net_rests_at_its_two_weighings(gel: str):
    weighed = e.GELS[gel]
    assert e.uptake(gel, 0.0) == pytest.approx(weighed.pure, rel=1e-9)
    assert e.uptake(gel, e.WEIGHED_G_L) == pytest.approx(weighed.salted, rel=1e-9)
    # And the constants are Arens et al.'s table 3.
    assert (e.GELS["loose"].pure, e.GELS["loose"].salted) == (372.6, 50.8)


def test_elsewhere_the_model_is_ten_per_cent_under_to_21_over_the_measured_line():
    off = [e.uptake(gel, s) / e.course(gel, s) - 1 for gel in e.GELS for s in ELSEWHERE]
    assert round(100 * min(off)) == -10 and round(100 * max(off)) == 21


@pytest.mark.parametrize("gel", e.GELS)
def test_more_salt_never_means_more_water(gel: str):
    taken = [e.uptake(gel, s / 4) for s in range(145)]
    assert all(a > b for a, b in itertools.pairwise(taken))


@pytest.mark.parametrize("gel", e.GELS)
@pytest.mark.parametrize("powder", [0.2, 2.0, 10.0])
@pytest.mark.parametrize("water", [100.0, 300.0])
@pytest.mark.parametrize("salt", [0.0, 0.5, 9.0, 36.0])
def test_push_and_pull_are_even_or_all_the_water_is_in_the_gel(gel: str, powder: float, water: float, salt: float):
    glass = e.Glass(gel, powder, water, salt)
    f = e.figures(glass)
    push = f.ion_kpa + f.mixing_kpa
    if f.all_held:
        assert push >= f.net_kpa and powder >= f.least_g
    else:
        assert push == pytest.approx(f.net_kpa, rel=1e-6) and powder < f.least_g
    # No salt lost, and Donnan's equilibrium at the gel's edge.
    assert f.inside_g_l * f.held_ml + f.outside_g_l * f.free_ml == pytest.approx(salt * water, rel=1e-9, abs=1e-9)
    inside, outside = f.inside_g_l / e.SALT_G, f.outside_g_l / e.SALT_G
    assert inside * (inside + e.charge(f.per_gram)) == pytest.approx(outside**2, rel=1e-9, abs=1e-12)
    assert f.outside_g_l >= f.inside_g_l


def test_there_is_only_one_place_to_rest():
    for gel in e.GELS:
        glass = e.Glass(gel, 2.0, 300.0, 5.0)
        top = min(150.0, (e.network(gel)[1] - 1) / e.POWDER * 0.999)
        signs = [e.excess_kpa(q, e.outside_mol(q, glass), gel) > 0 for q in (top * k / 400 for k in range(1, 401))]
        assert signs == sorted(signs, reverse=True) and signs[0] and not signs[-1]


def test_a_tighter_net_takes_up_less_and_pulls_harder():
    stiff = [e.network(gel)[0] for gel in ("loose", "medium", "tight")]
    assert [round(g) for g in stiff] == [39, 108, 299]
    assert [e.GELS[g].pure for g in ("loose", "medium", "tight")] == [372.6, 92.4, 22.4]


def test_the_mixing_is_small_in_a_swollen_gel_and_counts_in_a_little_swollen_one():
    swollen = e.figures(SALTED)
    dense = e.figures(e.Glass("tight", 0.2, 300.0, 35.0))
    assert swollen.mixing_kpa / swollen.net_kpa < 0.2 < 0.4 < dense.mixing_kpa / dense.net_kpa


def test_calcium_weakens_a_gel_more_than_sodium_does():
    assert NACL_G > 2 * CACL2_G


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"gel": "hard"}, "loose, medium or tight"),
        ({"powder_g": 0.1}, "0.2 to 10 g"),
        ({"powder_g": 10.1}, "0.2 to 10 g"),
        ({"water_ml": math.nan}, "100 to 300 mL"),
        ({"salt_g_l": 36.1}, "0 to 36 g"),
        ({"salt_g_l": -1.0}, "0 to 36 g"),
    ],
)
def test_a_glass_outside_the_bounds_is_refused(change: dict[str, float | str], words: str):
    with pytest.raises(ValueError, match=words):
        replace(PAGE, **change)


@pytest.mark.parametrize("case", checks.CASES, ids=lambda c: c.key)
def test_each_check_holds(case):
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


def test_the_checks_say_what_the_page_says():
    by_key = {case.key: case for case in checks.CASES}
    over = {k: round(100 * (by_key[k].measured() / by_key[k].expected() - 1)) for k in ("sea", "thin", "tight")}
    assert over == {"sea": 10, "thin": 7, "tight": 6}
    assert [round(by_key[k].expected()) for k in ("sea", "thin", "tight")] == [27, 59, 16]
    assert by_key["kept_out"].measured() == pytest.approx(23.2, abs=0.05)
    assert by_key["ions"].expected() == pytest.approx(65.9, abs=0.05)
    equal = by_key["kept_out"].setting
    f = e.figures(e.Glass(**equal))
    assert equal["powder_g"] == pytest.approx(8.1, abs=0.05) and 0.75 < f.held_ml / f.free_ml < 1


def test_the_other_gels_keep_out_salt_less_exactly_than_the_checked_one():
    # 11.0 and 8.6 % were measured (table 3), each with as much gel as free water.
    kept = {}
    for gel in ("medium", "loose"):
        f = e.figures(e.Glass(gel, 200 / (2 * e.GELS[gel].salted + 1), 200.0, 10.0))
        kept[gel] = round(10 * (f.outside_g_l - 10))
    assert kept == {"medium": 13, "loose": 7}


def test_the_sources_say_what_the_prose_takes_from_them():
    quotes = " ".join(source.quote for case in checks.CASES for source in case.sources)
    for words in ("800 times", "300 times", "60 times", "eleven times", "moderate pressure", "upside down"):
        assert words in quotes
