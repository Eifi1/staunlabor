"""Does falling sand weigh: the engine, its checks and every figure the page's prose states."""

from __future__ import annotations

import math
from dataclasses import replace
from itertools import pairwise

import pytest

from staunlabor.domain.checks.hourglass import CASES
from staunlabor.domain.experiments import hourglass_weight as engine
from staunlabor.domain.experiments.hourglass_weight import G0, LAB, TIMER, Glass, figures, moment

#: Sack and Pöschel's apparatus in the page's shape.
RIG = Glass(
    fill=engine.RIG_SAND_KG / (engine.BRONZE_KG_M3 * math.pi * engine.RIG_RADIUS_M**2 * engine.RIG_FALL_M),
    run_s=engine.RIG_SAND_KG / engine.RIG_KG_S,
)
#: The page's sliders' ends, in both glasses.
ENDS = [
    Glass(radius, height, fill, density, run)
    for radius, density in ((LAB.radius_m, 5230.0), (TIMER.radius_m, 1600.0))
    for height in (0.05, 0.3)
    for fill in (0.1, 0.8)
    for run in (1.0, 300.0)
]
GLASSES = [LAB, TIMER, RIG, *ENDS]


def grams(newtons: float) -> float:
    """What a scale that shows grams makes of a force."""
    return 1000 * newtons / G0


def midway(glass: Glass) -> engine.Moment:
    f = figures(glass)
    return moment(glass, (f.first_s + f.empty_s) / 2)


def test_the_laboratory_glass_lets_801_grams_through_in_1_16_seconds() -> None:
    f = figures(LAB)
    assert Glass() == LAB
    assert 1000 * f.sand_kg == pytest.approx(801, abs=0.5)
    assert LAB.run_s == 1.16
    # The hole is the source's, 2 cm across.
    assert 1000 * f.hole_m == pytest.approx(20.0, abs=0.05)
    assert pytest.approx(1.01, abs=0.005) == engine.HOLE_C


def test_the_first_grains_make_it_too_light_from_25_7_to_143_8_grams() -> None:
    f = figures(LAB)
    assert grams(moment(LAB, 0.0).excess_n) == pytest.approx(-25.7, abs=0.05)
    assert grams(f.dip_n) == pytest.approx(-143.8, abs=0.05)
    assert f.first_s == pytest.approx(0.17, abs=0.005)
    assert f.land_m_s == pytest.approx(2.1, abs=0.05)
    # Evenly: half the time, half of what is added.
    half = moment(LAB, f.first_s / 2).excess_n
    assert half == pytest.approx((moment(LAB, 0.0).excess_n + f.dip_n) / 2)


def test_in_full_flow_nearly_everything_cancels_and_7_9_grams_too_much_are_left() -> None:
    m = midway(LAB)
    assert (grams(m.air_n), grams(m.neck_n)) == pytest.approx((-108.4, -25.7), abs=0.05)
    assert grams(m.land_n) == pytest.approx(142.1, abs=0.05)
    assert grams(m.excess_n) == pytest.approx(7.9, abs=0.05)
    assert m.excess_n == figures(LAB).flow_n
    f = figures(LAB)
    # One per cent of the weight, as 2d/(gT²) says; twice as slow, about a quarter.
    assert f.flow_n / (f.sand_kg * G0) == pytest.approx(0.01, abs=5e-4)
    assert f.flow_n / figures(replace(LAB, run_s=2 * LAB.run_s)).flow_n == pytest.approx(4, abs=0.05)


@pytest.mark.parametrize("glass", GLASSES)
def test_the_share_of_the_weight_knows_little_but_the_depth_and_the_time(glass: Glass) -> None:
    f = figures(glass)
    share = f.flow_n / (f.sand_kg * G0)
    depth = glass.fill * glass.height_m
    assert share == pytest.approx(2 * depth / (G0 * glass.run_s**2), rel=0.1)
    # What runs does not matter; how wide the glass is matters through the speed in the hole only.
    for other, off in ((replace(glass, density=1000.0), 1e-9), (replace(glass, radius_m=0.04), 5e-3)):
        g = figures(other)
        assert g.flow_n / (g.sand_kg * G0) == pytest.approx(share, rel=off)


def test_the_last_grain_lands_0_14_s_after_the_upper_chamber_is_empty_with_128_7_grams() -> None:
    f = figures(LAB)
    assert f.over_s - f.empty_s == pytest.approx(0.14, abs=0.005)
    assert grams(f.peak_n) == pytest.approx(128.7, abs=0.05)
    assert moment(LAB, f.over_s - 1e-9).excess_n == pytest.approx(f.peak_n, rel=1e-6)
    assert moment(LAB, f.over_s).excess_n == 0


def test_the_three_minute_glass_differs_by_milligrams_and_micrograms() -> None:
    f = figures(TIMER)
    assert (TIMER.run_s, TIMER.height_m, TIMER.density) == (180.0, 0.05, engine.SAND_KG_M3)
    assert 1000 * f.sand_kg == pytest.approx(19.6, abs=0.05)
    assert 1e3 * grams(f.dip_n) == pytest.approx(-11.1, abs=0.05)
    assert 1e6 * grams(f.flow_n) == pytest.approx(3.1, abs=0.05)
    assert 1e3 * grams(f.peak_n) == pytest.approx(7.9, abs=0.05)
    # Nothing a kitchen scale that shows whole grams would see.
    assert max(abs(grams(f.dip_n)), grams(f.peak_n)) < 0.5


