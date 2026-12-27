"""Does hot water freeze before cold? (``mpemba``): every figure the page, its checks and its section in the docs state, from the
engine: the first runs of the start, the chances, what evaporates, the lid and the glass wall, the measured beaker; and that the
cold water is first to 0 °C at every setting tried."""

from __future__ import annotations

import json
import math
import re
from dataclasses import replace
from itertools import product
from pathlib import Path

import pytest

from staunlabor.domain.checks import mpemba as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import mpemba_effect as e

pytestmark = pytest.mark.unit

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/mpemba"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
PAGE = e.Setup()
STILL = replace(PAGE, below_k=0.0)
"""The page's two beakers, both beginning to freeze at 0 °C."""
MEASURED_S = {21.8: 6397, 57.3: 9504, 84.7: 10_812}
"""Burridge and Linden (2016): the seconds to 0 °C, by the temperature at the start."""
SETUPS = [
    e.Setup(hot, cold, air, wall, lid, min(12.0, -air - e.ABOVE_AIR_K))
    for hot, cold, air, wall, lid in product((*e.HOT_C, 90.0), (*e.COLD_C, 35.0), e.AIR_C, e.WALL_W_M2K, (False, True))
]


def test_the_page_s_start():
    assert (PAGE.hot_c, PAGE.cold_c, PAGE.air_c, PAGE.wall_w_m2k, PAGE.lid, PAGE.below_k) == (90, 35, -18, 0, False, 12)
    assert (e.RUNS, e.STEPS, e.DRAWS) == (20, 240, 200)


def test_the_first_experiments_of_the_start():
    won = [
        (f.hot.first_min < f.cold.first_min, f.hot.solid_min < f.cold.solid_min)
        for f in (e.figures(PAGE, k) for k in range(4))
    ]
    assert won == [(False, False), (True, True), (False, False), (False, True)]
    second = e.figures(PAGE, 1)
    # The preview, 17 s for this experiment: an hour in at first; after 4.5 s the hot water has ice and the cold one is still liquid.
    end = second.cold.solid_min
    assert 55 < 0.05 * end < 70
    assert second.hot.first_min < (0.05 + 4.5 / 17) * end < second.cold.first_min


def test_the_chances_and_the_series():
    f = e.figures(PAGE, 0)
    assert f"{100 * f.chance_first:.0f}" == "34" and f"{100 * f.chance_solid:.0f}" == "72"
    assert len(f.series) == 20
    assert [sum(won[row] for won in f.series) for row in (0, 1)] == [8, 16]


def test_a_series_is_the_same_whichever_experiment_is_shown():
    assert e.figures(PAGE, 0).series == e.figures(PAGE, 19).series
    for run in range(e.RUNS):
        f = e.figures(PAGE, run)
        assert f.series[run] == (f.hot.first_min < f.cold.first_min, f.hot.solid_min < f.cold.solid_min)


def test_without_supercooling_the_hot_water_is_all_ice_first_by_18_minutes():
    f = e.figures(STILL, 0)
    assert (round(f.hot.solid_min), round(f.cold.solid_min)) == (1146, 1164)
    lead = f.cold.solid_min - f.hot.solid_min
    assert round(lead) == 18 and round(f.cold.solid_min / 60) == 19
    assert f"{100 * lead / f.cold.solid_min:.1f}" == "1.6"
    assert f"{100 * f.hot.lost_end:.0f}" == "12" and f"{100 * f.cold.lost_end:.0f}" == "5"


def test_with_a_lid_the_hot_water_is_216_minutes_later():
    f = e.figures(replace(STILL, lid=True), 0)
    assert round(f.hot.solid_min - f.cold.solid_min) == 216
    assert f.hot.lost_end == f.cold.lost_end == 0.0


def test_against_ordinary_cold_water_the_hot_water_loses():
    """The lead hangs on the cold water's 35 °C: from 20 °C it is done 22 minutes before the hot, and mostly with supercooling too."""

    def behind(cold_c: float) -> float:
        f = e.figures(replace(STILL, cold_c=cold_c), 0)
        return f.hot.solid_min - f.cold.solid_min

    assert round(behind(20.0)) == 22
    assert behind(25.0) > 0 > behind(30.0)
    assert f"{100 * e.figures(replace(PAGE, cold_c=20.0), 0).chance_solid:.0f}" == "29"


def test_glass_walls_take_the_lead_away():
    f = e.figures(replace(STILL, wall_w_m2k=4.5), 0)
    assert (round(f.hot.solid_min), round(f.cold.solid_min)) == (731, 723)


def test_the_start_chart_s_three_beakers():
    """In per cent of 35 °C: under the lid ever longer, through glass nearly even, open and insulated below zero in the end."""

    def percents(**change: object) -> dict[float, float]:
        rows = {start: solid for start, _, solid in e.sweep(replace(PAGE, **change))}
        return {start: 100 * (solid / rows[35.0] - 1) for start, solid in rows.items()}

    foam, glass, lid = percents(), percents(wall_w_m2k=4.5), percents(lid=True)
    assert foam[95.0] < -1.5 and foam[60.0] > 0
    assert 0 < glass[95.0] < 3
    assert list(lid.values()) == sorted(lid.values())
    assert all(-16 < percent < 16 for curve in (foam, glass, lid) for percent in curve.values())


@pytest.mark.parametrize("setup", SETUPS)
def test_the_cold_water_is_always_first_to_zero(setup: e.Setup):
    f = e.figures(setup, 0)
    assert f.cold.zero_min < f.hot.zero_min


