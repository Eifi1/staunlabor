"""The telescope looks into the past (the page ``lookback``): the figures its texts state, the integrals against closed forms and
against the other page's universe, the light's way, the Earth's dates, the refusals and the check cases."""

import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import lookback as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import cosmic_background, expanding_universe
from staunlabor.domain.experiments import lookback_time as engine
from staunlabor.domain.experiments.lookback_time import EVENTS, TARGETS, Figures, Look, figures, moment

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/lookback"
NAMES = [name for name, _, _ in TARGETS]
#: The distance of NGC 4993 in two of Wikipedia's articles ("NGC 4993", "GW170817"), millions of light-years.
MERGER_MLY = (140.0, 134.0)


def _seen(name: str, way_pct: float = 100.0) -> Figures:
    return figures(Look(NAMES.index(name), way_pct))


def _coming(name: str) -> str | None:
    """The next of the Earth's dates when the light of a thing left."""
    younger = _seen(name).younger
    return EVENTS[younger - 1][0] if younger else None


def test_the_page_opens_with_the_andromeda_galaxy_its_light_arrived() -> None:
    page = Look()
    assert (TARGETS[page.target][0], page.way_pct, len(TARGETS), len(EVENTS)) == ("andromeda", 100, 15, 11)
    assert _seen("andromeda").travel_yr == 2.5e6


def test_near_things_are_as_old_as_they_are_far() -> None:
    seconds = {name: _seen(name).travel_yr * engine.YEAR_S for name in ("moon", "sun", "neptune")}
    # "A little over a second", "499 s, a little over 8 minutes", some four hours.
    assert round(seconds["moon"], 2) == 1.28
    assert round(seconds["sun"]) == 499
    assert round(seconds["sun"] / 60, 2) == 8.32
    assert round(seconds["neptune"] / 3600, 1) == 4.2
    # "In one second about 300 000 km".
    assert round(engine.LIGHT_YEAR_KM / engine.YEAR_S, -4) == 300_000
    for name in NAMES[:11]:
        shown = _seen(name)
        assert shown.travel_yr == shown.distance_ly == shown.then_ly == shown.farthest_ly
        assert (shown.stretch, shown.turned_yr) == (1, 0)
    # On the line: from an hour to a year.
    assert round(engine.YEAR_S / 3600, -2) == 8800


def test_the_things_stand_near_to_far_and_the_dates_late_to_early() -> None:
    ages = [_seen(name).travel_yr for name in NAMES]
    assert ages == sorted(ages)
    assert [ago for _, ago in EVENTS] == sorted(ago for _, ago in EVENTS)


def test_what_the_growth_of_space_would_change_up_to_ngc_4993() -> None:
    # The size of all distances from which light has flown so far as 140 million light-years are today.
    low, high = 0.9, 1.0
    for _ in range(50):
        middle = (low + high) / 2
        low, high = (middle, high) if engine.flown(middle, 1.0)[1] > MERGER_MLY[0] * 1e6 else (low, middle)
    error = 1 - engine.flown(low, 1.0)[0] / (MERGER_MLY[0] * 1e6)
    assert round(100 * error, 1) == 0.5
    assert error < 1 - MERGER_MLY[1] / MERGER_MLY[0]
    assert _seen("merger").travel_yr == MERGER_MLY[0] * 1e6


def test_the_oldest_light() -> None:
    glow = _seen("glow")
    assert round(glow.travel_yr / 1e9, 1) == 13.8
    assert round(glow.age_then_yr, -4) == 370_000
    assert round(glow.distance_ly / 1e9, 1) == 45.2
    assert round(glow.then_ly / 1e6, 1) == 41.5
    assert round(glow.turned_yr / 1e9, 1) == 4.1
    assert round(glow.farthest_ly / 1e9, 1) == 5.9
    assert round(engine.age_yr() / 1e9, 1) == 13.8
    assert [round(z, 2) for _, _, z in TARGETS if z] == [0.16, 1.41, 14.44, 1089.92]


def test_the_model_is_the_one_of_the_pages_it_leans_on() -> None:
    assert (engine.PLANCK, engine.OMEGA_M) == (67.4, 0.315)
    assert pytest.approx(cosmic_background.radiation_share(), rel=2e-4) == engine.OMEGA_R
    # Without radiation the age has a closed form, longer by some millions of years.
    without = expanding_universe.age_gyr(engine.PLANCK) * 1e9
    assert 1e6 < without - engine.age_yr() < 1e7


@pytest.mark.parametrize(("start", "end"), [(0.4, 1.0), (0.1, 0.4), (0.9, 1.0)])
def test_the_light_time_is_the_closed_forms_where_radiation_hardly_counts(start: float, end: float) -> None:
    def age(a: float) -> float:
        dark = 1 - engine.OMEGA_M
        return engine.HUBBLE_YR * 2 / 3 / math.sqrt(dark) * math.asinh(math.sqrt(dark / engine.OMEGA_M * a**3))

    assert engine.flown(start, end)[0] == pytest.approx(age(end) - age(start), rel=2e-3)


