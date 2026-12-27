"""The kite on its line (``kitefly``): the balance of forces worked by hand, the two ends of the wind, the kite that rises and sinks as
the hand pulls and lets out, a finer step, the refusals, and every figure the page's words state.
"""

from __future__ import annotations

import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import kite_equilibrium as engine
from staunlabor.domain.experiments import kitefly_figures

pytestmark = pytest.mark.unit

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/kitefly"
PAGE = engine.Setup()
#: Read by eye off Figure 2 of Gutierrez-Castillo and others (2020): the plate's lift and drag coefficients at 15°.
PLATE_LIFT, PLATE_DRAG = 0.63, 0.19


def _coefficients(tilt_deg: float) -> tuple[float, float]:
    """Lift and drag without wind and surface, from the engine's newtons."""
    f = kitefly_figures(engine.Setup(tilt_deg=tilt_deg))
    push = 0.5 * 1.229 * 25 * 0.5
    return f.lift_n / push, f.drag_n / push


def _flight(setup: engine.Setup, start: engine.State, *plan: tuple[float, float]) -> list[engine.State]:
    """The kite every tenth of a second, the hand's paces one after another for so many seconds each."""
    states = [start]
    for pace, seconds in plan:
        for _ in range(round(10 * seconds)):
            states.append(engine.advance(setup, states[-1], pace, 20))
    return states


def _angle(state: engine.State) -> float:
    return math.degrees(math.atan2(state.y_m, state.x_m))


def test_at_5_m_s_the_line_stands_at_48_degrees_and_at_10_hardly_steeper():
    assert (PAGE.wind_m_s, PAGE.tilt_deg, PAGE.mass_kg) == (5.0, 15.0, 0.15)
    f = kitefly_figures(PAGE)
    assert [f"{n:.1f}" for n in (f.lift_n, f.drag_n, f.weight_n, f.pull_n)] == ["5.2", "3.4", "1.5", "5.0"]
    assert f.flies and f"{f.angle_deg:.0f}" == "48"
    strong = kitefly_figures(engine.Setup(wind_m_s=10.0))
    assert f"{strong.angle_deg:.0f}" == "55" and f"{strong.pull_n:.1f}" == "23.6"


def test_the_two_ends_of_the_wind_are_2_7_m_s_and_57_degrees():
    f = kitefly_figures(PAGE)
    assert f"{f.least_wind_m_s:.2f}" == "2.65" and f"{f.limit_deg:.0f}" == "57"
    below = kitefly_figures(engine.Setup(wind_m_s=2.6))
    assert not below.flies and below.angle_deg == 0
    assert kitefly_figures(engine.Setup(wind_m_s=2.66)).flies
    angles = [kitefly_figures(engine.Setup(wind_m_s=w)).angle_deg for w in range(3, 13)]
    assert angles == sorted(angles) and angles[-1] < f.limit_deg


@pytest.mark.parametrize("tilt", [5.0, 8.0, 15.0, 20.0])
@pytest.mark.parametrize("wind", [1.0, 5.0, 12.0])
def test_a_kite_at_rest_stays_where_it_is(tilt: float, wind: float):
    setup = engine.Setup(wind_m_s=wind, tilt_deg=tilt)
    rest = engine.at_rest(setup, 30.0)
    later = engine.advance(setup, rest, 0.0, 400)
    # On the ground a step's middle dips below it, which moves the kite by hundredths of a millimetre.
    assert math.hypot(later.x_m - rest.x_m, later.y_m - rest.y_m) < 1e-4
    f = kitefly_figures(setup)
    assert engine.moment(setup, rest, 0.0).pull_n == pytest.approx(f.pull_n, rel=1e-9)


def test_the_lift_is_near_the_wind_tunnel_s_and_nasa_s_formula_is_not():
    lift, drag = _coefficients(15.0)
    assert f"{lift:.2f}" == "0.68" and f"{drag:.2f}" == "0.44"
    plain = 2 * math.pi * math.radians(15)
    assert f"{plain / (1 + plain / (math.pi * engine.ASPECT)):.2f}" == "1.30"
    assert f"{math.degrees(math.atan(PLATE_LIFT / PLATE_DRAG)):.0f}" == "73"


