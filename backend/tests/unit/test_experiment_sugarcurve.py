"""Sugar after a meal: the engine against the paper's constants and against the same equations stepped plainly, and every figure of the
page's prose."""

from __future__ import annotations

import math
from dataclasses import replace
from functools import cache

import pytest

from staunlabor.domain.checks import sugarcurve as checks
from staunlabor.domain.experiments import insulin_loop as engine
from staunlabor.domain.experiments.insulin_loop import Figures, Minute, Setup

PAGE = Setup()
HELD = replace(PAGE, answer=0.0)
SLOW = replace(PAGE, half_min=120.0)


@cache
def run(setup: Setup) -> tuple[Minute, ...]:
    return tuple(engine.course(setup))


def fig(setup: Setup) -> Figures:
    return engine.figures(setup, list(run(setup)))


def euler(answer: float, steps: int) -> list[float]:
    """The page's meal by Euler's rule, ``steps`` a minute, the paper's numbers written out again: the glucose at the full minutes."""
    k1, h = math.log(2) ** (1 / 1.35) / 56, 1 / steps
    gut, g, i, recent = 0.0, 5.0, 10.0, 0.0
    c2, c3 = 0.043 * 5.63 / 5 - 3.8e-3 * 10, 2.2e-2 * 5 * 30 / (31 * 10)
    past: list[float] = []
    for j in range(150 * steps + 1):
        t = j * h
        past.append(g)
        meal = 1.35 * k1**1.35 * t**0.35 * math.exp(-((k1 * t) ** 1.35)) * 75_000
        kidney = 0.1 / 17 * (g - 9) if g > 9 else 0.0
        rise = (
            0.043
            - 5e-5 * (g - 5)
            - 1e-3 * (i - 10)
            + 0.633 * gut * 0.005551 / 17
            - (c2 + 3.8e-3 * i) * g / (0.63 + g)
            - kidney
        )
        push = answer * (0.582 * (g - 5) + 2.2e-2 / 31 * recent + 4.71 * 3 * rise) - (c3 + 1.08e-2) * (i - 10)
        recent += h * (g - (past[j - 30 * steps] if j >= 30 * steps else 5.0))
        gut, g, i = gut + h * (meal - 0.633 * gut), g + h * rise, i + h * push
    return past[::steps]


def test_a_fasting_body_stands_still() -> None:
    first = run(PAGE)[0]
    assert first.liver_g_min == pytest.approx(first.tissue_g_min, rel=1e-12)
    assert (first.gut_g_min, first.kidney_g_min, first.stomach_g) == (0.0, 0.0, 75.0)
    # It comes back to where it was.
    last = run(PAGE)[-1]
    assert last.glucose_mmol_l == pytest.approx(5.0, abs=0.01)
    assert last.insulin_mu_l == pytest.approx(10.0, abs=0.1)


@pytest.mark.parametrize("answer", [0.0, 0.4, 1.0, 2.0])
def test_the_course_is_the_equations_stepped_plainly(answer: float) -> None:
    plain = euler(answer, 100)
    own = [m.glucose_mmol_l for m in run(replace(PAGE, answer=answer))]
    assert max(abs(a - b) for a, b in zip(plain, own, strict=False)) < 0.004


def test_the_checks_own_peaks_are_reckoned_here_again() -> None:
    assert max(euler(1.0, 200)) == pytest.approx(checks.PEAK, abs=1e-6)
    assert max(euler(0.0, 200)) == pytest.approx(checks.HELD, abs=1e-6)


@pytest.mark.parametrize("setup", [PAGE, HELD, SLOW, Setup(100, 40, 4.0, 1.0)])
def test_no_sugar_is_lost(setup: Setup) -> None:
    """What came out of the gut and the liver is in the blood, in the tissues or in the urine: summed by trapezoids."""
    minutes = run(setup)

    def total(name: str) -> float:
        values = [getattr(m, name) for m in minutes]
        return sum(values) - (values[0] + values[-1]) / 2

    stored = (minutes[-1].glucose_mmol_l - setup.fasting_mmol_l) * 17 / 5.551
    gained = total("gut_g_min") + total("liver_g_min") - total("tissue_g_min") - minutes[-1].urine_g
    assert gained == pytest.approx(stored, abs=0.03)
    # A little is still on its way through the gut.
    inside = minutes[-1].gut_g_min / engine.K2
    assert total("gut_g_min") == pytest.approx(setup.sugar_g - minutes[-1].stomach_g - inside, abs=0.05)
    assert total("kidney_g_min") == pytest.approx(minutes[-1].urine_g, abs=0.01)


def test_half_the_meal_has_left_the_stomach_at_its_half_time() -> None:
    assert run(PAGE)[56].stomach_g == pytest.approx(37.5, rel=1e-12)
    assert run(SLOW)[120].stomach_g == pytest.approx(37.5, rel=1e-12)
    # The paper's k₁, 0.0135 a minute: 56 minutes, rounded.
    assert round(math.log(2) ** (1 / 1.35) / 0.0135) == 56


def test_the_prose_on_the_pages_meal() -> None:
    f = fig(PAGE)
    assert round(f.peak_mmol_l, 1) == 7.7
    assert f.peak_min == 37
    assert round(f.insulin_mu_l) == 65
    assert f.insulin_min == 48
    assert round(f.later_mmol_l, 1) == 5.4
    assert f.back_min == 113
    # The pancreas's highest value comes eleven minutes after the sugar's.
    assert f.insulin_min - f.peak_min == 11
    assert round(f.blood_g, 1) == 4.5
    assert round(f.all_mmol_l, 1) == 29.5
    assert f.urine_g == 0.0
    # Seventeen litres of room.
    assert round(engine.ROOM_L_KG * engine.BODY_KG, 9) == 17
    # Into the tissues: five times as much as before the meal; the liver stops giving.
    before, top = run(PAGE)[0], run(PAGE)[f.insulin_min]
    assert round(top.tissue_g_min / before.tissue_g_min, 1) == 5.5
    assert round(before.tissue_g_min, 2) == 0.13
    assert round(top.tissue_g_min, 2) == 0.73
    assert top.liver_g_min < 0


