"""The window to the sky: the engine, every figure its page states, and its checks."""

from __future__ import annotations

import math

import pytest

from staunlabor.domain import checks
from staunlabor.domain.checks import window as window_checks
from staunlabor.domain.experiments import window as w
from staunlabor.domain.experiments import window_through

pytestmark = pytest.mark.unit

POOL = w.Pool()


def _material(name: str, **changes: float) -> w.Pool:
    return w.Pool(**{**w.MATERIALS[name], **changes})


def test_the_whole_sky_lies_within_48_6_degrees_of_the_vertical_97_degrees_across():
    f = w.figures(POOL)
    assert f.critical_deg == pytest.approx(math.degrees(math.asin(1 / 1.333)), rel=1e-15)
    assert f.critical_deg == pytest.approx(48.6, abs=0.05)
    assert f.across_deg == pytest.approx(97.2, abs=0.05)
    assert round(f.across_deg) == 97
    # The horizon is seen at the critical angle, the zenith straight up.
    assert w.seen_deg(1.333, 0.0) == pytest.approx(f.critical_deg, rel=1e-15)
    assert w.seen_deg(1.333, 90.0) == pytest.approx(0.0, abs=1e-14)


def test_at_2_m_the_window_is_4_54_m_across_1_13_times_the_depth_each_way_and_grows_with_the_depth():
    f = w.figures(POOL)
    assert f.per_depth == pytest.approx(1.13, abs=0.005)
    assert f.radius_m == pytest.approx(2.27, abs=0.005)
    assert f.diameter_m == pytest.approx(4.54, abs=0.005)
    assert f.diameter_m == pytest.approx(2 * POOL.eye_m * math.tan(math.radians(f.critical_deg)), rel=1e-14)
    shallow = w.figures(w.Pool(eye_m=1.0))
    assert shallow.diameter_m == pytest.approx(2.27, abs=0.005)
    # Its angle stays the same at every depth.
    assert shallow.across_deg == f.across_deg


def test_snell_s_law_sends_the_sky_s_light_to_the_eye_and_the_line_back_meets_the_sky():
    # The horizon itself is the rim, where the sky's light only grazes in: just above it.
    for elevation in (0.01, 5.0, 10.0, 20.0, 45.0, 80.0, 90.0):
        seen = w.seen_deg(1.333, elevation)
        # sin α = n·sin θ, α from the vertical in the air.
        assert math.sin(math.radians(90 - elevation)) == pytest.approx(1.333 * math.sin(math.radians(seen)), abs=1e-15)
        back = w.elevation_deg(1.333, seen)
        assert back is not None and back == pytest.approx(elevation, abs=1e-6)
    assert w.elevation_deg(1.333, 48.7) is None


def test_the_sky_is_squeezed_towards_the_rim_its_lowest_10_degrees_within_1_degree_and_20_within_3_8():
    f = w.figures(POOL)
    assert w.LOW_SKY_DEG == 10.0
    assert f.low_sky_deg == pytest.approx(1.0, abs=0.05)
    assert f.critical_deg - w.seen_deg(1.333, 20.0) == pytest.approx(3.8, abs=0.05)
    # The source's 80° and 70° from the vertical in the air: 47.6° and 44.8° in the water.
    assert w.seen_deg(1.333, 10.0) == pytest.approx(47.6, abs=0.05)
    assert w.seen_deg(1.333, 20.0) == pytest.approx(44.8, abs=0.05)
    # The upper half of the sky, 45° to 90°, takes only the middle 32° of it.
    assert w.seen_deg(1.333, 45.0) == pytest.approx(32.0, abs=0.05)


