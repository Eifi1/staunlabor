"""A shadow shows the shape (``starcover``): the chords of an asteroid's shadow, the size from them, what wrong clocks do.

Every figure the page and its cards state is asserted here, with the engine's refusals and the check cases' words.
"""

from __future__ import annotations

import json
import math
import statistics
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks import starcover as checks
from staunlabor.domain.experiments import starcover_figures, starcover_stations
from staunlabor.domain.experiments import stellar_occultation as engine

pytestmark = pytest.mark.unit

PAGE = engine.Setup()
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/starcover"
#: What the page tells of real occultations: Pallas on 29 May 1983 "observed from 130 locations" (Dunham et al. 1990, the
#: abstract at NASA's NTRS); "Twenty-four deployed stations on 2017 July 17 resulted in five chords" (Buie et al., arXiv:2001.00125,
#: the abstract); New Horizons "on 1 January 2019" (Wikipedia, "486958 Arrokoth"); "visual reaction times are less than ∼ 1.5 s"
#: (Ďurech et al., arXiv:1104.4227, sect. 2.1).
PALLAS_PLACES = 130
ARROKOTH_STATIONS, ARROKOTH_CHORDS = 24, 5
REACTION_S = 1.5


def _at(**change: float | str) -> engine.Figures:
    return starcover_figures(replace(PAGE, **change))


def _text(code: str = "de-CH") -> dict:
    words = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " "))
    return words["experiments"]["starcover"]


def test_ten_of_twenty_see_the_star_vanish_and_size_the_stone():
    f = _at()
    assert (PAGE.count, f.hits, f.strip_km) == (20, 10, 7.5)
    assert (PAGE.length_km, PAGE.ratio * PAGE.length_km) == (100, pytest.approx(70))
    assert (f"{f.longest_s:.2f}", f"{f.longest_km:.1f}") == ("4.43", "88.7")
    assert (f"{f.measured_km:.1f}", f"{f.true_km:.1f}") == ("83.4", "83.7")
    assert f.spread_km == 0


def test_a_chord_is_the_line_through_the_ellipse():
    """By hand: the ends of every chord lie on the ellipse, turned back by its tilt."""
    tilt = math.radians(PAGE.tilt_deg)
    ends = 0
    for station in starcover_stations(PAGE):
        for time in (t for piece in station.gone for t in piece):
            x, y = time * PAGE.speed_km_s, station.at_km
            along = x * math.cos(tilt) + y * math.sin(tilt)
            across = y * math.cos(tilt) - x * math.sin(tilt)
            assert (along / 50) ** 2 + (across / 35) ** 2 == pytest.approx(1)
            ends += 1
    assert ends == 20


def test_the_twin_is_two_discs_grown_together():
    twin = replace(PAGE, shape="twin")
    big, small = 10 * 20.1 / 6.9, 10 * 15.0 / 6.9
    middles = (big - 50, 50 - small)
    assert middles[1] - middles[0] < big + small
    for tilt in (0.0, 20.0, 90.0, 150.0):
        turn = math.radians(tilt)
        for station in starcover_stations(replace(twin, tilt_deg=tilt)):
            for piece in station.gone:
                inside = (piece[0] + piece[1]) / 2 * 20
                far = [
                    math.hypot(inside - m * math.cos(turn), station.at_km - m * math.sin(turn)) - r
                    for m, r in zip(middles, (big, small), strict=True)
                ]
                assert min(far) < 1e-9
    # Along the path the two discs can hide the star twice; its area is counted on a fine grid.
    assert max(len(s.gone) for s in starcover_stations(replace(twin, tilt_deg=20.0))) == 2
    grid = [((i + 0.5) / 4 - 50, (j + 0.5) / 4 - 50) for i in range(400) for j in range(400)]
    inside = sum(any(math.hypot(x - m, y) < r for m, r in zip(middles, (big, small), strict=True)) for x, y in grid)
    assert 2 * math.sqrt(inside / 16 / math.pi) == pytest.approx(_at(shape="twin").true_km, rel=1e-3)


def test_twenty_chords_find_the_size_within_two_percent_at_any_tilt():
    for shape in engine.SHAPES:
        for tilt in range(0, 181, 5):
            for ratio in (0.4, 0.7, 1.0):
                f = _at(shape=shape, tilt_deg=float(tilt), ratio=ratio)
                assert f.measured_km == pytest.approx(f.true_km, rel=0.02)


def test_wrong_clocks_slide_the_chords_and_leave_the_size_alone():
    assert _at(clock_s=1.0).shift_km == 20
    for seed in range(20):
        wrong = _at(clock_s=1.0, seed=seed)
        assert wrong.measured_km == pytest.approx(_at().measured_km)
        assert wrong.longest_s == pytest.approx(_at().longest_s)
    right, wrong = starcover_stations(PAGE), starcover_stations(replace(PAGE, clock_s=1.0))
    slides = [w.reported[0][0] - r.reported[0][0] for r, w in zip(right, wrong, strict=True) if r.gone]
    assert min(slides) < 0 < max(slides)
    many = [s for seed in range(200) for s in _slides(seed)]
    assert statistics.pstdev(many) == pytest.approx(1, abs=0.03) and abs(statistics.mean(many)) < 0.05


