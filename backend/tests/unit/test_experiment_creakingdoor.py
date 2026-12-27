"""The door that creaks only slowly: every figure its page states, from the engine (``stick_slip``)."""

from __future__ import annotations

import json
import math
from itertools import pairwise
from pathlib import Path

import pytest

from staunlabor.domain.checks.creakingdoor import CASES
from staunlabor.domain.experiments import stick_slip as engine
from staunlabor.domain.experiments.stick_slip import Box, State, fault, figures, record

WORDS = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/creakingdoor"
PAGE = Box()


def down(box: Box) -> State:
    """The box set down on the belt."""
    return State(0.0, box.speed_m_s, True)


def after(box: Box, start: State, seconds: float) -> State:
    return record(box, start, round(seconds / engine.STEP_S / engine.SAMPLE_STEPS))[1]


def sticks(box: Box, start: State, wait_s: float = 12.0, look_s: float = 6.0) -> bool:
    """Whether the box still sticks now and then, once ``wait_s`` have gone by."""
    readings, _ = record(box, after(box, start, wait_s), round(look_s / engine.STEP_S / engine.SAMPLE_STEPS))
    return any(state.sticks for state in readings)


def test_the_page_starts_with_a_box_that_jerks_two_times_in_three_seconds() -> None:
    shown = figures(PAGE)
    assert shown.regime == "jerks"
    assert shown.jerk is not None
    assert shown.jerk.rate_hz == pytest.approx(0.661, abs=5e-4)
    assert shown.jerk.slide_m == pytest.approx(0.0757, abs=5e-5)
    assert shown.jerk.most_n == pytest.approx(4.95, abs=5e-3)
    assert shown.jerk.least_n == pytest.approx(1.73, abs=5e-3)


def test_it_can_glide_from_8_and_jerk_up_to_22_cm_a_second() -> None:
    shown = figures(PAGE)
    assert shown.glide_from_m_s == pytest.approx(0.0785, abs=5e-5)
    assert shown.jerk_until_m_s == pytest.approx(0.223, abs=5e-5)


def test_a_stiff_spring_ends_the_jerks_at_18_cm_a_second() -> None:
    assert figures(Box(spring_n_m=400.0)).jerk_until_m_s == pytest.approx(0.18, abs=5e-3)


@pytest.mark.parametrize("speed", [0.02, 0.05, 0.1, 0.15, 0.2, 0.22, 0.24, 0.35, 0.5])
@pytest.mark.parametrize("change", [{}, {"spring_n_m": 400.0}, {"mass_kg": 2.0}, {"stick_mu": 0.35}, {"stick_mu": 0.3}])
def test_the_regime_is_what_the_followed_box_does(speed: float, change: dict[str, float]) -> None:
    box = Box(speed_m_s=speed, **change)
    shown = figures(box)
    near = 0.95 < speed / max(shown.jerk_until_m_s, 1e-9) < 1.05
    if not near:
        assert sticks(box, down(box)) == (shown.regime != "glides")
    if abs(speed - shown.glide_from_m_s) > 0.01:
        gliding = State(shown.friction_n / box.spring_n_m * 1.001, 0.0, False)
        assert sticks(box, gliding, wait_s=90.0) == (shown.regime == "jerks")


def test_jerks_followed_come_as_often_as_the_figures_say() -> None:
    shown = figures(PAGE)
    readings, _ = record(PAGE, after(PAGE, down(PAGE), 10.0), 3000)
    loose = sum(a.sticks and not b.sticks for a, b in pairwise(readings))
    assert shown.jerk is not None
    assert loose == pytest.approx(30 * shown.jerk.rate_hz, abs=1)
    pulls = [state.stretch_m * PAGE.spring_n_m for state in readings]
    assert max(pulls) == pytest.approx(shown.jerk.most_n, rel=2e-3)
    assert min(pulls) == pytest.approx(shown.jerk.least_n, rel=2e-3)


def test_between_the_two_speeds_its_past_decides() -> None:
    fast = Box(speed_m_s=0.35)
    gliding = after(fast, down(fast), 16.0)
    for speed in (0.2, 0.15, 0.1):
        assert not sticks(Box(speed_m_s=speed), gliding)
        assert sticks(Box(speed_m_s=speed), State(gliding.stretch_m, speed, True))
    assert sticks(Box(speed_m_s=0.05), gliding)


def test_oiled_it_glides_at_any_speed() -> None:
    for speed in engine.SPEEDS_M_S:
        shown = figures(Box(speed_m_s=speed, stick_mu=engine.SLIDE_MU))
        assert (shown.regime, shown.jerk, shown.jerk_until_m_s) == ("glides", None, 0.0)


def test_the_assumed_numbers_are_those_the_page_names() -> None:
    assert (engine.SLIDE_MU, engine.LEFT_SHARE, engine.FALL_M_S, engine.DRAG_KG_S) == (0.3, 0.3, 0.03, 1.5)
    assert engine.STEP_S == 0.001
    assert (engine.BLOCKS, engine.QUAKES, engine.NEIGHBOUR) == (60, 400, 4.0)


