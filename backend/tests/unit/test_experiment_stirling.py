"""The Stirling engine: the engine, every figure its page states, and its checks."""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import stirling as s
from tests.unit.ode import rk4

pytestmark = pytest.mark.unit

HOT = s.StirlingEngine()
HAND = s.StirlingEngine(plate_c=s.HAND_C)
ICE = s.StirlingEngine(plate_c=s.ICE_C)


def _schmidt_work(e: s.StirlingEngine) -> float:
    """Schmidt's closed form written out afresh, the way of the textbooks that
    normalise by the displacer's sweep: ``t = T_o/T_u``, ``v = V_P/V_D``,
    ``x = V_d/V_D``; the pressure goes as ``1/(1 − c·cos(θ − a))`` with
    ``B cos a = t − 1 + v cos φ``, ``B sin a = v sin φ``,
    ``S = t + 2tx + v + 2x + 1`` and ``c = B/S``, and a turn's work is
    ``π·p₀·V_D·c·(1 − t)·sin a/(1 + √(1 − c²))``."""
    v_d = math.pi / 4 * e.chamber_m**2 * e.displacer_stroke_m
    v_p = math.pi / 4 * e.bore_m**2 * e.stroke_m
    x = e.clearance_m / e.displacer_stroke_m
    v = v_p / v_d
    t = (e.room_c + 273.15) / (e.plate_c + 273.15)
    phi = math.radians(e.phase_deg)
    big_b = math.hypot(t - 1 + v * math.cos(phi), v * math.sin(phi))
    sin_a = v * math.sin(phi) / big_b
    c = big_b / (t + 2 * t * x + v + 2 * x + 1)
    return math.pi * 101_325.0 * v_d * c * (1 - t) * sin_a / (1 + math.sqrt(1 - c * c))


def _shoelace(points: list[tuple[float, float]]) -> float:
    """A closed polygon's area in the (V, p) plane, positive clockwise: the work
    of a loop run that way."""
    return -sum(v0 * p1 - v1 * p0 for (v0, p0), (v1, p1) in itertools.pairwise(points)) / 2


ENGINES = [
    HOT,
    HAND,
    ICE,
    s.StirlingEngine(plate_c=150.0, room_c=0.0),
    s.StirlingEngine(plate_c=-40.0, room_c=40.0),
    s.StirlingEngine(phase_deg=30.0),
    s.StirlingEngine(phase_deg=150.0, clearance_m=0.0),
    s.StirlingEngine(clearance_m=0.005, stroke_m=0.03, bore_m=0.02),
    s.StirlingEngine(chamber_m=0.2, displacer_stroke_m=0.02, plate_c=45.0),
]


@pytest.mark.parametrize("e", ENGINES)
def test_the_work_per_turn_is_schmidt_s_closed_form(e: s.StirlingEngine):
    assert s.work_j(e) == pytest.approx(_schmidt_work(e), rel=1e-12)


@pytest.mark.parametrize("e", ENGINES)
def test_the_work_per_turn_is_the_loop_s_area(e: s.StirlingEngine):
    """The loop the page draws, as a polygon of 3600 sides: its area is the work
    within the polygon's own error, which falls as the square of the sides."""
    points = [(p.volume_m3, p.pressure_pa) for p in s.loop(e, 3600)]
    assert _shoelace(points) == pytest.approx(s.work_j(e), rel=1e-5)


@pytest.mark.parametrize("e", ENGINES)
def test_the_heats_add_up_to_the_work_and_the_efficiency_is_carnot_s(e: s.StirlingEngine):
    c = s.cycle(e)
    assert c.below_heat_j + c.above_heat_j == pytest.approx(c.work_j, rel=1e-12)
    warm, cold = max(e.plate_c, e.room_c) + 273.15, min(e.plate_c, e.room_c) + 273.15
    assert c.carnot == pytest.approx(1 - cold / warm, rel=1e-14)
    assert c.efficiency == pytest.approx(c.carnot, rel=1e-11)
    # Turning forwards, the air takes heat in below and gives it off above:
    # an engine when the plate is the warmer, a heat pump that needs work when
    # it is the colder.
    assert c.below_heat_j > 0 > c.above_heat_j


