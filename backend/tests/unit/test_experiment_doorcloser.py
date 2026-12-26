"""The door that shuts gently (the page ``doorcloser``): the figures its texts state, the closed forms against the equation of motion
stepped through, the status line's cases, the refusals and the check cases."""

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import doorcloser as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import critical_damping as engine
from staunlabor.domain.experiments.critical_damping import Door, angle, figures, oil_for

PAGE = Door()
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/doorcloser"
#: ADA Standards, 404.2.8.1: at least so many seconds from the first angle to the second, degrees from the latch.
ADA_S, ADA_DEG = 5, (90, 12)
#: Wikipedia, "Door closer": "the "latch speed" (the rate in the last 10 to 15 degrees of closing arc". Degrees.
LATCH_VALVE_DEG = (10, 15)


def _with(zeta: float, door: Door = PAGE) -> Door:
    return replace(door, oil_nms=oil_for(door, zeta))


def _stepped(door: Door, until_s: float) -> tuple[float, float]:
    """The free door's angle, degrees, and speed, radians a second, by Runge and Kutta in steps of a millisecond or less."""
    inertia = figures(door).inertia_kgm2
    steps = math.ceil(until_s * 1000)
    h = until_s / steps

    def slope(state: tuple[float, float]) -> tuple[float, float]:
        return state[1], -(door.oil_nms * state[1] + door.spring_nm * state[0]) / inertia

    def ahead(state: tuple[float, float], by: tuple[float, float], share: float) -> tuple[float, float]:
        return state[0] + share * by[0], state[1] + share * by[1]

    state = (math.radians(90), 0.0)
    for _ in range(steps):
        a = slope(state)
        b = slope(ahead(state, a, h / 2))
        c = slope(ahead(state, b, h / 2))
        d = slope(ahead(state, c, h))
        state = tuple(s + h / 6 * (p + 2 * q + 2 * r + u) for s, p, q, r, u in zip(state, a, b, c, d, strict=True))  # type: ignore[assignment]
    return math.degrees(state[0]), state[1]


def test_the_page_starts_with_too_little_oil_and_the_door_slams() -> None:
    shown = figures(PAGE)
    assert (PAGE.kind, PAGE.mass_kg, PAGE.spring_nm, PAGE.oil_nms) == ("frame", 60, 12, 6)
    assert round(shown.inertia_kgm2, 1) == 16.2
    assert round(shown.critical_nms, 1) == 27.9
    assert round(shown.zeta, 2) == 0.22
    assert shown.slam_s is not None and round(shown.slam_s, 1) == 2.1
    assert round(shown.slam_m_s, 2) == 0.82
    # The spring at the right angle: about 19 N·m.
    assert round(PAGE.spring_nm * math.radians(engine.OPEN_DEG)) == 19


@pytest.mark.parametrize("zeta", [0.0, 0.215, 0.9, 1 - 1e-9, 1.0, 1 + 1e-9, 1.05, 3.0])
@pytest.mark.parametrize("t_s", [0.4, 2.0, 7.0])
def test_the_closed_form_follows_the_equation_of_motion(zeta: float, t_s: float) -> None:
    door = _with(zeta, Door("swing"))
    assert angle(door, t_s) == pytest.approx(_stepped(door, t_s)[0], abs=1e-6)


def test_the_door_hits_the_frame_when_and_as_fast_as_the_stepped_one_reaches_the_middle() -> None:
    for zeta in (0.0, 0.215, 0.5, 0.8):
        shown = figures(_with(zeta))
        assert shown.slam_s is not None
        deg, speed = _stepped(_with(zeta, Door("swing")), shown.slam_s)
        assert deg == pytest.approx(0, abs=1e-6)
        assert -speed * engine.WIDTH_M == pytest.approx(shown.slam_m_s, rel=1e-6)


def test_without_oil_the_springs_whole_energy_is_in_the_blow() -> None:
    shown = figures(_with(0.0))
    turning = shown.slam_m_s / engine.WIDTH_M
    assert shown.inertia_kgm2 * turning**2 == pytest.approx(PAGE.spring_nm * math.radians(90) ** 2)
    assert round(shown.slam_m_s, 1) == 1.2
    assert shown.slam_s is not None and round(shown.slam_s, 1) == 1.8


def test_the_fitting_oil_shuts_the_door_in_under_eight_seconds_and_nothing_slams() -> None:
    shown = figures(_with(1.0))
    assert (shown.slam_s, shown.slam_m_s) == (None, 0)
    assert shown.shut_s == shown.critical_s
    assert round(shown.critical_s, 1) == 7.6
    assert round(shown.rule_s, 1) == 4.1


def test_twice_and_three_times_the_oil_only_cost_time() -> None:
    # 19.8 s and 30.7 s.
    assert [round(figures(_with(zeta)).shut_s or 0, 1) for zeta in (2, 3)] == [19.8, 30.7]
    waits = [figures(_with(1 + k / 20)).shut_s or 0 for k in range(51)]
    assert waits == sorted(waits)


def test_a_tenth_less_oil_is_quicker_and_the_door_only_taps() -> None:
    shown = figures(_with(0.9))
    assert round(shown.shut_s or 0, 1) == 5.9
    assert round(100 * shown.slam_m_s, 1) == 0.5
    blows = [figures(_with(k / 20)).slam_m_s for k in range(21)]
    assert blows == sorted(blows, reverse=True) and blows[-1] == 0


def test_with_much_oil_the_wait_is_the_oil_over_the_spring_times_four_and_a_half_whatever_the_door_weighs() -> None:
    assert round(math.log(90), 1) == 4.5
    waits = [figures(Door("frame", mass, 12.0, 100.0)).shut_s or 0 for mass in (20, 60)]
    for wait in waits:
        assert wait == pytest.approx(100 / 12 * math.log(90), rel=0.02)


