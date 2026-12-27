"""Honey that coils itself up (``honeycoil``): how the falling thread thins, how fast it lands, how often a second it is laid round, and
by what; held against the sources' formulas and measurements.

Every figure the page and its cards state is asserted here, with the engine's refusals and the check cases' words.
"""

from __future__ import annotations

import json
import math
from itertools import pairwise, product
from pathlib import Path

import pytest

from staunlabor.domain.checks import honeycoil as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import honeycoil_curve, honeycoil_figures, honeycoil_hanging
from staunlabor.domain.experiments import liquid_rope as engine

pytestmark = pytest.mark.unit

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/honeycoil"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
#: The thesis's honey (section 2.5): 350 cm²/s from 7 cm, 0.08 mL/s, 16 radians a second.
MEASURED_HONEY_S = 16 / (2 * math.pi)
#: What the thesis's own equation 2.12 gives for it, radians a second.
THESIS_HONEY = 15.8
#: Circles of the thesis's figure 2.6b read by eye, silicone oil of 300 cm²/s, 0.094 mL/s, 5 mm: the height, cm, and radians a second.
#: The first are in the model's restless range, the others above it.
RESTLESS = (
    (5.0, 13.6),
    (6.25, 15.0),
    (6.75, 15.2),
    (7.3, 27.0),
    (8.0, 31.5),
    (9.0, 38.0),
    (9.4, 46.0),
    (9.6, 50.0),
    (9.9, 50.0),
)
FAST = (
    (10.2, 57),
    (11.0, 73),
    (12.7, 100),
    (13.9, 147),
    (14.4, 146),
    (16.0, 178),
    (18.5, 285),
    (20.6, 396),
    (23.4, 545),
)
#: And of figure 2.6a, 1000 cm²/s, 0.0038 mL/s, 0.68 mm.
SLOW = (
    (0.3, 10),
    (0.35, 9.4),
    (0.37, 8.8),
    (0.48, 6.9),
    (0.63, 5.66),
    (0.77, 5.02),
    (0.89, 5.66),
    (1.03, 5.02),
    (1.5, 5.66),
    (1.9, 5.66),
)


def _setup(**changed) -> engine.Setup:
    return engine.Setup(**changed)


def _turns(**changed) -> float:
    turns = honeycoil_figures(_setup(**changed)).turns_s
    assert turns is not None
    return turns


def test_the_page_starts_with_a_honey_that_coils():
    shown = honeycoil_figures(_setup())
    assert shown.kind == "inertia"
    assert shown.start_cm_s == pytest.approx(0.159, abs=5e-4)
    assert shown.landing_cm_s == pytest.approx(28.9, abs=0.05)
    assert shown.hanging_mm == pytest.approx(0.59, abs=5e-3)
    assert shown.thread_mm == pytest.approx(0.71, abs=5e-3)
    assert shown.coil_mm == pytest.approx(5.2, abs=0.05)
    assert shown.turns_s == pytest.approx(12.2, abs=0.05)


@pytest.mark.parametrize(
    ("height", "speed", "thread", "coil", "turns"),
    [(3, 2.4, 2.45, 6.0, 0.9), (6, 8.2, 1.34, 6.0, 3.0), (12, 28.9, 0.71, 5.2, 12.2), (24, 92.4, 0.40, 3.1, 66.9)],
)
def test_the_table_of_four_heights(height, speed, thread, coil, turns):
    shown = honeycoil_figures(_setup(height_cm=float(height)))
    assert (round(shown.landing_cm_s, 1), round(shown.thread_mm, 2)) == (speed, thread)
    assert (round(shown.coil_mm or 0, 1), round(shown.turns_s or 0, 1)) == (coil, turns)


def test_from_twice_the_height_it_lands_three_times_as_fast_and_turns_five_and_a_half_times_as_often():
    low, high = honeycoil_figures(_setup()), honeycoil_figures(_setup(height_cm=24.0))
    assert high.landing_cm_s / low.landing_cm_s == pytest.approx(3.2, abs=0.05)
    assert (high.turns_s or 0) / (low.turns_s or 1) == pytest.approx(5.5, abs=0.05)
    assert (high.coil_mm or 0) < (low.coil_mm or 0)


def test_the_circle_lays_down_as_much_thread_as_arrives():
    for height in (1.5, 3.0, 7.0, 12.0, 30.0):
        s = _setup(height_cm=height)
        shown = honeycoil_figures(s)
        laid = math.pi * (shown.coil_mm or 0) / 10 * (shown.turns_s or 0)
        assert laid == pytest.approx(s.flow_ml_s / (math.pi * (shown.thread_mm / 20) ** 2), rel=1e-9)


