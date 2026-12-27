"""One flash, two beeps (``sound_induced_flash.py``, the page ``soundflash``): the integral against drawn trials and
closed forms, its limits, the measured shares, and every figure the page states."""

from __future__ import annotations

import math
import random
from dataclasses import replace

import pytest

from staunlabor.domain.experiments import sound_induced_flash as engine
from staunlabor.domain.experiments.sound_induced_flash import Trial, figures, fused, miscounted, onsets, weights

START = Trial()
SINGLE_ONE_BEEP = Trial(beeps=1)
PAIR_ONE_BEEP = Trial(flashes=2, beeps=1)
PAIR_TWO_BEEPS = Trial(flashes=2, beeps=2)

#: Zhu et al. 2026, Results: the share who counted the flashes rightly, sound and light together and 500 ms apart.
RIGHT_SINGLE = (0.43, 0.78)
RIGHT_PAIR = (0.71, 0.89)
#: Mishra et al. 2007: a second flash seen, on average and at the ends, percent; and two flashes seen as one.
MISHRA = {"mean": 37, "least": 3, "most": 86, "pair_as_one": 44, "people": 34}
#: Shams et al. 2002, Results 3.2: the share, percent, with the other beep 115 ms before or after.
AT_115_MS = (33, 23)


def percent(share: float) -> int:
    return round(100 * share)


def normal(x: float, mean: float, sd: float) -> float:
    return math.exp(-(((x - mean) / sd) ** 2) / 2) / (sd * math.sqrt(2 * math.pi))


def explained(readings: tuple[tuple[float, float], ...], mean: float, spread: float) -> float:
    """How well one hidden value explains the readings (value, blur), summed over that value step by step."""
    step = spread / 400
    total = 0.0
    for k in range(-3200, 3201):
        hidden = mean + k * step
        total += normal(hidden, mean, spread) * math.prod(normal(x, hidden, sd) for x, sd in readings) * step
    return total


def drawn(trial: Trial, count: int) -> float:
    """The source's own way: random readings, Bayes' rule written out, the share of numbers above 1.5."""
    rng = random.Random(470)
    v, a, p = trial.eye**2, trial.ear**2, engine.EXPECTED_SPREAD**2
    twos = 0
    for _ in range(count):
        x_v, x_a = rng.gauss(trial.flashes, trial.eye), rng.gauss(trial.beeps, trial.ear)
        t_v, t_a = rng.gauss(0, 60), rng.gauss(trial.delay_ms, 40)
        # One event: the ear's reading given the eye's; the eye's own term stands in both and cancels.
        gain, late = p / (p + v), 500**2 / (500**2 + 60**2)
        one = normal(x_a, 1.43 + gain * (x_v - 1.43), math.sqrt(p * (1 - gain) + a))
        one *= normal(t_a, 100 + late * (t_v - 100), math.sqrt(500**2 * (1 - late) + 40**2))
        two = normal(x_a, 1.43, math.sqrt(p + a)) * normal(t_a, 100, math.sqrt(500**2 + 40**2))
        belief = trial.common * one / (trial.common * one + (1 - trial.common) * two)
        both = (x_v / v + x_a / a + 1.43 / p) / (1 / v + 1 / a + 1 / p)
        only = (x_v / v + 1.43 / p) / (1 / v + 1 / p)
        twos += belief * both + (1 - belief) * only > 1.5
    return twos / count


# ── the model ────────────────────────────────────────────────────────────────


@pytest.mark.parametrize(
    "trial",
    [
        START,
        PAIR_ONE_BEEP,
        Trial(delay_ms=150),
        Trial(flashes=2, beeps=2, delay_ms=200, eye=0.9, ear=0.5, common=0.4),
        Trial(beeps=1, eye=1.5, ear=0.2, common=0.9),
    ],
)
def test_the_integral_agrees_with_drawn_trials(trial: Trial) -> None:
    count = 40_000
    share = figures(trial).two
    assert drawn(trial, count) == pytest.approx(share, abs=4 * math.sqrt(share * (1 - share) / count))


