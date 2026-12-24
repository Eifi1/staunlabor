"""The crystal that sees double: the calcite engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: calcite's
1.658 and 1.486 in sodium yellow, −0.172 apart; the rhomb's axis 44.6° off the
face's normal, 45.4° from the face, its faces' 101.9° and edges leaning 19.1°,
against Huygens' 45°20', 101°52' and 70°57'; the second image's wave meeting
1.566; its ray leaning 6.24°, so the page's 30 mm crystal shows it 3.28 mm
aside, a little more than a tenth of the thickness; 6.62° in violet at 400 nm,
6.14° in red at 700 nm; the largest split 6.27° at 41.9°, the rhomb's 99.5 % of
it; a plate cut at 45° 6.23°, along or across the axis none; the filter's
shares by Malus's law; two crystals' two, four and one images, never more
light than one; Huygens' 6°40' and his nine to eight; the ray against the
k-surface's normal; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import birefringence as spar
from staunlabor.domain.experiments import spar_figures

pytestmark = pytest.mark.unit

PAGE = spar.Crystal()


def test_the_page_s_crystal_is_a_30_mm_rhomb_in_sodium_yellow_showing_two_images():
    assert PAGE.thickness_mm == 30.0 and PAGE.cut == "rhomb" and PAGE.wavelength_nm == 589.3
    assert PAGE.turn_deg == 0.0 and PAGE.above == "none"
    f = spar_figures(PAGE)
    assert f.places == 2 and [i.path for i in f.images] == ["o", "e"]
    assert [i.share for i in f.images] == [0.5, 0.5]
    # The ordinary image stays where the page is; the other is seen along the principal section.
    assert (f.images[0].x_mm, f.images[0].y_mm) == (0.0, 0.0)
    assert f.images[1].x_mm == f.separation_mm and f.images[1].y_mm == 0.0


def test_calcite_meets_1_658_and_1_486_in_sodium_yellow_as_wikipedia_s_table_has_it():
    f = spar_figures(PAGE)
    assert f"{f.n_o:.3f}" == "1.658" and f"{f.n_e:.3f}" == "1.486"
    assert f"{f.birefringence:.3f}" == "-0.172"
    assert f"{f.n_o:.4f}" == "1.6583" and f"{f.n_e:.4f}" == "1.4861"
    n_o, n_e = spar.indices(590.0)
    assert f"{n_o:.3f}" == "1.658" and f"{n_e:.3f}" == "1.486"
    # Ghosh's Sellmeier-2 written out again, at 0.5893 µm.
    lam2 = 0.5893**2
    by_hand = math.sqrt(1.73358749 + 0.96464345 * lam2 / (lam2 - 0.0194325203) + 1.82831454 * lam2 / (lam2 - 120))
    assert f.n_o == pytest.approx(by_hand, rel=1e-15)
    # Both fall towards the red, the ordinary faster: the split shrinks.
    violet, red = spar.indices(400.0), spar.indices(700.0)
    assert violet[0] > f.n_o > red[0] and violet[1] > f.n_e > red[1]
    assert violet[0] - violet[1] > f.n_o - f.n_e > red[0] - red[1]


def test_the_rhomb_s_axis_stands_44_6_degrees_off_the_face_s_normal_as_huygens_found():
    f = spar_figures(PAGE)
    assert f"{f.axis_deg:.1f}" == "44.6" and f"{f.axis_deg:.2f}" == "44.61"
    assert f"{90 - f.axis_deg:.1f}" == "45.4"
    # Huygens: 45°20' from the face; his faces 101°52', his edge 70°57' from the face.
    assert abs((90 - f.axis_deg) - (45 + 20 / 60)) < 0.1
    assert f"{f.face_angle_deg:.1f}" == "101.9"
    assert round((f.face_angle_deg - 101) * 60) == 55
    assert abs(f.face_angle_deg - (101 + 52 / 60)) < 0.1
    assert f"{f.edge_tilt_deg:.1f}" == "19.1"
    assert abs((90 - f.edge_tilt_deg) - (70 + 57 / 60)) < 0.1


def test_the_axis_makes_the_same_angle_with_the_three_normals_and_the_three_edges():
    """The blunt corner's three normals ``δ`` apart round the axis, and its three
    edges, unit vectors at the faces' obtuse angle to one another."""
    theta = math.radians(spar.axis_tilt_deg())
    normals = [
        (
            math.sin(theta) * math.cos(k * 2 * math.pi / 3),
            math.sin(theta) * math.sin(k * 2 * math.pi / 3),
            math.cos(theta),
        )
        for k in range(3)
    ]
    dot = sum(a * b for a, b in zip(normals[0], normals[1], strict=True))
    assert math.degrees(math.acos(dot)) == pytest.approx(spar.CLEAVAGE_DEG, rel=1e-12)
    # The edges: e₁·e₂ = cos α, and the third edge's lean off the normal of the face of the first two.
    c = math.cos(math.radians(spar.face_angle_deg()))
    beta = math.acos(math.sqrt((2 * c + 1) / 3))
    edges = [
        (math.sin(beta) * math.cos(k * 2 * math.pi / 3), math.sin(beta) * math.sin(k * 2 * math.pi / 3), math.cos(beta))
        for k in range(3)
    ]
    e1, e2, e3 = edges
    n = (e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0])
    size = math.sqrt(sum(x * x for x in n))
    lean = math.degrees(math.acos(abs(sum(a * b for a, b in zip(e3, n, strict=True))) / size))
    assert lean == pytest.approx(spar.edge_tilt_deg(), rel=1e-12)
    # The face's normal and the axis: the same θ.
    axis = (0.0, 0.0, 1.0)
    assert math.degrees(math.acos(abs(sum(a * b for a, b in zip(axis, n, strict=True))) / size)) == pytest.approx(
        spar.axis_tilt_deg(), rel=1e-12
    )


