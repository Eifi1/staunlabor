"""Raw or boiled (``eggspin``): every figure the page, its checks and its catalogue text state.

The liquid's part is worked out here a second way, by the steps against the closed sum and by the roots; the
measured points are those of Bertho and others' figure 13, and what the page says of their fit and of
their own numbers stands here with the paper's words beside it.
"""

from __future__ import annotations

import math
from dataclasses import replace
from itertools import pairwise

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import egg_spin as engine
from staunlabor.domain.experiments import eggspin_figures

pytestmark = pytest.mark.unit

PAGE = engine.Egg()


def _percent(egg: engine.Egg, digits: int = 0) -> str:
    return f"{100 * eggspin_figures(egg).back:.{digits}f}"


def test_the_page_s_egg_is_the_paper_s_turned_for_three_seconds_and_held_for_a_fifth():
    assert (PAGE.before_s, PAGE.hold_s, PAGE.viscosity_pa_s, PAGE.radius_m) == (3.0, 0.2, 0.032, 0.025)
    assert engine.SPEED_RAD_S == 8.0 and engine.DENSITY_KG_M3 == 1037.0


def test_the_longer_it_is_held_the_less_comes_back():
    held = {0.2: "43", 0.5: "28", 1.0: "15", 2.0: "5"}
    assert {s: _percent(replace(PAGE, hold_s=s)) for s in held} == held
    backs = [eggspin_figures(replace(PAGE, hold_s=0.02 + k * 0.02)).back for k in range(100)]
    assert all(a > b for a, b in pairwise(backs))


def test_turned_for_a_tenth_of_a_second_it_gives_back_7_percent():
    assert _percent(replace(PAGE, before_s=0.1)) == "7"
    assert f"{100 * eggspin_figures(replace(PAGE, before_s=1.0)).spun:.0f}" == "81"


def test_between_thin_and_stiff_lies_a_best_thickness():
    assert _percent(replace(PAGE, viscosity_pa_s=0.1)) == "25"
    assert _percent(replace(PAGE, viscosity_pa_s=1.0), 1) == "0.1"
    assert _percent(replace(PAGE, viscosity_pa_s=0.02)) == "46"
    tried = [0.01 + k * 0.0005 for k in range(200)]
    best = max(tried, key=lambda v: eggspin_figures(replace(PAGE, viscosity_pa_s=v)).back)
    assert 0.015 <= best < 0.025 and _percent(replace(PAGE, viscosity_pa_s=best)) == "46"
    # As stiff as the slider goes, a raw egg is a boiled one.
    assert eggspin_figures(replace(PAGE, viscosity_pa_s=10.0)).back < 1e-12


def test_the_momentum_fades_to_37_percent_a_second_and_four_times_as_slowly_at_twice_the_radius():
    f = eggspin_figures(PAGE)
    assert f"{f.fade_s:.2f}" == "1.00" and f"{100 / math.e:.0f}" == "37"
    # After two seconds only the slowest part is left; from then on every second takes it to 37 %.
    late = [engine._left(engine._pace(PAGE) * s) for s in (2.0, 2.0 + f.fade_s)]
    assert late[1] / late[0] == pytest.approx(1 / math.e, rel=0.01)
    assert eggspin_figures(replace(PAGE, radius_m=0.05)).fade_s == pytest.approx(4 * f.fade_s, rel=1e-12)


def test_the_shell_takes_16_percent_and_the_energy_falls_further_than_the_speed():
    f = eggspin_figures(PAGE)
    assert engine.SHELL_PART == 0.105
    assert f"{100 * (1 - f.back / f.kept):.0f}" == "16"
    assert f"{engine.SHELL_RATIO:.3f}" == "0.196"
    assert (f"{1000 * f.full_j:.2f}", f"{1000 * f.end_j:.2f}") == ("0.54", "0.12")
    assert f.end_j / f.full_j < f.back
    # What was never taken up before the stop is the smaller part of what is missing.
    assert 1 - f.spun < 0.03


def test_the_thickness_is_the_one_that_fits_the_paper_s_points():
    def off(v: float) -> float:
        return sum((eggspin_figures(engine.Egg(30.0, s, v)).back - y) ** 2 for s, y in engine.MEASURED)

    best = min((k * 0.0005 for k in range(20, 200)), key=off)
    assert best == pytest.approx(engine.VISCOSITY_PA_S, abs=0.001)
    assert len(engine.MEASURED) == 14
    assert min(s for s, _ in engine.MEASURED) == 0.1 and max(s for s, _ in engine.MEASURED) == 0.517
    mean = sum(abs(eggspin_figures(engine.Egg(30.0, s)).back - y) for s, y in engine.MEASURED) / 14
    assert 0.03 < mean < 0.045
    # "For a stopping time around 160 ms, the releasing speed of the egg is about half": the model's 48 %.
    assert _percent(engine.Egg(30.0, 0.16)) == "48"


