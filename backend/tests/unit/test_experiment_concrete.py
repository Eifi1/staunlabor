"""The concrete's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: a cubic metre's 300 kg of cement and 150 kg of water,
of which 48 kg are in the solid, 39 in the gel's pores and 63 left after 28 days; 24.1 MPa after 28 days in water and
5.7, 14.0 and 19.2 where the cube is dried after 1, 3 and 7; 32.0 and 14.8 MPa with 0.4 and 0.7 of water, against
the 47.3 measured at 0.4, and 33.2 with this cement's own ceiling; at most 71 and 81 % reacted at 0.42 and 0.7; 69 % of the
cement reacted and some 30 kWh set free; the walls of 20 cm, 1 m and 2 m at 32, 52 and 60 °C in the middle, the metre
after 32 hours and 15 K over its face; the 48 K without a loss; the hour at 5 °C that counts for 0.40; the sources' own
readings. The wall's course is held against an explicit scheme on a finer grid; the refusals and the checks too.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import cement_setting as c
from staunlabor.domain.experiments import concrete_course, concrete_cube, concrete_figures

pytestmark = pytest.mark.unit

START = c.Setup()
#: What the page quotes: a typical concrete's strength, MPa, after so many days (English Wikipedia, "Portland cement");
#: this cement's own ceiling as measured (Miarka et al. 2024, table 5); Hoover Dam's cooling in one pour (Bureau of
#: Reclamation), years; the water-cement ratios of the concretes the strength was fitted to (Bentz et al. 2009).
TYPICAL_MPA = {1: 8, 3: 15, 7: 23, 28: 35, 90: 41}
MEASURED_CEILING = 0.887
HOOVER_YEARS = 125
#: The strengths measured there after 28 days in lime water, cement without limestone (C0, table 2), MPa.
FITTED_MPA = {0.30: 56.7, 0.34: 56.2, 0.40: 47.3}
#: The formwork the faces' 7 W/(m²·K) belongs to (Šavija and Schlangen 2016), mm of plywood.
PLYWOOD_MM = 18
#: The pull of the earth, m/s².
GRAVITY = 9.81


@pytest.fixture(scope="module")
def metre() -> c.Course:
    return concrete_course(START)


def test_the_water_does_not_leave_a_third_becomes_stone():
    assert c.Setup(0.5, 1.0, 20.0, 28.0) == START and c.CEMENT_KG_M3 == 300.0
    now = concrete_cube(START, c.END_H)
    assert START.water * c.CEMENT_KG_M3 == 150.0
    assert [f"{kg:.0f}" for kg in (now.solid_kg, now.gel_kg, now.free_kg)] == ["48", "39", "63"]
    assert f"{100 * now.solid_kg / 150:.0f}" == "32"
    assert f"{100 * now.reacted:.0f}" == "69" and f"{100 * c.ceiling(0.5):.0f}" == "74"
    # At every moment the three add up to what was mixed in; at first all of it is free.
    for hour in (0.0, 5.0, 24.0, 300.0, c.END_H):
        at = concrete_cube(START, hour)
        assert at.solid_kg + at.gel_kg + at.free_kg == pytest.approx(150.0, rel=1e-12)
    assert concrete_cube(START, 0.0) == c.CubeNow(0.0, 0.0, 0.0, 0.0, 150.0)
    # A gram of cement needs 0.23 and 0.19 g: with 0.42 g there is just enough for all of it.
    assert pytest.approx(0.42) == c.SOLID_WATER + c.GEL_WATER


def test_in_water_the_cube_goes_on_getting_harder_dried_it_stops():
    wet = [concrete_cube(START, 24.0 * d).strength_mpa for d in range(29)]
    assert all(b > a for a, b in itertools.pairwise(wet))
    assert f"{wet[28]:.1f}" == "24.1"
    for days, says in ((1.0, "5.7"), (3.0, "14.0"), (7.0, "19.2")):
        dried = c.Setup(wet_d=days)
        assert f"{concrete_cube(dried, c.END_H).strength_mpa:.1f}" == says
        assert concrete_cube(dried, 24 * days) == concrete_cube(dried, c.END_H) == concrete_cube(START, 24 * days)
    f = concrete_figures(c.Setup(wet_d=3.0), concrete_course(START))
    assert f.end.strength_mpa < f.wet_mpa and f"{f.wet_mpa:.1f}" == "24.1"


def test_more_water_makes_weaker_concrete():
    ends = {w: concrete_cube(c.Setup(water=w), c.END_H) for w in (0.3, 0.4, 0.5, 0.6, 0.7)}
    assert f"{ends[0.4].strength_mpa:.1f}" == "32.0" and f"{ends[0.7].strength_mpa:.1f}" == "14.8"
    assert all(ends[a].strength_mpa > ends[b].strength_mpa for a, b in itertools.pairwise(ends))
    # Though more of its cement reacts; and there is always water left.
    assert all(ends[a].reacted < ends[b].reacted for a, b in itertools.pairwise(ends))
    assert all(end.free_kg > 0 for end in ends.values())
    # The strength was fitted to drier mixes than the page's start.
    assert max(FITTED_MPA) < START.water
    # The warmest water, the least of it: still under the chart's 50 MPa.
    assert concrete_cube(c.Setup(water=0.3, air_c=35.0), c.END_H).strength_mpa < 50


def test_the_cold_slows_it_and_warmth_hurries_it():
    assert c.rate(20.0) == 1.0
    assert f"{c.rate(5.0):.2f}" == "0.40" and f"{c.rate(35.0):.1f}" == "2.3"
    assert f"{28 * c.rate(5.0):.0f}" == "11"
    cold = concrete_cube(c.Setup(air_c=5.0), c.END_H).strength_mpa
    assert cold < concrete_cube(START, c.END_H).strength_mpa < concrete_cube(c.Setup(air_c=35.0), c.END_H).strength_mpa


def test_the_wall_warms_its_middle_the_more_the_thicker_it_is(metre: c.Course):
    f = concrete_figures(START, metre)
    assert f"{f.peak_c:.0f}" == "52" and f.peak_h == 32.0 and f"{f.gap_k:.0f}" == "15"
    assert f"{f.most_rise_k:.0f}" == "48"
    peaks = []
    for thick in (0.1, 0.2, 0.5, 1.0, 2.0, 4.0):
        wall = c.Setup(thick_m=thick)
        g = concrete_figures(wall, concrete_course(wall))
        assert 0 < g.peak_c - 20 < g.most_rise_k
        peaks.append(g.peak_c)
    assert all(b > a for a, b in itertools.pairwise(peaks))
    assert (f"{peaks[1]:.0f}", f"{peaks[4]:.0f}") == ("32", "60")
    # Four metres are still 23 K over the air after 28 days, a metre is as good as cold.
    assert f"{concrete_course(c.Setup(thick_m=4.0)).temps[-1][0] - 20:.0f}" == "23"
    assert metre.temps[-1][0] - 20 < 0.2
    # The warmest wall the sliders allow stays under the drawing's 90 °C.
    hot = c.Setup(water=0.7, thick_m=4.0, air_c=35.0)
    assert 80 < concrete_figures(hot, concrete_course(hot)).peak_c < 90


def test_a_cubic_metre_sets_some_30_kwh_free():
    kwh = c.HEAT_J_KG * c.CEMENT_KG_M3 * concrete_cube(START, c.END_H).reacted / 3.6e6
    assert f"{kwh:.0f}" == "30"


def test_the_wall_s_course_is_the_heat_equation_s(metre: c.Course):
    """An explicit scheme of 40 cells and 60 s, written on its own, over the first 60 hours."""
    cells, dt = 40, 60.0
    dx = 0.5 / cells
    heat = c.RHO_KG_M3 * c.C_J_KG_K
    a = c.K_W_M_K * dt / (heat * dx * dx)
    temps = [20.0] * (cells + 1)
    ages = [0.0] * (cells + 1)
    peak = 0.0
    for _ in range(round(60 * 3600 / dt)):
        source = []
        for i, temp in enumerate(temps):
            before = c.degree(0.5, ages[i])
            ages[i] += c.rate(temp) * dt / 3600
            source.append(c.HEAT_J_KG * 300 / heat * (c.degree(0.5, ages[i]) - before))
        new = [temps[0] + 2 * a * (temps[1] - temps[0])]
        new += [temps[i] + a * (temps[i - 1] - 2 * temps[i] + temps[i + 1]) for i in range(1, cells)]
        lost = 2 * c.FACE_W_M2_K * dt / (heat * dx) * (temps[-1] - 20)
        new.append(temps[-1] + 2 * a * (temps[-2] - temps[-1]) - lost)
        temps = [t + s for t, s in zip(new, source, strict=True)]
        peak = max(peak, temps[0])
    assert max(row[0] for row in metre.temps) == pytest.approx(peak, abs=0.4)
    assert metre.temps[120][0] == pytest.approx(temps[0], abs=0.4)
    assert metre.temps[120][-1] == pytest.approx(temps[-1], abs=0.4)


def test_every_joule_is_in_the_wall_or_has_left_through_its_face(metre: c.Course):
    """Half the wall: what the cement set free, against the warmth left and the loss ``h·(T − T_a)`` of every step."""
    dx = START.thick_m / 2 / c.CELLS
    heat = c.RHO_KG_M3 * c.C_J_KG_K
    share = [0.5, *[1.0] * (c.CELLS - 1), 0.5]
    ages = [0.0] * (c.CELLS + 1)
    for row in metre.temps[:-1]:
        ages = [age + c.rate(temp) * c.STEP_H for age, temp in zip(ages, row, strict=True)]
    free = sum(c.HEAT_J_KG * 300 * c.degree(0.5, age) * s * dx for age, s in zip(ages, share, strict=True))
    left = sum(heat * (temp - 20) * s * dx for temp, s in zip(metre.temps[-1], share, strict=True))
    lost = sum(c.FACE_W_M2_K * (row[-1] - 20) * c.STEP_H * 3600 for row in metre.temps[1:])
    assert left + lost == pytest.approx(free, rel=1e-9)


def test_what_the_sources_say_stands_as_the_page_quotes_it():
    model = {d: concrete_cube(START, 24.0 * d).strength_mpa for d in (1, 7, 28)}
    # Weaker than the typical concrete after four weeks, and further on its way after one.
    assert TYPICAL_MPA[28] == 35 and model[28] < TYPICAL_MPA[28]
    assert f"{100 * TYPICAL_MPA[7] / TYPICAL_MPA[28]:.0f}" == "66" and f"{100 * model[7] / model[28]:.0f}" == "80"
    # The formula's ceiling is an average over cements; this one's was measured higher.
    assert f"{c.ceiling(0.5):.3f}" == "0.743" and c.ceiling(0.5) < MEASURED_CEILING
    assert HOOVER_YEARS == 125
    # Weaker than the concretes of the fit too, and mostly through the ceiling: with the measured one it comes near.
    drier = concrete_cube(c.Setup(water=0.40), c.END_H)
    assert f"{drier.strength_mpa:.1f}" == "32.0" and FITTED_MPA[0.40] == 47.3
    own = concrete_cube(START, c.END_H).reacted * MEASURED_CEILING / c.ceiling(0.5)
    assert f"{c.strength_mpa(0.5, own):.1f}" == "33.2"
    assert all(concrete_cube(c.Setup(water=w), c.END_H).strength_mpa < mpa for w, mpa in FITTED_MPA.items())


def test_even_with_water_enough_not_all_the_cement_reacts():
    assert [f"{100 * c.ceiling(water):.0f}" for water in (0.42, 0.7)] == ["71", "81"]
    # With little water, 0.3, over a third stays cement.
    assert 1 - c.ceiling(0.3) > 1 / 3


def test_the_wall_and_the_unit_as_the_page_tells_them():
    assert (PLYWOOD_MM, c.FACE_W_M2_K) == (18, 7.0)
    assert (c.CELLS, c.STEP_H) == (20, 0.5)
    # 1 MPa on a square centimetre is 100 N, the weight of some 10 kg.
    assert f"{1e6 * 1e-4 / GRAVITY:.0f}" == "10"
    # Six hours after mixing, when a typical concrete sets, hardly a tenth has reacted.
    assert 0.08 < concrete_cube(START, 6.0).reacted < 0.10


def test_the_engine_refuses_what_no_page_sets():
    for water in (0.29, 0.71, math.nan):
        with pytest.raises(ValueError, match=r"0\.3 to 0\.7"):
            c.Setup(water=water)
    for thick in (0.05, 4.1, math.nan):
        with pytest.raises(ValueError, match="10 cm to 4 m"):
            c.Setup(thick_m=thick)
    for air in (4.9, 35.1, math.nan):
        with pytest.raises(ValueError, match="5 to 35"):
            c.Setup(air_c=air)
    for wet in (0.5, 28.5, math.nan):
        with pytest.raises(ValueError, match="1 to 28 days"):
            c.Setup(wet_d=wet)
    for hour in (-1.0, math.inf):
        with pytest.raises(ValueError, match="naught or more hours"):
            concrete_cube(START, hour)


def test_the_checks_hold_and_their_words_figures_stand():
    by_key = {r.key: r for r in results("concrete")}
    assert list(by_key) == ["most", "water", "week", "cold", "sealed", "middle"]
    assert all(r.deviation <= r.tolerance for r in by_key.values())
    assert [key for key, r in by_key.items() if r.derived] == ["water", "sealed"]
    assert f"{by_key['most'].measured:.4f}" == "0.6261"
    assert f"{by_key['water'].expected:.2f}" == "47.75"
    assert (f"{by_key['week'].expected:.3f}", f"{by_key['week'].measured:.3f}") == ("0.657", "0.796")
    assert f"{by_key['cold'].expected:.3f}" == f"{by_key['cold'].measured:.3f}" == "0.395"
    assert f"{by_key['sealed'].expected:.2f}" == "47.95"
    assert f"{by_key['middle'].measured:.1f}" == "40.3"
