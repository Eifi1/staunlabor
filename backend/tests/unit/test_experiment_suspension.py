"""Chain line or parabola: every figure the page's prose states, and the engine against ways of its own."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import suspension as checks
from staunlabor.domain.experiments import hanging_cable as engine
from staunlabor.domain.experiments import suspension_figures

PAGE = engine.Setup()
GATE = engine.GOLDEN_GATE


def test_the_start_is_a_bare_chain_of_2_m_hung_1_6_m_deep():
    assert (PAGE.span_m, PAGE.sag, PAGE.road, PAGE.load_kn_m) == (2.0, 0.8, 0.0, 0.01)
    f = suspension_figures(PAGE)
    assert f.sag_m == pytest.approx(1.6)
    assert f"{f.length_m:.2f}" == "4.01"
    # Halfway to the hook at 19 % of the sag where the parabola is at a quarter, and 13.7 cm under it at most.
    assert f"{100 * f.halfway:.1f}" == "18.8" and f"{100 * f.halfway:.0f}" == "19" and f.halfway == f.halfway_chain
    assert f"{100 * f.gap_m:.1f}" == "13.7" and f.gap_m == f.gap_chain_m


def test_a_bare_rope_hangs_in_the_hyperbolic_cosine():
    for span, a in ((2.0, 1.0), (2.0, 0.4), (1280.0, 1400.0)):
        s = engine.Setup(span, a * (math.cosh(span / 2 / a) - 1) / span, 0.0, 0.01)
        for x, y in engine.curve(s):
            assert y == pytest.approx(a * (math.cosh(x / a) - 1), abs=1e-7 * span)
        assert engine.figures(s).middle_kn == pytest.approx(0.01 * a, rel=1e-7)


def test_a_road_on_a_weightless_rope_makes_the_parabola_halfway_at_exactly_a_quarter():
    for sag in (0.01, 0.1125, 0.8, 1.5):
        s = replace(PAGE, sag=sag, road=1.0)
        f = engine.figures(s)
        assert f.halfway == pytest.approx(0.25, abs=1e-7) and f.gap_m < 1e-7
        assert all(y == pytest.approx(engine.parabola_m(s, x), abs=1e-7) for x, y in engine.curve(s))
        # H = q·L²/(8f), and all the weight is the road's.
        assert f.middle_kn == pytest.approx(0.01 * 4 / (8 * f.sag_m)) and f.weight_kn == pytest.approx(0.02)


def test_with_both_the_rope_hangs_between_the_two_curves():
    for sag in (0.05, 0.8, 1.5):
        ropes = [engine.figures(replace(PAGE, sag=sag, road=k / 10)) for k in range(11)]
        halfway = [f.halfway for f in ropes]
        assert halfway == sorted(halfway) and len(set(halfway)) == 11
        gaps = [f.gap_m for f in ropes]
        assert gaps == sorted(gaps, reverse=True)
    # Half the weight in the road closes less than half the gap: 7.8 of 13.7 cm are left.
    assert f"{100 * engine.figures(replace(PAGE, road=0.5)).gap_m:.1f}" == "7.8"
    assert all(engine.parabola_m(PAGE, x) >= y - 1e-9 for x, y in engine.curve(PAGE))


def test_the_pulls_balance_the_weight_of_the_rope_and_the_road():
    for s in (PAGE, replace(PAGE, road=0.6, sag=1.5), GATE):
        f = engine.figures(s)
        hanging = (1 - s.road) * s.load_kn_m * f.length_m + s.road * s.load_kn_m * s.span_m
        assert f.weight_kn == pytest.approx(hanging, rel=1e-7)
        assert f.tower_kn == pytest.approx(math.hypot(f.middle_kn, hanging / 2), rel=1e-7)
        assert f.times == f.tower_kn / f.weight_kn > 0.5


def test_the_golden_gate_cable_hangs_13_cm_under_the_parabola_a_bare_one_58():
    assert (GATE.span_m, GATE.sag * GATE.span_m) == (1280.0, 144.0)
    road, cable = GATE.road * GATE.load_kn_m, (1 - GATE.road) * GATE.load_kn_m
    # Two cables carry 330 kN of roadway a metre; each weighs 48.7 kN: the road weighs 3.4 times as much, 77 %.
    assert road == pytest.approx(330 / 2) and cable == pytest.approx(48.7)
    assert f"{road / cable:.1f}" == "3.4" and f"{100 * GATE.road:.0f}" == "77"
    f = engine.figures(GATE)
    assert f"{100 * f.gap_m:.0f}" == "13" and f"{100 * f.gap_chain_m:.0f}" == "58"
    # 305 MN in the middle, 335 at a tower; 1.2 times all that hangs there.
    assert f"{f.middle_kn / 1000:.0f} {f.tower_kn / 1000:.0f} {f.times:.1f}" == "305 335 1.2"
    # What the district's site gives as the most its middle sinks, fully loaded and at the hottest: 10.8 ft.
    assert f"{10.8 * 0.3048:.1f}" == "3.3"
    # The district's own weight for both cables with their suspenders and accessories: 22 200 t over 2332 m.
    assert f"{22_200 * 9.81 / 2332 / 2:.1f}" == "46.7"


def test_the_flatter_the_rope_the_harder_the_pull_without_end():
    times = {sag: engine.figures(replace(PAGE, sag=sag)).times for sag in (0.01, 0.02, 0.1, 0.8)}
    # At a hundredth of the span 12.5 times the weight, at two hundredths half that; deep, hardly more than half.
    assert f"{times[0.01]:.1f}" == "12.5" and times[0.01] / times[0.02] == pytest.approx(2, rel=0.003)
    assert f"{times[0.8]:.2f}" == "0.51"
    # Its weight stands on the slopes at its ends: straight, without a slope, it could carry none.
    assert times[0.01] > times[0.02] > times[0.1] > times[0.8] > 0.5


def test_the_two_curves_part_as_the_rope_sags_as_galileo_had_it():
    share = {sag: engine.gap_m(replace(PAGE, sag=sag)) / (2 * sag) for sag in (0.05, 0.1125, 0.8, 1.5)}
    assert share[0.05] < 0.001 and f"{100 * share[0.1125]:.1f}" == "0.4"
    assert f"{100 * share[0.8]:.1f}" == "8.6" and f"{100 * share[1.5]:.0f}" == "14"
    # Where a bare chain leaves its hook at 45°, a = c/asinh 1: 1.6 % of the sag.
    u = math.asinh(1)
    s = replace(PAGE, sag=(math.cosh(u) - 1) / (2 * u))
    assert f"{100 * engine.gap_m(s) / (2 * s.sag):.1f}" == "1.6" and f"{100 * s.sag:.0f}" == "23"


def test_a_chain_that_keeps_its_length_sinks_from_1_60_to_1_64_m():
    length = engine.figures(PAGE).length_m
    low, high = 0.8, 1.5
    for _ in range(40):
        middle = (low + high) / 2
        longer = engine.figures(replace(PAGE, sag=middle, road=1.0)).length_m > length
        low, high = (low, middle) if longer else (middle, high)
    assert f"{2 * low:.2f}" == "1.64"


def test_what_the_check_cases_say_in_words():
    assert [f"{c.expected():.{d}f}" for c, d in zip(checks.CASES, (2, 1, 3, 1, 1, 2), strict=True)] == [
        "2.35",
        "18.8",
        "0.250",
        "236.6",
        "305.1",
        "12.51",
    ]
    for case in checks.CASES:
        assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance), case.key
    assert f"{checks.CASES[3].measured():.1f}" == "234.7"


@pytest.mark.parametrize(
    "wrong",
    [
        {"span_m": 0.9},
        {"span_m": 2001.0},
        {"sag": 0.0},
        {"sag": 1.6},
        {"road": -0.1},
        {"road": 1.1},
        {"load_kn_m": 0.0},
        {"load_kn_m": 501.0},
        {"sag": math.nan},
    ],
)
def test_what_cannot_hang_is_refused(wrong):
    with pytest.raises(ValueError):
        replace(PAGE, **wrong)
