"""The drop that jumps back: every figure the page's words state, the checks, and what the engine refuses."""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks.dropjet import CASES
from staunlabor.domain.experiments import worthington_jet as engine
from staunlabor.domain.experiments.worthington_jet import Setup, figures, moment

START = figures(Setup())
NEEDLE = figures(Setup(engine.NEEDLE_CM["water"]))


def _heights(first: float, last: float) -> list[float]:
    return [first + k / 2 for k in range(int((last - first) * 2) + 1)]


@pytest.mark.parametrize("case", CASES, ids=lambda case: case.key)
def test_each_check_holds(case):
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


def test_the_page_starts_with_the_photographed_drop():
    # Figure 3(d) is at Fr = 348.
    assert START.froude == pytest.approx(348, abs=1)
    assert START.regime == "cavity"
    assert round(START.impact_ms, 1) == 3.0
    assert round(START.crater_mm, 1) == 6.9
    assert round(START.opening_ms) == 21
    assert round(START.jet_ms, 1) == 1.4
    assert round(START.rise_cm) == 10
    assert round(START.drop_mm, 1) == 1.6
    assert round(START.drop_pct) == 5
    # "from half a metre … less than half as fast as the drop"
    assert START.times < 0.5


def test_the_needle_is_faster_than_the_drop_and_carries_next_to_nothing():
    assert NEEDLE.regime == "needle"
    assert round(NEEDLE.impact_ms, 1) == 2.0
    assert round(NEEDLE.jet_ms, 1) == 5.1
    assert round(NEEDLE.times, 1) == 2.5
    assert round(NEEDLE.drop_mm, 1) == 0.1
    assert NEEDLE.drop_pct < 0.1
    assert NEEDLE.rise_cm is None


def test_the_needle_beats_every_other_fall_on_the_page():
    fastest = max(_heights(1, 100), key=lambda h: figures(Setup(h)).jet_ms)
    assert fastest == pytest.approx(22, abs=1)
    assert NEEDLE.jet_ms > 4 * figures(Setup(100.0)).jet_ms


def test_the_regimes_of_water_begin_at_eight_twelve_and_thirty_centimetres():
    regimes = {h: figures(Setup(h)).regime for h in _heights(1, 100)}
    first = {kind: min(h for h, found in regimes.items() if found == kind) for kind in ("slow", "needle", "cavity")}
    assert first == {"slow": 8.5, "needle": 12.5, "cavity": 29.5}
    assert figures(Setup(8.0)).jet_ms == 0


def test_above_thirty_five_centimetres_the_jet_gains_nothing_from_a_higher_fall():
    jets = [figures(Setup(h)) for h in _heights(35, 100)]
    assert jets[-1].impact_ms > 1.6 * jets[0].impact_ms
    assert jets[-1].jet_ms < jets[0].jet_ms
    # "between 1.0 and 1.6 m/s; the rule says 1.3"
    assert round(min(f.jet_ms for f in jets), 1) == 1.0
    assert round(max(f.jet_ms for f in jets), 1) == 1.6
    assert round(START.rule_ms, 1) == 1.3
    # The crater's own energy keeps growing: the share falls slowly, the drop's energy fast.
    assert jets[-1].crater_mm > 1.2 * jets[0].crater_mm


def test_the_drop_off_the_tip_gets_larger_with_the_fall():
    assert figures(Setup(100.0)).drop_mm > engine.DROP_MM > START.drop_mm


def test_the_checks_words_give_the_pages_own_values():
    page = {case.key: case.measured() for case in CASES}
    assert round(page["onset"], 1) == 58.7
    assert round(page["fastest"], 1) == 3.5
    assert round(page["crater"], 1) == 6.9
    assert round(page["photo"], 2) == 1.34
    assert round(page["ethanol"], 2) == 0.63
    assert round(2 * engine.CLOCK[-1], 2) == 2.70


def test_the_scene_is_over_in_about_a_twentieth_of_a_second():
    assert START.end_ms == pytest.approx(50, abs=3)


def test_a_crater_jet_is_always_slower_than_the_drop_that_made_it():
    found = [figures(Setup(h, liquid)) for liquid in engine.LIQUIDS for h in _heights(1, 100)]
    assert all(0 < f.times < 1 for f in found if f.regime in ("slow", "cavity"))
    assert all((f.jet_ms == 0) == (f.regime == "none") for f in found)


def test_ethanols_drop_ends_slower_than_waters():
    assert round(engine.END_WATER_MS * math.sqrt(780 / 1000), 1) == 7.9


def test_the_crater_takes_between_a_third_and_a_half_of_the_energy():
    shares = [figures(Setup(h)).crater_pct for h in _heights(8.5, 100)]
    assert round(min(shares)) == 33
    assert round(max(shares)) == 47
    assert round(START.crater_pct) == 36


def _weber(setup: Setup) -> float:
    density, tension = engine.LIQUIDS[setup.liquid]
    return density * figures(setup).impact_ms ** 2 * engine.DROP_MM / 2000 / tension


