"""The trembling star's engine against the physics its page states.

Every figure in the page's sentences is asserted here: 51 Pegasi's 56 m/s, its small
circle and the green line's 0.000097 nm; the sun's 12.5 m/s for Jupiter and 9 cm/s for the
earth; HD 80606's jerk within 1.8 days; the least mass; the nights it takes, 53 for a
Jupiter and 488 for an earth; the thirty nights folded on 3, 4 and 4.23 days; what the
search finds and where it misses; that noise alone is called a planet no more often than
said; the year of 1.31 days that looks like 4.23; the refusals; and the checks.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import radial_velocity as engine
from staunlabor.domain.experiments import wobble_figures

pytestmark = pytest.mark.unit

ELODIE, HARPS, ESPRESSO = (engine.INSTRUMENTS[name] for name in ("elodie", "harps", "espresso"))
PEGASI = engine.world("pegasi")
JUPITER = engine.world("jupiter")
EARTH = engine.world("earth")
LONG = engine.world("hd80606")
EARTH_RADIUS_KM = 6371
SUN_RADIUS_KM = 695_700


def _folded(p: engine.Pair, nights: int, trial: float) -> engine.Wave:
    return engine.fit(engine.readings(p, nights), trial, p.error_m_s)


def _found(p: engine.Pair, nights: int) -> tuple[engine.Wave, float]:
    wave = engine.search(engine.readings(p, nights), engine.gap_nights(p), p.error_m_s)
    return wave, engine.chance(wave.strength, nights)


def test_51_pegasi_comes_and_goes_at_56_m_s_every_4_23_days():
    f = wobble_figures(PEGASI)
    assert round(f.speed_m_s) == 56 and f"{PEGASI.period_days:.2f}" == "4.23"
    assert round(f.speed_m_s * 3.6) == 201
    # The green line at 518 nm: 0.000097 nm, about a thousandth of an atom's tenth of a nanometre.
    assert round(engine.LINES_NM[engine.GREEN]) == 518
    assert f"{f.shift_pm / 1000:.6f}" == "0.000097"
    assert 0.1 / (f.shift_pm / 1000) == pytest.approx(1000, rel=0.05)
    assert f.speed_m_s / ELODIE > 4


def test_its_own_circle_is_smaller_than_the_earth_and_mass_times_distance_is_even():
    f = wobble_figures(PEGASI)
    ratio = PEGASI.star_mass / (PEGASI.mass * engine.JUPITER_SUNS)
    assert round(ratio, -1) == 1840
    assert round(f.star_path_km, -1) == 4260 < EARTH_RADIUS_KM
    away_km = f.distance_au * engine.AU_M / 1000
    assert f"{away_km / 1e6:.1f}" == "7.8"
    assert (away_km - f.star_path_km) / f.star_path_km == pytest.approx(ratio)
    # The star's speed on its circle, untilted, against the planet's.
    whole = f.speed_m_s / math.sin(math.radians(PEGASI.incline_deg))
    assert 1000 * f.planet_km_s / whole == pytest.approx(ratio)
    assert math.tau * f.star_path_km * 1000 / (PEGASI.period_days * engine.DAY_S) == pytest.approx(whole)


def test_jupiter_leads_the_sun_wider_than_the_sun_itself_and_the_earth_hardly_moves_it():
    jupiter, earth = wobble_figures(JUPITER), wobble_figures(EARTH)
    assert f"{jupiter.speed_m_s:.1f}" == "12.5" and jupiter.speed_m_s < ELODIE
    assert round(jupiter.star_path_km, -3) == 742_000 > SUN_RADIUS_KM
    assert round(100 * earth.speed_m_s) == 9 and round(earth.star_path_km) == 449
    assert f"{JUPITER.mass / PEGASI.mass:.1f}" == "1.6"
    assert JUPITER.period_days / PEGASI.period_days == pytest.approx(1000, rel=0.03)
    assert JUPITER.mass / EARTH.mass == pytest.approx(300, rel=0.07)


def test_twice_the_mass_trembles_twice_as_fast_and_a_shorter_year_faster():
    twice = engine.semi_amplitude(replace(EARTH, mass=2 * EARTH.mass))
    assert twice / engine.semi_amplitude(EARTH) == pytest.approx(2, rel=1e-4)
    speeds = [engine.semi_amplitude(replace(JUPITER, period_days=d)) for d in (4.0, 40.0, 400.0)]
    assert speeds == sorted(speeds, reverse=True)
    assert speeds[0] / speeds[1] == pytest.approx(10 ** (1 / 3))


def test_seen_from_above_nothing_gives_the_planet_away():
    above = replace(PEGASI, incline_deg=0.0)
    f = wobble_figures(above)
    assert f.speed_m_s == 0 and f.shift_pm == 0 and f.least_mass == 0
    assert (f.needed, f.wait_years) == (None, None)
    assert all(engine.velocity(above, day) == 0 for day in (0.0, 1.0, 2.0))
    edge = [engine.semi_amplitude(replace(PEGASI, incline_deg=i)) for i in (10.0, 45.0, 90.0)]
    assert edge == sorted(edge)


def test_the_speed_is_what_the_star_s_way_grows_by():
    # Along the line of sight, by differences of the place: another way to the same speed.
    for p in (PEGASI, LONG, replace(JUPITER, omega_deg=70.0)):
        own_m = 1000 * wobble_figures(p).star_path_km * math.sin(math.radians(p.incline_deg))
        for share in (0.003, 0.1, 0.45, 0.8):
            day, h = share * p.period_days, 1e-6 * p.period_days
            gone = engine.place(p, day + h)[1] - engine.place(p, day - h)[1]
            assert engine.velocity(p, day) == pytest.approx(gone * own_m / (2 * h * engine.DAY_S), rel=1e-4, abs=1e-3)


def test_on_a_circle_the_speed_is_a_simple_wave():
    for k in range(12):
        day = k / 12 * PEGASI.period_days
        assert engine.velocity(PEGASI, day) == pytest.approx(
            engine.semi_amplitude(PEGASI) * math.cos(math.tau * k / 12)
        )


def test_hd_80606_turns_from_243_to_693_m_s_within_1_8_of_its_111_days():
    steps = [(k / 1000, engine.velocity(LONG, k / 1000)) for k in range(-55_000, 55_001)]
    back, forth = min(steps, key=lambda x: x[1]), max(steps, key=lambda x: x[1])
    assert (round(back[1]), round(forth[1])) == (-243, 693)
    assert f"{forth[0] - back[0]:.1f}" == "1.8"
    assert math.floor(LONG.period_days) == 111 and f"{LONG.eccentricity:.2f}" == "0.93"
    assert forth[1] - back[1] == pytest.approx(2 * engine.semi_amplitude(LONG), rel=1e-4)
    # What the last part of K does here, and that the star is calm for long afterwards.
    assert f"{1 / math.sqrt(1 - LONG.eccentricity**2):.1f}" == "2.8"
    calm = [abs(v) for day, v in steps if abs(day) > 10]
    assert max(calm) < forth[1] / 4


def test_the_speeds_give_a_least_mass_only():
    assert f"{wobble_figures(PEGASI).least_mass:.2f}" == "0.47"
    assert f"{0.4659 / math.sin(math.radians(49.8)):.2f}" == "0.61"
    speed = engine.semi_amplitude(PEGASI)
    assert engine.least_mass(1.07, speed, PEGASI.period_days) == pytest.approx(
        wobble_figures(PEGASI).least_mass, rel=1e-3
    )


def test_a_few_nights_do_for_51_pegasi_53_readings_for_jupiter_and_488_for_an_earth():
    assert wobble_figures(PEGASI).needed == 6
    jupiter = wobble_figures(JUPITER)
    assert jupiter.needed == 53 and round(jupiter.wait_years) == 31
    for error in (ELODIE, HARPS):
        assert wobble_figures(engine.world("earth", error)).needed is None, "not with 600 readings"
    earth = wobble_figures(engine.world("earth", ESPRESSO))
    assert earth.needed == 488 and round(earth.wait_years) == 24


def test_about_twenty_readings_fall_on_a_long_year():
    assert engine.gap_nights(PEGASI) == 1
    for p in (LONG, EARTH, JUPITER):
        assert 18 < p.period_days / engine.gap_nights(p) < 21


def test_thirty_nights_folded_on_3_4_and_4_23_days():
    spreads = [_folded(PEGASI, 30, trial).spread for trial in (3.0, 4.0, 4.23)]
    assert [f"{s:.1f}" for s in spreads[:2]] == ["3.1", "2.2"] and f"{spreads[2]:.2f}" == "0.89"
    heights = [_folded(PEGASI, 30, trial).height for trial in (3.0, 4.0, 4.23)]
    assert heights[0] < 2 < 30 < heights[1] < heights[2] == pytest.approx(52, abs=0.5)
    assert engine.chance(_folded(PEGASI, 30, 3.0).strength, 30) == 1


def test_the_search_finds_51_pegasi_jupiter_and_with_500_calm_nights_an_earth():
    wave, by_noise = _found(PEGASI, 30)
    assert wave.period_days == pytest.approx(4.23, abs=0.03) and by_noise < 1e-40
    assert engine.least_mass(PEGASI.star_mass, wave.height, wave.period_days) == pytest.approx(0.47, rel=0.1)
    assert _found(JUPITER, 30)[1] > engine.FALSE_ALARM > _found(JUPITER, 60)[1], "thirty are too few for ELODIE"
    wave, by_noise = _found(engine.world("jupiter", HARPS), 30)
    assert wave.period_days == pytest.approx(JUPITER.period_days, rel=0.01) and by_noise < engine.FALSE_ALARM
    wave, by_noise = _found(engine.world("earth", ESPRESSO), 500)
    assert wave.period_days == pytest.approx(365.256, rel=0.01) and by_noise < engine.FALSE_ALARM
    assert _found(EARTH, 600)[1] > engine.FALSE_ALARM, "1995's instrument never finds an earth"


def test_the_search_misses_the_long_drawn_path():
    wave, by_noise = _found(LONG, 60)
    assert by_noise < engine.FALSE_ALARM and wave.spread > 1.5, "order, but no wave"
    assert round(wave.period_days) == 116
    assert _folded(LONG, 60, LONG.period_days).spread > 1.5, "nor on its own year"


def test_the_search_tries_153_years_for_thirty_nights_and_counts_them_all():
    tried: list[float] = []
    real = engine.fit
    with pytest.MonkeyPatch.context() as patch:
        patch.setattr(engine, "fit", lambda read, days, error: tried.append(days) or real(read, days, error))
        engine.search(engine.readings(PEGASI, 30), 1, ELODIE)
    # The best one is worked out once more at the end.
    assert len(tried) - 1 == 153
    assert engine.chance(10.0, 30) == pytest.approx(153 * math.exp(-10))
    assert min(tried) >= 2 - 1e-9 and max(tried) <= 29 + 1e-9


def test_noise_alone_brings_a_wave_no_more_often_than_said():
    quiet = replace(PEGASI, incline_deg=0.0)
    chances = []
    for seed in range(200):
        wave = engine.search(engine.readings(quiet, 20, seed), 1, ELODIE)
        chances.append(engine.chance(wave.strength, 20))
    for level in (0.05, 0.2, 0.5):
        assert sum(c <= level for c in chances) / len(chances) <= level
    # At one trial year the strength exceeds z₀ about e^{−z₀} of the time.
    strengths = [engine.fit(engine.readings(quiet, 60, seed), 7.3, ELODIE).strength for seed in range(1000)]
    assert sum(z > 1 for z in strengths) / 1000 == pytest.approx(math.exp(-1), abs=0.05)


def test_the_readings_err_by_what_the_instrument_errs():
    quiet = replace(PEGASI, incline_deg=0.0)
    errors = [v for _, v in engine.readings(quiet, 600)]
    assert sum(errors) / 600 == pytest.approx(0, abs=1.6)
    assert math.sqrt(sum(v * v for v in errors) / 600) == pytest.approx(ELODIE, rel=0.08)
    assert engine.readings(PEGASI, 30)[:10] == engine.readings(PEGASI, 10), "always the same nights"


def test_the_wave_is_the_nearest_one():
    read = engine.readings(PEGASI, 30)
    best = engine.fit(read, 4.23, ELODIE)

    def off(middle: float, cosine: float, sine: float) -> float:
        turns = [(math.tau * day / 4.23, v) for day, v in read]
        return sum((v - middle - cosine * math.cos(a) - sine * math.sin(a)) ** 2 for a, v in turns)

    least = off(best.middle, best.cosine, best.sine)
    assert math.sqrt(least / 27) / ELODIE == pytest.approx(best.spread)
    flat = sum(v for _, v in read) / 30
    assert (off(flat, 0, 0) - least) / (2 * ELODIE**2) == pytest.approx(best.strength)
    for step in ((1, 0, 0), (0, 1, 0), (0, 0, 1), (-1, 0, 0), (0, -1, 0), (0, 0, -1)):
        assert off(best.middle + step[0], best.cosine + step[1], best.sine + step[2]) > least


def test_one_reading_a_night_cannot_tell_4_23_days_from_1_31():
    short = 1 / (1 - 1 / PEGASI.period_days)
    assert f"{short:.2f}" == "1.31"
    assert _folded(PEGASI, 30, short).strength == pytest.approx(_folded(PEGASI, 30, PEGASI.period_days).strength)


def test_few_readings_or_readings_all_on_one_moment_give_a_flat_line():
    assert _folded(PEGASI, engine.LEAST_NIGHTS - 1, 4.23).height == 0
    assert engine.fit((), 4.23, ELODIE).middle == 0
    assert _folded(PEGASI, 30, 1.0).height == 0


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"star_mass": 0.04}, "a star has"),
        ({"star_mass": math.nan}, "a star has"),
        ({"mass": 21.0}, "a planet has"),
        ({"period_days": 2.0}, "a year lasts"),
        ({"eccentricity": 0.96}, "eccentricity"),
        ({"omega_deg": 361.0}, "nearest point"),
        ({"incline_deg": 91.0}, "tilted"),
        ({"error_m_s": 0.0}, "reading's error"),
    ],
)
def test_it_refuses_what_is_no_star_with_a_planet(change, message):
    with pytest.raises(ValueError, match=message):
        replace(PEGASI, **change)


def test_it_refuses_other_planets_too_many_nights_and_no_trial_year():
    with pytest.raises(ValueError, match="the planet is one of"):
        engine.world("vulcan")
    for nights in (-1, 601):
        with pytest.raises(ValueError, match="0 to 600 nights"):
            engine.readings(PEGASI, nights)
    for days in (0.0, math.nan):
        with pytest.raises(ValueError, match="longer than naught"):
            engine.fit((), days, ELODIE)


def test_the_checks_hold():
    checked = {r.key: r for r in results("wobble")}
    assert list(checked) == ["pegasi", "jupiter", "earth", "drawn", "least", "circle"]
    for key, r in checked.items():
        assert abs(r.measured / r.expected - 1) <= r.tolerance, key
    # The step's own figures: 55.77 m/s over 365,541 s, by 6.283 and 0.764.
    assert round(PEGASI.period_days * engine.DAY_S) == 365_541
    assert f"{math.sin(math.radians(49.8)):.3f}" == "0.764"
    assert round(checked["circle"].expected) == 4248