def test_straight_up_the_surface_reflects_2_percent_and_towards_the_horizon_ever_more_all_at_the_horizon():
    straight = w.figures(POOL).straight_up
    assert straight == pytest.approx(((1.333 - 1) / (1.333 + 1)) ** 2, rel=1e-13)
    assert straight == pytest.approx(0.020, abs=0.0005)
    # 98 % of the zenith's light gets in.
    assert w.transmitted(1.333, 90.0) == pytest.approx(0.98, abs=0.0005)
    let_in = [w.transmitted(1.333, e) for e in (90.0, 60.0, 30.0, 10.0, 5.0, 1.0)]
    assert let_in == sorted(let_in, reverse=True)
    assert w.transmitted(1.333, 0.0) == pytest.approx(0.0, abs=1e-15)
    # From 10° above the horizon about two thirds get in, from 5° two fifths.
    assert w.transmitted(1.333, 10.0) == pytest.approx(0.65, abs=0.005)
    assert w.transmitted(1.333, 5.0) == pytest.approx(0.42, abs=0.005)


def test_the_transmitted_share_is_fresnel_s_for_unpolarised_light_entering_the_water():
    n = 1.333
    for elevation in (5.0, 30.0, 70.0):
        i = math.radians(90 - elevation)
        t = math.asin(math.sin(i) / n)
        rs = (math.sin(i - t) / math.sin(i + t)) ** 2
        rp = (math.tan(i - t) / math.tan(i + t)) ** 2
        assert w.transmitted(n, elevation) == pytest.approx(1 - (rs + rp) / 2, rel=1e-12)


def test_beyond_the_rim_the_surface_is_a_mirror_showing_the_bottom_6_8_m_out_and_further():
    # The page's pool: 4 m deep, the eye 2 m down.
    assert (POOL.bottom_m, POOL.eye_m) == (4.0, 2.0)
    rim = w.figures(POOL).critical_deg
    inside = w.looking(POOL, rim - 0.01)
    assert inside.kind == "sky" and inside.bottom_m is None and 0 < inside.light < 1
    assert inside.surface_m == pytest.approx(POOL.eye_m * math.tan(math.radians(rim - 0.01)), rel=1e-14)
    beyond = w.looking(POOL, rim + 0.01)
    assert beyond.kind == "mirror" and beyond.elevation_deg is None and beyond.light == 1.0
    assert beyond.bottom_m == pytest.approx((2.0 + 4.0) * math.tan(math.radians(rim + 0.01)), rel=1e-14)
    assert w.figures(POOL).mirror_from_m == pytest.approx(6.8, abs=0.05)
    further = [w.looking(POOL, s).bottom_m for s in (55.0, 65.0, 75.0, 85.0)]
    assert further == sorted(further)


def test_the_rim_is_red_outside_blue_inside_a_third_of_a_degree_apart():
    # Fraunhofer's C and F lines, and the sodium line the index is given at.
    assert (w.RED_NM, w.BLUE_NM, w.SODIUM_NM) == (656.3, 486.1, 589.3)
    f = w.figures(POOL)
    assert f.red_rim_deg == pytest.approx(48.7, abs=0.05)
    assert f.blue_rim_deg == pytest.approx(48.4, abs=0.05)
    assert f.blue_rim_deg < f.critical_deg < f.red_rim_deg
    assert f.fringe_deg == pytest.approx(0.29, abs=0.005)
    # Between the two rims red still comes through, blue is already mirrored.
    between = (f.red_rim_deg + f.blue_rim_deg) / 2
    assert window_through(POOL, w.RED_NM, between) > 0
    assert window_through(POOL, w.BLUE_NM, between) == 0.0
    # Without dispersion one rim for every colour.
    plain = w.figures(w.Pool(dispersion_nm2=0.0))
    assert plain.fringe_deg == 0.0
    # Through, at the sodium line, is the sky's light seen there.
    assert window_through(POOL, w.SODIUM_NM, 30.0) == pytest.approx(w.looking(POOL, 30.0).light, rel=1e-15)


