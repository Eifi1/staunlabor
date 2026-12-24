"""The tone of two black holes: the engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: GW150914 at 35,
62, 150 and 323 Hz, its masses at the source and as they arrive, what was
measured and what the model gives beside it, the neutron stars' two and three
quarter minutes, the pairs that sound alike; the closed forms against the
equation of motion stepped by hand; the refusals; and the checks.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import chirp_figures
from staunlabor.domain.experiments import gravitational_chirp as engine

pytestmark = pytest.mark.unit

FIRST = engine.PAIRS["gw150914"]
LIGHT = engine.PAIRS["gw151226"]
STARS = engine.PAIRS["gw170817"]

#: What was measured, from the sources: GW150914's strain at its strongest and
#: the energy it radiated in suns (Phys. Rev. Lett. 116, 061102).
MEASURED_STRAIN = 1.0e-21
MEASURED_ENERGY = 3.0
#: The same paper: from 35 to 150 Hz "over 0.2 s".
MEASURED_RISE_S = 0.2


def at(hz: float, pair: tuple[float, float, float] = FIRST) -> engine.ChirpFigures:
    return chirp_figures(engine.Setup(*pair, hz))


def test_the_page_starts_with_gw150914_at_35_hz():
    start = engine.Setup()
    assert (start.mass_1_sun, start.mass_2_sun, start.distance_mly) == FIRST and start.hz == 35.0
    f = chirp_figures(start)
    assert f"{f.chirp_mass_sun:.1f}" == "30.6"
    assert f"{f.separation_km:.0f}" == "919" and f"{f.contact_km:.0f}" == "209"
    assert f"{f.left_s:.2f}" == "0.16" and f"{f.waves_left:.0f}" == "9"
    assert f"{f.speed_share:.2f}" == "0.34" and f"{f.change_am:.1f}" == "3.7"
    assert not f.rough


def test_the_masses_arrive_a_tenth_heavier_than_they_are():
    # 36 and 29 suns at z = 0.09; 410 Mpc are 1337 million light-years.
    assert f"{36 * 1.09:.1f}" == "39.2" and f"{29 * 1.09:.1f}" == "31.6"
    assert f"{13.7 * 1.09:.1f}" == "14.9" and f"{7.7 * 1.09:.1f}" == "8.4"
    assert f"{1.46 * 1.01:.2f}" == "1.47" and f"{1.27 * 1.01:.2f}" == "1.28"
    mpc = 3.0856775814913673e22 / engine.MLY_M
    assert round(410 * mpc) == 1337 and round(450 * mpc) == 1468 and round(40 * mpc) == 130


def test_distances_times_and_energy_come_out_a_tenth_larger_than_at_the_source():
    for hz in (35.0, 150.0):
        here = at(hz, (36 * 1.09, 29 * 1.09, 1337.0))
        source = at(hz * 1.09, (36.0, 29.0, 1337.0))
        for name in ("separation_km", "left_s", "radiated_sun"):
            assert getattr(here, name) / getattr(source, name) == pytest.approx(1.09, rel=1e-6)


def test_from_35_to_150_hz_it_takes_0_16_s_and_eight_waves():
    a, b = at(35.0), at(150.0)
    assert f"{a.left_s - b.left_s:.2f}" == "0.16"
    assert round(a.left_s - b.left_s, 1) == MEASURED_RISE_S
    assert f"{a.waves_left - b.waves_left:.1f}" == "8.4"
    assert f"{b.separation_km:.0f}" == "348" and b.rough
    # The tone rises 4.3-fold, the strength 2.6-fold.
    assert f"{150 / 35:.1f}" == "4.3" and f"{b.strain / a.strain:.1f}" == "2.6"


def test_the_strongest_wave_is_2_5e_21_here_and_1_0e_21_was_measured():
    b = at(150.0)
    assert f"{b.strain:.1e}" == "2.5e-21" and f"{b.change_am:.1f}" == "9.8"
    assert 2 < b.strain / MEASURED_STRAIN < 3
    measured_am = MEASURED_STRAIN * engine.ARM_M / engine.AM
    assert measured_am == pytest.approx(4.0)
    # A proton is some 400 times wider than the two arms then differed.
    assert round(engine.PROTON_AM / measured_am) == 420
    assert pytest.approx(2 * 0.84075 * 1000) == engine.PROTON_AM


def test_the_last_stable_orbit_is_at_62_hz_35_ms_before_the_end():
    f = at(35.0)
    assert f"{f.last_stable_hz:.0f}" == "62"
    assert f"{engine.last_stable_hz(1.0) / 1000:.1f}" == "4.4"
    last = at(f.last_stable_hz)
    assert f"{last.separation_km:.0f}" == "627" and f"{1000 * last.left_s:.0f}" == "35"
    assert f"{last.waves_left:.1f}" == "3.3" and f"{100 * last.speed_share:.0f}" == "41"
    assert last.separation_km == pytest.approx(3 * f.contact_km, rel=1e-9)


def test_they_touch_at_323_hz_161_turns_a_second_at_71_percent_of_light_s_speed():
    end = at(at(35.0).end_hz)
    assert f"{end.end_hz:.0f}" == "323" and f"{end.end_hz / 2:.0f}" == "161"
    assert f"{100 * end.speed_share:.0f}" == "71"
    assert end.left_s == 0.0 and end.waves_left == 0.0
    assert end.separation_km == pytest.approx(end.contact_km, rel=1e-12)
    assert f"{end.slow:.0f}" == "54"


def test_the_energy_radiated_is_2_6_suns_at_150_hz():
    b = at(150.0)
    assert f"{b.radiated_sun:.1f}" == "2.6" and abs(b.radiated_sun - MEASURED_ENERGY) < 0.5
    # LIGO's own estimate, 35 and 35 suns at 350 km: about 3.
    assert round(35 * 35 * engine.SUN_KM / 700) == 3


def test_the_neutron_stars_sing_for_163_s_from_20_hz_with_5200_waves():
    f = at(20.0, STARS)
    assert f"{f.left_s:.0f}" == "163" and 5200 < f.waves_left < 5250
    assert f"{f.end_hz:.0f}" == "2150" and f.contact_km == 20.0
    assert f"{at(20.0).left_s:.2f}" == "0.73" and round(at(20.0).waves_left) == 23
    assert f"{at(20.0, LIGHT).left_s:.0f}" == "5" and f"{at(20.0, LIGHT).end_hz:.0f}" == "981"
    # From the third second before the end the sound begins at 90 Hz.
    assert f"{f.sound_hz:.0f}" == "90"


def test_two_pairs_of_one_chirp_mass_rise_alike_and_end_apart():
    chirp = engine.chirp_mass_sun(*FIRST[:2])
    other = engine.chirp_mass_sun(60.0, 21.65)
    assert other == pytest.approx(chirp, rel=1e-4)
    a, b = at(35.0), at(35.0, (60.0, 21.65, FIRST[2]))
    rise = lambda pair: at(35.0, pair).left_s - at(60.0, pair).left_s  # noqa: E731
    assert rise(FIRST) == pytest.approx(rise((60.0, 21.65, FIRST[2])), rel=1e-3)
    assert a.strain == pytest.approx(b.strain, rel=1e-3)
    assert f"{b.end_hz:.0f}" == "280" and f"{a.end_hz:.0f}" == "323"


def test_the_straight_line_tells_the_chirp_mass_from_two_tones():
    """``f^(−8/3)`` falls evenly: from two tones and the time between them the mass comes out."""
    a, b = at(35.0), at(60.0)
    slope = (35.0 ** (-8 / 3) - 60.0 ** (-8 / 3)) / (a.left_s - b.left_s)
    chirp = (slope * 5 / (8 * math.pi) ** (8 / 3)) ** 0.6 / engine.SUN_S
    assert chirp == pytest.approx(a.chirp_mass_sun, rel=1e-9)
    middle = at(engine.hz_from_end(*FIRST[:2], (a.left_s + b.left_s) / 2))
    assert middle.left_s == pytest.approx((a.left_s + b.left_s) / 2, rel=1e-9)
    # Twice the tone, a sixth of the time left (two points to their meeting).
    assert engine.time_to_zero_s(30.0, 35.0) / engine.time_to_zero_s(30.0, 70.0) == pytest.approx(2 ** (8 / 3))
    assert f"{2 ** (8 / 3):.1f}" == "6.3"


def test_the_trick_s_three_lines_take_0_26_0_13_and_0_08_s_from_35_to_60_hz():
    took = [engine.time_to_zero_s(m, 35.0) - engine.time_to_zero_s(m, 60.0) for m in (20.0, 30.6, 40.0)]
    assert [f"{t:.2f}" for t in took] == ["0.26", "0.13", "0.08"]


def test_the_neutron_stars_are_slowed_358_times_and_a_chirp_mass_26_times_smaller():
    f = at(20.0, STARS)
    assert f"{f.chirp_mass_sun:.2f}" == "1.19" and f"{f.slow:.0f}" == "358"
    assert round(at(35.0).chirp_mass_sun / 1.1977) == 26


def test_the_derived_check_s_steps_are_its_figures():
    f = at(150.0, (35.0, 35.0, 1337.0))
    assert f"{f.separation_km:.0f}" == "347" and f"{math.pi * 150:.0f}" == "471"
    assert f"{f.strain:.1e}" == "2.4e-21"


def test_the_closed_forms_are_the_orbit_s_own_loss_stepped():
    """``dr/dt = −(64/5)·G³·m₁m₂(m₁ + m₂)/(c⁵·r³)`` by the midpoint rule from 35 Hz on:
    after half the time the tone and the waves are the closed forms'."""
    m1, m2, _ = FIRST
    gm = engine.G * engine.SUN_KG
    pull = 64 / 5 * gm**3 * m1 * m2 * (m1 + m2) / engine.C**5
    r = engine.separation_km(m1 + m2, 35.0) * 1000
    turn = lambda x: math.sqrt(gm * (m1 + m2) / x**3)  # noqa: E731
    left, steps = at(35.0).left_s, 20_000
    dt, waves = left / 2 / steps, 0.0
    for _ in range(steps):
        half = r - pull / r**3 * dt / 2
        waves += turn(half) / math.pi * dt
        r -= pull / half**3 * dt
    hz = engine.hz_from_end(m1, m2, left / 2)
    assert turn(r) / math.pi == pytest.approx(hz, rel=1e-7)
    assert at(35.0).waves_left - at(hz).waves_left == pytest.approx(waves, rel=1e-7)


