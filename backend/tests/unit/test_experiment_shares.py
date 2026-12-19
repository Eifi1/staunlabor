"""The picture from two patterns' engine against what its page states.

Every figure in the page's catalogue sentences is asserted here: twenty by
twenty pixels, each two by two subpixels, two of them black in each of six
patterns; sheet 1 drawn without the picture, sheet 2 its pattern or the
complement; stacked, a white pixel half black and a black one whole, the
contrast a half; each pattern a sixth on white and on black pixels alike, for
either sheet; one subpixel aside 79.2 % against 70.8 %, diagonally 77.1 %
against 72.9 %, a whole pixel aside 75 % on both; the heart's 178 black pixels;
the χ² test's 11.07 at 5 % for five degrees, a thousand sheets flagged about one
in twenty with a mean near five; two horizontal patterns as safe; one pattern
only giving sheet 2's picture away with χ² = 400; 6^400 ≈ 10^311 first sheets;
2 mm subpixels merging from 6.9 m, 1 mm from 3.4 m; a first sheet used twice
showing where two pictures differ; the refusals; and the checks' figures.
"""

from __future__ import annotations

import itertools
import math
from fractions import Fraction

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import shares_figures
from staunlabor.domain.experiments import visual_shares as v

pytestmark = pytest.mark.unit

PAGE = (v.START_PICTURE, v.START_SEED, v.START_SCHEME)


def _page(**changes: object) -> v.SharesFigures:
    setting: dict[str, object] = {
        "name": v.START_PICTURE,
        "seed": v.START_SEED,
        "scheme": v.START_SCHEME,
        "dx": 0,
        "dy": 0,
        "subpixel_mm": v.START_SUBPIXEL_MM,
        "distance_m": v.START_DISTANCE_M,
    }
    setting.update(changes)
    return shares_figures(**setting)  # type: ignore[arg-type]


def test_the_pictures_are_twenty_pixels_square_each_two_by_two_subpixels():
    assert v.SIZE == 20 and v.SUB == 2
    for name in v.PICTURES:
        rows = v.PICTURES[name]
        assert len(rows) == 20 and all(len(row) == 20 and set(row) <= {"#", "."} for row in rows), name
    assert {name: sum(v.picture(name)) for name in v.PICTURES} == {"heart": 178, "key": 84, "star": 136, "eye": 112}
    assert len(v.subpixels(v.shares(*PAGE).first)) == 40 * 40


def test_the_six_patterns_have_two_black_subpixels_and_their_complements_among_them():
    assert len(v.PATTERNS) == 6 and len(set(v.PATTERNS)) == 6
    for k, pattern in enumerate(v.PATTERNS):
        assert sum(pattern) == 2
        assert v.PATTERNS[k ^ 1] == tuple(1 - x for x in pattern)
    # Every way to choose two of four subpixels: C(4, 2) = 6.
    assert {frozenset(i for i in range(4) if p[i]) for p in v.PATTERNS} == {
        frozenset(c) for c in itertools.combinations(range(4), 2)
    }


def test_sheet_1_does_not_depend_on_the_picture_and_sheet_2_follows_the_rule():
    first = {name: v.shares(name, v.START_SEED, "six").first for name in v.PICTURES}
    assert len(set(first.values())) == 1
    for name in v.PICTURES:
        s = v.shares(name, v.START_SEED, "six")
        for a, b, black in zip(s.first, s.second, v.picture(name), strict=True):
            assert b == (a ^ 1 if black else a)
    # Another seed, another pair; the same seed, the same pair.
    assert v.shares(*PAGE) == v.shares(*PAGE)
    assert v.shares(v.START_PICTURE, v.START_SEED + 1, "six").first != first["heart"]


def test_stacked_a_white_pixel_is_half_black_and_a_black_one_whole():
    for name in v.PICTURES:
        for seed in (0, 7, v.START_SEED):
            light, dark = v.darkness(name, v.shares(name, seed, "six"), 0, 0)
            assert light == 0.5 and dark == 1.0
    f = _page()
    assert f.covered == 400 and f.black_pixels == 178
    assert f.light == 0.5 and f.dark == 1.0 and f.expected_light == 0.5 and f.expected_dark == 1.0
    # The contrast: (4 − 2)/4.
    assert f.dark - f.light == 0.5


