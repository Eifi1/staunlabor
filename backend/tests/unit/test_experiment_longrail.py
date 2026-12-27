"""The rail without a gap: every figure the page's prose states, and the engine against ways of its own."""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import longrail_figures
from staunlabor.domain.experiments import rail_expansion as engine

PAGE = engine.Track()
TAMPED = replace(PAGE, across_kn_m=6.0, along_kn_m=5.0)
TONNE = 1000 * engine.KGF_N
#: Kerr's 132 lb track with 1000 kgf/m along and 900 across.
KERR = engine.Track(70.0, 20.0, 0.9 * engine.KGF_N, engine.KGF_N, "re132")
#: Kerr's table 2: the warming, K, how far the track then stands out, cm, the force before and after, t.
TABLE_2 = ((45, 22, 181, 96), (50, 32, 202, 80), (60, 48, 242, 65), (70, 63, 282, 57), (80, 78, 323, 52))
#: What Kerr reports of twelve heated tracks at Karlsruhe with S49 rails: they buckled at more than this, K.
KARLSRUHE_K = 65
#: His introduction: "three derailments caused by buckled continuously welded tracks, which took place during hot summer days in
#: 1969 in England". His analysis is of 1976 (its reference 6), the report with its curves of 1978.
DERAILMENTS = {"de-CH": "drei Entgleisungen", "en": "three derailments"}
DERAILED, ANALYSED, REPORTED = 1969, 1976, 1978
LOCALES = Path(__file__).resolve().parents[3] / "frontend/src/shared/i18n/locales/exhibits/longrail"


def each_t(figures: engine.LongrailFigures) -> float:
    """The force in one rail, t."""
    return figures.force_n / 2 / TONNE


def far_at(track: engine.Track, rise_k: float) -> engine.Bow:
    """The larger bent shape at any warming, by walking along the half lengths."""
    half = engine.least_bow(track).half_m
    while engine.bow(track, half).rise_k < rise_k:
        half += 0.001
    return engine.bow(track, half)


def test_the_page_starts_on_a_hot_day_with_a_settled_track_that_stays_straight():
    f = longrail_figures(PAGE)
    assert (PAGE.rail_c, PAGE.neutral_c, PAGE.across_kn_m, PAGE.along_kn_m, PAGE.rail) == (60, 25, 12, 10, "uic60")
    assert f.rise_k == 35 and f"{100 * f.free_m:.0f}" == "40"
    assert f"{each_t(f):.0f} {2 * each_t(f):.0f} {f.stress_mpa:.0f}" == "65 130 83"
    assert f"{f.limit_c:.0f} {f.least.rise_k:.0f}" == "75 50"
    assert f.near is None and f.far is None and not f.buckles


def test_a_kilometre_would_grow_by_half_a_metre_at_70_degrees():
    assert f"{100 * longrail_figures(replace(PAGE, rail_c=70)).free_m:.0f}" == "52"


def test_with_free_ends_only_the_outer_metres_move():
    f = longrail_figures(PAGE)
    assert f"{f.breathing_m:.0f} {100 * f.end_m:.1f}" == "127 2.6"
    # The force falls evenly to naught at the end, so the end creeps by half the free growth of the moving metres.
    assert f.end_m == pytest.approx(engine.ALPHA_K * 35 * f.breathing_m / 2, rel=1e-12)


def test_a_strand_that_moves_throughout_creeps_by_less_than_its_free_growth():
    f = longrail_figures(engine.Track(70.0, 10.0, 12.0, 4.0, "uic60"))
    assert f.breathing_m == 500 and 0 < f.end_m < f.free_m / 2


def test_freshly_tamped_the_same_day_is_enough():
    f = longrail_figures(TAMPED)
    assert f"{f.least.rise_k:.0f}" == "35" and math.floor(10 * f.limit_c) / 10 == 59.5
    assert f.near and f.far and f.buckles
    assert f"{100 * f.near.out_m:.0f} {100 * f.far.out_m:.0f}" == "13 20"
    assert not longrail_figures(replace(TAMPED, push_cm=12)).buckles


