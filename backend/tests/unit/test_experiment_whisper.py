"""The whispering dishes' engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the dishes and
their focus, the three sounds and their wavelengths, each dish's gain, the
levels at the far ear with and without the dishes, where the beam stays as wide
as the dish and where Friis's formula holds, the near dishes' level that no
longer falls, how far the mouth may stray for each sound, and the rays that
miss the far dish; and the realistic estimate beside the ideal: the
efficiency of a point at the focus against its two parts integrated apart, the
air's absorption against ISO 9613-1's own table, the ear 2 cm off, and every
realistic level the page states. The rays are held to the parabola by
bisection and a difference quotient, the aim's sum to a finer one. The checks'
figures are held to their words.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import whisper as wh

pytestmark = pytest.mark.unit

DISHES = wh.Dishes()
FOCUS = wh.Mouth()


def _db(ratio: float) -> float:
    return 10 * math.log10(ratio)


def _aim_db(name: str, aside_m: float, d: wh.Dishes = DISHES) -> float:
    return _db(wh.aim(d, wh.sound(name)[0], wh.Mouth(aside_m=aside_m)))


def _half_m(name: str) -> float:
    """How far aside the mouth sends half the beam's strength, by bisection."""
    hz = wh.sound(name)[0]
    lo, hi = 0.0, wh.reach_m(DISHES)
    for _ in range(60):
        mid = (lo + hi) / 2
        if wh.aim(DISHES, hz, wh.Mouth(aside_m=mid)) > 0.5:
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2


def _fine_aim(d: wh.Dishes, hz: float, mouth: wh.Mouth, rings: int) -> float:
    """The aim's sum on a finer grid, written out apart from the engine's."""
    f = wh.focal_m(d)
    r = d.diameter_m / 2
    k = 2 * math.pi * hz / 343.0
    re = im = total = 0.0
    for i in range(rings):
        rho = r * (i + 0.5) / rings
        xq = -f + rho * rho / (4 * f)
        for j in range(rings):
            phi = math.pi * (j + 0.5) / rings
            q = (xq - mouth.forward_m, rho * math.cos(phi) - mouth.aside_m, rho * math.sin(phi))
            path = math.hypot(*q) - xq - 2 * f
            re += rho * math.cos(k * path)
            im += rho * math.sin(k * path)
            total += rho
    return (re * re + im * im) / total**2


def test_the_page_s_dishes_are_1_6_m_across_32_cm_deep_and_40_m_apart_their_focus_50_cm_out():
    assert (DISHES.diameter_m, DISHES.depth_m, DISHES.efficiency, DISHES.distance_m) == (1.6, 0.32, 0.55, 40.0)
    assert wh.focal_m(DISHES) == pytest.approx(0.5, rel=1e-15)
    # The focus 18 cm in front of the plane of the rim.
    assert round(-wh.rim_x(DISHES), 2) == 0.18
    assert wh.near_x(DISHES, 0.0) == pytest.approx(-0.5) and wh.far_x(DISHES, 0.0) == pytest.approx(40.5)
    assert wh.near_x(DISHES, 0.8) == pytest.approx(wh.rim_x(DISHES))
    assert wh.SOUND_M_S == 343.0
    # The mouth strays at most 25 cm from the focus; on a flat dish, half its radius.
    assert wh.reach_m(DISHES) == pytest.approx(0.25)
    assert wh.reach_m(wh.Dishes(diameter_m=0.3, depth_m=0.01875)) == pytest.approx(0.075)


def test_a_whisper_is_4_khz_at_30_db_speech_500_hz_and_a_hum_100_hz_both_at_55_db():
    assert wh.SOUNDS == {"whisper": (4000.0, 30.0), "speech": (500.0, 55.0), "hum": (100.0, 55.0)}
    lengths = [wh.wavelength_m(wh.sound(n)[0]) for n in ("whisper", "speech", "hum")]
    assert [round(lengths[0] * 100, 1), round(lengths[1] * 100, 1), round(lengths[2], 2)] == [8.6, 68.6, 3.43]