@pytest.mark.parametrize("e", ENGINES)
def test_the_mean_pressure_over_a_turn_is_the_room_s(e: s.StirlingEngine):
    n = 20000
    mean = sum(s.pressure_pa(e, 2 * math.pi * (k + 0.5) / n) for k in range(n)) / n
    assert mean == pytest.approx(s.ROOM_PA, rel=1e-12)


def test_the_pressure_is_the_gas_law_over_the_two_spaces():
    e = HOT
    for angle in (0.0, 1.0, 2.5, 4.0):
        below, above = s.volumes_m3(e, angle)
        p = s.pressure_pa(e, angle)
        # The same air in both: p·V/T summed over the spaces is the engine's MR.
        assert p * below / 353.15 + p * above / 293.15 == pytest.approx(s.gas_j_k(e), rel=1e-14)
    # The displacer down, the space below is its dead volume alone.
    assert s.volumes_m3(e, 0.0)[0] == pytest.approx(s.dead_m3(e), rel=1e-14)


def test_the_ideal_cycle_is_its_loop_s_area():
    for e in (HOT, ICE):
        points = list(s.ideal_loop(e, 1000))
        assert _shoelace(points) == pytest.approx(s.cycle(e).ideal_work_j, rel=1e-6)


def test_a_plate_as_warm_as_the_room_gives_no_work_and_a_colder_one_negative():
    assert s.work_j(replace(HOT, plate_c=s.ROOM_C)) == pytest.approx(0.0, abs=1e-15)
    works = [s.work_j(replace(HOT, plate_c=plate)) for plate in range(-40, 151, 10)]
    assert works == sorted(works), "more work the warmer the plate"
    assert all(w < 0 for w, plate in zip(works, range(-40, 151, 10), strict=True) if plate < s.ROOM_C)
    # A piston in step with the displacer: no loop, no work, no efficiency.
    flat = s.cycle(replace(HOT, phase_deg=0.0))
    assert abs(flat.work_j) < 1e-12 and flat.efficiency == 0.0


def _flywheel(e: s.StirlingEngine, start: tuple[float, float], seconds: float, h: float) -> tuple[float, float]:
    """The flywheel's equation stepped by the tests' own Runge–Kutta, valid
    while it turns forwards (the dry friction then a constant)."""
    _, v_p = s.swept_m3(e)
    phi = math.radians(e.phase_deg)

    def f(_t: float, y: list[float]) -> list[float]:
        below = s.dead_m3(e) + math.pi / 4 * e.chamber_m**2 * e.displacer_stroke_m / 2 * (1 - math.cos(y[0]))
        volume = s.volume_m3(e, y[0])
        above = volume - below
        p = s.gas_j_k(e) / (below / (e.plate_c + 273.15) + above / (e.room_c + 273.15))
        torque = (p - s.ROOM_PA) * v_p / 2 * math.sin(y[0] - phi)
        return [y[1], (torque - e.friction_n_m - e.damping_n_m_s * y[1]) / e.inertia_kg_m2]

    trace = rk4(f, list(start), h, seconds)
    return trace.states[0][-1], trace.states[1][-1]


def test_the_flywheel_is_stepped_as_its_equation_says():
    start = s.Flywheel(1.0, 8.0)
    end = s.advance(HOT, start, 3.0)
    angle, speed = _flywheel(HOT, (1.0, 8.0), 3.0, 1e-4)
    assert end.angle_rad == pytest.approx(angle, rel=1e-9)
    assert end.speed_rad_s == pytest.approx(speed, rel=1e-8)


def test_the_flywheel_starts_by_itself_on_hot_water_and_stays_on_ice():
    assert abs(s.torque_n_m(HOT, s.REST_RAD)) > HOT.friction_n_m
    assert abs(s.torque_n_m(ICE, s.REST_RAD)) <= ICE.friction_n_m
    assert s.advance(HOT, s.Flywheel(), 10.0).speed_rad_s > 0.9 * s.steady_speed_rad_s(HOT)
    held = s.advance(ICE, s.Flywheel(), 10.0)
    assert (held.angle_rad, held.speed_rad_s) == (s.REST_RAD, 0.0)


