"""The coast that keeps growing (``coastline``): the dividers' walk round Britain, a snowflake and a disc, and Richardson's law.

Every figure the page and its cards state is asserted here, with the engine's refusals and the check cases' words.
"""

from __future__ import annotations

import itertools
import json
import math
from functools import lru_cache
from pathlib import Path

import pytest

from staunlabor.domain.checks import coastline as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import coastline_figures
from staunlabor.domain.experiments import coastline_length as engine

pytestmark = pytest.mark.unit

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/coastline"
STARTS = tuple(float(s) for s in range(0, 100, 5))
#: What the page tells from its sources: the main island's coast by the Ordnance Survey, km ("with the mainland making up
#: 17 819 km", British Geological Survey, "Six changing coastlines and how climate change could affect them"); the border of Spain
#: and Portugal ("variously quoted as 987 or 1,214 km", Wikipedia, "Lewis Fry Richardson"); the years of Richardson's and
#: Mandelbrot's papers and of Richardson's death ("11 October 1881 – 30 September 1953", ibid.); Richardson's west coast
#: (Mandelbrot 1967).
SURVEY_KM = 17_819
BORDER_KM = (987, 1214)
YEARS = (1961, 1967)
DIED = 1953
WEST = 1.25


@lru_cache
def _at(shape: str = "britain", ruler: float = 100.0, start: float = 0.0) -> engine.Figures:
    return coastline_figures(engine.Setup(shape, ruler, start))


def _length(ruler: float, start: float) -> float:
    """By hand: the legs' distances summed up."""
    legs = engine.walk(engine.way("britain", start), ruler)
    return sum(math.dist(a, b) for a, b in itertools.pairwise(legs))


def _text(code: str = "de-CH") -> dict:
    words = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " "))
    return words["experiments"]["coastline"]


def test_shorter_strides_find_a_longer_britain():
    f = _at()
    assert (f.steps, round(f.rest_km), round(f.length_km)) == (30, 95, 3095)
    assert (_at(ruler=50).steps, round(_at(ruler=50).length_km), round(_at(ruler=10).length_km)) == (69, 3459, 5310)
    assert (f"{f.dimension:.2f}", round(f.halving_pct)) == ("1.26", 20)
    assert list(f.lengths_km) == sorted(f.lengths_km, reverse=True)


