"""Bread dough rises (the page ``dough``): the figures its texts state, the closed forms against the pull on a wall stepped through,
the status line's phases, the refusals and the check cases."""

import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import dough as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import gluten_dough as engine
from staunlabor.domain.experiments.gluten_dough import Dough, limit, state

PAGE = Dough()
#: The stiffening the page's buttons set: none, and as measured on the wheats Vivant and Hereward.
NONE, VIVANT, HEREWARD, GLUTEN = 0.0, 1.6, 1.8, 2.0
#: Sliwinski, chapter III, table 3, biaxial: the stiffening and how the stress grows with the pace; table 1: loaf volumes, cm³/g.
MEASURED = {"Vivant": (1.6, 0.24), "A6/13": (1.6, 0.33), "Hereward": (1.8, 0.22)}
LOAVES = {"Vivant": 6.6, "A6/13": 7.5, "Hereward": 7.2}
WORDS = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/dough/de-CH.json"


def _said(part: str, key: str) -> str:
    return json.loads(WORDS.read_text(encoding="utf-8"))["experiments"]["dough"][part][key].replace("\u00a0", " ")


def test_the_page_starts_with_vivants_dough_and_fifteen_grams_of_yeast() -> None:
    assert (PAGE.stiffening, PAGE.thinner_pct, PAGE.yeast_g) == (VIVANT, 1, 15)
    assert (engine.FLOUR_G, engine.WATER_G) == (500, 300)
    fresh = state(PAGE, 0)
    assert round(fresh.volume_l, 2) == 0.71
    assert fresh.rise == pytest.approx(1)
    assert fresh.gas_share == pytest.approx(0.1)
    assert round(fresh.wall_um) == 372


def test_a_gram_of_yeast_gives_seventy_five_millilitres_an_hour() -> None:
    assert round(engine.GAS_ML_G_H) == 75
    assert round(state(PAGE, 1).made_l, 1) == 1.1
    assert round(state(PAGE, 4).made_l, 1) == 4.5
    assert round(state(PAGE, 4).sugar_g) == 16


def test_the_first_gas_dissolves_for_eleven_minutes() -> None:
    ends = limit(PAGE)
    assert round(60 * ends.from_h) == 11
    assert round(state(PAGE, 1).dissolved_l, 2) == 0.21
    assert state(PAGE, 0.18).phase == "dissolving"
    assert state(PAGE, 0.18).rise == pytest.approx(1)
    assert state(PAGE, 0.2).phase == "rising"


@pytest.mark.parametrize(("stiffening", "rise"), [(NONE, 1.2), (VIVANT, 3.6), (HEREWARD, 4.2), (GLUTEN, 4.6)])
def test_the_more_a_dough_stiffens_the_further_it_rises(stiffening: float, rise: float) -> None:
    assert round(limit(Dough(stiffening)).rise, 1) == rise


def test_with_each_flours_own_pace_the_third_comes_out_ahead(monkeypatch: pytest.MonkeyPatch) -> None:
    assert MEASURED["Vivant"][1] == engine.PACE
    rises = {}
    for flour, (stiffening, pace) in MEASURED.items():
        monkeypatch.setattr(engine, "PACE", pace)
        rises[flour] = limit(Dough(stiffening)).rise
    assert {flour: round(rise, 1) for flour, rise in rises.items()} == {"Vivant": 3.6, "A6/13": 4.2, "Hereward": 4.1}
    # In the order of the loaves baked.
    assert sorted(rises, key=rises.__getitem__) == sorted(LOAVES, key=LOAVES.__getitem__)
    assert "das dritte im Modell auf das 4.2-Fache und Hereward auf das 4.1-Fache" in _said("sweet", "more")
    assert "0.22 (Hereward) und 0.33" in _said("model", "stiffens")


def test_fresh_bubbles_lie_closer_together_than_the_reckoned_wall_is_thick() -> None:
    # A hundred in a cubic millimetre, a tenth of it gas: on a cubic lattice, and packed as closely as can be.
    spacing_um = 1000 * (1 / engine.BUBBLES_MM3) ** (1 / 3)
    across_um = 2000 * (3 * 0.1 / engine.BUBBLES_MM3 / (4 * math.pi)) ** (1 / 3)
    gaps = [spacing_um - across_um, 2 ** (1 / 6) * spacing_um - across_um]
    assert [round(gap, -1) for gap in gaps] == [90, 120]
    assert "372 µm" in _said("computed", "granule")
    assert "90 bis 120 µm" in _said("computed", "granule")


