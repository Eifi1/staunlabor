"""When a gas will light: the engine against the figures its page states.

Asserted here: methane's 5 to 15 percent in 40 m³ as litres, propane's 840; the exact mixtures; the rule for the limits, which
hydrogen does not keep; the smell at a fifth; the fresh air from the upper limit to the lower; the litre that burns in twenty;
and the sources' figures in the words.
"""

from __future__ import annotations

import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import flammability_limits as e

pytestmark = pytest.mark.unit

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/gaslimits"


def at(gas: str, share: float = 20.0, room: float = 40.0) -> e.LimitFigures:
    return e.figures(e.Setup(gas, share, room))


def test_a_room_of_forty_cubic_metres_burns_from_two_to_six_thousand_litres_of_methane():
    f = at("methane")
    assert (round(f.lower_l), round(f.upper_l)) == (2000, 6000)
    assert round(at("propane").lower_l) == 840
    # The page's start: a fifth of the air is methane, too much to burn, and only a part of it finds oxygen.
    assert (f.verdict, f.litres, f"{f.oxygen_pct:.1f}", f"{f.burnable_pct:.1f}") == ("rich", 8000.0, "16.8", "8.4")


@pytest.mark.parametrize("name", list(e.GASES))
def test_a_gas_burns_from_its_lower_limit_to_its_upper_and_not_beyond(name: str):
    gas = e.GASES[name]
    shares = (gas.lower_pct - 0.01, gas.lower_pct, gas.upper_pct, gas.upper_pct + 0.01)
    assert [at(name, share).verdict for share in shares] == ["lean", "burns", "burns", "rich"]
    # The exact mixture lies between the limits.
    assert gas.lower_pct < at(name).exact_pct < gas.upper_pct


@pytest.mark.parametrize("name", list(e.GASES))
def test_most_gas_finds_oxygen_in_the_exact_mixture(name: str):
    exact = e.exact_pct(name)
    assert e.burnable_pct(name, exact) == pytest.approx(exact, rel=1e-12)
    assert e.burnable_pct(name, exact - 0.1) == exact - 0.1
    assert e.burnable_pct(name, exact + 0.1) < exact


def test_the_exact_mixtures_are_those_the_page_names():
    assert [f"{e.exact_pct(name):.1f}" for name in ("methane", "propane", "hydrogen")] == ["9.5", "4.0", "29.5"]
    # "A good half" of it is methane's lower limit.
    assert 0.5 < e.GASES["methane"].lower_pct / e.exact_pct("methane") < 0.55


def test_the_rule_holds_for_the_paraffins_and_not_for_hydrogen():
    f = at("methane")
    assert (f"{f.rule_lower_pct:.1f}", f"{f.rule_upper_pct:.1f}") == ("5.2", "14.8")
    for name in ("methane", "propane", "butane"):
        g, gas = at(name), e.GASES[name]
        assert g.rule_lower_pct == pytest.approx(gas.lower_pct, rel=0.06)
        assert g.rule_upper_pct == pytest.approx(gas.upper_pct, rel=0.02)
    h = at("hydrogen")
    assert (f"{h.rule_lower_pct:.0f}", f"{h.rule_upper_pct:.0f}") == ("16", "26")
    assert (e.GASES["hydrogen"].lower_pct, e.GASES["hydrogen"].upper_pct) == (4.0, 75.0)


def test_it_has_to_be_smelled_at_a_fifth_of_the_lower_limit():
    f = at("methane")
    assert (f.smell_pct, f.smell_l) == (1.0, 400.0)


def test_one_litre_can_burn_in_twenty_and_in_the_bureaus_vessel_of_a_hundred():
    assert [round(at(name).spot_l) for name in e.GASES] == [20, 48, 56, 25]
    # One litre in the bureau's hundred: a percent on average, less than it takes, and yet enough for a fifth of the vessel.
    vessel_l = 100
    assert 100 * 1 / vessel_l < e.GASES["methane"].lower_pct
    assert at("methane").spot_l / vessel_l == 0.2


def test_fresh_air_leads_from_too_much_through_the_burnable_range():
    met = [at("methane", e.aired_pct(20.0, k / 10)).verdict for k in range(20)]
    assert sorted(set(met), key=met.index) == ["rich", "burns", "lean"]
    assert f"{at('methane', 15.0).airing:.1f}" == "1.1"
    assert f"{at('hydrogen', 75.0).airing:.1f}" == "2.9"
    for name, share in (("methane", 20.0), ("butane", 60.0)):
        assert e.aired_pct(share, at(name, share).airing) == pytest.approx(e.GASES[name].lower_pct, rel=1e-12)
    # Thin enough already: no air is needed. A room full leaves a good third.
    assert at("methane", 3.0).airing == 0.0
    assert 1 / 3 < e.aired_pct(1.0, 1.0) < 0.37


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"gas": "argon"}, "no such gas"),
        ({"share_pct": 0.0}, "0.1 to 90 percent"),
        ({"share_pct": 91.0}, "0.1 to 90 percent"),
        ({"share_pct": math.nan}, "0.1 to 90 percent"),
        ({"room_m3": 9.0}, "10 to 200"),
        ({"room_m3": math.inf}, "10 to 200"),
    ],
)
def test_the_engine_refuses_what_the_page_does_not_have(change: dict, says: str):
    with pytest.raises(ValueError, match=says):
        e.Setup(**change)


@pytest.mark.parametrize("rooms", [-0.1, math.nan])
def test_air_does_not_leave_backwards(rooms: float):
    with pytest.raises(ValueError, match="naught or more"):
        e.aired_pct(20.0, rooms)


def test_the_six_checks_hold_and_are_the_ones_their_words_state():
    found = {r.key: r for r in results("gaslimits")}
    said = {"exact": "9.48", "hydrogen": "29.50", "lower": "2.1", "upper": "15.0", "smell": "400", "crossing": "1.099"}
    assert list(found) == list(said)
    for key, words in said.items():
        r = found[key]
        assert r.deviation <= r.tolerance, key
        assert r.derived == (key in ("smell", "crossing"))
        assert f"{r.expected:.{len(words.partition('.')[2])}f}" == words, key
    # What the rule gives beside the two measured limits.
    assert (f"{found['lower'].measured:.1f}", f"{found['upper'].measured:.1f}") == ("2.2", "14.8")


#: The words' figures that are a source's: Wikipedia's lower limit of methane, percent ("Flammability limit"); the year of the
#: New London school explosion (Wikipedia, "Natural gas"); the fire brigade's number and the year of the advice (the crisis
#: organisation of Basel-Stadt, its page as archived on 26 January 2021).
WIKIPEDIA_METHANE_PCT = 4.4
NEW_LONDON = 1937
FIRE_BRIGADE, ADVISED = 118, 2021


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_the_words_carry_the_sources_figures_in_every_language(code: str):
    words = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8"))["experiments"]["gaslimits"]
    limit = str(WIKIPEDIA_METHANE_PCT)
    assert (limit if code in ("de-CH", "en", "zh") else limit.replace(".", ",")) in words["computed"]["measured"]
    assert str(NEW_LONDON) in words["model"]["smell"]
    assert str(FIRE_BRIGADE) in words["model"]["advice"] and str(ADVISED) in words["model"]["advice"]