def test_two_explanations_are_weighed_as_summed_over_the_hidden_value() -> None:
    one = explained(((1.0, 0.63), (2.0, 0.33)), 1.43, 1.33)
    two = explained(((1.0, 0.63),), 1.43, 1.33) * explained(((2.0, 0.33),), 1.43, 1.33)
    against = engine._against(1.0, 2.0, 0.63**2, 0.33**2, 1.43, 1.33)
    assert against == pytest.approx(two / one, rel=1e-6)


def test_the_integral_does_not_hang_on_its_places(monkeypatch: pytest.MonkeyPatch) -> None:
    coarse = [figures(t).two for t in (START, Trial(eye=0.2, ear=0.2), Trial(eye=1.5, ear=1.5, delay_ms=170))]
    monkeypatch.setattr(engine, "_PLACES", 61)
    monkeypatch.setattr(engine, "_CELLS", 400)
    fine = [figures(t).two for t in (START, Trial(eye=0.2, ear=0.2), Trial(eye=1.5, ear=1.5, delay_ms=170))]
    assert coarse == pytest.approx(fine, abs=2e-3)


def test_with_no_belief_in_one_event_the_sound_changes_nothing() -> None:
    for flashes in (1, 2):
        f = figures(Trial(flashes=flashes, common=0))
        assert f.two == pytest.approx(f.alone, abs=1e-7)
        assert f.one_event == 0


def test_with_full_belief_the_delay_changes_nothing() -> None:
    f = [figures(Trial(common=1, delay_ms=d)) for d in (0, 500)]
    assert f[0].two == pytest.approx(f[1].two, abs=1e-12)
    assert f[0].one_event == pytest.approx(1)


def test_without_a_sound_there_is_no_ear_and_no_belief() -> None:
    f = figures(Trial(beeps=0, delay_ms=250, common=0.3))
    assert (f.two, f.one_event, f.ear_weight) == (f.alone, None, 0)
    assert f.eye_weight + f.expected_weight == pytest.approx(1)
    assert f.fused == pytest.approx(f.eye_weight + f.expected_weight * 1.43)


def test_the_weights_are_one_together() -> None:
    assert sum(weights(0.4, 0.9)) == pytest.approx(1)


def test_the_onsets_are_60_ms_apart() -> None:
    assert onsets(2, 150) == (150, 210)
    assert onsets(0, 0) == ()
    assert engine.GAP_MS == 10 + 50


