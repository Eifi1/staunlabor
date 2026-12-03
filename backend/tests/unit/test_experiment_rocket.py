"""The water rocket's engine against what its page says.

Every figure in the page's prose is asserted here. The water phase is held to
the tests' own Runge–Kutta (``tests/unit/ode.py``) at a finer step, the push
without gravity and drag to Tsiolkovsky's integral and its two bounds, the
air pulse to the choked flow's formulas, the climb to the closed form of a
throw with quadratic drag; frames of any length land on the steps' states.
"""

from __future__ import annotations

import math
import random
from dataclasses import replace

import pytest

from staunlabor.domain.experiments import rocket as r
from staunlabor.domain.experiments.constants import G
from tests.unit.ode import rk4

pytestmark = pytest.mark.unit

BOTTLE = r.Rocket()


@pytest.fixture(scope="module")
def shown() -> r.RocketFigures:
    return r.figures(BOTTLE)


@pytest.fixture(scope="module")
def best() -> tuple[float, float]:
    return r.best_fill(BOTTLE)


@pytest.fixture(scope="module")
def best_bare() -> tuple[float, float]:
    return r.best_fill(BOTTLE, pulse=False)


def _fill(share: float, **more: float) -> r.Rocket:
    return replace(BOTTLE, fill=share, **more)


def test_the_exhibit_is_a_1_5_litre_bottle_half_full_pumped_to_4_bar_through_its_22_mm_neck():
    assert BOTTLE.volume_m3 == 0.0015 and BOTTLE.fill == 0.5 and BOTTLE.gauge_pa == 4e5
    assert BOTTLE.nozzle_m == 0.022 and BOTTLE.dry_kg == 0.1 and BOTTLE.diameter_m == 0.09
    assert BOTTLE.drag == 0.5 and BOTTLE.exponent == r.GAMMA == 1.4


def test_the_jet_leaves_at_28_3_m_s_and_pushes_with_304_n_35_times_gravity(shown: r.RocketFigures):
    assert shown.jet_m_s == pytest.approx(math.sqrt(2 * 4e5 / 1000), rel=1e-15)
    assert round(shown.jet_m_s, 1) == 28.3
    assert shown.thrust_n == pytest.approx(2 * 4e5 * math.pi * 0.022**2 / 4, rel=1e-12)
    assert round(shown.thrust_n) == 304
    assert shown.launch_m_s2 is not None
    assert round(shown.launch_m_s2) == 346 and round(shown.launch_m_s2 / G) == 35
    assert round(1000 * shown.air_kg, 1) == 4.5 and shown.water_kg == pytest.approx(0.75)


def test_half_full_the_water_is_out_after_0_105_s_at_35_2_m_s_only_1_7_m_up(shown: r.RocketFigures):
    assert round(shown.burn_s, 3) == 0.105
    assert round(shown.burnout_m_s, 1) == 35.2
    assert round(shown.burnout_m, 1) == 1.7
    assert round(shown.jet_end_m_s, 1) == 13.3
    assert shown.drains and shown.water_left_kg == 0.0


def test_the_air_pulse_takes_16_ms_and_adds_2_3_m_s(shown: r.RocketFigures):
    assert round(1000 * shown.pulse_s) == 16
    assert round(shown.top_m_s, 1) == 37.6
    assert round(shown.top_m_s - shown.burnout_m_s, 1) == 2.3


def test_half_full_it_climbs_37_3_m_in_2_5_s_and_lands_after_5_6_s(shown: r.RocketFigures):
    assert round(shown.apogee_m, 1) == 37.3
    assert round(shown.apogee_s, 1) == 2.5
    assert round(shown.flight_s, 1) == 5.6
    assert round(shown.landing_m_s, 1) == 19.9
    # Without the air pulse, 34.2 m.
    assert round(shown.apogee_bare_m, 1) == 34.2


def test_the_best_fill_is_28_percent_for_43_8_m_and_a_third_climbs_within_one_percent_of_it(
    best: tuple[float, float],
):
    fill, height = best
    assert round(100 * fill) == 28
    assert round(height, 1) == 43.8
    third = r.apogee_m(_fill(1 / 3))
    assert round(third, 1) == 43.4
    assert third / height > 0.99
    assert r.apogee_m(_fill(fill - 0.01)) < height and r.apogee_m(_fill(fill + 0.01)) < height