def test_the_second_image_s_ray_leans_6_24_degrees_and_its_wave_meets_1_566():
    f = spar_figures(PAGE)
    assert f"{f.walk_off_deg:.2f}" == "6.24"
    assert f"{f.wave_index:.3f}" == "1.566"
    assert f.n_e < f.wave_index < f.n_o
    # The ray's angle from the axis: tan(θ + ρ) = (n_o/n_e)²·tan θ.
    lhs = math.tan(math.radians(f.axis_deg + f.walk_off_deg))
    assert lhs == pytest.approx((f.n_o / f.n_e) ** 2 * math.tan(math.radians(f.axis_deg)), rel=1e-12)


def test_the_ray_runs_along_the_normal_of_the_k_surface():
    """Wikipedia's eq. 8: ``(k_x² + k_y²)/n_e² + k_z²/n_o² = ω²/c²``, the axis
    along z; the ray is its gradient, stepped by central differences."""
    n_o, n_e = spar.indices(589.3)
    for theta in (10.0, 30.0, 44.61, 60.0, 80.0):
        t = math.radians(theta)
        k = spar.wave_index(n_o, n_e, theta)
        kx, kz = k * math.sin(t), k * math.cos(t)

        def surface(x: float, z: float) -> float:
            return x * x / n_e**2 + z * z / n_o**2

        h = 1e-6
        gx = (surface(kx + h, kz) - surface(kx - h, kz)) / (2 * h)
        gz = (surface(kx, kz + h) - surface(kx, kz - h)) / (2 * h)
        assert surface(kx, kz) == pytest.approx(1.0, rel=1e-12)
        ray = math.degrees(math.atan2(gx, gz))
        assert ray - theta == pytest.approx(spar.walk_off_deg(n_o, n_e, theta), rel=1e-8)


def test_the_page_s_30_mm_crystal_shows_the_second_image_3_28_mm_aside():
    f = spar_figures(PAGE)
    assert f"{f.separation_mm:.2f}" == "3.28"
    assert 0.10 < f.separation_mm / PAGE.thickness_mm < 0.11
    # Twice as thick, twice as far (Huygens: "the wider apart … the greater the thickness").
    assert spar.separation_mm(spar.Crystal(thickness_mm=60.0)) == pytest.approx(2 * f.separation_mm, rel=1e-14)


def test_turned_the_crystal_takes_the_second_image_round_the_first():
    s = spar.separation_mm(PAGE)
    for turn in (0.0, 30.0, 90.0, 180.0, 270.0, -45.0):
        steady, moving = spar.images(spar.Crystal(turn_deg=turn))
        assert (steady.x_mm, steady.y_mm) == (0.0, 0.0)
        assert math.hypot(moving.x_mm, moving.y_mm) == pytest.approx(s, rel=1e-14)
        assert math.degrees(math.atan2(moving.y_mm, moving.x_mm)) % 360 == pytest.approx(turn % 360, abs=1e-9)
        # The moving image is polarised along its way round, the steady one across it.
        assert moving.polarisation_deg == pytest.approx(turn % 180, abs=1e-12)
        assert steady.polarisation_deg == pytest.approx((turn + 90) % 180, abs=1e-12)


