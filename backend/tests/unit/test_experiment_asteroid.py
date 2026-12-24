"""A nudge, years ahead: the engine against what its page states.

Every figure in the prose is asserted here: DART's nudge and what it would do in ten years and in
thirty-two, the probe and the push that are enough, how late is late enough, the way past the
earth, the days in which a body pushed forwards is ahead, Didymos' own orbit, and what shatters.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import asteroid_ahead_km, asteroid_figures, asteroid_flyby
from staunlabor.domain.experiments import asteroid_deflection as e

PAGE = e.Nudge()

#: Cheng and others 2023: DART's velocity against Dimorphos, km/s, the pair's lap before and after, h, the
#: β for an assumed density, and the range β "is expected to fall" in; their ± on the push, mm/s.
DART_VECTOR = (3.57399, -4.64106, -1.85622)
LAP_AFTER_H = 11.372
OLD_BETA, OLD_DENSITY, BETA_RANGE = 3.61, 2400.0, (1.0, 6.0)
PUSH_ERROR = 0.10
#: Makadia and others 2026: the errors of density and β; the pair's change of speed round the sun, µm/s, how much
#: shorter that made its year, ms, and how well both are known.
DENSITY_ERROR, BETA_ERROR = 220.0, 0.3
SUN_PUSH_UM_S, SUN_PUSH_ERROR, YEAR_SHORTER_MS, YEAR_ERROR_MS = 11.7, 1.3, 150.0, 20.0
#: Didymos' orbit (Wikipedia): half its width and its nearest point to the sun, in earth's distances; and the sun's GM.
WIDE_AU, NEAREST_AU = 1.6442, 1.0131
AU_M, SUN_GM = 1.495978707e11, 1.32712440018e20
#: Park and Mazanek (NASA): "about 1 cm/s" for one earth radius, "for the order of a decade".
RULE_MM_S = 10.0
#: Park and Ross 1999, through Wikipedia: 0.035/t m/s, t in years.
SMALLEST_M_S = 0.035


def test_the_page_opens_with_dart_ten_years_ahead_and_that_is_too_late():
    f = asteroid_figures(PAGE)
    assert (PAGE.years, PAGE.probe_kg, PAGE.size_m, PAGE.beta) == (10, 579.4, 150, 2.1)
    assert f"{f.push_mm_s:.1f}" == "2.7" and f"{f.mass_kg:.1e}" == "2.7e+09"
    assert round(f.yearly_km, -1) == 260 and round(f.behind_km, -2) == 2600
    assert round(f.late_s) == 87 and not f.misses and not f.shatters
    assert math.ceil(f.enough_years) == 32
    assert f"{f.enough_mm_s:.1f}" == "8.6"


def test_thirty_two_years_are_enough_and_thirty_one_are_not():
    assert asteroid_figures(replace(PAGE, years=32)).misses
    assert not asteroid_figures(replace(PAGE, years=31)).misses
    heavier = asteroid_figures(replace(PAGE, probe_kg=1900))
    assert heavier.misses and not heavier.shatters


def test_the_mass_the_page_shows_as_enough_is_enough():
    """The tile rounds it up to two figures, as ``roundedUp`` does: to the nearest, 1800 kg would still be a hit."""
    assert math.ceil(asteroid_figures(PAGE).enough_kg / 100) * 100 == 1900
    assert not asteroid_figures(replace(PAGE, probe_kg=1800)).misses
    for years in range(1, 51):
        enough = asteroid_figures(replace(PAGE, years=years)).enough_kg
        step = 10 ** (math.floor(math.log10(enough)) - 1)
        shown = math.ceil(enough / step) * step
        if 100 <= shown <= 10_000:
            assert asteroid_figures(replace(PAGE, years=years, probe_kg=shown)).misses, years


def test_how_late_is_late_enough():
    f = asteroid_figures(PAGE)
    enough_s = f.late_s * f.needed_km / f.aside_km
    assert round(enough_s) == 274 and f"{enough_s / 60:.1f}" == "4.6"
    assert (
        round(f.needed_km) == 7871
        and round(f.needed_km, -2) == 7900
        and round(100 * (f.needed_km / e.EARTH_KM - 1)) == 24
    )
    assert f"{e.approach_km_s():.1f}" == "15.4"
    assert round(2 * e.EARTH_KM / e.EARTH_KM_S / 60) == 7
    # The lag and the way aside are nearly the same length.
    assert round(100 * f.aside_km / f.behind_km) == 97


def test_time_mass_and_size():
    f = asteroid_figures(PAGE)
    assert asteroid_figures(replace(PAGE, years=20)).behind_km == pytest.approx(2 * f.behind_km)
    assert asteroid_figures(replace(PAGE, probe_kg=2 * e.DART_KG)).behind_km == pytest.approx(2 * f.behind_km)
    big = asteroid_figures(replace(PAGE, size_m=300))
    assert f.push_mm_s / big.push_mm_s == pytest.approx(8)
    assert round(big.enough_years, -1) == 250


def test_the_newer_density_and_beta_give_the_measured_push_too():
    assert math.hypot(*DART_VECTOR) == pytest.approx(e.PROBE_KM_S, abs=5e-5)
    assert abs(asteroid_figures(PAGE).push_mm_s - e.MEASURED_MM_S) < PUSH_ERROR
    # A lighter Dimorphos needs less of a push for the same nudge: 3.6 of 2400 and 2.1 of 1540, within β's error.
    assert abs(OLD_BETA * e.DENSITY / OLD_DENSITY - e.BETA) < BETA_ERROR
    assert (e.DENSITY, DENSITY_ERROR, f"{OLD_BETA:.1f}") == (1540, 220, "3.6")
    assert BETA_RANGE == (1, 6)
    # β is over 2: more push from the thrown-out rock than from the probe, by the middle value only.
    assert e.BETA > 2 > e.BETA - BETA_ERROR


def test_dimorphos_is_braked_and_comes_round_sooner():
    assert f"{e.shorter_min(e.MEASURED_MM_S):.1f}" == "32.8"
    shorter_min = 60 * (e.PAIR_HOURS - LAP_AFTER_H)
    assert shorter_min == pytest.approx(33.0, abs=0.05)
    assert round((e.PAIR_HOURS % 1) * 60) == 55 and round((LAP_AFTER_H % 1) * 60) == 22
    pair_m_s = 2 * math.pi * e.PAIR_KM * 1000 / (e.PAIR_HOURS * 3600)
    assert round(100 * pair_m_s) == 18 and round(1000 * pair_m_s) == 177 and round(e.PAIR_HOURS * 60) == 715


def test_pushed_forwards_it_leads_for_74_days_and_then_falls_behind():
    push = asteroid_figures(PAGE).push_mm_s
    lead = [asteroid_ahead_km(push, day / 365.25) for day in range(366)]
    assert lead.index(max(lead)) == 42 and f"{max(lead):.1f}" == "6.6"
    assert min(day for day in range(1, 366) if lead[day] < 0) == 75
    assert asteroid_ahead_km(push, 1) == pytest.approx(-asteroid_figures(PAGE).yearly_km)
    # After whole laps the full way and the rule 3Δv·t are one.
    assert -asteroid_ahead_km(push, 7) == pytest.approx(3 * push / 1e6 * 7 * e.YEAR_S)


def test_an_oblong_orbit_met_at_its_nearest_point_to_the_sun_does_as_much_or_more():
    """Didymos' own orbit, met at its nearest point to the sun: 3a/GM·v·v' for the hit there and at the far end."""
    a, near, far = WIDE_AU * AU_M, NEAREST_AU * AU_M, (2 * WIDE_AU - NEAREST_AU) * AU_M
    v_near, v_far = (math.sqrt(SUN_GM * (2 / r - 1 / a)) for r in (near, far))
    assert 3 * a / SUN_GM * v_near * v_far == pytest.approx(3)
    assert f"{3 * a / SUN_GM * v_near**2:.1f}" == "6.7"
    # Hit and met at the far end it does less than on a circle.
    assert f"{3 * a / SUN_GM * v_far**2:.1f}" == "1.3"
    # And the pair's year, shorter by the measured change of speed, which came at about its nearest point.
    year_s = 2 * math.pi * math.sqrt(a**3 / SUN_GM)
    shorter_ms = 3 * a * v_near / SUN_GM * SUN_PUSH_UM_S / 1e6 * year_s * 1000
    assert f"{year_s / e.YEAR_S:.1f}" == "2.1"
    assert abs(shorter_ms - YEAR_SHORTER_MS) < YEAR_ERROR_MS and SUN_PUSH_ERROR == 1.3


def test_the_rules_of_thumb_of_others():
    """A centimetre a second ten years ahead moves by an earth radius in order of magnitude: one and a half here. The
    smallest push of an optimised hit is well under half of this page's."""
    assert f"{3 * RULE_MM_S / 1e6 * 10 * e.YEAR_S / e.EARTH_KM:.1f}" == "1.5"
    f = asteroid_figures(PAGE)
    assert f"{SMALLEST_M_S / 10 * 1000:.1f}" == "3.5" and f"{f.enough_mm_s:.1f}" == "8.6"