def test_the_thread_thins_all_the_way_down_and_passes_the_same_honey_everywhere():
    s = _setup()
    shown = honeycoil_figures(s)
    thread = honeycoil_hanging(s, shown.landing_cm_s)
    assert thread[0] == (0.0, pytest.approx(shown.hanging_mm))
    assert thread[-1] == (pytest.approx(s.height_cm, rel=1e-9), pytest.approx(s.opening_mm, rel=1e-9))
    assert all(below[0] < above[0] and below[1] < above[1] for below, above in pairwise(thread))
    assert shown.thread_mm == pytest.approx(1.2 * shown.hanging_mm)


def test_the_step_is_fine_enough(monkeypatch):
    setups = [_setup(), _setup(viscosity_cm2_s=5.0, height_cm=30.0), _setup(viscosity_cm2_s=2000.0, height_cm=1.0)]
    coarse = [honeycoil_figures(s).landing_cm_s for s in setups]
    monkeypatch.setattr(engine, "STEP", engine.STEP / 4)
    fine = [honeycoil_figures(s).landing_cm_s for s in setups]
    assert coarse == pytest.approx(fine, rel=1e-6)


def test_the_thread_obeys_the_page_s_equation():
    """``v·v' = g + 3ν·v·(v'/v)'`` by differences along the climbed thread, ``'`` counted downwards."""
    s = _setup()
    path = engine._climb(s, honeycoil_figures(s).landing_cm_s)
    for (u0, s0, z0), (u1, s1, z1) in list(pairwise(path))[:-1]:
        speed, slope = math.exp((u0 + u1) / 2), (s0 + s1) / 2
        assert (u0 - u1) / (z1 - z0) == pytest.approx(slope, rel=0.01, abs=1e-3)
        bends = (s0 - s1) / (z1 - z0)
        assert bends == pytest.approx((speed**2 * slope - 981) / (3 * 350 * speed), rel=0.02, abs=2e-3)


def test_the_three_rates_join_by_the_page_s_equation():
    s = _setup()
    shown = honeycoil_figures(s)
    a, q, nu, h = shown.thread_mm / 20, 0.08, 350.0, 12.0
    push = 1.36 * q / (h * a**2)
    weight = 0.43 * (981 * q**3 / (nu * a**8)) ** 0.25
    inertia = 0.18 * (q**4 / (nu * a**10)) ** (1 / 3)
    omega = 2 * math.pi * (shown.turns_s or 0)
    assert omega**4 == pytest.approx(push**4 + weight**4 + inertia**3 * omega, rel=1e-9)
    assert (engine.PUSH, engine.WEIGHT, engine.INERTIA, engine.THICKER) == (1.36, 0.43, 0.18, 1.2)


def test_the_thick_honey_turns_faster_from_every_greater_height():
    rows = honeycoil_curve(_setup())
    assert len(rows) == 60
    assert rows[0][0] == pytest.approx(0.3)
    assert rows[-1][0] == pytest.approx(30.0)
    turns = [value for _, value, _ in rows if value is not None]
    assert all(low < high for low, high in pairwise(turns))
    heights = {kind: [h for h, _, k in rows if k == kind] for kind in ("none", "hop")}
    assert max(heights["none"]) == pytest.approx(1.1, abs=0.05)
    assert (min(heights["hop"]), max(heights["hop"])) == (pytest.approx(4.8, abs=0.1), pytest.approx(10.9, abs=0.1))


def test_the_curve_and_the_figures_agree():
    for height, turns, kind in honeycoil_curve(_setup(viscosity_cm2_s=60.0))[::7]:
        shown = honeycoil_figures(_setup(viscosity_cm2_s=60.0, height_cm=min(30.0, max(0.3, height))))
        assert shown.kind == kind
        assert shown.turns_s == (None if turns is None else pytest.approx(turns, rel=1e-6))


def test_below_about_a_centimetre_neither_honey_coils():
    for nu in (350.0, 60.0):
        assert honeycoil_figures(_setup(viscosity_cm2_s=nu, height_cm=0.8)).kind == "none"
        assert honeycoil_figures(_setup(viscosity_cm2_s=nu, height_cm=1.2)).kind != "none"


@pytest.mark.parametrize(
    ("changed", "kind"),
    [
        ({"height_cm": 1.0}, "none"),
        ({"height_cm": 1.2}, "push"),
        ({"height_cm": 3.0}, "weight"),
        ({"height_cm": 7.0}, "hop"),
        ({"height_cm": 24.0}, "inertia"),
    ],
)
def test_every_kind_of_coiling_can_be_set(changed, kind):
    shown = honeycoil_figures(_setup(**changed))
    assert shown.kind == kind
    assert (shown.turns_s is None) == (shown.coil_mm is None) == (kind == "none")


def test_the_measured_honey_is_slower_than_the_model_in_the_restless_range():
    shown = honeycoil_figures(_setup(height_cm=7.0))
    assert shown.kind == "hop"
    assert round(shown.turns_s or 0, 1) == 4.0
    assert round(MEASURED_HONEY_S, 1) == round(THESIS_HONEY / (2 * math.pi), 1) == 2.5
    # The table's second row lies there, too.
    assert honeycoil_figures(_setup(height_cm=6.0)).kind == "hop"