def test_violet_light_splits_6_62_degrees_red_6_14():
    violet = spar_figures(spar.Crystal(wavelength_nm=400.0))
    red = spar_figures(spar.Crystal(wavelength_nm=700.0))
    assert f"{violet.walk_off_deg:.2f}" == "6.62" and f"{red.walk_off_deg:.2f}" == "6.14"
    assert f"{violet.separation_mm:.2f}" == "3.48" and f"{red.separation_mm:.2f}" == "3.23"


def test_the_split_is_largest_at_41_9_degrees_6_27_and_the_rhomb_gets_99_5_percent():
    f = spar_figures(PAGE)
    assert f"{f.steepest_deg:.1f}" == "41.9" and f"{f.steepest_walk_off_deg:.2f}" == "6.27"
    assert f"{100 * f.walk_off_deg / f.steepest_walk_off_deg:.1f}" == "99.5"
    # Against a search over the axis' angle.
    best = max((spar.walk_off_deg(f.n_o, f.n_e, k / 1000), k / 1000) for k in range(90_001))
    assert best[0] == pytest.approx(f.steepest_walk_off_deg, rel=1e-9)
    assert best[1] == pytest.approx(f.steepest_deg, abs=2e-3)


def test_a_plate_cut_at_45_degrees_leans_6_23_and_along_or_across_the_axis_nothing():
    plate = spar_figures(spar.Crystal(cut="plate", plate_axis_deg=45.0))
    assert f"{plate.walk_off_deg:.2f}" == "6.23"
    # The 45° cut in closed form (Raveendran et al.): tan ρ = (n_o² − n_e²)/(n_o² + n_e²).
    closed = math.degrees(math.atan((plate.n_o**2 - plate.n_e**2) / (plate.n_o**2 + plate.n_e**2)))
    assert plate.walk_off_deg == pytest.approx(closed, rel=1e-12)
    for theta in (0.0, 90.0):
        f = spar_figures(spar.Crystal(cut="plate", plate_axis_deg=theta))
        assert abs(f.walk_off_deg) < 1e-12 and abs(f.separation_mm) < 1e-12
        assert f.places == 1
    # Along the axis the wave meets n_o, across it n_e.
    assert spar.wave_index(plate.n_o, plate.n_e, 0.0) == pytest.approx(plate.n_o, rel=1e-15)
    assert spar.wave_index(plate.n_o, plate.n_e, 90.0) == pytest.approx(plate.n_e, rel=1e-15)


def test_a_filter_along_the_section_shows_only_the_moving_image_across_it_only_the_steady_one():
    along = spar_figures(spar.Crystal(above="filter", filter_deg=0.0))
    assert [round(i.share, 12) for i in along.images] == [0.0, 0.5] and along.places == 1
    across = spar_figures(spar.Crystal(above="filter", filter_deg=90.0))
    assert [round(i.share, 12) for i in across.images] == [0.5, 0.0] and across.places == 1
    half = spar_figures(spar.Crystal(above="filter", filter_deg=45.0))
    assert [i.share for i in half.images] == pytest.approx([0.25, 0.25], rel=1e-14)
    sixty = spar_figures(spar.Crystal(above="filter", filter_deg=60.0))
    assert [i.share for i in sixty.images] == pytest.approx([0.375, 0.125], rel=1e-14)
    # Whatever its angle, the filter passes half the light: the two shares add to it.
    for alpha in range(0, 181, 15):
        found = spar.images(spar.Crystal(above="filter", filter_deg=float(alpha), turn_deg=20.0))
        assert sum(i.share for i in found) == pytest.approx(0.5, rel=1e-14)


def test_two_crystals_show_two_four_or_one_image_never_more_light_than_one():
    s = spar.separation_mm(PAGE)
    aligned = spar_figures(spar.Crystal(above="crystal", second_turn_deg=0.0))
    assert aligned.places == 2
    seen = [i for i in aligned.images if i.share > 1e-9]
    assert [i.path for i in seen] == ["oo", "ee"]
    assert f"{seen[1].x_mm:.2f}" == "6.56" and seen[1].x_mm == pytest.approx(2 * s, rel=1e-14)
    crossed = spar_figures(spar.Crystal(above="crystal", second_turn_deg=90.0))
    seen = [i for i in crossed.images if i.share > 1e-9]
    assert [i.path for i in seen] == ["oe", "eo"] and crossed.places == 2
    gap = math.hypot(seen[0].x_mm - seen[1].x_mm, seen[0].y_mm - seen[1].y_mm)
    assert f"{gap:.2f}" == "4.64" and gap == pytest.approx(s * math.sqrt(2), rel=1e-14)
    four = spar_figures(spar.Crystal(above="crystal", second_turn_deg=45.0))
    assert four.places == 4 and [i.share for i in four.images] == pytest.approx([0.25] * 4, rel=1e-14)
    back = spar_figures(spar.Crystal(above="crystal", second_turn_deg=180.0))
    assert back.places == 1
    for turn in range(0, 361, 10):
        found = spar.images(spar.Crystal(above="crystal", second_turn_deg=float(turn), turn_deg=15.0))
        assert sum(i.share for i in found) == pytest.approx(1.0, rel=1e-14)