def test_a_kite_tied_steep_is_better_in_little_wind_and_worse_in_much():
    angles = {
        (tilt, wind): f"{kitefly_figures(engine.Setup(wind_m_s=wind, tilt_deg=tilt)).angle_deg:.0f}"
        for tilt in (8.0, 18.0)
        for wind in (4.0, 12.0)
    }
    assert angles == {(8.0, 4.0): "17", (18.0, 4.0): "43", (8.0, 12.0): "58", (18.0, 12.0): "55"}


def test_a_kite_let_go_low_climbs_to_its_angle():
    states = _flight(PAGE, engine.let_go(30.0, 15.0), (0.0, 40))
    assert _angle(states[-1]) == pytest.approx(kitefly_figures(PAGE).angle_deg, abs=0.01)
    assert max(s.y_m for s in states) < states[-1].y_m + 0.01


def test_pulling_in_makes_the_line_steeper_but_gains_only_30_cm():
    states = _flight(PAGE, engine.at_rest(PAGE, 30.0), (-2.0, 5))
    assert f"{_angle(states[-1]):.0f}" == "69" and states[-1].line_m == pytest.approx(20.0)
    assert f"{max(s.y_m for s in states) - states[0].y_m:.1f}" == "0.3"
    assert states[-1].y_m < states[0].y_m


def test_letting_out_makes_the_kite_sink_first_and_end_higher():
    states = _flight(PAGE, engine.at_rest(PAGE, 30.0), (2.0, 5), (0.0, 60))
    assert f"{states[0].y_m:.0f}" == "22" and f"{min(s.y_m for s in states):.0f}" == "15"
    assert f"{states[-1].y_m:.0f}" == "30" and states[-1].line_m == pytest.approx(40.0)


def test_in_2_m_s_only_pulling_lifts_the_kite_and_not_for_long():
    weak = engine.Setup(wind_m_s=2.0)
    states = _flight(weak, engine.at_rest(weak, 40.0), (-2.0, 15), (0.0, 30))
    assert states[0].y_m == 0 and f"{max(s.y_m for s in states):.0f}" == "18"
    assert states[-1].y_m == 0


def test_a_kite_let_out_feels_less_wind_than_blows_but_not_in_a_weak_one():
    """The page's status line gives the lesser wind as the cause of the sinking only where it is so."""

    def extra(wind: float, *plan: tuple[float, float]) -> list[float]:
        setup = engine.Setup(wind_m_s=wind)
        pulled = _flight(setup, engine.at_rest(setup, 40.0), *plan)[-1]
        states = _flight(setup, pulled, (2.0, 5))[1:]
        return [engine.moment(setup, s, 2.0).felt_m_s - wind for s in states if s.y_m > 0 and s.vy_m_s < -0.05]

    for wind in (3.0, 5.0):
        less = extra(wind)
        assert less and max(less) < -0.05
    more = extra(2.0, (-2.0, 13))
    assert more and min(more) > 0


def test_half_the_step_flies_the_same_way(monkeypatch: pytest.MonkeyPatch):
    start, setup = engine.at_rest(PAGE, 30.0), PAGE
    coarse = engine.advance(setup, engine.advance(setup, start, -2.0, 1000), 0.0, 1000)
    monkeypatch.setattr(engine, "STEP_S", engine.STEP_S / 2)
    fine = engine.advance(setup, engine.advance(setup, start, -2.0, 2000), 0.0, 2000)
    assert math.hypot(coarse.x_m - fine.x_m, coarse.y_m - fine.y_m) < 0.01


def test_the_reel_stops_at_its_ends_and_no_setting_throws_the_kite_out_of_the_picture():
    assert engine.LINE_M == (10.0, 60.0) and 1000 * engine.STEP_S == 5
    for wind in engine.WIND_M_S:
        for tilt in engine.TILT_DEG:
            for mass in engine.MASS_KG:
                setup = engine.Setup(wind, tilt, mass)
                states = _flight(setup, engine.let_go(30.0, 15.0), (-2.0, 12), (2.0, 27), (-2.0, 27))
                assert min(s.line_m for s in states) == 10 and max(s.line_m for s in states) == 60
                assert max(s.y_m for s in states) < 57
                assert min(s.x_m for s in states) > -11 and max(s.x_m for s in states) < 62


