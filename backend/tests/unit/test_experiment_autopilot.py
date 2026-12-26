"""Three knobs hold the speed (the page ``autopilot``): the figures its texts state, the run against a finer one and against the
book's figures, the edge of the swinging against runs on both its sides, the status line's cases, the refusals and the check cases."""

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import autopilot as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import pid_control as engine
from staunlabor.domain.experiments.pid_control import Cruise, Figures, drive

#: Wikipedia, "Cruise control": many systems cannot be switched on below "typically around 25 or 30 mph".
LEAST_REAL_MPH = (25, 30)
KM_PER_MILE = 1.609344
#: Wikipedia, "PID controller": Minorsky's analysis of the helmsmen was published in this year.
MINORSKY = 1922
WORDS = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/autopilot/de-CH.json"

START = Cruise()
TWO = Cruise(0.5, 0.1)
EAGER = Cruise(0.2, 0.3)
THREE = Cruise(0.5, 0.25, 0.5)
STEEP = Cruise(0.5, 0.1, 0.0, 6.0)


def _run(cruise: Cruise, **change: float) -> Figures:
    return drive(replace(cruise, **change)).figures  # type: ignore[arg-type]


def test_the_road_the_gear_and_the_speeds_are_the_ones_the_texts_name() -> None:
    assert round(engine.RUN_S / engine.STEP_S) == 3000
    assert round(engine.AIR_KG_M3 * engine.DRAG * engine.FRONT_M2 / 2, 2) == 0.50
    assert engine.SET_M_S * 3.6 == 72
    assert round(engine.LEAST_M_S * 3.6, 9) == 40
    # 4 and 6 degrees as metres of climb a hundred metres of way ahead.
    assert [round(100 * math.tan(math.radians(deg))) for deg in (4, 6)] == [7, 11]
    shown = _run(START)
    assert round(100 * shown.level) == 17
    assert round(100 * shown.need) == 69
    assert round(100 * _run(STEEP).need) == 94


def test_the_sources_figures_stand_in_the_text_as_they_are() -> None:
    words = json.loads(WORDS.read_text(encoding="utf-8"))["experiments"]["autopilot"]
    low, high = (round(mph * KM_PER_MILE, -1) for mph in LEAST_REAL_MPH)
    assert f"unter {low:.0f} bis {high:.0f} km/h" in words["computed"]["numbers"].replace("\u00a0", " ")
    assert f"beschrieb {MINORSKY}," in words["model"]["history"].replace("\u00a0", " ")


def test_without_a_controller_the_car_is_under_forty_after_fourteen_seconds() -> None:
    shown = _run(START, p=0.0)
    assert shown.out_s is not None and round(shown.out_s) == 14
    run = drive(replace(START, p=0.0)).samples
    assert run[-1].speed_m_s < engine.LEAST_M_S <= run[-2].speed_m_s
    assert run[-1].t_s == pytest.approx(shown.out_s + engine.FOOT_S)
    assert (shown.back_s, shown.regain_s) == (None, None)


def test_the_proportional_part_alone_leaves_a_rest_that_shrinks_with_it() -> None:
    # 9.3, 3.7, 1.9 and 1.2 km/h too slow for good.
    rests = [-round(_run(START, p=p).end_kmh, 1) for p in (0.2, 0.5, 1.0, 1.5)]
    assert rests == [9.3, 3.7, 1.9, 1.2]
    run = drive(START).samples
    assert run[-1].speed_m_s == pytest.approx(run[-100].speed_m_s, abs=1e-6)
    # The page's short formula, with the throttle for 72 km/h: 9.32 against 9.27 km/h.
    shown = _run(START)
    assert round(3.6 * (shown.need - shown.level) / 0.2, 1) == 9.3


def test_with_the_integral_part_the_speed_comes_back_in_seven_seconds() -> None:
    shown = _run(TWO)
    assert round(shown.below_kmh, 1) == 3.7
    assert shown.above_kmh < 0.05
    assert shown.back_s is not None and round(shown.back_s, 1) == 7.1
    assert abs(shown.end_kmh) < 0.001
    # At the end the integral part alone holds the hill: 52 % on top of the level's 17.
    last = drive(TWO).samples[-1]
    assert round(100 * last.i) == 52
    assert last.p == pytest.approx(0, abs=1e-5)


