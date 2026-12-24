"""The transistor's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the 2N7000's typical
threshold of 2.1 V and K; the lamp's 32, 89 and 97 mA; the working point where the law
and the lamp agree; the heat at half open, 125 mW, and fully open, 13 mW; the six-fold
answer at the drain; the pair that tips between 2.4 and 2.6 V and lets nothing through at
rest; the 1 nJ of one switching; the seep below the threshold; the gate's leak against the
lamp's current; the law's 1.08 A at 5 V; the refusals; the checks.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import transistor_figures
from staunlabor.domain.experiments import transistor_switch as engine

pytestmark = pytest.mark.unit

PAGE = engine.Setup()


def _ma(gate_v: float) -> str:
    return f"{1000 * transistor_figures(engine.Setup(gate_v=gate_v)).current_a:.1f}"


def test_the_part_is_a_2n7000_with_a_threshold_of_2_1_volt():
    assert engine.THRESHOLD_V == 2.1 and (engine.GM_S, engine.GM_AT_A) == (0.32, 0.2)
    assert f"{engine.K_A_V2:.3f}" == "0.256"
    # The transconductance the data sheet gives comes out again: K·√(2I/K) at 200 mA.
    over = math.sqrt(2 * 0.2 / engine.K_A_V2)
    gate = engine.THRESHOLD_V + over
    slope = (engine.current_a(gate + 1e-6, 10) - engine.current_a(gate - 1e-6, 10)) / 2e-6
    assert slope == pytest.approx(0.32, rel=1e-6)


def test_the_lamp_gets_32_89_and_97_milliampere_at_2_6_3_and_5_volt():
    assert (PAGE.kind, PAGE.gate_v, PAGE.supply_v, PAGE.load_ohm) == ("one", 2.6, 5.0, 50.0)
    assert [_ma(g) for g in (2.6, 3.0, 5.0)] == ["32.0", "88.8", "97.3"]
    assert PAGE.supply_v / PAGE.load_ohm == 0.1
    assert _ma(2.1) == _ma(0.0) == "0.0"
    regions = [transistor_figures(engine.Setup(gate_v=g)).region for g in (2.1, 2.6, 3.0)]
    assert regions == ["off", "saturated", "linear"]


def test_at_the_working_point_the_transistor_and_the_lamp_agree():
    for gate in (2.2, 2.6, 2.9, 2.95, 3.3, 5.0):
        for supply in (1.0, 5.0, 8.0):
            for ohm in (50.0, 170.0, 500.0):
                f = transistor_figures(engine.Setup(gate_v=gate, supply_v=supply, load_ohm=ohm))
                assert f.current_a == pytest.approx((supply - f.drain_v) / ohm, rel=1e-9)
                assert f.current_a == pytest.approx(engine.current_a(gate, f.drain_v), rel=1e-12)
                assert f.tap_w + f.lamp_w == pytest.approx(supply * f.current_a, rel=1e-9)
                assert f.current_a < engine.MOST_A


def test_half_open_it_grows_warm_fully_open_hardly():
    at = {g: transistor_figures(engine.Setup(gate_v=g)) for g in (i / 1000 for i in range(5001))}
    warmest = max(at.values(), key=lambda f: f.tap_w)
    assert f"{1000 * warmest.tap_w:.0f}" == "125" == f"{1000 * warmest.lamp_w:.0f}"
    assert f"{1000 * at[5.0].tap_w:.0f}" == "13" and f"{1000 * at[5.0].lamp_w:.0f}" == "474"


def test_around_2_6_volt_the_drain_answers_about_six_times_as_strongly():
    assert f"{transistor_figures(PAGE).gain:.1f}" == "-6.4"
    for gate in (2.6, 3.0, 4.0):
        low, high = (transistor_figures(engine.Setup(gate_v=gate + d)).drain_v for d in (-1e-6, 1e-6))
        assert transistor_figures(engine.Setup(gate_v=gate)).gain == pytest.approx((high - low) / 2e-6, rel=1e-5)


def test_the_law_is_the_channel_summed_and_the_current_the_same_everywhere():
    over, drain = 1.4, 0.8
    pieces = 20_000
    summed = engine.K_A_V2 * sum(over - (i + 0.5) * drain / pieces for i in range(pieces)) * drain / pieces
    assert engine.current_a(engine.THRESHOLD_V + over, drain) == pytest.approx(summed, rel=1e-12)
    # Charge times field at any place: −q·dq/dy, the same as the current over K.
    for place in (0.1, 0.5, 0.9):
        a, b = (engine.channel_v(over, drain, place + d) for d in (-1e-5, 1e-5))
        flow = -engine.channel_v(over, drain, place) * (b - a) / 2e-5
        assert engine.K_A_V2 * flow == pytest.approx(summed, rel=1e-6)
    assert engine.channel_v(over, 3.0, 1.0) == 0.0 and engine.channel_v(-0.1, 1.0, 0.5) == 0.0
    assert engine.channel_v(over, 0.0, 1.0) == over


def test_the_dots_stand_as_dense_as_the_electrons():
    for over, drain in ((1.4, 0.8), (0.5, 3.4), (2.9, 0.1)):
        pieces = 4000
        charge = [engine.channel_v(over, drain, (i + 0.5) / pieces) for i in range(pieces)]
        for share in (0.25, 0.5, 0.8):
            place = engine.carrier_place(over, drain, share)
            behind = sum(charge[: round(place * pieces)]) / sum(charge)
            assert behind == pytest.approx(share, abs=1e-3)
        ends = [engine.carrier_place(over, drain, s) for s in (0.0, 1.0)]
        assert ends == pytest.approx([0.0, 1.0], abs=1e-9)
    assert engine.carrier_place(1.0, 0.0, 0.3) == 0.3


def test_the_pair_tips_between_2_4_and_2_6_volt_and_rests_without_current():
    assert engine.PAIR_V == 5.0
    assert engine.pair(2.4).out_v == pytest.approx(4.9, abs=1e-9)
    assert engine.pair(2.6).out_v == pytest.approx(0.1, abs=1e-9)
    half = engine.pair(2.5)
    assert half.out_v == 2.5 and f"{1000 * half.through_a:.1f}" == "20.5"
    assert max(engine.pair(i / 100).through_a for i in range(501)) == half.through_a
    for i in range(501):
        volt = i / 100
        shown = engine.pair(volt)
        assert (shown.through_a > 0) == (2.1 < volt < 2.9) == (shown.region == "both"), volt
        assert shown.out_v == pytest.approx(5 - engine.pair(5 - volt).out_v, abs=1e-6)
    # Both let the same current through at the output found.
    for volt in (2.2, 2.35, 2.45):
        out = engine.pair(volt).out_v
        assert engine.current_a(volt, out) == pytest.approx(engine.current_a(5 - volt, 5 - out), rel=1e-9)


def test_a_turn_up_and_down_takes_a_nanojoule_a_watt_at_a_thousand_million_a_second():
    assert engine.GATE_F == 20e-12
    assert engine.pair(0.0).energy_j == pytest.approx(1e-9, rel=1e-12)
    assert engine.pair(0.0).energy_j * 1e9 == pytest.approx(1.0, rel=1e-12)


def test_four_taps_say_no_only_if_both_inputs_say_yes():
    """The NAND of the prose: two lower ones in a row to earth, two upper ones side by side to the supply."""
    for a in (0.0, 5.0):
        for b in (0.0, 5.0):
            down = all(engine.current_a(v, 1.0) > 0 for v in (a, b))
            up = any(engine.current_a(engine.PAIR_V - v, 1.0) > 0 for v in (a, b))
            assert down != up
            assert up == (not (a == 5.0 and b == 5.0))


def test_below_the_threshold_60_millivolt_take_nine_tenths_of_the_current():
    assert f"{1000 * engine.swing_v(engine.ROOM_K):.1f}" == "59.5" and engine.ROOM_K == 300.0
    assert (engine.LOW_THRESHOLD_V, engine.TYPICAL_SWING_V) == (0.2, 0.07)
    best = engine.left_share(engine.LOW_THRESHOLD_V, engine.swing_v(engine.ROOM_K))
    typical = engine.left_share(engine.LOW_THRESHOLD_V, engine.TYPICAL_SWING_V)
    assert round(1 / best, -2) == 2300 and f"{1 / typical:.0f}" == "720"
    assert transistor_figures(engine.Setup(gate_v=1.9)).left == pytest.approx(best, rel=1e-9)
    assert transistor_figures(engine.Setup(gate_v=2.1)).left == 1.0
    assert transistor_figures(PAGE).left is None


def test_the_lamp_s_current_is_almost_ten_million_times_the_gate_s_at_most():
    times = transistor_figures(engine.Setup(gate_v=5.0)).current_a / engine.GATE_LEAK_A
    assert 9.5e6 < times < 1e7
    assert (engine.GATE_LEAK_A, engine.GATE_LEAK_AT_V) == (10e-9, 15)


def test_at_5_volt_on_the_gate_the_law_promises_1_08_ampere():
    assert f"{engine.current_a(5.0, 5.0):.2f}" == "1.08"
    assert engine.SHEET_AT_5V_A == 0.8


def test_a_single_part_may_open_at_0_8_volt_or_only_at_3():
    assert (engine.THRESHOLD_LEAST_V, engine.THRESHOLD_MOST_V) == (0.8, 3)
    assert engine.THRESHOLD_LEAST_V < engine.THRESHOLD_V < engine.THRESHOLD_MOST_V


def test_just_above_the_threshold_a_current_flows_that_one_decimal_would_write_as_none():
    assert 0 < 1000 * engine.pair(2.11).through_a < 0.05
    assert 0 < 1000 * transistor_figures(engine.Setup(gate_v=2.11)).current_a < 0.05


def test_the_first_chip_had_2300_a_phone_s_19_thousand_million():
    assert engine.FIRST_CHIP == 2300 and engine.PHONE_CHIP == 19_000_000_000


def test_it_refuses_what_makes_no_sense():
    nan = float("nan")
    wrong = (
        {"kind": "three"},
        {"gate_v": -0.1},
        {"gate_v": 5.1},
        {"gate_v": nan},
        {"supply_v": 0.5},
        {"load_ohm": 10.0},
    )
    for change in wrong:
        with pytest.raises(ValueError):
            engine.Setup(**change)
    for call in (
        lambda: engine.current_a(3.0, -1.0),
        lambda: engine.channel_v(1.0, 1.0, 1.1),
        lambda: engine.carrier_place(0.0, 1.0, 0.5),
        lambda: engine.swing_v(0.0),
        lambda: engine.left_share(-0.1, 0.06),
        lambda: engine.pair(5.1),
    ):
        with pytest.raises(ValueError):
            call()


def test_the_checks_come_out_as_their_words_say():
    found = {r.key: r for r in results("transistor")}
    assert list(found) == ["open", "pinched", "lamp", "pair", "seep", "energy"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert f"{found['open'].measured:.3f}" == "0.126" and found["open"].expected == 0.14
    assert f"{100 * found['open'].deviation:.0f}" == "10"
    assert f"{1000 * found['open'].measured:.0f}" == "126"
    assert f"{1000 * transistor_figures(engine.Setup(gate_v=4.5, supply_v=3.9)).current_a:.0f}" == "75"
    assert f"{1000 * found['pinched'].measured:.1f}" == "20.5"
    assert f"{1000 * found['lamp'].measured:.1f}" == "97.3"
    assert f"{found['pair'].measured:.2f}" == "4.97" and f"{1000 * engine.pair(2.3).through_a:.1f}" == "5.1"
    assert f"{100 * found['seep'].measured:.3f}" == "0.044"