def test_the_way_past_the_earth():
    f = asteroid_figures(PAGE)
    hit = asteroid_flyby(f.aside_km, 40_000)
    assert math.hypot(*hit[-1]) == pytest.approx(e.EARTH_KM)
    assert hit[0][0] < -30_000 and hit[0][1] == pytest.approx(f.aside_km, rel=0.03)
    g = asteroid_figures(replace(PAGE, years=32))
    past = asteroid_flyby(g.aside_km, 40_000)
    assert min(math.hypot(*point) for point in past) == pytest.approx(g.nearest_km)
    assert past[-1][0] > 30_000 and past[-1][1] < past[0][1]
    # It clears the ground by 160 km, which the air would still count for, and the page says that the air is left out.
    assert round(g.nearest_km - e.EARTH_KM, -1) == 160
    # Just grazing: the aim that is needed comes down to the radius.
    assert e.nearest_km(f.needed_km) == pytest.approx(e.EARTH_KM)


def test_the_drawn_way_bends_as_a_hyperbola_does():
    """Its two straight ends make the angle 2·asin(1/e) with each other."""
    f = asteroid_figures(replace(PAGE, years=50))
    way = asteroid_flyby(f.aside_km, 1e9)
    (x1, y1), (x2, y2) = way[-2], way[-1]
    k = e.EARTH_KM * (e.ESCAPE_KM_S / e.approach_km_s()) ** 2 / 2
    assert math.atan2(y1 - y2, x2 - x1) == pytest.approx(2 * math.asin(1 / math.hypot(1, f.aside_km / k)), rel=1e-3)
    assert way[0][1] == pytest.approx(f.aside_km, rel=1e-4)