def test_each_sheet_alone_is_medium_grey_and_each_pattern_a_sixth_on_either_colour():
    for scheme, n in (("six", 6), ("two", 2)):
        for black in (False, True):
            for at in range(4):
                # Sheet 1 and sheet 2 alike: each subpixel black with one chance in two.
                assert v._chance_black(scheme, None, at) == 0.5
                assert v._chance_black(scheme, black, at) == 0.5
        # Sheet 2's pattern: the complement of an even draw is an even draw.
        choices = v.SCHEMES[scheme]
        assert sorted(k ^ 1 for k in choices) == sorted(choices) and len(choices) == n
    s = v.shares(*PAGE)
    for sheet in (s.first, s.second):
        grid = v.subpixels(sheet)
        assert sum(grid) == 2 * 400


def test_a_shift_of_one_subpixel_leaves_a_faint_negative_and_a_whole_pixel_nothing():
    def exact(dx: int, dy: int) -> tuple[Fraction, Fraction]:
        light, dark = v.expected_darkness("heart", "six", dx, dy)
        assert light is not None and dark is not None
        return Fraction(light).limit_denominator(100), Fraction(dark).limit_denominator(100)

    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        assert exact(dx, dy) == (Fraction(19, 24), Fraction(17, 24))
    for dx, dy in ((1, 1), (1, -1), (-1, 1), (-1, -1)):
        assert exact(dx, dy) == (Fraction(37, 48), Fraction(35, 48))
    for dx, dy in ((2, 0), (0, 2), (3, 1), (-2, -2), (5, 0)):
        assert exact(dx, dy) == (Fraction(3, 4), Fraction(3, 4))
    assert f"{100 * 19 / 24:.1f}" == "79.2" and f"{100 * 17 / 24:.1f}" == "70.8"
    assert f"{100 * 37 / 48:.1f}" == "77.1" and f"{100 * 35 / 48:.1f}" == "72.9"
    # Every picture alike: the expectation does not depend on it.
    for name in v.PICTURES:
        light, dark = v.expected_darkness(name, "six", 1, 0)
        assert light == pytest.approx(19 / 24, abs=1e-15) and dark == pytest.approx(17 / 24, abs=1e-15)


def test_the_expectation_is_what_many_sheets_show_on_average():
    # Summed over many seeds, the counted darkness tends to the exact one.
    for dx, dy in ((1, 0), (1, 1), (2, 0)):
        light_sum, dark_sum, n = 0.0, 0.0, 200
        for seed in range(n):
            light, dark = v.darkness("heart", v.shares("heart", seed, "six"), dx, dy)
            assert light is not None and dark is not None
            light_sum += light
            dark_sum += dark
        exact_light, exact_dark = v.expected_darkness("heart", "six", dx, dy)
        assert light_sum / n == pytest.approx(exact_light, abs=0.005)
        assert dark_sum / n == pytest.approx(exact_dark, abs=0.005)


def test_the_page_s_sheets_shifted_show_what_the_figures_say():
    one = _page(dx=1)
    assert one.covered == 380 and f"{100 * one.light:.1f}" == "80.8" and f"{100 * one.dark:.1f}" == "70.2"
    beside = _page(dx=44)
    assert beside.covered == 0 and beside.light is None and beside.dark is None
    assert beside.expected_light is None and beside.expected_dark is None


def test_the_chi_square_test_at_five_degrees_flags_eleven_point_o_seven_at_five_percent():
    assert v.p_value(11.0705, 5) == pytest.approx(0.05, rel=1e-5)
    assert v.p_value(11.07, 5) == pytest.approx(0.05, rel=2e-3)
    # The table's 5 % column for one to six degrees, and a few more of its cells.
    for dof, chi in ((1, 3.84), (2, 5.99), (3, 7.81), (4, 9.49), (5, 11.07), (6, 12.59)):
        assert v.p_value(chi, dof) == pytest.approx(0.05, rel=3e-3), dof
    for dof, chi, p in ((5, 4.35, 0.50), (5, 15.09, 0.01), (5, 20.52, 0.001), (1, 6.63, 0.01), (10, 18.31, 0.05)):
        assert v.p_value(chi, dof) == pytest.approx(p, rel=1e-2), (dof, chi)
    assert v.p_value(0.0, 5) == 1.0 and v.p_value(3.0, 0) == 1.0
    # One degree: erfc of √(χ²/2), the normal's two tails.
    assert v.p_value(1.96**2, 1) == pytest.approx(0.05, rel=1e-3)
    assert v.erf(0.5) == pytest.approx(math.erf(0.5), rel=1e-15) and v.erf(7.0) == 1.0 and v.erf(-7.0) == -1.0