def _against(oil: tuple[float, float, float], points) -> list[tuple[str, float]]:
    """The kind of coiling, and the model's rate over the measured one, at each point."""
    shown = [honeycoil_figures(engine.Setup(*oil, height)) for height, _ in points]
    return [(s.kind, 2 * math.pi * (s.turns_s or 0) / rate) for s, (_, rate) in zip(shown, points, strict=True)]


def test_in_the_restless_range_the_model_turns_1_2_to_2_times_as_fast_as_the_oil():
    found = _against((300.0, 0.094, 5.0), RESTLESS)
    assert {kind for kind, _ in found} == {"hop"}
    ratios = [ratio for _, ratio in found]
    assert (f"{min(ratios):.1f}", f"{max(ratios):.1f}") == ("1.2", "2.0")


def test_outside_it_all_but_one_of_the_measured_points_are_met_to_a_little_over_10_percent():
    found = _against((300.0, 0.094, 5.0), FAST) + _against((1000.0, 0.0038, 0.68), SLOW)
    assert "hop" not in {kind for kind, _ in found}
    misses = sorted(abs(ratio - 1) for _, ratio in found)
    assert misses[-2] < 0.125 and misses[-1] == pytest.approx(0.21, abs=0.01)


def test_very_thick_liquid_from_under_a_centimetre_turns_more_slowly_when_raised():
    oil = {"viscosity_cm2_s": 1000.0, "flow_ml_s": 0.0038, "opening_mm": 0.68}
    low, high = (honeycoil_figures(_setup(height_cm=h, **oil)) for h in (0.4, 0.8))
    assert low.kind == "push"
    assert (f"{low.turns_s:.1f}", f"{high.turns_s:.1f}") == ("1.3", "0.8")


def test_runny_honey_in_a_large_flow_stops_coiling_from_high_up_though_its_thread_is_thinnest_there():
    """No coil at either end: the status speaks of the circle's width, not of a thick thread."""
    low, middle, high = (honeycoil_figures(engine.Setup(5.0, 2.0, 8.0, h)) for h in (1.0, 12.0, 30.0))
    assert (low.kind, middle.kind, high.kind) == ("none", "inertia", "none")
    assert high.thread_mm < middle.thread_mm < low.thread_mm


def test_runny_honey_turns_faster_than_thick():
    assert _turns(viscosity_cm2_s=60.0) == pytest.approx(126, abs=0.5)
    assert _turns(viscosity_cm2_s=60.0) > 10 * _turns()


def test_every_corner_of_the_sliders_gives_figures():
    ends = (engine.VISCOSITY_CM2_S, engine.FLOW_ML_S, engine.OPENING_MM, engine.HEIGHT_CM)
    for corner in product(*ends):
        shown = honeycoil_figures(engine.Setup(*corner))
        assert shown.start_cm_s < shown.landing_cm_s < math.sqrt(shown.start_cm_s**2 + 2 * 981 * corner[3])
        assert shown.coil_mm is None or shown.coil_mm > shown.thread_mm


@pytest.mark.parametrize(
    ("changed", "message"),
    [
        ({"viscosity_cm2_s": 4.0}, "5 to 2000"),
        ({"viscosity_cm2_s": math.nan}, "5 to 2000"),
        ({"flow_ml_s": 2.1}, "0.002 to 2 mL"),
        ({"opening_mm": 0.4}, "0.5 to 50 mm"),
        ({"height_cm": 31.0}, "0.3 to 30 cm"),
    ],
)
def test_what_cannot_be_set_is_refused(changed, message):
    with pytest.raises(ValueError, match=message):
        _setup(**changed)


def test_the_checks_hold():
    found = {case.key: case for case in results("honeycoil")}
    assert list(found) == ["photo", "slow", "middle", "fast", "stretch", "fall"]
    assert all(case.deviation <= own.tolerance for case, own in zip(found.values(), checks.CASES, strict=True))
    expected = [1.52, 1.098, 23.40, 63.03, 0.40753, 242.61]
    assert [case.expected for case in found.values()] == pytest.approx(expected, rel=1e-3)
    # The page: three measured rates met to 10 %.
    assert all(found[key].deviation <= 0.1 for key in ("slow", "middle", "fast"))


def test_a_coil_without_a_circle_is_no_case():
    with pytest.raises(ValueError, match="without a coil"):
        checks._turns(350.0, 0.08, 8.0, 0.5)


@pytest.mark.parametrize("code", CODES)
def test_the_words_state_these_figures(code):
    words = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8"))
    text = json.dumps(words, ensure_ascii=False)
    point = "." if code in ("de-CH", "en", "zh") else ","
    for figure in ("3.2", "5.5", "4.0", "2.5", "1.2", "1.36", "0.43", "1.3", "0.0038", "0.093", "0.48", "13.9", "20.6"):
        assert figure.replace(".", point) in text, figure
