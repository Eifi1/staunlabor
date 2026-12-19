"""The wire through the ice's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: water 9 %
larger as ice; the Clapeyron slope 0.0743 K a megapascal, 0.0074 K a bar,
within 0.03 % of the IAPWS melting curve's; the page's wire, 0.5 mm with 5 kg
in a block 10 cm thick and high: 9.8 bar over its shadow, 6.2 bar at its foot,
2/π of it, 0.046 K lower there and 0.093 K across; copper 14.7 mm a minute,
through in 6.8 minutes, 3.7 W crossing; aluminium 8.7, steel 2.0, stainless
steel 0.60 and nylon 0.09 mm a minute, 2.8 hours for stainless; copper 24 times
as fast as stainless steel and three times even at an eighth, its
conductivity 28 times; four times as slow at twice the diameter; Drake and
Shreve's 1 bar at 0.80 kg; Telford and Turner's 45 atmospheres; the depth with
time; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import regelation, wire_figures

pytestmark = pytest.mark.unit

PAGE = regelation.Wire()
STAINLESS = regelation.Wire(material="stainless")


def _per_minute_mm(w: regelation.Wire) -> float:
    return regelation.speed_m_s(w) * 60_000


def test_water_takes_9_percent_more_room_as_ice_which_melts_0_0743_k_lower_a_megapascal():
    assert f"{100 * (regelation.WATER_KG_M3 / regelation.ICE_KG_M3 - 1):.0f}" == "9"
    c = regelation.clapeyron_k_pa()
    assert f"{c * 1e6:.4f}" == "0.0743" and f"{c * 1e5:.4f}" == "0.0074"
    # The IAPWS melting curve's slope at the triple point, from its equation (1).
    a = (0.119539337e7, 0.808183159e5, 0.333826860e4)
    b = (3.0, 25.75, 103.75)
    iapws = 273.16 / (611.657 * sum(ai * bi for ai, bi in zip(a, b, strict=True)))
    assert f"{100 * abs(c / iapws - 1):.2f}" == "0.03"


def test_the_page_s_wire_presses_with_9_8_bar_over_its_shadow_6_2_bar_at_its_foot():
    assert PAGE.material == "copper" and PAGE.diameter_m == 0.0005 and PAGE.load_kg == 5.0 and PAGE.width_m == 0.1
    assert regelation.BLOCK_M == 0.1
    f = wire_figures(PAGE)
    assert f"{f.force_n:.1f}" == "49.0"
    assert f"{f.pressure_pa / 1e5:.1f}" == "9.8" and f"{f.stress_pa / 1e5:.1f}" == "6.2"
    assert f.stress_pa == pytest.approx(2 / math.pi * f.pressure_pa, rel=1e-15)
    assert f.fast


def test_the_ice_melts_0_046_k_lower_at_the_foot_0_093_k_across_the_wire():
    f = wire_figures(PAGE)
    assert f"{f.drop_k:.3f}" == "0.046" and f"{2 * f.drop_k:.3f}" == "0.093"
    assert f.drop_k == pytest.approx(regelation.clapeyron_k_pa() * f.stress_pa, rel=1e-15)


def test_nye_s_stress_round_the_wire_carries_its_load():
    """``σ = σ₀ − τ·cos θ`` over the circumference, by the midpoint rule: the
    push along the vertical per length is the load per length."""
    f, r, n = wire_figures(PAGE), PAGE.diameter_m / 2, 20_000
    step = 2 * math.pi / n
    push = sum(f.stress_pa * math.cos(t) ** 2 * r * step for t in ((k + 0.5) * step for k in range(n)))
    assert push * PAGE.width_m == pytest.approx(f.force_n, rel=1e-9)


def test_copper_sinks_14_7_mm_a_minute_through_10_cm_in_6_8_minutes():
    f = wire_figures(PAGE)
    assert f"{_per_minute_mm(PAGE):.1f}" == "14.7"
    assert f"{f.through_s / 60:.1f}" == "6.8"
    assert f"{f.heat_w:.1f}" == "3.7"
    assert f.effective_w_m_k == (401.0 + 2.22) / 2 and f.conductivity_w_m_k == 401.0
    # The heat freezing sets free on top is what the temperature step carries, ΔT = ρ_i·L·v·r/(2k).
    left = regelation.ICE_KG_M3 * regelation.FUSION_J_KG * f.speed_m_s * PAGE.diameter_m / 2 / (2 * f.effective_w_m_k)
    assert left == pytest.approx(f.drop_k, rel=1e-12)


def test_the_five_wires_from_copper_to_nylon():
    speeds = {name: _per_minute_mm(regelation.Wire(material=name)) for name, _ in regelation.MATERIALS}
    assert f"{speeds['aluminium']:.1f}" == "8.7"
    assert f"{speeds['steel']:.1f}" == "2.0"
    assert f"{speeds['stainless']:.2f}" == "0.60"
    assert f"{speeds['nylon']:.2f}" == "0.09"
    assert list(speeds.values()) == sorted(speeds.values(), reverse=True)
    assert f"{wire_figures(STAINLESS).through_s / 3600:.1f}" == "2.8"
    # Nylon barely conducts: its heat crosses mostly through the ice, 2.22 W/(m·K).
    assert regelation.ICE_W_M_K == 2.22
    assert regelation.effective_w_m_k("nylon") < regelation.ICE_W_M_K


def test_copper_is_24_times_as_fast_as_stainless_steel_and_three_times_at_an_eighth():
    r = regelation.ratio(PAGE, STAINLESS)
    assert f"{r:.0f}" == "24" and f"{r:.2f}" == "24.26"
    assert f"{r / 8:.0f}" == "3"
    assert f"{regelation.conductivity('copper') / regelation.conductivity('stainless'):.0f}" == "28"
    assert regelation.ratio(STAINLESS, PAGE) == pytest.approx(1 / r, rel=1e-15)


def test_twice_as_thick_sinks_four_times_as_slowly_twice_the_load_twice_as_fast():
    v = regelation.speed_m_s(PAGE)
    assert regelation.speed_m_s(regelation.Wire(diameter_m=0.001)) == pytest.approx(v / 4, rel=1e-12)
    assert regelation.speed_m_s(regelation.Wire(load_kg=10.0)) == pytest.approx(2 * v, rel=1e-12)
    assert regelation.speed_m_s(regelation.Wire(width_m=0.2)) == pytest.approx(v / 2, rel=1e-12)


def test_drake_and_shreve_s_1_bar_comes_at_0_80_kg_on_the_page_s_wire():
    f = wire_figures(PAGE)
    assert regelation.TRANSITION_PA == 1e5
    assert f"{f.transition_kg:.2f}" == "0.80"
    under = wire_figures(regelation.Wire(load_kg=0.5))
    assert not under.fast and under.stress_pa < 1e5
    assert not wire_figures(regelation.Wire(load_kg=f.transition_kg)).fast


def test_telford_and_turner_s_steel_wire_pressed_with_45_atmospheres():
    w = regelation.Wire(material="steel", diameter_m=0.00045, load_kg=2.1, width_m=0.01)
    assert f"{regelation.pressure_pa(w) / 101_325:.0f}" == "45"


def test_the_wire_sinks_evenly_until_it_is_through():
    v = regelation.speed_m_s(PAGE)
    assert regelation.depth_m(PAGE, 0.0) == 0.0
    assert regelation.depth_m(PAGE, 60.0) == pytest.approx(60 * v, rel=1e-15)
    assert regelation.depth_m(PAGE, 1e6) == regelation.BLOCK_M
    assert regelation.through_s(PAGE, 0.2) == pytest.approx(2 * regelation.through_s(PAGE), rel=1e-15)


def test_the_engine_refuses_what_no_exhibit_can_be():
    with pytest.raises(ValueError, match="no wire of"):
        regelation.Wire(material="gold")
    with pytest.raises(ValueError, match=r"0\.05 to 5 mm"):
        regelation.Wire(diameter_m=0.01)
    with pytest.raises(ValueError, match="10 g to 100 kg"):
        regelation.Wire(load_kg=math.nan)
    with pytest.raises(ValueError, match="5 mm to 1 m"):
        regelation.Wire(width_m=0.001)
    with pytest.raises(ValueError, match="naught or more"):
        regelation.depth_m(PAGE, -1.0)
    with pytest.raises(ValueError, match="more than naught"):
        regelation.through_s(PAGE, 0.0)


def test_the_five_checks_hold():
    found = results("wire")
    assert [r.key for r in found] == ["iapws", "nye", "copper_steel", "telford", "transition"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, True, False, False]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("wire")}
    assert f"{found['iapws'].expected:.5f}" == "0.04644" and f"{found['iapws'].measured:.5f}" == "0.04638"
    assert f"{100 * found['iapws'].deviation:.2f}" == "0.15"
    assert f"{wire_figures(PAGE).stress_pa / 1e5:.3f}" == "6.243"
    assert f"{found['nye'].expected * 1000:.4f}" == "0.2446"
    assert f"{regelation.clapeyron_k_pa():.4g}" == "7.428e-08"
    assert f"{found['copper_steel'].expected:.2f}" == "24.26"
    assert f"{found['telford'].measured / 1e6:.2f}" == "4.58"
    assert f"{found['telford'].measured / 101_325:.1f}" == "45.2"
    assert f"{found['transition'].expected:.3f}" == "0.801"
    for r in found.values():
        assert r.setting["width_m"] in (0.1, 0.01)
