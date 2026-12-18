"""The pupil and the light: the engine against Watson & Yellott's formula and
every figure the page's words state.

The page's start, 1 cd/m², 30 years, a 60° field, both eyes, and its pupils of
5.12 mm, 20.6 trolands, F = 2827 and 5.16 mm at the reference age; the page's
eight decades, 10⁻⁴ to 10⁴ cd/m², a hundred million times the light; a
20-year-old's 8.1 and 2.15 mm; the age slope, −0.053 and +0.002 mm a year; the
pupil's share, 12.3 at 30, 14.1 at 20, 5.2 at 80, at most 17.1; the decades at
noon, 8 = 1.09 + 6.91; one eye lit as both in a tenth of the light; the fit of
Figure 19, 0.837, 1.208, 99.8 %; the formula's ends, 7.75 and 2 mm; the
refusals; and the checks with the figures their words state.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import pupil, pupil_figures, pupil_fit

pytestmark = pytest.mark.unit

PAGE = pupil.Observer()


def test_the_page_starts_at_1_cd_m2_for_a_30_year_old_with_both_eyes_on_a_60_degree_field():
    assert (pupil.START_CD_M2, pupil.START_AGE, pupil.START_FIELD_DEG, pupil.START_EYES) == (1.0, 30.0, 60.0, 2)
    assert (PAGE.age_years, PAGE.field_deg, PAGE.eyes) == (30.0, 60.0, 2)
    f = pupil_figures(PAGE, 1.0)
    assert f"{f.flux:.0f}" == "2827" and f.flux == pytest.approx(900 * math.pi)
    assert f"{f.reference_mm:.2f}" == "5.16"
    assert f"{f.diameter_mm:.2f}" == "5.12"
    assert f"{f.trolands:.1f}" == "20.6" and f.trolands == f.area_mm2


def test_the_page_spans_eight_decades_from_a_cloudy_night_to_the_noon_sky():
    assert (pupil.DARKEST, pupil.BRIGHTEST) == (1e-4, 1e4)
    assert pytest.approx(1e8) == pupil.BRIGHTEST / pupil.DARKEST
    assert pupil_figures(PAGE, pupil.BRIGHTEST).light_decades == pytest.approx(8.0)
    assert pupil_figures(PAGE, pupil.DARKEST).light_decades == 0.0


def test_stanley_and_davies_run_from_7_75_mm_in_the_dark_to_2_mm_in_the_brightest_light():
    assert pupil.stanley_davies_mm(0.0) == 7.75
    assert pupil.stanley_davies_mm(1e30) == pytest.approx(2.0, abs=1e-9)
    # At F = 846 the power is 1: 7.75 − 5.75/3.
    assert pupil.stanley_davies_mm(846.0) == pytest.approx(7.75 - 5.75 / 3)
    widths = [pupil.stanley_davies_mm(10**k) for k in range(-6, 13)]
    assert all(a > b for a, b in itertools.pairwise(widths)), "narrower with every decade"


def test_older_pupils_open_less_in_the_dark_and_hardly_differ_in_bright_light():
    assert pupil.REFERENCE_AGE == 28.58 and (pupil.YOUNGEST, pupil.OLDEST) == (20.0, 83.0)
    assert f"{pupil.age_slope(7.75):.3f}" == "-0.053"
    assert f"{pupil.age_slope(2.0):.3f}" == "0.002"
    # At the reference age the pupil is Stanley & Davies' own.
    assert pupil.aged_mm(5.0, pupil.REFERENCE_AGE) == 5.0
    young = pupil.Observer(age_years=20.0)
    assert f"{pupil.diameter_mm(young, pupil.DARKEST):.1f}" == "8.1"
    assert f"{pupil.diameter_mm(young, pupil.BRIGHTEST):.2f}" == "2.15"
    nights = [pupil.diameter_mm(pupil.Observer(age_years=y), pupil.DARKEST) for y in (20, 40, 60, 83)]
    assert all(a > b for a, b in itertools.pairwise(nights))
    noons = [pupil.diameter_mm(pupil.Observer(age_years=y), pupil.BRIGHTEST) for y in (20, 83)]
    assert noons[1] - noons[0] < 0.05, "in bright light age hardly matters"


def test_the_formula_is_the_papers_with_its_demonstration_s_4_839_mm():
    assert f"{pupil.diameter_mm(pupil.Observer(age_years=40.0), 1.0):.3f}" == "4.839"
    # By hand from eq. 10 and eqs. 18–19.
    f = 1.0 * math.pi * 30**2
    x = (f / 846) ** 0.41
    d_sd = 7.75 - 5.75 * x / (x + 2)
    assert pupil.diameter_mm(PAGE, 1.0) == pytest.approx(d_sd + 1.42 * (0.021323 - 0.0095623 * d_sd), rel=1e-14)


def test_one_eye_lit_counts_as_a_tenth_of_the_light_in_both():
    assert (pupil.ONE_EYE, pupil.BOTH_EYES) == (0.1, 1.0)
    one = pupil.Observer(eyes=1)
    for luminance in (1e-4, 0.3, 100.0, 1e4):
        assert pupil.diameter_mm(one, luminance) == pytest.approx(pupil.diameter_mm(PAGE, luminance / 10), rel=1e-14)
        assert pupil.diameter_mm(one, luminance) > pupil.diameter_mm(PAGE, luminance), "the pupils stay wider"
    assert f"{pupil.diameter_mm(one, 100.0):.3f}" == "3.828"


def test_the_retina_gets_the_luminance_times_the_pupil_s_area():
    assert pupil.area_mm2(2.0) == pytest.approx(math.pi)
    assert pupil.trolands(100.0, 2.0) == pytest.approx(100 * math.pi)
    dazzled = pupil_figures(pupil.Observer(eyes=1), 1e4)
    assert f"{dazzled.diameter_mm:.3f}" == "2.383" and f"{dazzled.area_mm2:.3f}" == "4.461"
    assert f"{dazzled.trolands:.0f}" == "44605"


def test_the_pupil_alone_takes_12_3_of_eight_decades_at_30_and_at_most_17_1():
    assert f"{pupil.span(PAGE):.1f}" == "12.3"
    assert f"{pupil.span(pupil.Observer(age_years=20.0)):.1f}" == "14.1"
    assert f"{pupil.span(pupil.Observer(age_years=80.0)):.1f}" == "5.2"
    assert f"{pupil.limit_span(20.0):.1f}" == "17.1"
    assert pupil_figures(PAGE, 1.0).limit_span == pupil.limit_span(30.0)
    assert f"{pupil.limit_span(30.0):.1f}" == "14.7"
    assert pupil.limit_span(pupil.REFERENCE_AGE) == pytest.approx((7.75 / 2) ** 2)
    assert f"{pupil.limit_span(pupil.REFERENCE_AGE):.1f}" == "15.0"
    for y in (20.0, 30.0, 50.0, 83.0):
        assert pupil.span(pupil.Observer(age_years=y)) < pupil.limit_span(y), "eight decades are not the ends"
    # The field and the eyes move where the pupil is, not the formula's limit.
    spans = {pupil.span(pupil.Observer(field_deg=f, eyes=e)) for f in (1.0, 60.0) for e in (1, 2)}
    assert len(spans) == 4


def test_at_noon_the_pupil_takes_1_09_of_the_light_s_8_decades_and_the_retina_6_91():
    noon = pupil_figures(PAGE, pupil.BRIGHTEST)
    assert f"{noon.pupil_decades:.2f}" == "1.09" and f"{noon.retina_decades:.2f}" == "6.91"
    assert noon.held_back == pytest.approx(noon.span)
    assert noon.light_decades == pytest.approx(noon.pupil_decades + noon.retina_decades)
    # The retina's decades are its trolands' against the night's.
    night = pupil_figures(PAGE, pupil.DARKEST)
    assert noon.retina_decades == pytest.approx(math.log10(noon.trolands / night.trolands))
    assert night.held_back == 1.0


def test_the_retina_s_light_is_nearly_a_line_with_figure_19_s_slope():
    line = pupil_fit(PAGE)
    assert f"{line.slope:.6f}" == "0.836772" and f"{line.intercept:.5f}" == "1.20782"
    assert f"{line.slope:.3f}" == "0.837" and f"{line.intercept:.3f}" == "1.208"
    assert f"{100 * line.r_squared:.1f}" == "99.8"
    assert pupil.FIT_POINTS == 81
    # Sampled a hundredth of a decade apart, the slope the check's step names.
    xs = [-4 + i / 100 for i in range(801)]
    ys = [math.log10(pupil.trolands(10**x, pupil.diameter_mm(PAGE, 10**x))) for x in xs]
    mx, my = sum(xs) / len(xs), sum(ys) / len(ys)
    slope = sum((x - mx) * (y - my) for x, y in zip(xs, ys, strict=True)) / sum((x - mx) ** 2 for x in xs)
    assert f"{slope:.5f}" == "0.83584"


def test_the_engine_refuses_what_the_formula_does_not_cover():
    with pytest.raises(ValueError, match="from 20 to 83 years"):
        pupil.Observer(age_years=19.0)
    with pytest.raises(ValueError, match="from 20 to 83 years"):
        pupil.limit_span(90.0)
    with pytest.raises(ValueError, match=r"0\.4° to 60°"):
        pupil.Observer(field_deg=90.0)
    with pytest.raises(ValueError, match="one eye or in both"):
        pupil.Observer(eyes=3)
    with pytest.raises(ValueError, match="one eye or in both"):
        pupil.Observer(eyes=True)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="cd/m²"):
        pupil.diameter_mm(PAGE, 0.0)
    with pytest.raises(ValueError, match="cd/m²"):
        pupil.trolands(1e9, 2.0)
    with pytest.raises(ValueError, match="naught or more"):
        pupil.stanley_davies_mm(-1.0)


def test_the_six_checks_hold():
    found = results("pupil")
    assert [r.key for r in found] == ["demonstration", "one_eye", "winn", "troland", "span", "fit"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, False, False, True, True]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("pupil")}
    assert found["demonstration"].expected == 4.839
    # The demonstration by hand: F = 900π, D_SD = 5.159 mm, a slope of −0.0280 mm a year, 11.42 years.
    d_sd = pupil.stanley_davies_mm(900 * math.pi)
    assert f"{d_sd:.3f}" == "5.159" and f"{pupil.age_slope(d_sd):.4f}" == "-0.0280"
    assert f"{found['one_eye'].expected:.3f}" == "3.828"
    assert f"{100 * math.pi * 900 * 0.1:.0f}" == "28274"
    assert f"{found['winn'].expected:.3f}" == "5.896" and f"{found['winn'].measured:.3f}" == "5.920"
    assert f"{1 / math.sqrt(91):.3f}" == "0.105" and f"{100 * found['winn'].tolerance:.1f}" == "1.8"
    assert f"{100 * found['winn'].deviation:.1f}" == "0.4"
    assert f"{found['troland'].expected:.0f}" == "44605"
    assert f"{found['span'].expected:.1f}" == "12.3"
    widest, narrowest = pupil.diameter_mm(PAGE, 1e-4), pupil.diameter_mm(PAGE, 1e4)
    assert f"{widest:.3f}" == "7.570" and f"{narrowest:.3f}" == "2.157"
    assert found["fit"].expected == 0.836772 and f"{found['fit'].measured:.7f}" == "0.8367720"
    assert found["span"].setting == {"luminance_cd_m2": 1e4, "field_deg": 60.0, "age_years": 30.0, "eyes": 2.0}
    assert found["winn"].setting == {"luminance_cd_m2": 9.0, "field_deg": 10.0, "age_years": 50.0, "eyes": 1.0}