def test_without_the_air_pulse_the_best_fill_is_38_percent_for_36_4_m(best_bare: tuple[float, float]):
    fill, height = best_bare
    assert round(100 * fill) == 38
    assert round(height, 1) == 36.4


def test_empty_it_climbs_13_6_m_on_the_air_alone_and_nearly_full_hardly_at_all():
    assert round(r.apogee_m(_fill(0.0)), 1) == 13.6
    assert round(r.apogee_m(_fill(0.0, gauge_pa=2e5)), 1) == 2.8
    assert r.apogee_m(_fill(0.0), pulse=False) == 0.0
    assert round(r.apogee_m(_fill(0.8)), 1) == 3.1
    assert round(r.apogee_m(_fill(0.9)), 1) == 0.5


def test_the_water_s_own_speed_in_the_bottle_would_make_the_jet_a_fifth_of_a_percent_faster():
    # Fischer et al.'s w_e = v_e·(1 + r⁴/(2R⁴) + …), r and R the neck's and the bottle's radii.
    assert round(100 * (BOTTLE.nozzle_m / BOTTLE.diameter_m) ** 4 / 2, 1) == 0.2
    assert (1 / 3) ** 4 / 2 < 0.01


def test_past_68_percent_the_air_is_spent_before_the_water_is_out():
    assert round(100 * r.most_fill(BOTTLE)) == 68
    assert r.most_fill(BOTTLE) == pytest.approx(1 - (101325 / 501325) ** (1 / 1.4), rel=1e-15)
    full = r.figures(_fill(0.8))
    assert not full.drains and full.pulse_s == 0.0 and full.jet_end_m_s == 0.0
    # The water carried up: what the air, at the outside pressure, leaves room for.
    room = 0.0015 * 0.2 * (501325 / 101325) ** (1 / 1.4)
    assert full.water_left_kg == pytest.approx(1000 * (0.0015 - room), rel=1e-9)
    assert full.apogee_bare_m == full.apogee_m


def test_the_water_alone_without_gravity_and_drag_gives_36_6_m_s_between_tsiolkovsky_s_59_4_and_28_0(
    shown: r.RocketFigures,
):
    assert round(shown.ideal_dv_m_s, 1) == 36.6
    assert round(shown.rocket_first_m_s, 1) == 59.4
    assert round(shown.rocket_last_m_s, 1) == 28.0
    assert shown.rocket_last_m_s < shown.ideal_dv_m_s < shown.rocket_first_m_s
    # Gravity and drag take 1.4 m/s of it in the tenth of a second.
    assert round(shown.ideal_dv_m_s - shown.burnout_m_s, 1) == 1.4


def test_the_water_alone_pushes_hardest_at_38_percent_with_38_8_m_s():
    pushes = [(r.ideal_dv_m_s(_fill(k / 100)), k) for k in range(1, 96)]
    most, k = max(pushes)
    assert k == 38 and round(most, 1) == 38.8


def test_tsiolkovsky_s_integral_is_the_push_without_gravity_and_drag_for_any_fill():
    for rocket in (_fill(0.1), BOTTLE, _fill(0.6), _fill(0.3, exponent=1.0, gauge_pa=7e5)):
        m_air, v0, p0 = r.air_start_kg(rocket), r.air_start_m3(rocket), r.start_pa(rocket)

        def rate(v: float, rocket: r.Rocket = rocket, m_air: float = m_air, v0: float = v0, p0: float = p0) -> float:
            u = math.sqrt(2 * (p0 * (v0 / v) ** rocket.exponent - r.AIR_PA) / 1000)
            return u * 1000 / (rocket.dry_kg + m_air + 1000 * (rocket.volume_m3 - v))

        n, a, b = 4000, v0, r.water_stop_m3(rocket)
        h = (b - a) / n
        simpson = h / 3 * sum((1 if k in (0, n) else 4 if k % 2 else 2) * rate(a + k * h) for k in range(n + 1))
        assert r.ideal_dv_m_s(rocket) == pytest.approx(simpson, rel=1e-9)


