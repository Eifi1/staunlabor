"""The engine of the asteroid that flies apart against the physics its page states.

Every figure in the page's sentences is asserted here: the barrier of 2.20 h at 2250 kg/m³ whatever the size, 3.30 h at
1000 and 1.65 h at 4000; the kilometre ball's pull, a thirty-thousandth of the Earth's, and its ground at 0.40 m/s; the escape
at 1.56 h; 1950 DA with 36 Pa, its stones 2.47 radii out and back after 5.8 h; the same 36 Pa on ten metres at 1.8 minutes;
2025 MN45 with 0.22 MPa, some 6000 times as much; Bennu's 3.03 h and the 650 000 years; the refusals, and the checks.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import asteroid_spin_limit as engine
from staunlabor.domain.experiments import rubblepile_figures
from tests.unit.written_files import words_of

pytestmark = pytest.mark.unit

PAGE = engine.Asteroid()
DA = engine.Asteroid(density=1700.0, diameter_m=1300.0, period_h=2.1216)
BENNU = engine.Asteroid(density=1190.0, diameter_m=490.0, period_h=4.296)
#: What the sources say and the page repeats, beside the engine: the strength found in 1950 DA's core, Pa (Hirabayashi and
#: Scheeres, arXiv:1411.5926), and by how much Bennu's turn shortens (Wikipedia, "101955 Bennu"), s in a hundred years.
DA_CORE_PA = (75, 85)
BENNU_S_A_CENTURY = 1.0
#: Above this size hardly any asteroid turns faster than once in so many hours: "Asteroids of size larger than 150 m
#: generally do not have rotation periods smaller than 2.2 hours" (Chang et al., arXiv:1407.8264, abstract).
MEASURED_ABOVE_M, MEASURED_H = 150, 2.2
#: The highest published strength for 2025 MN45: "roughly 9 megapascals" (Wikipedia, "2025 MN45", after Greenstreet et
#: al., ApJL 996, L33, 2026).
MN45_MPA = 9


def test_the_page_starts_with_a_kilometre_of_rubble_turning_once_in_four_hours():
    assert (PAGE.density, PAGE.diameter_m, PAGE.period_h) == (2250.0, 1000.0, 4.0)
    f = rubblepile_figures(PAGE)
    assert (f"{f.barrier_h:.2f}", f"{f.escape_h:.2f}") == ("2.20", "1.56")
    assert (f.glue_pa, f.highest, f.back_h) == (0.0, None, None)
    assert f"{f.gravity / f.needed:.1f}" == "3.3"


def test_the_barrier_hangs_on_the_density_alone():
    for diameter in engine.DIAMETER_M:
        assert rubblepile_figures(replace(PAGE, diameter_m=diameter)).barrier_h == rubblepile_figures(PAGE).barrier_h
    said = {1000.0: "3.30", 2250.0: "2.20", 4000.0: "1.65"}
    assert {d: f"{rubblepile_figures(replace(PAGE, density=d)).barrier_h:.2f}" for d in said} == said
    # Four times as dense, half the time.
    assert engine.barrier_rad_s(4000) == pytest.approx(2 * engine.barrier_rad_s(1000))


def test_a_kilometre_of_rubble_pulls_a_thirty_thousandth_as_hard_as_the_earth():
    f = rubblepile_figures(PAGE)
    assert f"{1000 * f.gravity:.2f}" == "0.31"
    assert round(9.81 / f.gravity, -3) == 31_000
    at = rubblepile_figures(replace(PAGE, period_h=2.2))
    assert f"{at.ground_m_s:.2f}" == "0.40"


def test_gravity_and_need_are_equal_at_the_barrier():
    for density in (800.0, 2250.0, 4000.0):
        limit = 2 * math.pi / engine.barrier_rad_s(density) / 3600
        f = rubblepile_figures(engine.Asteroid(density, 300.0, limit))
        assert f.needed == pytest.approx(f.gravity, rel=1e-12)
        assert f.glue_pa == pytest.approx(0, abs=1e-9)


def test_1950_da_needs_36_pascals_and_its_loose_stones_come_back_after_5_8_hours():
    f = rubblepile_figures(DA)
    assert (f"{f.barrier_h:.2f}", f"{f.glue_pa:.0f}", f"{f.highest:.2f}", f"{f.back_h:.1f}") == (
        "2.53",
        "36",
        "2.47",
        "5.8",
    )
    assert f"{f.ground_m_s:.2f}" == "0.53"
    # The mean over a cut is the least: the paper's core needs twice as much.
    assert 2 < DA_CORE_PA[0] / f.glue_pa < DA_CORE_PA[1] / f.glue_pa < 2.4


def test_the_glue_of_1950_da_holds_ten_metres_at_1_8_minutes():
    glue = rubblepile_figures(DA).glue_pa
    assert f"{60 * engine.fastest_h(1700, 10, glue):.1f}" == "1.8"
    assert engine.fastest_h(1700, 1300, glue) == pytest.approx(2.1216)
    # Ten times the size asks for a hundred times the strength.
    assert engine.needed_pa(1700, 1000, 1) == pytest.approx(100 * engine.needed_pa(1700, 100, 1))

    # With weak lunar soil's strength: the page's kilometre, and ten metres of the same rubble.
    said = {1000.0: "1.51", 100.0: "0.21", 10.0: "0.02"}
    assert {d: f"{rubblepile_figures(replace(PAGE, diameter_m=d)).glued_h:.2f}" for d in said} == said


def test_2025_mn45_needs_a_fifth_of_a_megapascal_six_thousand_times_as_much():
    diameter, period = engine.ASTEROIDS["2025 MN45"]
    assert (diameter, period * 60) == (710.0, pytest.approx(1.88))
    needs = engine.needed_pa(PAGE.density, diameter, period)
    assert f"{needs / 1e6:.2f}" == "0.22"
    assert round(needs / rubblepile_figures(DA).glue_pa, -3) == 6000
    # Far below what is published: the mean over the cut is the least.
    assert round(MN45_MPA * 1e6 / needs) == 41


def test_the_words_state_what_the_sources_measured():
    model = words_of("en")["experiments"]["rubblepile"]["model"]
    model = {key: text.replace("\u00a0", " ") for key, text in model.items()}
    assert f"larger than some {MEASURED_ABOVE_M} m" in model["barrier_numbers"]
    assert f"once in {MEASURED_H} hours" in model["barrier_numbers"]
    assert f"{rubblepile_figures(PAGE).barrier_h:.1f}" == str(MEASURED_H)
    assert "{} to {} Pa".format(*DA_CORE_PA) in model["glue_numbers"]
    assert f"up to about {MN45_MPA} MPa" in model["glue_numbers"]


def test_the_chart_s_asteroids_stand_where_the_page_says():
    limit = rubblepile_figures(PAGE).barrier_h
    slow = {name for name, (_, period) in engine.ASTEROIDS.items() if period > limit}
    assert slow == {"Vesta", "Itokawa", "Bennu"}
    beyond_lunar = {
        name for name, (d, p) in engine.ASTEROIDS.items() if engine.needed_pa(PAGE.density, d, p) > engine.LUNAR_PA
    }
    assert beyond_lunar == {"2001 OE84", "2025 MN45", "2010 JL88"}


def test_bennu_would_be_at_its_barrier_in_some_650_000_years():
    """The turn rate grows evenly under an even push, so the turn shortens by 1 s a century now and by less later."""
    limit = rubblepile_figures(BENNU).barrier_h
    assert f"{limit:.2f}" == "3.03"
    now = BENNU.period_h * 3600
    rate = BENNU_S_A_CENTURY / 100 / now**2  # turns a second, a year
    years = (1 / (limit * 3600) - 1 / now) / rate
    assert round(years, -4) == 650_000


@pytest.mark.parametrize("period", [2.1, 1.8, 1.57, 1.55, 1.2, 1.0])
def test_the_loosened_stone_follows_newtons_law(period):
    rock = replace(PAGE, period_h=period)
    limit = engine.barrier_rad_s(rock.density) * 3600
    x, y, vx, vy = 1.0, 0.0, 0.0, 2 * math.pi / period
    steps, hours = 40_000, 6.0
    dt = hours / steps
    for k in range(steps):  # leapfrog
        pull = -(limit**2) / math.hypot(x, y) ** 3
        vx, vy = vx + pull * x * dt / 2, vy + pull * y * dt / 2
        x, y = x + vx * dt, y + vy * dt
        pull = -(limit**2) / math.hypot(x, y) ** 3
        vx, vy = vx + pull * x * dt / 2, vy + pull * y * dt / 2
        if (k + 1) % 10_000 == 0:
            at = engine.stone(rock, (k + 1) * dt)
            assert (at.x, at.y) == pytest.approx((x, y), abs=1e-5 * math.hypot(x, y))


def test_a_stone_stays_on_the_ground_below_the_barrier_and_comes_back_above_it():
    for hours in (0.0, 1.0, 7.3):
        at = engine.stone(PAGE, hours)
        assert (at.x, at.y) == pytest.approx((math.cos(math.pi / 2 * hours), math.sin(math.pi / 2 * hours)))
    f = rubblepile_figures(DA)
    top, back = engine.stone(DA, f.back_h / 2), engine.stone(DA, f.back_h)
    assert (top.x, top.y) == pytest.approx((-f.highest, 0), abs=1e-6)
    assert (back.x, back.y) == pytest.approx((1, 0), abs=1e-6)


def test_from_the_escape_on_the_stone_is_gone_for_good():
    limit = rubblepile_figures(PAGE).escape_h
    assert rubblepile_figures(replace(PAGE, period_h=limit * 1.001)).highest > 490
    gone = replace(PAGE, period_h=limit * 0.999)
    assert rubblepile_figures(gone).highest is None and rubblepile_figures(gone).back_h is None
    far = [math.hypot(at.x, at.y) for at in (engine.stone(gone, h) for h in (10, 100, 1000, 10_000))]
    assert far == sorted(far) and far[-1] > 500


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"density": 700.0}, "800 to 4000"),
        ({"diameter_m": 20_000.0}, "10 to 10000 m"),
        ({"period_h": 0.9}, "1 to 12 hours"),
        ({"period_h": math.nan}, "1 to 12 hours"),
    ],
)
def test_an_asteroid_out_of_bounds_is_refused(change, says):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_a_time_before_the_start_and_strange_sizes_are_refused():
    with pytest.raises(ValueError, match="naught or more"):
        engine.stone(PAGE, -1)
    with pytest.raises(ValueError, match="strength is naught or more"):
        engine.fastest_h(2000, 100, -1)
    for args in ((0, 100, 1), (2000, 0, 1), (2000, 100, math.inf)):
        with pytest.raises(ValueError, match="more than naught"):
            engine.needed_pa(*args)


def test_the_checks_say_what_their_tiles_say():
    checked = {r.key: r for r in results("rubblepile")}
    assert all(r.deviation <= r.tolerance for r in checked.values()), checked
    said = {
        "barrier": "2.087",
        "satellite": "0.397",
        "escape": "1.556",
        "boulder": "0.015",
        "orbit": "2.472",
        "halves": "36.178",
    }
    assert {key: f"{checked[key].expected:.3f}" for key in said} == said


def test_the_figures_worked_by_hand_in_the_checks_words():
    pull = engine.barrier_rad_s(2250) ** 2 * 500**3  # G·M
    assert f"{pull / 6.6743e-11:.3e}" == "1.178e+12"
    assert f"{math.sqrt(2 * pull / 500):.3f}" == "0.561"
    assert f"{3600 * rubblepile_figures(PAGE).escape_h:.0f}" == "5602"
    dense = rubblepile_figures(engine.Asteroid(2400.0, 1298.0, 2.1216))
    assert [f"{4000 * part:.3f}" for part in (dense.needed, dense.gravity)] == ["1.757", "1.742"]
    assert f"{math.sqrt(2):.2f}" == "1.41"


def test_the_page_s_other_settings_say_what_its_test_expects():
    two = rubblepile_figures(replace(PAGE, period_h=2.0, diameter_m=10_000.0))
    assert (f"{two.highest:.2f}", f"{two.back_h:.1f}") == ("1.53", "3.1")
    dense = rubblepile_figures(engine.Asteroid(4000.0, 10_000.0, 2.0))
    assert f"{dense.gravity / dense.needed:.1f}" == "1.5"
