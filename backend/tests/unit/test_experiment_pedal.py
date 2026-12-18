"""Power from the legs' engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the three
riders, 75 W for a shift, 100 W and 440 W for an hour; the drive's 95 %, the
gear of 30, the 170 mm crank, the most 130 rpm; the generator's 0.06 V·s,
0.15 Ω and 0.02 N·m; the heater's 1.2 Ω, the 12 V lamps' 2.4 Ω and 16 Ω; the
fit adult's 58.9 rpm, 95 N, 9.9 V, 8.2 A, 81 W into the heater and 81 %; the
cup's 88.9 kJ and 34.9 minutes; 24.7 minutes and 142 kcal for the fit adult,
39.2 minutes and 168 kcal for the labourer, 4.3 minutes and 108 kcal for the
cyclist; never with 40 W or less; 0.65 Rappen from the socket, a kettle's 45 s;
the bulb's 72 W and the LED lamp's 14 W at 12 V; the free pedals' 3.7 N
against 97 N with the heater at 60 rpm; 344 kcal an hour, 12.3 hours for a
kWh, 2.2 Rappen an hour, a household's 513 W and six riders, a kettle's 25;
the power's balance, the cadence solved back, the closed form against its own
steps; the shared machine's relations and refusals; and the checks' figures
held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import Source, cases, results
from staunlabor.domain.experiments import dc_machine, pedal_figures
from staunlabor.domain.experiments import pedal_generator as pedal

pytestmark = pytest.mark.unit

CUP = pedal.Cup()
HEATER = pedal.Loads()
BULB = pedal.Loads(heater=False, bulb=True)
LED = pedal.Loads(heater=False, led=True)
NOTHING = pedal.Loads(heater=False)
EVERY = pedal.Loads(heater=True, bulb=True, led=True)


def _rider(name: str, loads: pedal.Loads = HEATER) -> pedal.PedalFigures:
    return pedal_figures(CUP, loads, pedal.cadence_for(loads, pedal.RIDERS[name][0]))


def test_the_riders_are_the_sources_75_w_a_shift_100_w_and_440_w_an_hour():
    assert pedal.RIDERS == {"labourer": (75.0, 8.0), "fit": (100.0, 1.0), "cyclist": (440.0, 1.0)}
    assert pedal.FIT_MOST_W == 150.0 and pedal.MUSCLE == 0.25
    assert pedal.START_RIDER == "fit"
    assert [pedal.keeps_up(w) for w in (0.0, 75.0, 75.1, 150.0, 150.1, 440.0, 440.1)] == [
        "labourer",
        "labourer",
        "fit",
        "fit",
        "cyclist",
        "cyclist",
        "nobody",
    ]
    # Each rider's own power, solved back from the cadence, is still theirs.
    assert [_rider(name).keeps_up for name in pedal.RIDERS] == ["labourer", "fit", "cyclist"]


def test_the_drive_and_the_generator_are_the_page_s_assumptions():
    assert pedal.DRIVE == 0.95 and pedal.GEAR == 30.0 and pedal.CRANK_M == 0.17 and pedal.MOST_RPM == 130.0
    g = pedal.GENERATOR
    assert (g.k_v_s, g.resistance_ohm, g.friction_nm) == (0.06, 0.15, 0.02)
    assert pedal.HEATER_OHM == 1.2 and pedal.LAMP_V == 12.0
    assert pedal.load_ohms(EVERY) == {"heater": 1.2, "bulb": pytest.approx(2.4), "led": pytest.approx(16.0)}
    assert pedal.load_ohm(NOTHING) is None
    assert pedal.load_ohm(EVERY) == pytest.approx(1 / (1 / 1.2 + 1 / 2.4 + 1 / 16), rel=1e-15)


def test_the_fit_adult_turns_the_pedals_at_58_9_rpm_with_95_n_and_the_heater_gets_81_w():
    f = _rider("fit")
    p = f.point
    assert f"{p.cadence_rpm:.1f}" == "58.9" and f"{p.cadence_rpm:.0f}" == "59" and f"{p.pedal_n:.0f}" == "95"
    assert f"{p.cadence_rpm:.3f}" == "58.898"
    assert f"{p.volts:.1f}" == "9.9" and f"{p.current_a:.1f}" == "8.2"
    assert f"{p.heater_w:.0f}" == "81" and f"{p.heater_w:.1f}" == "81.2"
    assert f"{100 * p.efficiency:.0f}" == "81"
    assert p.crank_w == pytest.approx(100.0, rel=1e-12)
    assert p.bulb_w == p.led_w == 0.0 and p.loads_w == p.heater_w


def test_what_goes_in_at_the_pedals_comes_out_in_the_loads_the_winding_the_bearings_and_the_drive():
    for loads in (HEATER, BULB, LED, EVERY, NOTHING):
        for rpm in (0.0, 1.0, 37.5, 60.0, 130.0):
            p = pedal.point(loads, rpm)
            assert p.crank_w == pytest.approx(p.loads_w + p.copper_w + p.friction_w + p.drive_w, rel=1e-12, abs=1e-12)
            assert p.drive_w == pytest.approx(0.05 * p.crank_w, rel=1e-12, abs=1e-15)
            # The loads share the terminals' voltage: each takes V²/R.
            assert p.loads_w == pytest.approx(p.volts * p.current_a, rel=1e-12, abs=1e-15)
            omega = rpm * 2 * math.pi / 60
            assert p.crank_w == pytest.approx(p.crank_nm * omega, rel=1e-12, abs=1e-15)


def test_the_cadence_a_rider_s_power_takes_is_the_point_s_cadence_turned_round():
    for loads, most in ((HEATER, 440.0), (BULB, 100.0), (EVERY, 440.0)):
        for watts in (1.0, 20.0, 75.0, most):
            rpm = pedal.cadence_for(loads, watts)
            assert rpm < pedal.MOST_RPM
            assert pedal.point(loads, rpm).crank_w == pytest.approx(watts, rel=1e-12)
    assert pedal.cadence_for(HEATER, 0.0) == 0.0
    # Too light a load: the fastest cadence, and less power than the rider has.
    assert pedal.cadence_for(LED, 440.0) == pedal.MOST_RPM
    assert pedal.point(LED, pedal.MOST_RPM).crank_w < 100
    assert pedal.cadence_for(NOTHING, 75.0) == pedal.MOST_RPM


def test_the_cup_takes_88_9_kj_and_cools_with_a_time_constant_of_34_9_minutes():
    assert CUP.water_kg == 0.25 and CUP.start_c == 15.0
    assert pedal.heat_j(CUP) == 88_910.0 and f"{pedal.heat_j(CUP) / 1000:.1f}" == "88.9"
    assert pedal.tau_s(CUP) == pytest.approx(2092.0, rel=1e-15) and f"{pedal.tau_s(CUP) / 60:.1f}" == "34.9"
    assert (pedal.ROOM_C, pedal.BOIL_C, pedal.LOSS_W_K) == (20.0, 100.0, 0.5)


def test_with_40_w_or_less_the_cup_never_boils():
    assert pedal.hottest_c(40.0) == 100.0
    assert pedal.boil_s(CUP, 15.0, 40.0) is None and pedal.boil_s(CUP, 15.0, 0.0) is None
    assert pedal.boil_s(CUP, 15.0, 40.001) is not None
    assert pedal.temperature_c(CUP, 15.0, 40.0, 1e6) == pytest.approx(100.0, abs=1e-6)
    # Unheated, it settles at the room's 20 °C.
    assert pedal.temperature_c(CUP, 15.0, 0.0, 1e6) == pytest.approx(20.0, abs=1e-9)


def test_the_fit_adult_boils_the_cup_in_24_7_minutes_the_labourer_in_39_2_the_cyclist_in_4_3():
    times = {name: _rider(name).boil_s for name in pedal.RIDERS}
    assert {name: f"{t / 60:.1f}" for name, t in times.items()} == {"labourer": "39.2", "fit": "24.7", "cyclist": "4.3"}
    assert f"{times['labourer'] / 60:.0f}" == "39" and times["fit"] / 60 < 25
    assert divmod(round(times["fit"]), 60) == (24, 44)
    assert _rider("fit").riders_boil_s == pytest.approx(times, rel=1e-15)
    food = {name: f"{_rider(name).food_kcal:.0f}" for name in pedal.RIDERS}
    assert food == {"labourer": "168", "fit": "142", "cyclist": "108"}
    cadence = {name: f"{_rider(name).point.cadence_rpm:.1f}" for name in pedal.RIDERS}
    assert cadence == {"labourer": "50.9", "fit": "58.9", "cyclist": "124.8"}
    # The heater's energy over the boil, more than the cup's 88.9 kJ: the rest went to the room.
    f = _rider("fit")
    assert f.heater_j == pytest.approx(f.point.heater_w * f.boil_s, rel=1e-15) and f.heater_j > f.heat_j


def test_from_the_socket_the_cup_s_heat_costs_0_65_rappen_and_a_kettle_boils_it_in_45_s():
    f = _rider("fit")
    assert f"{f.socket_rp:.2f}" == "0.65"
    assert pedal.PRICE_RP_KWH == 26.5 and pedal.KWH_J == 3.6e6 and pedal.KETTLE_W == 2000.0
    assert f"{f.kettle_s:.0f}" == "45" and f"{f.kettle_s:.1f}" == "44.9"
    # Nothing lost it would be the cup's heat over 2 kW: 44.5 s.
    assert f"{pedal.heat_j(CUP) / pedal.KETTLE_W:.1f}" == "44.5"
    assert f.kettle_s == pytest.approx(pedal.boil_s(CUP, 15.0, pedal.KETTLE_W), rel=1e-15)


def test_the_12_v_bulb_needs_72_w_at_the_pedals_the_led_lamp_14_w_4_of_them_friction():
    bulb = pedal.point(BULB, pedal.cadence_at_volts(BULB, 12.0))
    assert bulb.volts == pytest.approx(12.0, rel=1e-12) and bulb.bulb_w == pytest.approx(60.0, rel=1e-12)
    assert bulb.lamp_share == pytest.approx(1.0, rel=1e-12)
    assert f"{bulb.crank_w:.0f}" == "72" and f"{bulb.cadence_rpm:.1f}" == "67.6"
    assert pedal.keeps_up(bulb.crank_w) == "labourer"
    led = pedal.point(LED, pedal.cadence_at_volts(LED, 12.0))
    assert led.led_w == pytest.approx(9.0, rel=1e-12)
    assert f"{led.crank_w:.0f}" == "14" and f"{led.friction_w:.0f}" == "4" and f"{led.cadence_rpm:.1f}" == "64.3"
    assert pedal.cadence_at_volts(NOTHING, 12.0) is None
    assert pedal.cadence_at_volts(LED, 30.0) is None
    assert pedal_figures(CUP, BULB, 60.0).rated_rpm == pytest.approx(bulb.cadence_rpm, rel=1e-15)


def test_at_60_rpm_the_free_pedals_take_3_7_n_and_the_heater_97_n():
    free = pedal.point(NOTHING, 60.0)
    assert free.current_a == 0.0 and free.loads_w == 0.0 and free.efficiency == 0.0
    assert f"{free.pedal_n:.1f}" == "3.7" and f"{free.crank_w:.0f}" == "4"
    heated = pedal.point(HEATER, 60.0)
    assert f"{heated.pedal_n:.0f}" == "97" and f"{heated.crank_w:.1f}" == "103.7"
    still = pedal.point(HEATER, 0.0)
    assert still.crank_w == still.pedal_n == still.crank_nm == still.friction_w == 0.0


def test_an_hour_at_100_w_takes_344_kcal_and_is_worth_2_2_rappen_a_kwh_takes_12_3_hours():
    f = _rider("fit")
    assert f"{f.hour_kcal:.0f}" == "344"
    assert f"{f.kwh_hours:.1f}" == "12.3" and f"{f.hour_rp:.1f}" == "2.2" and f"{f.hour_rp:.2f}" == "2.15"
    assert f.food_kcal == pytest.approx(f.hour_kcal * f.boil_s / 3600, rel=1e-12)


def test_a_household_s_4500_kwh_are_513_w_day_and_night_six_fit_riders_a_kettle_25():
    f = _rider("fit")
    assert pedal.HOUSEHOLD_KWH == 4500.0 and pedal.YEAR_H == 8766.0
    assert f"{pedal.HOUSEHOLD_KWH * 1000 / pedal.YEAR_H:.0f}" == "513"
    assert f"{f.household_riders:.1f}" == "6.3"
    assert f"{pedal.KETTLE_W / f.point.heater_w:.0f}" == "25"
    free = pedal_figures(CUP, NOTHING, 60.0)
    assert free.kwh_hours is None and free.household_riders is None and free.hour_rp == 0.0
    off = pedal_figures(CUP, BULB, 60.0)
    assert off.boil_s is None and off.hottest_c is None and off.food_kcal is None and off.heater_j is None


def test_the_cup_s_closed_form_goes_on_from_where_it_stands():
    heat = 80.0
    whole = pedal.temperature_c(CUP, 15.0, heat, 900.0)
    halves = pedal.temperature_c(CUP, pedal.temperature_c(CUP, 15.0, heat, 450.0), heat, 450.0)
    assert halves == pytest.approx(whole, rel=1e-13)
    # Its slope is Newton's with the heater: C·dT/dt = P − hA·(T − T_R).
    t, h = 300.0, 1e-3
    slope = (pedal.temperature_c(CUP, 15.0, heat, t + h) - pedal.temperature_c(CUP, 15.0, heat, t - h)) / (2 * h)
    now = pedal.temperature_c(CUP, 15.0, heat, t)
    assert slope * pedal.heat_capacity_j_k(CUP) == pytest.approx(heat - 0.5 * (now - 20.0), rel=1e-7)
    # It boils when the closed form says, and stays there.
    boil = pedal.boil_s(CUP, 15.0, heat)
    assert pedal.temperature_c(CUP, 15.0, heat, boil * (1 - 1e-9)) < 100.0
    assert pedal.temperature_c(CUP, 15.0, heat, boil * 1.5) == 100.0
    assert pedal.boil_s(CUP, 100.0, 0.0) == 0.0 and pedal.temperature_c(CUP, 100.0, 0.0, 10.0) == 100.0


def test_the_food_and_the_socket_scale_as_their_formulas():
    assert pedal.food_kcal(100.0, 3600.0) == pytest.approx(100 * 3600 / 0.25 / 4184, rel=1e-15)
    assert pedal.socket_rp(3.6e6) == 26.5 and pedal.socket_rp(0.0) == 0.0


def test_the_shared_machine_makes_k_omega_and_needs_k_i_and_its_friction():
    m = dc_machine.DcMachine(k_v_s=0.1, resistance_ohm=0.5, friction_nm=0.03)
    assert dc_machine.emf_v(m, 100.0) == pytest.approx(10.0)
    assert dc_machine.current_a(m, 100.0, 4.5) == pytest.approx(2.0)
    assert dc_machine.current_a(m, 100.0, None) == 0.0
    assert dc_machine.terminal_v(m, 100.0, 2.0) == pytest.approx(9.0)
    assert dc_machine.shaft_nm(m, 100.0, 2.0) == pytest.approx(0.23)
    assert dc_machine.shaft_nm(m, 0.0, 0.0) == 0.0
    # The speed for a shaft power turned round, the friction alone, none at all.
    w = dc_machine.speed_for(m, 4.5, 23.0)
    assert (dc_machine.shaft_nm(m, w, dc_machine.current_a(m, w, 4.5))) * w == pytest.approx(23.0, rel=1e-13)
    assert dc_machine.speed_for(m, None, 3.0) == pytest.approx(100.0)
    bare = dc_machine.DcMachine(k_v_s=0.1, resistance_ohm=0.5)
    assert dc_machine.speed_for(bare, None, 1.0) == math.inf and dc_machine.speed_for(bare, None, 0.0) == 0.0
    # A tiny power, where the friction takes nearly all: no digits lost.
    tiny = dc_machine.speed_for(m, 4.5, 1e-12)
    assert tiny == pytest.approx(1e-12 / 0.03, rel=1e-9)


def test_the_machine_and_the_page_refuse_what_cannot_be():
    with pytest.raises(ValueError, match="constant"):
        dc_machine.DcMachine(k_v_s=0.0, resistance_ohm=1.0)
    with pytest.raises(ValueError, match="resistance"):
        dc_machine.DcMachine(k_v_s=0.1, resistance_ohm=math.nan)
    with pytest.raises(ValueError, match="friction"):
        dc_machine.DcMachine(k_v_s=0.1, resistance_ohm=1.0, friction_nm=-1.0)
    m = pedal.GENERATOR
    with pytest.raises(ValueError, match="forwards"):
        dc_machine.emf_v(m, -1.0)
    with pytest.raises(ValueError, match="load"):
        dc_machine.current_a(m, 1.0, 0.0)
    with pytest.raises(ValueError, match="shaft"):
        dc_machine.speed_for(m, 1.0, -1.0)
    with pytest.raises(ValueError, match=r"0\.05 to 2 kg"):
        pedal.Cup(water_kg=3.0)
    with pytest.raises(ValueError, match="poured"):
        pedal.Cup(start_c=101.0)
    with pytest.raises(ValueError, match="0 to 130 rpm"):
        pedal.point(HEATER, 131.0)
    with pytest.raises(ValueError, match="rider"):
        pedal.pedal_force_n(-1.0, 60.0)
    with pytest.raises(ValueError, match="voltage"):
        pedal.cadence_at_volts(HEATER, -1.0)
    with pytest.raises(ValueError, match="heater"):
        pedal.hottest_c(math.inf)
    with pytest.raises(ValueError, match="time"):
        pedal.temperature_c(CUP, 15.0, 10.0, -1.0)
    with pytest.raises(ValueError, match="0 to 100"):
        pedal.boil_s(CUP, 120.0, 10.0)
    with pytest.raises(ValueError, match="0 to 100"):
        pedal.temperature_c(CUP, -1.0, 10.0, 1.0)
    with pytest.raises(ValueError, match="naught or more"):
        pedal.food_kcal(1.0, -1.0)
    with pytest.raises(ValueError, match="energy"):
        pedal.socket_rp(-1.0)


def test_the_checks_hold_and_their_words_state_their_figures():
    assert all(isinstance(s, Source) and s.url.startswith("https://") for c in cases("pedal") for s in c.sources)
    found = {r.key: r for r in results("pedal")}
    assert set(found) == {"cup_heat", "boil_time", "food", "socket", "generator", "pedal_force"}
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert found["cup_heat"].expected == 88_910.0
    assert f"{found['boil_time'].expected:.1f}" == "1409.0" and f"{found['boil_time'].expected / 60:.1f}" == "23.5"
    assert f"{pedal.point(HEATER, 60.0).heater_w:.2f}" == "84.22"
    assert f"{found['food'].expected:.2f}" == "344.17"
    assert f"{found['socket'].expected:.4f}" == "0.6545"
    assert f"{found['generator'].expected:.2f}" == "103.70"
    p = pedal.point(HEATER, 60.0)
    assert f"{p.emf_v:.3f}" == "11.310" and f"{p.current_a:.3f}" == "8.378"
    assert f"{p.crank_nm * 0.95 / 30:.4f}" == "0.5227" and f"{p.crank_w * 0.95:.2f}" == "98.52"
    assert f"{found['pedal_force'].expected:.2f}" == "95.37"
    assert {r.key for r in found.values() if r.derived} == {"boil_time", "generator"}
