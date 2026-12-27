"""The engine of three wires instead of six against the physics its page states.

Every figure in the page's sentences is asserted here: three houses of 4 kW with 17.4 A each and nothing in the way back,
12 kW without a beat; 6, 3 and 1 kW with 19 A in the shared way back, less heat than on six wires, and 144, 261 and 316 V
once it is missing; 398 V between two wires, 199 V for two houses alike in a row. Kirchhoff's sum, the moments against the
figures and the refusals; and the checks.
"""

from __future__ import annotations

import math
from dataclasses import replace
from itertools import product

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import three_phase as e
from staunlabor.domain.experiments import threephase_figures, threephase_moment, threephase_phasors

pytestmark = pytest.mark.unit

PAGE = e.Setup()
UNLIKE = e.Setup("four", 6.0, 3.0, 1.0)
CUT = replace(UNLIKE, wires="three")
GRID = [e.Setup(w, *kw) for w in e.WIRES for kw in product((0.0, 0.5, 4.0, 12.0), repeat=3)]


def test_the_page_starts_with_six_wires_and_three_houses_alike():
    assert (PAGE.wires, PAGE.a_kw, PAGE.b_kw, PAGE.c_kw) == ("six", 4.0, 4.0, 4.0)
    f = threephase_figures(PAGE)
    assert [f"{i:.1f}" for i in f.currents] == ["17.4"] * 3
    assert f.heat_share == pytest.approx(1)
    assert f"{e.MOST_KW * 1000 / e.PHASE_V:.0f}" == "52"


@pytest.mark.parametrize("wires", e.WIRES)
def test_three_houses_alike_need_no_way_back_and_their_power_does_not_beat(wires: e.Wires):
    f = threephase_figures(replace(PAGE, wires=wires))
    assert f.sum_a < 1e-12
    assert (f.mean_w, f.lowest_v, f.highest_v) == (pytest.approx(12_000), pytest.approx(230), pytest.approx(230))
    assert f.swing_w < 1e-9
    assert f.heat_share == pytest.approx(1 if wires == "six" else 0.5)
    for step in range(24):
        now = threephase_moment(replace(PAGE, wires=wires), step / 24)
        assert abs(now.total) < 1e-12
        assert now.power_w == pytest.approx(12_000)


def test_at_the_first_wires_peak_the_two_others_carry_half_of_it_back():
    now = threephase_moment(PAGE, 0.0)
    assert [f"{i:.1f}" for i in now.currents] == ["24.6", "-12.3", "-12.3"]
    assert now.currents[0] == pytest.approx(math.sqrt(2) * threephase_figures(PAGE).currents[0])


def test_houses_that_differ_send_19_amperes_through_the_shared_way_back():
    f = threephase_figures(UNLIKE)
    assert [f"{i:.1f}" for i in f.currents] == ["26.1", "13.0", "4.3"]
    assert f"{f.sum_a:.0f}" == "19"
    assert f"{100 * f.heat_share:.0f}" == "71"
    assert (round(f.mean_w), f"{f.swing_w / 1000:.1f}") == (10_000, "4.4")


def test_without_a_way_back_the_voltages_go_apart():
    f = threephase_figures(CUT)
    assert [f"{v:.0f}" for v in f.volts] == ["144", "261", "316"]
    assert (f.lowest_v, f.highest_v) == (f.volts[0], f.volts[2])


def test_two_houses_alone_lie_in_a_row_between_two_wires():
    f = threephase_figures(e.Setup("three", 4.0, 4.0, 0.0))
    assert f"{f.lowest_v:.0f}" == f"{f.highest_v:.0f}" == "199"
    assert f"{f.between_v:.0f}" == "398"
    for a, b in ((6.0, 3.0), (0.5, 12.0)):
        pair = threephase_figures(e.Setup("three", a, b, 0.0))
        assert pair.volts[0] + pair.volts[1] == pytest.approx(math.sqrt(3) * 230)