def test_a_dish_gains_1890_times_for_the_whisper_30_for_speech_and_barely_anything_for_the_hum():
    gains = {n: wh.gain(DISHES, wh.sound(n)[0]) for n in ("whisper", "speech", "hum")}
    assert round(gains["whisper"]) == 1890 and round(_db(gains["whisper"]), 1) == 32.8
    assert round(gains["speech"], 1) == 29.5 and round(_db(gains["speech"]), 1) == 14.7
    assert round(gains["hum"], 2) == 1.18 and round(_db(gains["hum"]), 1) == 0.7
    # The gain grows as the square of the pitch: eight times the pitch, 64 times the gain.
    assert gains["whisper"] / gains["speech"] == pytest.approx(64, rel=1e-12)
    # And as the square of the width: twice as wide, four times, 6 dB.
    wide = wh.gain(replace(DISHES, diameter_m=3.2, depth_m=0.64), 4000.0)
    assert wide / gains["whisper"] == pytest.approx(4, rel=1e-12) and round(_db(4)) == 6


def test_at_40_m_the_whisper_comes_at_63_5_db_with_the_dishes_and_minus_2_without():
    found = {n: wh.figures(DISHES, n, FOCUS) for n in ("whisper", "speech", "hum")}
    assert [round(found[n].open_db, 1) for n in found] == [-2.0, 23.0, 23.0]
    assert [round(found[n].with_db, 1) for n in found] == [63.5, 52.4, 24.4]
    assert [round(found[n].lift_db, 1) for n in found] == [65.5, 29.4, 1.4]
    # Each lift is Friis's G·G, the aim full, no cap.
    for n, shown in found.items():
        g = wh.gain(DISHES, wh.sound(n)[0])
        assert shown.lift_db == pytest.approx(_db(g * g), rel=1e-12) and not shown.capped
        assert shown.aim == pytest.approx(1.0, abs=1e-12) and shown.caught == 1.0
    # The whisper, 25 dB softer at the mouth, arrives 39 dB louder than the hum.
    assert round(found["whisper"].with_db - found["hum"].with_db) == 39


def test_the_whisper_s_beam_stays_dish_wide_to_23_4_m_and_friis_holds_from_59_7_m_speech_s_from_7_5_m():
    whisper, speech = wh.sound("whisper")[0], wh.sound("speech")[0]
    assert round(wh.rayleigh_m(DISHES, whisper), 1) == 23.4
    assert round(wh.far_field_m(DISHES, whisper), 1) == 59.7
    assert round(wh.far_field_m(DISHES, speech), 1) == 7.5
    # Friis's level and the cap meet at A/λ.
    at = wh.rayleigh_m(DISHES, whisper)
    g = wh.gain(DISHES, whisper)
    assert wh.beam_cap(replace(DISHES, distance_m=at), whisper) == pytest.approx(g * g, rel=1e-12)


@pytest.mark.parametrize("distance", [5.0, 10.0, 15.0, 20.0, 23.0])
def test_closer_than_23_4_m_the_whisper_comes_at_68_1_db_however_near(distance: float):
    shown = wh.figures(replace(DISHES, distance_m=distance), "whisper", FOCUS)
    assert shown.capped and round(shown.with_db, 1) == 68.1
    # The cap: the ear gets e² of the mouth's sound, (e·4πd/λ)² times the open air's share.
    lam = wh.wavelength_m(4000.0)
    assert shown.lift_db == pytest.approx(20 * math.log10(0.55 * 4 * math.pi * distance / lam), rel=1e-12)
    # Speech is in Friis's range there, and its level falls with the distance.
    assert not wh.figures(replace(DISHES, distance_m=distance), "speech", FOCUS).capped


def test_farther_both_levels_fall_6_db_for_every_doubling():
    near = wh.figures(DISHES, "whisper", FOCUS)
    far = wh.figures(replace(DISHES, distance_m=80.0), "whisper", FOCUS)
    assert near.open_db - far.open_db == pytest.approx(20 * math.log10(2), rel=1e-12)
    assert near.with_db - far.with_db == pytest.approx(20 * math.log10(2), rel=1e-12)
    assert round(far.with_db, 1) == 57.5
    # The check's two: the whisper without the dishes at 20 m and at 40 m.
    assert round(wh.figures(replace(DISHES, distance_m=20.0), "whisper", FOCUS).open_db, 1) == 4.0