def test_the_water_phase_is_the_tests_own_runge_kutta_at_a_tenth_of_the_step():
    rocket = BOTTLE
    area, m_air = r.nozzle_m2(rocket), r.air_start_kg(rocket)
    k = 0.5 * 1.2 * rocket.drag * math.pi * rocket.diameter_m**2 / 4

    def f(_t: float, s: list[float]) -> list[float]:
        volume, _, v = s
        p = r.start_pa(rocket) * (r.air_start_m3(rocket) / volume) ** 1.4
        u = math.sqrt(2 * (p - 101325) / 1000)
        m = rocket.dry_kg + m_air + 1000 * (rocket.volume_m3 - volume)
        return [area * u, v, (1000 * area * u * u - k * v * abs(v)) / m - G]

    shown = r.figures(rocket)
    trace = rk4(f, [r.air_start_m3(rocket), 0.0, 0.0], 1e-5, shown.burn_s)
    assert trace.states[0][-1] == pytest.approx(rocket.volume_m3, rel=1e-9)
    assert trace.states[2][-1] == pytest.approx(shown.burnout_m_s, rel=1e-9)
    assert trace.states[1][-1] == pytest.approx(shown.burnout_m, rel=1e-8)


def test_the_air_pulse_is_choked_above_1_89_times_the_outside_pressure_and_smooth_through_it():
    assert pytest.approx(1.2**3.5, rel=1e-15) == r.CHOKED_RATIO
    assert round(r.CHOKED_RATIO, 2) == 1.89 and round(r.CHOKED_RATIO, 3) == 1.893
    rocket = _fill(0.0)
    m0 = r.air_start_kg(rocket)
    flow, push = r.air_out(rocket, m0)
    # Choked: ṁ = A·√(γ·ρ₀·p₀·(2/(γ+1))^((γ+1)/(γ−1))), the thrust ṁ·c* + (p* − p_a)·A.
    rho0, p0, area = m0 / rocket.volume_m3, r.start_pa(rocket), r.nozzle_m2(rocket)
    assert flow == pytest.approx(area * math.sqrt(1.4 * rho0 * p0 * (2 / 2.4) ** (2.4 / 0.4)), rel=1e-12)
    c_star = math.sqrt(1.4 * p0 * (2 / 2.4) ** 3.5 / (rho0 * (2 / 2.4) ** 2.5))
    assert push == pytest.approx(flow * c_star + (p0 * (2 / 2.4) ** 3.5 - r.AIR_PA) * area, rel=1e-12)
    # Through the critical ratio the flow and the push go on without a jump.
    edge = m0 * (r.CHOKED_RATIO * r.AIR_PA / p0) ** (1 / 1.4)
    above, below = r.air_out(rocket, edge * (1 + 1e-9)), r.air_out(rocket, edge * (1 - 1e-9))
    assert above[0] == pytest.approx(below[0], rel=1e-6) and above[1] == pytest.approx(below[1], rel=1e-6)
    # At the outside pressure nothing leaves.
    assert r.air_out(rocket, r.air_end_kg(rocket)) == pytest.approx((0.0, 0.0), abs=1e-9)


def test_the_air_pulse_ends_with_the_bottle_at_the_outside_pressure():
    flight = r.launch(BOTTLE)
    while flight.phase != "rise":
        flight = r.step(BOTTLE, flight)
    assert flight.air_kg == r.air_end_kg(BOTTLE)
    assert r.pressure_pa(BOTTLE, flight.air_m3, flight.air_kg) == pytest.approx(r.AIR_PA, rel=1e-12)


def test_the_climb_after_the_push_is_the_closed_form_of_a_throw_with_quadratic_drag(shown: r.RocketFigures):
    mass = BOTTLE.dry_kg + r.air_end_kg(BOTTLE)
    psi = 1.2 * BOTTLE.drag * math.pi * BOTTLE.diameter_m**2 / 4 / (2 * mass)
    climb = math.log(1 + psi * shown.top_m_s**2 / G) / (2 * psi)
    assert shown.apogee_m == pytest.approx(shown.top_m + climb, rel=1e-9)
    # Without drag, the throw's v²/(2g).
    bare = r.figures(replace(BOTTLE, drag=0.0))
    assert bare.apogee_m == pytest.approx(bare.top_m + bare.top_m_s**2 / (2 * G), rel=1e-9)
    assert bare.landing_m_s == pytest.approx(math.sqrt(2 * G * bare.apogee_m), rel=1e-9)


