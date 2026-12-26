"""The stars that were too faint: every figure the page's words state, the distances against closed formulas, the measured
points against their tables, the universes they allow, the bounds."""

import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks.expandingspace import CASES
from staunlabor.domain.experiments import supernova_expansion as engine
from staunlabor.domain.experiments.supernova_expansion import Setup

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/expandingspace"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
SIZE = len(engine.POINTS)


def shown(matter: float, dark: float, point: int = 24) -> engine.Figures:
    return engine.figures(Setup(matter, dark, point))


def words(code: str) -> str:
    """All of the page's words in a language, decimal points and plain spaces."""
    text = (LOCALES / f"{code}.json").read_text(encoding="utf-8")
    return json.dumps(json.loads(text), ensure_ascii=False).replace("\u00a0", " ").replace(",", ".")


def test_the_tables_are_whole() -> None:
    assert SIZE == 31
    assert len(engine.COVARIANCE) == SIZE * (SIZE + 1) // 2
    redshifts = [z for z, _ in engine.POINTS]
    assert redshifts == sorted(redshifts)
    assert (redshifts[0], redshifts[24], redshifts[-1]) == (0.01, 0.491, 1.3)
    # The first and the last entry of the diagonal are the squares of the errors at the ends.
    points = engine.measured()
    assert points[0].error == pytest.approx(math.sqrt(0.021282))
    assert points[-1].error == pytest.approx(math.sqrt(0.019169))


def test_the_height_is_that_of_the_near_points() -> None:
    near = [seen for seen in engine.measured() if seen.z < 0.1]
    assert len(near) == 15
    assert sum(seen.gap / seen.error**2 for seen in near) == pytest.approx(0, abs=1e-9)


@pytest.mark.parametrize("matter", [0.05, 0.3, 0.7, 1.0])
def test_without_dark_energy_the_distances_are_mattigs(matter: float) -> None:
    q = matter / 2
    for (z, _), gap in zip(engine.POINTS, engine.gaps(matter, 0.0), strict=True):
        distance = (q * z + (q - 1) * (math.sqrt(1 + 2 * q * z) - 1)) / q**2
        assert gap == pytest.approx(5 * math.log10(distance / (z + z * z / 2)), abs=1e-6)


def test_dark_energy_alone_and_nothing_at_all() -> None:
    assert engine.gaps(0.0, 0.0) == pytest.approx([0.0] * SIZE, abs=1e-7)
    alone = [5 * math.log10((1 + z) / (1 + z / 2)) for z, _ in engine.POINTS]
    assert engine.gaps(0.0, 1.0) == pytest.approx(alone, abs=1e-9)


def test_the_curved_distance_against_an_integral_in_fine_steps() -> None:
    matter, dark, curvature = 1.0, 1.0, -1.0
    count, top = 20000, 1.3
    middles = ((k + 0.5) * top / count for k in range(count))
    way = sum(top / count / math.sqrt(matter * (1 + z) ** 3 + curvature * (1 + z) ** 2 + dark) for z in middles)
    distance = (1 + top) * math.sin(way)
    expected = 5 * math.log10(distance / (top * (1 + top / 2)))
    assert engine.gaps(matter, dark)[-1] == pytest.approx(expected, abs=1e-6)


def test_the_words_on_matter_alone() -> None:
    alone = shown(1.0, 0.0)
    assert round(alone.share_pct) == 70
    assert round(alone.expected_pct) == 128
    assert round(alone.travel_gyr, 1) == 4.2
    assert round(shown(0.3, 0.7).travel_gyr, 1) == 5.0
    assert round(shown(0.3, 0.0).expected_pct) == 109


def test_the_words_on_the_misfit() -> None:
    assert round(engine.misfit(1.0, 0.0)) == 247
    assert round(engine.misfit(0.0, 0.0)) == 47
    assert round(engine.misfit(*engine.best())) == 33
    assert round(100 * engine.best_flat(), 1) == 29.5
    assert round(100 * engine.best_flat()) == 29
    assert shown(0.3, 0.7).worse < engine.ALLOWED


def test_the_best_universe_has_none_better_beside_it() -> None:
    matter, dark = engine.best()
    here = engine.misfit(matter, dark)
    for a in (-0.01, 0.0, 0.01):
        for b in (-0.01, 0.0, 0.01):
            assert engine.misfit(matter + a, dark + b) >= here
    grid = [engine.misfit(m / 20, d / 20) for m in range(21) for d in range(21)]
    assert min(grid) >= here


def test_the_limits_are_the_shares_of_two_numbers_sought_at_once() -> None:
    assert math.exp(-engine.ALLOWED / 2) == pytest.approx(1 - 0.9545, abs=1e-4)
    assert math.exp(-engine.HARDLY / 2) == pytest.approx(1 - 0.9973, abs=1e-4)


