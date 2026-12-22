"""The glass that vanishes in oil's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: Fresnel's 4 %
for glass of 1.5 in air; borosilicate glass of 1.4713 at 589 nm throwing back
3.6 % a face in air, 0.24 % in water, fifteen times less, 0.00002 % in
vegetable oil of 1.47, nothing in its own liquid of 1.4713; window glass of
1.520 0.43 % in water; an eye resolving a minute of arc from 50 cm, 0.16 mm on
the wall 5 cm behind 10 mm rods; the stripes visibly shifted over 98 % of a rod
in water, 13 % in oil, nowhere in the matched liquid; the rod as a lens, 7.8 mm
and −0.19 in air, 26.6 mm and −1.14 in water; the window-glass rod in the
borosilicate's liquid 78 mm and 2.78 times as wide; Schott's 1.47140 and
0.00714, Abbe number 66, window glass 1.520 and 0.00877; the liquids' 56,
water's 55.8 from Daimon and Masumura, Cargille's 56.3 to 57.1; matched in
yellow, the liquid 0.0009 above the glass in blue, 0.0003 in green and 0.0004
under it in red, the edges seen over 6.6, 0.9 and 1.2 %, 17 % in deep blue;
vegetable oil agreeing with the glass at 451 nm, glycerol nowhere in sight; a
vernier eye of 0.13′ seeing the window glass over 99.4 % instead of 95.0 %; the
ray through the circle against Snell's law step by step, the lens near the axis,
the share's edge; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import cloak_figures
from staunlabor.domain.experiments import index_matching as cloak

pytestmark = pytest.mark.unit

BORO, SODA = cloak.GLASSES["boro"], cloak.GLASSES["soda"]
MATCHED = cloak.matched_index(BORO, cloak.SODIUM_D_NM)


def _in(liquid_n: float, **values: float) -> cloak.CloakFigures:
    return cloak_figures(cloak.Tank(liquid_n=liquid_n, **values))


def _pct(x: float, digits: int = 1) -> str:
    return f"{100 * x:.{digits}f}"


def test_fresnel_throws_back_four_percent_from_glass_of_one_and_a_half_in_air():
    assert cloak.normal_reflectance(1.5, 1.0) == pytest.approx(0.04, rel=1e-15)
    assert cloak.normal_reflectance(1.0, 1.5) == cloak.normal_reflectance(1.5, 1.0)
    # Head on, both polarisations are the same as R₀; past the critical angle all is thrown back.
    rs, rp = cloak.reflectance(1.0, 1.5, 0.0)
    assert rs == pytest.approx(0.04, rel=1e-15) and rp == pytest.approx(0.04, rel=1e-15)
    assert cloak.reflectance(1.5, 1.0, math.radians(45)) == (1.0, 1.0)
    # Brewster's angle, about 56° for 1.5: no p light thrown back.
    assert cloak.reflectance(1.0, 1.5, math.atan(1.5))[1] == pytest.approx(0.0, abs=1e-30)
    assert f"{math.degrees(math.atan(1.5)):.0f}" == "56"


def test_the_glasses_and_liquids_are_the_sources():
    assert (BORO.index, BORO.line_nm, BORO.spread) == (1.47140, 587.56, 71.4e-4)
    assert (SODA.index, SODA.line_nm, SODA.spread) == (1.520, 589.30, 87.7e-4)
    assert cloak.LIQUIDS == {"air": 1.000293, "water": 1.333, "oil": 1.47, "glycerol": 1.4729}
    assert cloak.LIQUID_ABBE == 56.0
    assert f"{(BORO.index - 1) / BORO.spread:.0f}" == "66" and f"{(SODA.index - 1) / SODA.spread:.1f}" == "59.3"
    # Each liquid's index is its own at the D line; its spread follows from the Abbe number.
    water = cloak.liquid(1.333)
    assert cloak.index_at(water, cloak.SODIUM_D_NM) == pytest.approx(1.333, rel=1e-15)
    assert (cloak.index_at(water, cloak.F_NM) - cloak.index_at(water, cloak.C_NM)) == pytest.approx(0.333 / 56)
    assert f"{cloak.index_at(BORO, 589.3):.4f}" == "1.4713" and f"{MATCHED:.4f}" == "1.4713"
    assert f"{cloak.matched_index(SODA, 589.3):.3f}" == "1.520"


def test_two_cauchy_terms_hold_schott_s_six_indices_to_a_ten_thousandth():
    table = ((435.8, 1.48015), (479.9, 1.47676), (546.1, 1.47311), (589.3, 1.47133), (643.8, 1.46953), (656.3, 1.46916))
    misses = [cloak.index_at(BORO, nm) - n for nm, n in table]
    assert max(abs(x) for x in misses) == pytest.approx(1.06e-4, abs=5e-7)
    assert abs(misses[3]) < 1e-5
    # The two lines the spread is put through: F and C 0.00714 apart, d at 1.47140.
    assert cloak.index_at(BORO, cloak.F_NM) - cloak.index_at(BORO, cloak.C_NM) == pytest.approx(71.4e-4, rel=1e-12)
    assert cloak.index_at(BORO, cloak.HELIUM_D_NM) == pytest.approx(1.47140, rel=1e-15)


def test_the_liquids_abbe_number_is_water_s_and_cargille_s():
    # Daimon and Masumura's water at 20 °C (Appl. Opt. 46, 3811, 2007), as refractiveindex.info gives it.
    k = (0.5684027565, 0.005101829712, 0.1726177391, 0.01821153936, 0.02086189578, 0.02620722293, 0.1130748688)
    k += (10.69792721,)

    def water(um: float) -> float:
        return math.sqrt(1 + sum(k[i] * um**2 / (um**2 - k[i + 1]) for i in range(0, 8, 2)))

    v = (water(0.5875618) - 1) / (water(0.4861327) - water(0.6562725))
    assert f"{v:.1f}" == "55.8"

    # Cargille's matching liquids' Cauchy coefficients (A, B, C; λ in µm), as refractiveindex.info gives them.
    def abbe(a: float, b: float, c: float) -> float:
        n = lambda um: a + b / um**2 + c / um**4  # noqa: E731
        return (n(0.5875618) - 1) / (n(0.4861327) - n(0.6562725))

    found = [abbe(1.446902, 3.98963e-3, 3.757747e-5), abbe(1.44719, 3.83343e-3, 5.66134e-5)]
    found.append(abbe(1.47842, 4.63182e-3, -8.63733e-6))
    assert (f"{min(found):.1f}", f"{max(found):.1f}") == ("56.3", "57.1")


def test_a_face_throws_back_3_6_percent_in_air_0_24_in_water_nothing_in_its_own_liquid():
    air, water, oil = _in(1.000293), _in(1.333), _in(1.47)
    assert (_pct(air.boro.reflectance), _pct(water.boro.reflectance, 2)) == ("3.6", "0.24")
    assert f"{air.boro.reflectance / water.boro.reflectance:.0f}" == "15"
    assert f"{100 * oil.boro.reflectance:.5f}" == "0.00002"
    assert _pct(water.soda.reflectance, 2) == "0.43"
    assert _pct(air.soda.reflectance) == "4.3"
    matched = _in(MATCHED)
    assert matched.boro.ratio == 1 and matched.boro.reflectance == 0 and matched.boro.share == 0
    assert matched.boro.focal_mm is None and matched.boro.magnification == 1
    # The window-glass rod stays: 2.6 parts in ten thousand a face.
    assert f"{10000 * matched.soda.reflectance:.1f}" == "2.6"


def test_an_eye_of_a_minute_of_arc_sees_0_16_mm_on_the_wall():
    page = cloak.Tank()
    assert (page.radius_mm, page.wall_mm, page.eye_m, page.acuity_arcmin) == (5.0, 50.0, 0.5, 1.0)
    assert f"{cloak.least_shift_mm(page):.2f}" == "0.16"
    water, oil, glycerol = _in(1.333), _in(1.47), _in(1.4729)
    assert (f"{100 * water.boro.share:.0f}", f"{100 * oil.boro.share:.0f}") == ("98", "13")
    assert f"{100 * glycerol.boro.share:.0f}" == "17"
    assert _in(MATCHED).boro.share == 0.0


def test_the_ray_through_the_circle_follows_snell_step_by_step():
    radius, wall = 5.0, 50.0
    for ratio in (0.97, 1.0003, 1.1038, 1.47):
        for b in (0.3, 1.7, 3.9, -2.2):
            ray = cloak.trace(ratio, b, radius, wall)
            assert ray.exit_x is not None and ray.exit_y is not None
            # Both points on the circle.
            assert math.hypot(ray.entry_x, ray.entry_y) == pytest.approx(radius, rel=1e-14)
            assert math.hypot(ray.exit_x, ray.exit_y) == pytest.approx(radius, rel=1e-14)
            # Snell at the entry: the chord's angle to the normal is θ_t, sin θ_i = m·sin θ_t.
            chord = (ray.exit_x - ray.entry_x, ray.exit_y - ray.entry_y)
            normal = (-ray.entry_x / radius, -ray.entry_y / radius)
            cross = chord[0] * normal[1] - chord[1] * normal[0]
            sin_t = abs(cross) / math.hypot(*chord)
            assert ratio * sin_t == pytest.approx(abs(b) / radius, rel=1e-12)
            # Out by the same angles: the way on makes θ_i with the exit's normal.
            way = (math.cos(ray.heading), math.sin(ray.heading))
            out = (ray.exit_x / radius, ray.exit_y / radius)
            assert abs(way[0] * out[1] - way[1] * out[0]) == pytest.approx(abs(b) / radius, rel=1e-12)
            if ray.shift is not None:
                y_wall = ray.exit_y + (wall - ray.exit_x) * math.tan(ray.heading)
                assert ray.shift == pytest.approx(y_wall - b, abs=1e-12)
    # A denser liquid throws back whole past b = mR; a strong lens turns its edge past a right angle.
    assert cloak.trace(0.9, 4.6, radius, wall).exit_x is None
    assert cloak.trace(0.9, 4.4, radius, wall).exit_x is not None
    assert cloak.trace(1.47, 4.9999, radius, wall).shift is None
    assert cloak.trace(1.0, 3.0, radius, wall).shift == 0.0


def test_near_its_axis_the_rod_is_a_ball_lens():
    for ratio in (0.96798, 1.00025, 1.10378, 1.47091):
        f = cloak.focal_mm(ratio, 5.0)
        assert f is not None
        # The ray's height on the wall over its height at the rod, for a small b: 1 − d/f.
        b = 1e-4
        ray = cloak.trace(ratio, b, 5.0, 50.0)
        assert ray.shift is not None
        assert (b + ray.shift) / b == pytest.approx(1 - 50.0 / f, rel=1e-6)
        assert cloak.magnification(ratio, 5.0, 50.0) == pytest.approx(f / (f - 50.0), rel=1e-12)
    air, water = _in(1.000293), _in(1.333)
    assert air.boro.focal_mm is not None and water.boro.focal_mm is not None
    assert air.boro.magnification is not None and water.boro.magnification is not None
    assert (f"{air.boro.focal_mm:.1f}", f"{air.boro.magnification:.2f}") == ("7.8", "-0.19")
    assert (f"{water.boro.focal_mm:.1f}", f"{water.boro.magnification:.2f}") == ("26.6", "-1.14")
    soda = _in(MATCHED).soda
    assert soda.focal_mm is not None and soda.magnification is not None
    assert (f"{soda.focal_mm:.0f}", f"{soda.magnification:.2f}") == ("78", "2.78")
    assert _pct(soda.share) == "95.0"


def test_the_visible_share_ends_where_the_shift_meets_the_eye():
    for ratio in (0.96798, 0.9994, 1.00025, 1.0338, 1.10378):
        share = cloak.visible_share(ratio, 5.0, 50.0, 0.16)
        edge = 5.0 * (1 - share)
        inside = cloak.trace(ratio, edge * (1 - 1e-6), 5.0, 50.0).shift
        assert inside is not None and abs(inside) < 0.16
        outside = cloak.trace(ratio, min(edge * (1 + 1e-6), 5.0 * (1 - 1e-12)), 5.0, 50.0).shift
        assert outside is None or abs(outside) >= 0.16
    # |shift| grows from the axis to the edge: the bisection's one crossing.
    for ratio in (0.96798, 0.9994, 1.00025, 1.0338, 1.10378, 1.47091):
        shifts = [cloak.trace(ratio, 5.0 * k / 2000, 5.0, 50.0).shift for k in range(1999)]
        sizes = [math.inf if s is None else abs(s) for s in shifts]
        assert all(a <= b for a, b in itertools.pairwise(sizes))


def test_matched_in_yellow_the_edges_stay_in_blue_and_red():
    blue, green, red = (_in(MATCHED, wavelength_nm=nm) for nm in (cloak.F_NM, 546.07, cloak.C_NM))
    assert f"{blue.liquid_index - blue.boro.index:.4f}" == "0.0009"
    assert f"{green.liquid_index - green.boro.index:.4f}" == "0.0003"
    assert f"{red.boro.index - red.liquid_index:.4f}" == "0.0004"
    assert (_pct(blue.boro.share), _pct(green.boro.share), _pct(red.boro.share)) == ("6.6", "0.9", "1.2")
    assert f"{100 * _in(MATCHED, wavelength_nm=435.8).boro.share:.0f}" == "17"
    crossing = _in(MATCHED).boro.crossing_nm
    assert crossing is not None and crossing == pytest.approx(589.3, rel=1e-12)


def test_vegetable_oil_agrees_with_the_glass_in_blue_glycerol_nowhere_in_sight():
    oil, glycerol = _in(1.47).boro.crossing_nm, _in(1.4729).boro.crossing_nm
    assert oil is not None and glycerol is not None
    assert f"{oil:.0f}" == "451" and glycerol > cloak.LONGEST_NM
    # The oil's index there is the glass's.
    assert cloak.index_at(cloak.liquid(1.47), oil) == pytest.approx(cloak.index_at(BORO, oil), rel=1e-14)
    # Curves of one slope never cross; a liquid below the glass everywhere neither.
    same = cloak.Medium(index=1.5, line_nm=589.3, spread=BORO.spread)
    assert cloak.crossing_nm(BORO, same) is None
    assert cloak.crossing_nm(BORO, cloak.liquid(1.0)) is None


def test_a_vernier_eye_sees_the_window_glass_over_99_4_percent():
    sharp = _in(MATCHED, acuity_arcmin=0.13)
    assert (_pct(sharp.soda.share), _pct(_in(MATCHED).soda.share)) == ("99.4", "95.0")
    assert sharp.boro.share == 0.0


def test_the_engine_refuses_what_is_not_a_tank():
    with pytest.raises(ValueError, match=r"a liquid's index is 1 to 1\.8"):
        cloak.Tank(liquid_n=0.9)
    with pytest.raises(ValueError, match="380 to 780 nm"):
        cloak.Tank(wavelength_nm=300.0)
    with pytest.raises(ValueError, match="radius"):
        cloak.Tank(radius_mm=0.0)
    with pytest.raises(ValueError, match="two radii"):
        cloak.Tank(wall_mm=9.0)
    with pytest.raises(ValueError, match="eye is"):
        cloak.Tank(eye_m=math.nan)
    with pytest.raises(ValueError, match="minutes of arc"):
        cloak.Tank(acuity_arcmin=20.0)
    with pytest.raises(ValueError, match="380 to 780 nm"):
        cloak.index_at(BORO, 1000.0)
    with pytest.raises(ValueError, match="more than naught"):
        cloak.normal_reflectance(0.0, 1.0)
    with pytest.raises(ValueError, match="90°"):
        cloak.reflectance(1.0, 1.5, 2.0)
    with pytest.raises(ValueError, match="within the rod's radius"):
        cloak.trace(1.1, 5.0, 5.0, 50.0)
    with pytest.raises(ValueError, match="least shift"):
        cloak.visible_share(1.1, 5.0, 50.0, 0.0)


def test_the_six_checks_hold():
    found = results("cloak")
    assert [r.key for r in found] == ["air", "water", "lens", "cauchy", "christiansen", "vanish"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, True, False, True, False]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("cloak")}
    assert f"{found['air'].expected:.6f}" == "0.036320" and f"{100 * found['air'].expected:.3f}" == "3.632"
    assert f"{found['water'].expected:.7f}" == "0.0024332" and f"{100 * found['water'].expected:.4f}" == "0.2433"
    assert f"{found['air'].expected / found['water'].expected:.0f}" == "15"
    assert f"{1.47133 / 1.333:.5f}" == "1.10377" and f"{found['lens'].expected:.2f}" == "26.59"
    assert f"{found['cauchy'].measured:.5f}" == "1.48026" and found["cauchy"].expected == 1.48015
    assert f"{found['cauchy'].measured - found['cauchy'].expected:.2e}" == "1.06e-04"
    assert f"{found['christiansen'].expected:.1f}" == "451.0"
    ag, bg = cloak.cauchy(BORO)
    al, bl = cloak.cauchy(cloak.liquid(1.47))
    assert (f"{ag:.5f}", f"{bg:.7f}", f"{al:.5f}", f"{bl:.7f}") == ("1.46057", "0.0037389", "1.45734", "0.0043950")
    assert found["vanish"].expected == 0.0 and found["vanish"].measured == 0.0
    assert f"{found['vanish'].setting['liquid_n']:.5f}" == "1.47134"
    # The page's index 6·10⁻⁶ above Schott's at 589.3 nm, 4·10⁻⁵ of the step to water.
    step = cloak.index_at(BORO, 589.3) - 1.47133
    assert f"{step:.0e}" == "6e-06" and f"{step / (1.47133 - 1.333):.0e}" == "4e-05"
    for r in found.values():
        assert r.setting["radius_mm"] == 5.0 and r.setting["wall_mm"] == 50.0 and r.setting["eye_m"] == 0.5
