"""The vocal folds: every figure the page's prose states, and the engine against ways of its own."""

from __future__ import annotations

import itertools
import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import vocal_folds as engine

START = engine.Throat()
WORDS = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/vocalfolds"


def _figures(throat: engine.Throat) -> engine.VocalfoldsFigures:
    return engine.figures(throat, engine.beat(throat))


@pytest.fixture(scope="module")
def swing() -> engine.Beat:
    found = engine.beat(START)
    assert found is not None
    return found


def test_the_page_starts_with_the_sources_values():
    assert (START.pressure_cm, START.tension, START.edges) == (8.0, 1.0, "free")
    # The resting area of 0.05 cm² over 1.4 cm, rounded.
    assert f"{10 * 0.05 / engine.LENGTH_CM:.2f}" == f"{START.gap_mm}" == "0.36"
    # In the symbols' units: N/m, kg/s, mm.
    springs = (engine.LOWER_SPRING, engine.UPPER_SPRING, engine.JOINT_SPRING)
    assert [round(1000 * k, 9) for k in springs] == [80, 8, 25]
    assert (engine.LOWER_G, engine.UPPER_G, engine.FRICTION, engine.CONTACT) == (0.125, 0.025, 0.02, 3.0)
    assert (10 * engine.LENGTH_CM, 10 * engine.HEIGHT_CM, engine.AIR_KG_M3) == (14.0, 2.5, 1.138)


def test_the_air_is_dry_air_at_37_degrees():
    dry = 101_325 / (287.05 * 310.15)
    assert dry == pytest.approx(engine.AIR_KG_M3, abs=5e-4)


def test_the_folds_swing_136_times_a_second_and_shut_for_a_third_of_the_time(swing):
    f = engine.figures(START, swing)
    assert f.sings and f.pitch_hz is not None and f"{f.pitch_hz:.0f}" == "136"
    assert f.shut_share == pytest.approx(1 / 3, abs=0.01)
    # Within the 50 to 420 cm³/s that Robertson and others (2016), Table 2, give for normal voices.
    assert f.flow_l_s is not None and 0.05 < f.flow_l_s < 0.42


def test_the_air_pushes_with_6_5_cm_on_the_way_out_and_0_1_on_the_way_back(swing):
    def mean(way: int) -> float:
        steps = [(b - a, p) for (a, b), p in zip(itertools.pairwise(swing.lower_mm), swing.push_cm, strict=False)]
        kept = [(d, p) for d, p in steps if d * way > 0]
        return sum(d * p for d, p in kept) / sum(d for d, _ in kept)

    assert f"{mean(1):.1f} {mean(-1):.1f}" == "6.5 0.1"


def test_the_air_gives_17_5_microjoules_a_swing_and_friction_takes_them(swing):
    f = engine.figures(START, swing)
    out = START.gap_mm / 20
    state = engine.advance(START, (out, 0.0, out, 0.0), 500.0)
    parts, lost = 2000, 0.0
    for _ in range(parts):
        after = engine.advance(START, state, swing.ms / parts)
        lost += engine.FRICTION * (state[1] ** 2 + state[3] ** 2 + after[1] ** 2 + after[3] ** 2) / 2 * swing.ms / parts
        state = after
    assert f.work_uj is not None and f"{f.work_uj:.1f}" == "17.5"
    # One g·cm²/ms² is 0.1 J.
    assert lost * 1e5 == pytest.approx(f.work_uj, rel=0.005)


def test_the_upper_edge_lags_an_eighth_of_a_swing(swing):
    def phase(line: list[float]) -> float:
        turn = 2 * math.pi / engine.PARTS
        cosine = sum(v * math.cos(turn * n) for n, v in enumerate(line[:-1]))
        return math.atan2(sum(v * math.sin(turn * n) for n, v in enumerate(line[:-1])), cosine)

    lag = (phase(swing.upper_mm) - phase(swing.lower_mm)) / (2 * math.pi)
    assert lag == pytest.approx(1 / 8, abs=0.005)

    # The lower edges open first and shut first: the swing begins with the lower ones just open.
    def passes(line: list[float], shuts: bool) -> int:
        steps = [n for n, (a, b) in enumerate(itertools.pairwise(line)) if (b <= 0 < a if shuts else a <= 0 < b)]
        assert len(steps) == 1
        return steps[0]

    assert passes(swing.lower_mm, True) < passes(swing.upper_mm, True)
    # The lower ones have opened at the end of the list, the upper ones at the beginning of the next swing.
    assert passes(swing.lower_mm, False) < passes(swing.upper_mm, False) + engine.PARTS