def test_no_universe_that_slows_down_today_is_allowed() -> None:
    least = engine.misfit(*engine.best())
    slowing = [engine.misfit(m / 50, d / 50) - least for m in range(51) for d in range(51) if d <= m / 2]
    assert 14.0 < min(slowing) < 14.1
    for above in (engine.ALLOWED, engine.HARDLY):
        assert all(span.least > span.matter / 2 for span in engine.spans(above))


def test_the_map_ends_where_the_misfit_does() -> None:
    least = engine.misfit(*engine.best())
    for above in (engine.ALLOWED, engine.HARDLY):
        for span in engine.spans(above)[::6]:
            assert engine.misfit(span.matter, span.least) - least == pytest.approx(above, abs=0.1)
            if span.most < 1:
                assert engine.misfit(span.matter, span.most) - least == pytest.approx(above, abs=0.1)


def test_the_words_on_the_first_measurement() -> None:
    """Ten to fifteen percent in 1998, six with these points; dark energy brings them back to where they are."""
    assert round(shown(0.2, 0.0).farther_pct) == 6
    assert abs(shown(0.3, 0.7).farther_pct) < 2


def test_the_words_on_the_turn() -> None:
    mix = shown(0.3, 0.7)
    assert mix.slowing == pytest.approx(-0.55)
    assert mix.turn_z is not None
    assert mix.turn_gyr is not None
    assert round(mix.turn_z, 2) == 0.67
    assert round(mix.turn_gyr, 1) == 6.1
    # At the turn matter is twice as dense as dark energy.
    assert 0.3 * (1 + mix.turn_z) ** 3 == pytest.approx(2 * 0.7)
    # The fitting curve is lowest in between and bends up again at the far end.
    light = [engine.light_pct(gap) for gap in engine.gaps(0.3, 0.7)]
    lowest = light.index(min(light))
    assert 0.4 < engine.POINTS[lowest][0] < 0.7
    assert light[-1] > light[lowest] + 10


@pytest.mark.parametrize(("matter", "dark"), [(1.0, 0.0), (0.0, 0.0), (0.5, 0.25), (0.0, 1.0)])
def test_a_universe_that_never_turned_has_no_turn(matter: float, dark: float) -> None:
    figures = shown(matter, dark)
    assert figures.turn_z is None
    assert figures.turn_gyr is None


def test_the_words_on_half_the_size() -> None:
    assert round(engine.ago_gyr(1.0, 1.0, 0.0), 1) == 6.0
    assert round(engine.ago_gyr(1.0, 0.3, 0.7), 1) == 7.7
    assert round(engine.HUBBLE_GYR / engine.HUBBLE, 2) == 13.97
    # Ahead: matter alone reaches (1 + 3/2·t·H₀)^(2/3).
    ahead = -engine.ago_gyr(1 / 1.5 - 1, 1.0, 0.0)
    assert (1 + 1.5 * ahead * engine.HUBBLE / engine.HUBBLE_GYR) ** (2 / 3) == pytest.approx(1.5)


def test_what_others_measured_stands_in_the_sources_and_in_all_seven_languages() -> None:
    quotes = " ".join(source.quote for case in CASES for source in case.sources)
    for quoted, said in (("10% to 15%", "15"), ("4.2σ", "4.2"), ("11.2σ", "11.2"), ("0.46 ± 0.13", "0.46 ± 0.13")):
        assert quoted in quotes
        for code in CODES:
            assert said in words(code), code


@pytest.mark.parametrize("figure", ["247", "6.18", "11.83", "740", "0.491", "0.67", "70 km/s/Mpc"])
def test_the_figures_stand_in_all_seven_languages(figure: str) -> None:
    for code in CODES:
        assert figure in words(code), code


@pytest.mark.parametrize(
    "change",
    [
        {"matter": -0.1},
        {"matter": 1.1},
        {"matter": math.nan},
        {"dark": -0.1},
        {"dark": 1.1},
        {"dark": math.nan},
        {"point": -1},
        {"point": 31},
        {"point": 0.5},
    ],
)
def test_a_setup_out_of_bounds_is_refused(change: dict[str, float]) -> None:
    with pytest.raises(ValueError, match=r"critical density|numbered"):
        Setup(**change)  # type: ignore[arg-type]


def test_the_checks_hold() -> None:
    found = {result.key: result for result in results("expandingspace")}
    assert list(found) == ["flat", "slowing", "matter", "open", "travel", "turned"]
    assert all(result.deviation <= result.tolerance for result in found.values())
    assert found["matter"].expected == pytest.approx(128.31, abs=0.01)
    assert found["turned"].expected == pytest.approx(6.138, abs=0.001)