def test_too_much_of_the_integral_part_swings_ever_wider() -> None:
    shown = _run(EAGER)
    assert EAGER.i > shown.edge_i
    low, high = shown.tail_kmh
    assert [round(72 + low), round(72 + high)] == [62, 81]
    assert shown.back_s is None
    assert round(100 * shown.edge_i) == 20
    # "More P or a little D calms it."
    for calmer in (replace(EAGER, p=0.5), replace(EAGER, d=0.5)):
        assert calmer.i < _run(calmer).edge_i
    assert _run(EAGER, p=0.5).back_s is not None
    # The preview's picture: at its first dip, 8 s into the run.
    dip = drive(EAGER).samples[82]
    assert round(3.6 * dip.speed_m_s, 1) < 69


def test_the_edge_lies_where_the_texts_say() -> None:
    assert [round(100 * _run(TWO, d=d).edge_i) for d in (0.0, 0.5)] == [50, 84]
    # A lag of a tenth: about ten times as far off.
    assert _run(TWO, lag_s=0.1).edge_i / _run(TWO).edge_i == pytest.approx(10, rel=0.01)
    # With one second of lag and no derivative part the edge is, in numbers, the proportional part itself.
    for p in (0.2, 0.5, 1.0):
        assert _run(START, p=p).edge_i == pytest.approx(p, rel=0.02)


@pytest.mark.parametrize(("p", "d", "lag_s"), [(0.1, 0.0, 1.0), (0.2, 0.0, 1.0), (0.15, 0.3, 1.5), (0.4, 0.0, 2.0)])
def test_on_a_gentle_hill_swings_grow_above_the_edge_and_shrink_below_it(p: float, d: float, lag_s: float) -> None:
    edge = _run(Cruise(p, 0.0, d, 1.0, lag_s)).edge_i

    def swing(i: float, since_s: float, until_s: float) -> float:
        run = drive(Cruise(p, i, d, 1.0, lag_s)).samples
        # Around the set speed, on the hill for good.
        return max(abs(s.speed_m_s - engine.SET_M_S) for s in run if since_s <= s.t_s <= until_s)

    assert swing(1.15 * edge, 35, 60) > swing(1.15 * edge, 10, 35)
    assert swing(0.85 * edge, 35, 60) < 0.8 * swing(0.85 * edge, 10, 35)


def test_the_proportional_part_alone_never_swings_for_ever_in_this_model() -> None:
    for lag in (0.1, 1.0, 2.0):
        for p in (0.5, 1.5):
            run = drive(Cruise(p, lag_s=lag)).samples
            assert run[-1].speed_m_s == pytest.approx(run[-50].speed_m_s, abs=2e-3)


def test_the_derivative_part_makes_the_dip_shallower_and_calms() -> None:
    without, with_it = _run(THREE, d=0.0), _run(THREE)
    assert [round(without.below_kmh, 1), round(without.above_kmh, 1)] == [3.3, 1.8]
    assert [round(with_it.below_kmh, 1), round(with_it.above_kmh, 1)] == [2.5, 0.9]
    assert without.back_s is not None and round(without.back_s, 1) == 9.8
    assert with_it.back_s is not None and round(with_it.back_s, 1) == 5.6
    # Alone it cannot hold the speed.
    assert _run(START, p=0.0, d=2.0).out_s is not None


def test_on_the_steep_hill_the_integral_part_winds_up_and_the_remedy_unwinds_it() -> None:
    wound, freed = _run(STEEP), drive(replace(STEEP, capped=True)).figures
    assert round(wound.full_s) == 43
    assert [round(wound.below_kmh, 1), round(wound.above_kmh, 1)] == [5.9, 4.7]
    assert wound.back_s is not None and round(wound.back_s) == 52
    assert freed.above_kmh < 0.05
    assert freed.below_kmh == pytest.approx(wound.below_kmh, abs=0.01)
    assert freed.back_s is not None and round(freed.back_s) == 24
    # What the controller asks for while the car is already too fast: more than there is.
    over = [s for s in drive(STEEP).samples if s.speed_m_s > engine.SET_M_S + 0.5]
    assert over and max(s.p + s.i + s.d + wound.level for s in over) > 1.4
    assert all(s.throttle <= 1 for s in over)


def test_the_remedy_changes_nothing_without_an_integral_part() -> None:
    alone = Cruise(1.5, 0.0, 0.0, 6.0, 2.0)
    assert drive(alone).figures.full_s > 0
    assert drive(replace(alone, capped=True)).samples == drive(alone).samples


def test_the_remedy_changes_nothing_while_the_throttle_is_between_its_ends() -> None:
    assert drive(replace(TWO, capped=True)).samples == drive(TWO).samples


def test_the_books_own_figures_come_out_with_a_quick_engine() -> None:
    quick = _run(TWO, lag_s=0.1)
    # Figure 4.3: "the largest speed error is less than 1 m/s, and the desired velocity is recovered after 20 s".
    assert quick.below_kmh / 3.6 < 1
    assert quick.regain_s is not None and quick.regain_s < 20
    # Example 6.11: a = 0.01 on the level; the page's is on the hill.
    assert engine._need(20.0, 0.0) == pytest.approx(0.1687, abs=1e-4)
    steep = _run(STEEP, lag_s=0.1)
    assert steep.regain_s is not None and round(steep.regain_s) == 19