def test_pushed_against_its_work_the_flywheel_stops_and_turns_round():
    backwards = s.advance(HOT, s.Flywheel(speed_rad_s=-s.PUSH_RAD_S), 20.0)
    assert backwards.speed_rad_s == pytest.approx(s.steady_speed_rad_s(HOT), rel=0.05)
    forwards = s.advance(ICE, s.Flywheel(speed_rad_s=s.PUSH_RAD_S), 20.0)
    assert forwards.speed_rad_s < 0
    assert forwards.speed_rad_s == pytest.approx(s.steady_speed_rad_s(ICE), rel=0.25)


def test_on_a_plate_as_warm_as_the_room_a_push_dies_away():
    still = s.advance(replace(HOT, plate_c=s.ROOM_C), s.Flywheel(speed_rad_s=s.PUSH_RAD_S), 60.0)
    assert still.speed_rad_s == 0.0
    assert s.steady_speed_rad_s(replace(HOT, plate_c=s.ROOM_C)) == 0.0


def test_the_figures_the_page_states():
    hot = s.cycle(HOT)
    v_d, v_p = s.swept_m3(HOT)
    # The build: 62.8 cm³ swept by the displacer, 3.2 cm³ by the piston, 7.9 cm³
    # of air left on either side; 78.5 to 81.8 cm³ in all, 4 % more.
    assert (round(v_d * 1e6, 1), round(v_p * 1e6, 1), round(s.dead_m3(HOT) * 1e6, 1)) == (62.8, 3.2, 7.9)
    assert (round(hot.min_volume_m3 * 1e6, 1), round(hot.max_volume_m3 * 1e6, 1)) == (78.5, 81.8)
    assert round(100 * (hot.max_volume_m3 / hot.min_volume_m3 - 1)) == 4
    # On hot water: 939 to 1093 hPa, around the room's 1013.
    assert (round(hot.min_pressure_pa / 100), round(hot.max_pressure_pa / 100)) == (939, 1093)
    assert round(s.ROOM_PA / 100) == 1013
    # The pressure swings by less than a tenth of the room's either way.
    assert max(s.ROOM_PA - hot.min_pressure_pa, hot.max_pressure_pa - s.ROOM_PA) < 0.1 * s.ROOM_PA
    # The room the upper plate stays at; the steps the page names.
    assert (s.ROOM_C, s.CYCLE_STEPS, s.STEP_S) == (20.0, 360, 1e-3)
    assert (s.PLATE_MIN_C, s.PLATE_MAX_C) == (-40.0, 150.0)
    # 37.2 mJ a turn at 17.0 %, the ideal cycle's 61.0 mJ, of which 61 %.
    assert round(hot.work_j * 1000, 1) == 37.2
    assert round(100 * hot.efficiency, 1) == round(100 * hot.carnot, 1) == 17.0
    assert round(hot.ideal_work_j * 1000, 1) == 61.0
    assert round(100 * hot.work_j / hot.ideal_work_j) == 61
    # 148 turns a minute, some 92 mW.
    f = s.figures(HOT)
    assert round(f.steady_rpm) == 148
    assert round(f.power_w * 1000) == 92
    # A hand: 8.7 mJ and 24 a minute; ice: −14.2 mJ, 48 a minute backwards, 6.8 %.
    hand, ice = s.figures(HAND), s.figures(ICE)
    assert (round(hand.work_j * 1000, 1), round(hand.steady_rpm)) == (8.7, 24)
    assert (round(ice.work_j * 1000, 1), round(ice.steady_rpm)) == (-14.2, -48)
    assert round(100 * ice.carnot, 1) == 6.8
    # It keeps running with the plate below 15.4 °C or above 24.6 °C: 4.6 K either way.
    assert (round(f.start_below_c, 1), round(f.start_above_c, 1)) == (15.4, 24.6)
    assert round(s.ROOM_C - f.start_below_c, 1) == round(f.start_above_c - s.ROOM_C, 1) == 4.6
    # From rest it is at nine tenths of its speed after some 6 s.
    r = s.run(HOT, s.Flywheel(), 10.0, 100)
    nine_tenths = next(t for t, w in zip(r.t, r.speed_rad_s, strict=True) if w >= 0.9 * f.steady_rad_s)
    assert 6.0 < nine_tenths < 6.5