def test_the_integrals_do_not_hang_on_their_steps(monkeypatch: pytest.MonkeyPatch) -> None:
    coarse = engine.flown(0.0, 1.0)
    monkeypatch.setattr(engine, "STEPS", 2000)
    assert engine.flown(0.0, 1.0) == pytest.approx(coarse, rel=1e-8)


@pytest.mark.parametrize("name", ["alpha", "andromeda", "quasar", "twin", "young", "glow"])
def test_the_light_leaves_the_thing_and_arrives(name: str) -> None:
    target = NAMES.index(name)
    way = engine.way(target)
    shown = _seen(name, 0.0)
    assert way[0].light_ly == pytest.approx(way[0].thing_ly) == pytest.approx(shown.then_ly)
    assert way[0].elapsed_yr == shown.now.elapsed_yr == 0
    assert way[-1].light_ly == 0
    assert way[-1].thing_ly == pytest.approx(shown.distance_ly)
    assert way[-1].elapsed_yr == pytest.approx(shown.travel_yr)
    assert moment(target, 0.37).elapsed_yr == pytest.approx(0.37 * shown.travel_yr)
    assert max(m.light_ly for m in way) <= shown.farthest_ly * (1 + 1e-12)


def test_only_the_light_of_the_two_farthest_first_moves_away() -> None:
    assert [name for name in NAMES if _seen(name).turned_yr > 0] == ["young", "glow"]
    # "The space between grows faster" before the turn, not after it.
    for pct, recedes in ((20, True), (29, True), (30, False), (60, False)):
        assert (_seen("glow", pct).now.elapsed_yr < _seen("glow", pct).turned_yr) is recedes
        assert (_seen("glow", pct + 0.5).now.light_ly > _seen("glow", pct).now.light_ly) is recedes


def test_the_distance_changes_by_the_growth_less_the_flight() -> None:
    target, step = NAMES.index("glow"), 1e-4
    for share in (0.1, 0.5, 0.9):
        before, here, after = (moment(target, share + k * step) for k in (-1, 0, 1))
        change = (after.light_ly - before.light_ly) / (after.elapsed_yr - before.elapsed_yr)
        size = here.thing_ly / _seen("glow").distance_ly
        assert change == pytest.approx(here.light_ly / engine.light_edge(size) - 1, abs=1e-5)


def test_the_horizon_lies_farther_than_the_light_has_flown() -> None:
    curve = engine.horizon()
    assert curve[0] == (0, 0)
    assert curve[-1][0] == engine.age_yr()
    assert round(curve[-1][1] / 1e9, 1) == 46.1
    assert all(far > years for years, far in curve[1:])


def test_what_had_happened_on_earth() -> None:
    dates = dict(EVENTS)
    assert (dates["homo"], dates["life"], dates["sapiens"]) == (2.8e6, 3.5e9, 300_000)
    # The first record of a telescope is of 1608, reckoned from 2026.
    assert 2026 - dates["telescope"] == 1608
    # Andromeda's light left when there was the genus Homo and no Homo sapiens; NGC 4993's among the dinosaurs.
    assert (_coming("andromeda"), _coming("merger")) == ("sapiens", "dinosaurs_end")
    assert dates["dinosaurs"] > _seen("merger").travel_yr
    assert (_coming("alpha"), _coming("pleiades"), _coming("omega")) == (None, "telescope", "ice")
    assert [_coming(name) for name in NAMES[-3:]] == ["earth"] * 3


def test_the_numbers_the_text_names() -> None:
    said = json.loads((LOCALES / "en.json").read_text(encoding="utf-8"))["experiments"]
    text = json.dumps(said, ensure_ascii=False).replace("\u00a0", " ")
    for figure in (
        "13.8 billion years",
        "45.2 billion light-years",
        "41.5 million light-years",
        "4.1 billion years",
        "5.9 billion light-years",
        "370 000 years",
        "2.5 million years",
        "about 8800 times",
        "half a percent",
        "31.5% matter",
        f"{engine.STEPS} steps",
        "13 873 Mpc",
    ):
        assert figure in text
    assert round(144.43 / 0.0104110) == 13_873
    assert round(checks._LY_PER_MPC / 1e6, 2) == 3.26


@pytest.mark.parametrize(
    "change",
    [{"target": -1}, {"target": 15}, {"target": 2.5}, {"way_pct": -0.1}, {"way_pct": 101}, {"way_pct": math.nan}],
)
def test_what_the_engine_refuses(change: dict[str, float]) -> None:
    with pytest.raises(ValueError, match="0 to"):
        Look(**change)


def test_the_check_cases_hold() -> None:
    checked = {r.key: r for r in results("lookback")}
    assert list(checked) == [case.key for case in checks.CASES] == ["sun", "age", "far", "near", "young", "edge"]
    assert all(r.deviation <= r.tolerance for r in checked.values())
    assert round(checked["age"].measured, 1) == 13.8
    assert round(checked["far"].measured, 1) == 45.2
    assert round(checked["edge"].measured, 2) == 5.85
    # The page's 29.4 % of the flight time is where the light turns, to a tenth of a percent.
    glow = _seen("glow")
    assert round(100 * glow.turned_yr / glow.travel_yr, 1) == 29.4
