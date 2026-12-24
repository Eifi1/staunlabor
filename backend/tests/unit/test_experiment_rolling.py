"""The rolling ship's engine against the physics its page states.

Every figure in the page's sentences is asserted here: the storm waves' 356 m and the 12.9 s between them at 8 knots;
the 44 % by which the stability swings; what two waves make of a small roll, exactly and by the formula; the five rolls
from 2.9 to 33 degrees and where the rolling settles; the waves needed at 2, 8, 16 and 20 knots; the damping that
stops it; the ship of the model that turns over in 108 s; what faster and slower do; what the sources report of the
storm, the model test and the sample ship; the refusals; and the checks.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import roll_figures
from staunlabor.domain.experiments import roll_resonance as engine
from tests.unit import ode

pytestmark = pytest.mark.unit

START = engine.Voyage()

#: France and others (SNAME, 2001). The storm: rolls "as great as 35 deg to 40 deg were reported"; "Of the almost 1300
#: on-deck containers, one-third, with their cargoes, had been lost overboard".
REPORTED_ROLLS_DEG = (35, 40)
DECK_CONTAINERS, LOST_SHARE = 1300, 1 / 3
#: Their model in regular head seas of 8 m: "increased from a few degrees to over 30 degrees in only five roll cycles".
MODEL_TEST_WAVE_M, MODEL_TEST_ROLLS, MODEL_TEST_DEG = 8, 5, 30
#: ABS' guide (2024), Appendix 1, Table 5: the sample ship's righting arm, m, at the two heels, in degrees, on either
#: side of naught, with the wave crest 147 m from the bow and with it at 246 m, near the stern.
ARM_CREST_AMIDSHIPS = ((55, 0.248), (60, -0.0761))
ARM_CREST_ASTERN = ((65, 0.523), (70, -0.0329))


def _after(v: engine.Voyage, seconds: float, roll: engine.Roll | None = None) -> engine.Roll:
    return engine.advance(v, roll or engine.Roll(), round(seconds / engine.STEP_S))


def _turns(v: engine.Voyage, seconds: float) -> list[tuple[float, float]]:
    """The moments and heels, in degrees, at which the ship turns back."""
    roll, found = engine.Roll(), []
    for _ in range(round(seconds / engine.STEP_S)):
        after = engine.advance(v, roll, 1)
        if after.rate * roll.rate < 0:
            found.append((after.t, math.degrees(after.heel)))
        roll = after
    return found


def _faster(v: engine.Voyage, knots: float) -> engine.Voyage:
    return replace(v, speed_kn=knots)


def test_the_waves_of_the_storm_are_356_m_long_and_pass_every_12_9_s_at_8_knots():
    f = roll_figures(START)
    assert round(f.length_m) == 356
    assert f"{f.encounter_s:.1f}" == "12.9" and f"{f.beats:.2f}" == "2.00"
    assert roll_figures(_faster(START, 0)).encounter_s == pytest.approx(15.1)
    assert roll_figures(replace(START, speed_kn=16, heading_deg=60)).encounter_s == pytest.approx(f.encounter_s)


def test_every_wave_on_the_page_is_0_6_to_2_3_times_as_long_as_the_ship():
    lengths = [engine.wave_length_m(s) for s in engine.WAVES_S]
    assert lengths[0] / engine.SHIP_M > 0.6 and lengths[1] / engine.SHIP_M < 2.3


def test_the_stability_swings_by_83_percent_in_the_sample_s_waves_and_by_44_in_8_m():
    assert round(100 * engine.swing(engine.SAMPLE_WAVE_M)) == 83
    assert round(100 * roll_figures(START).swing) == 44
    assert engine.swing(0) == 0 and engine.swing(engine.HEIGHTS_M[1]) < 1
    # ABS' sample container ship, whose swing the page borrows: 3.77 m about a mean of 4.52 m in waves of 15.06 m.
    assert engine.swing(15.06) == pytest.approx(3.77 / 4.52)
    assert (START.roll_s, START.damping, engine.VANISH_DEG, engine.NUDGE_DEG) == (25.7, 0.03, 65, 2)


def test_two_waves_make_1_66_of_a_small_roll_at_8_knots():
    f = roll_figures(START)
    assert f"{f.growth:.2f}" == "1.66"
    assert f"{math.exp(2 * math.pi * (f.swing / 4 - START.damping)):.2f}" == "1.66"
    # The time loop agrees with the multiplier while the roll is small.
    tiny = engine.Roll(heel=1e-6, largest=1e-6)
    pair = 2 * f.encounter_s
    first, later = (_after(START, n * pair, tiny).heel for n in (6, 10))
    assert later / first == pytest.approx(f.growth**4, rel=0.02)


def test_in_calm_water_a_roll_fades_by_the_damping_alone():
    calm = replace(START, wave_m=0)
    f = roll_figures(calm)
    assert f.growth == pytest.approx(math.exp(-START.damping * math.tau / START.roll_s * 2 * f.encounter_s))
    assert roll_figures(replace(calm, damping=0)).growth == pytest.approx(1, abs=1e-6)


def test_the_run_is_the_equation_whoever_integrates_it():
    own, beat, swing = math.tau / START.roll_s, engine.encounter_rate(START), engine.swing(START.wave_m)
    vanish = math.radians(engine.VANISH_DEG)

    def f(t: float, y: list[float]) -> tuple[float, float]:
        gm = 1 + swing * math.cos(beat * t)
        return y[1], -2 * START.damping * own * y[1] - own**2 * gm * (y[0] - y[0] ** 3 / vanish**2)

    trace = ode.rk4(f, (math.radians(2), 0.0), 0.02, 200.0)
    roll = _after(START, 200)
    assert math.degrees(roll.heel) == pytest.approx(math.degrees(trace.states[0][-1]), abs=1e-3)
    assert roll.t == pytest.approx(200) and roll.phase == pytest.approx(200 * beat)


def test_five_rolls_from_2_9_to_33_degrees_then_38_and_it_settles_at_31():
    turns = _turns(START, 900)
    small = next(k for k, (_, heel) in enumerate(turns) if round(abs(heel), 1) == 2.9)
    (t0, _), (t1, large) = turns[small], turns[small + 10]
    assert round(abs(large)) == 33 and (t1 - t0) / START.roll_s == pytest.approx(5, abs=0.1)
    assert 160 < t1 < 170
    assert round(math.degrees(_after(START, 900).largest)) == 38
    assert [round(abs(heel)) for _, heel in turns[-4:]] == [31] * 4


def test_the_model_test_of_the_storm_grew_as_fast_and_the_reported_rolls_are_as_large():
    assert START.wave_m == MODEL_TEST_WAVE_M
    heels = [abs(heel) for _, heel in _turns(START, 900)]
    small = next(k for k, heel in enumerate(heels) if round(heel, 1) == 2.9)
    assert heels[small + 2 * MODEL_TEST_ROLLS] > MODEL_TEST_DEG
    assert REPORTED_ROLLS_DEG[0] < max(heels) < REPORTED_ROLLS_DEG[1]
    assert 400 < DECK_CONTAINERS * LOST_SHARE < 450


def test_the_sample_ship_s_arm_vanishes_between_59_and_70_degrees_and_the_page_takes_65():
    def naught(low: tuple[float, float], high: tuple[float, float]) -> float:
        return low[0] + (high[0] - low[0]) * low[1] / (low[1] - high[1])

    least, most = naught(*ARM_CREST_AMIDSHIPS), naught(*ARM_CREST_ASTERN)
    assert (round(least), round(most)) == (59, 70)
    assert least < engine.VANISH_DEG < most


def test_the_ship_falls_back_stiffly_and_swings_out_softly():
    roll, back, out = _after(START, 60), [], []
    for _ in range(1500):
        roll = engine.advance(START, roll, 1)
        (back if roll.heel * roll.rate < 0 else out).append(math.cos(roll.phase))
    assert sum(back) / len(back) > 0.3 > -0.3 > sum(out) / len(out)


def test_a_roll_takes_two_waves_where_it_grows():
    turns = _turns(START, 900)[-9:]
    pair = 2 * roll_figures(START).encounter_s
    assert (turns[-1][0] - turns[0][0]) / 4 == pytest.approx(pair, rel=0.01)


def test_waves_of_2_2_m_do_at_8_knots_8_2_at_2_knots_11_4_at_16_and_none_at_20():
    needed = {knots: roll_figures(_faster(START, knots)).needed_m for knots in (2, 8, 16, 20)}
    assert {k: v and f"{v:.1f}" for k, v in needed.items()} == {2: "8.2", 8: "2.2", 16: "11.4", 20: None}
    # And 4ζ = C gives the same 2.2 m.
    assert f"{4 * START.damping / engine.swing(1):.1f}" == "2.2"


def test_above_the_least_wave_it_always_grows():
    # What the halving relies on, all over the page's bounds.
    for knots in (0, 8, 16, 25):
        for period in (10.5, 13, 15.1, 17):
            for own in (22, 25.7, 34):
                for damping in (0, 0.03, 0.15):
                    v = engine.Voyage(knots, 0, period, 0, own, damping)
                    grows = [engine.growth(replace(v, wave_m=m)) > engine.GROWS for m in range(16)]
                    assert grows == sorted(grows)
                    needed = engine.needed_m(v)
                    assert (needed is not None) == grows[-1]
                    if needed is not None:
                        assert sum(not g for g in grows) == math.ceil(needed)


def test_the_page_stays_clear_of_one_wave_a_roll():
    least = engine.Voyage(0, 0, engine.WAVES_S[1], 15, engine.ROLLS_S[0], 0)
    assert f"{roll_figures(least).beats:.1f}" == "1.3"


def test_at_8_m_it_rolls_from_2_to_13_5_knots_and_damping_of_0_11_ends_it():
    grows = [k / 10 for k in range(251) if engine.growth(_faster(START, k / 10)) > engine.GROWS]
    assert (round(grows[0]), f"{grows[-1]:.1f}") == (2, "13.5")
    assert grows == [k / 10 for k in range(round(10 * grows[0]), round(10 * grows[-1]) + 1)]
    assert engine.growth(replace(START, damping=0.11)) > 1 > engine.growth(replace(START, damping=0.115))


def test_in_13_m_waves_the_ship_of_the_model_turns_over_after_108_s():
    high = replace(START, speed_kn=5, wave_m=13)
    roll = _after(high, 900)
    assert roll.over and round(roll.t) == 108
    assert roll.largest >= math.radians(engine.VANISH_DEG)
    assert _after(high, 10, roll) == roll, "and stays over"
    assert not _after(START, 900).over


def test_steaming_faster_lets_the_rolling_die():
    grown = _after(START, 300)
    fast = _after(_faster(START, 16), 600, grown)
    late = [abs(_after(_faster(START, 16), s, fast).heel) for s in range(0, 30)]
    assert math.degrees(grown.largest) > 30 and math.degrees(max(late)) < 1


def test_slower_a_large_roll_holds_where_a_small_one_fades():
    slow = _faster(START, 2)
    assert engine.growth(slow) < 1
    tiny = _after(slow, 1800, engine.Roll(heel=1e-3, largest=1e-3))
    assert abs(tiny.heel) < 1e-4
    grown = _after(START, 300)
    held = [abs(_after(slow, 900 + s, grown).heel) for s in range(0, 30)]
    assert math.degrees(max(held)) > 40


def test_an_upright_ship_stays_upright():
    assert _after(START, 300, engine.Roll(heel=0.0, largest=0.0)).largest == 0


@pytest.mark.parametrize(
    ("field", "values"),
    [
        ("speed_kn", (-1, 25.1, math.nan)),
        ("heading_deg", (-1, 61)),
        ("wave_s", (10, 17.1)),
        ("wave_m", (-0.1, 15.1)),
        ("roll_s", (21, 35)),
        ("damping", (-0.01, 0.16)),
    ],
)
def test_it_refuses_what_the_page_cannot_ask(field, values):
    for value in values:
        with pytest.raises(ValueError, match="to"):
            replace(START, **{field: value})


def test_the_checks_hold():
    checked = {r.key: r for r in results("rolling")}
    assert list(checked) == ["oblique", "sample", "storm", "edge", "growth"]
    for key, r in checked.items():
        assert abs(r.measured / r.expected - 1) <= r.tolerance, key
    shown = {key: (f"{r.expected:.2f}", f"{r.measured:.2f}") for key, r in checked.items()}
    assert shown == {
        "oblique": ("12.83", "12.86"),
        "sample": ("8.29", "8.28"),
        "storm": ("2.00", "1.94"),
        "edge": ("11.15", "11.18"),
        "growth": ("1.66", "1.66"),
    }
