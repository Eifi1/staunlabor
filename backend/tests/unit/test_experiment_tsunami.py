"""The wave nobody notices at sea. The engine against the figures its page states.

Every figure in the page's catalogue sentences is asserted here: 713 km/h over
4000 m of water and 50 over 20 m, 238 km of length become 17; 1.88 m by Green's law
from half a metre, 1.78 in the run, 0.93 at an edge with 0.43 running back; the
formula for waves of any length and the wave of the wind; the water's own speed and
the 9200 m³ on a metre of the shore; 15.0 hours from Chile to Hilo and the 4100 m
the real 14.8 mean; the grid's cells; the refusals; and the checks' figures held to
their words.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import shallow_water_wave, tsunami_crossing, tsunami_figures

pytestmark = pytest.mark.unit

m = shallow_water_wave
START = m.Tsunami()


def shown(**change: float | bool) -> m.TsunamiFigures:
    t = replace(START, **change)
    return tsunami_figures(t, tsunami_crossing(t))


@pytest.fixture(scope="module")
def start() -> m.TsunamiFigures:
    return shown()


def test_it_runs_at_713_km_h_over_4000_m_of_water_and_at_50_over_20_m(start: m.TsunamiFigures):
    assert f"{start.sea_speed:.0f}" == "198" and f"{3.6 * start.sea_speed:.0f}" == "713"
    assert f"{3.6 * start.coast_speed:.0f}" == "50"
    assert f"{3.6 * m.speed(4600):.0f}" == "765"
    assert f"{start.sea_length_km:.0f}" == "238" and f"{start.coast_length_km:.0f}" == "17"


def test_the_deep_sea_is_shallow_for_it_and_not_for_a_wave_of_the_wind(start: m.TsunamiFigures):
    # Long is a wave of more than twenty depths.
    assert 20 * START.sea_m / 1000 == 80 < start.sea_length_km
    assert f"{100 * (start.sea_speed / start.full_speed - 1):.1f}" == "0.2"
    k = m.wavenumber(m.WIND_S, 4000)
    assert f"{2 * math.pi / k:.0f}" == "100" and f"{3.6 * 2 * math.pi / m.WIND_S / k:.0f}" == "45"


@pytest.mark.parametrize(("period", "depth"), [(8, 4000), (8, 5), (1200, 4000), (0.5, 10), (3600, 5)])
def test_the_wavenumber_solves_the_formula_for_any_wave(period: float, depth: float):
    k = m.wavenumber(period, depth)
    assert 9.81 * k * math.tanh(k * depth) == pytest.approx((2 * math.pi / period) ** 2, rel=1e-12)
    # The energy's speed against the slope of ω over k.
    omega = [math.sqrt(9.81 * q * math.tanh(q * depth)) for q in (k * (1 - 1e-5), k * (1 + 1e-5))]
    assert m.energy_speed(period, depth) == pytest.approx((omega[1] - omega[0]) / (2e-5 * k), rel=1e-6)


def test_greens_law_makes_1_88_m_of_half_a_metre_and_a_sixteenth_of_the_depth_doubles(start: m.TsunamiFigures):
    assert f"{m.green(4000, 20):.2f}" == "3.76" and f"{start.green_m:.2f}" == "1.88"
    assert m.green(1600, 100) == pytest.approx(2, rel=1e-12)


def test_the_run_finds_every_case_between_the_edge_and_greens_law(start: m.TsunamiFigures):
    edge, steep = shown(rise_km=0.0), shown(rise_km=50.0)
    assert f"{edge.crest_m:.2f}" == "0.93" and f"{edge.back_m:.2f}" == "0.43"
    assert edge.crest_m == pytest.approx(edge.edge_m, rel=1e-12)
    # What goes on is what came in and what runs back together.
    assert edge.crest_m == pytest.approx(0.5 + edge.back_m, rel=1e-12)
    assert f"{steep.crest_m:.2f}" == "1.53" and f"{steep.back_m:.2f}" == "0.17"
    assert f"{start.crest_m:.2f}" == "1.78" and f"{start.back_m:.2f}" == "0.04"
    gentle = shown(rise_km=600.0, period_min=10.0)
    assert gentle.crest_m == pytest.approx(gentle.green_m, rel=0.01)
    assert edge.crest_m < steep.crest_m < start.crest_m < gentle.crest_m


def test_on_a_level_floor_the_steps_are_exact():
    t = replace(START, sea_m=1000.0, coast_m=1000.0, rise_km=100.0)
    run = tsunami_crossing(t)
    for n in (30, 200, len(run.levels) - 1):
        at = [m.incoming(t, (n - i) * run.step_s) for i in range(len(run.x_km))]
        assert run.levels[n] == pytest.approx(at, abs=1e-12)


@pytest.mark.parametrize(("rise", "missing"), [(0.0, 1e-12), (200.0, 0.006), (30.0, 0.025)])
def test_the_energy_that_comes_in_goes_on_or_back(rise: float, missing: float):
    t = replace(START, rise_km=rise)
    run = tsunami_crossing(t)
    out, near = m.speed(t.sea_m), m.speed(t.coast_m)
    came = sum(m.incoming(t, n * run.step_s) ** 2 for n in range(m.STEPS + 1)) * out
    on = sum(row[-1] ** 2 for row in run.levels) * near
    came_by = [m.incoming(t, (n - run.brink) * run.step_s) for n in range(len(run.levels))]
    back = sum((row[run.brink] - came_by[n]) ** 2 for n, row in enumerate(run.levels)) * out
    # What is missing is the wave's faint tail, still on its way as the run ends.
    assert 1 - missing <= (on + back) / came <= 1 + 1e-12


def test_the_crest_moves_on_by_one_cell_a_step_and_the_grid_reaches_the_coast():
    run = tsunami_crossing(START)
    assert run.step_s == 20
    assert f"{run.x_km[1] - run.x_km[0]:.1f}" == "4.0" and f"{1000 * (run.x_km[-1] - run.x_km[-2]):.0f}" == "280"
    assert 630 <= run.x_km[-1] < 630.3 and len(run.levels) == len(run.x_km) + m.STEPS
    for n in (40, 100, 300):
        row = run.levels[n]
        assert abs(row.index(max(row)) - (n - m.STEPS // 4)) <= 3
    assert run.x_km[run.ship] == pytest.approx(200, abs=2) and run.x_km[run.brink] <= 400 < run.x_km[run.brink + 1]


def test_the_ship_rises_by_2_6_mm_a_second_a_wind_wave_lifts_it_300_times_faster(start: m.TsunamiFigures):
    assert f"{1000 * start.lift:.1f}" == "2.6"
    # A sea of 2 m from trough to crest, 8 s: a crest of 1 m.
    assert round(2 * math.pi / m.WIND_S / start.lift, -1) == 300
    # From still water to the crest a quarter of the period.
    run = tsunami_crossing(START)
    ship = [row[run.ship] for row in run.levels]
    begins = next(n for n, level in enumerate(ship) if level > 1e-9)
    assert (ship.index(max(ship)) - begins) * run.step_s / 60 == pytest.approx(5, abs=0.4)


def test_the_water_flows_at_2_5_cm_a_second_at_sea_and_1_2_m_off_the_coast(start: m.TsunamiFigures):
    assert f"{100 * start.sea_current:.1f}" == "2.5" and f"{start.coast_current:.1f}" == "1.2"
    assert f"{start.water_m3:.2g}" == "9.2e+03"
    # The wind's wave over the same depth, its crest 1 m: a·λ/π.
    assert f"{2 / m.wavenumber(m.WIND_S, 20):.0f}" == "28"


def test_with_the_trough_first_the_sea_withdraws_for_ten_minutes_and_the_crest_comes_five_later():
    t = replace(START, trough_first=True)
    run = tsunami_crossing(t)
    coast = [row[-1] for row in run.levels]
    begins = next(n for n, level in enumerate(coast) if abs(level) > 1e-3)
    back = next(n for n in range(begins + 5, len(coast)) if coast[n] >= 0)
    assert (back - begins) * run.step_s / 60 == pytest.approx(10, abs=0.7)
    assert (coast.index(max(coast)) - back) * run.step_s / 60 == pytest.approx(5, abs=1)
    first = shown()
    assert tsunami_figures(t, run).crest_m == pytest.approx(-first.trough_m, rel=1e-12)


def test_it_stays_low_down_to_19_m_of_water(start: m.TsunamiFigures):
    assert f"{start.least_depth_m:.0f}" == "19" and start.share < m.SMALL
    at = m.least_depth(4000, 0.5)
    assert 0.5 * m.green(4000, at) == pytest.approx(m.SMALL * at, rel=1e-12)


def test_from_chile_to_hilo_it_takes_15_0_hours_and_14_8_mean_4100_m(start: m.TsunamiFigures):
    way = m.distance_km(m.VALDIVIA, m.HILO)
    assert f"{way:.0f}" == "10686" and round(way, -1) == 10_690
    # The same by the law of cosines.
    south, north, turn = math.radians(-38.24), math.radians(19.70556), math.radians(155.08583 - 73.05)
    cosine = math.sin(south) * math.sin(north) + math.cos(south) * math.cos(north) * math.cos(turn)
    assert way == pytest.approx(6371 * math.acos(cosine), rel=1e-6)
    assert f"{start.hilo_h:.1f}" == "15.0"
    assert round((way / 3.6 / 14.8) ** 2 / m.G, -2) == 4100


def test_a_wind_wave_gets_lower_first_while_the_tsunami_grows():
    assert f"{m.shoaling(1200, 4000, 20):.1f}" == "3.8" and f"{m.shoaling(m.WIND_S, 4000, 20):.2f}" == "0.92"
    assert m.shoaling(1200, 4000, 20) == pytest.approx(m.green(4000, 20), rel=0.005)
    assert m.shoaling(m.WIND_S, 4000, 5) == pytest.approx(1, abs=0.03)
    assert m.shoaling(m.WIND_S, 4000, 200) == pytest.approx(1, abs=1e-6)
    # It feels the floor from half its length on, some 50 m: 1 % lower there, never above by more than 3 % to 5 m.
    assert f"{math.pi / m.wavenumber(m.WIND_S, 4000):.0f}" == "50"
    assert f"{m.shoaling(m.WIND_S, 4000, 50):.2f}" == "0.99"


def test_the_place_and_the_depth_belong_together():
    for tau in (0.0, 1000.0, 2500.0, 5000.0, m.total_s(START)):
        x, here = m.place(START, tau)
        assert m.speed(m.depth_at(START, x)) == pytest.approx(here, rel=1e-9)
    assert m.place(START, m.total_s(START))[0] == pytest.approx(630, rel=1e-12)


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"sea_m": 900.0}, "1000 to 8000 m deep"),
        ({"coast_m": 4.0}, "5 to 1000 m deep"),
        ({"rise_km": -1.0}, "naught to 600 km"),
        ({"height_m": 0.0}, "0.01 to 5 m high"),
        ({"period_min": math.inf}, "5 to 60 minutes"),
    ],
)
def test_it_refuses_what_is_no_such_wave(change: dict[str, float], words: str):
    with pytest.raises(ValueError, match=words):
        replace(START, **change)


def test_it_refuses_a_depth_or_a_period_of_naught():
    with pytest.raises(ValueError, match="depth is above naught"):
        m.speed(0.0)
    with pytest.raises(ValueError, match="period is above naught"):
        m.wavenumber(0.0, 10.0)


def test_the_checks_hold_and_say_what_their_words_say():
    by = {r.key: r for r in results("tsunami")}
    assert set(by) == {"speed", "green", "edge", "long", "current", "hilo"}
    assert all(r.deviation <= r.tolerance for r in by.values())
    assert f"{by['speed'].measured:.1f}" == "764.7" and f"{by['green'].measured:.3f}" == "1.989"
    assert by["edge"].measured == pytest.approx(1.6, rel=1e-12)
    assert f"{by['long'].expected:.1f}" == "197.7" and f"{by['current'].expected:.2f}" == "1.32"
    assert f"{by['current'].measured:.2f}" == "1.30" and f"{by['hilo'].measured:.2f}" == "14.98"
    assert {key for key, r in by.items() if r.derived} == {"current", "hilo"}