def test_the_radiated_energy_is_the_power_of_the_quadrupole_formula():
    """``P = (32/5)·G/c⁵·μ²·r⁴·ω⁶`` (LIGO's paper, eq. A4) times a short while."""
    m1, m2, _ = FIRST
    a, b = at(50.0), at(50.01)
    mu, r = m1 * m2 / (m1 + m2) * engine.SUN_KG, a.separation_km * 1000
    power = 32 / 5 * engine.G / engine.C**5 * mu**2 * r**4 * (math.pi * 50) ** 6
    gained = (b.radiated_sun - a.radiated_sun) * engine.SUN_KG * engine.C**2
    assert gained / (a.left_s - b.left_s) == pytest.approx(power, rel=1e-3)


def test_kepler_s_law_turned_round_gives_the_tone_back():
    for hz in (20.0, 62.0, 300.0):
        assert engine.wave_hz(70.8, engine.separation_km(70.8, hz)) == pytest.approx(hz, rel=1e-12)


def test_the_run_lasts_ten_seconds_drawn_or_from_20_hz():
    for m1, m2 in ((39.2, 31.6), (14.9, 8.4), (1.47, 1.28), (100.0, 1.0)):
        f = at(20.0, (m1, m2, 1337.0))
        begins = at(f.run_hz, (m1, m2, 1337.0))
        assert begins.left_s * f.slow == pytest.approx(engine.RUN_S, rel=1e-9)
    heavy = at(20.0, (100.0, 100.0, 1337.0))
    assert heavy.run_hz == heavy.sound_hz == engine.LOWEST_HZ
    assert f"{heavy.last_stable_hz:.0f}" == "22" and f"{heavy.end_hz:.0f}" == "114"


