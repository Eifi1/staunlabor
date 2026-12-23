"""The engine of when an eye sees sharply against what its page states.

Every figure in the page's catalogue sentences is asserted here: the reduced eye's
22.22 mm; −2.58 and 2.83 dioptres for a millimetre too much and too little, −3.79
for the start's 1.5 mm; the lens's 15.5, 9.5, 5 and 0.5 dioptres at 10, 30, 45 and
60 and the book at 25 cm until 48; 0.21 dioptres for the short-sighted eye's book;
near and far points; the blur of 52 minutes of arc, 1.7 moons and 0.27 mm, and 13
through a hole; the glass of −3.97, ground as −4, and the 3.75 for reading at 60;
the windows of 9.5 and 10.4 dioptres; a dioptre's half acuity; the measured lens;
what instruments find at 40, by Anderson's two fits;
the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import eye_accommodation as eye
from staunlabor.domain.experiments import eye_figures

pytestmark = pytest.mark.unit

PAGE = eye.Eye()
MOUNTAIN = replace(PAGE, looks_at="mountain")
FITS = replace(PAGE, extra_mm=0.0)
LONG = replace(PAGE, extra_mm=-1.0)

#: What instruments find the lens to add at 40, dioptres: the two fits in the abstract of
#: H. A. Anderson and others, Invest. Ophthalmol. Vis. Sci. 49, 2919 (2008), doi 10.1167/iovs.07-1492,
#: to their own 140 people of 3 to 40 years and to those with earlier studies' up to 70.
MEASURED_AT_40_D = (7.33 - 0.0035 * (40 - 3) ** 2, 7.083 / (1 + math.exp(0.2031 * (40 - 36.2) - 0.6109)))
#: The standard deviation of the front radius at 3 dioptres, mm, and the people measured (Xiang and
#: others 2021: 23 recruited, one excluded).
LENS_SPREAD_MM, LENS_PEOPLE = 1.16, 22


def _cm(metres: float | None, digits: int = 1) -> str:
    assert metres is not None
    return f"{100 * metres:.{digits}f}"


def test_the_reduced_eye_meets_parallel_light_after_22_22_mm():
    assert f"{eye.LENGTH_MM:.2f}" == "22.22"
    seen = eye_figures(replace(FITS, looks_at="mountain")).mountain
    assert seen.focus_mm == pytest.approx(eye.LENGTH_MM, rel=1e-12)
    assert seen.missing_d == 0 and seen.blur_arcmin == 0 and seen.acuity == 1


def test_a_millimetre_too_long_makes_2_58_dioptres_too_many_and_one_too_short_2_83_too_few():
    assert f"{eye.refraction_d(1):.2f}" == "-2.58"
    assert f"{eye.refraction_d(-1):.2f}" == "2.83"
    assert f"{eye.refraction_d(1.5):.2f}" == "-3.79"
    # The two ways of writing it on the page.
    length = eye.LENGTH_MM / 1000 + 0.0015
    assert eye.refraction_d(1.5) == pytest.approx(eye.INDEX / length - eye.POWER_D, rel=1e-12)


def test_light_from_25_cm_spreads_by_4_dioptres_and_from_a_metre_by_one():
    assert eye.arriving_d(0.25, 0) == pytest.approx(-4, rel=1e-12)
    assert eye.arriving_d(1, 0) == pytest.approx(-1, rel=1e-12)
    assert eye.arriving_d(None, 0) == 0


def test_the_lens_adds_less_with_every_year():
    assert [round(eye.amplitude_d(age), 9) for age in (10, 30, 45, 60)] == [15.5, 9.5, 5.0, 0.5]
    assert eye.amplitude_d(80) == 0
    # What people still call sharp at 40, and what instruments find.
    assert f"{eye.amplitude_d(40):.1f}" == "6.5" and [f"{d:.1f}" for d in MEASURED_AT_40_D] == ["2.5", "3.3"]
    # The fitting eye's book at 25 cm: sharp until 48, no longer at 49.
    assert eye.amplitude_d(48) >= 4 > eye.amplitude_d(49)
    at_48, at_49 = (eye_figures(replace(FITS, age=age)).book.missing_d for age in (48.0, 49.0))
    assert at_48 == pytest.approx(0, abs=1e-12) and at_49 > 0


def test_the_short_sighted_eye_reads_almost_without_its_lens_and_misses_the_mountain():
    f = eye_figures(PAGE)
    assert f"{f.used_d:.2f}" == "0.21" and f.book.missing_d == pytest.approx(0, abs=1e-12)
    assert eye_figures(FITS).used_d == pytest.approx(4, rel=1e-12)
    away = eye_figures(MOUNTAIN)
    assert away.used_d == 0 and f"{away.mountain.missing_d:.2f}" == "-3.79"
    # It meets before the retina.
    assert away.mountain.focus_mm < eye.LENGTH_MM + PAGE.extra_mm


def test_how_far_each_eye_sees_at_thirty():
    fits, short, long = (eye_figures(e) for e in (FITS, PAGE, LONG))
    assert _cm(fits.near_m) == "10.5" and fits.far_m is None
    assert _cm(short.near_m) == "7.5" and _cm(short.far_m, 0) == "26"
    assert _cm(long.near_m, 0) == "15" and long.far_m is None
    assert f"{eye_figures(replace(LONG, looks_at='mountain')).used_d:.2f}" == "2.83"


def test_the_blur_is_52_minutes_of_arc_and_a_quarter_of_it_through_a_hole():
    wide = eye_figures(MOUNTAIN).mountain
    assert f"{wide.blur_arcmin:.0f}" == "52" and f"{wide.blur_arcmin / eye.MOON_ARCMIN:.1f}" == "1.7"
    assert f"{wide.spot_mm:.2f}" == "0.27"
    hole = eye_figures(replace(MOUNTAIN, pupil_mm=1.0)).mountain
    assert f"{hole.blur_arcmin:.0f}" == "13" and hole.blur_arcmin == pytest.approx(wide.blur_arcmin / 4, rel=1e-12)
    assert hole.acuity is None
    # What the page leaves out: the first dark ring of light bent at such a hole.
    airy = 2 * 60 * math.degrees(1.22 * 555e-9 / 1e-3)
    assert f"{airy:.0f}" == "5"


def test_the_disc_on_the_retina_is_the_light_cones_width_there():
    e = replace(MOUNTAIN, pupil_mm=6.0)
    seen = eye_figures(e).mountain
    length = eye.LENGTH_MM + e.extra_mm
    assert seen.spot_mm == pytest.approx(e.pupil_mm * abs(1 - length / seen.focus_mm), rel=1e-12)


def test_the_glass_is_3_97_dioptres_and_brings_the_mountain_back():
    assert f"{eye.at_glass_d(eye.refraction_d(1.5)):.2f}" == "-3.97"
    f = eye_figures(MOUNTAIN)
    assert f.fitted_d == -4 and abs(f.refraction_d) < abs(eye.at_glass_d(f.refraction_d))
    helped = eye_figures(replace(MOUNTAIN, glass_d=f.fitted_d))
    assert abs(helped.mountain.missing_d) < 1e-9 and helped.far_m is None
    # Light as if from the far point: what the fitting glass brings to the eye.
    exact = eye.at_glass_d(f.refraction_d)
    assert eye.arriving_d(None, exact) == pytest.approx(f.refraction_d, rel=1e-12)


def test_a_lens_that_did_not_reach_gets_reading_glasses_that_do():
    old = replace(FITS, age=60.0)
    f = eye_figures(old)
    assert f.fitted_d == 3.75 and f.book.missing_d == pytest.approx(3.5, rel=1e-12)
    helped = eye_figures(replace(old, glass_d=3.75))
    assert abs(helped.book.missing_d) < 1e-9 and helped.mountain.missing_d < -4


def test_every_eye_has_a_window_as_wide_as_its_lens_and_the_glass_only_moves_it():
    def width(e: eye.Eye) -> float:
        far, near = eye.window_d(e)
        return near - far

    assert [width(FITS), width(PAGE)] == pytest.approx([9.5, 9.5], rel=1e-12)
    assert eye.window_d(FITS)[0] == 0 and eye.window_d(PAGE)[0] > 0 > eye.window_d(LONG)[0]
    assert f"{width(eye.COMPANY['glasses']):.1f}" == "10.4"
    assert width(replace(PAGE, age=60.0)) == pytest.approx(0.5, rel=1e-9)
    old = eye_figures(replace(PAGE, age=60.0))
    assert (_cm(old.near_m, 0), _cm(old.far_m, 0)) == ("23", "26")
    assert list(eye.COMPANY) == ["fits", "short", "glasses", "long"] and {e.age for e in eye.COMPANY.values()} == {30.0}


def test_an_old_long_sighted_eye_sees_nothing_sharply():
    f = eye_figures(replace(LONG, age=60.0))
    assert f.near_m is None and f.far_m is None
    assert f.used_d == f.amplitude_d and f.book.missing_d > 0 and f.mountain.missing_d > 0


def test_a_dioptre_halves_the_acuity_and_three_leave_a_tenth():
    def acuity(missing: float) -> float | None:
        # The fitting old eye before a glass that brings just so much too much.
        glass = eye.at_glass_d(missing)
        return eye.look(replace(FITS, glass_d=glass), 0)[1].acuity

    assert acuity(1) == pytest.approx(0.5, rel=1e-9) and acuity(3) == pytest.approx(0.1, rel=1e-9)
    left = eye_figures(MOUNTAIN).mountain.acuity
    assert left is not None and f"{100 * left:.1f}" == "6.5"


def test_the_drawn_lens_bulges_as_measured():
    assert eye.lens_shape(0) == pytest.approx((11.02, 6.00, 3.85), rel=1e-12)
    assert eye.lens_shape(6) == pytest.approx((8.38, 5.49, 4.03), rel=1e-12)
    assert f"{eye.lens_shape(3)[0]:.2f}" == "9.52"
    fronts = [eye.lens_shape(a / 2)[0] for a in range(32)]
    assert fronts == sorted(fronts, reverse=True)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"extra_mm": 4.1}, "2 mm shorter to 4 mm longer"),
        ({"extra_mm": math.nan}, "2 mm shorter to 4 mm longer"),
        ({"age": 9.0}, "10 to 80 years"),
        ({"glass_d": 12.5}, "-12 to 12 dioptres"),
        ({"book_m": 0.06}, "0.07 to 2 m"),
        ({"pupil_mm": 0.5}, "1 to 8 mm wide"),
        ({"looks_at": "moon"}, "at the book or at the mountain"),
    ],
)
def test_an_eye_that_cannot_be_is_refused(change, says):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_a_lens_never_takes_dioptres_away():
    with pytest.raises(ValueError, match="only adds"):
        eye.look(PAGE, -0.1)


def test_the_checks_find_what_their_words_say():
    found = {r.key: r.measured for r in results("eye")}
    assert f"{found['fits']:.2f}" == "22.22" and f"{found['longer']:.2f}" == "0.38"
    assert f"{found['thirty']:.1f}" == "10.5" and f"{found['glasses']:.2f}" == "-8.85"
    assert f"{found['blur']:.1f}" == "5.8" and f"{found['lens']:.2f}" == "9.52"
    # The lens is allowed the standard error of the people measured.
    allowed = LENS_SPREAD_MM / math.sqrt(LENS_PEOPLE)
    lens = next(r for r in results("eye") if r.key == "lens")
    assert f"{allowed:.2f}" == "0.25" and lens.tolerance * lens.expected == pytest.approx(allowed, abs=0.001)
    # The blur reckoned by hand, without the glass's 12 mm.
    assert f"{60 * math.degrees(0.00334 * 0.5):.1f}" == "5.7"