def test_five_degrees_more_and_half_the_push_does_it():
    f = longrail_figures(replace(TAMPED, rail_c=65))
    assert f.near and f.far
    assert f"{100 * f.near.out_m:.0f} {100 * f.far.out_m:.0f}" == "7 35"
    assert f"{each_t(f):.0f} {f.far.force_n / 2 / TONNE:.0f}" == "74 28"


def test_half_the_hold_costs_about_a_third_of_the_safe_warming():
    settled, tamped = engine.least_bow(PAGE).rise_k, engine.least_bow(TAMPED).rise_k
    assert f"{100 * (1 - tamped / settled):.0f}" == "31"


def test_laid_too_cold_the_settled_track_can_buckle_too():
    f = longrail_figures(replace(PAGE, neutral_c=10, rail_c=70))
    assert f"{f.limit_c:.0f}" == "60" and f.near is not None
    assert longrail_figures(replace(PAGE, rail_c=70)).near is None


def test_in_the_cold_the_rail_pulls_and_no_bent_shape_exists():
    f = longrail_figures(replace(PAGE, rail_c=-20))
    assert f"{each_t(f):.0f}" == "-84" and f.end_m < 0 and f.near is None
    calm = longrail_figures(replace(PAGE, rail_c=25))
    assert calm.force_n == calm.end_m == calm.breathing_m == 0


def test_the_bow_solves_the_beam_on_its_ballast():
    h, wave = 1e-3, 4 * math.pi**2
    w = engine.bend
    for x in (0.1, 0.35, 0.6, 0.9):
        bent = (w(x + h) - 2 * w(x) + w(x - h)) / h**2
        fourth = (w(x + 2 * h) - 4 * w(x + h) + 6 * w(x) - 4 * w(x - h) + w(x - 2 * h)) / h**4
        assert fourth + wave * bent == pytest.approx(1, abs=2e-3)
    assert w(0) == pytest.approx(0, abs=1e-15) and w(1) == pytest.approx(0, abs=1e-15)
    assert (w(1) - w(1 - 1e-6)) / 1e-6 == pytest.approx(0, abs=1e-7)
    for end in (0.0, 1.0):
        assert (w(end + h) - 2 * w(end) + w(end - h)) / h**2 == pytest.approx(0, abs=1e-6)


def test_the_bows_crest_and_the_length_it_takes_up_are_what_a_sum_finds():
    n = 4000
    assert max(-engine.bend(k / n) for k in range(n + 1)) == pytest.approx(engine.CREST, rel=1e-6)
    assert f"{1000 * engine.CREST:.2f}" == "5.53"
    slopes = sum(((engine.bend((k + 1) / n) - engine.bend(k / n)) * n) ** 2 for k in range(n)) / n
    assert slopes == pytest.approx(engine._SLOPES, rel=1e-5)
    assert f"{1e5 * engine._SLOPES / 2:.2f}" == "8.72"


def test_the_length_the_bow_takes_up_is_what_the_steel_beside_it_gives():
    ea, ei = engine._stiffness(TAMPED)
    for half in (6.0, 10.0, 15.0):
        bow = engine.bow(TAMPED, half)
        drop = ea * engine.ALPHA_K * bow.rise_k - bow.force_n
        given = drop * half / ea + drop**2 / (2 * 5000 * ea)
        assert given == pytest.approx(engine._SLOPES / 2 * (6000 / ei) ** 2 * half**7, rel=1e-9)
        assert bow.force_n == pytest.approx(4 * math.pi**2 * ei / half**2)


