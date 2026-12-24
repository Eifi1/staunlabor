"""The lithium cell's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: what a gram of
graphite and of cobalt oxide holds, 1.04 g of lithium for 4 Ah, two in ten
thousand lost a round, 42 minutes to 80 per cent and 50 for the rest, twice the
current not twice as fast, the energy, the phone that stops with lithium left;
the fits' ends; the steady voltage's time by another way; the refusals; and the
checks' figures held to their words.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import lithium_cell as cell
from staunlabor.domain.experiments import lithium_figures

pytestmark = pytest.mark.unit

PAGE = cell.Phone()
WAY = cell.course(PAGE)
#: What whole cells store, Wikipedia's "Lithium-ion battery", infobox: "Standard: 160 - 300 W.h/kg".
WHOLE_CELLS_WH_KG = (160, 300)
#: The same encyclopaedia's "Lifespan of lithium-ion batteries": "expected to lose irreversibly around 20% of
#: their cyclable charge in 3–5 years or 1000–2000 cycles at 25 °C".
FIFTH_LOST_AFTER = (1000, 2000)
#: The graphite the cell needs, g: 4 Ah over what a gram holds and the share of its places that fill.
GRAPHITE_G = cell.CAPACITY_AH * 1000 / (cell.capacity_mah_g(cell.C6_G_MOL) * (cell.GRAPHITE_FULL - cell.GRAPHITE_EMPTY))


def _minutes(phone: cell.Phone) -> tuple[float | None, float]:
    f = lithium_figures(phone, cell.course(phone))
    return (None if f.eighty_s is None else f.eighty_s / 60, f.end_s / 60)


def test_the_page_starts_at_a_tenth_with_4_amperes_into_a_cell_of_4_ampere_hours():
    assert cell.Phone("charge", 4.0, 0.05, 0.1) == PAGE
    assert cell.CAPACITY_AH * 3600 == 14_400.0 and cell.LIMIT_V == 4.1 and cell.LOW_V == 3.0 and cell.END_SHARE == 0.03
    assert cell.COBALT_EMPTY == 0.95 and cell.COBALT_FULL == 0.45
    assert cell.GRAPHITE_EMPTY == 0.02 and cell.GRAPHITE_FULL == 0.87


def test_a_gram_of_graphite_holds_372_mah_and_of_cobalt_oxide_274_half_of_it_137():
    assert f"{cell.capacity_mah_g(cell.C6_G_MOL):.0f}" == "372"
    assert f"{cell.C6_G_MOL:.1f}" == "72.1" and cell.LCO_G_MOL == 97.87
    assert f"{cell.capacity_mah_g(cell.LCO_G_MOL):.0f}" == "274"
    assert f"{cell.capacity_mah_g(cell.LCO_G_MOL) / 2:.0f}" == "137"


def test_one_gram_of_lithium_goes_across_nine_times_ten_to_the_22_ions():
    assert f"{cell.lithium_g(cell.CAPACITY_AH):.2f}" == "1.04"
    ions = cell.CAPACITY_AH * 3600 / cell.E_C
    assert f"{ions:.1e}" == "9.0e+22"
    # As many ions as electrons, a mole of either F coulombs.
    assert cell.lithium_g(cell.CAPACITY_AH) / cell.LI_G_MOL * 6.02214076e23 == pytest.approx(ions, rel=1e-9)
    assert f"{cell.moment(PAGE, WAY, 0.0).ions_per_s:.1e}" == "2.5e+19"
    # The cobalt oxide holds twice as much: the other half stays.
    held = cell.cobalt_g() / cell.LCO_G_MOL * cell.LI_G_MOL
    assert held == pytest.approx(2 * cell.lithium_g(cell.CAPACITY_AH), rel=1e-12)


def test_the_cell_needs_29_g_of_cobalt_oxide_and_13_g_of_graphite_and_stores_15_wh():
    assert f"{cell.cobalt_g():.0f}" == "29" and f"{GRAPHITE_G:.0f}" == "13"
    assert f"{cell.stored_wh(1.0):.1f}" == "15.1"
    per_kg = 1000 * cell.stored_wh(1.0) / (cell.cobalt_g() + GRAPHITE_G)
    # Above whole cells' 160 to 300 Wh/kg: only the two shelves are weighed.
    assert f"{per_kg:.0f}" == "361" and per_kg > WHOLE_CELLS_WH_KG[1]
    by_hand = sum(cell.open_v((k + 0.5) / 5000) for k in range(5000)) / 5000 * cell.CAPACITY_AH
    assert cell.stored_wh(1.0) == pytest.approx(by_hand, rel=1e-5)
    assert cell.stored_wh(0.0) == 0.0


def test_no_lithium_is_made_or_lost_on_the_way_across():
    cobalt = cell.cobalt_g() / cell.LCO_G_MOL
    graphite = GRAPHITE_G / cell.C6_G_MOL
    total = [cobalt * cell.cobalt_taken(z / 10) + graphite * cell.graphite_taken(z / 10) for z in range(11)]
    assert total == pytest.approx([total[0]] * 11, rel=1e-12)


def test_at_rest_the_voltage_only_rises_with_the_level_from_3_27_to_4_10_v():
    volts = [cell.open_v(k / 2000) for k in range(2001)]
    assert all(b > a for a, b in itertools.pairwise(volts))
    assert f"{volts[0]:.2f}" == "3.27" and f"{volts[1000]:.2f}" == "3.73" and f"{volts[-1]:.2f}" == "4.10"
    assert volts[-1] > cell.LIMIT_V
    assert cell.open_v(cell.level_at(3.8)) == pytest.approx(3.8, abs=1e-12)
    assert cell.level_at(2.0) == 0.0 and cell.level_at(5.0) == 1.0


def test_from_10_to_80_percent_in_42_minutes_and_the_rest_in_another_50():
    f = lithium_figures(PAGE, WAY)
    assert f.eighty_s == pytest.approx(0.7 * 4 * 3600 / 4, rel=1e-12)
    assert f"{f.eighty_s / 60:.0f}" == "42" and f"{f.end_s / 60:.0f}" == "92"
    assert f"{(f.end_s - f.eighty_s) / 60:.0f}" == "50"
    assert f.limit_s is not None and f"{f.limit_s / 60:.0f}" == "42"
    assert f"{100 * f.end_level:.0f}" == "99" and f.ended == "full"
    # An hour in, a fifth of the current is left.
    hour = cell.moment(PAGE, WAY, 3600.0)
    assert f"{hour.current_a:.1f}" == "0.8" and hour.volts == pytest.approx(cell.LIMIT_V, abs=1e-12)
    assert f"{100 * hour.level:.0f}" == "94"


def test_twice_the_current_is_not_twice_as_fast():
    eighty, end = _minutes(cell.Phone(current_a=8.0))
    assert eighty is not None and f"{eighty:.0f}" == "25" and f"{end:.0f}" == "65"
    way = cell.course(cell.Phone(current_a=8.0))
    assert way.limit_s is not None and f"{way.limit_s / 60:.0f}" == "7"


def test_twice_the_resistance_brings_the_limit_after_15_minutes_and_the_end_after_130():
    aged = cell.Phone(resistance_ohm=0.1)
    way = cell.course(aged)
    assert way.limit_s is not None and f"{way.limit_s / 60:.0f}" == "15"
    assert f"{way.end_s / 60:.0f}" == "130"


def test_the_held_voltage_s_time_is_the_integral_over_the_level():
    for phone in (PAGE, cell.Phone(current_a=8.0, resistance_ohm=0.12, start=0.0), cell.Phone(current_a=0.5)):
        way = cell.course(phone)
        assert way.limit_s is not None
        a, b, n = cell.level_after(way, way.limit_s), way.end_level, 20_000
        step = (b - a) / n
        charge = cell.CAPACITY_AH * 3600
        held = sum(phone.resistance_ohm * charge / (cell.LIMIT_V - cell.open_v(a + (k + 0.5) * step)) for k in range(n))
        assert way.end_s - way.limit_s == pytest.approx(held * step, rel=2e-4)


def test_a_charge_never_passes_its_limit_and_its_current_only_falls():
    for phone in (PAGE, cell.Phone(current_a=8.0, resistance_ohm=0.12, start=0.0), cell.Phone(current_a=0.5)):
        way = cell.course(phone)
        seen = [cell.moment(phone, way, way.end_s * k / 500) for k in range(500)]
        assert all(m.volts <= cell.LIMIT_V + 1e-12 for m in seen)
        assert all(b.current_a <= a.current_a + 1e-12 for a, b in itertools.pairwise(seen))
        assert all(b.level > a.level for a, b in itertools.pairwise(seen))
        assert cell.moment(phone, way, way.end_s).current_a == 0.0


def test_in_use_the_lithium_comes_back_at_the_same_pace():
    use = cell.Phone(mode="use", current_a=1.0, start=1.0)
    way = cell.course(use)
    assert way.end_s == pytest.approx(4 * 3600.0, rel=1e-12) and way.ended == "empty" and way.end_level == 0.0
    assert cell.moment(use, way, 7200.0).level == pytest.approx(0.5, rel=1e-12)
    assert lithium_figures(use, way).eighty_s is None and way.limit_s is None


def test_a_heavy_draw_on_a_high_resistance_stops_with_84_percent_left():
    heavy = cell.Phone(mode="use", current_a=8.0, resistance_ohm=0.12, start=1.0)
    way = cell.course(heavy)
    assert way.ended == "low" and f"{100 * way.end_level:.0f}" == "84"
    # Asked for less, the same cell gives all of it.
    assert cell.course(cell.Phone(mode="use", current_a=2.0, resistance_ohm=0.12, start=1.0)).ended == "empty"
    # Half full it does not start at all.
    none = cell.course(cell.Phone(mode="use", current_a=8.0, resistance_ohm=0.12, start=0.5))
    assert none.end_s == 0.0 and none.end_level == 0.5


def test_a_full_cell_takes_nothing_more():
    full = cell.Phone(start=1.0)
    way = cell.course(full)
    assert way.end_s == 0.0 and way.end_level == 1.0
    assert cell.moment(full, way, 0.0).current_a == 0.0
    assert lithium_figures(full, way).eighty_s is None


def test_a_fifth_lost_in_a_thousand_rounds_is_two_in_ten_thousand_a_round():
    first, last = FIFTH_LOST_AFTER
    share = 1 - 0.8 ** (1 / first)
    assert f"{10_000 * share:.1f}" == "2.2"
    assert cell.left_after(share, first) == pytest.approx(0.8, rel=1e-12)
    # Over 2000 rounds it is one in ten thousand.
    assert f"{10_000 * (1 - 0.8 ** (1 / last)):.1f}" == "1.1"
    # One in a thousand would leave 37 % after a thousand rounds, one in a hundred nothing.
    assert f"{100 * cell.left_after(0.001, 1000):.0f}" == "37"
    assert f"{100 * cell.left_after(0.01, 1000):.3f}" == "0.004"
    assert f"{100 * cell.left_after(0.01, 100):.0f}" == "37"


def test_the_engine_refuses_what_no_battery_can_be():
    with pytest.raises(ValueError, match="charged or used"):
        cell.Phone(mode="wait")
    with pytest.raises(ValueError, match="0\\.2 to 10 A"):
        cell.Phone(current_a=0.0)
    with pytest.raises(ValueError, match="milliohms"):
        cell.Phone(resistance_ohm=math.nan)
    with pytest.raises(ValueError, match="naught to one"):
        cell.Phone(start=1.1)
    with pytest.raises(ValueError, match="naught to one"):
        cell.stored_wh(-0.1)
    with pytest.raises(ValueError, match="a time is"):
        cell.level_after(WAY, -1.0)
    with pytest.raises(ValueError, match="molar mass"):
        cell.capacity_mah_g(0.0)
    with pytest.raises(ValueError, match="a charge is"):
        cell.lithium_g(-1.0)
    with pytest.raises(ValueError, match="naught to one"):
        cell.left_after(1.5, 3)
    with pytest.raises(ValueError, match="rounds are naught"):
        cell.left_after(0.1, -1)


def test_the_six_checks_hold():
    found = results("lithium")
    assert [r.key for r in found] == ["graphite", "cobalt", "gram", "rest", "three_percent", "whole_charge"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, False, False, False, True]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("lithium")}
    assert f"{found['graphite'].measured:.1f}" == "371.9"
    assert f"{found['cobalt'].measured:.1f}" == "136.9"
    assert f"{100 * found['cobalt'].deviation:.1f}" == "2.2"
    assert f"{found['gram'].measured:.0f}" == "13903"
    assert f"{found['rest'].expected:.3f}" == "3.728"
    assert f"{cell.cobalt_taken(0.5):.2f}" == "0.70" and f"{cell.graphite_taken(0.5):.3f}" == "0.445"
    assert f"{cell.cobalt_v(0.7):.3f}" == "3.939" and f"{cell.graphite_v(0.445):.3f}" == "0.211"
    assert f"{0.03 * 4:.2f}" == "0.12"
    assert f"{found['whole_charge'].expected:.0f}" == "5499"
    assert WAY.limit_s is not None and f"{WAY.limit_s / 60:.1f}" == "42.1"
    assert f"{(WAY.end_s - WAY.limit_s) / 60:.1f}" == "49.6"
