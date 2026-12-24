"""The card without a battery against the physics its page states.

Every figure in the page's sentences is asserted here: the reader's 13.56 MHz, 4 A/m in the middle of its loop, 1.9 four
centimetres off, 0.06 twenty; the 8.3 V and 0.26 V in the card's coil; the capacitor's 32 pF and what it is worth, 8.5 cm
instead of 4.8; the reach against current, tilt and tuning; 417 ampere-turns at a metre against 2.7 in the best loop; the
answer's thousandth and its sixth power; the near field's border; the exact flux by Neumann's integral; the refusals; and
the checks' figures held to their words.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import rfid_card as card
from staunlabor.domain.experiments import rfid_figures

pytestmark = pytest.mark.unit

PAGE = card.Setup()
#: Finkenzeller (2011), section 3.1: a common reader reads cards "over a range of typically about 7 cm"; with a battery
#: in the card and a signal of its own, "full 50 cm"; the standard's distance is 10 cm or less.
MEASURED_CM = 7
WITH_BATTERY_CM = 50
STANDARD_CM = 10


def at(**change: object) -> card.RfidFigures:
    return rfid_figures(replace(PAGE, **change))  # type: ignore[arg-type]


def test_the_field_is_strong_in_the_loop_and_gone_a_hand_s_breadth_out():
    assert PAGE.loop_cm == 5.0 and PAGE.amp_turns == 0.4 and card.FREQ_HZ == 13.56e6
    assert at().centre_a_m == pytest.approx(4.0, rel=1e-12)
    assert f"{at(distance_cm=4.0).field_a_m:.1f}" == "1.9"
    assert f"{at(distance_cm=20.0).field_a_m:.2f}" == "0.06"
    # Far out twice the distance leaves an eighth.
    assert card.field_a_m(1.0, 0.05, 2.0) / card.field_a_m(1.0, 0.05, 1.0) == pytest.approx(1 / 8, rel=5e-3)
    assert at(distance_cm=40.0).field_a_m / at(distance_cm=20.0).field_a_m == pytest.approx(0.1337, abs=1e-4)


def test_it_is_a_near_field_the_waves_begin_at_3_5_metres():
    wave = 299_792_458 / card.FREQ_HZ
    assert f"{wave:.0f}" == "22" and f"{wave / (2 * math.pi):.1f}" == "3.5"


def test_the_coil_gets_8_3_volts_in_the_loop_and_a_quarter_of_a_volt_15_cm_off():
    assert card.CARD_TURNS == 4 and card.CHIP_V == 3.0
    assert pytest.approx(34.2e-4, rel=1e-12) == card.CARD_M2
    assert f"{at(distance_cm=0.0).induced_v:.1f}" == "8.3"
    assert f"{at().induced_v:.2f}" == "0.26" and f"{at().chip_v:.2f}" == "0.73"
    assert not at().awake


def test_the_printed_formula_gives_the_peak_voltage_from_the_field_s_rms_value():
    in_loop = at(distance_cm=0.0)
    printed = math.sqrt(2) * 2 * math.pi * 13.56e6 * 4 * 0.076 * 0.045 * 4e-7 * math.pi * in_loop.field_a_m
    assert in_loop.induced_v == pytest.approx(printed)


def test_a_larger_loop_is_weaker_in_its_middle_and_reaches_further_only_with_enough_current():
    loops = (5.0, 8.0, 10.0, 12.0)
    centres = [at(loop_cm=loop).centre_a_m for loop in loops]
    assert centres == sorted(centres, reverse=True)
    enough = [at(loop_cm=loop).reach_cm or 0.0 for loop in loops]
    assert enough == sorted(enough) and round(enough[-1], 1) == 13.0
    little = [at(loop_cm=loop, amp_turns=0.1).reach_cm for loop in loops]
    assert (little[0] or 0) > (little[1] or 0) > 0 and little[2:] == [None, None]


def test_the_capacitor_is_worth_almost_twice_the_reach():
    tuned, bare = at(), at(circuit=card.BARE)
    assert f"{tuned.gain:.1f}" == "2.8" and f"{bare.gain:.2f}" == "0.96"
    assert f"{tuned.reach_cm:.1f}" == "8.5" and f"{bare.reach_cm:.1f}" == "4.8"
    assert f"{tuned.need_a_m:.2f}" == "0.52" and f"{bare.need_a_m:.2f}" == "1.52"
    assert f"{tuned.capacitance_pf:.0f}" == "32" and bare.capacitance_pf is None
    # Tuned to the reader exactly: 3.2 times and 9.1 cm; at Infineon's upper 17 MHz it still runs at the standard's 1.5 A/m.
    exact = at(tuned_mhz=13.56)
    assert f"{exact.gain:.1f}" == "3.2" and f"{exact.reach_cm:.1f}" == "9.1"
    assert at(tuned_mhz=17.0).need_a_m < 1.5 < bare.need_a_m
    # Between what was measured and what the standard is made for.
    assert MEASURED_CM < tuned.reach_cm < STANDARD_CM < WITH_BATTERY_CM


@pytest.mark.parametrize(
    "change", [{}, {"circuit": card.BARE}, {"tilt_deg": 60.0}, {"amp_turns": 2.0}, {"loop_cm": 12.0, "tuned_mhz": 11.0}]
)
def test_the_reach_is_where_the_chip_goes_out(change: dict[str, object]):
    reach = at(**change).reach_cm
    assert reach is not None
    assert at(**change, distance_cm=reach * (1 - 1e-9)).awake and not at(**change, distance_cm=reach * (1 + 1e-9)).awake


def test_a_tilted_card_reaches_less_and_one_edge_on_nothing():
    assert f"{at(tilt_deg=60.0).reach_cm:.1f}" == "6.0"
    edge = at(tilt_deg=90.0, distance_cm=0.0)
    assert edge.induced_v == 0.0 and edge.need_a_m is None and edge.reach_cm is None and edge.needed_amp_turns is None
    assert not edge.awake and edge.answer_share == 0.0
    # Too steep to start even in the middle.
    assert at(tilt_deg=85.0).reach_cm is None and at(tilt_deg=85.0).need_a_m is not None


def test_eight_times_the_current_does_not_quite_give_two_and_a_half_times_the_reach():
    more = at(amp_turns=3.2)
    assert f"{more.reach_cm:.1f}" == "19.1" and 2.2 < more.reach_cm / at().reach_cm < 2.3
    # Its field in the loop is 32 A/m, over the standard's 7.5.
    assert more.centre_a_m == pytest.approx(32.0) and more.centre_a_m > card.FIELD_MAX == 7.5


def test_a_metre_takes_417_ampere_turns_or_a_loop_nearly_three_metres_across():
    need = at().need_a_m
    here = card.amp_turns_for(need, 0.05, 1.0)
    assert f"{here:.0f}" == "417" and 1.0e6 < (here / 0.4) ** 2 < 1.2e6
    assert at(distance_cm=100.0).needed_amp_turns == pytest.approx(here, rel=1e-12)
    best = card.amp_turns_for(need, math.sqrt(2), 1.0)
    assert f"{best:.1f}" == "2.7" and best == pytest.approx(3 * math.sqrt(3) * need, rel=1e-12)
    assert f"{2 * math.sqrt(2):.1f}" == "2.8"
    assert all(card.amp_turns_for(need, a, 1.0) > best for a in (1.3, 1.5))
    # At ten centimetres: 0.58 against 0.27.
    assert f"{card.amp_turns_for(need, 0.05, 0.1):.2f}" == "0.58"
    assert f"{card.amp_turns_for(need, 0.1 * math.sqrt(2), 0.1):.2f}" == "0.27"
    # And the answer in that big loop is some 2000 times weaker than at the page's edge.
    far = at(distance_cm=100.0, loop_cm=100 * math.sqrt(2), amp_turns=2.7)
    edge = at(distance_cm=8.5)
    assert far.awake and edge.awake and 2_000 < edge.answer_share / far.answer_share < 2_500


def test_the_answer_moves_the_reader_s_voltage_by_a_thousandth_and_falls_with_the_sixth_power():
    assert f"{100 * at(distance_cm=8.5).answer_share:.2f}" == "0.09"
    assert f"{100 * at(distance_cm=4.0).answer_share:.2f}" == "0.18"
    own = 1 / card.CHIP_OHM
    far, twice = (card.answer_share(replace(PAGE, distance_cm=d), own) for d in (50.0, 100.0))
    assert far / twice == pytest.approx(64, rel=0.025)
    # Rohde & Schwarz: the answer's side waves lie "about 60 dB lower" than the carrier, a thousandth.
    assert pytest.approx(0.001) == 10 ** (-60 / 20)


def test_the_answer_comes_in_eight_pulses_a_bit_106_000_bits_a_second():
    assert f"{card.FREQ_HZ / 16 / 1000:.1f}" == "847.5" and f"{card.FREQ_HZ / 128 / 1000:.0f}" == "106"
    assert (card.FREQ_HZ / 16) / (card.FREQ_HZ / 128) == 8


def test_the_regulator_holds_3_volts_and_takes_the_rest_as_heat():
    near, edge = at(distance_cm=0.0), at(distance_cm=8.5)
    assert near.chip_v == edge.chip_v == 3.0
    assert f"{near.power_mw:.0f}" == "41" and f"{edge.power_mw:.1f}" == "4.5"
    # At the conductance found the chip has just that voltage.
    for setup in (PAGE, replace(PAGE, circuit=card.BARE), replace(PAGE, tuned_mhz=12.0)):
        for volts in (3.5, 8.0, 60.0):
            held = card.held_siemens(setup, volts)
            assert held > 1 / card.CHIP_OHM and volts * card.gain(setup, held) == pytest.approx(3.0, rel=1e-9)
    # No more than the coil can hand over: the source behind it matched, u²/(8·R₂).
    assert near.power_mw < 1000 * near.induced_v**2 / (8 * card.CARD_OHM)


def test_the_exact_flux_through_the_card_differs_by_a_quarter_at_most():
    """Neumann's integral for two loops face to face, the card as a circle of the same area."""
    b = math.sqrt(card.CARD_M2 / math.pi)

    def mean_field(a: float, x: float, parts: int = 4000) -> float:
        angles = ((k + 0.5) * 2 * math.pi / parts for k in range(parts))
        summed = sum(math.cos(p) / math.sqrt(a * a + b * b + x * x - 2 * a * b * math.cos(p)) for p in angles)
        return a * b * summed * math.pi / parts / card.CARD_M2

    ratios = [mean_field(0.05, cm / 100) / card.field_a_m(1.0, 0.05, cm / 100) for cm in range(0, 41, 2)]
    assert min(ratios) > 0.86 and max(ratios) < 1.24
    # The reach comes out half a centimetre shorter.
    low, high = 0.05, 0.2
    for _ in range(50):
        middle = (low + high) / 2
        low, high = (middle, high) if 0.4 * mean_field(0.05, middle) > at().need_a_m else (low, middle)
    assert f"{100 * low:.1f}" == "8.1"