def test_a_finer_step_changes_no_figure(monkeypatch: pytest.MonkeyPatch) -> None:
    slip = engine._one_slip(PAGE)
    monkeypatch.setattr(engine, "STEP_S", 0.0001)
    finer = engine._one_slip(PAGE)
    assert slip is not None
    assert finer is not None
    assert slip.lasts_s == pytest.approx(finer.lasts_s, abs=2e-3)
    assert slip.least_m == pytest.approx(finer.least_m, rel=2e-3)


def test_the_fault_quakes_mostly_small_and_now_and_then_large() -> None:
    quakes = fault()
    sizes = [quake.last - quake.first + 1 for quake in quakes]
    slips = sorted((quake.slip for quake in quakes), reverse=True)
    assert len(quakes) == 400
    assert sizes.count(1) == 250
    assert sum(size >= 30 for size in sizes) == 16
    assert sum(slips[:10]) / sum(slips) == pytest.approx(0.41, abs=5e-3)
    assert min(slips) > 0


def test_large_quakes_follow_one_another_at_uneven_distances() -> None:
    large = [quake.plate for quake in fault() if quake.last - quake.first + 1 >= 30]
    gaps = [b - a for a, b in pairwise(large)]
    assert min(gaps) == pytest.approx(0.23, abs=5e-3)
    assert max(gaps) == pytest.approx(1.38, abs=5e-3)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"speed_m_s": 0.01}, "0.02 to 0.5"),
        ({"speed_m_s": math.nan}, "0.02 to 0.5"),
        ({"spring_n_m": 501.0}, "50 to 500"),
        ({"mass_kg": 0.4}, "0.5 to 2 kg"),
        ({"stick_mu": 0.7}, "0.3 to 0.6"),
    ],
)
def test_it_refuses_what_the_page_cannot_set(change: dict[str, float], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        figures(Box(**change))
    with pytest.raises(ValueError, match=says):
        record(Box(**change), State(0.0, 0.0, False), 1)


@pytest.mark.parametrize("case", CASES, ids=lambda case: case.key)
def test_the_checks_hold(case) -> None:
    expected, measured = case.expected(), case.measured()
    assert abs(measured - expected) <= case.tolerance * (abs(expected) or 1.0)


def test_the_words_of_the_checks_state_their_values() -> None:
    values = {case.key: (case.expected(), case.measured()) for case in CASES}
    assert [round(100 * v, 1) for v in values["limit"]] == [23.0, 22.3]
    assert [round(v, 2) for v in values["hold"]] == [4.9, 4.91]
    assert round(values["least"][0], 4) == 0.0785
    assert round(values["pace"][1], 2) == 1.03


def _elmer_catches(belt: float, spring: float = 60.0) -> bool:
    """Whether a box under Elmer's friction, ``F_K0 + γ·v``, catches on the belt again: the damped swing in closed form, 1 kg."""
    load, drag = engine.G0, 1.5
    middle = (0.3 * load + drag * belt) / spring
    fade = drag / 2
    turn = math.sqrt(spring - fade**2)
    a = 0.5 * load / spring - middle
    b = (belt + fade * a) / turn

    def speed(t: float) -> float:
        swing = (turn * b - fade * a) * math.cos(turn * t) - (turn * a + fade * b) * math.sin(turn * t)
        return math.exp(-fade * t) * swing

    round_s = 2 * math.pi / turn
    return max(speed(round_s * (0.3 + 0.75 * i / 5000)) for i in range(5001)) >= belt


def test_elmers_friction_solved_exactly_ends_the_jerks_at_17_7_cm_a_second() -> None:
    """His equation 2 gives 23.0: it is for weak damping, so that the page's 22.3 comes near it partly by chance."""
    low, high = 0.01, 1.0
    for _ in range(30):
        middle = (low + high) / 2
        low, high = (middle, high) if _elmer_catches(middle) else (low, middle)
    assert round(100 * low, 1) == 17.7
    assert round(1.5 / math.sqrt(60.0), 2) == 0.19


def test_every_language_has_every_word_and_the_figures() -> None:
    def keys(node: object, path: str = "") -> set[str]:
        if not isinstance(node, dict):
            return {path}
        return {key for name, child in node.items() for key in keys(child, f"{path}.{name}")}

    words = {path.stem: json.loads(path.read_text(encoding="utf-8")) for path in WORDS.glob("*.json")}
    assert len(words) == 7
    for code, own in words.items():
        assert keys(own) == keys(words["de-CH"]), code
        sweet = own["experiments"]["creakingdoor"]["sweet"]
        point = "." if code in ("de-CH", "en", "zh") else ","
        for figure in ("400", "250", "16", "41"):
            assert figure in sweet["fault"], code
        assert f"0{point}23" in sweet["quakes"], code
        assert f"1{point}38" in sweet["quakes"], code
        why = own["experiments"]["checks"]["cases"]["creakingdoor"]["limit"]["why"]
        for figure in ("17.7", "22.3", "23.0"):
            assert figure.replace(".", point) in why, code