def test_frames_of_any_length_land_on_the_states_the_steps_reach():
    stepped = [r.launch(BOTTLE)]
    while stepped[-1].phase != "landed":
        stepped.append(r.step(BOTTLE, stepped[-1]))
    times = [f.t_s for f in stepped]
    assert times == sorted(times)
    assert {f.phase for f in stepped} == {"water", "air", "rise", "fall", "landed"}
    rng = random.Random(7)
    flight, clock = r.launch(BOTTLE), 0.0
    while flight.phase != "landed":
        clock += rng.choice((1e-5, 3e-4, 1 / 60, 0.1))
        flight = r.advance(BOTTLE, flight, clock)
        assert flight in stepped
        assert flight.t_s <= clock + 1e-12
    assert flight == stepped[-1]


def test_a_run_samples_the_page_s_frames_to_the_landing(shown: r.RocketFigures):
    run = r.run(BOTTLE)
    assert run.t_s[0] == 0.0 and run.y_m[0] == 0.0 and run.gauge_pa[0] == pytest.approx(4e5)
    assert run.water_kg[0] == pytest.approx(0.75) and run.water_kg[-1] == 0.0
    assert run.y_m[-1] == 0.0 and run.t_s[-1] >= shown.flight_s
    assert max(run.y_m) <= shown.apogee_m and max(run.y_m) > shown.apogee_m - 0.01
    assert len(run.t_s) == math.ceil(shown.flight_s * r.SAMPLES_PER_S) + 1


def test_a_rocket_too_heavy_for_its_thrust_waits_on_the_launcher():
    stuck = replace(BOTTLE, fill=0.9, nozzle_m=0.005, gauge_pa=5e4)
    shown = r.figures(stuck)
    assert shown.launch_m_s2 is None and shown.apogee_m == 0.0 and shown.flight_s == shown.burn_s
    assert shown.landing_m_s == 0.0
    # A light rocket on a narrow neck lifts once enough water is out.
    late = replace(BOTTLE, fill=0.1, nozzle_m=0.004, dry_kg=0.02, gauge_pa=5e4)
    flight = r.launch(late)
    while flight.phase == "water" and flight.y_m == 0.0:
        flight = r.step(late, flight)
    assert r.figures(late).launch_m_s2 is None and flight.phase == "water" and flight.t_s > 0.5
    assert r.apogee_m(late) > 0


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"volume_m3": 1e-4}, "quarter of a litre"),
        ({"fill": 0.96}, "no water up to"),
        ({"fill": -0.1}, "no water up to"),
        ({"gauge_pa": 0.0}, "above the outside pressure"),
        ({"gauge_pa": 1.1e6}, "above the outside pressure"),
        ({"diameter_m": 0.02}, "between 3 and 30 cm"),
        ({"nozzle_m": 0.031}, "a third of the bottle"),
        ({"nozzle_m": 0.001}, "at least 2 mm"),
        ({"dry_kg": 0.005}, "10 g and 2 kg"),
        ({"drag": 2.5}, "drag coefficient"),
        ({"exponent": 0.9}, "isothermally"),
        ({"exponent": 1.5}, "isothermally"),
    ],
)
def test_a_bottle_out_of_its_bounds_is_refused(change: dict[str, float], message: str):
    with pytest.raises(ValueError, match=message):
        replace(BOTTLE, **change)