def test_the_whisper_s_spot_is_a_wavelength_wide_half_strength_1_9_cm_aside_almost_none_at_4_3():
    assert round(_half_m("whisper") * 100, 1) == 1.9
    lowest = min((_aim_db("whisper", 0.03 + i * 1e-4), 0.03 + i * 1e-4) for i in range(301))
    assert round(lowest[1] * 100, 1) == 4.3 and round(lowest[0]) == -33
    # Twice that, null to null, against the wavelength's 8.6 cm.
    assert 2 * lowest[1] / wh.wavelength_m(4000.0) == pytest.approx(1.0, abs=0.01)
    assert round(_half_m("speech") * 100, 1) == 15.5
    assert round(_aim_db("hum", 0.25), 1) == -0.3


def test_the_aim_is_full_at_the_focus_the_same_either_side_and_a_finer_sum_agrees():
    for hz in (100.0, 500.0, 4000.0, 10000.0):
        assert wh.aim(DISHES, hz, FOCUS) == pytest.approx(1.0, abs=1e-12)
    for aside in (0.01, 0.05, 0.2):
        assert wh.aim(DISHES, 4000.0, wh.Mouth(aside_m=aside)) == pytest.approx(
            wh.aim(DISHES, 4000.0, wh.Mouth(aside_m=-aside)), rel=1e-9
        )
    # The engine's 32 rings and spokes against 128: within 0.15 dB over the reach.
    for mouth in (wh.Mouth(aside_m=0.02), wh.Mouth(aside_m=0.25), wh.Mouth(forward_m=-0.25), wh.Mouth(forward_m=0.25)):
        for hz in (500.0, 4000.0):
            assert _db(wh.aim(DISHES, hz, mouth)) == pytest.approx(_db(_fine_aim(DISHES, hz, mouth, 128)), abs=0.15)


def test_a_mouth_off_the_focus_loses_the_near_dish_but_the_far_one_still_gathers():
    shown = wh.figures(DISHES, "whisper", wh.Mouth(aside_m=0.25))
    assert round(shown.with_db, 1) == 38.9
    # Never less than the far dish's gain alone over the open air.
    for aside in (0.043, 0.1, 0.25):
        lifted = wh.figures(DISHES, "whisper", wh.Mouth(aside_m=aside)).lift_db
        assert lifted >= _db(wh.gain(DISHES, 4000.0)) - 1e-12


def test_at_40_m_half_the_rays_miss_the_far_dish_1_cm_aside_and_all_from_12_5_cm():
    one = wh.figures(DISHES, "whisper", wh.Mouth(aside_m=0.01))
    assert round(one.caught, 2) == 0.50
    # The waves spread: the whisper loses only 0.8 dB there.
    assert round(one.aim_db, 1) == -0.8 and round(63.5 - one.with_db, 1) == 0.8
    assert wh.figures(DISHES, "whisper", wh.Mouth(aside_m=0.125)).caught == 0.0
    assert wh.figures(DISHES, "whisper", wh.Mouth(aside_m=0.12)).caught > 0
    assert wh.figures(DISHES, "whisper", wh.Mouth(aside_m=0.125)).image_dx_m is None


def test_rays_from_the_focus_meet_again_at_the_far_focus():
    rays = wh.fan(DISHES, FOCUS, wh.IMAGE_RAYS)
    assert all(r.end == "ear" and r.reflections == 2 for r in rays)
    img = wh.image(rays)
    assert img is not None and img.rays == wh.IMAGE_RAYS
    assert img.x == pytest.approx(40.0, abs=1e-12) and abs(img.y) < 1e-12 and img.spread_m < 1e-12
    for r in rays:
        # Between the dishes parallel to the axis.
        assert r.ys[2] - r.ys[1] == pytest.approx(0.0, abs=1e-12)


