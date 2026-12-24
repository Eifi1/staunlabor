"""The camera's engine against the optics its page states.

Every figure in the page's catalogue sentences is asserted here: the start's 42.5 mm hole, sharp from
1.97 to 2.03 m, the discs of the one behind and of the lamps, in the picture and beside the face; the
depth at f/8 and of the 28 mm lens; the best stop near f/40; the pinhole's 0.26 mm and 0.37 mm spot; the
telephone's 7 mm hole and f/12; the times; the same with a 50 mm lens; the cone of rays followed ray by
ray; the limits as the places where the disc is just the one allowed; the refusals; and the checks.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import camera_figures, depth_of_field

pytestmark = pytest.mark.unit

E = depth_of_field
#: The page's start, and the same with a 50 mm lens.
PAGE = E.Shot()
START = E.Shot(focal_mm=50.0)


def test_the_page_s_start_an_85_mm_lens_at_f_2_leaves_6_cm_sharp():
    f = camera_figures(PAGE)
    assert f.hole_mm == pytest.approx(42.5) and f.number == pytest.approx(2.0)
    assert f"{f.near_m:.2f}" == "1.97" and f"{f.far_m:.2f}" == "2.03"
    assert f"{100 * (f.far_m - f.near_m):.1f}" == "6.4"
    assert f"{f.spots[2].ray_mm:.1f}" == "1.1" and f"{f.spots[3].ray_mm:.1f}" == "1.8"
    assert f"{f.spots[2].blur_mm / f.sharp_mm:.0f}" == "38"
    eight = camera_figures(replace(PAGE, stop=6))
    assert f"{100 * (eight.far_m - eight.near_m):.0f}" == "26"


def test_beside_the_face_the_far_lamp_is_a_disc_almost_as_wide_as_the_hole():
    large, phone = camera_figures(PAGE), camera_figures(replace(PAGE, camera="phone"))
    beside = [spot.ray_mm * 2000 / large.image_mm for spot in large.spots]
    assert beside[2] == pytest.approx(25.5) and f"{beside[3]:.1f}" == "39.7"
    assert E.ray_blur_mm(PAGE, 1e9) * 2000 / large.image_mm == pytest.approx(42.5, rel=1e-6)
    assert E.ray_blur_mm(replace(PAGE, stop=4), 30.0) == pytest.approx(large.spots[3].ray_mm / 2)
    assert f"{phone.hole_mm:.1f}" == "7.1"
    assert f"{phone.spots[3].ray_mm * 2000 / phone.image_mm:.1f}" == "6.6"


def test_a_wide_lens_at_f_16_counts_as_sharp_from_84_cm_to_any_distance():
    f = camera_figures(replace(PAGE, focal_mm=28.0, stop=8, focus_m=1.7))
    assert f.far_m is None and f"{f.near_m:.2f}" == "0.84"
    assert all(spot.ray_mm < f.sharp_mm for spot in f.spots) and f.airy_mm < f.sharp_mm


def test_focused_on_1_5_m_the_one_behind_is_sharp_by_rays_alone_but_not_with_the_spreading():
    f = camera_figures(replace(PAGE, focal_mm=28.0, stop=8, focus_m=1.5))
    assert f.far_m is not None and f.near_m < PAGE.back_m < f.far_m
    behind = f.spots[2]
    assert behind.ray_mm < f.sharp_mm < behind.blur_mm and f.airy_mm < f.sharp_mm
    assert f"{f.near_m:.2f} {f.far_m:.0f} {behind.blur_mm:.3f}" == "0.79 15 0.032"


def test_at_the_start_the_one_behind_is_sharpest_near_f_40_and_the_spreading_passes_the_limit_at_f_22():
    f = camera_figures(PAGE)
    assert f"{f.best_number:.0f}" == "40" and f"{f.best_mm:.2f}" == "0.08"
    assert f"{f.best_mm / f.sharp_mm:.1f}" == "2.7"
    airy = {k: camera_figures(replace(PAGE, stop=k)).airy_mm for k in range(1, 17)}
    assert f"{airy[8]:.2f}" == "0.02" and airy[8] < 0.03 < airy[9]


def test_at_f_2_and_2_m_a_50_mm_lens_has_a_25_mm_hole_and_leaves_19_cm_sharp():
    f = camera_figures(START)
    assert f.number == 2.0 and f.hole_mm == 25.0
    assert f"{f.near_m:.2f}" == "1.91" and f"{f.far_m:.2f}" == "2.10"
    assert f"{100 * (f.far_m - f.near_m):.0f}" == "19"
    assert f"{f.image_mm:.1f}" == "51.3"
    front, face, back, lamps = f.spots
    assert (front.distance_m, face.distance_m, back.distance_m, lamps.distance_m) == (1.2, 2.0, 5.0, 30.0)
    assert face.ray_mm == 0.0
    assert f"{front.ray_mm:.2f}" == "0.43" and f"{back.ray_mm:.2f}" == "0.38" and f"{lamps.ray_mm:.2f}" == "0.60"
    assert f"{back.blur_mm / f.sharp_mm:.0f}" == "13" and f"{lamps.blur_mm / f.sharp_mm:.0f}" == "20"
    # In front of the sensor for what is far, behind it for what is near.
    assert f"{back.meets_mm:.1f}" == "-0.8" and f"{front.meets_mm:.1f}" == "0.9"


def test_beside_the_face_the_disc_of_the_far_is_as_wide_as_the_hole():
    """``b·s/v = A·(d − s)/d``: 15 mm at 5 m, 23 mm for the lamps, 25 mm endlessly far."""
    f = camera_figures(START)
    beside = [spot.ray_mm * 2000 / f.image_mm for spot in f.spots]
    assert beside[2] == pytest.approx(15.0) and f"{beside[3]:.0f}" == "23"
    assert E.ray_blur_mm(START, 1e9) * 2000 / f.image_mm == pytest.approx(f.hole_mm, rel=1e-6)


def test_a_ray_from_the_edge_of_the_hole_lands_at_the_edge_of_the_disc():
    """Two straight rays from the rim to where the point's light meets, cut by the sensor."""
    for shot in (START, E.Shot(focal_mm=85.0, stop=5, focus_m=5.0), E.Shot(focal_mm=50.0, camera="phone", focus_m=1.0)):
        f = camera_figures(shot)
        for spot in f.spots:
            meets = f.image_mm + spot.meets_mm
            # The rim's ray falls from A/2 to naught at `meets`.
            at_sensor = f.hole_mm / 2 * (1 - f.image_mm / meets)
            assert 2 * abs(at_sensor) == pytest.approx(spot.ray_mm, rel=1e-9, abs=1e-15)