@pytest.mark.parametrize("cruise", [START, TWO, EAGER, THREE, STEEP, Cruise(1.5, 0.5, 2.0, 6.0, 0.1)])
def test_half_the_step_gives_the_same_run(cruise: Cruise, monkeypatch: pytest.MonkeyPatch) -> None:
    coarse = drive(cruise).samples
    monkeypatch.setattr(engine, "STEP_S", engine.STEP_S / 2)
    monkeypatch.setattr(engine, "EVERY", 2 * engine.EVERY)
    fine = drive(cruise).samples
    assert len(coarse) == len(fine) == 601
    assert all(a.speed_m_s == pytest.approx(b.speed_m_s, abs=2e-3) for a, b in zip(coarse, fine, strict=True))


def test_the_status_lines_cases_all_occur() -> None:
    # The same settings as the page's test.
    assert _run(START, p=0.0).out_s is not None
    held = _run(Cruise(1.5, 0.5, 2.0))
    assert held.back_s == 0 and max(held.below_kmh, held.above_kmh) < 1
    slow = _run(Cruise(0.2, 0.005))
    assert slow.back_s is None and slow.above_kmh == 0 and round(slow.end_kmh, 1) == -2.5
    fast = _run(Cruise(0.02, 0.3, 0.5, 6.0))
    assert fast.back_s is None and fast.tail_kmh[0] > -1 and round(fast.end_kmh, 1) == 4.4
    small = _run(Cruise(1.0, 0.0, 0.0, 1.0))
    assert small.back_s == 0 and round(small.end_kmh, 1) == -0.5


@pytest.mark.parametrize(
    ("cruise", "end_kmh"),
    [(Cruise(0.3, 0.1, 0.0, 6.0), 5.4), (Cruise(0.2, 0.05, 0.0, 6.0), 2.5), (replace(STEEP, lag_s=2.0), 3.0)],
)
def test_one_slow_climb_past_the_mark_is_no_swinging(cruise: Cruise, end_kmh: float) -> None:
    # Too slow and too fast within the run's last half, but only once each: the page says "past the mark".
    shown = _run(cruise)
    assert shown.tail_kmh[0] < -1 and shown.tail_kmh[1] > 1
    assert (shown.sides, shown.back_s, round(shown.end_kmh, 1)) == (2, None, end_kmh)


def test_what_the_page_calls_swinging_changes_sides_again_and_again() -> None:
    assert _run(EAGER).sides >= 5
    assert (_run(TWO).sides, _run(THREE).sides, _run(STEEP).sides) == (1, 1, 2)


def test_every_corner_of_the_sliders_has_its_run() -> None:
    for p in engine.P:
        for i in engine.I:
            for d in engine.D:
                for slope in engine.SLOPE_DEG:
                    for lag in engine.LAG_S:
                        run = drive(Cruise(p, i, d, slope, lag))
                        assert 0 < run.figures.need < 1
                        # What the page's chart has to hold: up to 32 km/h below, 30 above.
                        assert run.figures.below_kmh < 32.5
                        assert run.figures.above_kmh < 32
                        assert all(0 <= s.throttle <= 1 for s in run.samples)


@pytest.mark.parametrize(
    "change",
    [
        {"p": 1.6},
        {"p": math.nan},
        {"i": -0.1},
        {"i": 0.6},
        {"d": 2.1},
        {"slope_deg": 0},
        {"slope_deg": 7},
        {"lag_s": 0},
    ],
)
def test_what_the_engine_refuses(change: dict[str, float]) -> None:
    with pytest.raises(ValueError, match="must be"):
        replace(START, **change)  # type: ignore[arg-type]


def test_the_check_cases_hold() -> None:
    checked = {r.key: r for r in results("autopilot")}
    assert list(checked) == [case.key for case in checks.CASES]
    assert all(r.deviation <= r.tolerance for r in checked.values())
    assert checked["level"].measured == pytest.approx(16.87, abs=0.01)
    assert checked["gain"].measured == pytest.approx(1.320, abs=1e-3)
    assert checked["hill"].expected == pytest.approx(68.65, abs=0.01)
    assert checked["windup"].measured == pytest.approx(19.02, abs=0.01)
    assert checked["leftover"].expected == pytest.approx(9.274, abs=1e-3)
    assert checked["edge"].expected == pytest.approx(50.36, abs=0.01)