@pytest.mark.parametrize("aside", [0.001, 0.002])
def test_a_mouth_beside_the_focus_is_imaged_as_far_on_the_other_side(aside: float):
    img = wh.image(wh.fan(DISHES, wh.Mouth(aside_m=aside), wh.IMAGE_RAYS))
    assert img is not None
    assert img.y == pytest.approx(-aside, rel=0.05)


def test_every_reflection_keeps_the_angle_and_lies_on_the_dish_found_by_halving():
    ray = wh.trace(DISHES, 0.03, -0.02, math.radians(155.0))
    assert ray.end == "ear" and ray.reflections == 2
    shapes = (lambda y: wh.near_x(DISHES, y), lambda y: wh.far_x(DISHES, y))
    for i, x_of in enumerate(shapes):
        px, py = ray.xs[i], ray.ys[i]
        qx, qy = ray.xs[i + 1], ray.ys[i + 1]
        ux, uy = (qx - px) / math.hypot(qx - px, qy - py), (qy - py) / math.hypot(qx - px, qy - py)

        def gap(t: float, px: float = px, py: float = py, ux: float = ux, uy: float = uy, x_of=x_of) -> float:
            return px + t * ux - x_of(py + t * uy)

        lo, hi = 1e-6, math.hypot(qx - px, qy - py) * 1.5
        sign = gap(lo) > 0
        for _ in range(200):
            mid = (lo + hi) / 2
            if (gap(mid) > 0) == sign:
                lo = mid
            else:
                hi = mid
        assert (px + lo * ux, py + lo * uy) == pytest.approx((qx, qy), abs=1e-12)
        # The normal by a difference quotient of the dish, not the engine's
        # formula; a wide step, the far dish lying 40 m out.
        slope = (x_of(qy + 1e-5) - x_of(qy - 1e-5)) / 2e-5
        nx, ny = 1 / math.hypot(1, slope), -slope / math.hypot(1, slope)
        vx, vy = ray.xs[i + 2] - qx if i == 0 else ray.out[0], ray.ys[i + 2] - qy if i == 0 else ray.out[1]
        length = math.hypot(vx, vy)
        vx, vy = vx / length, vy / length
        assert abs(ux * nx + uy * ny) == pytest.approx(abs(vx * nx + vy * ny), abs=1e-8)
        assert ux * ny - uy * nx == pytest.approx(vx * ny - vy * nx, abs=1e-8)


def test_a_ray_that_misses_the_far_dish_is_drawn_on_to_its_vertex_plane_or_a_diameter_out():
    off = wh.fan(DISHES, wh.Mouth(aside_m=0.2), 9)
    past = [r for r in off if r.end == "past"]
    assert past
    for r in past:
        assert r.xs[-1] == pytest.approx(40.5) or abs(r.ys[-1]) == pytest.approx(1.6)
    # Straight up from the focus, past both dishes: stopped a diameter out.
    up = wh.trace(DISHES, 0.0, 0.0, math.pi / 2)
    assert up.end == "past" and up.reflections == 0 and up.ys[-1] == pytest.approx(1.6)
    # Straight ahead, it meets the far dish's vertex and turns back to the ear.
    ahead = wh.trace(DISHES, 0.0, 0.0, 0.0)
    assert ahead.end == "ear" and ahead.reflections == 1 and ahead.out == pytest.approx((-1.0, 0.0))


def test_the_beam_tilts_away_from_the_mouth_s_side():
    centred = wh.beam(wh.fan(DISHES, FOCUS, 41), DISHES)
    assert centred is not None and abs(centred.tilt_rad) < 1e-12 and abs(centred.y_m) < 1e-12
    up = wh.beam(wh.fan(DISHES, wh.Mouth(aside_m=0.05), 41), DISHES)
    assert up is not None and up.tilt_rad < 0
    # Some δ/f, a little less (the dish's deep middle tilts it less).
    assert 0.6 * 0.05 / 0.5 < -up.tilt_rad < 0.05 / 0.5


def test_where_the_gain_formula_falls_below_one_the_dish_does_nothing():
    small = wh.Dishes(diameter_m=0.3, depth_m=0.05, distance_m=40.0)
    assert wh.gain(small, 100.0) < 1
    assert wh.lift(small, 100.0, FOCUS) == 1.0
    assert wh.figures(small, "hum", FOCUS).lift_db == 0.0