def _slides(seed: int) -> list[float]:
    setup = replace(PAGE, clock_s=1.0, seed=seed)
    return [s.reported[0][0] - s.gone[0][0] for s in starcover_stations(setup) if s.gone]


def test_most_wrong_clocks_are_off_by_less_than_a_second():
    """The trick's caption, for the seed it draws, and in general two thirds of a bell curve."""
    assert sum(abs(s) < 1 for s in _slides(PAGE.seed)) == 7
    many = [s for seed in range(200) for s in _slides(seed)]
    assert sum(abs(s) < 1 for s in many) / len(many) == pytest.approx(0.68, abs=0.03)


def test_the_presses_make_the_size_uncertain_and_four_times_the_people_halve_it():
    spreads = {n: _at(press_s=0.2, count=n).spread_km for n in (10, 20, 40)}
    assert {n: f"{s:.1f}" for n, s in spreads.items()} == {10: "1.5", 20: "1.0", 40: "0.7"}
    assert spreads[10] / spreads[40] == pytest.approx(2, rel=0.1)
    # The first-order formula against 2000 drawn passings.
    for n, spread in spreads.items():
        drawn = [_at(press_s=0.2, count=n, seed=seed).measured_km for seed in range(2000)]
        assert statistics.pstdev(drawn) == pytest.approx(spread, rel=0.08)


def test_few_people_know_little():
    one = _at(count=1)
    assert (one.hits, one.measured_km, one.spread_km) == (1, None, None)
    nobody = _at(count=2, tilt_deg=0.0)
    assert (nobody.hits, nobody.longest_s, nobody.area_km2, nobody.measured_km) == (0, 0, 0, None)


def test_a_chord_that_would_end_before_it_begins_is_not_reported():
    small = replace(PAGE, length_km=10.0, speed_km_s=30.0, press_s=0.5)
    dropped = 0
    for seed in range(20):
        for station in starcover_stations(replace(small, seed=seed)):
            dropped += len(station.gone) - len(station.reported)
            assert all(first < last for first, last in station.reported)
    assert dropped > 0


def test_somebody_in_the_shadow_may_still_report_no_time():
    """The page's status line tells this apart from a shadow that met nobody."""
    small = replace(PAGE, length_km=10.0, speed_km_s=30.0, press_s=0.5)
    # One observer in the middle: the third draw is the first that comes to nothing.
    alone = [replace(small, count=1, seed=PAGE.seed + k) for k in range(3)]
    assert [starcover_figures(s).hits for s in alone] == [1, 1, 0]
    assert all(starcover_stations(s)[0].gone for s in alone)
    # Of twenty, ten lose the star, and fewer report it.
    assert sum(bool(s.gone) for s in starcover_stations(small)) == 10
    assert starcover_figures(small).hits == 6


def test_what_the_engine_refuses():
    for change, words in (
        ({"shape": "cube"}, "ellipse or a twin"),
        ({"length_km": 601}, "10 to 600"),
        ({"ratio": 0.3}, "0.4 to 1"),
        ({"tilt_deg": math.nan}, "0 to 180"),
        ({"speed_km_s": 31}, "5 to 30"),
        ({"count": 41}, "1 to 40"),
        ({"clock_s": -0.1}, "0 to 2 s"),
        ({"press_s": 0.6}, "0 to 0.5 s"),
        ({"seed": 2**32}, "32 bits"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(PAGE, **change)


def test_the_page_says_what_the_engine_and_the_sources_say():
    words = _text()
    for figure in ("7.5 km", "4.43 s", "88.7 km", "83.4 km", "83.7"):
        assert figure in words["model"]["numbers"]
    assert f"{PALLAS_PLACES} Orten" in words["sweet"]["real"]
    assert f"{ARROKOTH_STATIONS} Stationen" in words["sweet"]["real"]
    assert ARROKOTH_CHORDS == 5 and "Fünf trafen ihn" in words["sweet"]["real"]
    assert f"{REACTION_S} s" in words["computed"]["left_out"]
    assert "20 km/s und 1 s" in words["model"]["shift"]


def test_the_checks_say_what_their_tiles_say():
    checked = {r.key: r for r in results("starcover")}
    assert list(checked) == ["diomedes", "central", "clock", "mathilde", "band", "slid"]
    assert all(r.deviation <= r.tolerance for r in checked.values())
    shown = {key: f"{r.measured:.1f}" for key, r in checked.items()}
    assert f"{checked['diomedes'].measured:.3f}" == "6.155"
    assert (shown["clock"], shown["mathilde"], shown["band"], shown["slid"]) == ("21.5", "54.8", "97.5", "100.4")
    assert _at(ratio=1.0, count=40).hits == 26


def test_the_sources_have_the_figures_the_cases_take_from_them():
    said = {case.key: " ".join(source.quote for source in case.sources) for case in checks.CASES}
    assert "55:53.084" in said["diomedes"] and "16.49" in said["diomedes"]
    assert "0.86 sec" in said["clock"] and "25.0 km" in said["clock"]
    assert "54.7" in said["mathilde"] and "four frames" in said["central"]