def test_the_engine_refuses_what_no_card_can_be():
    for change, words in (
        ({"circuit": "broken"}, "tuned or bare"),
        ({"distance_cm": -1.0}, "distance"),
        ({"distance_cm": math.nan}, "distance"),
        ({"tilt_deg": 91.0}, "tilt"),
        ({"loop_cm": 0.5}, "radius"),
        ({"amp_turns": 0.0}, "ampere-turns"),
        ({"tuned_mhz": 4.0}, "tuning"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(PAGE, **change)  # type: ignore[arg-type]


def test_the_six_checks_hold():
    found = {r.key: r for r in results("rfid")}
    assert list(found) == ["field", "best_loop", "induced", "capacitor", "limits", "answer"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.key for r in found.values() if r.derived] == ["limits", "answer"]
    # The figures the checks' words state.
    assert f"{found['field'].measured:.1f}" == "44.5"
    assert f"{found['best_loop'].expected:.1f}" == "11.3"
    assert f"{found['induced'].expected:.2f}" == "8.29"
    assert f"{found['capacitor'].expected:.1f}" == "32.2"
    assert f"{found['limits'].setting['distance_cm']:.2f}" == "6.94"
    assert f"{found['limits'].setting['distance_cm'] / 5:.3f}" == "1.387"
    assert f"{found['answer'].expected:.0f}" == "1793"
