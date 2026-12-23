"""The year's warmth in the ground (the page ``cellar``), the engine against what its page states.

Every figure in the page's catalogue sentences is asserted here: 41 % of the swing left
at 2.5 m of Edinburgh's rock, 5.6 to 13.4 °C all year and warmest around 7 September;
half a year late at 8.8 m with 4 % left; the 37 % and 58 days of one ``d``; each ground's
``d``; the frost under the air of Davos; Kelvin's 141 days out of the swings alone. Then
the heat equation held to the wave by differences, the refusals, and the checks' figures
held to their words.

What was measured and is quoted beside the model stands here with its source.
"""

from __future__ import annotations

import math
from dataclasses import replace
from datetime import date, timedelta

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import cellar_figures, cellar_left_after
from staunlabor.domain.experiments import ground_temperature as g

pytestmark = pytest.mark.unit

PAGE = g.Ground()
#: The coldest day outside.
COLDEST = g.WARMEST_DAY - g.YEAR_DAYS / 2
#: MeteoSwiss, open data, monthly values 1991–2020, the first harmonic of the twelve monthly means:
#: the mean, the swing and the warmest day (counted from the year's first moment).
BERN_AIR = (9.46, 9.36, 198.1)
DAVOS_AIR = (3.98, 8.96)
#: The same data for Davos: the lowest of the twelve monthly means of the soil at 20 cm and of the air, °C.
DAVOS_COLDEST_MONTH = (0.7, -4.6)
#: M. Caprais et al., arXiv:2405.15284 (2024): d at Saclay for the year and for the day, m.
SACLAY_M = (2.52, 0.17)
#: The usual geothermal gradient near the surface, K per kilometre (en.wikipedia, "Geothermal gradient").
EARTH_K_PER_KM = (25, 30)
#: Frost depths that building in Central Europe reckons with, m (de.wikipedia, "Frosttiefe").
BUILDERS_M = (0.60, 1.20)


def on(day: float) -> date:
    """The date of a day of the model's year, whose day 0 is 1 January."""
    return date(2001, 1, 1) + timedelta(days=math.floor(day % g.YEAR_DAYS))


def test_the_air_is_berns_rounded_and_its_warmest_day_is_18_july():
    for year, air in ((g.BERN, BERN_AIR), (g.DAVOS, DAVOS_AIR)):
        assert year == pytest.approx(air[:2], abs=0.05)
    assert abs(g.WARMEST_DAY - BERN_AIR[2]) < 0.2
    assert on(g.WARMEST_DAY) == date(2001, 7, 18)
    assert on(COLDEST) == date(2001, 1, 16)
    assert (PAGE.mean_c, PAGE.swing_k) == g.BERN


def test_at_cellar_depth_41_percent_is_left_and_it_is_warmest_in_september():
    f = cellar_figures(PAGE)
    assert PAGE.depth_m == 2.5
    assert (f"{f.share:.0%}", f"{f.swing_k:.1f}") == ("41%", "3.9")
    assert (f"{f.coldest_c:.1f}", f"{f.warmest_c:.1f}") == ("5.6", "13.4")
    assert on(f.warmest_day) == date(2001, 9, 7)
    # In the middle of July and of January, below and outside.
    now = [[f"{g.temperature_c(PAGE, z, day):.1f}" for z in (2.5, 0)] for day in (g.WARMEST_DAY, COLDEST)]
    assert now == [["11.9", "18.9"], ["7.1", "0.1"]]


def test_half_a_year_late_comes_in_january_at_nine_metres_with_four_percent_left():
    f = cellar_figures(PAGE)
    assert f"{f.half_year_m:.1f}" == "8.8" and round(f.half_year_m) == 9
    down = cellar_figures(replace(PAGE, depth_m=8.8))
    assert on(down.warmest_day).month == 1
    # Within a day of the coldest one outside.
    assert down.lag_days == pytest.approx(g.YEAR_DAYS / 2, abs=1)
    assert (f"{down.share:.0%}", f"{down.swing_k:.1f}") == ("4%", "0.4")
    assert f"{cellar_left_after(g.YEAR_DAYS / 2):.0%}" == "4%"
    # "Much deeper, the thermometer stands still": under a hundredth from 13 m on.
    assert f.still_m == pytest.approx(12.9, abs=0.05)