def _small_swings_grow(pressure_cm: float) -> bool:
    """The equations of very small swings, linear on either side of equal widths, stepped on their own."""
    pull = pressure_cm * engine.WATER * engine.LENGTH_CM * engine.HEIGHT_CM * 40 / START.gap_mm

    def rates(s: tuple[float, ...]) -> tuple[float, ...]:
        push = pull * max(0.0, s[0] - s[2])
        return (
            s[1],
            (push - 0.02 * s[1] - 0.08 * s[0] - 0.025 * (s[0] - s[2])) / 0.125,
            s[3],
            (-0.02 * s[3] - 0.008 * s[2] - 0.025 * (s[2] - s[0])) / 0.025,
        )

    def on(s: tuple[float, ...], r: tuple[float, ...], h: float) -> tuple[float, ...]:
        return tuple(a + h * b for a, b in zip(s, r, strict=True))

    state: tuple[float, ...] = (1.0, 0.0, 1.0, 0.0)
    h, peaks = 0.02, []
    for _ in range(3):
        peak = 0.0
        for _ in range(5000):
            a = rates(state)
            b = rates(on(state, a, h / 2))
            c = rates(on(state, b, h / 2))
            d = rates(on(state, c, h))
            state = tuple(s + h / 6 * (p + 2 * q + 2 * r + t) for s, p, q, r, t in zip(state, a, b, c, d, strict=True))
            peak = max(peak, abs(state[0]))
        peaks.append(peak)
    return peaks[2] > peaks[1]


def test_the_least_pressure_is_where_small_swings_begin_to_grow():
    least = engine.threshold_cm(START.tension, START.gap_mm)
    assert f"{least:.2f} {engine.ONSET_CM_MM:.2f}" == "2.35 6.53"
    assert not _small_swings_grow(least * 0.998)
    assert _small_swings_grow(least * 1.002)


def test_the_least_pressure_doubles_with_the_tension_and_with_the_gap():
    least = engine.threshold_cm(1.0, 0.36)
    assert engine.threshold_cm(2.0, 0.36) == engine.threshold_cm(1.0, 0.72) == pytest.approx(2 * least)
    # Folds open as for breathing.
    assert f"{engine.threshold_cm(1.0, 3.0):.1f}" == "19.6"
    assert engine.threshold_cm(1.0, 3.0) > engine.PRESSURE_CM[1]


def test_below_the_least_pressure_every_swing_dies_and_above_it_stays():
    def later(pressure: float) -> float:
        throat = replace(START, pressure_cm=pressure)
        state = engine.advance(throat, engine.START, 200.0)
        return max(abs(engine.advance(throat, state, 0.25 * n)[0]) for n in range(40))

    assert later(1.5) < 0.05 * engine.START_CM
    assert later(3.0) > 0.5 * engine.START_CM
    assert not _figures(replace(START, pressure_cm=2.3)).sings
    assert _figures(replace(START, pressure_cm=2.4)).sings


def test_locked_edges_lose_two_thirds_of_each_swing_whatever_the_breath():
    locked = replace(START, edges="locked")
    f = _figures(locked)
    assert not f.sings and f.pitch_hz is None and f.threshold_cm is None
    fade = 0.04 / (2 * 0.15)
    swing_ms = 2 * math.pi / math.sqrt(0.088 / 0.15 - fade**2)
    assert f"{1000 * fade:.0f} {swing_ms:.2f} {fade * swing_ms:.2f}" == "133 8.33 1.11"
    after = engine.advance(locked, engine.START, swing_ms)
    assert after[0] / engine.START_CM == pytest.approx(1 / 3, abs=0.005)
    assert f"{10 * after[0]:.4f}" == "0.0329"
    assert engine.advance(replace(locked, pressure_cm=16.0), engine.START, swing_ms) == after