def test_the_craters_formula_was_tested_on_falls_from_about_28_centimetres():
    # Lherm and Deguen, table 1: Weber numbers of 100 to 946, Froude numbers of 103 to 979, by the radius.
    assert next(h for h in _heights(1, 100) if _weber(Setup(h)) >= 100) == pytest.approx(28, abs=0.5)
    # Below, the energy the formula leaves out counts: from 1 cm the new surface alone, πR²γ, would take more than the drop has.
    low = figures(Setup(1.0))
    drop_j = 1000 * 4 / 3 * math.pi * (engine.DROP_MM / 2000) ** 3 * low.impact_ms**2 / 2
    assert math.pi * (low.crater_mm / 1000) ** 2 * 0.072 > drop_j


def test_no_share_of_the_energy_where_no_jet_forms_or_the_fit_does_not_reach():
    for liquid in engine.LIQUIDS:
        for h in _heights(1, 100):
            f = figures(Setup(h, liquid))
            assert (f.crater_pct is None) == (f.regime == "none" or 2 * f.froude < engine.FITTED_FROM)


def test_the_status_without_a_jet_names_each_liquids_bound():
    # "up to about 8 cm" in water, "less than about 2.5 cm" in ethanol.
    assert [figures(Setup(h)).regime for h in (8.0, 8.5)] == ["none", "slow"]
    assert [figures(Setup(h, "ethanol")).regime for h in (2.0, 2.5)] == ["none", "slow"]


def test_ethanol_jets_from_a_lower_fall_and_slower():
    ethanol = figures(Setup(liquid="ethanol"))
    assert round(ethanol.jet_ms, 1) == 0.9
    assert round(ethanol.rule_ms, 1) == 0.8
    assert ethanol.drop_mm is None and ethanol.drop_pct is None
    regimes = {h: figures(Setup(h, "ethanol")).regime for h in _heights(1, 100)}
    assert min(h for h, kind in regimes.items() if kind == "slow") == 2.5
    needle = figures(Setup(engine.NEEDLE_CM["ethanol"], "ethanol"))
    assert needle.regime == "needle"
    assert round(needle.times, 1) == 2.2


def test_the_rules_factor_lies_between_the_two_liquids():
    # The middles of the figures' points between Froude 300 and 650, worked out when they were read off.
    assert 7.4 < engine.RULE < 8.3
    # Drawn with the radius, the same points would stand √2 lower: about 6, as in the paper's figure 7(b).
    assert 8.3 / math.sqrt(2) == pytest.approx(6, abs=0.2)


def test_the_craters_clock_is_half_the_beta_function():
    beta = math.gamma(1 / 2) * math.gamma(5 / 8) / math.gamma(9 / 8)
    assert 2 * engine.CLOCK[-1] == pytest.approx(beta, rel=1e-4)
    assert engine.crater_share(1.0) == pytest.approx(1)
    assert engine.crater_share(0.6) == pytest.approx(engine.crater_share(1.4))
    assert engine.crater_share(0) == engine.crater_share(2) == engine.crater_share(3) == 0


def test_the_walls_keep_the_energy_the_formula_gives_them():
    # ξ·π·ρ·R³·Ṙ² + π·ρ·g·R⁴/4 is the same at every moment (divided by π·ρ).
    top = START.crater_mm / 1000
    for opened in (0.2, 0.5, 0.8):
        t = opened * START.opening_ms
        r = moment(START, t).crater_mm / 1000
        speed = (moment(START, t + 0.05).crater_mm - moment(START, t - 0.05).crater_mm) / 0.1
        assert engine.XI * r**3 * speed**2 + engine.G * r**4 / 4 == pytest.approx(engine.G * top**4 / 4, rel=2e-3)


def test_the_scene_runs_from_the_falling_drop_to_the_top_of_the_picture():
    before = moment(START, -5)
    assert before.falling_mm == pytest.approx(5 * START.impact_ms)
    assert before.crater_mm == 0 and before.tip_mm is None
    assert moment(START, START.jet_from_ms - 0.01).tip_mm is None
    born = moment(START, START.jet_from_ms)
    assert born.tip_mm == pytest.approx(-born.crater_mm)
    assert moment(START, START.end_ms).tip_mm == pytest.approx(engine.VIEW_MM)
    slow = figures(Setup(10.0))
    assert moment(slow, slow.end_ms).tip_mm == pytest.approx(10 * slow.rise_cm)
    none = figures(Setup(5.0))
    assert none.end_ms == pytest.approx(2 * none.opening_ms)
    assert moment(none, none.end_ms).tip_mm is None


@pytest.mark.parametrize(
    ("height", "liquid", "says"),
    [
        (0.9, "water", "1 to 100"),
        (101.0, "water", "1 to 100"),
        (math.nan, "water", "1 to 100"),
        (50.0, "milk", "water or ethanol"),
    ],
)
def test_other_drops_are_refused(height, liquid, says):
    with pytest.raises(ValueError, match=says):
        Setup(height, liquid)