def test_pearson_s_statistic_against_its_sum_written_out():
    table = ((36, 28, 37, 47, 34, 40), (16, 38, 33, 33, 26, 32))
    n = sum(map(sum, table))
    by_hand = 0.0
    for i, j in itertools.product(range(2), range(6)):
        e = sum(table[i]) * (table[0][j] + table[1][j]) / n
        by_hand += (table[i][j] - e) ** 2 / e
    chi, dof = v.chi_square(table)
    assert chi == pytest.approx(by_hand, rel=1e-14) and dof == 5
    # Empty columns add no degree; a table with one column has none.
    assert v.chi_square(((3, 0, 0), (0, 0, 5))) == (pytest.approx(8.0), 1)
    assert v.chi_square(((3, 0), (5, 0))) == (0.0, 0)
    assert v.chi_square(((0, 0), (0, 0))) == (0.0, 0)


def test_the_page_s_sheets_tested_alone_give_nothing_away():
    f = _page()
    assert f.first.dof == 5 and f.second.dof == 5
    assert f"{f.first.chi:.2f}" == "9.11" and f"{f.first.p:.2f}" == "0.10"
    assert f"{f.second.chi:.2f}" == "4.25" and f"{f.second.p:.2f}" == "0.51"
    assert sum(f.first.light) == 222 and sum(f.first.dark) == 178


def test_a_thousand_sheets_are_flagged_about_one_in_twenty_as_pure_noise_is():
    r = v.run(*PAGE, v.RUN_SHEETS)
    assert r.sheets == 1000 and r.dof_first == 5 and r.dof_second == 5
    assert f"{100 * r.flagged_first:.1f}" == "5.7" and f"{100 * r.flagged_second:.1f}" == "5.9"
    assert f"{r.mean_first:.2f}" == "5.11" and f"{r.mean_second:.2f}" == "5.01"
    # Three standard errors of a share of a thousand at 5 %: 2.1 points.
    for share in (r.flagged_first, r.flagged_second):
        assert abs(share - 0.05) <= 3 * math.sqrt(0.05 * 0.95 / 1000)


def test_two_horizontal_patterns_are_as_safe_and_one_pattern_gives_the_picture_away():
    two = v.run(v.START_PICTURE, v.START_SEED, "two", v.RUN_SHEETS)
    assert two.dof_first == 1 and two.dof_second == 1
    assert f"{100 * two.flagged_first:.1f}" == "5.4" and f"{100 * two.flagged_second:.1f}" == "5.9"
    one = v.run(v.START_PICTURE, v.START_SEED, "one", 100)
    assert one.flagged_first == 0.0 and one.dof_first == 0 and one.mean_first == 0.0
    assert one.flagged_second == 1.0 and one.dof_second == 1
    # Only the horizontal patterns: a dot down turns the picture negative, a dot aside keeps it.
    assert v.expected_darkness("heart", "two", 0, 1) == pytest.approx((0.875, 0.625), abs=1e-15)
    assert v.expected_darkness("heart", "two", 1, 0) == pytest.approx((0.625, 0.875), abs=1e-15)
    f = _page(scheme="one")
    assert f.second.chi == pytest.approx(400.0, rel=1e-14) and f.second.p == 0.0
    assert f.second.light == (222, 0, 0, 0, 0, 0) and f.second.dark == (0, 178, 0, 0, 0, 0)
    assert f.first.chi == 0.0 and f.first.p == 1.0
    # Stacked, it shows the picture all the same.
    assert f.light == 0.5 and f.dark == 1.0


def test_six_to_the_four_hundredth_first_sheets():
    f = _page()
    assert f.sheets_log10 == pytest.approx(400 * math.log10(6), rel=1e-15)
    assert f"{f.sheets_log10:.0f}" == "311"
    assert (
        _page(scheme="two").sheets_log10 == pytest.approx(400 * math.log10(2)) and _page(scheme="one").sheets_log10 == 0
    )


def test_the_dots_merge_where_a_subpixel_is_under_a_minute_of_arc():
    assert f"{v.merge_m(2.0):.1f}" == "6.9" and f"{v.merge_m(1.0):.1f}" == "3.4"
    assert f"{v.merge_m(1.75):.2f}" == "6.02"
    # The visual angle's formula turned round, at a minute of arc.
    d = v.merge_m(2.0)
    assert 2 * math.atan(0.002 / (2 * d)) == pytest.approx(math.radians(1 / 60), rel=1e-12)
    assert not _page().merged and _page(distance_m=7.0).merged and _page(distance_m=6.875).merged is False


