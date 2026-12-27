"""The butterfly's wing (the page ``butterflyeffect``): the figures its texts state, Lorenz's own table, both airs from every start the
page can set, the page's words about its own reckoning, the refusals and the check cases."""

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import butterflyeffect as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import lorenz_attractor as engine
from staunlabor.domain.experiments.lorenz_attractor import Setup, climate, figures, growth_rate, pair, precision
from tests.unit import ode

PAGE = Setup()


def _at(setup: Setup) -> engine.WingFigures:
    return figures(setup, pair(setup))


def test_the_page_starts_with_two_weathers_a_thousandth_apart() -> None:
    shown = _at(PAGE)
    assert (PAGE.air, PAGE.digit, PAGE.weather, PAGE.t) == ("wild", 3, 5, 0)
    assert shown.gap == pytest.approx(0.001)
    assert (shown.heat, shown.reversals, shown.twin_reversals) == (28, 0, 0)
    assert round(shown.limit_heat, 1) == 24.7
    assert shown.parted == 8.64


@pytest.mark.parametrize(
    ("step", "printed"),
    [(20, (30, 66, 7)), (45, (174, None, 483)), (100, (-94, -93, 283)), (160, (None, None, 281))],
)
def test_the_first_weather_is_the_one_lorenz_printed_in_1963(step: int, printed: tuple[int | None, ...]) -> None:
    # Ten times the value, cut off at the point. His rule was a simpler one, so some figures differ by one in the last place or two.
    state = pair(Setup(weather=0)).first[step]
    for ours, his in zip(state, printed, strict=True):
        if his is not None:
            assert math.trunc(10 * ours) == his


def test_in_the_restless_air_every_pair_the_page_can_set_parts_before_the_end() -> None:
    for weather in range(0, 100, 7):
        for digit in (1, 3, 6, 9, 12):
            assert pair(Setup(weather=weather, digit=digit)).parted is not None
    # The slowest of all: Lorenz's own start, which turns about one wing for sixteen units first.
    assert pair(Setup(weather=0, digit=12)).parted == 45.99


def test_in_the_calm_air_every_pair_ends_in_one_place_and_never_parts() -> None:
    for weather in range(100):
        for digit in (1, 2, 5) if weather % 9 == 0 else (1,):
            seen = pair(Setup(air="calm", weather=weather, digit=digit))
            last = figures(Setup(air="calm", weather=weather, digit=digit, t=50), seen)
            assert seen.parted is None
            assert last.gap < 0.02 * 10**-digit
            assert abs(last.x) == pytest.approx(math.sqrt(32), abs=1e-6)
    assert _at(Setup(air="calm")).middle == pytest.approx(math.sqrt(32))


def test_each_digit_puts_the_parting_off_by_some_two_and_a_half_units() -> None:
    rows = precision()
    assert [row.digit for row in rows] == list(range(1, 13))
    assert round((rows[-1].mean - rows[0].mean) / 11, 1) == 2.5
    assert round(math.log(10) / growth_rate(), 1) == 2.5
    # A thousandth and a thousand-millionth of it: 10 and 32, a little over three times.
    assert (round(rows[2].mean), round(rows[11].mean)) == (10, 32)
    assert round(rows[11].mean / rows[2].mean, 1) == 3.2
    # One weather is not the other: at a thousandth from 8 to 15.
    assert (round(rows[2].least), round(rows[2].most)) == (8, 15)
    assert all(later.mean > row.mean for row, later in itertools.pairwise(rows))


def test_a_small_gap_doubles_in_three_quarters_of_a_unit() -> None:
    assert round(growth_rate(), 2) == 0.91
    assert 0.74 < math.log(2) / growth_rate() < 0.78


def test_a_round_about_a_wing_takes_about_three_quarters_of_a_unit() -> None:
    heights = [state[2] for state in pair(PAGE).first]
    tops = sum(heights[i - 1] < heights[i] >= heights[i + 1] for i in range(1, len(heights) - 1))
    assert round(50 / tops, 2) == pytest.approx(0.75, abs=0.03)


def test_in_the_long_run_both_weathers_do_the_same_as_often() -> None:
    first, twin = climate()
    assert (first.reversals, twin.reversals) == (568, 588)
    assert (round(first.right_percent), round(twin.right_percent)) == (50, 50)
    for one, other in zip(first.shares, twin.shares, strict=True):
        assert one == pytest.approx(other, abs=0.4)
    assert sum(first.shares) == pytest.approx(100)
    # Yet at a moment past the parting the two are as far apart as any two weathers.
    seen = pair(PAGE)
    late = [figures(replace(PAGE, t=float(t)), seen).gap for t in range(12, 51)]
    assert max(late) > 25


def test_the_wings_middles_lie_24_apart() -> None:
    middle = _at(PAGE).middle
    assert middle == pytest.approx(6 * math.sqrt(2))
    assert round(2 * math.sqrt(2) * middle) == 24
    assert engine.APART == 10


def test_a_finer_step_leads_the_same_start_elsewhere_after_some_eleven_units() -> None:
    seen = pair(PAGE)

    def rhs(_t: float, y: tuple[float, ...]) -> tuple[float, ...]:
        return (10 * (y[1] - y[0]), y[0] * (28 - y[2]) - y[1], y[0] * y[1] - 8 / 3 * y[2])

    finer = ode.rk4(rhs, seen.first[0], 0.005, 50.0, sample_every=2)
    paths = zip(seen.first, zip(*finer.states, strict=True), strict=True)
    away = next(i for i, (ours, other) in enumerate(paths) if math.dist(ours, other) >= engine.APART)
    assert round(away / engine.STEPS) == 11


def test_what_lorenz_said_is_quoted_as_he_said_it() -> None:
    table = next(case for case in checks.CASES if case.key == "table")
    assert "multiplied by ten" in table.sources[0].quote
    # 1961: he typed 0.506 for 0.506127, a little over a ten-thousandth less.
    assert round(0.506127 - 0.506, 6) == 0.000127
    # 1972: halving the error of the coarse patterns buys three days, so a digit would buy ten.
    assert round(3 * math.log2(10)) == 10


@pytest.mark.parametrize(
    "change",
    [{"air": "windy"}, {"digit": 0}, {"digit": 13}, {"digit": 2.5}, {"weather": 100}, {"t": 50.1}, {"t": math.nan}],
)
def test_what_the_engine_refuses(change: dict[str, object]) -> None:
    with pytest.raises(ValueError, match=r"must be|is one of|whole numbers"):
        replace(PAGE, **change)  # type: ignore[arg-type]


def test_the_check_cases_hold() -> None:
    checked = {r.key: r for r in results("butterflyeffect")}
    assert list(checked) == [case.key for case in checks.CASES]
    assert all(r.deviation <= r.tolerance for r in checked.values())
    expected = {"table": 48.3, "steady": 5.657, "limit": 24.737, "growth": 0.906, "digit": 2.541}
    for key, value in expected.items():
        assert checked[key].expected == pytest.approx(value, abs=1e-3)
