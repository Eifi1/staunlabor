"""The roast that goes on cooking (``roast_core.py``): every figure its page, its checks and its section in the docs state."""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import roast_core as e

PAGE = e.Roast()


@pytest.fixture(scope="module")
def course() -> e.Run:
    return e.run(PAGE)


def figures(mass_kg: float = 1.5, oven_c: float = 180.0, pull_c: float = 50.0) -> e.Figures:
    roast = e.Roast(mass_kg, oven_c, pull_c)
    return e.figures(roast, e.run(roast))


def hottest(frame: tuple[float, ...]) -> float:
    """Where the ball is hottest, as a share of its radius: a shell's middle, or the surface."""
    k = max(range(len(frame)), key=frame.__getitem__)
    return 1.0 if k == e.SHELLS else (k + 0.5) / e.SHELLS


def test_the_meat_is_feyissas_and_conducts_as_badly_as_beef_does() -> None:
    assert pytest.approx(1056, abs=0.5) == e.DENSITY_KG_M3
    assert pytest.approx(3642, abs=0.5) == e.HEAT_J_KG_K
    assert pytest.approx(1.22e-7, abs=0.005e-7) == e.DIFFUSIVITY_M2_S
    assert pytest.approx(1) == e.WATER + e.PROTEIN + e.FAT + e.CARBOHYDRATE


def test_the_surfaces_numbers_are_the_ones_the_page_names() -> None:
    assert (e.OVEN_W_M2_K, e.TABLE_W_M2_K, e.WET_SHARE, e.SHELLS, e.FRIDGE_C) == (33.4, 10.0, 0.14, 30, 5.0)
    assert pytest.approx(67.4, abs=0.05) == e.PSYCHROMETRIC_PA_K
    assert e.ROOM_HUMIDITY * e.vapour_pa(e.ROOM_C) == pytest.approx(1165, abs=0.5)


def test_the_pages_roast_climbs_by_twelve_kelvin_in_three_quarters_of_an_hour() -> None:
    shown = figures()
    assert shown.diameter_m == pytest.approx(0.139, abs=0.0005)
    assert shown.oven_s / 60 == pytest.approx(116, abs=0.5)
    assert shown.climb_s / 60 == pytest.approx(48, abs=0.6)
    assert shown.peak_c == pytest.approx(61.9, abs=0.05)
    assert shown.rise_k == pytest.approx(11.9, abs=0.05)
    assert shown.door_surface_c == pytest.approx(79.5, abs=0.05)
    assert shown.door_mean_c == pytest.approx(70, abs=0.3)


def test_the_hottest_place_wanders_from_the_rim_to_the_middle(course: e.Run) -> None:
    def after(minutes: float) -> float:
        return hottest(course.frames[course.out + round(60 * minutes / course.step_s)])

    assert after(0) > 0.9
    assert after(10) == pytest.approx(0.75, abs=0.02)
    assert after(30) == pytest.approx(0.52, abs=0.02)
    assert hottest(course.frames[course.peak]) < 0.05
    # By then the surface is far cooler than the middle.
    assert course.frames[course.peak][-1] == pytest.approx(42, abs=0.5)
    # A quarter of an hour out, the middle has 5.6 K of its 11.9.
    quarter = course.frames[course.out + round(900 / course.step_s)][0]
    assert quarter - course.frames[course.out][0] == pytest.approx(5.6, abs=0.06)


def test_a_hot_oven_makes_it_climb_further_and_a_gentle_one_less() -> None:
    assert figures(oven_c=120).rise_k == pytest.approx(5.9, abs=0.05)
    assert figures(oven_c=240).rise_k == pytest.approx(16.3, abs=0.05)
    assert figures(oven_c=120).oven_s / 60 == pytest.approx(153, abs=0.5)


def test_the_weight_changes_the_time_and_hardly_the_rise() -> None:
    small, large = figures(mass_kg=0.75), figures(mass_kg=3)
    assert small.rise_k == pytest.approx(12.0, abs=0.05)
    assert large.rise_k == pytest.approx(11.7, abs=0.05)
    assert small.climb_s / 60 == pytest.approx(32, abs=0.5)
    assert large.climb_s / 60 == pytest.approx(74, abs=0.5)
    assert large.climb_s / small.climb_s == pytest.approx(2.3, abs=0.05)
    # By the square of the diameter alone it would be more.
    assert pytest.approx(2.52, abs=0.005) == 4 ** (2 / 3)
    assert large.oven_s / small.oven_s == pytest.approx(2.4, abs=0.05)


def test_thermoworks_roasts_come_out_right_in_direction_and_too_high() -> None:
    cool, hot = (300 - 32) / 1.8, (425 - 32) / 1.8
    # Mass, oven, the model's rise, theirs: the first sets the wet share.
    for mass_kg, oven_c, model, theirs in (
        (0.260, cool, 4.8, 8.4 / 1.8),
        (0.286, hot, 10.5, 13.2 / 1.8),
        (1.229, cool, 4.8, 6.5 / 1.8),
        (1.329, hot, 10.3, 15.5 / 1.8),
    ):
        rise = figures(mass_kg, oven_c, 60).rise_k
        assert rise == pytest.approx(model, abs=0.05)
        assert 1.0 < rise / theirs < 1.45
    assert [round(f / 1.8, 1) for f in (8.4, 13.2, 6.5, 15.5)] == [4.7, 7.3, 3.6, 8.6]
    # Their chop, 150 g from the hot oven; the heavier loin is nearly five times the beef.
    assert round(11.5 / 1.8, 1) == 6.4
    assert 4.5 < 1.329 / 0.286 < 5
    # The piece of beef's climb: a quarter of an hour, roughly.
    assert figures(0.260, cool, 60).climb_s / 60 == pytest.approx(13, abs=0.5)
    assert figures(0.286, hot, 60).climb_s / 60 == pytest.approx(16, abs=0.5)