def test_fischer_and_colleagues_rocket_is_out_of_water_at_15_27_m_s_and_2_70_m_0_34_percent_below_their_15_32(
    best: tuple[float, float],
):
    theirs = r.Rocket(
        volume_m3=0.001,
        fill=0.35,
        gauge_pa=2e5,
        nozzle_m=0.009,
        dry_kg=0.125,
        diameter_m=0.08,
        drag=1.0,
        exponent=1.35,
    )
    shown = r.figures(theirs)
    assert round(shown.burnout_m_s, 2) == 15.27 and round(shown.burnout_m, 2) == 2.70
    assert round(100 * (1 - shown.burnout_m_s / 15.32), 2) == 0.34
    assert round(1000 * r.air_start_kg(theirs), 1) == 2.3
    # The page's check cases' figures: 304.1 N, 36.60 m/s, 37.29 m, the best
    # fill 28.5 % against a third, 15 % off, a third 0.8 % lower.
    page = r.figures(BOTTLE)
    assert round(page.thrust_n, 1) == 304.1
    assert round(page.ideal_dv_m_s, 2) == 36.60 and round(page.apogee_m, 2) == 37.29
    fill, height = best
    assert round(100 * fill, 1) == 28.5 and round(100 * (1 - 3 * fill)) == 15
    assert round(100 * (1 - r.apogee_m(_fill(1 / 3)) / height), 1) == 0.8


def test_with_the_air_pulse_the_model_meets_three_of_fischer_s_four_measured_flights_within_4_percent():
    # Their §9 and Table 2: 1 l, 143 g, 8 cm across, p₀ absolute against their
    # 1 bar outside; their 9-mm nozzle, C_d = 0.6 and n = 1.35 from the rest of
    # the paper. Water in ml, p₀ in bar, the measured height in m.
    launches = ((350, 3.5, 17.5), (325, 3.5, 17.1), (255, 3.0, 14.1), (255, 3.5, 17.4))
    short_with, short_without = [], []
    for water, p0, measured in launches:
        theirs = r.Rocket(
            volume_m3=0.001,
            fill=water / 1000,
            gauge_pa=(p0 - 1) * 1e5,
            nozzle_m=0.009,
            dry_kg=0.143,
            diameter_m=0.08,
            drag=0.6,
            exponent=1.35,
        )
        short_with.append(1 - r.apogee_m(theirs) / measured)
        short_without.append(1 - r.apogee_m(theirs, pulse=False) / measured)
    # Launch 1, the check case's: 17.4 m against 17.5 m.
    assert round(r.apogee_m(replace(BOTTLE, **_launch_1())), 1) == 17.4
    heights = [round(measured * (1 - d), 1) for (_, _, measured), d in zip(launches, short_with, strict=True)]
    bare = [round(measured * (1 - d), 1) for (_, _, measured), d in zip(launches, short_without, strict=True)]
    assert heights == [17.4, 17.5, 12.6, 16.8] and bare == [15.5, 15.3, 10.7, 13.8]
    assert sorted(abs(d) < 0.04 for d in short_with) == [False, True, True, True]
    assert round(100 * short_with[2]) == 11
    assert round(100 * min(short_without)) == 10 and round(100 * max(short_without)) == 24
    assert round(100 * short_without[0]) == 11


def _launch_1() -> dict[str, float]:
    return {
        "volume_m3": 0.001,
        "fill": 0.35,
        "gauge_pa": 2.5e5,
        "nozzle_m": 0.009,
        "dry_kg": 0.143,
        "diameter_m": 0.08,
        "drag": 0.6,
        "exponent": 1.35,
    }


def test_wheeler_s_flights_c_and_n_leave_at_53_3_and_42_m_s_here_against_59_and_67_seen():
    # His 2.1-l bottles at 88 psi (6.07 bar over the outside), 10 cm across,
    # the neck's 22 mm: flight C with 476 ml and 166 g, flight N empty and 95 g.
    psi = 6894.757
    flight_c = r.figures(
        replace(BOTTLE, volume_m3=0.0021, fill=0.476 / 2.1, gauge_pa=88 * psi, dry_kg=0.166, diameter_m=0.1)
    )
    assert round(flight_c.burnout_m_s, 1) == 38.9 and round(flight_c.top_m_s, 1) == 53.3
    flight_n = r.figures(replace(BOTTLE, volume_m3=0.0021, fill=0.0, gauge_pa=88 * psi, dry_kg=0.095, diameter_m=0.1))
    assert round(flight_n.top_m_s) == 42