@pytest.mark.parametrize("rail", tuple(engine.RAILS))
def test_the_least_warming_is_the_lowest_of_all_bent_shapes(rail: str):
    for across, along in ((4.0, 4.0), (4.0, 18.0), (15.0, 4.0), (15.0, 18.0), (12.0, 10.0)):
        track = engine.Track(70.0, 10.0, across, along, rail)
        rises = [engine.bow(track, 3 + k / 100).rise_k for k in range(2000)]
        least = engine.least_bow(track)
        assert least.rise_k == pytest.approx(min(rises), rel=1e-5)
        low = rises.index(min(rises))
        assert rises[: low + 1] == sorted(rises[: low + 1], reverse=True) and rises[low:] == sorted(rises[low:])
        f = longrail_figures(track)
        if f.near and f.far:
            assert f.near.rise_k == pytest.approx(60) and f.far.rise_k == pytest.approx(60)
            assert f.near.out_m < least.out_m < f.far.out_m < 1.06 and f.near.force_n > f.far.force_n
            # The whole S fits on the 40 m the page draws.
            assert 2 * f.far.half_m < 38


def test_the_reports_own_numbers_come_out():
    safe = [
        engine.least_bow(engine.Track(across_kn_m=a * 9.80665, along_kn_m=r * 9.80665, rail="re132")).rise_k
        for r, a in ((1.0, 1.2), (0.5, 0.6), (1.0, 0.6), (1.0, 0.9))
    ]
    assert [f"{k:.1f}" for k in safe] == ["48.6", "33.4", "37.1", "43.5"]
    assert all(abs(k - kerr) < 0.1 for k, kerr in zip(safe, (48.5, 33.5, 37.0, 43.5), strict=True))
    ea = engine._stiffness(KERR)[0]
    for rise, out, before, after in TABLE_2:
        far = far_at(KERR, rise)
        assert 100 * far.out_m == pytest.approx(out, rel=0.035)
        assert ea * engine.ALPHA_K * rise / TONNE == pytest.approx(before, abs=1)
        assert far.force_n / TONNE == pytest.approx(after, abs=1.5)


def test_the_least_warming_lies_below_what_buckled_the_test_tracks():
    ballasts = [(a, r) for a in (4.0, 15.0) for r in (4.0, 18.0)]
    safe = [engine.least_bow(replace(PAGE, rail="s49", across_kn_m=a, along_kn_m=r)).rise_k for a, r in ballasts]
    assert max(safe) < KARLSRUHE_K


@pytest.mark.parametrize("language", ("de-CH", "en", "es", "fr", "it", "hu", "zh"))
def test_the_page_dates_kerrs_analysis_and_says_that_welded_tracks_have_buckled(language: str):
    page = json.loads((LOCALES / f"{language}.json").read_text(encoding="utf8"))["experiments"]["longrail"]
    intro, bound = page["computed"]["intro"], page["sweet"]["bound"]
    assert 0 <= intro.index(str(ANALYSED)) < intro.index(str(REPORTED))
    assert str(DERAILED) in bound and str(KARLSRUHE_K) in bound
    assert DERAILMENTS.get(language, "") in bound


def test_the_checks_hold():
    found = {result.key: result for result in results("longrail")}
    assert list(found) == ["growth", "force", "ends", "settled", "tamped", "bow"]
    assert all(result.deviation <= result.tolerance for result in found.values())
    assert [f"{result.measured:.1f}" for result in found.values()] == ["40.2", "201.8", "252.2", "48.6", "33.4", "31.8"]


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"rail_c": -21.0}, "-20 to 70 degrees"),
        ({"rail_c": math.nan}, "-20 to 70 degrees"),
        ({"neutral_c": 41.0}, "10 to 40 degrees"),
        ({"across_kn_m": 3.9}, "4 to 15 kN"),
        ({"along_kn_m": 18.1}, "4 to 18 kN"),
        ({"push_cm": 0.0}, "1 to 40 cm"),
        ({"rail": "tram"}, "four profiles"),
    ],
)
def test_what_the_engine_refuses(change: dict[str, float | str], says: str):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)