def test_the_wet_share_is_the_measured_roasts(monkeypatch: pytest.MonkeyPatch) -> None:
    def rise(wet: float) -> float:
        monkeypatch.setattr(e, "WET_SHARE", wet)
        return figures(0.260, (300 - 32) / 1.8, 60).rise_k

    # Without evaporation the same roast would climb more than four times as far.
    assert abs(rise(0.14) - 8.4 / 1.8) < abs(rise(0.13) - 8.4 / 1.8)
    assert abs(rise(0.14) - 8.4 / 1.8) < abs(rise(0.15) - 8.4 / 1.8)
    assert rise(0.0) > 4 * 4.8


def test_taken_literally_the_wet_share_would_dry_away_a_third_of_the_roast(course: e.Run) -> None:
    # The evaporation's heat over the ball's surface while it is in the oven, by water's 2.45 MJ/kg (FAO 56).
    room_pa = e.ROOM_HUMIDITY * e.vapour_pa(e.ROOM_C)
    kelvin_s = (
        sum(e.vapour_pa(f[-1]) - room_pa for f in course.frames[: course.out]) * course.step_s / e.PSYCHROMETRIC_PA_K
    )
    lost_kg = e.OVEN_W_M2_K * e.WET_SHARE * kelvin_s * 4 * math.pi * e.radius_m(1.5) ** 2 / 2.45e6
    assert f"{100 * lost_kg / 1.5:.0f}" == "31"


def test_the_shells_keep_the_heat_that_crosses_the_surface() -> None:
    shells, air = [20.0 + k for k in range(e.SHELLS)], e.Air(33.4, 180.0, 0.14)
    half_m = e.radius_m(1.5) / e.SHELLS / 2
    surface = e.surface_c(shells[-1], half_m, air)
    after = e.step(shells, surface)
    gained = e.mean_c((*after, 0.0)) - e.mean_c((*shells, 0.0))
    flux = e.CONDUCTIVITY_W_M_K * (surface - shells[-1]) / half_m
    drying = 0.14 * (e.vapour_pa(surface) - 0.5 * e.vapour_pa(20)) / e.PSYCHROMETRIC_PA_K
    assert flux == pytest.approx(33.4 * (180 - surface - drying), rel=1e-6)
    into = flux * 3 / e.radius_m(1.5) * e.step_s(1.5) / (e.DENSITY_KG_M3 * e.HEAT_J_KG_K)
    assert gained == pytest.approx(into, rel=1e-9)


def test_a_wet_surface_alone_in_the_kitchens_air_takes_the_wet_bulb_temperature() -> None:
    # Hardly any conduction from the inside: FAO 56's equation 15, e_a = e(T_wet) − γ(T_dry − T_wet).
    wet = e.surface_c(20.0, 1e6, e.Air(10.0, 20.0, 1.0))
    assert e.vapour_pa(wet) - e.PSYCHROMETRIC_PA_K * (20 - wet) == pytest.approx(0.5 * e.vapour_pa(20), rel=1e-5)
    assert wet == pytest.approx(13.8, abs=0.1)


def test_twice_as_many_shells_change_the_rise_by_less_than_a_tenth_of_a_kelvin(monkeypatch: pytest.MonkeyPatch) -> None:
    rise = figures(0.75).rise_k
    monkeypatch.setattr(e, "SHELLS", 60)
    assert figures(0.75).rise_k == pytest.approx(rise, abs=0.1)


def test_every_corner_of_the_sliders_comes_out_climbs_and_cools_again() -> None:
    for mass_kg in (0.2, 5.0):
        for oven_c in (120.0, 240.0):
            for pull_c in (45.0, 65.0):
                roast = e.Roast(mass_kg, oven_c, pull_c)
                course = e.run(roast)
                shown = e.figures(roast, course)
                assert 0 < shown.rise_k < 20
                assert course.out < course.peak < len(course.frames) - 1
                assert course.frames[-1][0] < shown.peak_c - 1
                # Antoine's constants hold up to 100 °C.
                assert max(max(frame) for frame in course.frames) < 100
    assert figures(1.5, 120, 65).rise_k == pytest.approx(0.4, abs=0.05)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"mass_kg": 0.1}, "joint"),
        ({"mass_kg": 6}, "joint"),
        ({"oven_c": 100}, "oven"),
        ({"oven_c": 260}, "oven"),
        ({"pull_c": 40}, "middle"),
        ({"pull_c": 70}, "middle"),
        ({"mass_kg": math.nan}, "joint"),
    ],
)
def test_what_the_page_cannot_ask_is_refused(change: dict[str, float], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        e.Roast(**change)


def test_the_checks_hold() -> None:
    found = {r.key: r for r in results("roast")}
    assert list(found) == ["diffusivity", "ball", "evaporation", "cool_oven", "hot_oven", "loin"]
    for result in found.values():
        assert result.deviation <= result.tolerance, result.key
    assert found["diffusivity"].deviation == pytest.approx(0.08, abs=0.005)
    assert found["hot_oven"].deviation == pytest.approx(0.44, abs=0.01)
    assert found["loin"].deviation == pytest.approx(0.20, abs=0.01)
    assert found["ball"].expected == pytest.approx(27.0, abs=0.05)