def test_the_portrait_lens_has_a_60_mm_hole_and_leaves_4_5_cm_sharp():
    f = camera_figures(replace(START, focal_mm=85.0, stop=1))
    assert f"{f.hole_mm:.0f}" == "60"
    assert f"{100 * (f.far_m - f.near_m):.1f}" == "4.5"


def test_the_limits_are_where_the_disc_is_just_the_one_allowed():
    for shot in (
        START,
        E.Shot(focal_mm=100.0, stop=4, focus_m=6.0),
        E.Shot(focal_mm=50.0, camera="phone", focus_m=1.5),
    ):
        f = camera_figures(shot)
        for limit in (f.near_m, f.far_m):
            assert E.ray_blur_mm(shot, limit) == pytest.approx(f.sharp_mm, rel=1e-9)
    # At the hyperfocal distance half of it to all the distance is sharp.
    h = camera_figures(replace(START, stop=6)).hyperfocal_m
    assert f"{h:.1f}" == "10.5"
    wide = camera_figures(replace(START, stop=6, focus_m=h))
    assert wide.far_m is None and wide.near_m == pytest.approx(h / 2, rel=1e-9)
    assert E.ray_blur_mm(replace(START, stop=6, focus_m=h), 1e12) == pytest.approx(0.03, rel=1e-6)


def test_the_depth_of_field_doubles_every_two_stops_close_by():
    two, four = (camera_figures(replace(START, stop=k)) for k in (2, 4))
    assert (four.far_m - four.near_m) / (two.far_m - two.near_m) == pytest.approx(2.0, rel=0.02)


def test_the_one_behind_is_sharpest_near_f_24_and_never_quite_sharp():
    f = camera_figures(START)
    assert f"{f.best_number:.0f}" == "24" and f"{f.best_mm:.3f}" == "0.046" and f.best_mm > f.sharp_mm
    assert f"{f.best_mm / f.sharp_mm:.1f}" == "1.5"
    spots = [E.blur_mm(replace(START, stop=k), 5.0) for k in range(1, 17)]
    assert min(spots) == spots[8] and f"{E.number(9):.1f}" == "22.6"
    assert min(spots) == pytest.approx(f.best_mm, rel=0.01)
    # At the best stop the disc by rays and the Airy disc are alike.
    hole = 50 / f.best_number
    assert E.AIRY * E.WAVE_MM * f.image_mm / hole == pytest.approx(f.best_mm / math.sqrt(2), rel=1e-12)
    # At the focus itself every wider hole is better: no best one.
    assert camera_figures(replace(START, back_m=2.0)).best_number is None


def test_from_f_22_on_diffraction_alone_is_wider_than_the_spot_allowed():
    airy = {k: camera_figures(replace(START, stop=k)).airy_mm for k in range(1, 17)}
    assert airy[8] < 0.03 < airy[9]
    assert f"{airy[9]:.3f}" == "0.031"
    # About as many thousandths of a millimetre as the f-number says, 1.3 times it (Nasse: "about the same").
    assert f"{1000 * E.AIRY * E.WAVE_MM:.1f}" == "1.3"


