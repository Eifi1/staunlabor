"""Why a river winds (``meander``): every figure the page, its checks and its
section in the docs state, and the model's behaviour behind them.

The river is stepped here as on the page, so one run of 300 years is shared by
the tests that read it.
"""

from __future__ import annotations

import functools
import math

import pytest

from staunlabor.domain.checks import meander as checks
from staunlabor.domain.experiments import river_meander as engine
from staunlabor.domain.experiments.river_meander import Figures, River, Setup, figures, growth_curve, run, start

PAGE = Setup()
#: Real rivers, in channel widths (Wikipedia, "Meander"): the meander belt "typically ranges from 15 to 18 times the
#: width of the channel"; the meander length is "10–14 times, with an average 11 times" that width.
REAL_BELT = (15, 18)
REAL_LENGTH, REAL_MEAN = (10, 14), 11


@functools.cache
def _years(setup: Setup, last: int) -> tuple[tuple[River, Figures], ...]:
    """The river after each tidied stretch, a fifth of a year, up to ``last`` years."""
    river = start(setup)
    out = [(river, figures(setup, river))]
    for _ in range(last * 5):
        river = run(setup, river, engine.TIDY_STEPS)
        out.append((river, figures(setup, river)))
    return tuple(out)


def _first(rows: tuple[tuple[River, Figures], ...], holds) -> float:
    return next(f.years for _, f in rows if holds(f))


def test_one_small_bend_becomes_meanders_and_cuts_off_its_first_loop() -> None:
    rows = _years(PAGE, 300)
    assert PAGE.size_m == PAGE.width_m / 2
    assert f"{_first(rows, lambda f: f.sinuosity >= engine.MEANDERING):.0f}" == "76"
    assert 100 < _first(rows, lambda f: f.cut_offs > 0) < 101
    assert rows[250][1].sinuosity == pytest.approx(1.07, abs=0.005)
    assert rows[500][1].sinuosity == pytest.approx(2.14, abs=0.005)


def test_a_cut_shortens_the_river_at_a_stroke() -> None:
    rows = _years(PAGE, 300)
    cut = next(i for i, (_, f) in enumerate(rows) if f.cut_offs)
    assert rows[cut][1].sinuosity < rows[cut - 1][1].sinuosity - 0.1
    x, y, _ = rows[cut][0].cut[0]
    assert math.hypot(x[-1] - x[0], y[-1] - y[0]) < engine.NECK_WIDTHS * PAGE.width_m


def test_the_belt_outgrows_a_real_rivers() -> None:
    last = _years(PAGE, 300)[-1][1]
    assert last.years == pytest.approx(300)
    assert f"{last.belt_m / PAGE.width_m:.0f}" == "31"
    assert last.belt_m / PAGE.width_m > REAL_BELT[1]
    assert last.cut_offs == 9


def test_in_a_wide_shallow_river_the_cuts_hold_the_belt() -> None:
    """So no "ever wider" of the model: 300 m by 5 m stays at 12 to 14 widths from year 100 on."""
    setup = Setup(width_m=300.0, depth_m=5.0)
    river, widths = start(setup), []
    for _ in range(3):
        river = run(setup, river, round(100 / engine.STEP_YR))
        widths.append(f"{figures(setup, river).belt_m / setup.width_m:.0f}")
    assert widths == ["14", "14", "12"]


def test_the_pages_lengths() -> None:
    f = figures(PAGE, start(PAGE))
    assert f"{f.memory_m:.0f}" == "273"
    assert f"{f.fastest_m:.0f} {f.shortest_m:.0f}" == "2248 1399"
    assert f"{f.fastest_widths:.1f}" == "11.2"
    assert REAL_LENGTH[0] < f.fastest_widths < REAL_LENGTH[1]
    assert round(f.fastest_widths) == REAL_MEAN
    assert f"{f.growth_percent:.1f} {f.drift_m_yr:.0f}" == "5.6 40"
    assert f"{f.fastest_m / f.memory_m:.2f} {f.shortest_m / f.memory_m:.2f}" == "8.24 5.13"
    assert (f.even_m, f.even_percent) == (None, None)


