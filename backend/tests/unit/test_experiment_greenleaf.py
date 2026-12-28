"""Why leaves are green: the engine against the numbers its page states and against the sources they come from.

Every figure in the page's sentences is asserted here: the usual leaf's three colours, the same pigments crossed once, what comes
back and in which colours, the leaf that yellows, twice the chlorophyll; the light's shares; the assumed values; the refusals;
the check cases. The leaf's formulas are worked out a second time by other roads: plates stacked one by one, the Fresnel mean
by Stern's closed form.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import leaf_colour
from staunlabor.domain.experiments.leaf_colour import (
    CAROTENOIDS,
    CHLOROPHYLL,
    DRY_G_CM2,
    FROM_NM,
    PLATES,
    SUN_K,
    TABLE,
    Setup,
    enters,
    figures,
    leaf,
    photons_per_joule,
    plate,
    row,
    straight,
    swallowed,
)

pytestmark = pytest.mark.unit

USUAL = Setup()


def percent(*shares: float) -> tuple[int, ...]:
    return tuple(round(100 * share) for share in shares)


def test_an_ordinary_leaf_keeps_79_of_100_green_photons_and_throws_ten_back():
    f = figures(USUAL)
    # Thrown back, let through, kept.
    assert (f.blue.of_100, f.green.of_100, f.red.of_100) == ((4, 0, 96), (10, 11, 79), (5, 4, 91))
    assert f.name == "green"


def test_what_the_page_quotes_of_others_holds_in_the_model():
    # Terashima, UTokyo Focus 2023: "around 90% of red and blue light, and around 70–80% of green light".
    f = figures(USUAL)
    assert 0.70 <= f.green.kept <= 0.80
    assert f.red.kept == pytest.approx(0.90, abs=0.05) and f.blue.kept == pytest.approx(0.90, abs=0.06)
    # The autumn case's carotenoids: Merzlyak's 3.7 nmol/cm² of a red creeper leaf, as beta-carotene of 536.9 g/mol, in µg/cm².
    carotenoids = 3.7e-9 * 536.9 * 1e6
    assert carotenoids == pytest.approx(2.0, abs=0.02)


def test_over_half_the_light_thrown_back_is_green_and_a_third_of_the_suns():
    f = figures(USUAL)
    assert percent(f.green.of_sun, f.green.of_back) == (35, 53)
    assert percent(f.blue.of_sun, f.red.of_sun) == (28, 36)
    for part in ("of_sun", "of_back"):
        assert sum(getattr(band, part) for band in (f.blue, f.green, f.red)) == pytest.approx(1)


def test_crossed_once_the_same_pigments_would_keep_49_of_100_green_photons():
    f = figures(USUAL)
    assert percent(f.green.straight, f.middle_straight, f.middle_kept) == (49, 36, 71)
    assert round(100 * f.middle_straight, 1) == 35.7
    # In the blue the scattering changes nothing: all is swallowed at the first crossing anyway.
    assert percent(f.blue.straight) == (96,)


def test_54_of_the_79_are_the_chlorophylls_own():
    assert percent(figures(USUAL).green.chlorophyll) == (54,)


def test_the_leaf_that_loses_its_chlorophyll_turns_yellow_with_its_carotenoids_left():
    f = figures(Setup(0.0, 10.0))
    assert f.name == "yellow"
    assert (f.blue.of_100, f.green.of_100, f.red.of_100) == ((5, 2, 93), (29, 33, 38), (42, 47, 11))
    names = [figures(Setup(float(c), 10.0)).name for c in range(40, -1, -1)]
    # Green down to 15 or so, yellow from there on, once.
    assert names == ["green"] * names.count("green") + ["yellow"] * names.count("yellow")
    assert 40 - names.count("green") in (14, 15)
    assert figures(Setup(0.0, 0.0)).name == "pale"


def test_twice_the_chlorophyll_brings_only_nine_more_of_100_green_photons():
    assert percent(figures(Setup(80.0, 10.0)).green.kept) == (88,)


def test_a_dark_leaf_and_a_light_one():
    assert figures(Setup(80.0, 20.0)).green.of_100 == (6, 4, 90)
    assert figures(Setup(20.0, 5.0)).green.of_100 == (17, 19, 64)


def test_the_chlorophyll_is_weakest_in_the_green_twenty_times_weaker_than_in_the_red():
    chlorophyll = {FROM_NM + 5 * k: values[1] for k, values in enumerate(TABLE) if FROM_NM + 5 * k <= 700}
    assert min(chlorophyll, key=chlorophyll.__getitem__) == 525
    red = {nm: value for nm, value in chlorophyll.items() if nm >= 600}
    assert max(red, key=red.__getitem__) == 675
    assert red[675] / chlorophyll[525] == pytest.approx(20, rel=0.02)


def test_a_joule_of_sunlight_brings_4_56_micromoles_of_photons():
    assert round(photons_per_joule(), 2) == 4.56
    assert (SUN_K, PLATES, DRY_G_CM2, USUAL.chlorophyll, USUAL.carotenoids) == (5800.0, 1.4, 0.012, 40.0, 10.0)


def test_the_share_that_enters_agrees_with_sterns_closed_form_and_with_upright_light():
    # Stern 1964: diffuse light on n = 1.5 loses 9.18 % at the face; upright light ((n − 1)/(n + 1))² = 4 %.
    assert 1 - enters(1.5, 90.0) == pytest.approx(0.0918, abs=2e-4)
    assert 1 - enters(1.5, 0.01) == pytest.approx(0.04, abs=1e-6)


@pytest.mark.parametrize("count", [2, 3])
def test_a_pile_of_whole_plates_is_the_plates_put_on_one_by_one(monkeypatch: pytest.MonkeyPatch, count: int):
    monkeypatch.setattr(leaf_colour, "PLATES", float(count))
    for nm in (450, 550, 675, 780):
        k = swallowed(USUAL, nm)[0] / count
        r, t = plate(k, row(nm)[0], 90.0)
        first_r, first_t = plate(k, row(nm)[0], 40.0)
        rest_r, rest_t = r, t
        for _ in range(count - 2):
            between = 1 - r * rest_r
            rest_r, rest_t = r + t * t * rest_r / between, t * rest_t / between
        between = 1 - rest_r * r
        back, through = leaf(USUAL, nm)
        assert back == pytest.approx(first_r + first_t * rest_r * t / between, rel=1e-9)
        assert through == pytest.approx(first_t * rest_t / between, rel=1e-9)


def test_nothing_is_lost_and_nothing_gained():
    for setup in (Setup(a, b) for a in CHLOROPHYLL for b in CAROTENOIDS):
        for nm in range(380, 781, 5):
            back, through = leaf(setup, nm)
            assert 0 < back < 1 and 0 <= through < 1 and back + through < 1
            assert 0 < straight(setup, nm) < 1
        for band in (figures(setup).blue, figures(setup).green, figures(setup).red):
            assert band.back + band.through + band.kept == pytest.approx(1)
            assert band.chlorophyll <= band.kept
            assert sum(band.of_100) == 100
            for whole, share in zip(band.of_100, (band.back, band.through, band.kept), strict=True):
                assert abs(whole - 100 * share) < 1


def test_the_table_stands_every_five_nanometres_and_below_400_its_first_row():
    assert len(TABLE) == (780 - FROM_NM) // 5 + 1
    assert row(380) == row(400) == TABLE[0]
    assert row(780) == TABLE[-1]


@pytest.mark.parametrize("wrong", [(-1.0, 10.0), (101.0, 10.0), (40.0, -0.1), (40.0, 31.0), (math.nan, 10.0)])
def test_refuses_what_no_leaf_holds(wrong: tuple[float, float]):
    with pytest.raises(ValueError, match="a leaf holds"):
        Setup(*wrong)


def test_the_check_cases_hold():
    found = results("greenleaf")
    assert [r.key for r in found] == ["green", "red", "thick", "autumn", "photons", "once"]
    assert all(r.deviation <= r.tolerance for r in found)
    assert [r.key for r in found if r.derived] == ["once"]
    # The thick leaf: compared with the middle of 80 to 90 %, the model "just under 90 %".
    thick = found[2]
    assert thick.expected == (80 + 90) / 2 and round(thick.measured) == 90 > thick.measured
