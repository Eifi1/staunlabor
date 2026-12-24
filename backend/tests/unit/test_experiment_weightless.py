"""The falling cabins' engine against the physics its page states.

Every figure in the page's sentences is asserted here: gravity 400 km up, 88.5 % of the ground's; the
person of 70 kg who weighs 62.0 kg on a rail up there, 45.1 at 4 km/s, 24.1 at 6, nothing at 7.67 and
23.3 on the ceiling at 9; the lap of 92.4 minutes and the 4.35 m of a second; the tower of 13,800 km; the
lift's 61.4 and 78.6 kg; the aeroplane's 104 m/s, 21 s and 1.8-fold push; the small rest, 0.39 millionths a
metre and 7 mm in a minute, against the pull itself and against the equations of motion stepped; the
refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import cases, results
from staunlabor.domain.experiments import free_fall_cabins as engine
from staunlabor.domain.experiments import weightless_figures

pytestmark = pytest.mark.unit

Setup = engine.Setup
FREE = engine.gravity(0.0)


def rail(speed_km_s: float, height_km: float = 400.0) -> engine.CabinFigures:
    return weightless_figures(Setup(height_km=height_km, speed_km_s=speed_km_s))


def lift(accel_m_s2: float) -> engine.CabinFigures:
    return weightless_figures(Setup("lift", accel_m_s2=accel_m_s2))


def test_400_km_up_gravity_is_still_88_5_percent_and_a_standing_person_weighs_62_kg():
    page = weightless_figures(Setup())
    assert f"{engine.gravity(0.0):.2f}" == "9.82" and f"{page.gravity:.2f}" == "8.69"
    assert f"{100 * page.gravity_share:.1f}" == "88.5" and round(10 * page.gravity_share) == 9
    assert f"{page.scale_kg:.1f}" == "62.0" and not page.floats
    # The scale is set right at the ground.
    assert weightless_figures(Setup(height_km=0.0)).scale_kg == engine.PERSON_KG == 70.0
    assert engine.EARTH_RADIUS_M == 6_371_000.0


@pytest.mark.parametrize(("speed", "kg"), [(4.0, "45.1"), (6.0, "24.1"), (9.0, "-23.3")])
def test_the_faster_the_cabin_the_less_the_scale_shows_until_the_ceiling_pushes(speed: float, kg: str):
    f = rail(speed)
    assert f"{f.scale_kg:.1f}" == kg and not f.floats
    assert f.falling == pytest.approx((1000 * speed) ** 2 / 6.771e6, rel=1e-12)


def test_at_7_67_km_a_second_nothing_is_left_and_a_lap_takes_92_4_minutes():
    f = rail(7.67)
    assert f"{f.circle_km_s:.2f}" == "7.67" and f.floats and f"{f.scale_kg:.1f}" == "0.0"
    assert not rail(7.6).floats and not rail(7.75).floats
    exact = rail(f.circle_km_s)
    assert exact.push == pytest.approx(0.0, abs=1e-12)
    assert f"{f.lap_min:.1f}" == "92.4"
    assert f.lap_min * 60 * f.circle_km_s == pytest.approx(2 * math.pi * 6771, rel=1e-12)
    # A round on the page, 400 times as fast, takes 14 s.
    assert f"{f.lap_min * 60 / 400:.0f}" == "14"


def test_in_a_second_it_falls_4_35_m_and_the_earth_curves_away_by_as_much():
    f = rail(rail(0.0).circle_km_s)
    assert f"{f.fall_m:.2f}" == "4.35"
    r, along = 6.771e6, 1000 * f.circle_km_s
    # Straight on, it would be this much higher after a second.
    assert math.hypot(r, along) - r == pytest.approx(f.fall_m, rel=1e-5)


def test_only_a_tower_of_some_13_800_km_leaves_a_tenth():
    f = weightless_figures(Setup())
    assert round(f.tenth_km, -2) == 13_800 and f"{f.tenth_km:.0f}" == "13776"
    assert engine.gravity(1000 * f.tenth_km) / FREE == pytest.approx(0.1, rel=1e-12)


def test_a_lift_shows_less_as_it_gathers_speed_down_more_up_and_nothing_with_its_rope_cut():
    assert f"{lift(1.2).scale_kg:.1f}" == "61.4" and f"{lift(-1.2).scale_kg:.1f}" == "78.6"
    assert lift(0.0).scale_kg == 70.0
    cut = lift(FREE)
    assert cut.push == 0.0 and cut.floats and f"{cut.fall_m:.2f}" == "4.91"
    # The slider's 9.82 reads as free fall too.
    assert lift(9.82).floats


def test_the_aeroplane_thrown_up_at_104_m_a_second_falls_for_21_s():
    f = weightless_figures(Setup("plane"))
    # 530 km/h at 45°.
    assert f"{530 / 3.6 * math.sin(math.pi / 4):.0f}" == "104" and Setup().climb_m_s == 104.0
    assert f"{f.arc_s:.0f}" == "21" and f"{f.flight_s:.0f}" == "48"
    pull = (f.flight_s - f.arc_s) / 2
    at = [weightless_figures(Setup("plane", second=s)) for s in (0.0, pull + 0.1, f.flight_s / 2, f.flight_s)]
    assert [a.phase for a in at] == ["pull_up", "arc", "arc", "pull_out"]
    assert [round(a.push, 12) for a in at] == [1.8, 0.0, 0.0, 1.8]
    assert f"{at[0].scale_kg:.0f}" == "126"
    assert at[2].height_m == pytest.approx(f.top_m, rel=1e-12) and at[3].height_m == pytest.approx(0.0, abs=1e-6)


def test_the_aeroplane_s_height_is_its_own_push_summed_up():
    """The three phases against a plain sum of the acceleration over small steps, one of which each
    change of phase cuts in two: 0.1 m at most of 1239."""
    total, steps = engine.flight_s(104.0), 200_000
    dt, height, rise = total / steps, 0.0, 0.0
    for k in range(steps):
        down = engine.flight(104.0, (k + 0.5) * dt)[1]
        height += rise * dt - down * dt * dt / 2
        rise -= down * dt
        if k + 1 in (steps // 5, steps // 2, 4 * steps // 5):
            assert height == pytest.approx(engine.flight(104.0, (k + 1) * dt)[2], abs=0.1)


def test_the_small_rest_is_what_gravity_and_the_circle_leave_a_metre_further_out():
    f = rail(7.67)
    assert f"{f.tide_ug:.2f}" == "0.39"
    r, z = 6.771e6, 100.0
    turn = engine.GM / r**3
    left = turn * (r + z) - engine.GM / (r + z) ** 2
    assert left / z / engine.G0 * 1e6 == pytest.approx(f.tide_ug, rel=1e-4)


def test_a_ball_a_metre_above_the_middle_drifts_7_mm_in_a_minute():
    """The Clohessy-Wiltshire equations stepped, against the closed form."""
    f = rail(7.67)
    assert f"{f.drift_mm:.0f}" == "7" and engine.DRIFT_S == 60.0
    n, dt = math.sqrt(engine.GM / 6.771e6**3), 0.001
    x, vx, vy = 1.0, 0.0, 0.0
    for _ in range(60_000):
        ax, ay = 3 * n * n * x + 2 * n * vy, -2 * n * vx
        vx, vy = vx + ax * dt, vy + ay * dt
        x += vx * dt
    assert 1000 * (x - 1) == pytest.approx(f.drift_mm, rel=1e-3)


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"cabin": "train"}, "the cabin is one of"),
        ({"accel_m_s2": -3.1}, "gathers speed"),
        ({"accel_m_s2": 9.83}, "gathers speed"),
        ({"climb_m_s": 19.0}, "20 to 150"),
        ({"climb_m_s": math.nan}, "20 to 150"),
        ({"second": -1.0}, "within the flight"),
        ({"second": 48.0}, "within the flight"),
        ({"height_km": 2001.0}, "0 to 2000 km"),
        ({"speed_km_s": 9.1}, "0 to 9 km/s"),
    ],
)
def test_the_engine_refuses_what_no_cabin_can_be(change: dict, message: str):
    with pytest.raises(ValueError, match=message):
        Setup(**change)


def test_the_engine_refuses_a_height_below_the_ground():
    with pytest.raises(ValueError, match="naught or more"):
        engine.gravity(-1.0)


def test_the_six_checks_hold_and_are_what_their_words_state():
    found = {r.key: r for r in results("weightless")}
    assert list(found) == ["ladder", "lift", "shaft", "arc", "lap", "rest"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found.values()] == [False, False, True, False, False, True]
    assert f"{found['ladder'].setting['height_km']:.0f}" == "402"
    assert f"{found['ladder'].measured:.3f}" == "0.885" and f"{found['ladder'].expected:.3f}" == "0.888"
    assert f"{found['lift'].expected:.3f}" == f"{found['lift'].measured:.3f}" == "1.122"
    assert f"{found['shaft'].expected:.2f}" == "4.92" and f"{found['shaft'].measured:.2f}" == "4.91"
    assert f"{found['arc'].measured:.1f}" == "21.2" and found["arc"].expected == 22.5
    assert found["lap"].setting["height_km"] == 418.0 and f"{found['lap'].measured:.1f}" == "92.8"
    assert f"{found['rest'].expected:.3f}" == "0.389" and f"{found['rest'].measured:.3f}" == "0.390"


def test_the_sources_figures_the_page_repeats_stand_in_their_words():
    said = {case.key: " ".join(source.quote for source in case.sources) for case in cases("weightless")}
    assert "413 km" in said["lap"] and "423 km" in said["lap"] and "92.9 minutes" in said["lap"]
    assert "20-25 seconds" in said["arc"] and "530 km/h" in said["arc"] and "45°" in said["arc"]
    assert "88.8 percent" in said["ladder"] and "825 N" in said["lift"] and "735-N" in said["lift"]
    assert engine.PULL_UP == 1.8