def test_the_eleven_widths_hang_on_the_depth_and_not_on_the_width() -> None:
    deep = Setup(depth_m=10.0)
    assert f"{figures(deep, start(deep)).fastest_widths:.1f}" == "18.7"
    wide = Setup(width_m=300.0)
    f = figures(wide, start(wide))
    assert f.fastest_m == figures(PAGE, start(PAGE)).fastest_m
    assert f.growth_percent > figures(PAGE, start(PAGE)).growth_percent


def test_the_fastest_bends_are_the_curves_top_and_the_shortest_its_naught() -> None:
    f = figures(PAGE, start(PAGE))
    near, top, far = growth_curve(PAGE, (0.99 * f.fastest_m, f.fastest_m, 1.01 * f.fastest_m))
    assert top > near and top > far
    assert growth_curve(PAGE, (f.shortest_m,))[0] == pytest.approx(0, abs=1e-9)
    # The chart's ends, 1 to 6 km, stay inside its -20 to 8 %.
    curve = growth_curve(PAGE, tuple(range(1000, 6001, 25)))
    assert min(curve) > -20 and max(curve) < 8


def test_a_wide_river_cuts_its_loops_sooner() -> None:
    def cut(width: float) -> bool:
        setup = Setup(width_m=width)
        return figures(setup, run(setup, start(setup), 1750)).cut_offs > 0

    # After 70 years.
    assert cut(300.0) and not cut(200.0)


def test_even_a_bend_of_5_m_is_enough() -> None:
    setup = Setup(size_m=5.0)
    river = run(setup, start(setup), round(140 / engine.STEP_YR))
    assert figures(setup, river).sinuosity > engine.MEANDERING


def test_a_narrow_deep_river_needs_longer_than_the_pages_years() -> None:
    """So the page says of its own river only that small bends are enough."""
    setup = Setup(width_m=100.0, depth_m=10.0)
    assert figures(setup, run(setup, start(setup), round(engine.MOST_YR / engine.STEP_YR))).sinuosity < 1.05


def _belts(bends: int, size_m: float) -> list[float]:
    """The width of the belt after 0, 5, 10, 20 and 50 years."""
    setup = Setup("even", size_m=size_m, bends=bends)
    river = start(setup)
    out = [figures(setup, river).belt_m]
    for years in (5, 5, 10, 30):
        river = run(setup, river, round(years / engine.STEP_YR))
        out.append(figures(setup, river).belt_m)
    return out


def test_even_bends_of_100_m_flatten_from_ten_on_and_nine_do_not() -> None:
    for bends in range(10, engine.MOST_BENDS + 1):
        belts = _belts(bends, 100.0)
        # Later the straightened river only trembles, by less than a metre.
        assert belts[0] > belts[1] > belts[2] > belts[3]
        assert belts[-1] < belts[0] / 10
    nine = _belts(9, 100.0)
    assert min(nine) > 0.99 * nine[0]
    assert nine[-1] > 1.05 * nine[0]


def test_slight_even_bends_fade_from_nine_on_and_five_grow_almost_fastest() -> None:
    def rate(bends: int) -> float:
        setup = Setup("even", bends=bends)
        return figures(setup, start(setup)).even_percent or 0.0

    rates = {n: rate(n) for n in range(engine.FEWEST_BENDS, engine.MOST_BENDS + 1)}
    assert [n for n, r in rates.items() if r < 0] == list(range(9, 16))
    assert max(rates, key=rates.__getitem__) == 5
    assert f"{rates[5]:.1f} {rates[12]:.1f}" == "5.5 -15.9"


def test_twelve_even_bends_fade_and_yet_the_river_winds_in_the_end() -> None:
    setup = Setup("even", size_m=100.0, bends=12)
    river = run(setup, start(setup), round(50 / engine.STEP_YR))
    assert figures(setup, river).sinuosity < 1.0001
    river = run(setup, river, round(250 / engine.STEP_YR))
    assert figures(setup, river).sinuosity > engine.MEANDERING