def test_the_engine_refuses_what_is_no_pair_of_dishes():
    with pytest.raises(ValueError, match="across"):
        wh.Dishes(diameter_m=5.0)
    with pytest.raises(ValueError, match="deep"):
        wh.Dishes(depth_m=0.5)
    with pytest.raises(ValueError, match="deep"):
        wh.Dishes(depth_m=0.09)
    with pytest.raises(ValueError, match="efficiency"):
        wh.Dishes(efficiency=0.05)
    with pytest.raises(ValueError, match="apart"):
        wh.Dishes(distance_m=4.0)
    with pytest.raises(ValueError, match="near the focus"):
        wh.aim(DISHES, 4000.0, wh.Mouth(aside_m=0.26))
    with pytest.raises(ValueError, match="20 Hz"):
        wh.wavelength_m(10.0)
    with pytest.raises(ValueError, match="no sound"):
        wh.sound("shout")
    with pytest.raises(ValueError, match="between the dishes"):
        wh.trace(DISHES, -0.6, 0.0, 0.0)
    with pytest.raises(ValueError, match="some way"):
        wh.open_db(30.0, 0.0)
    with pytest.raises(ValueError, match="a ray at least"):
        wh.fan_angles(DISHES, FOCUS, 0)


#: ISO 9613-1:1993, table 1 (g), 10 °C, the row "4000" Hz (computed at the
#: exact midband 1000·10^0.6 Hz), dB/km, at 10, 15, 20, 30 … 100 % humidity;
#: and table 1 (f), 5 °C, the same row.
ISO_10C = (57.3, 84.0, 91.5, 76.6, 59.0, 46.7, 38.4, 32.8, 28.7, 25.7, 23.5)
ISO_5C = (33.5, 56.2, 73.7, 82.6, 72.5, 60.2, 50.2, 42.7, 37.0, 32.7, 29.4)
HUMIDITIES = (10, 15, 20, 30, 40, 50, 60, 70, 80, 90, 100)


@pytest.mark.parametrize(("celsius", "row"), [(10.0, ISO_10C), (5.0, ISO_5C)])
def test_the_air_s_absorption_is_iso_9613_1_s_own_table(celsius: float, row: tuple[float, ...]):
    midband = 1000 * 10 ** (6 * 3 / 30)
    for humidity, db_km in zip(HUMIDITIES, row, strict=True):
        assert round(wh.air_db_per_m(midband, celsius, humidity) * 1000, 1) == db_km, humidity


def test_on_the_page_s_day_the_air_takes_1_2_db_of_the_whisper_over_40_m_and_almost_nothing_of_the_hum():
    assert (wh.AIR_C, wh.AIR_HUMIDITY, wh.AIR_KPA) == (20.0, 50.0, 101.325)
    assert round(wh.air_db_per_m(4000.0), 3) == 0.030
    # Over the 20 m between the check's two places: 0.59 dB.
    assert round(wh.air_db_per_m(4000.0) * 20, 2) == 0.59
    found = {n: wh.figures(DISHES, n, FOCUS) for n in ("whisper", "speech", "hum")}
    assert [round(found[n].air_db, 2) for n in found] == [1.19, 0.11, 0.01]
    with pytest.raises(ValueError, match="ISO 9613-1"):
        wh.air_db_per_m(4000.0, celsius=60.0)


def test_a_point_at_the_focus_fills_the_page_s_dish_with_an_efficiency_of_0_38():
    # The share of the sphere it takes and the taper, integrated apart.
    f, r = wh.focal_m(DISHES), DISHES.diameter_m / 2
    rim = 2 * math.atan(r / (2 * f))
    spill = (1 - math.cos(rim)) / 2
    n = 4000
    rings = [(r * (i + 0.5) / n) for i in range(n)]
    lit = [1 / (1 + (rho / (2 * f)) ** 2) for rho in rings]
    taper = sum(a * rho for a, rho in zip(lit, rings, strict=True)) ** 2 / (
        sum(rho for rho in rings) * sum(a * a * rho for a, rho in zip(lit, rings, strict=True))
    )
    assert wh.point_efficiency(DISHES) == pytest.approx(spill * taper, rel=1e-6)
    assert round(wh.point_efficiency(DISHES), 2) == 0.38 and round(math.degrees(rim), 1) == 77.3
    # A dish as deep as the bounds allow, its focus in its rim's plane: half the sphere.
    deep = wh.Dishes(depth_m=0.4)
    assert wh.focal_m(deep) == pytest.approx(wh.radius_m(deep) / 2)
    assert wh.point_efficiency(deep) == pytest.approx(math.log(2) ** 2, rel=1e-12)