@pytest.mark.parametrize(
    ("wrong", "says"),
    [
        ({"flashes": 0}, "one or two flashes"),
        ({"flashes": 3}, "one or two flashes"),
        ({"beeps": 3}, "no, one or two beeps"),
        ({"delay_ms": -1}, "0 to 500 ms"),
        ({"delay_ms": 501}, "0 to 500 ms"),
        ({"delay_ms": math.nan}, "0 to 500 ms"),
        ({"eye": 0.19}, "blurred by"),
        ({"ear": 1.6}, "blurred by"),
        ({"ear": math.nan}, "blurred by"),
        ({"common": 1.01}, "from 0 to 1"),
        ({"common": math.nan}, "from 0 to 1"),
    ],
)
def test_it_refuses_what_makes_no_sense(wrong: dict[str, float], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        replace(START, **wrong)


# ── every figure the page states ─────────────────────────────────────────────


def test_the_start_sees_two_in_59_of_100_and_21_without_sound() -> None:
    f = figures(START)
    assert (percent(f.two), percent(f.alone)) == (59, 21)
    assert f.one_event is not None
    assert percent(f.one_event) == 75


def test_the_ear_counts_almost_four_times_as_much_as_the_eye() -> None:
    f = figures(START)
    assert round(f.ear_weight / f.eye_weight, 1) == 3.6
    assert (percent(f.ear_weight), percent(f.eye_weight), percent(f.expected_weight)) == (75, 21, 5)
    assert round(fused(START, 1, 2), 2) == round(f.fused, 2) == 1.77


def test_the_check_cases_steps() -> None:
    # The eye alone needs 1.516 to come to two; sure of one event, the mean scatters by 0.279.
    assert round(1.5 + (1.5 - 1.43) * 0.63**2 / 1.33**2, 3) == 1.516
    assert round(100 * figures(Trial(common=0)).two, 1) == 20.7
    eye, ear, _ = weights(0.63, 0.33)
    assert round(math.hypot(eye * 0.63, ear * 0.33), 3) == 0.279
    assert round(figures(START).fused, 3) == 1.768
    assert round(100 * figures(Trial(common=1)).two, 1) == 83.2


def test_a_fitting_sound_helps_the_eye() -> None:
    f = figures(SINGLE_ONE_BEEP)
    assert (percent(f.two), percent(f.alone)) == (6, 21)
    g = figures(PAIR_TWO_BEEPS)
    assert (percent(1 - g.two), percent(1 - g.alone)) == (6, 22)


def test_half_a_second_later_the_sound_is_without_effect() -> None:
    f = figures(Trial(delay_ms=500))
    assert (percent(f.two), percent(f.alone)) == (21, 21)
    assert f.one_event is not None
    assert f.one_event < 0.001
    assert percent(figures(Trial(delay_ms=150)).two) == 40


def test_the_measured_illusion_is_near_the_model() -> None:
    together, apart = RIGHT_SINGLE
    assert (percent(1 - together), percent(1 - apart)) == (57, 22)
    # What the engine keeps for the chart's rings.
    assert engine.MEASURED[1] == pytest.approx((1 - together, 1 - apart))
    assert figures(START).two == pytest.approx(1 - together, abs=0.02)
    assert figures(Trial(delay_ms=500)).two == pytest.approx(1 - apart, abs=0.02)


def test_the_measured_opposite_is_half_the_models() -> None:
    together, apart = RIGHT_PAIR
    assert (percent(1 - together), percent(1 - apart)) == (29, 11)
    assert engine.MEASURED[2] == pytest.approx((1 - together, 1 - apart))
    assert percent(1 - figures(PAIR_ONE_BEEP).two) == 60
    assert percent(1 - figures(replace(PAIR_ONE_BEEP, delay_ms=500)).two) == 22


def test_the_chart_runs_over_half_a_second_and_falls() -> None:
    assert (engine.DELAYS_MS[0], engine.DELAYS_MS[-1], len(engine.DELAYS_MS)) == (0, 500, 21)
    for flashes in (1, 2):
        shares = miscounted(START, flashes)
        assert list(shares) == sorted(shares, reverse=True)
    assert miscounted(START, 1)[0] == figures(START).two
    assert miscounted(START, 2)[6] == 1 - figures(replace(PAIR_ONE_BEEP, delay_ms=150)).two


def test_what_the_page_quotes_from_the_studies() -> None:
    assert MISHRA["least"] < MISHRA["mean"] < MISHRA["most"]
    assert (MISHRA["mean"], MISHRA["least"], MISHRA["most"], MISHRA["pair_as_one"], MISHRA["people"]) == (
        37,
        3,
        86,
        44,
        34,
    )
    assert AT_115_MS == (33, 23)
    # The numbers the sliders start at: Table 1.
    assert (START.eye, START.ear, START.common) == (0.63, 0.33, 0.62)
    assert (engine.EYE_MS, engine.EAR_MS) == (60, 40)
    # Zhu et al.: 24 people, ten trials of each kind, the 240 of the check cases' allowed chance.
    assert 24 * 10 == 240
    assert round(200 * math.sqrt(0.57 * 0.43 / 240) / 0.57) == 11
    assert round(200 * math.sqrt(0.22 * 0.78 / 240) / 0.22) == 24
    # The visitor's run: four kinds, four times each; a flash lasts one picture at 60 a second.
    assert 4 * 4 == 16
    assert round(1000 / 60) == 17