def test_the_experiment_in_erlangen_showed_about_the_same() -> None:
    f = figures(RIG)
    assert 1000 * f.sand_kg == pytest.approx(800)
    assert grams(engine.RIG_MEASURED_FLOW_N) == pytest.approx(9, abs=0.5)
    assert grams(engine.RIG_MEASURED_DIP_N) == pytest.approx(138, abs=0.5)
    assert grams(f.flow_n) == pytest.approx(7.9, abs=0.05)
    assert grams(f.dip_n) == pytest.approx(-143.6, abs=0.05)
    assert 1 - f.flow_n / engine.RIG_MEASURED_FLOW_N == pytest.approx(0.11, abs=0.005)


@pytest.mark.parametrize("glass", GLASSES)
def test_too_little_and_too_much_even_out_over_the_whole_run(glass: Glass) -> None:
    f = figures(glass)
    assert f.kick_ns + f.dip_ns == pytest.approx(f.flow_ns + f.peak_ns)
    assert min(f.kick_ns, f.dip_ns, f.flow_ns, f.peak_ns) > 0
    # Each part is the reading's own integral over its stage.
    for start, end, impulse in (
        (0.0, f.first_s, -f.dip_ns),
        (f.first_s, f.empty_s, f.flow_ns),
        (f.empty_s, f.over_s, f.peak_ns),
    ):
        steps = 2000
        dt = (end - start) / steps
        summed = sum(moment(glass, start + (k + 0.5) * dt).excess_n for k in range(steps)) * dt
        assert summed == pytest.approx(impulse, rel=1e-4)


@pytest.mark.parametrize("glass", GLASSES)
def test_each_stage_says_what_the_page_says_of_it(glass: Glass) -> None:
    f = figures(glass)
    assert 0 < f.first_s < f.empty_s < f.over_s
    for start, end, stage in (
        (0.0, f.first_s, "start"),
        (f.first_s, f.empty_s, "flow"),
        (f.empty_s, f.over_s, "end"),
    ):
        shots = [moment(glass, start + (end - start) * (k + 0.5) / 50) for k in range(50)]
        assert {m.stage for m in shots} == {stage}
        assert all((m.excess_n < 0) == (stage == "start") for m in shots)
        assert all(f.dip_n <= m.excess_n <= f.peak_n for m in shots)
        assert all(m.excess_n == pytest.approx(m.air_n + m.neck_n + m.land_n) for m in shots)
        # The readings grow away from naught at the start and at the end.
        if stage != "flow":
            assert all(abs(b.excess_n) > abs(a.excess_n) for a, b in pairwise(shots))
        # No bar is longer than the first grain's landing, which the drawing takes for its scale.
        assert all(m.land_n <= moment(glass, f.first_s).land_n * (1 + 1e-9) for m in shots)
        assert all(-m.air_n <= moment(glass, f.first_s).land_n for m in shots)


@pytest.mark.parametrize("glass", GLASSES)
def test_no_sand_is_lost_and_the_stream_reaches_the_lower_surface(glass: Glass) -> None:
    f = figures(glass)
    area = math.pi * glass.radius_m**2
    for k in range(200):
        m = moment(glass, f.over_s * k / 199)
        assert min(m.upper_kg, m.air_kg, m.lower_kg) >= -1e-12
        assert m.upper_kg + m.air_kg + m.lower_kg == pytest.approx(f.sand_kg)
        assert m.lower_kg == pytest.approx(glass.density * area * m.lower_m, abs=1e-9)
        assert m.upper_kg == pytest.approx(glass.density * area * m.upper_m, abs=1e-9)
        assert -1e-12 <= m.top_m <= m.foot_m + 1e-12
        assert m.foot_m <= glass.height_m - m.lower_m + 1e-12
        assert m.air_kg <= f.air_kg * (1 + 1e-9)


def test_a_wider_hole_lets_the_sand_out_faster() -> None:
    quick, slow = figures(LAB), figures(replace(LAB, run_s=60.0))
    assert quick.hole_m > slow.hole_m and quick.leave_m_s > slow.leave_m_s
    # The law with its power 5/4.
    assert quick.flow_kg_s / slow.flow_kg_s == pytest.approx((quick.hole_m / slow.hole_m) ** 2.5)


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"radius_m": 0.0}, "0.01 to 0.1"),
        ({"height_m": 1.0}, "0.03 to 0.5"),
        ({"fill": 1.0}, "0.05 to 0.9"),
        ({"density": math.nan}, "500 to 10000"),
        ({"run_s": 0.5}, "1 to 3600"),
        ({"radius_m": 0.01, "height_m": 0.5, "fill": 0.9, "run_s": 1.0}, "as wide as the chamber"),
    ],
)
def test_the_engine_refuses_what_it_does_not_model(change: dict[str, float], words: str) -> None:
    with pytest.raises(ValueError, match=words):
        replace(LAB, **change)
    with pytest.raises(ValueError, match="time runs on"):
        moment(LAB, -1.0)


def test_the_checks_hold_and_say_what_the_page_says() -> None:
    for c in CASES:
        assert c.measured() == pytest.approx(c.expected(), rel=c.tolerance), c.key
    worked = {c.key: c.expected() for c in CASES}
    assert worked["landing"] == pytest.approx(0.1709, abs=5e-5)
    assert worked["steady"] == pytest.approx(0.0766, abs=5e-5)
    assert worked["airborne"] == pytest.approx(0.118, abs=5e-4)
    assert worked["measured"] == engine.RIG_MEASURED_FLOW_N == 0.087
    assert worked["lightest"] == pytest.approx(-1.41, abs=5e-3)
    assert worked["bump"] == pytest.approx(0.0000771, abs=5e-8)
    measured = {c.key: c.measured() for c in CASES}
    assert measured["steady"] == measured["measured"] == pytest.approx(0.0777, abs=6e-5)