def test_with_the_paper_s_own_thickness_the_model_brakes_far_too_fast():
    assert _percent(engine.Egg(30.0, 0.16, 0.23)) == "14"

    # The paper's rule (6) with nu = 2.2e-4 m²/s, which does give the half.
    def rule(t: float) -> float:
        return (1 - math.sqrt(2.2e-4 * t) / 0.025) ** 2.5

    assert rule(0.16) == pytest.approx(0.5, abs=0.02)
    # Its rheometer's law, 2.1·rate^(0.31 - 1), at the rates of 11 to 35 per second it names: 0.17 to 0.38 Pa·s.
    thick, thin = (2.1 * rate ** (0.31 - 1) for rate in (11, 35))
    assert thick == pytest.approx(0.38, rel=0.07) and thin == pytest.approx(0.17, rel=0.07)


def test_the_short_formula_and_the_sum_meet_and_both_start_from_the_whole():
    assert engine._left(0.0) == 1.0
    below, above = engine._left(0.005 * (1 - 1e-9)), engine._left(0.005)
    assert below == pytest.approx(above, abs=2e-7)
    # The derivation: the roots solve tan x = x, and all the parts together are one.
    assert all(abs(math.tan(x) - x) < 1e-6 * x * x for x in engine._ROOTS)
    many = [(n + 0.5) * math.pi - 1 / ((n + 0.5) * math.pi) for n in range(41, 200_000)]
    assert sum(10 / x**2 for x in engine._ROOTS) + sum(10 / x**2 for x in many) == pytest.approx(1.0, abs=1e-5)


@pytest.mark.parametrize(
    "change",
    [
        {},
        {"before_s": 0.1, "hold_s": 0.02},
        {"before_s": 30.0, "hold_s": 2.0},
        {"viscosity_pa_s": 0.23},
        {"viscosity_pa_s": 0.01, "radius_m": 0.08},
        {"viscosity_pa_s": 10.0, "radius_m": 0.01},
    ],
)
def test_the_steps_come_to_what_the_sum_says(change: dict[str, float]):
    egg = replace(PAGE, **change)
    f, run = eggspin_figures(egg), engine.spin(egg)
    parts = engine.STEPS + 1
    stop, let_go = run[parts - 1], run[2 * parts - 1]
    assert stop.t_s == 0.0 and let_go.t_s == pytest.approx(egg.hold_s)
    assert stop.liquid == pytest.approx(f.spun, abs=0.003)
    assert let_go.liquid == pytest.approx(f.kept, abs=0.003)
    # Nothing outside acts any more: liquid and shell keep together what the liquid had.
    last = run[-1]
    whole = last.liquid + engine.SHELL_RATIO * last.shell
    assert whole == pytest.approx(let_go.liquid, abs=1e-9)
    assert all(-1e-3 < m.shell < 1.001 for m in run)


def test_let_go_the_page_s_raw_egg_soon_turns_as_its_liquid_does():
    run = engine.spin(PAGE)
    assert run[-1].t_s == PAGE.hold_s + engine.FREE_S
    assert run[-1].shell == pytest.approx(eggspin_figures(PAGE).back, abs=0.002)
    assert run[-1].shell == pytest.approx(run[-1].liquid, abs=0.002)
    assert all(m.shell == 0.0 for m in run[engine.STEPS + 1 : 2 * (engine.STEPS + 1)])
    # While it is held, the liquid turns on, the more the further in.
    run = engine.spin(replace(PAGE, before_s=30.0))
    stop, let_go = run[engine.STEPS], run[2 * engine.STEPS + 1]
    turned = [b - a for a, b in zip(stop.rings_rad, let_go.rings_rad, strict=True)]
    assert all(a > b > 0 for a, b in pairwise(turned))
    assert let_go.shell_rad == stop.shell_rad == pytest.approx(240.0)


@pytest.mark.parametrize(
    ("change", "said"),
    [
        ({"before_s": 0.05}, "the turning before is 0.1 to 30"),
        ({"hold_s": 0.0}, "the hold is 0.02 to 2"),
        ({"viscosity_pa_s": math.nan}, "the viscosity is 0.01 to 10"),
        ({"radius_m": 0.1}, "the radius is 0.01 to 0.08"),
    ],
)
def test_it_refuses_what_no_slider_sets(change: dict[str, float], said: str):
    with pytest.raises(ValueError, match=said):
        engine.Egg(**change)


def test_the_checks_hold_and_come_to_their_words():
    found = {r.key: r for r in results("eggspin")}
    assert list(found) == ["half", "layer", "energy", "spun", "back", "fade"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert f"{found['layer'].measured:.3f}" == "0.188"
    assert f"{found['energy'].measured:.6f}" == "0.000543"
    assert f"{found['spun'].measured:.3f}" == "0.808"
    assert f"{found['back'].measured:.2f}" == "1.22"
    assert f"{found['fade'].measured:.2f}" == "1.00"
    left = {s: engine._left(engine._pace(PAGE) * s) for s in (1, 4)}
    assert (f"{left[1]:.4f}", f"{left[4]:.4f}") == ("0.1918", "0.0092")