def test_a_door_twice_as_heavy_needs_four_tenths_more_oil() -> None:
    heavy = figures(Door("frame", 120.0, 12.0, 27.9))
    assert heavy.critical_nms / figures(PAGE).critical_nms == pytest.approx(math.sqrt(2))
    # With the lighter door's oil it slams: 8 cm/s.
    assert round(100 * heavy.slam_m_s) == 8


def test_the_american_rule_wants_more_oil_than_the_fitting_amount() -> None:
    # 5 s from 90 to 12 degrees: a fifth more than critical, and then 10.5 s to the last degree.
    slower = figures(_with(1.2))
    assert round(slower.rule_s, 1) == 5.1
    assert figures(_with(1.15)).rule_s < 5 < slower.rule_s
    assert round(slower.shut_s or 0, 1) == 10.5


def test_the_rule_and_the_latch_valve_are_quoted_as_their_sources_have_them() -> None:
    assert (engine.OPEN_DEG, engine.RULE_DEG) == ADA_DEG
    text = json.loads((LOCALES / "en.json").read_text(encoding="utf-8").replace("\u00a0", " "))
    said = text["experiments"]["doorcloser"]["model"]["real"]
    assert f"at least {ADA_S} s from {ADA_DEG[0]}° to {ADA_DEG[1]}° from the latch" in said
    assert f"the last {LATCH_VALVE_DEG[0]} to {LATCH_VALVE_DEG[1]}°" in said


def test_a_swing_door_goes_past_the_middle_and_rests_soonest_with_eighteen_per_cent_less_oil() -> None:
    swing = Door("swing")
    start = figures(swing)
    assert round(start.over_deg) == 45
    assert round(start.shut_s or 0, 1) == 23.4
    best = figures(replace(swing, oil_nms=start.quickest_nms + 1e-9))
    assert round(best.zeta, 2) == 0.82
    assert best.over_deg == pytest.approx(1)
    assert round(best.shut_s or 0, 1) == 4.8
    # A hair less, and the first swing past the middle counts once more.
    assert round(figures(replace(swing, oil_nms=start.quickest_nms - 1e-3)).shut_s or 0, 1) == 6.4


def test_a_swing_door_without_oil_never_rests() -> None:
    shown = figures(Door("swing", oil_nms=0.0))
    assert (shown.shut_s, shown.over_deg, shown.slam_s) == (None, 90, None)


@pytest.mark.parametrize("zeta", [0.05, 0.215, 0.5, 0.7, 0.81, 0.83, 0.95, 1.0, 2.0])
def test_from_the_time_given_on_a_swing_door_stays_within_a_degree(zeta: float) -> None:
    door = _with(zeta, Door("swing"))
    shut = figures(door).shut_s
    assert shut is not None
    assert abs(angle(door, shut)) == pytest.approx(1)
    assert abs(angle(door, shut * 0.999)) > 1
    assert all(abs(angle(door, shut * (1.0001 + k / 200))) < 1 for k in range(400))


def test_a_door_in_its_frame_never_goes_past_it() -> None:
    shown = figures(PAGE)
    assert shown.slam_s is not None
    assert angle(PAGE, 0) == 90
    assert angle(PAGE, shown.slam_s * 0.999) > 0
    assert angle(PAGE, shown.slam_s * 1.001) == angle(PAGE, 100) == 0


def test_every_corner_of_the_sliders_has_its_figures() -> None:
    longest = 0.0
    for kind in engine.KINDS:
        for mass in engine.MASS_KG:
            for spring in engine.SPRING_NM:
                for oil in (0.0, 0.1, 100.0):
                    door = Door(kind, mass, spring, oil)
                    shown = figures(door)
                    assert engine.OIL_NMS[0] < shown.critical_nms < engine.OIL_NMS[1]
                    assert shown.shut_s is not None or (kind, oil) == ("swing", 0.0)
                    if kind == "frame":
                        longest = max(longest, (shown.shut_s or 0) / shown.critical_s)
    # What the page's chart has to hold: some thirteen times the wait with the fitting oil.
    assert 13 < longest < 14


@pytest.mark.parametrize(
    "change",
    [{"kind": "sliding"}, {"mass_kg": 19}, {"mass_kg": math.nan}, {"spring_nm": 41}, {"oil_nms": -1}, {"oil_nms": 101}],
)
def test_what_the_engine_refuses(change: dict[str, object]) -> None:
    with pytest.raises(ValueError, match=r"must be|is one of"):
        replace(PAGE, **change)  # type: ignore[arg-type]


def test_no_time_before_letting_go() -> None:
    with pytest.raises(ValueError, match="negative"):
        angle(PAGE, -0.1)


def test_the_check_cases_hold() -> None:
    checked = {r.key: r for r in results("doorcloser")}
    assert list(checked) == [case.key for case in checks.CASES]
    assert all(r.deviation <= r.tolerance for r in checked.values())
    assert checked["plate"].measured == pytest.approx(16.2)
    assert checked["critical"].expected == pytest.approx(27.885, abs=1e-3)
    assert checked["quarter"].expected == pytest.approx(1.825, abs=1e-3)
    assert checked["overshoot"].expected == pytest.approx(14.53, abs=0.01)
    assert checked["quickest"].expected == pytest.approx(22.864, abs=1e-3)
    assert checked["quickest"].measured == pytest.approx(22.87)
    assert checked["creep"].expected == pytest.approx(36.9, abs=0.05)