def test_a_little_under_half_of_the_guts_sugar_passes_on_in_a_minute() -> None:
    # A rate of 0.633 a minute is not a share of 63 % a minute.
    assert round(1 - math.exp(-engine.K2), 2) == 0.47


def test_half_of_table_sugar_is_fructose() -> None:
    # Glucose and fructose weigh the same (C₆H₁₂O₆); table sugar gives one of each, taking up a molecule of water.
    simple, water = 180.16, 18.02
    assert simple / (2 * simple - water) == pytest.approx(0.5, abs=0.03)
    # Wikipedia, "Blood sugar level": the glycaemic index of pure fructose; glucose is 100 by definition.
    fructose_index = 19
    assert fructose_index < 100 / 2


def test_the_prose_on_insulin_held() -> None:
    f = fig(HELD)
    assert round(f.peak_mmol_l, 1) == 20.8
    assert f.peak_min == 123
    assert f.back_min is None
    assert {m.insulin_mu_l for m in run(HELD)} == {10.0}
    assert round(run(HELD)[-1].glucose_mmol_l, 1) == 12.5
    # Of 75 g, 48 leave with the urine within six hours; the tissues take hardly more than before the meal.
    assert round(f.urine_g) == 48
    assert round(run(HELD)[123].tissue_g_min / run(HELD)[0].tissue_g_min, 2) == 1.09


def test_the_prose_on_slow_food() -> None:
    f = fig(SLOW)
    assert round(f.peak_mmol_l, 1) == 6.2
    assert round(f.insulin_mu_l) == 37
    assert round(f.later_mmol_l, 1) == 5.8
    assert f.back_min == 175


def test_the_prose_on_a_weaker_and_a_stronger_answer() -> None:
    half, twice = fig(replace(PAGE, answer=0.5)), fig(replace(PAGE, answer=2.0))
    assert round(half.peak_mmol_l, 1) == 9.6
    assert round(twice.peak_mmol_l, 1) == 6.5
    # The insulin itself hardly changes: a weaker answer meets more sugar.
    assert round(half.insulin_mu_l) == 59
    assert round(twice.insulin_mu_l) == 67


def test_the_low_after_a_fast_meal() -> None:
    f = fig(Setup(100, 40, 5.0, 1.0))
    assert round(f.peak_mmol_l, 1) == 9.9
    assert round(f.low_mmol_l, 1) == 4.7
    assert f.low_min == 140


def test_the_measured_people() -> None:
    """Half an hour and two hours after the drink the model lies within one standard deviation of the 75 people; at three hours they
    stand below their start, the model does not."""
    model = run(replace(PAGE, fasting_mmol_l=4.9))
    for minute, mean, spread in ((30, 7.81, 1.37), (60, 7.64, 1.59), (120, 5.81, 0.96), (180, 4.33, 0.94)):
        assert abs(model[minute].glucose_mmol_l - mean) < spread
    assert round(model[30].glucose_mmol_l, 1) == 7.5
    assert round(model[120].glucose_mmol_l, 1) == 5.3
    assert model[180].glucose_mmol_l > 4.88


def test_a_tiny_slow_meal_never_leaves_the_neighbourhood() -> None:
    assert fig(Setup(10, 180, 5.0, 1.0)).back_min == 0


@pytest.mark.parametrize("sugar", engine.SUGAR_G)
@pytest.mark.parametrize("half", engine.HALF_MIN)
@pytest.mark.parametrize("fasting", engine.FASTING_MMOL_L)
@pytest.mark.parametrize("answer", [0.0, 0.05, 1.0, 2.0])
def test_nothing_goes_below_naught_at_the_sliders_ends(
    sugar: float, half: float, fasting: float, answer: float
) -> None:
    minutes = run(Setup(sugar, half, fasting, answer))
    assert min(m.glucose_mmol_l for m in minutes) > 3.4
    assert max(m.glucose_mmol_l for m in minutes) < 30
    assert min(m.insulin_mu_l for m in minutes) > 5
    assert max(m.insulin_mu_l for m in minutes) < 130


@pytest.mark.parametrize(
    "change",
    [
        {"sugar_g": 9.0},
        {"sugar_g": 101.0},
        {"half_min": 39.0},
        {"half_min": math.nan},
        {"fasting_mmol_l": 5.6},
        {"answer": -0.1},
    ],
)
def test_a_bad_setting_is_refused(change: dict[str, float]) -> None:
    with pytest.raises(ValueError, match="must be"):
        replace(PAGE, **change)


def test_a_millimole_a_litre_is_eighteen_milligrams_a_decilitre() -> None:
    """The unit the page's hint names for the United States and Japan (Wikipedia, "Blood sugar level"): 1 mmol/L is 18 mg/dL, and 75 g are 416 mmol, 24.5 mmol/L in 17 L."""
    mg_dl = 1 / (10 * engine.MMOL_PER_MG)
    assert mg_dl == pytest.approx(18.0, abs=0.05)
    litres = engine.ROOM_L_KG * engine.BODY_KG
    assert litres == pytest.approx(17.0)
    drink = 75_000 * engine.MMOL_PER_MG
    assert drink == pytest.approx(416, abs=0.5)
    assert drink / litres == pytest.approx(24.5, abs=0.05)