def test_the_wind_a_kite_feels_is_the_wind_less_its_own_motion():
    drawn = engine.State(30.0, 0.0, -1.0, 0.0, 30.0)
    assert engine.moment(PAGE, drawn, 0.0).felt_m_s == pytest.approx(6.0)
    falls = engine.moment(PAGE, engine.State(20.0, 20.0, 0.0, -5.0, 40.0), 0.0)
    assert falls.felt_deg == pytest.approx(45.0) and falls.pull_n == 0


def test_the_engine_refuses_what_is_no_kite():
    for wind in (0.9, 12.1, math.nan):
        with pytest.raises(ValueError, match="1 to 12 m/s"):
            engine.Setup(wind_m_s=wind)
    for tilt in (4.9, 20.1):
        with pytest.raises(ValueError, match="5 to 20 degrees"):
            engine.Setup(tilt_deg=tilt)
    for mass in (0.04, 0.51):
        with pytest.raises(ValueError, match="50 to 500 g"):
            engine.Setup(mass_kg=mass)
    for reel in (0.4, 2.1):
        with pytest.raises(ValueError, match=r"0\.5 to 2 m/s"):
            engine.Setup(reel_m_s=reel)
    for pace, steps in ((2.1, 1), (0.0, -1)):
        with pytest.raises(ValueError, match="time runs forward"):
            engine.advance(PAGE, engine.let_go(30.0, 15.0), pace, steps)


def test_the_six_checks_hold():
    found = {r.key: r for r in results("kitefly")}
    assert list(found) == ["plate", "square", "pulled", "angle", "least", "limit"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found.values()] == [False, False, False, True, True, True]
    assert f"{found['plate'].measured:.2f}" == "0.45"
    assert f"{found['angle'].expected:.1f}" == "48.3" and f"{found['limit'].expected:.1f}" == "57.3"
    f = kitefly_figures(PAGE)
    assert [f"{n:.3f}" for n in (f.lift_n, f.weight_n, f.drag_n)] == ["5.234", "1.471", "3.355"]
    assert f"{(f.lift_n - f.weight_n) / f.drag_n:.3f}" == "1.121" and f"{f.lift_n / f.drag_n:.3f}" == "1.560"
    lift, drag = _coefficients(15.0)
    assert (f"{lift:.4f}", f"{drag:.4f}") == ("0.6814", "0.4368")


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_the_words_state_the_engine_s_figures(code: str):
    text = (LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    experiments = json.loads(text)["experiments"]
    words, cases = experiments["kitefly"], experiments["checks"]["cases"]["kitefly"]
    comma = code in ("es", "fr", "it", "hu")

    def said(where: str, *figures: str) -> None:
        for figure in figures:
            assert (figure.replace(".", ",") if comma else figure) in where, (code, figure)

    model, computed, sweet = words["model"], words["computed"], words["sweet"]
    said(model["numbers"], "0.5 m²", "150 g", "15°", "5.2 N", "3.4 N", "1.5 N", "48°", "5.0 N", "55°", "23.6 N")
    said(model["ends"], "2.7 m/s", "57°")
    said(model["reel"], "30 m", "69°", "48°", "0.3 m", "40 m", "22 m", "15 m", "18 m")
    said(computed["source"], "1.30", "0.63", "0.68", "0.19", "0.44", "73°", "57°")
    said(computed["steps"], "5 ms")
    said(sweet["bridle"], "4 m/s", "43°", "17°", "12 m/s", "55°", "58°")
    said(words["play"]["pace_hint"], "10 m", "60 m")
    said(cases["plate"]["why"], "0.45")
    said(cases["angle"]["step"], "5.234 N", "1.471 N", "3.355 N", "1.121", "48.3°")
    said(cases["limit"]["step"], "1.560", "57.3°")
    assert all(("step" in cases[r.key]) == r.derived for r in results("kitefly"))
