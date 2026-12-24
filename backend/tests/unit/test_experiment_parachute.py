"""Falling twice, braking twice against the physics its page states: every figure of the prose is asserted here."""

from __future__ import annotations

import itertools
import math
from dataclasses import asdict, replace

import pytest

from staunlabor.domain.checks import parachute as checks
from staunlabor.domain.experiments import parachute_jump as engine

pytestmark = pytest.mark.unit

KMH = 3.6
PAGE = engine.Jump()
MOMENTS, F = engine.fall(PAGE)
STRATOS = engine.fall(engine.STRATOS)[1]

#: Read in the sources, stated in the prose.
#: K. Gladh and others, Aerosp. Med. Hum. Perform. 88 (2017) 121, abstract: at the neck and at the gear, x-phase.
NECK_G, RIG_G = 3.16, 6.96
#: Wikipedia, "Red Bull Stratos": "After 04:16 minutes of free fall he deployed his parachute".
STRATOS_FREE_S = 4 * 60 + 16
#: Webster, NACA TN 1315, p. 13, for 28-foot nylon, and p. 12, the mean of the ranges at five heights.
WEBSTER_MEAN, WEBSTER_LOW, WEBSTER_HIGH = 0.750, 0.688, 0.814
#: Guerster and Walter: 377.1 m/s, Mach 1.25, 50.0 s into the flight.
STRATOS_TOP_M_S, STRATOS_MACH, STRATOS_TOP_S = 377.1, 1.25, 50.0


def _at(t_s: float) -> engine.Moment:
    return min(MOMENTS, key=lambda m: abs(m.t_s - t_s))


def _peak(inflate_s: float) -> float:
    return engine.fall(replace(PAGE, inflate_s=inflate_s))[1].peak_load


def test_the_page_starts_with_90_kg_from_4000_m_under_a_28_foot_canopy():
    assert (PAGE.height_m, PAGE.mass_kg, PAGE.area_m2, PAGE.opening_m, PAGE.inflate_s) == (4000, 90, 1, 1000, 3)
    assert PAGE.canopy_m == 8.5 == pytest.approx(28 * 0.3048, rel=0.005)
    assert engine.CANOPY_CD == WEBSTER_MEAN
    assert (f"{WEBSTER_LOW:.2f}", f"{WEBSTER_HIGH:.2f}") == ("0.69", "0.81")


def test_he_is_fastest_after_16_seconds_and_lands_at_21_km_h():
    assert (f"{F.top_m_s * KMH:.0f}", f"{F.top_s:.0f}", f"{F.top_height_m:.0f}") == ("208", "16", "3278")
    assert f"{F.landing_m_s * KMH:.0f}" == "21"


def test_he_falls_at_98_185_and_207_km_h_after_3_8_and_15_seconds():
    assert [f"{_at(t).speed_m_s * KMH:.0f}" for t in (3, 8, 15)] == ["98", "185", "207"]


def test_he_slows_down_before_the_canopy_opens_as_the_air_gets_denser():
    assert f"{F.opening_m_s * KMH:.0f}" == "186"
    after = [m.speed_m_s for m in MOMENTS if F.top_s + 0.1 < m.t_s <= F.free_s]
    assert after == sorted(after, reverse=True)


def test_a_heavier_jumper_falls_faster():
    assert f"{engine.fall(replace(PAGE, mass_kg=120))[1].top_m_s * KMH:.0f}" == "238"


def test_at_1000_m_the_balance_is_at_185_km_h_without_a_canopy_and_at_22_with_it():
    speeds = [engine.steady_m_s(PAGE, 1000, opened) for opened in (0, 1)]
    assert [f"{v * KMH:.0f}" for v in speeds] == ["185", "22"]
    assert [engine.load(PAGE, 1000, v, o) for v, o in zip(speeds, (0, 1), strict=True)] == pytest.approx([1, 1])


def test_twice_the_speed_gives_four_times_the_push():
    assert engine.load(PAGE, 1000, 60, 0) == pytest.approx(4 * engine.load(PAGE, 1000, 30, 0))