def test_the_measured_beaker_within_five_percent():
    off = {}
    for start, seconds in MEASURED_S.items():
        s = replace(STILL, wall_w_m2k=4.5, **({"hot_c": start} if start >= 40 else {"cold_c": start}))
        f = e.figures(s, 0)
        off[start] = 60 * (f.hot if start >= 40 else f.cold).zero_min / seconds - 1
    assert max(map(abs, off.values())) < 0.05
    assert f"{100 * max(map(abs, off.values())):.0f}" == "4"


def test_newton_alone_could_not_meet_both_measured_times():
    newton = math.log((84.7 + 18) / 18) / math.log((21.8 + 18) / 18)
    assert newton > 1.25 * MEASURED_S[84.7] / MEASURED_S[21.8]


def test_the_ice_at_once_and_the_heat_of_freezing():
    assert f"{e.WATER_J_KG_K * 8 / e.FUSION_J_KG:.1f}" == "0.1"
    assert f"{e.FUSION_J_KG / e.WATER_J_KG_K:.0f}" == "80"


def test_the_curve_jumps_to_zero_with_the_first_ice():
    for cup in (e.figures(PAGE, 1).hot, e.figures(PAGE, 1).cold):
        assert cup.curve[0][0] == 0.0
        times = [at for at, _ in cup.curve]
        assert times == sorted(times)
        assert cup.zero_min <= cup.first_min < cup.solid_min
        assert cup.ice_share == pytest.approx(-e.WATER_J_KG_K * cup.freezes_c / e.FUSION_J_KG, rel=1e-9)


@pytest.mark.parametrize(
    "change",
    [
        {"hot_c": 39.0},
        {"cold_c": 40.0},
        {"air_c": -4.0},
        {"wall_w_m2k": 11.0},
        {"below_k": 16.0},
        {"air_c": -5.0, "below_k": 5.0},
        {"seed": -1},
    ],
)
def test_out_of_bounds_is_refused(change: dict[str, float]):
    with pytest.raises(ValueError):
        e.figures(replace(PAGE, **change), 0)


@pytest.mark.parametrize("run", [-1, 20])
def test_an_experiment_outside_the_series_is_refused(run: int):
    with pytest.raises(ValueError):
        e.figures(PAGE, run)


def test_the_checks_hold():
    shown = {r.key: r for r in results("mpemba")}
    assert set(shown) == {case.key for case in checks.CASES} and len(shown) == 6
    assert all(r.deviation <= r.tolerance for r in shown.values())


def test_the_checks_figures():
    f = e.figures(e.Setup(hot_c=80.0, air_c=-6.5, below_k=0.0), 0)
    assert f"{100 * f.hot.lost_zero:.0f}" == "8"
    assert f"{checks._LIDDED + 4.5 * checks._SIDE:.2f}" == "0.17"


def _numbers(code: str, part: str, key: str) -> set[str]:
    """The numbers of a text, with decimal points and nothing between the thousands."""
    text = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8"))["experiments"]["mpemba"][part][key]
    text = re.sub(r"(?<=\d)[\u00a0\u202f ](?=\d{3}(?!\d))", "", text)
    text = re.sub(r"(?<=\d),(?=\d)", "" if code in ("en", "zh") else ".", text)
    return set(re.findall(r"\d+(?:\.\d+)?", text))


@pytest.mark.parametrize("code", CODES)
def test_the_model_s_figures_stand_in_every_language(code: str):
    """The figures the tests above work out, each in the sentence that states it."""
    stated = {
        ("sweet", "water"): {"90", "35", "20", "1146", "1164", "18", "19", "216", "22"},
        ("model", "evaporation"): {"12", "5"},
        ("model", "measured"): {"5", *(f"{start:g}" for start in MEASURED_S), *map(str, MEASURED_S.values())},
        ("model", "left_out"): {"4", "1.6"},
    }
    for (part, key), figures in stated.items():
        assert figures <= _numbers(code, part, key), (part, key)


@pytest.mark.parametrize("code", CODES)
def test_figures_that_only_quote_the_sources(code: str):
    # Jeng (physics/0512262): "reintroduced to the modern scientific community by Erasto Mpemba, a secondary school student in
    # Tanzania, in 1963", and "E. B. Mpemba and D. G. Osborne, 'Cool?,' Phys. Educ. 4, 172-175 (1969)".
    # Burridge and Linden (2016) on that paper: "report cooling a sample from 90 °C to freezing point in 30 minutes while a sample
    # at 20 °C took 100 minutes to cool to freezing point"; on the thermometer: "if in any particular set of experiments the
    # vertical position of the temperature measurements were incorrect, by just 1 cm, then … one could (again, quite incorrectly)
    # conclude that the Mpemba had been observed".
    assert {"1963", "1969", "30", "90", "100", "20", "1"} <= _numbers(code, "sweet", "history")
    # Brownridge (arXiv:1003.3185): "hot water froze before cooler water 28 times in 28 attempts … we selected vials 2 and 5 from
    # Fig. 19 because of the ~5.5 °C difference in their mean spontaneous freezing temperatures".
    assert {"28", "5.5", "2025"} <= _numbers(code, "sweet", "open")
    # Burridge and Linden, Methods: "three samples of water each of mass 400 g".
    assert {"2016", "400"} <= _numbers(code, "model", "measured")