def test_realistically_the_whisper_arrives_at_55_8_db_7_6_db_short_of_the_ideal():
    found = {n: wh.figures(DISHES, n, FOCUS) for n in ("whisper", "speech", "hum")}
    assert [round(found[n].real_with_db, 1) for n in found] == [55.8, 49.0, 22.9]
    assert [round(found[n].real_open_db, 1) for n in found] == [-3.2, 22.8, 22.9]
    whisper = found["whisper"]
    # Its three losses: the point's efficiency on both dishes, the ear, the air.
    assert round(20 * math.log10(0.382381830760575 / 0.55), 1) == -3.2
    assert round(whisper.ear_db, 1) == -3.3 and round(whisper.air_db, 1) == 1.2
    assert whisper.with_db - whisper.real_with_db == pytest.approx(
        -20 * math.log10(wh.point_efficiency(DISHES) / 0.55) - whisper.ear_db + whisper.air_db, rel=1e-12
    )
    assert round(whisper.with_db - whisper.real_with_db, 1) == 7.6
    # The hum: realistically the dishes do nothing; it arrives as in the open.
    assert found["hum"].real_lift_db == 0.0
    # The answer stands: the whisper louder than the hum by 33 dB, and louder
    # realistically than the hum even ideally.
    assert round(whisper.real_with_db - found["hum"].real_with_db) == 33
    assert whisper.real_with_db > found["hum"].with_db
    # Nearer than the beam spreads, realistically some 61 dB; 2 cm aside 52.5.
    assert round(wh.figures(replace(DISHES, distance_m=10.0), "whisper", FOCUS).real_with_db) == 61
    assert round(wh.figures(DISHES, "whisper", wh.Mouth(aside_m=0.02)).real_with_db, 1) == 52.5
    assert wh.EAR_OFF_M == 0.02


def test_a_one_metre_dish_realistically_gains_15_db_at_1_khz_and_more_above_until_the_ear_s_2_cm_tell():
    metre = wh.Dishes(diameter_m=1.0, depth_m=0.2)
    db = {hz: round(10 * math.log10(wh.heard_gain(metre, hz)), 1) for hz in (1000.0, 2000.0, 4000.0, 8000.0)}
    assert db == {1000.0: 14.9, 2000.0: 20.3, 4000.0: 23.8, 8000.0: 10.4}
    assert wh.real_lift(DISHES, 4000.0, FOCUS) < wh.lift(DISHES, 4000.0, FOCUS)


def test_the_six_checks_hold():
    found = results("whisper")
    assert [r.key for r in found] == ["parallel", "focus", "gain", "level", "open_air", "practice"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("whisper")}
    assert abs(found["parallel"].measured) < 1e-12
    assert f"{found['focus'].measured:.3f}" == "0.500"
    assert f"{found['gain'].measured:.2f}" == "32.76"
    assert f"{found['level'].measured:.2f}" == "29.41"
    assert f"{found['open_air'].measured:.2f}" == "6.61"
    assert f"{found['practice'].measured:.1f}" == "14.9" and found["practice"].derived
    assert found["practice"].setting["diameter_m"] == 1.0 and found["practice"].tolerance == 0.1
    assert found["level"].derived and not found["gain"].derived
    assert found["level"].setting["sound"] == "speech" and found["open_air"].setting["distance_m"] == 20.0
    # The ray from the focus meets the near dish 0.36 m out.
    ray = wh.trace(DISHES, 0.0, 0.0, math.radians(140.0))
    assert round(ray.ys[1], 2) == 0.36