def test_the_materials_are_water_glass_and_diamond_their_dispersion_as_sourced():
    assert w.MATERIALS["water"] == {"index": 1.333, "dispersion_nm2": 3140.0}
    assert w.index_at(POOL, w.SODIUM_NM) == 1.333
    # Glass: BK7's B, 0.0042 µm²; diamond: 0.044 between Fraunhofer's B and G lines.
    assert w.MATERIALS["glass"] == {"index": 1.52, "dispersion_nm2": 4200.0}
    spread = w.MATERIALS["diamond"]["dispersion_nm2"] * (1 / 430.8**2 - 1 / 686.7**2)
    assert spread == pytest.approx(0.044, abs=5e-5)
    glass = w.figures(_material("glass"))
    assert glass.critical_deg == pytest.approx(41.1, abs=0.05)
    assert glass.across_deg == pytest.approx(82.3, abs=0.05)
    diamond = w.figures(_material("diamond"))
    assert diamond.critical_deg == pytest.approx(24.4, abs=0.05)
    assert diamond.across_deg == pytest.approx(48.9, abs=0.05)
    # The denser, the narrower the window and the more reflected straight up: 4 % glass, 17 % diamond.
    assert glass.straight_up == pytest.approx(0.043, abs=0.0005)
    assert diamond.straight_up == pytest.approx(0.17, abs=0.005)
    # At 2 m in diamond the window is 1.8 m across.
    assert diamond.diameter_m == pytest.approx(1.82, abs=0.005)


def test_water_s_cauchy_terms_stand_within_a_third_of_a_percent_of_measured_water_at_the_rim():
    measured = next(r for r in checks.results("window") if r.key == "fringe")
    # Measured water at 20 °C stands 0.0003 above the page's 1.333 at the sodium line.
    assert window_checks._measured_water(w.SODIUM_NM) - 1.333 == pytest.approx(0.00035, abs=0.00005)
    assert measured.deviation == pytest.approx(0.0035, abs=0.0001)
    assert measured.expected == pytest.approx(0.2906, abs=0.00005)
    assert measured.measured == pytest.approx(0.2916, abs=0.00005)


def test_the_pool_refuses_what_it_cannot_be():
    with pytest.raises(ValueError):
        w.Pool(eye_m=0.05)
    with pytest.raises(ValueError):
        w.Pool(eye_m=3.95)
    with pytest.raises(ValueError):
        w.Pool(bottom_m=12.0)
    with pytest.raises(ValueError):
        w.Pool(index=1.0)
    with pytest.raises(ValueError):
        w.Pool(dispersion_nm2=-1.0)
    with pytest.raises(ValueError):
        w.seen_deg(1.333, 91.0)
    with pytest.raises(ValueError):
        w.elevation_deg(1.333, -1.0)
    with pytest.raises(ValueError):
        w.transmitted(1.333, -0.5)
    with pytest.raises(ValueError):
        w.looking(POOL, 90.0)


def test_the_window_s_checks_hold_within_their_tolerances_and_state_what_their_words_say():
    found = {r.key: r for r in checks.results("window")}
    for result in found.values():
        assert result.deviation <= result.tolerance, result.key
        assert result.setting["eye_m"] == 2.0
    assert found["critical"].measured == pytest.approx(48.6066, abs=5e-5)
    assert found["span"].measured == pytest.approx(97.21, abs=0.005)
    assert found["squeeze"].measured == pytest.approx(3.78, abs=0.005)
    assert found["radius"].measured == pytest.approx(2.27, abs=0.005)
    assert found["straight_up"].measured == pytest.approx(0.0204, abs=0.00005)


def test_the_window_s_checks_quote_their_sources_and_name_the_engine_they_measure():
    cases = checks.cases("window")
    assert [c.key for c in cases] == ["critical", "span", "squeeze", "radius", "straight_up", "fringe"]
    assert all(s.quote and s.url.startswith("https://") for c in cases for s in c.sources)
    assert {c.key for c in cases if c.derived} == {"radius", "fringe"}
    assert checks.fingerprint("window") != checks.fingerprint("jet")