def test_a_first_sheet_used_twice_shows_where_two_pictures_differ():
    heart, star = v.shares("heart", v.START_SEED, "six"), v.shares("star", v.START_SEED, "six")
    assert heart.first == star.first
    grid = v.stacked(heart.second, star.second, 0, 0)
    side = v.SIZE * v.SUB
    differ = [a != b for a, b in zip(v.picture("heart"), v.picture("star"), strict=True)]
    shares = {True: [], False: []}
    for i, d in enumerate(differ):
        r, c = divmod(i, v.SIZE)
        top, left = 2 * r * side, 2 * c
        shares[d].append(
            (grid[top + left] + grid[top + left + 1] + grid[top + side + left] + grid[top + side + left + 1]) / 4
        )
    assert set(shares[False]) == {0.5} and set(shares[True]) == {1.0}


def test_the_engine_refuses_what_no_exhibit_can_be():
    with pytest.raises(ValueError, match="the pictures are"):
        v.picture("cat")
    with pytest.raises(ValueError, match="the schemes are"):
        v.shares("heart", 1, "three")
    with pytest.raises(ValueError, match="seed is a whole number"):
        v.shares("heart", -1, "six")
    with pytest.raises(ValueError, match="seed is a whole number"):
        v.uniforms(True, 3)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="too many draws"):
        v.uniforms(1, 401)
    with pytest.raises(ValueError, match="whole subpixels"):
        v.stacked(v.shares(*PAGE).first, v.shares(*PAGE).second, 81, 0)
    with pytest.raises(ValueError, match="whole subpixels"):
        v.covered(0, 1.5)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="a sheet is 400 patterns"):
        v.subpixels((0,) * 399)
    with pytest.raises(ValueError, match="a sheet is 400 patterns"):
        v.counts("heart", (6,) * 400)
    with pytest.raises(ValueError, match="rows of one length"):
        v.chi_square(((1, 2), (3,)))
    with pytest.raises(ValueError, match="degrees of freedom"):
        v.p_value(1.0, -1)
    with pytest.raises(ValueError, match="naught or more"):
        v.p_value(math.nan, 5)
    with pytest.raises(ValueError, match=r"0\.1 to 10 mm"):
        v.merge_m(0.0)
    with pytest.raises(ValueError, match=r"0\.1 to 100 m"):
        _page(distance_m=0.0)
    with pytest.raises(ValueError, match="1 to 10000 pairs"):
        v.run(*PAGE, 0)


def test_the_mulberry32_draws_are_forest_s():
    from staunlabor.domain.experiments import forest_fire

    assert v.uniforms(v.START_SEED, 400) == forest_fire.uniforms(v.START_SEED, 400)
    assert v.uniforms(2**32 - 1, 5) == forest_fire.uniforms(2**32 - 1, 5)


def test_the_six_checks_hold():
    found = results("shares")
    assert [r.key for r in found] == ["contrast", "critical", "mean_chi", "one_subpixel", "no_chance", "acuity"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, False, True, False, False]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("shares")}
    assert found["contrast"].expected == 0.5 and found["contrast"].measured == 0.5
    assert f"{found['critical'].measured:.5f}" == "0.05001"
    assert f"{100 * found['critical'].tolerance:.1f}" == "0.2"
    assert f"{found['mean_chi'].measured:.2f}" == "5.01" and f"{100 * found['mean_chi'].tolerance:.0f}" == "6"
    assert found["mean_chi"].setting["sheets"] == 1000.0
    assert found["one_subpixel"].expected == pytest.approx(-1 / 12, rel=1e-14)
    assert found["one_subpixel"].setting["dx"] == 1.0
    assert found["no_chance"].expected == 400.0 and found["no_chance"].setting["scheme"] == "one"
    assert f"{found['acuity'].measured:.3f}" == "6.016" and f"{100 * found['acuity'].deviation:.2f}" == "0.27"
    assert f"{100 * found['acuity'].tolerance:.2f}" == "0.29"
    assert found["acuity"].setting["subpixel_mm"] == 1.75
    for r in found.values():
        assert r.setting["picture"] == "heart" and r.setting["seed"] == 1994.0