def test_one_house_alone_stays_dark_without_a_way_back():
    f = threephase_figures(e.Setup("three", 0.0, 6.0, 0.0))
    assert f.mean_w == pytest.approx(0, abs=1e-9)
    assert (f.lowest_v, f.sum_a) == (pytest.approx(0, abs=1e-9), pytest.approx(0, abs=1e-9))
    with_it = threephase_figures(e.Setup("four", 0.0, 6.0, 0.0))
    assert with_it.sum_a == pytest.approx(with_it.currents[1])
    assert with_it.heat_share == pytest.approx(1)


def test_the_shared_way_back_never_carries_more_than_the_strongest_wire():
    for setup in GRID:
        f = threephase_figures(setup)
        if setup.wires == "three":
            assert f.sum_a < 1e-9, setup
            assert max(f.volts) <= f.between_v + 1e-9, setup
        else:
            assert f.sum_a <= max(f.currents) + 1e-9, setup
        if f.heat_share is not None:
            assert f.heat_share <= 1 + 1e-12, setup


def test_the_moments_of_a_cycle_give_the_figures():
    n = 360
    for setup in (UNLIKE, CUT, e.Setup("four", 0.0, 2.0, 12.0)):
        f = threephase_figures(setup)
        run = [threephase_moment(setup, i / n) for i in range(n)]
        for k in range(3):
            assert math.sqrt(sum(m.currents[k] ** 2 for m in run) / n) == pytest.approx(f.currents[k])
        assert math.sqrt(sum(m.total**2 for m in run) / n) == pytest.approx(f.sum_a, abs=1e-9)
        assert sum(m.power_w for m in run) / n == pytest.approx(f.mean_w)
        assert max(m.power_w for m in run) == pytest.approx(f.mean_w + f.swing_w, rel=1e-3)


def test_one_houses_power_beats_between_naught_and_twice_its_mean():
    alone = e.Setup("four", 4.0, 0.0, 0.0)
    f = threephase_figures(alone)
    assert f.swing_w == pytest.approx(f.mean_w) == pytest.approx(4000)
    assert threephase_moment(alone, 0.25).power_w == pytest.approx(0, abs=1e-9)
    assert threephase_moment(alone, 0.0).power_w == pytest.approx(8000)


def test_the_arrows_are_the_currents():
    drawn, f = threephase_phasors(CUT), threephase_figures(CUT)
    assert [math.hypot(*i) for i in drawn.currents] == pytest.approx(f.currents)
    assert [math.hypot(*v) for v in drawn.volts] == pytest.approx(f.volts)


def test_nobody_at_home():
    for wires in e.WIRES:
        f = threephase_figures(e.Setup(wires, 0.0, 0.0, 0.0))
        assert (f.mean_w, f.sum_a, f.heat_share, f.lowest_v, f.highest_v) == (0, 0, None, None, None)


def test_it_refuses_what_makes_no_sense():
    with pytest.raises(ValueError, match="the wires one of"):
        e.Setup("five")  # type: ignore[arg-type]
    for bad in (-0.1, 12.1, math.nan):
        with pytest.raises(ValueError, match="0 to 12 kW"):
            e.Setup("four", 4.0, bad, 4.0)
    with pytest.raises(ValueError, match="a number"):
        threephase_moment(PAGE, math.inf)


def test_the_checks_hold():
    found = {r.key: r for r in results("threephase")}
    assert list(found) == ["alike", "unlike", "between", "steady", "half", "missing"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert f"{found['unlike'].expected:.2f}" == "18.95"
    assert f"{found['between'].expected:.1f}" == "398.4"
    assert f"{found['missing'].expected:.1f}" == "316.2"
    assert found["steady"].expected == pytest.approx(12_000)
    assert f"{e.PHASE_V**2 / 4000:.1f}" == "13.2"
    # Millman's point: how far it is moved, along and across the first winding's arrow.
    drawn = threephase_phasors(CUT).volts[0]
    assert (f"{e.PHASE_V - drawn[0]:.1f}", f"{abs(drawn[1]):.1f}") == ("92.0", "39.8")