def test_four_times_the_area_halves_the_steady_speed_and_air_four_times_as_thin_doubles_it():
    wide, narrow = replace(PAGE, area_m2=1.2), replace(PAGE, area_m2=0.3)
    assert engine.steady_m_s(narrow, 0, 0) == pytest.approx(2 * engine.steady_m_s(wide, 0, 0))
    low, high = (engine.air(z)[0] for z in (0, 8000))
    ratio = engine.steady_m_s(PAGE, 8000, 0) / engine.steady_m_s(PAGE, 0, 0)
    assert ratio == pytest.approx(math.sqrt(low / high), rel=0.002)


def test_the_open_canopy_brakes_71_times_as_hard_as_the_jumper():
    canopy = 0.75 * math.pi * 8.5**2 / 4
    assert f"{canopy / 0.6:.0f}" == "71" and f"{canopy + 0.6:.1f}" == "43.2"
    ratio = engine.load(PAGE, 1000, 6, 1) / engine.load(PAGE, 1000, 6, 0)
    assert ratio == pytest.approx(1 + canopy / 0.6)


def test_the_pull_grows_as_the_canopy_opens_faster():
    assert [f"{_peak(s):.1f}" for s in (3, 6)] == ["4.3", "3.0"]
    assert f"{_peak(0):.0f}" == "73" and f"{_peak(0):.1f}" == "72.9"


def test_the_measured_pulls_are_of_the_models_order():
    assert (f"{NECK_G:.1f}", f"{RIG_G:.1f}") == ("3.2", "7.0")
    assert NECK_G < F.peak_load < RIG_G


def test_a_steady_fall_pushes_with_the_weight_twice_in_a_jump():
    assert _at(F.free_s - 5).load == pytest.approx(1, abs=0.02)
    assert _at(F.free_s + 20).load == pytest.approx(1, abs=0.02)


def test_the_air_is_the_standard_atmospheres():
    assert f"{engine.air(0)[0]:.3f}" == "1.225" and f"{1000 * engine.air(39_000)[0]:.1f}" == "4.6"
    assert f"{engine.air(0)[0] / engine.air(39_000)[0]:.0f}" == "265"
    assert engine.air(0)[1] == pytest.approx(340.294, abs=0.001)
    for below, above in zip(engine.LAYERS, engine.LAYERS[1:], strict=False):
        # Each layer ends at the next one's foot, in geopotential metres.
        z = engine.EARTH_M * above[0] / (engine.EARTH_M - above[0])
        density = engine.air(z - 0.001)[0]
        assert density == pytest.approx(above[1] / (engine.GAS_J_KG_K * above[2]), rel=1e-5), below


def test_the_gas_constant_is_287():
    assert f"{engine.GAS_J_KG_K:.0f}" == "287"


def test_the_bodys_drag_rises_near_the_speed_of_sound_and_stays_where_nothing_was_measured():
    assert engine.body_drag(0.3) == engine.body_drag(0.6) == 0.60
    assert engine.body_drag(1.1) == pytest.approx(0.7375) == pytest.approx(engine.body_drag(1.1 + 1e-9))
    assert engine.body_drag(1.25) == engine.body_drag(3.0) == pytest.approx(0.6895)


def test_from_39_km_the_model_comes_close_to_baumgartner_with_the_area_halfway():
    assert f"{STRATOS.top_m_s * KMH:.0f}" == "1365" and f"{STRATOS_TOP_M_S * KMH:.0f}" == "1358"
    assert STRATOS.top_mach == pytest.approx(STRATOS_MACH, abs=0.02)
    assert STRATOS.top_s == pytest.approx(STRATOS_TOP_S, abs=2)
    flat, head = (engine.fall(replace(engine.STRATOS, area_m2=a))[1].top_m_s for a in (1.19, 0.525))
    assert (f"{flat * KMH:.0f}", f"{head * KMH:.0f}") == ("1265", "1509")
    assert (f"{flat:.0f}", f"{head:.0f}") == ("351", "419")


def test_but_its_free_fall_is_38_seconds_shorter_than_his():
    assert f"{STRATOS.free_s:.0f}" == f"{3 * 60 + 38}"
    assert STRATOS_FREE_S - STRATOS.free_s == pytest.approx(38, abs=0.5)