def test_the_nudge_alone_goes_ten_metres_an_hour():
    assert round(asteroid_figures(PAGE).push_mm_s * 3.6) == 10


def test_what_would_shatter():
    f = asteroid_figures(PAGE)
    assert round(f.energy_j_kg) == 4 and e.SHATTERS_J_KG == 100
    small = asteroid_figures(replace(PAGE, size_m=50))
    assert small.shatters and round(small.energy_j_kg, -1) == 110


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"years": 0}, "whole years"),
        ({"years": 51}, "whole years"),
        ({"years": 2.5}, "whole years"),
        ({"years": math.nan}, "whole years"),
        ({"probe_kg": 99}, "100 to 10000 kg"),
        ({"probe_kg": 10_001}, "100 to 10000 kg"),
        ({"size_m": 49}, "50 to 1000 m"),
        ({"size_m": math.inf}, "50 to 1000 m"),
        ({"beta": 0.9}, "1 to 6 times"),
        ({"beta": 6.1}, "1 to 6 times"),
    ],
)
def test_refuses_what_it_does_not_model(change, message):
    with pytest.raises(ValueError, match=message):
        replace(PAGE, **change)


def test_every_check_holds():
    ours = results("asteroid")
    assert [r.key for r in ours] == ["push", "lap", "aim", "minutes", "kepler", "enough"]
    for r in ours:
        assert r.deviation <= r.tolerance, (r.key, r.expected, r.measured)