def test_one_d_leaves_37_percent_58_days_late_in_every_ground():
    for kappa in (g.DRY_SAND, g.JAPAN_SOIL, g.CALTON_ROCK, g.WET_SAND, g.ROCK):
        d = g.skin_depth_m(kappa)
        assert f"{g.share_at(kappa, d):.0%}" == "37%"
        assert f"{g.lag_days(kappa, d):.0f}" == "58"
        for depth in (0.4, 3.0, 11.0):
            assert g.share_at(kappa, depth) == pytest.approx(g.left_after(g.lag_days(kappa, depth)), rel=1e-12)


def test_each_grounds_d_and_the_depth_of_half_a_year():
    named = {g.DRY_SAND: "1.0", g.JAPAN_SOIL: "1.6", g.CALTON_ROCK: "2.8", g.ROCK: "4.5"}
    assert {kappa: f"{g.skin_depth_m(kappa):.1f}" for kappa in named} == named
    halves = [math.pi * g.skin_depth_m(kappa) for kappa in (g.DRY_SAND, g.ROCK)]
    assert [round(depth) for depth in halves] == [3, 14]
    # Day and night: 19 times shallower, 15 cm in Edinburgh's rock, a thousandth of it left a metre down.
    day = g.skin_depth_m(g.CALTON_ROCK, g.DAY_S)
    assert round(g.skin_depth_m(g.CALTON_ROCK) / day) == 19
    assert round(100 * day) == 15
    assert math.exp(-1 / day) < 0.002


def test_frost_under_the_air_of_davos_and_none_in_bern():
    frost = g.frost_m(g.Ground(g.CALTON_ROCK, *g.DAVOS))
    assert frost is not None and f"{frost:.1f}" == "2.3"
    ground = g.Ground(g.CALTON_ROCK, *g.DAVOS, frost)
    assert cellar_figures(ground).coldest_c == pytest.approx(0, abs=1e-9)
    assert cellar_figures(PAGE).frost_m is None
    # What is measured there: the ground warm under the snow, though the air freezes.
    soil, air = DAVOS_COLDEST_MONTH
    assert soil > 0 > air
    # The builders' depth lies between: shallower than bare rock at Davos, deeper than none in Bern.
    assert 0 < BUILDERS_M[0] < BUILDERS_M[1] < frost


def test_kelvins_delay_follows_from_his_swings_alone():
    (z1, a1, warm1), *_, (z2, a2, warm2) = g.CALTON_HILL
    apart = (z2 - z1) * g.FRENCH_FOOT_M
    d = apart / math.log(a1 / a2)
    kappa = math.pi * d**2 / g.YEAR_S
    assert kappa == pytest.approx(g.CALTON_ROCK, rel=1e-3)
    measured = (warm2 - warm1) / 360 * g.YEAR_DAYS
    predicted = g.lag_days(kappa, z2 * g.FRENCH_FOOT_M) - g.lag_days(kappa, z1 * g.FRENCH_FOOT_M)
    assert (round(measured), round(predicted)) == (141, 141)
    assert on(warm2 / 360 * g.YEAR_DAYS) == date(2001, 1, 3)
    assert (f"{z2 * g.FRENCH_FOOT_M:.1f}", f"{z1 * g.FRENCH_FOOT_M:.2f}") == ("7.8", "0.97")


def test_the_old_thermometers_lie_near_the_one_curve():
    # Near the surface Japan's lie well under it, by a fifth of the swing at most.
    shallow = [g.left_after(r.late_days) - r.left for r in g.readings() if r.ground == "japan" and 0 < r.late_days < 40]
    assert len(shallow) == 3 and all(0.04 < under < 0.2 for under in shallow)
    for reading in g.readings()[: len(g.CALTON_HILL)]:
        assert reading.left == pytest.approx(g.left_after(reading.late_days), abs=0.02)
    # Close far down; 30 cm in Japan 2.5 days late, 10.6 by the model.
    deep = [r for r in g.readings() if r.late_days > 90]
    assert len(deep) == 4
    for reading in deep:
        assert reading.left == pytest.approx(g.left_after(reading.late_days), abs=0.02)
    assert g.JAPAN[1][2] == 2.5 and f"{g.lag_days(g.JAPAN_SOIL, 0.3):.1f}" == "10.6"
    assert g.JAPAN[-1][0] == 7.0