def test_up_to_three_suns_a_body_is_a_neutron_star_of_10_km():
    assert engine.radius_km(3.0) == 10.0 and engine.radius_km(1.0) == 10.0
    assert engine.radius_km(3.01) == pytest.approx(2 * engine.SUN_KM * 3.01)
    assert f"{2 * engine.SUN_KM:.2f}" == "2.95"
    # Two light ones touch before the last stable orbit is reached: never rough.
    ends = at(engine.end_hz(1.0, 1.0), (1.0, 1.0, 130.0))
    assert not ends.rough


def test_the_engine_refuses_what_the_page_cannot_ask():
    for mass in (0.9, 101.0, math.nan):
        with pytest.raises(ValueError, match="1 to 100 suns"):
            engine.Setup(mass_1_sun=mass)
        with pytest.raises(ValueError, match="1 to 100 suns"):
            engine.Setup(mass_2_sun=mass)
    for distance in (49.0, 5001.0, math.inf):
        with pytest.raises(ValueError, match="50 to 5000 million"):
            engine.Setup(distance_mly=distance)
    for hz in (19.9, 324.0, math.nan):
        with pytest.raises(ValueError, match="at which the bodies touch"):
            engine.Setup(hz=hz)


def test_the_six_checks_hold_and_their_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("chirp")}
    assert list(found) == ["catalogue", "apart", "cycles", "hundred", "laps", "arms"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found.values()] == [False] * 5 + [True]
    assert f"{found['catalogue'].measured:.1f}" == "28.7"
    assert f"{found['apart'].measured:.0f}" == "347"
    assert f"{found['cycles'].measured:.1f}" == "8.4"
    assert f"{found['hundred'].measured:.1f}" == "99.9"
    assert f"{found['hundred'].setting['mass_1_sun']:.3f}" == "1.376"
    assert f"{found['laps'].measured:.0f}" == "1833"
    assert found["laps"].expected == 1836.0
    assert f"{found['arms'].expected:.1f}" == "9.7"