@pytest.mark.parametrize("shape", engine.SHAPES)
@pytest.mark.parametrize("ruler", [10.0, 37.0, 100.0, 400.0])
def test_every_leg_is_a_full_stride_on_the_coast(shape, ruler):
    points = engine.way(shape, 35.0)
    legs = engine.walk(points, ruler)
    strides = [math.dist(a, b) for a, b in itertools.pairwise(legs)]
    assert strides[:-1] == pytest.approx([ruler] * (len(strides) - 1))
    assert 0 < strides[-1] <= ruler * (1 + 1e-9)
    assert (legs[0], legs[-1]) == (points[0], points[-1])
    f = _at(shape, ruler, 35.0)
    assert f.length_km == pytest.approx(sum(strides))
    for x, y in legs[:: max(1, len(legs) // 12)]:
        near = min(_from_piece(x, y, a, b) for a, b in itertools.pairwise(points))
        assert near < 1e-6


def _from_piece(x: float, y: float, a: engine.Point, b: engine.Point) -> float:
    ux, uy = b[0] - a[0], b[1] - a[1]
    t = min(1.0, max(0.0, ((x - a[0]) * ux + (y - a[1]) * uy) / (ux * ux + uy * uy)))
    return math.hypot(x - a[0] - t * ux, y - a[1] - t * uy)


def test_the_starting_point_matters_less_as_the_stride_gets_shorter():
    long = [_length(100.0, s) for s in STARTS]
    short = [_length(10.0, s) for s in STARTS]
    assert (round(min(long)), round(max(long))) == (2746, 3095)
    assert (round(min(short)), round(max(short))) == (5298, 5337)
    assert sum(2745 < km < 2870 for km in long) > len(long) / 2
    slopes = [_at(start=s) for s in STARTS]
    assert (f"{min(f.dimension for f in slopes):.2f}", f"{max(f.dimension for f in slopes):.2f}") == ("1.26", "1.33")
    # The stride at which the law, carried on, would give the survey's length, km.
    survey = [(SURVEY_KM / f.factor_km) ** (1 / (1 - f.dimension)) for f in slopes]
    assert 0.1 < min(survey) < 0.12 and 0.33 < max(survey) < 0.35


def test_the_law_is_the_least_squares_line():
    f = _at()
    xs, ys = [math.log(r) for r in engine.RULERS], [math.log(km) for km in f.lengths_km]

    def misfit(dimension: float, factor: float) -> float:
        return sum((math.log(factor) + (1 - dimension) * x - y) ** 2 for x, y in zip(xs, ys, strict=True))

    best = misfit(f.dimension, f.factor_km)
    for d, k in ((0.001, 1.0), (-0.001, 1.0), (0.0, 1.001), (0.0, 0.999)):
        assert misfit(f.dimension + d, f.factor_km * k) > best
    assert len(engine.RULERS) == 11 and (engine.RULERS[0], engine.RULERS[-1]) == (10, 320)


def test_the_snowflake_grows_by_a_third_with_every_third_of_the_stride():
    assert [round(_at("snowflake", r).length_km, 6) for r in (180, 60, 20)] == [2160, 2880, 3840]
    assert _at("snowflake", 60).steps == 48
    assert f"{_at('snowflake').dimension:.3f}" == "1.265" and f"{math.log(4) / math.log(3):.3f}" == "1.262"
    # Only from a tip: begun elsewhere, the dividers miss the spikes.
    assert round(_at("snowflake", 60, 5.0).length_km) == 2392
    # Between the thirds a shorter stride can find less.
    assert round(_at("snowflake", 40).length_km) == 2415
    assert engine.SIDE_KM == 540 and engine.STAGE == 5
    # One side of it under three strides, the trick's drawing.
    for stage, total in enumerate((540, 720, 960)):
        side = [*engine.koch_side((0.0, 0.0), (540.0, 0.0), stage), (540.0, 0.0)]
        assert len(side) == 4**stage + 1
        assert sum(math.dist(a, b) for a, b in itertools.pairwise(side)) == pytest.approx(total)


def test_the_circle_stops_growing_at_its_circumference():
    assert _at("circle", 250).steps == 6 and _at("circle", 250).length_km == pytest.approx(1500)
    assert round(_at("circle", 10).length_km) == round(math.pi * engine.ACROSS_KM) == 1571
    assert _at("circle").dimension == pytest.approx(1, abs=0.02)


def test_the_west_coast_is_as_ragged_as_richardson_found():
    f = _at("west")
    assert f"{f.dimension:.2f}" == "1.30" and f.dimension > _at().dimension
    assert f.dimension == pytest.approx(WEST, rel=0.05)
    assert _at("west", start=50.0) == f


def test_the_coasts_are_about_as_large_as_one_another():
    def area(points: tuple[engine.Point, ...]) -> float:
        return abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(points, points[1:] + points[:1], strict=True))) / 2

    # Wikipedia, "Great Britain": 209,331 km², with estuaries the map counts as land or not.
    assert area(engine.coast("britain")) == pytest.approx(209_331, rel=0.05)
    assert area(engine.coast("snowflake")) == pytest.approx(200_000, rel=0.02)
    assert area(engine.coast("circle")) == pytest.approx(200_000, rel=0.02)
    assert len(engine.coast("britain")) == 1076
    south_west, north_east = engine.coast("west")[0], engine.coast("west")[-1]
    assert south_west[0] < -190 and south_west[1] < -485
    assert north_east[1] > 455 and abs(north_east[0]) < 5


@pytest.mark.parametrize(
    ("setup", "says"),
    [
        (("france", 100.0, 0.0), "the coast is one of"),
        (("britain", 9.0, 0.0), "the stride is"),
        (("britain", 401.0, 0.0), "the stride is"),
        (("britain", math.nan, 0.0), "the stride is"),
        (("britain", 100.0, -1.0), "the walk begins"),
        (("britain", 100.0, 96.0), "the walk begins"),
    ],
)
def test_what_is_no_walk_is_refused(setup, says):
    with pytest.raises(ValueError, match=says):
        engine.Setup(*setup)


def test_the_checks_hold_and_say_their_figures():
    checked = {r.key: r for r in results("coastline")}
    assert set(checked) == {case.key for case in checks.CASES} and len(checked) == 6
    for case in checks.CASES:
        assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)
    assert round(checked["fifty"].measured) == 3459 and round(checked["hundred"].measured) == 3095


def test_the_page_says_these_figures():
    text = _text()
    for part in ("30 Schritte", "95 km", "3095 km", "3459 km", "5310 km"):
        assert part in text["model"]["numbers"]
    assert "D = 1.26" in text["model"]["meaning"] and "rund 20 %" in text["model"]["meaning"]
    assert str(YEARS[0]) in text["model"]["richardson"] and str(YEARS[1]) in text["model"]["meaning"]
    assert YEARS[0] - DIED == 8 and "acht Jahre nach seinem Tod" in text["model"]["richardson"]
    assert "Startpunkt 0 %" in text["model"]["koch"]
    assert f"{SURVEY_KM:,}".replace(",", " ") in text["sweet"]["answer"]
    assert "100 bis 350 Metern" in text["sweet"]["answer"]
    assert all(str(km) in text["sweet"]["real"] for km in BORDER_KM)
    for part in ("2746 und 3095", "5298 und 5337", "1.26 und 1.33", "2415 km", "2880"):
        assert part in text["computed"]["scatter"]
    assert "1076 Punkten" in text["computed"]["solved"]
