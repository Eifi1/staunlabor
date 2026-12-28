"""A thousand million heartbeats: every figure the page's prose states, and the engine against ways of its own."""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import billionbeats as checks
from staunlabor.domain.experiments import lifetime_heartbeats as engine

PAGE = engine.Race()
#: What the page quotes: Levine's own mean and spread, thousand millions (1997), and how many people Quer and others watched (2020).
LEVINE, PEOPLE = (0.73, 0.56), "92,457"
#: The blue whale's pulse as its source reckons it (Goldbogen and others, PNAS 116, 25329, 2019): beats a minute in a dive of 5 minutes at night and in the
#: 2 minutes at the surface after it; and its ranges in the deep part of feeding dives and at the surface after them.
WHALE_DIVE, WHALE_UP = (5, 8), (2, 25)
WHALE_DEEP, WHALE_AFTER = (4, 8), (25, 37)
#: The young gorilla that the choice leaves out, kg, and a grown one's mass in AnAge.
YOUNG_GORILLA, GROWN_GORILLA = 13, 139.842
WORDS = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/billionbeats/en.json"


def total(name: str) -> float:
    return engine.figures(engine.Race(name, name)).one.total


def test_the_page_starts_at_the_birth_of_a_shrew_and_a_blue_whale():
    assert engine.Race("shrew", "bluewhale", 0.0) == PAGE
    f = engine.figures(PAGE)
    assert (f.one.rate, f.one.years, f.other.rate, f.other.years) == (835.0, 3.2, 13.0, 110.0)
    assert (f.one.beats, f.other.beats) == (0.0, 0.0)


def test_the_pulses_lie_64_fold_apart_and_the_beats_in_a_life_1_9_fold():
    f = engine.figures(PAGE)
    assert f"{f.rates_apart:.0f} {f.totals_apart:.1f}" == "64 1.9"
    assert f"{f.one.total:.2f} {f.other.total:.2f}" == "1.41 0.75"
    assert f"{f.one.total:.1f} {f.other.total:.1f}" == "1.4 0.8"


def test_the_beats_are_the_pulse_added_up_year_by_year():
    f = engine.figures(replace(PAGE, years=3.0))
    minutes = 3 * 365.25 * 24 * 60
    assert f.one.beats == pytest.approx(835 * minutes / 1e9)
    assert f.other.beats == pytest.approx(13 * minutes / 1e9)
    assert minutes / 3 == engine.YEAR_MIN == 525960


def test_a_life_that_is_over_counts_no_further():
    late = engine.figures(replace(PAGE, years=122.5))
    assert (late.one.lived, late.other.lived) == (3.2, 110.0)
    assert (late.one.beats, late.other.beats) == (late.one.total, late.other.total)
    middle = engine.figures(replace(PAGE, years=50.0))
    assert middle.one.beats == late.one.beats
    assert middle.other.beats < late.other.beats


def test_of_36_mammals_32_lie_within_a_factor_of_two_of_the_mean():
    herd = engine.herd()
    totals = {name: total(name) for name in engine.MAMMALS}
    assert len(totals) == 36
    assert herd.near == 32
    assert f"{herd.middle:.2f}" == "1.43"
    assert math.prod(totals.values()) ** (1 / 36) == pytest.approx(herd.middle)
    assert (herd.fewest, herd.most) == (totals["dromedary"], totals["human"])
    below = {name for name, beats in totals.items() if beats < herd.middle / 2}
    above = {name for name, beats in totals.items() if beats > herd.middle * 2}
    assert (below, above) == ({"beluga", "dromedary"}, {"squirrelmonkey", "human"})
    assert [f"{totals[name]:.1f}" for name in ("beluga", "dromedary", "squirrelmonkey", "human")] == [
        "0.7",
        "0.4",
        "3.7",
        "4.2",
    ]


def test_the_fowl_beats_more_often_than_every_mammal_and_man_at_80_has_2_7():
    assert f"{total('fowl'):.1f}" == "4.7"
    assert total("fowl") > engine.herd().most
    assert engine.FOWL[1] == 295.0
    assert f"{engine.figures(engine.Race('human', 'human', 80.0)).one.beats:.1f}" == "2.7"
    assert engine.MAMMALS["human"][1:] == (65.0, 122.5)
    assert max(years for _, _, years in engine.MAMMALS.values()) == engine.YEARS[1]


