"""The way home from space against what its page says.

Every figure in the page's catalogue sentences is asserted here: the page's capsule from orbit with a pointed, a ball's
and a blunt nose; where the sixty times come from; the same hardest braking for all three; the paths from the Moon that
leave the air again or brake too hard; the drag of the forms against the pressure added up by hand; the marched path
against Allen's and Eggers's formulas and against a finer step; the refusals; and the checks' figures held to their
words.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks.heatshield import CASES
from staunlabor.domain.experiments import reentry_heating as engine

pytestmark = pytest.mark.unit

BLUNT = engine.Body()
BALL = replace(BLUNT, nose_share=0.5)
POINTED = replace(BLUNT, nose_share=0.01)
#: What a kilogram of TNT releases, J (``meteor_entry.py``).
TNT_J_KG = 4.184e6


def of(body: engine.Body) -> engine.HeatshieldFigures:
    return engine.figures(body, engine.fly(body))


def celsius(kelvin: float) -> str:
    return f"{kelvin - 273.15:.0f}"


def test_the_page_s_capsule_is_vostok_s_ball_with_a_blunt_front_from_orbit():
    assert (BLUNT.diameter_m, BLUNT.mass_kg, BLUNT.speed_km_s, BLUNT.path_deg) == (2.3, 2460.0, 7.8, 1.5)
    f = of(BLUNT)
    assert f"{f.energy_j_kg / 1e6:.1f}" == "30.4"
    assert f"{f.energy_j_kg / TNT_J_KG:.1f}" == "7.3"
    # The path starts 132 km up, the air thins to 1/e over 7.16 km, and it ends at 300 m/s, 18 km up.
    assert f"{engine.TOP_M / 1000:.0f}" == "132"
    assert engine.SCALE_M == 7160.0
    assert (f.ending, f"{f.end_m / 1000:.0f}", f"{f.end_m_s:.0f}") == ("slow", "18", "300")


def test_a_pointed_nose_takes_sixty_times_the_heat_of_a_blunt_one():
    sharp, blunt = of(POINTED), of(BLUNT)
    assert (f"{sharp.peak_w_m2 / 1e6:.0f}", f"{blunt.peak_w_m2 / 1e6:.2f}") == ("43", "0.71")
    assert f"{sharp.peak_w_m2 / blunt.peak_w_m2:.0f}" == "60"
    # Eleven of it by the nose's radius alone; the rest by braking lower down, where the air is thirty times as dense.
    radius = math.sqrt(BLUNT.nose_share / POINTED.nose_share)
    assert f"{radius:.0f}" == "11"
    assert f"{sharp.peak_w_m2 / blunt.peak_w_m2 / radius:.1f}" == "5.5"
    assert (f"{sharp.peak_m / 1000:.0f}", f"{blunt.peak_m / 1000:.0f}") == ("30", "54")
    assert f"{engine.air_kg_m3(sharp.peak_m) / engine.air_kg_m3(blunt.peak_m):.0f}" == "30"
    # The pointed one hits the ground, still fast.
    assert (sharp.ending, f"{sharp.end_m_s:.0f}", sharp.end_m) == ("ground", "613", 0.0)


def test_a_black_wall_would_melt_any_metal_behind_the_pointed_nose_only():
    walls = [of(body).wall_k for body in (POINTED, BALL, BLUNT)]
    assert [celsius(wall) for wall in walls] == ["4975", "1993", "1610"]
    assert celsius(engine.TUNGSTEN_K) == "3422"
    assert walls[0] > engine.TUNGSTEN_K > walls[1]
    f = of(BALL)
    assert math.isclose(engine.STEFAN_BOLTZMANN * f.wall_k**4, f.peak_w_m2)


def test_the_shock_wave_stands_far_off_a_blunt_nose_and_close_to_a_pointed_one():
    assert engine.STAND_OFF == 0.14
    assert f"{of(BLUNT).shock_m * 100:.0f}" == "39"
    assert f"{of(POINTED).shock_m * 1000:.0f}" == "3"


def test_four_times_the_radius_halves_the_heat_and_twice_the_speed_makes_it_eightfold():
    small, big = replace(BLUNT, nose_share=0.2), replace(BLUNT, nose_share=0.8)
    assert math.isclose(engine.heat_w_m2(small, 50_000, 6000), 2 * engine.heat_w_m2(big, 50_000, 6000))
    assert math.isclose(engine.heat_w_m2(BLUNT, 50_000, 6000), 8 * engine.heat_w_m2(BLUNT, 50_000, 3000))
    # The number is Sutton's and Graves's 0.1113 for air, with the pressure ρv² in atmospheres and v²/2 to each kilogram.
    assert math.isclose(engine.SUTTON_GRAVES, 0.1113 / (2 * math.sqrt(101_325)), rel_tol=0.005)
    assert f"{engine.SUTTON_GRAVES:.6f}" == "0.000174"


def test_from_orbit_all_three_noses_brake_equally_hard_only_at_other_heights():
    figures = [of(body) for body in (POINTED, BALL, BLUNT)]
    assert [f"{f.most_g:.1f}" for f in figures] == ["8.5", "8.5", "8.5"]
    assert figures[0].most_g_m < figures[1].most_g_m < figures[2].most_g_m
    assert [f"{f.load_kg_m2:.0f}" for f in figures] == ["9757", "592", "324"]
    # Between 1 and 2 degrees the angle makes 0.9 g.
    flat, steep = of(replace(BALL, path_deg=1.0)), of(replace(BALL, path_deg=2.0))
    assert f"{steep.most_g - flat.most_g:.1f}" == "0.9"


def test_from_the_moon_on_a_flat_path_the_nose_changes_the_hardest_braking():
    ball, blunt = (of(replace(body, speed_km_s=11.0, path_deg=6.5)) for body in (BALL, BLUNT))
    assert (ball.ending, blunt.ending) == ("slow", "slow")
    assert (f"{ball.most_g:.1f}", f"{blunt.most_g:.1f}") == ("9.7", "12.1")


def test_the_blunt_capsule_from_the_moon_leaves_the_air_again_up_to_just_under_5_9_degrees():
    low, high = 5.75, 6.0
    for _ in range(12):
        middle = (low + high) / 2
        if of(replace(BLUNT, speed_km_s=11.0, path_deg=middle)).ending == "out":
            low = middle
        else:
            high = middle
    assert f"{low:.2f}" == "5.87"


def test_home_from_the_moon_half_a_degree_lies_between_leaving_the_air_and_too_hard():
    moon = replace(BLUNT, speed_km_s=11.0)
    paths = {a.path_deg: a for a in engine.by_angle(moon, [4 + k / 4 for k in range(21)])}
    assert {angle for angle, a in paths.items() if a.ending == "out"} == {4 + k / 4 for k in range(8)}
    assert max(angle for angle, a in paths.items() if a.ending == "out") == 5.75
    assert (f"{paths[6.0].most_g:.1f}", f"{paths[6.5].most_g:.1f}") == ("6.7", "12.1")
    assert paths[6.25].most_g < engine.CREW_G == 10.0 < paths[6.5].most_g
    # The page's buttons: too flat, too steep; and the chart's bars stay under its top of 40 g.
    assert of(replace(moon, path_deg=5.5)).ending == "out"
    assert of(replace(moon, path_deg=8.0)).most_g > engine.CREW_G
    assert max(a.most_g for a in paths.values()) < 40


def test_the_drag_is_newton_s_pressure_added_up_over_the_front():
    def by_hand(body: engine.Body) -> float:
        """``∫ 2·sin²δ·2x dx`` over the rings of the front, ``x`` from the middle to the rim."""
        cone = math.radians(body.cone_deg)
        rings, total = 20_000, 0.0
        for k in range(rings):
            x = (k + 0.5) / rings
            on_ball = not engine.has_cone(body) or x < 2 * body.nose_share * math.cos(cone)
            square = 1 - (x / (2 * body.nose_share)) ** 2 if on_ball else math.sin(cone) ** 2
            total += 2 * square * 2 * x / rings
        return total

    for body in (BLUNT, BALL, POINTED, engine.Body(0.28125, 60.0), engine.Body(0.6, 45.0), engine.Body(0.3, 30.0)):
        assert math.isclose(engine.drag(body), by_hand(body), rel_tol=1e-4)
    drags = [engine.drag(body) for body in (BLUNT, BALL, POINTED)]
    assert [f"{drag:.2f}" for drag in drags] == ["1.83", "1.00", "0.06"]
    assert engine.has_cone(POINTED) and not engine.has_cone(BLUNT)


def test_steep_paths_follow_allen_and_eggers_and_flat_ones_do_not():
    def formula(body: engine.Body) -> float:
        speed, sine = body.speed_km_s * 1000, math.sin(math.radians(body.path_deg))
        return speed**2 * sine / (2 * math.e * engine.SCALE_M * engine.G0)

    for degrees in (30.0, 60.0, 90.0):
        body = replace(BLUNT, path_deg=degrees)
        assert math.isclose(of(body).most_g, formula(body), rel_tol=0.05)
    assert f"{formula(BLUNT):.1f}" == "4.2"


def test_a_finer_step_changes_nothing_the_page_shows(monkeypatch: pytest.MonkeyPatch):
    bodies = [BLUNT, POINTED, replace(BALL, path_deg=90.0), replace(BLUNT, speed_km_s=11.0, path_deg=6.0)]
    coarse = [of(body) for body in bodies]
    monkeypatch.setattr(engine, "STEP_S", 0.02)
    for was, body in zip(coarse, bodies, strict=True):
        fine = of(body)
        for key in ("peak_w_m2", "most_g", "heat_j_m2", "wall_k"):
            assert math.isclose(getattr(was, key), getattr(fine, key), rel_tol=0.002), key
        assert was.ending == fine.ending


def test_without_air_the_energy_is_kept(monkeypatch: pytest.MonkeyPatch):
    monkeypatch.setattr(engine, "AIR_KG_M3", 0.0)
    flight = engine.fly(replace(BLUNT, speed_km_s=11.0, path_deg=5.5))
    assert flight.ending == "out"

    def energy(k: int) -> float:
        r = engine.EARTH_M + flight.height_m[k]
        return flight.speed_m_s[k] ** 2 / 2 - engine.EARTH_M3_S2 / r

    assert math.isclose(energy(0), energy(-1), rel_tol=1e-9)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"nose_share": 1.3}, "nose_share is 0.005 to 1.2"),
        ({"cone_deg": 9.0}, "cone_deg is 10 to 70"),
        ({"diameter_m": 0.3}, "diameter_m is 0.4 to 5"),
        ({"mass_kg": 9.0}, "mass_kg is 10 to 10000"),
        ({"speed_km_s": 14.0}, "speed_km_s is 7 to 13"),
        ({"path_deg": math.nan}, "path_deg is 1 to 90"),
    ],
)
def test_a_body_outside_the_bounds_is_refused(change: dict[str, float], says: str):
    with pytest.raises(ValueError, match=says):
        replace(BLUNT, **change)


def test_the_checks_hold_and_their_figures_are_the_words():
    found = {r.key: r for r in results("heatshield")}
    assert list(found) == [case.key for case in CASES]
    for result in found.values():
        assert result.deviation <= result.tolerance, result.key
    assert f"{found['ball'].deviation:.3f}" == "0.001"
    assert (f"{found['steep'].expected:.0f}", f"{found['steep'].measured:.0f}") == ("159", "166")
    assert f"{found['steep'].deviation:.0%}" == "4%"
    assert (f"{found['hottest'].expected:.0f}", f"{found['hottest'].measured:.0f}") == ("6603", "6670")
    assert f"{found['hottest'].expected / 7800:.2f}" == "0.85"
    assert (f"{found['flow'].expected / 1e6:.1f}", f"{found['flow'].measured / 1e6:.1f}") == ("7.8", "8.2")
    assert (f"{found['stardust'].measured:.0f}", f"{found['stardust'].deviation:.0%}") == ("37", "9%")
    assert f"{found['stardust'].setting['nose_share']:.0%}" == "28%"
    assert (found["vostok"].expected, f"{found['vostok'].measured:.1f}") == (8.0, "8.5")
    # "A good 7 km higher up than at the hardest braking".
    down = of(replace(BALL, path_deg=90.0))
    assert 7000 < down.peak_m - down.most_g_m < 8000