def test_the_mean_upstream_is_the_programs_sum() -> None:
    """The chain round the ring against meanderpy's weighted sum, taken over three rings."""
    setup = Setup("crooked")
    river = start(setup)
    gaps = engine._gaps(river.x, river.y)
    curve, _, _ = engine._bends(river, gaps)
    memory = engine.memory_m(setup)
    felt = engine._felt(curve, gaps, memory)
    n = len(curve)
    for i in (0, 57, n - 1):
        weight, back, total, whole = 1.0, 0.0, 0.0, 0.0
        for k in range(3 * n):
            share = 1 - math.exp(-gaps[(i - k) % n] / memory)
            weight = math.exp(-back / memory) * share
            total += weight * (curve[(i - k) % n] + curve[(i - k - 1) % n]) / 2
            whole += weight
            back += gaps[(i - k) % n]
        assert felt[i] == pytest.approx(total / whole, rel=1e-9)


def test_the_slight_bends_move_downstream() -> None:
    """The crest of five even bends after ten years, against the speed worked out for their length."""
    setup = Setup("even", size_m=5.0, bends=5)
    river = run(setup, start(setup), 250)
    q = 2 * math.pi * 5 / engine.VALLEY_M
    sine = sum(y * math.sin(q * x) for x, y in zip(river.x, river.y, strict=True))
    cosine = sum(y * math.cos(q * x) for x, y in zip(river.x, river.y, strict=True))
    moved = -math.atan2(cosine, sine) / q
    assert moved == pytest.approx(10 * checks._drift(engine.VALLEY_M / 5), rel=0.02)


def test_only_a_short_memory_prefers_the_smallest_kinks() -> None:
    """ "Without this lingering the smallest kinks would grow fastest": ``1.5·k·W·q²`` rises with ``q``."""
    slopes = [(engine.UPSTREAM + engine.HERE) * (2 * math.pi / wave) ** 2 for wave in (4000.0, 2000.0, 500.0)]
    assert slopes == sorted(slopes)
    assert engine.UPSTREAM + engine.HERE == 1.5


@pytest.mark.parametrize("case", checks.CASES, ids=lambda case: case.key)
def test_the_checks_hold(case) -> None:
    expected, measured = case.expected(), case.measured()
    assert abs(measured - expected) <= case.tolerance * abs(expected)


def test_the_checks_figures_in_the_prose() -> None:
    by = {case.key: case for case in checks.CASES}
    assert f"{by['sine'].expected():.3f}" == "1.216"
    assert f"{100 * (1 - by['sine'].measured() / by['sine'].expected()):.2f}" == "0.02"
    assert f"{by['grows'].expected():.0f} {by['fades'].expected():.0f}" == "29 7"
    assert f"{checks._SINE_M:.0f}" == "382"
    assert engine.VALLEY_M / 12 / engine.SPACING_M == 20
    assert pytest.approx(25) == 1 / engine.STEP_YR


def test_the_first_line_strays_by_about_the_size_asked_for() -> None:
    assert max(start(PAGE).y) == pytest.approx(100, rel=0.01)
    assert max(start(Setup("even")).y) == pytest.approx(100, rel=0.01)
    assert 60 < max(abs(y) for y in start(Setup("crooked")).y) < 150


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"start": "straight"}, "one bend, crooked or in even bends"),
        ({"size_m": 4.0}, "5 to 400 m high"),
        ({"size_m": math.nan}, "5 to 400 m high"),
        ({"bends": 2}, "3 to 15 even bends"),
        ({"bends": 5.5}, "3 to 15 even bends"),
        ({"width_m": 90.0}, "100 to 300 m wide"),
        ({"depth_m": 11.0}, "5 to 10 m deep"),
    ],
)
def test_a_river_outside_the_bounds_is_refused(change, says) -> None:
    with pytest.raises(ValueError, match=says):
        Setup(**change)


@pytest.mark.parametrize("steps", [-1, 1.5, 7501])
def test_a_run_beyond_the_pages_300_years_is_refused(steps) -> None:
    with pytest.raises(ValueError, match="whole number of steps"):
        run(PAGE, start(PAGE), steps)
