"""The fish and its bubble of gas (the page ``fishbladder``): the figures its texts state, Boyle's law and the one depth of balance, the
gas that comes and goes against a plain stepping of the equations, the status line's cases, the refusals and the checks."""

import json
import math
import re
from dataclasses import astuple, replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import fishbladder as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import swim_bladder as engine
from staunlabor.domain.experiments.swim_bladder import Fish, after, figures

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/fishbladder"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
HOME = Fish()
PULLED = Fish(30, 10)


def _words(code: str) -> dict[str, dict[str, str]]:
    text = (LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    words: dict[str, dict[str, str]] = json.loads(text)["experiments"]["fishbladder"]
    return words


def _gas_ml_min(fish: Fish) -> float:
    """What goes or comes, ml a minute at one atmosphere."""
    shown = figures(fish)
    return abs(shown.drift_m_h) / 10 * shown.right_ml / 60


def test_the_page_starts_with_a_fish_in_balance_at_thirty_metres() -> None:
    shown = figures(HOME)
    assert astuple(HOME) == (30, 30)
    assert (shown.zone, shown.ratio, shown.lift_n, shown.hours, shown.drift_m_h) == ("balanced", 1, 0, 0, 0)
    assert shown.slow_rise_h is None
    assert engine.MASS_KG == 2 and (engine.WATER_KG_M3, engine.FLESH_KG_M3) == (1026, 1081)
    assert f"{shown.right_ml:.0f}" == "99"


def test_the_right_bladder_makes_the_fish_as_dense_as_the_water() -> None:
    bladder = figures(HOME).right_ml * 1e-6
    whole = engine.MASS_KG / engine.FLESH_KG_M3 + bladder
    assert engine.MASS_KG / whole == pytest.approx(engine.WATER_KG_M3)
    assert f"{100 * bladder / whole:.1f}" == "5.1"


def test_pulled_up_to_ten_metres_the_bladder_doubles() -> None:
    shown = figures(PULLED)
    assert (figures(HOME).pressure_atm, shown.pressure_atm, shown.ratio) == (4, 2, 2)
    assert f"{shown.bladder_ml:.0f} {shown.lift_n:.1f} {shown.lift_g:.0f}" == "198 1.0 102"
    assert shown.zone == "stranded"


@pytest.mark.parametrize("balance", [0.0, 10.0, 30.0, 60.0, 100.0])
def test_there_is_one_depth_of_balance_and_it_does_not_keep_itself(balance: float) -> None:
    """Above it every push is upwards and below it downwards: away from the balance on both sides."""
    for depth in range(101):
        lift = figures(Fish(balance, float(depth))).lift_n
        assert math.copysign(1, lift) == math.copysign(1, balance - depth) if depth != balance else lift == 0


def test_how_far_up_the_perchs_measure_reaches() -> None:
    assert 10 - figures(Fish(10, 10)).perch_top_m == pytest.approx(3.2)
    assert 60 - figures(Fish(60, 60)).perch_top_m == pytest.approx(11.2)
    assert engine.PERCH_DROP == 0.16 and engine.EASY == (0.89, 1.06)
    assert figures(Fish(0, 0)).perch_top_m == figures(Fish(0, 0)).easy_top_m == 0


def test_losing_gas_is_fast_and_refilling_slow() -> None:
    assert f"{figures(PULLED).hours:.1f}" == "6.3" and f"{figures(PULLED).hours * 60:.0f}" == "379"
    assert f"{figures(Fish(10, 30)).hours:.0f}" == "41"
    assert f"{figures(Fish(30, 0)).hours:.0f}" == "50"
    assert f"{_gas_ml_min(PULLED):.2f}" == "0.52"
    assert f"{_gas_ml_min(Fish(10, 30)):.2f}" == "0.08"
    assert f"{figures(Fish(10, 30)).drift_m_h:.2f}" == "0.48"
    # At every depth of the page, not only at these.
    for depth in range(1, 100):
        up, down = figures(Fish(100, float(depth))), figures(Fish(0, float(depth)))
        assert -up.drift_m_h > down.drift_m_h > 0


def test_the_blood_assumed_gives_the_papers_deepest_refilling() -> None:
    """The gland's gas, the same at any depth, against the leak that grows with it: equal 533 m down."""
    assert engine.BLOOD_ML_MIN == 26.6
    area = 0.0176137  # m², a spheroid of 99.2 ml ten times as long as wide
    leak = engine.WALL_M_ATM_S * area * 6e7
    assert f"{leak:.4f}" == "0.0016"
    gland = 26.6 * 0.10 * 0.10 * 0.20 / 0.63
    assert f"{10 * gland / leak:.0f}" == "533"
    assert _gas_ml_min(Fish(0, 100)) == pytest.approx(gland - 10 * leak, rel=1e-5)


def test_the_hours_pass_evenly_at_one_depth_and_end_in_balance() -> None:
    whole = figures(PULLED).hours
    half = after(PULLED, whole / 2)
    assert half.balance_m == pytest.approx(20) and half.depth_m == 10
    assert figures(half).hours == pytest.approx(whole / 2)
    assert after(PULLED, whole) == after(PULLED, 1000) == Fish(10, 10)
    assert after(after(PULLED, 1.5), 2.5).balance_m == pytest.approx(after(PULLED, 4).balance_m)
    assert after(PULLED, 0) == PULLED and after(HOME, 5) == HOME


def test_the_slow_rise_against_small_steps() -> None:
    """The balance follows the gas and the fish follows the balance, a second at a time."""
    depth, seconds = 30.0, 0
    while depth > 10:
        depth += (
            figures(Fish(30.0, depth)).drift_m_h / 3600
            if depth < 30
            else figures(Fish(30.0, 29.999999)).drift_m_h / 3600
        )
        seconds += 1
    slow = figures(PULLED).slow_rise_h
    assert slow == pytest.approx(seconds / 3600, rel=1e-3)
    assert f"{slow:.1f}" == "3.8"


@pytest.mark.parametrize(
    ("fish", "zone"),
    [
        (Fish(30, 29), "easy"),
        (Fish(30, 34.9), "easy"),
        (Fish(30, 35), "heavy"),
        (Fish(30, 27.7), "light"),
        (Fish(30, 23.6), "light"),
        (Fish(30, 23.5), "stranded"),
        (Fish(0, 0), "balanced"),
        (Fish(0, 100), "heavy"),
        (Fish(100, 0), "stranded"),
    ],
)
def test_the_status_lines_cases(fish: Fish, zone: str) -> None:
    shown = figures(fish)
    assert shown.zone == zone
    assert shown.hours >= 0
    assert (shown.slow_rise_h is None) == (fish.balance_m <= fish.depth_m)


@pytest.mark.parametrize("value", [-0.1, 100.1, math.nan, math.inf])
@pytest.mark.parametrize("name", ["balance_m", "depth_m"])
def test_what_is_out_of_bounds_is_refused(name: str, value: float) -> None:
    with pytest.raises(ValueError, match=f"{name} must be 0 to 100"):
        replace(HOME, **{name: value})


@pytest.mark.parametrize("hours", [-1.0, math.nan])
def test_hours_are_naught_or_more(hours: float) -> None:
    with pytest.raises(ValueError, match="hours must be naught or more"):
        after(PULLED, hours)


def test_the_figures_from_the_sources_stand_in_their_quotes() -> None:
    quotes = " ".join(source.quote for case in checks.CASES for source in case.sources)
    for words in ("0.3 to 0.8", "30–70%", "in two cases", "a third of them", "533 m", "89 and 106%", "a 16%", "a 33 %"):
        assert words in quotes, words
    # What large cod do is no check's figure: the engine quotes it.
    assert "70–90% of the lift from the swimbladder" in (engine.__doc__ or "")


@pytest.mark.parametrize("code", CODES)
def test_every_language_states_the_same_figures(code: str) -> None:
    words = _words(code)
    point = "," if code in ("es", "fr", "it", "hu") else "."
    stated = {
        ("at", "fish"): ["2", "30", "99"],
        ("sweet", "shallow"): ["10", "3.2", "60", "11.2"],
        ("sweet", "asymmetry"): ["30", "10", "6.3", "41"],
        ("model", "numbers"): ["1026", "1081", "99", "5.1"],
        ("model", "boyle"): ["30", "10", "4", "2", "99", "198"],
        ("model", "push"): ["198", "1.0", "102"],
        ("model", "rates"): ["0.52", "0.08", "50"],
        ("model", "fins"): ["89", "106", "16", "33", "70", "90", "1952"],
        ("model", "nature"): ["0.3", "0.8", "0.48", "30", "70"],
        ("computed", "slow"): ["30", "10", "3.8"],
        ("computed", "blood"): ["26.6", "533"],
        ("symbols", "G"): ["0.0016"],
    }
    for (part, key), wanted in stated.items():
        found = set(re.findall(rf"\d+(?:\{point}\d+)?", words[part][key]))
        assert {figure.replace(".", point) for figure in wanted} <= found, f"{part}.{key}"


def test_the_checks_hold() -> None:
    shown = results("fishbladder")
    assert [r.key for r in shown] == ["right", "doubled", "easy", "sinking", "perch", "hours"]
    for r in shown:
        assert r.deviation <= r.tolerance, r.key
    assert [f"{r.expected:.4g}" for r in shown] == ["99.18", "198.4", "114", "0.55", "23.6", "6.314"]
    assert [f"{r.measured:.4g}" for r in shown] == ["99.18", "198.4", "113.6", "0.4821", "23.6", "6.314"]
