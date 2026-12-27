"""The hub dynamo's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the lamp's voltage at 15, 30 and 50 km/h, its limit and
what it would get without the coil's inductance; the rule of thumb for a filament's light and life; the rear lamp left
alone; the wheel's power and the brake at the tyre; the share good hubs pass on against the model's; Magdowski's readings against the model; the circuit solved a second
way, with complex numbers; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import cmath
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import bicycle_dynamo as dynamo
from staunlabor.domain.experiments import bikedynamo_figures as figures

pytestmark = pytest.mark.unit

PAGE = dynamo.Ride()
#: Magdowski's readings: without a lamp, Hz and V; short-circuited, km/h and A; at a headlamp at 18.0 km/h, V and A.
OPEN_HZ_V = ((11.5, 6.33), (29.2, 15.0), (59.7, 28.0), (91.7, 40.5))
SHORT_KM_H_A = ((15.0, 0.68), (40.5, 0.71))
HEADLAMP_V, HEADLAMP_A = 10.43, 0.43
#: The rule of thumb of Wikipedia's "Lamp rerating": light and life go with these powers of the voltage.
LIGHT_POWER, LIFE_POWERS = 3.4, (12, 16)
#: The coil of the hub measured at Dresden, mH, and what good hubs took without light at 30 km/h in Oehler's test, W.
DRESDEN_MH, GOOD_HUB_W = 120.0, 1.0
#: The share of the power that reached a load of 24 Ω at 30 km/h in the same test, per cent: Sanyo H27, the two PV-8, SONdelux.
GOOD_HUBS_PCT = (60, 68, 69, 70)


def at(speed: float, load: float = 12.0, coil: float = dynamo.COIL_MH) -> dynamo.DynamoFigures:
    return figures(dynamo.Ride(speed, load, coil))


def km_h(hz: float) -> float:
    return hz * 2 * math.pi / (dynamo.POLES / 2) * dynamo.RADIUS_M * 3.6


def test_the_page_starts_at_15_km_h_with_both_lamps_on_the_measured_hub():
    assert PAGE.speed_km_h == 15 and PAGE.load_ohm == 12 and PAGE.coil_mh == 107.6
    # 6 V and 0.5 A together, 0.4 A in front and 0.1 A behind.
    assert [round(6 / amps, 9) for amps in (0.5, 0.4, 0.1)] == [12, 15, 60]
    assert dynamo.SOURCE_VS == 0.0861 and dynamo.POLES == 28 and dynamo.RADIUS_M == 0.318
    assert f"{dynamo.IRON_OHM:.1f} {dynamo.COPPER_OHM:.2f}" == "76.6 7.36"
    assert abs(DRESDEN_MH / dynamo.COIL_MH - 1) < 0.12


def test_twice_the_speed_doubles_what_drives_the_current_and_what_the_coil_opposes():
    slow, fast = at(15), at(30)
    assert f"{slow.source_v:.1f} {slow.reactance_ohm:.1f} {slow.lamp_v:.1f}" == "15.8 19.7 6.0"
    assert f"{fast.source_v:.1f} {fast.reactance_ohm:.1f} {fast.lamp_v:.1f}" == "31.6 39.5 7.1"
    assert fast.source_v == pytest.approx(2 * slow.source_v) and fast.hz == pytest.approx(2 * slow.hz)
    # Half as many oscillations a turn as there are poles.
    assert slow.hz == pytest.approx(14 * 15 / 3.6 / (2 * math.pi * 0.318))
    assert f"{100 * (fast.lamp_v / slow.lamp_v - 1):.0f}" == "18"


def test_the_lamp_has_7_5_v_at_50_km_h_and_never_more_than_7_7():
    down = at(50)
    assert f"{down.lamp_v:.1f} {down.limit_v:.1f} {down.lamp_w:.1f}" == "7.5 7.7 4.6"
    speeds = [at(v / 2).lamp_v for v in range(101)]
    assert speeds == sorted(speeds) and speeds[-1] < (down.limit_v or 0)
    assert f"{(down.limit_v or 0) / 12:.2f}" == "0.64" and f"{at(15).lamp_a:.1f}" == "0.5"


def test_without_inductance_the_voltage_would_rise_in_a_straight_line_to_32_6_v():
    assert [f"{at(v, coil=0).lamp_v:.1f}" for v in (15, 30, 50)] == ["9.8", "19.6", "32.6"]
    assert f"{at(50, coil=0).lamp_w:.0f}" == "89"
    assert at(50, coil=0).limit_v is None
    for v in (15, 30, 50):
        assert at(v).bare_v == pytest.approx(at(v, coil=0).lamp_v, rel=1e-12)
    # A coil close to none is close to it.
    assert at(30, coil=1e-6).lamp_v == pytest.approx(at(30, coil=0).lamp_v, rel=1e-9)


def test_a_filament_gives_1_8_times_the_light_and_lives_an_eighth_to_a_sixteenth():
    slow, fast = at(15).lamp_v, at(30).lamp_v
    assert f"{(fast / slow) ** LIGHT_POWER:.1f}" == "1.8"
    assert [round((fast / 6) ** power) for power in LIFE_POWERS] == [8, 16]


def test_from_10_to_40_km_h_the_voltage_quadruples_and_the_current_grows_from_0_52_to_0_77():
    slow, fast = at(10), at(40)
    assert f"{slow.source_v:.1f} {fast.source_v:.1f}" == "10.5 42.1"
    assert f"{slow.coil_a:.2f} {fast.coil_a:.2f}" == "0.52 0.77"
    assert slow.impedance_ohm == pytest.approx(slow.source_v / slow.coil_a)


def test_the_rear_lamp_left_alone_has_12_3_v():
    assert f"{at(15, 60).lamp_v:.1f}" == "12.3"
    # More resistance, more voltage, less current.
    rows = [at(15, load) for load in (0, 12, 15, 60)]
    assert [r.lamp_v for r in rows] == sorted(r.lamp_v for r in rows)
    assert [r.lamp_a for r in rows] == sorted((r.lamp_a for r in rows), reverse=True)


def test_the_wheel_gives_more_and_brakes_less():
    slow, fast = at(15), at(30)
    assert f"{slow.taken_w:.1f} {fast.taken_w:.1f}" == "6.1 8.6"
    assert f"{slow.brake_n:.2f} {fast.brake_n:.2f}" == "1.47 1.03"
    assert slow.torque_nm == pytest.approx(slow.brake_n * dynamo.RADIUS_M)
    hardest = max(range(501), key=lambda k: at(k / 10).brake_n) / 10
    assert hardest == 11.7
    assert slow.share == pytest.approx(slow.lamp_w / slow.taken_w)


def test_at_the_speed_where_reactance_is_resistance_71_per_cent_of_the_limit():
    f = at(11.74547385115052)
    resistance = 1 / (1 / dynamo.IRON_OHM + 1 / (dynamo.COPPER_OHM + 12))
    assert f.reactance_ohm == pytest.approx(resistance, rel=1e-12)
    assert f"{100 * f.lamp_v / (f.limit_v or 1):.0f}" == "71"


@pytest.mark.parametrize("load", [0.0, 12.0, 60.0])
@pytest.mark.parametrize("speed", [2.0, 15.0, 50.0])
def test_the_circuit_solved_with_complex_numbers_is_the_same(speed: float, load: float):
    omega = speed / 3.6 / dynamo.RADIUS_M * 14
    source = complex(dynamo.SOURCE_VS * omega)
    coil = 1j * omega * dynamo.COIL_MH / 1000
    behind = dynamo.COPPER_OHM + load
    # The node after the coil: what comes through it leaves through iron and lamp.
    node = source / coil / (1 / coil + 1 / dynamo.IRON_OHM + 1 / behind)
    f = at(speed, load)
    assert abs(node) / behind == pytest.approx(f.lamp_a, rel=1e-12)
    current = (source - node) / coil
    assert abs(current) == pytest.approx(f.coil_a, rel=1e-12)
    assert cmath.phase(current) < 0
    assert (source * current.conjugate()).real == pytest.approx(f.taken_w, rel=1e-12)


def test_against_the_readings():
    for hz, volts in OPEN_HZ_V:
        assert at(km_h(hz)).open_v == pytest.approx(volts, rel=0.05)
    for speed, amps in SHORT_KM_H_A:
        assert at(speed, 0).lamp_a == pytest.approx(amps, rel=0.025)
    assert f"{km_h(91.7):.0f} {at(km_h(91.7)).open_v:.1f}" == "47 38.6"
    assert f"{at(40.5, 0).lamp_a:.2f}" == "0.72"
    assert f"{HEADLAMP_V:.1f} {HEADLAMP_V / HEADLAMP_A:.0f}" == "10.4 24"
    assert f"{at(km_h(35.0), 24.67).lamp_v:.1f}" == "10.1"


def test_with_the_light_off_the_circuit_s_iron_would_take_ten_times_a_good_hub_s():
    off = at(30).open_v ** 2 / dynamo.IRON_OHM
    assert f"{off:.0f}" == "10" and off / GOOD_HUB_W > 10


def test_good_hubs_pass_60_to_70_per_cent_on_to_24_ohms_and_the_model_54():
    assert (min(GOOD_HUBS_PCT), max(GOOD_HUBS_PCT)) == (60, 70)
    assert f"{100 * at(30, 24).share:.0f}" == "54"


def test_a_wheel_at_rest_gives_nothing():
    f = at(0)
    assert f.lamp_v == f.lamp_w == f.taken_w == f.brake_n == f.torque_nm == f.hz == 0
    assert at(0, 0, 0).coil_a == 0


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"speed_km_h": -1}, "speed, km/h, is 0 to 50"),
        ({"speed_km_h": 51}, "speed, km/h, is 0 to 50"),
        ({"load_ohm": 61}, "ohms, is 0 to 60"),
        ({"coil_mh": math.nan}, "mH, is 0 to 200"),
    ],
)
def test_refuses_what_no_slider_sets(change: dict[str, float], says: str):
    with pytest.raises(ValueError, match=says):
        dynamo.Ride(**change)


def test_the_checks_hold_and_their_figures_are_those_of_their_words():
    found = {r.key: r for r in results("bikedynamo")}
    assert set(found) == {"open", "short", "headlamp", "rear", "half", "heat"}
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert f"{100 * found['open'].deviation:.1f} {km_h(91.7):.1f}" == "4.8 47.1"
    assert f"{found['short'].measured:.3f} {100 * found['short'].deviation:.1f}" == "0.724 2.0"
    assert f"{found['headlamp'].measured:.2f} {km_h(35):.1f}" == "10.07 18.0"
    assert f"{found['rear'].measured:.2f} {100 * found['rear'].deviation:.1f}" == "12.32 2.7"
    assert f"{found['half'].expected:.3f} {found['heat'].expected:.3f}" == "5.419 8.581"
    f = at(30)
    assert f"{f.copper_w:.3f} {f.iron_w:.3f} {f.lamp_w:.3f}" == "2.604 1.732 4.245"
    # The steps written out.
    limit = dynamo.SOURCE_VS / 0.1076
    part = 76.581 / (76.581 + 7.3633 + 12)
    assert f"{limit:.4f} {part:.4f} {limit * part:.4f} {limit * part * 12:.3f}" == "0.8002 0.7982 0.6387 7.664"
    assert f"{1 / (1 / 76.581 + 1 / 19.3633):.2f}" == "15.46"
    assert f"{31.59**2 * 15.46 / (15.46**2 + 39.48**2):.2f}" == "8.58"
