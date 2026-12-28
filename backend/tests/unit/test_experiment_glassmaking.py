"""Glass from sand: the engine against the numbers its page states and against what others measured.

Every figure in the page's sentences is asserted here: where sand melts and where soda's first melt forms, how high the lump is after a
minute, how many bridges soda opens and how much thinner that makes the melt, what lime does hot and cold, the carbon dioxide, how far
quartz glass's line is measured; that the model's curve passes through its three points and meets the binary melts measured; the
refusals; the check cases.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import glass_network as g
from staunlabor.domain.experiments import glassmaking_figures as figures
from staunlabor.domain.experiments.glass_network import Setup, log_viscosity, temperature_at

pytestmark = pytest.mark.unit

WINDOW = Setup(recipe="glass", temperature_c=900.0)
#: USGS Bulletin 1144-D: the eutectic of quartz and Na₂O·2SiO₂, °C and weight per cent of SiO₂.
FIRST_MELT_C, FIRST_MELT_SILICA = 789, 74.2
#: Mauro and others, arXiv:2108.09487: where quartz glass was measured, °C. Wikipedia "Fused quartz": its softening point, °C.
QUARTZ_MEASURED_C, QUARTZ_SOFTENS_C = (1000, 2300), 1665
#: The same page's annealing point, and the one of arXiv:1305.2236, °C.
QUARTZ_ANNEALS_C = (1140, 1215)
#: Wikipedia “Thermal diffusivity”: window glass, m²/s.
WARMS_M2_S = 0.34e-6
#: Wikipedia "Soda–lime glass": the heat a glass furnace reaches at most, °C.
FURNACE_C = 1675
#: Knoche and others 1994, table 8: mol% Na₂O analysed, °C, the power of ten measured in Pa·s.
MEASURED = [
    *((16.0, t, v) for t, v in ((523.9, 11.05), (582.5, 9.53), (1350, 1.77), (1600, 1.00))),
    *((20.2, t, v) for t, v in ((504.3, 10.63), (548.5, 9.38), (1250, 1.70), (1500, 0.90))),
    *((25.7, t, v) for t, v in ((494.4, 10.73), (543.5, 8.94), (1200, 1.53), (1450, 0.79))),
]


def test_sand_stays_grains_to_1723_and_soda_melts_it_934_degrees_lower():
    assert figures(Setup()).state == "grains"
    assert g.SAND_MELTS_C == 1723
    assert figures(Setup(temperature_c=1722.9)).state == "grains"
    assert figures(Setup(temperature_c=1723.0)).state == "lump"
    assert g.SAND_MELTS_C - FIRST_MELT_C == 934
    assert g.SAND_MELTS_C > FURNACE_C
    # "A good quarter" of sodium oxide by weight.
    assert 25 < 100 - FIRST_MELT_SILICA < 27


def test_molten_sand_hardly_sinks_in_a_minute_and_sand_with_soda_runs_out():
    assert round(100 * figures(Setup(temperature_c=1800.0)).height_m, 1) == 9.9
    assert figures(Setup(recipe="soda")).state == "pool"
    assert figures(Setup(recipe="soda", temperature_c=1000.0)).state in ("lump", "pool")


def test_the_page_s_window_glass_is_half_as_high_after_a_minute_at_900_degrees():
    shown = figures(WINDOW)
    assert round(100 * shown.height_m, 1) == 4.9
    assert shown.half_s == pytest.approx(58, abs=0.5)
    assert 10**shown.log_viscosity == pytest.approx(1.89e4, rel=0.003)
    k = 2500 * 9.81 * 0.1 * 60 / (3 * 1.89e4)
    assert (round(k, 2), round(10 * math.log(3.60) / 2.60, 2)) == (2.60, 4.93)


def test_few_open_bridges_make_the_melt_a_hundred_million_times_thinner():
    soda = figures(Setup(recipe="soda"))
    assert round(100 * soda.broken_share, 1) == 7.5
    thinner = log_viscosity(0, 0, 1400.0) - soda.log_viscosity
    assert 10**thinner == pytest.approx(1e8, rel=0.05)
    assert figures(Setup()).broken_share == 0
    # 46 of 308 arms, "one bridge in seven".
    assert round(100 * figures(WINDOW).broken_share, 1) == round(100 * 46 / 308, 1) == 14.9
    assert round(1 / figures(WINDOW).broken_share) == 7


def test_lime_thins_the_hot_glass_and_stiffens_the_cool_one():
    soda, glass = figures(Setup(recipe="soda")), figures(WINDOW)
    assert (round(soda.works_c), round(glass.works_c)) == (1129, 1047)
    stiff = [round(temperature_at(13.0, lime, g.STIFF_LOG)) for lime in (0.0, 10.0)]
    assert stiff == [509, 556]
    # Less leeway for the glassmaker, from workable to soft.
    assert glass.works_c - glass.softens_c < soda.works_c - soda.softens_c


def test_quartz_glass_is_measured_to_2300_degrees_and_extended_beyond():
    sand = figures(Setup())
    assert (round(sand.softens_c), round(sand.works_c), round(sand.melts_c)) == (1745, 2372, 2923)
    assert QUARTZ_MEASURED_C[0] < sand.softens_c < QUARTZ_MEASURED_C[1] < sand.works_c
    assert sand.softens_c > QUARTZ_SOFTENS_C


def test_the_pages_quartz_glass_anneals_at_the_upper_end_of_what_is_given():
    low, high = (log_viscosity(0, 0, float(t)) for t in QUARTZ_ANNEALS_C)
    assert high == pytest.approx(g.STIFF_LOG, abs=0.05)
    # "More than ten times as viscous" at the lower figure.
    assert 10 < 10 ** (low - g.STIFF_LOG) < 20


def test_a_real_lump_warms_in_something_like_an_hour_not_a_minute():
    # Heat reaches in as √(α·t): after a minute not a tenth of the way to the middle, after an hour most of it.
    reached = [math.sqrt(WARMS_M2_S * t) / g.RADIUS_M for t in (60, 3600)]
    assert reached[0] < 0.1 and 0.5 < reached[1] < 1


def test_the_carbon_dioxide_of_a_kilogram_of_glass():
    assert round(figures(WINDOW).co2_g_per_kg) == 169
    assert figures(Setup()).co2_g_per_kg == 0
    grams = 77 * g.SIO2_G + 13 * g.NA2O_G + 10 * g.CAO_G
    assert figures(WINDOW).co2_g_per_kg == pytest.approx(1000 * 23 * g.CO2_G / grams)


def test_the_curve_passes_through_the_model_s_three_points():
    for soda, lime in itertools.product((13.0, 20.0, 30.0), (0.0, 5.0, 15.0)):
        powers = (1, soda, soda**2, soda**3, lime, lime**2, soda * lime)
        points = [sum(b * x for b, x in zip(row, powers, strict=True)) for row in g.ISOKOMS]
        assert points == sorted(points, reverse=True)
        for log, celsius in zip(g.ISOKOM_LOGS, points, strict=True):
            assert log_viscosity(soda, lime, celsius) == pytest.approx(log, abs=1e-9)
            assert temperature_at(soda, lime, log) == pytest.approx(celsius, abs=1e-6)
    # "About 32, about 4 million": the first two in plain numbers.
    assert round(10 ** g.ISOKOM_LOGS[0]) == 32
    assert 10 ** g.ISOKOM_LOGS[1] == pytest.approx(4e6, rel=0.01)


def test_the_curve_rises_ever_as_the_glass_cools_at_every_corner():
    for soda, lime in itertools.product(g.SODA, (0.0, *g.LIME)):
        course = [log_viscosity(soda, lime, float(t)) for t in range(400, 1801, 10)]
        assert all(a > b for a, b in itertools.pairwise(course))


@pytest.mark.parametrize(("soda", "celsius", "log"), MEASURED)
def test_the_model_meets_the_melts_of_silica_and_soda(soda: float, celsius: float, log: float):
    # Three standard errors of the model at the most, 27 °C where the glass is stiff and 51 °C where it runs.
    near = [log_viscosity(soda, 0.0, celsius + side * (27 if log > 5 else 51)) for side in (1, -1)]
    assert near[0] < log < near[1]


def test_the_lump_keeps_its_volume_as_it_spreads():
    for share in (0.1, 0.5, 1.0):
        side = figures(WINDOW, share).outline
        volume = sum((a[0] - b[0]) * math.pi * (a[1] ** 2 + b[1] ** 2) / 2 for a, b in itertools.pairwise(side))
        assert volume == pytest.approx(math.pi * g.RADIUS_M**2 * g.HEIGHT_M, rel=2e-3)
        assert side[0][1] == g.RADIUS_M
        assert side[0][0] == pytest.approx(figures(WINDOW, share).height_m)
        assert side[-1][0] == pytest.approx(0, abs=1e-12)
    pool = figures(Setup(recipe="soda"))
    assert pool.outline == []
    assert pool.height_m * (g.TRAY * g.RADIUS_M) ** 2 == pytest.approx(g.HEIGHT_M * g.RADIUS_M**2)


def test_half_the_height_comes_when_it_says_and_never_faster_than_a_fall():
    shown = figures(WINDOW)
    assert shown.half_s is not None
    assert figures(WINDOW, shown.half_s / 60).height_m == pytest.approx(0.05, rel=1e-9)
    thin = figures(Setup(recipe="glass", temperature_c=1800.0))
    assert thin.half_s == pytest.approx(math.sqrt(2 * 0.05 / 9.81))


def test_a_stiff_glass_and_the_start_of_the_clock_leave_the_lump_as_it_was():
    stiff = figures(Setup(recipe="glass", temperature_c=500.0, span="day"))
    assert (stiff.state, stiff.height_m, stiff.half_s) == ("stiff", 0.1, None)
    start = figures(WINDOW, 0.0)
    assert (start.state, start.height_m) == ("lump", 0.1)
    assert {radius for _, radius in start.outline} == {0.05}


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"recipe": "clay"}, "sand, soda, glass"),
        ({"span": "week"}, "second, minute, hour, day"),
        ({"soda": 12.0}, "13 to 30"),
        ({"lime": math.nan}, "5 to 15"),
        ({"temperature_c": 1801.0}, "400 to 1800"),
    ],
)
def test_the_engine_refuses_what_it_cannot_answer(change: dict, says: str):
    with pytest.raises(ValueError, match=says):
        Setup(**change)


def test_the_engine_refuses_a_share_beyond_the_time():
    with pytest.raises(ValueError, match="0 to 1"):
        figures(Setup(), 1.1)


def test_every_check_case_holds():
    held = {r.key: r for r in results("glassmaking")}
    assert set(held) == {"soda_hot", "soda_cool", "bottle", "quartz", "bridges", "sinks"}
    assert all(r.deviation <= r.tolerance for r in held.values())
    # The same glass, cool and hot: over a hundred million times as viscous.
    assert 1e8 < 10 ** (held["soda_cool"].measured - held["soda_hot"].measured) < 2e8
    assert round(held["bottle"].measured) == 1466
    assert f"{held['bridges'].expected:.1f} {held['sinks'].expected:.2f}" == "14.9 4.93"