def test_even_flat_all_the_way_the_model_falls_shorter_than_he_did():
    flat = engine.fall(replace(engine.STRATOS, area_m2=1.19))[1].free_s
    assert f"{flat:.0f}" == f"{4 * 60 + 11}" and flat < STRATOS_FREE_S


def test_every_check_holds_and_the_two_older_jumps_are_off_by_6_and_7_percent():
    off = {c.key: abs(c.measured() / c.expected() - 1) for c in checks.CASES}
    assert all(off[c.key] <= c.tolerance for c in checks.CASES), off
    assert (f"{100 * off['starnes']:.0f}", f"{100 * off['boynton']:.0f}") == ("6", "7")
    assert [f"{c.setting['height_m'] / 1000:.1f}" for c in checks.CASES[1:3]] == ["12.8", "9.6"]
    values = {c.key: c.expected() for c in checks.CASES}
    assert f"{values['boynton']:.0f}" == "126" and f"{values['closed']:.1f}" == "48.3"
    assert f"{values['landing']:.2f}" == "5.78" and f"{values['at_once']:.1f}" == "71.9"


def test_the_check_settings_are_worded_as_they_are():
    said = {c.key: c.setting for c in checks.CASES}
    assert f"{said['stratos']['area_m2']:.2f}" == "0.86"
    assert (f"{said['boynton']['mass_kg']:.0f}", f"{said['boynton']['area_m2']:.2f}") == ("109", "0.69")
    assert (f"{said['starnes']['mass_kg']:.0f}", f"{said['starnes']['area_m2']:.2f}") == ("130", "0.77")
    assert f"{said['starnes']['opening_m']:.0f}" == "640"


def test_starnes_lost_less_height_in_his_first_seconds_than_the_model():
    starnes = next(c for c in checks.CASES if c.key == "starnes")
    jump = engine.Jump(**{k: float(v) for k, v in starnes.setting.items()})
    ten = min(engine.fall(jump)[0], key=lambda m: abs(m.t_s - 9.9))
    # His table: 31,400 feet at 0, 30,780 at 9.9 s.
    assert jump.height_m - ten.height_m > 2 * (31_400 - 30_780) * 0.3048


def test_the_air_gets_3_percent_denser_in_the_first_300_metres_of_the_short_jump():
    assert f"{100 * (engine.air(700)[0] / engine.air(1000)[0] - 1):.0f}" == "3"


def test_a_jump_that_opens_where_it_starts_never_falls_free():
    figures = engine.fall(engine.Jump(height_m=1000, opening_m=1000))[1]
    assert figures.free_s == 0 and figures.opening_m_s == 0
    assert figures.landing_m_s == pytest.approx(F.landing_m_s, rel=1e-6)


def test_opened_very_low_he_arrives_before_the_canopy_has_braked_him():
    low = engine.Jump(height_m=4000, mass_kg=150, area_m2=0.3, opening_m=300, inflate_s=6, canopy_m=5)
    assert engine.fall(low)[1].landing_m_s > 1.1 * engine.steady_m_s(low, 0, 1)


def test_the_moments_run_from_the_start_to_the_ground():
    assert (MOMENTS[0].t_s, MOMENTS[0].height_m) == (0, 4000)
    assert MOMENTS[-1].height_m == 0 and MOMENTS[-1].t_s == F.total_s
    assert all(a.t_s <= b.t_s and a.height_m >= b.height_m for a, b in itertools.pairwise(MOMENTS))


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"height_m": 999}, "1000 to 40000"),
        ({"mass_kg": 201}, "40 to 200 kg"),
        ({"area_m2": math.nan}, "0.3 to 1.5"),
        ({"opening_m": 299}, "300 to 8000"),
        ({"inflate_s": -0.1}, "0 to 6 seconds"),
        ({"canopy_m": 13}, "5 to 12 m"),
        ({"height_m": 1500, "opening_m": 1600}, "below the start"),
    ],
)
def test_it_refuses_what_it_cannot_mean(change: dict[str, float], says: str):
    with pytest.raises(ValueError, match=says):
        engine.Jump(**{**asdict(PAGE), **change})