def test_huygens_saw_6_degrees_40_and_a_spheroid_of_nine_to_eight():
    f = spar_figures(PAGE)
    assert f"{100 * ((6 + 40 / 60) / f.walk_off_deg - 1):.1f}" == "6.8"
    # His semi-diameters, 105,032 across the axis and 93,410 along it, against n_o/n_e.
    assert f"{105_032 / 93_410:.3f}" == "1.124" and f"{f.n_o / f.n_e:.3f}" == "1.116"
    assert abs(105_032 / 93_410 - 9 / 8) < 0.001
    # With his ratio the rhomb's ray leans his 6°40'.
    ratio = 105_032 / 93_410
    theta = math.radians(90 - (45 + 20 / 60))
    his = math.degrees(math.atan(ratio**2 * math.tan(theta)) - theta)
    assert f"{his:.2f}" == "6.67"


def test_the_engine_refuses_what_no_crystal_can_be():
    with pytest.raises(ValueError, match=r"0\.5 to 100 mm"):
        spar.Crystal(thickness_mm=0.1)
    with pytest.raises(ValueError, match="rhomb or a cut plate"):
        spar.Crystal(cut="disc")  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="0 to 90°"):
        spar.Crystal(plate_axis_deg=91.0)
    with pytest.raises(ValueError, match="380 to 780 nm"):
        spar.Crystal(wavelength_nm=300.0)
    with pytest.raises(ValueError, match="nothing, a filter or a second crystal"):
        spar.Crystal(above="mirror")  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="the crystal is turned"):
        spar.Crystal(turn_deg=400.0)
    with pytest.raises(ValueError, match="the filter is turned"):
        spar.Crystal(filter_deg=math.nan)
    with pytest.raises(ValueError, match="the second crystal is turned"):
        spar.Crystal(second_turn_deg=-361.0)
    with pytest.raises(ValueError, match="380 to 780 nm"):
        spar.indices(800.0)
    with pytest.raises(ValueError, match="1 or more"):
        spar.walk_off_deg(0.5, 1.5, 30.0)
    with pytest.raises(ValueError, match="0 to 90°"):
        spar.wave_index(1.6, 1.5, -1.0)


def test_the_six_checks_hold():
    found = results("spar")
    assert [r.key for r in found] == ["birefringence", "axis", "displacer", "huygens", "separation", "pair"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, False, False, True, False]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("spar")}
    assert f"{found['birefringence'].measured:.5f}" == "-0.17219"
    assert f"{100 * found['birefringence'].deviation:.2f}" == "0.11"
    assert f"{found['axis'].expected:.3f}" == "44.667" and f"{found['axis'].measured:.3f}" == "44.609"
    assert f"{100 * found['axis'].deviation:.2f}" == "0.13"
    assert f"{found['displacer'].expected:.4f}" == "6.2224" and f"{found['displacer'].measured:.3f}" == "6.232"
    assert f"{100 * found['displacer'].deviation:.2f}" == "0.16"
    assert f"{found['huygens'].expected:.3f}" == "6.667" and f"{found['huygens'].measured:.3f}" == "6.241"
    assert f"{100 * found['huygens'].deviation:.1f}" == "6.4"
    assert f"{found['separation'].expected:.3f}" == "3.281"
    assert found["pair"].expected == pytest.approx(0.25, rel=1e-15)
    # The allowances the words name: half a unit of the third place, half a percent twice, a tenth.
    assert [found[k].tolerance for k in ("birefringence", "axis", "displacer", "huygens")] == [0.003, 0.005, 0.005, 0.1]
    assert f"{100 * 0.0005 / 0.172:.1f}" == "0.3"
    assert found["birefringence"].setting["wavelength_nm"] == 590.0
    assert found["displacer"].setting["cut"] == "plate" and found["displacer"].setting["plate_axis_deg"] == 45.0
    assert found["pair"].setting["above"] == "crystal" and found["pair"].setting["second_turn_deg"] == 45.0
    for r in found.values():
        assert r.setting["thickness_mm"] == 30.0 and r.setting["turn_deg"] == 0.0