def test_the_mammals_stand_from_the_lightest_to_the_heaviest():
    masses = [mass for mass, _, _ in engine.MAMMALS.values()]
    assert masses == sorted(masses)
    assert (masses[0], masses[-1]) == (0.002, 70000.0)
    # The rule of the choice: within a factor of two of a grown animal.
    assert YOUNG_GORILLA < GROWN_GORILLA / 2


def test_the_laws_as_the_page_writes_them():
    at_one = engine.law(1.0)
    assert f"{at_one.rate:.0f} {at_one.years:.2f} {at_one.beats:.2f}" == "241 9.92 1.26"
    for mass in (0.002, 3.9, 6654.0, 70000.0):
        law = engine.law(mass)
        assert law.rate == pytest.approx(241 * mass**-0.25)
        assert law.years == pytest.approx(at_one.years * mass**0.209)
        assert law.beats == pytest.approx(at_one.beats * mass**-0.041)
    heavier = engine.law(16.0)
    assert heavier.rate / at_one.rate == pytest.approx(0.5)
    assert f"{heavier.years / at_one.years:.1f}" == "1.8"


def test_from_the_shrew_to_the_whale_the_laws_nearly_cancel():
    small, large = engine.law(0.002), engine.law(70000.0)
    assert round(70000 / 0.002) == 35_000_000
    assert f"{small.rate / large.rate:.0f} {large.years / small.years:.0f}" == "77 38"
    assert f"{large.beats / small.beats:.2f}" == "0.49"


def test_single_animals_stray_from_the_laws():
    mass, rate, years = engine.MAMMALS["elephant"]
    law = engine.law(mass)
    assert (mass, rate, years) == (6654.0, 41.5, 65.0)
    assert f"{law.rate:.0f} {law.years:.1f}" == "27 62.5"
    assert f"{law.years:.0f}" == "62"
    assert 1 - law.rate / rate > 1 / 3
    assert f"{engine.law(engine.MAMMALS['human'][0]).years:.1f}" == "23.5"
    assert f"{engine.law(0.017).rate:.0f}" == "667"


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"one": "unicorn"}, "no animal of that name"),
        ({"other": "Fowl"}, "no animal of that name"),
        ({"years": -0.1}, "0 to 122.5"),
        ({"years": 122.6}, "0 to 122.5"),
        ({"years": math.nan}, "0 to 122.5"),
    ],
)
def test_it_refuses_what_the_page_cannot_set(change, says):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


@pytest.mark.parametrize("mass", [0.0, -1.0, math.inf, math.nan])
def test_no_mammal_is_without_a_mass(mass):
    with pytest.raises(ValueError, match="has a mass"):
        engine.law(mass)


def test_what_the_check_cases_say_in_words():
    by_hand = [f"{c.expected():.{d}f}" for c, d in zip(checks.CASES, (0, 0, 0, 0, 3, 3), strict=True)]
    assert by_hand == ["710", "65", "1", "12", "0.752", "0.491"]
    for case in checks.CASES:
        assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance), case.key
    off = {c.key: c.measured() / c.expected() - 1 for c in checks.CASES}
    assert f"{off['mouse']:.0%} {off['elephant']:.0%} {off['levine']:.0%}" == "-6% -4% 43%"
    assert f"{engine.figures(engine.Race('shrew', 'human')).rates_apart:.1f}" == "12.8"
    assert 13 * 60 * 24 * 365.25 * 110 == 752122800
    # Levine's count of animals, about half of ours.
    assert f"{LEVINE[0] / engine.herd().middle:.1f}" == "0.5"


def test_the_page_quotes_the_sources_counts():
    page = json.loads(WORDS.read_text(encoding="utf-8").replace("\u00a0", " "))["experiments"]["billionbeats"]
    assert PEOPLE in page["computed"]["added"]
    assert f"a gorilla of {YOUNG_GORILLA} kg" in page["computed"]["chosen"]
    assert f"{len(engine.MAMMALS) - 2} species" in page["computed"]["chosen"]
    whale = page["computed"]["left_out"]
    assert f"a short dive at night ({WHALE_DIVE[1]}) and the time at the surface ({WHALE_UP[1]})" in whale
    assert "{} to {}, at the surface".format(*WHALE_DEEP) in whale and "{} to {}.".format(*WHALE_AFTER) in whale
    (dive_min, dive), (up_min, up) = WHALE_DIVE, WHALE_UP
    assert round((dive_min * dive + up_min * up) / (dive_min + up_min)) == engine.MAMMALS["bluewhale"][1] == 13
    assert "{} billion with his animals, with a spread of {}".format(*LEVINE) in page["computed"]["levine"]