def test_the_push_is_whole_three_quarters_or_nothing():
    assert engine.push_cm(8.0, 1.0, 0.0) == engine.push_cm(8.0, 1.0, -0.2) == 8.0
    assert engine.push_cm(8.0, 1.0, 0.5) == 6.0
    assert engine.push_cm(8.0, 1.0, 1.0) == engine.push_cm(8.0, 1.0, 1.4) == engine.push_cm(8.0, -0.1, 0.3) == 0.0


def test_the_jet_runs_at_37_metres_a_second_and_carries_half_a_litre():
    flow = engine.flow_l_s(8.0, 1.0)
    assert f"{flow:.2f} {flow / 0.014:.0f}" == "0.52 37"
    assert engine.flow_l_s(8.0, -0.3) == 0.0


def test_more_breath_raises_the_pitch_by_1_4_hz_a_centimetre():
    low, high = (_figures(replace(START, pressure_cm=p)).pitch_hz or 0.0 for p in (7.0, 9.0))
    assert f"{(high - low) / 2:.1f}" == "1.4"


def test_a_tension_of_1_57_gives_210_hz():
    assert f"{_figures(replace(START, tension=1.57)).pitch_hz:.0f}" == "210"


def test_all_runs_twice_as_fast_in_folds_twice_as_tense_under_twice_the_breath(swing):
    twice = engine.beat(engine.Throat(16.0, 2.0))
    assert twice is not None and twice.ms == pytest.approx(swing.ms / 2, rel=1e-9)
    assert twice.upper_mm == pytest.approx(swing.upper_mm, abs=1e-9)


def test_the_ground_tone_is_the_strongest_at_every_setting():
    for throat in (START, engine.Throat(16.0, 0.6, 0.1), engine.Throat(16.0, 2.5, 0.1), engine.Throat(3.0)):
        found = engine.beat(throat)
        assert found is not None
        tones = engine.harmonics(throat, found)
        assert len(tones) == 24 and tones[0] == 1.0 and max(tones[1:]) < 0.8


def test_the_steps_are_fine_enough_for_two_thousandths_of_a_millimetre():
    coarse = engine.advance(START, engine.START, 40.0)
    fine = engine.START
    for _ in range(8000):
        fine = engine.advance(START, fine, 0.005)
    assert coarse == pytest.approx(fine, abs=2e-4)


def test_the_drawing_holds_the_widest_swing():
    # Half a gap is drawn 24 units a millimetre from the middle at 180; the wall below stands at 72, the fold's round is 10.
    widest = 0.0
    for gap in (0.1, 1.0, 2.0, 2.5, 3.0):
        found = engine.beat(engine.Throat(16.0, 0.6, gap))
        assert found is not None
        widest = max(widest, *found.lower_mm, *found.upper_mm)
    assert 180 - widest / 2 * 24 - 10 > 72 + 20


def test_the_engine_refuses_what_the_sliders_do_not_have():
    for change in ({"pressure_cm": 0.5}, {"tension": 2.6}, {"gap_mm": math.nan}, {"edges": "loose"}):
        with pytest.raises(ValueError):
            replace(START, **change)


def test_every_check_holds():
    found = {r.key: r for r in results("vocalfolds")}
    assert set(found) == {"onset", "man", "push", "flow", "fade", "double"}
    assert all(r.deviation <= r.tolerance for r in found.values())


def test_the_german_words_carry_these_figures():
    text = json.dumps(json.loads((WORDS / "de-CH.json").read_text("utf-8")), ensure_ascii=False).replace("\u00a0", " ")
    for figure in (
        "136-mal",
        "2.35 cm",
        "19.6 cm",
        "6.5 cm",
        "0.1 cm",
        "17.5 Mikrojoule",
        "1.57",
        "1.4 Hz",
        "0.0329 mm",
        "37 m/s",
    ):
        assert figure in text