def test_the_first_wall_tears_after_1_8_hours_and_the_rest_gets_away() -> None:
    ends = limit(PAGE)
    assert round(ends.hours, 1) == 1.8
    before, after = state(PAGE, ends.hours - 1e-9), state(PAGE, ends.hours)
    assert (before.phase, after.phase) == ("rising", "leaking")
    assert after.volume_l == pytest.approx(before.volume_l)
    assert before.thin_um == pytest.approx(engine.GRANULE_UM, abs=1e-5)
    assert (after.thin_um, round(after.wall_um), round(after.volume_l, 1)) == (0, 41, 2.6)
    late = state(PAGE, 4)
    assert late.rise == pytest.approx(ends.rise)
    assert round(late.lost_l, 1) == 2.4
    # More than half of all the gas.
    assert late.lost_l > late.made_l / 2


@pytest.mark.parametrize("hours", [0.1, 0.7, 1.5, 3.0, 4.0])
@pytest.mark.parametrize("dough", [PAGE, Dough(0.0), Dough(2.4, 0.5, 20.0), Dough(1.8, 10.0, 2.5)])
def test_no_gas_is_lost_from_the_books(dough: Dough, hours: float) -> None:
    now = state(dough, hours)
    grown = now.volume_l - state(dough, 0).volume_l
    assert now.made_l == pytest.approx(now.dissolved_l + grown + now.lost_l, abs=1e-12)
    assert now.lost_l >= 0


def test_a_dough_without_stiffening_tears_while_its_walls_are_still_thick() -> None:
    dough = Dough(NONE)
    torn = state(dough, limit(dough).hours)
    assert round(torn.wall_um) == 173
    assert round(torn.wall_um / engine.GRANULE_UM, 1) == 5.8


def test_with_more_uneven_walls_every_dough_tears_sooner() -> None:
    for stiffening in (NONE, VIVANT, HEREWARD, GLUTEN, 2.4):
        rises = [limit(Dough(stiffening, thinner)).rise for thinner in (0.5, 1, 3, 10)]
        assert rises == sorted(rises, reverse=True)
    assert round(limit(Dough(VIVANT, 3)).rise, 1) == 2.3


@pytest.mark.parametrize("stiffening", [0.0, 0.9, 1.6, 1.8, 2.0, 2.4])
@pytest.mark.parametrize("thinner_pct", [0.5, 1.0, 10.0])
def test_the_thin_spot_follows_from_equal_pull(stiffening: float, thinner_pct: float) -> None:
    dough = Dough(stiffening, thinner_pct)
    wall_um, share = state(dough, 0).wall_um, 1 - thinner_pct / 100
    end = math.log(share * wall_um / engine.GRANULE_UM) / 2
    wall, steps = 0.0, 40_000
    for k in range(steps):
        # Half a step on, by Euler, then the whole step with the pace found there.
        def pace(thin: float, around: float) -> float:
            pull = share * math.exp((stiffening - 2) * (thin - around))
            return pull ** (1 / engine.PACE)

        h, thin = end / steps, k * end / steps
        wall += h * pace(thin + h / 2, wall + h / 2 * pace(thin, wall))
    assert limit(dough).rise == pytest.approx(0.9 + 0.1 * math.exp(3 * wall), rel=1e-6)


def test_a_standard_doughs_gas_makes_it_three_and_a_half_times_as_big() -> None:
    # 400 mL for 100 g of flour (Curr. Res. Food Sci. 2026, 101573: "standard conditions for bread making").
    dough = Dough(HEREWARD)
    now = state(dough, 2.0 / state(dough, 1).made_l)
    assert now.made_l == pytest.approx(2.0)
    assert round(now.rise, 1) == 3.5


def test_what_the_engine_refuses() -> None:
    for name, value in (("stiffening", 2.5), ("thinner_pct", 0.4), ("yeast_g", math.nan)):
        with pytest.raises(ValueError, match=name):
            Dough(**{name: value})
    for hours in (-0.1, 4.1, math.nan):
        with pytest.raises(ValueError, match="hours"):
            state(PAGE, hours)


def test_the_check_cases_hold() -> None:
    checked = {r.key: r for r in results("dough")}
    assert list(checked) == [case.key for case in checks.CASES]
    assert all(r.deviation <= r.tolerance for r in checked.values())
    assert checked["safe"].measured == pytest.approx(2.0)
    assert checked["dissolved"].expected == pytest.approx(218.1, abs=0.05)
    assert checked["dissolved"].measured == pytest.approx(213.1, abs=0.05)
    assert checked["share"].measured == pytest.approx(77.5, abs=0.01)
    assert checked["sugar"].expected == pytest.approx(16.3, abs=0.05)
    assert checked["wall"].expected == pytest.approx(372, abs=0.5)
    assert checked["tear"].expected == pytest.approx(3.62, abs=0.005)
