"""The steam works on after it is shut off: every figure the page's prose states, and the engine against ways of its own."""

from __future__ import annotations

import json
import math
from dataclasses import replace
from itertools import pairwise, product
from pathlib import Path

import pytest

from staunlabor.domain.checks import steamlocomotive as checks
from staunlabor.domain.experiments import steam_engine_cutoff as engine
from staunlabor.domain.experiments import steamlocomotive_figures

PAGE = engine.Setup()
#: Bulletin 82, table 29: dry coal, pounds an hour for each indicated horsepower, in tests 2077 (24 per cent) and 2094 (57 per cent).
COAL_LB = {24.0: 4.10, 57.0: 5.58}
#: The steam table of Wikipedia's "Water (data page)": kPa and kg/m³.
STEAM_TABLE = ((618.1, 3.263), (1002.7, 5.165), (1254.9, 6.402), (1554.3, 7.868), (1907.9, 9.606))


def at(cutoff_pct: float) -> engine.SteamlocomotiveFigures:
    return steamlocomotive_figures(replace(PAGE, cutoff_pct=cutoff_pct))


def test_shutting_off_early_nearly_halves_the_steam():
    assert (PAGE.cutoff_pct, PAGE.pressure_bar, PAGE.clearance_pct, PAGE.back_bar) == (30, 14.8, 11, 1.2)
    f = at(30)
    assert f"{f.full_kg_kwh:.1f} {f.steam_kg_kwh:.1f}" == "21.8 11.6"
    assert f"{100 * (1 - f.steam_kg_kwh / f.full_kg_kwh):.0f}" == "47"
    assert f.full_kg_kwh == at(100).steam_kg_kwh
    assert f"{f.steam_g:.0f} {f.mean_bar:.1f} {f.end_bar:.1f} {f.expansion_pct:.0f}" == "560 9.3 5.5 56"
    assert (at(100).end_bar, at(100).expansion_pct) == (14.8, 0)


def test_the_price_is_force():
    assert [f"{at(cut).force_kn:.0f}" for cut in (100, 30, 10)] == ["334", "228", "134"]
    # 24.5 kN for each bar: a piston 55.9 cm across.
    assert at(30).force_kn == pytest.approx(at(30).mean_bar * 100 * math.pi * 0.5588**2 / 4, rel=1e-12)
    assert pytest.approx(22 * 0.0254, rel=1e-12) == engine.BORE_M
    assert pytest.approx(30 * 0.0254, rel=1e-12) == engine.STROKE_M


def test_in_the_model_every_earlier_cut_off_saves_steam_at_the_pages_pressure():
    rates = [at(cut).steam_kg_kwh for cut in range(10, 101)]
    assert all(a < b for a, b in pairwise(rates))


def test_the_open_valve_is_never_the_better_one():
    for cut, bar, room, back in product((10, 50, 99), (7, 17), (0, 15), (0, 1.5)):
        f = engine.figures(engine.Setup(cut, bar, room, back))
        assert f.mean_bar > 0
        # A tenth of a kilogram apart at least, or the status would say "21.8 instead of 21.8".
        assert f.full_kg_kwh - f.steam_kg_kwh > 0.1
        assert f.steam_kg_kwh < f.full_kg_kwh < 30


def test_the_locomotive_of_illinois_is_best_near_a_third():
    tests = {t.cutoff_pct: t.steam_kg_kwh for t in engine.measured()}
    assert [f"{kg:.1f}" for kg in tests.values()] == ["18.6", "18.8", "16.6", "16.5", "16.5", "17.5", "17.9"]
    assert list(tests) == [16.6, 16.9, 24.0, 29.6, 41.5, 48.4, 57.0]
    assert min(tests, key=tests.get) in (29.6, 41.5)
    # The model needs less at every cut-off, and is the further off the earlier the valve shuts.
    more = [kg / at(cut).steam_kg_kwh for cut, kg in tests.items()]
    assert f"{min(more):.1f} {max(more):.1f}" == "1.2 1.8"
    assert more[1:] == sorted(more[1:], reverse=True)
    # A horsepower is 550 foot-pounds a second.
    assert pytest.approx(0.45359237 / (550 * 0.3048 * 0.45359237 * 9.80665 / 1000), rel=1e-7) == engine.KG_KWH
    # 20 miles an hour, 200 psi over the air's pressure.
    assert f"{20 * 1.609344:.0f} {200 * 0.0689476 + 1.01325:.1f}" == "32 14.8"


def test_the_coal_that_was_weighed():
    steam = dict(engine.MEASURED_LB)
    assert f"{100 * (1 - COAL_LB[24.0] / COAL_LB[57.0]):.0f}" == "27"
    assert f"{100 * (1 - steam[24.0] / steam[57.0]):.0f}" == "7"
    # The boiler made more steam from each pound of coal when less was asked of it.
    assert steam[24.0] / COAL_LB[24.0] > 1.2 * steam[57.0] / COAL_LB[57.0]


def test_the_pressure_halves_in_twice_the_room():
    bare = replace(PAGE, clearance_pct=0.0, cutoff_pct=25.0)
    assert engine.pressure_at(bare, 0.5) == pytest.approx(7.4, rel=1e-12)
    assert engine.pressure_at(bare, 1.0) == pytest.approx(3.7, rel=1e-12)
    assert engine.pressure_at(PAGE, 0.3) == engine.pressure_at(PAGE, 0.0) == 14.8
    # With the clearance the room is 0.41 at the cut-off and 0.82 at 71 per cent.
    assert engine.pressure_at(PAGE, 0.71) == pytest.approx(7.4, rel=1e-12)