def test_the_change_card_s_figures():
    # A quarter turn is best; 30° or 150° give half as much.
    works = {phase: s.work_j(replace(HOT, phase_deg=phase)) for phase in range(10, 171, 10)}
    assert max(works, key=lambda k: works[k]) == 90
    assert round(works[30] / works[90], 2) == round(works[150] / works[90], 2) == 0.5
    assert all(abs(s.work_j(replace(HOT, phase_deg=phase))) < 1e-12 for phase in (0.0, 180.0))
    # No air beside the displacer: 46.3 mJ; three millimetres of it: 26.8 mJ.
    assert round(s.work_j(replace(HOT, clearance_m=0.0)) * 1000, 1) == 46.3
    assert round(s.work_j(replace(HOT, clearance_m=0.003)) * 1000, 1) == 26.8
    # Twice the piston's stroke, very nearly twice the work.
    doubled = s.work_j(replace(HOT, stroke_m=0.032)) / s.work_j(HOT)
    assert round(doubled, 1) == 2.0 and doubled < 2
    # The plate at 95 °C: 45.5 mJ, 184 a minute.
    top = s.figures(replace(HOT, plate_c=95.0))
    assert (round(top.work_j * 1000, 1), round(top.steady_rpm)) == (45.5, 184)


def test_the_engine_refuses_what_the_exhibit_cannot_be():
    for bad in (
        {"plate_c": 200.0},
        {"room_c": -5.0},
        {"chamber_m": 1.0},
        {"displacer_stroke_m": 0.0},
        {"clearance_m": 0.05},
        {"bore_m": 0.2},
        {"stroke_m": 0.0},
        {"phase_deg": 200.0},
        {"inertia_kg_m2": 0.0},
        {"friction_n_m": -1.0},
        {"damping_n_m_s": 0.0},
    ):
        with pytest.raises(ValueError):
            s.StirlingEngine(**bad)
    with pytest.raises(ValueError):
        s.loop(HOT, 2)
    with pytest.raises(ValueError):
        s.ideal_loop(HOT, 0)
    with pytest.raises(ValueError):
        s.step(HOT, s.Flywheel(), 0.0)
    with pytest.raises(ValueError):
        s.advance(HOT, s.Flywheel(), 400.0)
    with pytest.raises(ValueError):
        s.run(HOT, s.Flywheel(), 0.0)
    with pytest.raises(ValueError):
        s.run(HOT, s.Flywheel(), 1.0, 5000)


def test_every_check_case_holds_within_its_tolerance():
    results = checks.results("stirling")
    assert [r.key for r in results] == ["work", "carnot", "ideal", "speed", "ice"]
    for r in results:
        assert r.deviation <= r.tolerance, r.key
    by_key = {r.key: r for r in results}
    # The words of the cases.
    assert round(by_key["work"].measured, 2) == 37.25
    assert round(100 * by_key["carnot"].measured, 2) == 16.99
    # Temperatures put in °C instead of kelvin would give 75 %.
    assert 1 - 20 / 80 == 0.75
    # The ripple's cost on hot water, 9 parts in 100 000, within one in a thousand.
    assert round(by_key["speed"].deviation * 1e5) == 9
    assert round(by_key["ideal"].measured, 2) == 60.99
    assert round(by_key["speed"].measured, 2) == 15.51
    assert round(by_key["speed"].measured * 60 / (2 * math.pi)) == 148
    assert round(by_key["ice"].measured, 2) == -5.02
    assert round(-by_key["ice"].measured * 60 / (2 * math.pi)) == 48
    assert round(100 * by_key["ice"].deviation, 2) == 0.15
