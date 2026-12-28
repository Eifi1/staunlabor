"""The mill that turns the wrong way: the engine against the numbers its page states and against the papers they come from.

Every figure in the page's sentences is asserted here: the gas's push a hundred times the light's, the pressures between which the wheel
turns, the best one and the fastest, the pressure where the light would win, the measured mill of 200 turns a minute; the papers' tables; the
rim; the way to the end speed; the refusals; the check cases.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import crookes_radiometer as engine
from staunlabor.domain.experiments import lightmill_figures as figures
from staunlabor.domain.experiments import lightmill_spin as spin
from staunlabor.domain.experiments.crookes_radiometer import Setup

pytestmark = pytest.mark.unit

START = Setup()
FREE = Setup(friction_nnm=0.0)
#: Every pressure of the slider, two hundred to a power of ten.
PRESSURES = [10 ** (i / 200) for i in range(-600, 601)]


def at(pressure: float, setup: Setup = START):
    return figures(replace(setup, pressure_pa=pressure))


def test_the_gas_pushes_a_hundred_times_as_hard_as_the_light_and_the_other_way():
    f = figures(START)
    assert (round(f.gas_nn), round(f.light_nn, 2)) == (62, 0.59)
    assert f.gas_nn / f.light_nn == pytest.approx(100, abs=5)
    assert (round(f.rpm), round(f.settle_s)) == (14, 31)
    # 3 Pa against the air outside, and how far a molecule flies there.
    assert 101_325 / START.pressure_pa == pytest.approx(34_000, rel=0.01)
    assert round(f.free_path_mm, 1) == 2.2


def test_light_presses_twice_as_hard_on_the_mirror():
    black = 1000 / engine.LIGHT_M_S
    assert (round(1e6 * black, 1), round(2e6 * black, 1)) == (3.3, 6.7)
    area = math.pi * 0.0075**2
    assert figures(START).light_nn == pytest.approx(1e9 * area * (2 * black - black))


def test_the_wheel_turns_only_between_a_fifth_of_a_pascal_and_two_hundred():
    turning = [p for p in PRESSURES if at(p).rpm > 0]
    assert round(turning[0], 1) == 0.2
    assert turning[-1] == pytest.approx(200, rel=0.05)
    # With no gap in between.
    assert len(turning) == PRESSURES.index(turning[-1]) - PRESSURES.index(turning[0]) + 1
    assert all(at(p).rpm == 0 for p in PRESSURES if not turning[0] <= p <= turning[-1])


def test_the_push_is_greatest_at_three_pascals_and_the_speed_at_half_of_it():
    assert round(figures(START).best_pa, 1) == 3.3
    assert max(PRESSURES, key=lambda p: at(p).gas_nn) == pytest.approx(3.255, abs=0.03)
    fastest = max(PRESSURES, key=lambda p: at(p).rpm)
    assert (round(fastest, 1), round(at(fastest).rpm)) == (1.5, 15)
    # The way between two hits there, against the vane's diameter.
    assert round(at(3.255).free_path_mm / 15, 2) == 0.14
    # Flat on top: at a Knudsen number of 0.1 the push is still 98 % of the greatest.
    thinner = 1000 * engine.VISCOSITY * math.sqrt(math.pi * engine.GAS_J_KG_K * engine.ROOM_K / 2) / 1.5
    assert at(thinner).gas_nn / at(3.255).gas_nn == pytest.approx(0.98, abs=0.005)


def test_without_a_bearing_the_light_wins_where_hardly_any_air_is_left():
    assert at(0.0079, FREE).rpm > 0 > at(0.0078, FREE).rpm
    f = at(0.001, FREE)
    assert round(f.rpm, -1) == -140
    assert f.settle_s / 3600 == pytest.approx(8.2, abs=0.05)
    # The ordinary bearing lets neither of them turn the wheel there.
    assert at(0.001).rpm == 0
    assert at(0.001).needed_nn / at(0.001).light_nn == pytest.approx(21, abs=0.5)


def test_the_mill_of_200_turns_a_minute_needs_some_five_kelvin():
    f = at(1.0, Setup(gap_k=5.0))
    assert (round(f.rpm, -1), round(4e-3 * f.gas_nn, 1)) == (200, 1.8)
    # From half a kelvin, the most that was measured, no pressure gives it more than 21, even without a bearing.
    assert round(max(at(p, FREE).rpm for p in PRESSURES)) == 21


def test_the_wheel_turns_the_way_of_the_push_that_beats_the_other_and_the_bearing_together():
    ways = set()
    for pressure in PRESSURES[::20]:
        for vane in (10.0, 15.0, 30.0):
            for friction in (0.0, 0.1, 1.0, 3.0):
                f = figures(Setup(pressure, 1000.0, 0.5, vane, friction))
                way = (f.gas_nn > f.light_nn + f.needed_nn) - (f.light_nn > f.gas_nn + f.needed_nn)
                assert (f.rpm > 0) - (f.rpm < 0) == way
                ways.add(way)
    assert ways == {-1, 0, 1}


def test_a_usual_vane_of_one_square_centimetre_would_be_a_disc_of_11_mm():
    # "typically a 0.1 mm thick, 1 cm2 square mica plate" (Scandurra, arXiv physics/0402011).
    assert round(2 * math.sqrt(100 / math.pi)) == 11


def test_the_rim_narrows_as_the_air_gets_denser():
    assert [round(at(p).rim_mm, 2) for p in (10, 100)] == [0.86, 0.09]
    assert at(1).rim_mm == 7.5
    # The paper's own line, κ up to 0.1, a·κ + b.
    for p in (10, 30, 100):
        assert at(p).rim_mm / 7.5 == pytest.approx(1.1463 * at(p).kappa - 1.4169e-3, abs=0.0015)


def test_matched_by_its_heat_the_air_would_be_some_1_4_times_as_thin():
    # Air's Prandtl number, 0.71; the BGK equation's is one.
    assert pytest.approx(1.4, abs=0.02) == 1 / 0.71


def test_the_papers_tables_come_out_and_the_drag_as_in_the_paper_before():
    thin = engine.VISCOSITY * engine.THERMAL_M_S / 0.0075
    for kappa, push, speed in engine.TABLE:
        f = at(thin / kappa, FREE)
        assert f.kappa == pytest.approx(kappa)
        assert f.gas_nn == pytest.approx(1e9 * 0.5 * thin / kappa * 0.0075**2 * 0.5 / 293.15 * push)
        free = f.rpm * math.pi / 30 * 0.02 * f.gas_nn / (f.gas_nn - f.light_nn)
        assert free / engine.THERMAL_M_S / (0.5 / 293.15) == pytest.approx(speed / 100)
    drags = {
        0.02: 0.3160,
        0.05: 0.7710,
        0.1: 1.4815,
        0.2: 2.7320,
        0.5: 5.3814,
        1: 7.7308,
        2: 9.7148,
        5: 11.3465,
        10: 11.9809,
    }
    for kappa, push, speed in engine.TABLE:
        if kappa in drags:
            assert push / (2 * speed / 100) == pytest.approx(drags[kappa], rel=5e-4)
    assert engine.LIMITS[0] / (2 * engine.LIMITS[1] / 100) == pytest.approx(math.sqrt(math.pi) * (math.pi + 4))


def test_the_curve_between_the_rows_is_smooth_and_only_rises():
    pushes = [at(p).gas_nn / p for p in PRESSURES]
    assert pushes == sorted(pushes, reverse=True)
    # At either end of the table no step.
    thin = engine.VISCOSITY * engine.THERMAL_M_S / 0.0075
    for kappa in (0.02, 10.0):
        assert at(thin / kappa * 0.9999).gas_nn == pytest.approx(at(thin / kappa * 1.0001).gas_nn, rel=1e-3)


def test_the_air_is_as_viscous_and_its_molecules_fly_as_far_as_tables_say():
    assert round(1e6 * engine.VISCOSITY, 1) == 18.2
    # 64 to 68 nm in full air (Wikipedia, "Mean free path").
    assert 64 < 1e6 * figures(START).free_path_mm * 3 / 101_325 < 68


def test_the_wheel_closes_in_on_its_end_speed_from_either_side():
    f = figures(START)
    assert spin(START, 0.0, f.settle_s) == pytest.approx(f.rpm * (1 - math.exp(-1)))
    assert spin(START, 0.0, 1e4) == pytest.approx(f.rpm)
    assert spin(START, 60.0, 1e4) == pytest.approx(f.rpm)
    # Many small steps are one great one.
    rpm = 0.0
    for _ in range(600):
        rpm = spin(START, rpm, 1 / 60)
    assert rpm == pytest.approx(spin(START, 0.0, 10.0))


def test_in_the_dark_the_wheel_comes_to_rest_and_stays_there():
    dark = Setup(light_w_m2=0.0)
    f = figures(dark)
    assert (f.gas_nn, f.light_nn, f.rpm) == (0, 0, 0)
    speeds = [spin(dark, 14.0, t) for t in range(0, 200, 5)]
    assert speeds == sorted(speeds, reverse=True)
    assert speeds[-1] == 0.0
    assert spin(dark, -14.0, 200) == 0.0
    assert spin(START, -5.0, 200) == 0.0 < spin(START, 0.0, 1.0)


def test_the_sliders_ends_give_an_answer():
    for p in engine.PRESSURE_PA:
        for vane in engine.VANE_MM:
            for gap in engine.GAP_K:
                for friction in engine.FRICTION_NNM:
                    f = figures(Setup(p, 1000.0, gap, vane, friction))
                    assert all(math.isfinite(v) for v in vars(f).values())
                    assert 0 < f.rim_mm <= vane / 2


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"pressure_pa": 0.0}, "pressure"),
        ({"pressure_pa": 1001.0}, "pressure"),
        ({"light_w_m2": -1.0}, "light"),
        ({"gap_k": 5.1}, "warmth"),
        ({"vane_mm": 5.0}, "vane"),
        ({"friction_nnm": math.nan}, "friction"),
    ],
)
def test_a_mill_out_of_bounds_is_refused(change, words):
    with pytest.raises(ValueError, match=words):
        replace(START, **change)


def test_time_does_not_run_backwards():
    with pytest.raises(ValueError, match="time"):
        spin(START, 0.0, -1.0)


def test_the_check_cases_hold():
    rows = results("lightmill")
    assert len(rows) == 6
    for row in rows:
        assert row.deviation <= row.tolerance, row.key
