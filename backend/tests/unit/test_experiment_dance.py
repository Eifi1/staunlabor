"""The electrostatic dance: the engine, every figure its page states, and its checks."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import dance_run
from staunlabor.domain.experiments import electrostatic_dance as e
from staunlabor.domain.experiments.constants import G
from tests.unit.ode import rk4

pytestmark = pytest.mark.unit

BOX = e.Box()
MIDDLE = 12
RUN = dance_run(BOX, 10.0)


def _still_frame(run: e.DanceRun) -> int:
    return next(i for i in range(1, len(run.dancing)) if run.dancing[i] == 0)


def test_the_page_s_plate_holds_100_nc_on_20_by_20_cm_a_field_of_282_kv_per_m():
    assert BOX.plate_charge_c == 100e-9 and BOX.plate_area_m2 == 0.04 and BOX.gap_m == 0.03
    assert BOX.beads == 25 and not BOX.held and BOX.air
    f = e.figures(BOX)
    assert f.field_v_m / 1000 == pytest.approx(282.4, abs=0.05)
    # Under air's 3 MV/m by a factor of ten; the plate would spark above 1060 nC.
    assert e.BREAKDOWN_V_M / f.field_v_m == pytest.approx(10.6, abs=0.05)
    assert e.BREAKDOWN_V_M * e.EPSILON_0 * BOX.plate_area_m2 * 1e9 == pytest.approx(1062.5, abs=0.05)
    # A bead's lowest point travels 27 mm, the gap less the middle bead's 3 mm.
    assert e.travel_m(BOX, BOX.radius_m) * 1000 == pytest.approx(27.0, rel=1e-12)


def test_the_beads_run_from_1_2_to_1_8_mm_the_middle_one_1_5_mm_and_0_28_mg_of_foam():
    radii = e.radii_m(BOX)
    assert len(radii) == 25 and radii[MIDDLE] == BOX.radius_m
    assert radii[0] * 1000 == pytest.approx(1.2, rel=1e-12) and radii[-1] * 1000 == pytest.approx(1.8, rel=1e-12)
    assert e.figures(BOX).bead_kg * 1e6 == pytest.approx(0.283, abs=0.0005)
    assert BOX.foam_kg_m3 == 20.0 and BOX.restitution == 0.5
    assert e.DRAG_COEFFICIENT == 0.47 and e.AIR_DENSITY == 1.204
    # A rebound whose hop would last under 0.1 ms ends a bead's dance.
    shortest_ms = e.SHORTEST_HOP_S * 1000
    assert shortest_ms == pytest.approx(0.1, rel=1e-12)


def test_a_bead_on_the_copper_holds_116_pc_maxwell_s_pi_squared_over_six_of_the_plane_s_own_charge():
    f = e.figures(BOX)
    assert f.bead_c * 1e12 == pytest.approx(116.3, abs=0.05)
    sigma = BOX.plate_charge_c / BOX.plate_area_m2
    own = sigma * 4 * math.pi * BOX.radius_m**2
    assert f.bead_c / own == pytest.approx(math.pi**2 / 6, rel=1e-13)
    assert math.pi**2 / 6 == pytest.approx(1.645, abs=0.0005)
    # The copper's charge, on the bead as the plate is laid on.
    assert -e.start(BOX).charges_c[MIDDLE] == pytest.approx(f.bead_c, rel=1e-15)


def test_at_contact_the_field_pushes_with_83_percent_of_q_e_zeta_3_plus_a_sixth_against_pi_squared_over_six():
    contact, apery = e.CONTACT_FACTOR, e.APERY
    assert contact == pytest.approx(1.3687, abs=5e-5)
    # Apéry's constant from its series.
    assert apery == pytest.approx(math.fsum(1 / n**3 for n in range(1, 200001)), abs=2e-11)
    field = e.field_v_m(BOX, BOX.plate_charge_c)
    push = e.contact_force_n(BOX.radius_m, field)
    in_flight = e.bead_charge_c(BOX.radius_m, field) * field
    assert push / in_flight == pytest.approx(0.832, abs=0.0005)


def test_the_middle_bead_leaves_the_copper_from_rest_at_90_kv_per_m_31_9_nc_on_the_plate():
    f = e.figures(BOX)
    assert f.lift_field_v_m / 1000 == pytest.approx(90.0, abs=0.05)
    assert f.lift_c * 1e9 == pytest.approx(31.9, abs=0.05)
    m = e.mass_kg(BOX, BOX.radius_m)
    assert e.contact_force_n(BOX.radius_m, f.lift_field_v_m) == pytest.approx(m * G, rel=1e-13)
    # E² = ρ·g·r/(3·c·ε₀).
    assert f.lift_field_v_m**2 == pytest.approx(
        BOX.foam_kg_m3 * G * BOX.radius_m / (3 * e.CONTACT_FACTOR * e.EPSILON_0), rel=1e-13
    )
    # The smallest bead at 28.5 nC, the largest at 34.9 nC: E ∝ √r.
    assert f.first_lift_c * 1e9 == pytest.approx(28.5, abs=0.05)
    assert f.last_lift_c * 1e9 == pytest.approx(34.9, abs=0.05)
    assert f.last_lift_c / f.first_lift_c == pytest.approx(math.sqrt(1.8 / 1.2), rel=1e-13)


def test_a_steel_ball_of_1_mm_would_need_14_5_kv_per_cm_as_mednis_computes():
    steel = e.Box(radius_m=0.001, foam_kg_m3=7800.0, gap_m=0.01)
    assert e.lift_field_v_m(steel, 0.001) / 1e5 == pytest.approx(14.51, abs=0.01)


def test_in_flight_the_push_outweighs_the_bead_from_82_kv_per_m_below_the_lift_off():
    f = e.figures(BOX)
    assert f.balance_field_v_m / 1000 == pytest.approx(82.1, abs=0.05)
    # The task's E² = 2ρgr/(π²ε₀): the push in flight, q·E = m·g.
    assert f.balance_field_v_m**2 == pytest.approx(
        2 * BOX.foam_kg_m3 * G * BOX.radius_m / (math.pi**2 * e.EPSILON_0), rel=1e-13
    )
    # At contact the plane holds the bead back: it needs 9.6 % more field to leave.
    assert f.lift_field_v_m / f.balance_field_v_m == pytest.approx(1.096, abs=0.0005)
    # On the plate: 29.1 nC, against the 31.9 nC that lift it.
    assert f.balance_field_v_m * e.EPSILON_0 * BOX.plate_area_m2 * 1e9 == pytest.approx(29.1, abs=0.05)


def test_its_first_flight_takes_23_ms_and_hopping_held_it_crosses_35_5_times_a_second_8_3_na():
    f = e.figures(BOX)
    assert f.across_s * 1000 == pytest.approx(23.3, abs=0.05)
    assert f.rate_per_s == pytest.approx(35.5, abs=0.05)
    assert f.current_a * 1e9 == pytest.approx(8.3, abs=0.05)
    hopping = e.steady(BOX, BOX.radius_m, f.field_v_m)
    assert hopping is not None
    assert hopping.current_a == pytest.approx(2 * f.bead_c * hopping.rate_per_s, rel=1e-13)
    assert hopping.rate_per_s == pytest.approx(1 / (hopping.up_s + hopping.down_s), rel=1e-13)
    # Without air: 40.1 a second, 9.3 nA.
    vacuum = e.figures(replace(BOX, air=False))
    assert vacuum.rate_per_s == pytest.approx(40.1, abs=0.05)
    assert vacuum.current_a * 1e9 == pytest.approx(9.3, abs=0.05)


def test_twice_the_charge_makes_a_bead_cross_twice_as_often_carrying_twice_as_much_four_times_the_current():
    field = e.field_v_m(BOX, BOX.plate_charge_c)
    for box in (BOX, replace(BOX, air=False)):
        once = e.steady(box, box.radius_m, field)
        twice = e.steady(box, box.radius_m, 2 * field)
        assert once is not None and twice is not None
        assert twice.rate_per_s / once.rate_per_s == pytest.approx(2.0, abs=0.005)
        assert twice.current_a / once.current_a == pytest.approx(4.0, abs=0.005)


def test_the_dance_stops_after_4_5_s_and_651_round_trips_leaving_22_nc_a_fifth_on_the_plate():
    still = _still_frame(RUN)
    assert RUN.times_s[still] == pytest.approx(4.5, abs=1e-9)
    assert RUN.dancing[still - 1] == 1
    assert RUN.hops[-1] == 651
    assert RUN.plate_c[-1] * 1e9 == pytest.approx(22.2, abs=0.05)
    assert RUN.plate_c[-1] / BOX.plate_charge_c == pytest.approx(0.22, abs=0.005)
    assert RUN.carried_c[-1] * 1e9 == pytest.approx(77.8, abs=0.05)
    # What the beads took is what the plate lost.
    for plate, carried in zip(RUN.plate_c, RUN.carried_c, strict=True):
        assert plate + carried == pytest.approx(BOX.plate_charge_c, rel=1e-13)


def test_half_the_charge_is_gone_in_half_a_second_the_next_half_takes_twice_as_long():
    assert RUN.plate_c[30] * 1e9 == pytest.approx(48.6, abs=0.05)
    assert RUN.hops[30] == 304
    halved = next(i for i, q in enumerate(RUN.plate_c) if q <= 50e-9)
    quartered = next(i for i, q in enumerate(RUN.plate_c) if q <= 25e-9)
    assert RUN.times_s[halved] == pytest.approx(0.48, abs=0.01)
    assert RUN.times_s[quartered] - RUN.times_s[halved] == pytest.approx(1.0, abs=0.01)
    # An exponential would halve in equal times: this one takes twice as long for the second half.
    assert (RUN.times_s[quartered] - RUN.times_s[halved]) / RUN.times_s[halved] > 2


def test_the_largest_beads_stop_first_and_the_smallest_last():
    state = e.start(BOX)
    stopped: list[float | None] = [None] * BOX.beads
    for frame in range(1, 301):
        state = e.advance(BOX, state, e.FRAME_S)
        for i, lying in enumerate(state.resting):
            if lying and stopped[i] is None:
                stopped[i] = frame * e.FRAME_S
    assert all(s is not None for s in stopped)
    times = [s for s in stopped if s is not None]
    assert max(times[-5:]) < min(times[:5])
    assert times[-1] == pytest.approx(1.8, abs=0.02) and times[0] == pytest.approx(4.5, abs=0.02)


def test_the_plate_laid_on_again_with_what_is_left_lifts_no_bead():
    left = replace(BOX, plate_charge_c=RUN.plate_c[-1])
    assert left.plate_charge_c < e.figures(BOX).first_lift_c
    after = e.advance(left, e.start(left), 1.0)
    assert all(after.resting) and after.hops == 0


def test_a_hopping_bead_stops_at_69_kv_per_m_with_air_and_at_63_6_without_below_its_lift_off():
    f = e.figures(BOX)
    assert f.stop_field_v_m / 1000 == pytest.approx(69.1, abs=0.05)
    assert f.stop_c * 1e9 == pytest.approx(24.5, abs=0.05)
    vacuum = e.figures(replace(BOX, air=False))
    assert vacuum.stop_field_v_m / 1000 == pytest.approx(63.6, abs=0.05)
    assert vacuum.stop_c * 1e9 == pytest.approx(22.5, abs=0.05)
    # Without air, IPhO's q·E = (1 − e²)/(1 + e²)·m·g: √(3/5) of the balance in flight.
    assert vacuum.stop_field_v_m / f.balance_field_v_m == pytest.approx(math.sqrt(0.6), rel=1e-9)
    # Keeping none of its speed, it would stop at the balance, 29.1 nC.
    dull = e.figures(replace(BOX, air=False, restitution=0.0))
    assert dull.stop_c * 1e9 == pytest.approx(29.1, abs=0.05)
    assert dull.stop_field_v_m == pytest.approx(f.balance_field_v_m, rel=1e-9)
    assert e.steady(BOX, BOX.radius_m, f.stop_field_v_m * 1.0001) is not None
    # Without air the dance goes on down to a smaller charge on the plate: 20.1 nC, not 22.2.
    in_vacuum = dance_run(replace(BOX, air=False), 10.0)
    assert in_vacuum.plate_c[-1] * 1e9 == pytest.approx(20.1, abs=0.05)
    assert in_vacuum.plate_c[-1] < RUN.plate_c[-1]
    assert e.steady(BOX, BOX.radius_m, f.stop_field_v_m * 0.9999) is None


def test_held_the_plate_keeps_every_bead_hopping_890_round_trips_a_second_0_21_microamperes():
    held = replace(BOX, held=True)
    ran = dance_run(held, 4.0)
    assert set(ran.plate_c) == {BOX.plate_charge_c}
    assert ran.dancing[-1] == 25
    rate = (ran.hops[-1] - ran.hops[120]) / 2
    assert rate == pytest.approx(890, abs=5)
    assert (ran.carried_c[-1] - ran.carried_c[120]) / 2 * 1e6 == pytest.approx(0.21, abs=0.005)


def test_held_the_middle_bead_hops_at_its_steady_round_trip():
    held = replace(BOX, held=True)
    hopping = e.steady(held, held.radius_m, e.field_v_m(held, held.plate_charge_c))
    assert hopping is not None
    state = e.advance(held, e.start(held), 2.0)
    # From there, one round trip: the bead's charge turns twice.
    turns, before, t = [], state.charges_c[MIDDLE], 0.0
    step = 1e-5
    while len(turns) < 3:
        state = e.advance(held, state, step)
        t += step
        if (state.charges_c[MIDDLE] > 0) != (before > 0):
            turns.append(t)
        before = state.charges_c[MIDDLE]
    assert turns[2] - turns[0] == pytest.approx(1 / hopping.rate_per_s, abs=2 * step)


def test_a_flight_is_the_full_equation_of_motion_stepped_by_runge_kutta():
    flights = (
        (0.0, 0.0, 400.0, 7.0, 0.02),
        (0.0, 3.0, 100.0, 7.0, 0.01),
        (0.0, 30.0, 100.0, 7.0, 0.01),
        (0.01, 2.0, -100.0, 7.0, 0.03),
        (0.01, -2.0, 100.0, 7.0, 0.05),
        (0.0, 1.0, -G, 0.0, 0.1),
        (0.0, 1.0, 0.0, 7.0, 0.2),
        (0.003, -1.5, -50.0, 3.0, 0.02),
    )
    for y, v, a, k, t in flights:
        trace = rk4(lambda _t, s, a=a, k=k: (s[1], a - k * s[1] * abs(s[1])), (y, v), t / 20000, t)
        moved = e.move(y, v, a, k, t)
        assert moved[0] == pytest.approx(trace.states[0][-1], rel=1e-10, abs=1e-14)
        assert moved[1] == pytest.approx(trace.states[1][-1], rel=1e-10, abs=1e-14)


def test_the_time_to_a_plate_lands_the_bead_on_it():
    travel = 0.027
    for y, v, a, k in (
        (0.0, 0.0, 100.0, 7.0),
        (0.0, 1.0, -20.0, 7.0),
        (0.0, 0.5, -20.0, 7.0),
        (travel, -0.3, -200.0, 7.0),
        (0.005, 0.5, 30.0, 7.0),
        (0.005, -2.0, 30.0, 7.0),
        (0.005, -0.1, 30.0, 0.0),
        (0.005, 0.4, 0.0, 7.0),
    ):
        t, top = e.to_plate(y, v, a, k, travel)
        landed, _ = e.move(y, v, a, k, t)
        assert landed == pytest.approx(travel if top else 0.0, abs=1e-15)
    assert e.to_plate(0.0, 0.0, 0.0, 7.0, travel) == (math.inf, False)


def test_frames_land_where_one_long_step_does():
    framed = e.start(BOX)
    for _ in range(60):
        framed = e.advance(BOX, framed, e.FRAME_S)
    whole = e.advance(BOX, e.start(BOX), 1.0)
    assert framed.hops == whole.hops and framed.resting == whole.resting
    assert framed.plate_c == pytest.approx(whole.plate_c, rel=1e-12)
    for a, b in zip(framed.heights_m, whole.heights_m, strict=True):
        assert a == pytest.approx(b, abs=1e-12)


def test_beads_stay_between_the_plates_and_lie_on_the_copper_once_still():
    state = RUN.last
    assert all(state.resting) and set(state.heights_m) == {0.0} and set(state.speeds_m_s) == {0.0}
    field = e.field_v_m(BOX, state.plate_c)
    for r, q in zip(e.radii_m(BOX), state.charges_c, strict=True):
        assert q == pytest.approx(-e.bead_charge_c(r, field), rel=1e-15)
    mid = e.advance(BOX, e.start(BOX), 0.7)
    for r, y in zip(e.radii_m(BOX), mid.heights_m, strict=True):
        assert 0.0 <= y <= e.travel_m(BOX, r)


def test_a_bead_at_the_plate_takes_the_plate_s_sign_and_the_plate_loses_what_it_exchanged():
    held = e.advance(replace(BOX, held=True), e.start(BOX), 0.2)
    rubbed = e.advance(BOX, e.start(BOX), 0.2)
    assert any(q > 0 for q in rubbed.charges_c) and any(q < 0 for q in rubbed.charges_c)
    assert held.plate_c == BOX.plate_charge_c
    assert rubbed.plate_c == pytest.approx(BOX.plate_charge_c - rubbed.carried_c, rel=1e-14)


def test_the_box_refuses_what_it_cannot_hold():
    with pytest.raises(ValueError):
        e.Box(radius_m=0.01)
    with pytest.raises(ValueError):
        e.Box(gap_m=0.004)
    with pytest.raises(ValueError):
        e.Box(plate_charge_c=0.0)
    with pytest.raises(ValueError):
        e.Box(plate_charge_c=2e-6)
    with pytest.raises(ValueError):
        e.Box(beads=0)
    with pytest.raises(ValueError):
        e.Box(restitution=1.0)
    with pytest.raises(ValueError):
        e.advance(BOX, e.start(BOX), -1.0)
    with pytest.raises(ValueError):
        e.advance(replace(BOX, beads=3), e.start(BOX), 0.1)
    with pytest.raises(ValueError):
        dance_run(BOX, 200.0)
    with pytest.raises(ValueError):
        dance_run(BOX, 1.0, step_s=0.0)


def test_the_dance_s_checks_hold_within_their_tolerances_and_state_what_their_words_say():
    found = {r.key: r for r in checks.results("dance")}
    for result in found.values():
        assert result.deviation <= result.tolerance, result.key
    assert found["charge"].measured == pytest.approx(116.27, abs=0.005)
    assert found["lift"].measured == pytest.approx(31.86, abs=0.005)
    assert found["across"].measured == pytest.approx(23.26, abs=0.005)
    assert found["current"].measured == pytest.approx(9.335, abs=0.0005)
    assert found["stop"].measured == pytest.approx(22.51, abs=0.005)
    assert found["across"].setting["plate"] == "held"
    assert found["current"].setting["air"] == "vacuum" and found["stop"].setting["air"] == "vacuum"


def test_the_dance_s_checks_quote_their_sources_and_name_the_engine_they_measure():
    cases = checks.cases("dance")
    assert [c.key for c in cases] == ["charge", "lift", "across", "current", "stop"]
    assert all(s.quote and s.url.startswith("https://") for c in cases for s in c.sources)
    assert [c.key for c in cases if not c.derived] == ["charge"]
    assert checks.fingerprint("dance") != checks.fingerprint("kelvin")