def test_without_glass_a_point_draws_the_hole_and_the_best_hole_is_a_quarter_millimetre():
    out = replace(START, glass="out")
    f = camera_figures(out)
    assert f.image_mm == 50.0 and f.near_m is f.far_m is f.hyperfocal_m is None
    assert all(spot.meets_mm is None and spot.ray_mm > f.hole_mm for spot in f.spots)
    assert f"{f.spots[2].ray_mm:.0f}" == "25"
    assert f"{f.best_number:.0f}" == "194" and f"{50 / f.best_number:.2f}" == "0.26" and f"{f.best_mm:.2f}" == "0.37"
    assert f"{f.best_mm / f.sharp_mm:.0f}" == "12"
    small = camera_figures(replace(out, stop=15))
    assert f"{small.number:.0f}" == "181" and f"{small.hole_mm:.2f}" == "0.28"
    # Near and far alike within three per cent.
    spots = [spot.blur_mm for spot in small.spots]
    assert max(spots) / min(spots) < 1.03
    # The next stop is worse again: diffraction.
    assert camera_figures(replace(out, stop=16)).spots[2].blur_mm > small.spots[2].blur_mm


def test_the_telephone_s_hole_is_4_mm_and_its_f_2_is_a_large_camera_s_f_12():
    f = camera_figures(replace(START, camera="phone"))
    assert f"{f.hole_mm:.1f}" == "4.2" and f"{f.focal_mm:.1f}" == "8.3" and f.equal_number == 12.0
    assert f"{f.near_m:.2f}" == "1.55" and f"{f.far_m:.2f}" == "2.80"
    large = camera_figures(START)
    # Beside its picture, the blur of the one behind is six times smaller.
    ratio = (large.spots[2].ray_mm / 36) / (f.spots[2].ray_mm / 6)
    assert f"{ratio:.1f}" == "6.1"
    # The same hole in the large camera, f/12, gives the same depth of field within three per cent.
    h = 50**2 / (12 * 0.03)
    assert (f.hyperfocal_m * 1000 - f.focal_mm) == pytest.approx(h, rel=1e-12)
    assert h / (E.focal_mm(START) ** 2 / (2 * 0.03)) == pytest.approx(1 / 6)


def test_each_stop_halves_the_light_and_doubles_the_time():
    figures = [camera_figures(replace(START, stop=k)) for k in range(1, 17)]
    for wide, small in itertools.pairwise(figures):
        assert small.light == wide.light / 2 and small.time_s == 2 * wide.time_s
        assert (small.hole_mm / wide.hole_mm) ** 2 == pytest.approx(0.5, rel=1e-12)
    assert figures[0].time_s == 0.001 and figures[1].time_s == 0.002
    assert f"{figures[8].time_s:.2f}" == "0.26" and f"{figures[14].time_s:.0f}" == "16"
    assert 1 / figures[14].light == 16_384


def test_the_engine_refuses_what_no_camera_here_can_be():
    for change, words in (
        ({"camera": "film"}, "one of large, phone"),
        ({"glass": "half"}, "in or out"),
        ({"stop": 0}, "a whole one, 1 to 16"),
        ({"stop": 2.5}, "a whole one"),
        ({"stop": True}, "a whole one"),
        ({"focal_mm": 10.0}, "focal length in mm is 20 to 135"),
        ({"focus_m": 0.05}, r"focus in metres is 0\.7 to 100"),
        ({"back_m": math.inf}, "behind in metres is 1 to 100"),
        ({"sharp_mm": 0.0}, r"sharp spot in mm is 0\.01 to 0\.1"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(START, **change)
    with pytest.raises(ValueError, match="in front of the camera"):
        E.ray_blur_mm(START, 0.0)


def test_the_six_checks_hold():
    found = {r.key: r for r in results("camera")}
    assert list(found) == ["table", "macro", "hyperfocal", "lamps", "pinhole", "phone"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
        assert not r.derived
    assert found["table"].expected == 13.783 and f"{found['table'].measured:.3f}" == "13.783"
    assert found["macro"].expected == 29.5 and f"{found['macro'].measured:.1f}" == "29.5"
    assert f"{found['macro'].setting['sharp_mm']:.3f}" == "0.029"
    # With the rounded 0.03 mm named beside the table it would be more.
    rounded = camera_figures(E.Shot(focal_mm=50.0, focus_m=2.55))
    assert f"{100 * (rounded.far_m - rounded.near_m):.1f}" == "30.7"
    # The other pinholes the check names, in the root of f times the wavelength.
    assert f"{math.sqrt(2):.2f}" == "1.41" and f"{math.sqrt(E.AIRY):.2f}" == "1.56"
    assert f"{found['hyperfocal'].expected:.2f}" == "10.47"
    assert f"{found['lamps'].expected:.3f}" == "1.761"
    assert f"{85**2 / (2 * 1915):.3f}" == "1.886"
    assert f"{found['pinhole'].expected:.3f}" == "0.259"
    assert f"{found['phone'].measured:.1f}" == "8.5" and f"{1.4 * 40 / 6.6:.1f}" == "8.5"
    assert f"{100 * found['phone'].deviation:.0f}" == "6"


def test_the_zeiss_table_s_near_limit_agrees_too():
    f = camera_figures(E.Shot(focal_mm=85.0, stop=6, focus_m=10.0, sharp_mm=0.025))
    assert f"{f.near_m:.3f}" == "7.846"