def test_the_works_shares_against_the_area_added_up():
    n = 20_000
    push = [engine.pressure_at(PAGE, (k + 0.5) / n) / n for k in range(n)]
    f = engine.figures(PAGE)
    assert math.fsum(push) - 1.2 == pytest.approx(f.mean_bar, rel=1e-7)
    # The diagram's areas lie above the back pressure.
    after = math.fsum(bar - 1.2 / n for bar in push[round(0.3 * n) :])
    assert 100 * after / (math.fsum(push) - 1.2) == pytest.approx(f.expansion_pct, rel=1e-6)


def test_a_kilowatt_hour_is_36_bar_times_a_cubic_metre():
    assert 36 * 1e5 == 3.6e6
    f = engine.figures(PAGE)
    volume = math.pi / 4 * engine.BORE_M**2 * engine.STROKE_M
    joules = f.mean_bar * 1e5 * volume
    assert f.steam_g / 1000 * 3.6e6 / joules == pytest.approx(f.steam_kg_kwh, rel=1e-12)


def test_the_density_stays_within_about_a_per_cent_of_the_steam_table():
    for kpa, table in STEAM_TABLE:
        assert engine.DENSITY_10_BAR * (kpa / 1000) ** engine.DENSITY_POWER == pytest.approx(table, rel=0.0111)


def test_a_steam_expanded_too_far_brakes_at_the_end():
    # Low pressure, shut off very early, no clearance: the last part of the stroke takes work back.
    far = engine.Setup(cutoff_pct=10, pressure_bar=7, clearance_pct=0, back_bar=1.2)
    f = engine.figures(far)
    assert f"{f.end_bar:.2f}" == "0.70" and f.end_bar < far.back_bar
    # There a later cut-off is the thriftier one, even in the model.
    assert engine.steam_kg_kwh(replace(far, cutoff_pct=17)) < f.steam_kg_kwh


def test_the_piston_goes_to_and_fro_with_the_crank():
    ways = [engine.moment(PAGE, deg).way for deg in (0, 90, 180, 270)]
    assert ways == pytest.approx([0, 0.5, 1, 0.5], abs=1e-12)
    assert [engine.moment(PAGE, deg).phase for deg in (0, 60, 90, 180, 300)] == ["in", "in", "shut", "out", "out"]
    # Half a turn on, the right end does what the left end did.
    for deg in (0, 35, 90, 179):
        here, there = engine.moment(PAGE, deg), engine.moment(PAGE, deg + 180)
        assert (there.right_bar, there.left_bar) == pytest.approx((here.left_bar, here.right_bar), rel=1e-12)


def test_what_the_check_cases_say_in_words():
    for case in checks.CASES:
        assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance), case.key
    assert [f"{c.expected():.2f}" for c in checks.CASES] == ["2.40", "1.40", "3.96", "5.14", "7.87", "9.28"]
    assert [f"{c.measured():.2f}" for c in checks.CASES] == ["2.39", "1.39", "3.98", "5.23", "7.82", "9.28"]
    settings = [c.setting for c in checks.CASES]
    assert f"{settings[2]['pressure_bar']:.2f} {settings[2]['back_bar']:.2f}" == "7.24 1.17"
    assert f"{settings[3]['pressure_bar']:.2f} {settings[3]['back_bar']:.2f}" == "10.69 0.21"
    assert f"{100 * (1 - checks.CASES[4].measured() / 7.868):.1f}" == "0.6"


def test_the_figures_stand_in_the_text_as_the_sources_and_the_engine_have_them():
    root = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/steamlocomotive"
    text = json.loads((root / "de-CH.json").read_text(encoding="utf-8"))["experiments"]["steamlocomotive"]
    said = {
        ("model", "history"): ("1769", "1782", "1796"),
        ("computed", "intro"): ("55.9 cm", "76.2 cm", "11 %", "14.8 bar"),
        ("sweet", "answer"): ("21.8 kg", "11.6 kg", "30 %", "47 %"),
        # Wikipedia, "Cutoff (steam engine)": full gear is typically about 85 per cent.
        ("sweet", "price"): ("334 kN", "228", "134", "85 %"),
        ("sweet", "real"): ("1915", "32 km/h", "24 bis 42 %", "16.5 bis 16.6 kg", "17 %", "18.6 bis 18.8 kg"),
        ("sweet", "walls"): ("1.2- bis 1.8-mal",),
        ("sweet", "coal"): ("27 %", "24 statt nach 57 %", "7 %"),
    }
    for (part, key), figures in said.items():
        words = text[part][key].replace("\u00a0", " ")
        for figure in figures:
            assert figure in words, (part, key, figure)


@pytest.mark.parametrize(
    "wrong",
    [
        {"cutoff_pct": 9.9},
        {"cutoff_pct": 100.1},
        {"cutoff_pct": math.nan},
        {"pressure_bar": 6.9},
        {"pressure_bar": 17.1},
        {"clearance_pct": -0.1},
        {"clearance_pct": 15.1},
        {"back_bar": -0.1},
        {"back_bar": 1.6},
    ],
)
def test_what_is_no_engine_is_refused(wrong):
    with pytest.raises(ValueError):
        replace(PAGE, **wrong)


@pytest.mark.parametrize("way", [-0.01, 1.01, math.nan])
def test_the_way_is_a_share(way):
    with pytest.raises(ValueError):
        engine.pressure_at(PAGE, way)


@pytest.mark.parametrize("angle", [-1, 360, math.nan])
def test_the_crank_turns_once(angle):
    with pytest.raises(ValueError):
        engine.moment(PAGE, angle)