def test_real_ground_is_less_even_than_the_models():
    year, day = SACLAY_M
    assert (round(year / day), round(math.sqrt(g.YEAR_DAYS))) == (15, 19)
    # The earth's own heat over the 15 m shown: less than half a degree.
    assert max(EARTH_K_PER_KM) * g.DEEPEST_M / 1000 < 0.5


def test_the_wave_solves_the_heat_equation():
    dz, dt = 0.01, 0.05
    for ground in (PAGE, g.Ground(g.DRY_SAND, *g.DAVOS), g.Ground(g.ROCK)):
        for depth, day in ((0.5, 20.0), (2.5, 100.0), (6.0, 300.0)):
            here = g.temperature_c(ground, depth, day)
            bend = g.temperature_c(ground, depth - dz, day) - 2 * here + g.temperature_c(ground, depth + dz, day)
            warming = g.temperature_c(ground, depth, day + dt) - g.temperature_c(ground, depth, day - dt)
            rate = warming / (2 * dt * g.DAY_S)
            scale = ground.swing_k * g.share_at(ground.diffusivity_m2_s, depth) * 2 * math.pi / g.YEAR_S
            assert rate == pytest.approx(ground.diffusivity_m2_s * bend / dz**2, abs=1e-3 * scale)


def test_the_figures_are_the_waves_own_extremes():
    f = cellar_figures(PAGE)
    year = [g.temperature_c(PAGE, PAGE.depth_m, day / 4) for day in range(4 * 366)]
    assert max(year) == pytest.approx(f.warmest_c, abs=1e-3)
    assert min(year) == pytest.approx(f.coldest_c, abs=1e-3)
    assert g.temperature_c(PAGE, PAGE.depth_m, f.warmest_day) == pytest.approx(f.warmest_c, abs=1e-9)
    assert g.temperature_c(PAGE, PAGE.depth_m, f.coldest_day) == pytest.approx(f.coldest_c, abs=1e-9)


@pytest.mark.parametrize(
    ("change", "said"),
    [
        ({"diffusivity_m2_s": 0.0}, "diffusivity"),
        ({"diffusivity_m2_s": 1e-5}, "diffusivity"),
        ({"diffusivity_m2_s": math.nan}, "diffusivity"),
        ({"mean_c": 0.5}, "1 to 15 °C"),
        ({"mean_c": math.inf}, "1 to 15 °C"),
        ({"swing_k": 1.0}, "2 to 15 K"),
        ({"swing_k": 16.0}, "2 to 15 K"),
        ({"depth_m": -0.1}, "0 to 15 m deep"),
        ({"depth_m": 15.1}, "0 to 15 m deep"),
    ],
)
def test_it_refuses_a_ground_it_has_no_answer_for(change: dict[str, float], said: str):
    with pytest.raises(ValueError, match=said):
        replace(PAGE, **change)


def test_it_refuses_a_swing_without_a_length_and_a_delay_before_the_surface():
    with pytest.raises(ValueError, match="period"):
        g.skin_depth_m(g.ROCK, 0.0)
    with pytest.raises(ValueError, match="delay"):
        g.left_after(-1.0)


def test_the_checks_hold_and_say_what_the_page_says():
    held = {r.key: r for r in results("cellar")}
    assert list(held) == ["late", "middle", "japan", "year_reach", "day_reach", "frost"]
    for r in held.values():
        assert r.deviation <= r.tolerance, r.key
    said = {"late": ".1f", "middle": ".2f", "japan": ".1f", "year_reach": ".1f", "day_reach": ".2f", "frost": ".2f"}
    assert [(f"{r.expected:{said[k]}}", f"{r.measured:{said[k]}}") for k, r in held.items()] == [
        ("140.9", "141.4"),
        ("1.34", "1.41"),
        ("177.5", "176.5"),
        ("14.5", "14.6"),
        ("0.80", "0.76"),
        ("2.27", "2.27"),
    ]
    # "A good 5 % more"; and by hand 3.17 m · ln 100, √365.25, 2.80 m · ln(9/4).
    assert 0.05 < held["middle"].deviation < 0.06
    assert f"{g.skin_depth_m(g.WET_SAND):.2f}" == "3.17"
    assert f"{math.sqrt(g.YEAR_DAYS):.1f}" == "19.1"
    assert f"{2.80 * math.log(9 / 4):.2f}" == "2.27"
    assert [r.key for r in held.values() if r.derived] == ["frost"]
