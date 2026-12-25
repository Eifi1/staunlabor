"""The line that never gets straight: every figure the page's prose states, and the engine against ways of its own."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import clothesline as checks
from staunlabor.domain.experiments import clothesline_figures
from staunlabor.domain.experiments import taut_line as engine

PAGE = engine.Line()
SLACK = engine.SLACKLINE


def test_the_page_starts_with_a_towel_of_a_kilogram_on_a_line_of_5_m_pulled_with_100_n():
    assert (PAGE.span_m, PAGE.load_kg, PAGE.tight_n, PAGE.stiff_n, PAGE.own_kg_m) == (5.0, 1.0, 100.0, 20_000.0, 0.015)
    f = clothesline_figures(PAGE)
    assert f"{100 * f.sag_m:.1f} {f.pull_n:.0f} {f.times:.1f}" == "10.7 119 11.7"
    assert f"{f.weight_n:.1f}" == "10.2" and f"{1000 * f.longer_m:.1f}" == "4.6"


def test_half_the_sag_takes_about_twice_the_pull_again_and_again():
    line, sags, pulls, tights = PAGE, [], [], []
    for _ in range(5):
        f = engine.figures(line)
        sags.append(f"{100 * f.sag_m:.1f}")
        pulls.append(f.pull_n)
        tights.append(f"{line.tight_n:.0f}")
        halved = engine.figures(replace(line, tight_n=f.halve_n))
        assert halved.sag_m == pytest.approx(f.sag_m / 2, rel=1e-9)
        assert halved.pull_n / f.pull_n == pytest.approx(2, rel=0.002)
        line = replace(line, tight_n=f.halve_n)
    assert sags == ["10.7", "5.4", "2.7", "1.3", "0.7"]
    assert tights == ["100", "232", "473", "947", "1895"]
    # The weight of nearly 200 kg.
    assert f"{pulls[-1]:.0f}" == "1895" and f"{pulls[-1] / engine.G0:.0f}" == "193"


def test_at_2_5_cm_of_sag_on_5_m_the_line_pulls_fifty_times_the_weight():
    assert f"{engine.pull_n(1.0, 5.0, 0.025):.1f}" == "50.0"
    f = engine.figures(engine.tightened(PAGE, 0.025))
    assert f.sag_m == pytest.approx(0.025, rel=1e-9) and f"{f.pull_n:.0f}" == "509"
    # The rule of the page's second formula: weight times span through four times the sag.
    assert engine.pull_n(1.0, 5.0, 0.025) == pytest.approx(5.0 / (4 * 0.025), rel=1e-4)


def test_the_three_triangles():
    assert [f"{engine.pull_n(1.0, 5.0, sag):.1f}" for sag in (1.0, 0.5, 0.25)] == ["1.3", "2.5", "5.0"]


def test_there_is_no_pull_for_a_straight_line():
    with pytest.raises(ValueError, match="can carry nothing"):
        engine.pull_n(10.0, 5.0, 0.0)
    assert engine.pull_n(10.0, 5.0, 1e-9) > 1e10
    # Not even the bare line is straight, at the start's pull or at the slider's end.
    bare = engine.figures(replace(PAGE, load_kg=0.0))
    assert f"{1000 * bare.sag_m:.1f}" == "4.6" and bare.sag_m > 0
    hard = engine.figures(replace(PAGE, load_kg=0.0, tight_n=2000.0))
    assert f"{1000 * hard.sag_m:.2f}" == "0.23"


def test_the_weight_is_carried_whatever_is_set():
    for line in (PAGE, SLACK, replace(PAGE, load_kg=0.0), replace(PAGE, tight_n=0.0, load_kg=10.0, stiff_n=5000.0)):
        f = engine.figures(line)
        upward = 2 * f.pull_n * math.sin(math.radians(f.angle_deg))
        assert upward == pytest.approx(f.weight_n, rel=1e-9)
        length = 2 * math.hypot(line.span_m / 2, f.sag_m)
        assert f.longer_m == pytest.approx(length - line.span_m, rel=1e-6)
        unstretched = line.span_m / (1 + line.tight_n / line.stiff_n)
        assert f.pull_n == pytest.approx(line.stiff_n * (length / unstretched - 1), rel=1e-9)


def test_half_the_line_counted_in_the_middle_gives_a_flat_bare_lines_sag():
    # By the moments about a post, s = μ·g·L²/(8T), whichever way the weight lies.
    for line in (replace(PAGE, load_kg=0.0), replace(SLACK, load_kg=0.0)):
        f = engine.figures(line)
        assert f.sag_m == pytest.approx(line.own_kg_m * engine.G0 * line.span_m**2 / (8 * f.pull_n), rel=1e-5)


def test_a_line_without_a_pull_of_its_own_sags_by_the_cube_root_of_the_weight():
    loose = replace(PAGE, tight_n=0.0)
    one, eight = (engine.figures(replace(loose, load_kg=m)) for m in (1.0, 8.0))
    assert f"{100 * one.sag_m:.0f} {100 * eight.sag_m:.0f}" == "20 40"
    f = engine.rest_sag_m(8.0, 5.0, 0.0, 20_000.0) / engine.rest_sag_m(1.0, 5.0, 0.0, 20_000.0)
    assert f == pytest.approx(2, rel=0.002)


def test_drangers_steel_cable_comes_out_as_in_his_table():
    """Example 1, table 1: 30 ft, 3 ft slack before the fall, AE = 1004 kips; at 7.15 kips it carries 3.261 and sags 3.514 ft."""
    slack = math.hypot(30.0, 2 * 3.0)
    sag = engine.rest_sag_m(3.261, 30.0, 1004.0 * (30.0 / slack - 1), 1004.0)
    assert f"{sag:.2f}" == "3.51" and sag == pytest.approx(3.514, rel=3e-4)
    assert f"{engine.pull_n(3.261, 30.0, sag):.2f}" == "7.15"


def test_the_slackline_pulls_with_4_6_times_the_weight():
    assert (SLACK.span_m, SLACK.load_kg, SLACK.tight_n, SLACK.stiff_n) == (10.0, 80.0, 3000.0, 100_000.0)
    f = engine.figures(SLACK)
    assert f"{100 * f.sag_m:.0f} {f.pull_n / 1000:.1f} {f.times:.1f}" == "55 3.6 4.6"
    # The source's rule for a line of 8 m pulled with 6 kN: standing on it adds at most 1 kN.
    eight = engine.figures(replace(SLACK, span_m=8.0, tight_n=6000.0))
    assert 0 < eight.pull_n - 6000 < 1000 and f"{eight.pull_n - 6000:.0f}" == "213"


def test_pushing_sideways_at_5_degrees_pulls_with_5_7_times_the_force():
    assert f"{engine.pull_n(1.0, 2.0, math.tan(math.radians(5.0))):.1f}" == "5.7"


def test_what_the_stiffnesses_stand_for():
    # Solid polypropylene (1.68 GPa, Wikipedia's "Young's modulus"): nearly 4 mm thick. Steel (200 GPa): 1 mm².
    assert f"{2000 * math.sqrt(PAGE.stiff_n / (math.pi * 1.68e9)):.1f}" == "3.9"
    assert 200e9 * 1e-6 == 100 * 2000
    steel = engine.figures(replace(PAGE, stiff_n=200_000.0))
    assert f"{100 * steel.sag_m:.1f} {steel.pull_n:.0f}" == "7.1 180"


def test_every_setting_the_sliders_reach_has_a_line_at_rest():
    ends = [(s, m, t, k, 0.015) for s in (3, 12) for m in (0, 10) for t in (0, 2000) for k in (5000, 200_000)]
    ends += [(s, m, t, k, 0.05) for s in (8, 30) for m in (0, 100) for t in (0, 10_000) for k in (20_000, 500_000)]
    for end in ends:
        f = engine.figures(engine.Line(*map(float, end)))
        # The drawing's room: never deeper than a fifth of the span.
        assert 0 < f.sag_m < 0.2 * end[0] and f.halve_n > end[2]


def test_what_the_check_cases_say_in_words():
    spelt = [f"{c.expected():.{d}f}" for c, d in zip(checks.CASES, (0, 1, 1, 0, 3, 5), strict=True)]
    assert spelt == ["3900", "11.5", "50.0", "2", "0.107", "0.00460"]
    for case in checks.CASES:
        assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance), case.key
    assert f"{checks.CASES[0].measured():.0f} {70 * 9.80 / (2 * math.sin(math.radians(5))):.0f}" == "3952 3935"
    assert f"{checks.CASES[1].measured():.2f} {checks.CASES[3].measured():.3f}" == "11.46 2.009"


@pytest.mark.parametrize(
    "wrong",
    [
        {"span_m": 0.9},
        {"span_m": 51.0},
        {"span_m": math.nan},
        {"load_kg": -0.1},
        {"load_kg": 201.0},
        {"tight_n": -1.0},
        {"tight_n": 20_001.0},
        {"stiff_n": 999.0},
        {"stiff_n": 1_000_001.0},
        {"own_kg_m": 0.0},
        {"own_kg_m": 1.1},
    ],
)
def test_what_is_no_line_is_refused(wrong):
    with pytest.raises(ValueError):
        replace(PAGE, **wrong)


def test_a_line_too_soft_for_its_load_is_refused():
    with pytest.raises(ValueError, match="so soft"):
        engine.figures(replace(PAGE, load_kg=200.0, tight_n=0.0, stiff_n=1000.0))
