"""Protected without a jab: the engine against the counting its page states.

Every figure in the page's sentences is asserted here: the thresholds for measles and flu, the town's outbreaks with 80, 90 and 95 %
vaccinated, scattered and in groups, and what the page quotes of Truelove et al. and of the World Health Organization, as the sources
have it.
"""

from __future__ import annotations

import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import herd_immunity as e
from staunlabor.domain.experiments import herdimmunity_hundred as hundred
from staunlabor.domain.experiments import herdimmunity_outbreak as outbreak
from staunlabor.domain.experiments import herdimmunity_reproduction as reproduction
from staunlabor.domain.experiments import herdimmunity_tenths as tenths
from staunlabor.domain.experiments import herdimmunity_threshold as threshold
from staunlabor.domain.experiments import herdimmunity_town as town

pytestmark = pytest.mark.unit

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales"

#: Truelove et al. 2019: R and the threshold in percent, scattered and strongly clustered, at R₀ = 15 and 95 % immune; Ohio 2014: the
#: cases, and the least share vaccinated among the state's kindergarteners, percent.
TRUELOVE = {"R": (0.75, 1.29), "Vc": (93, 96)}
OHIO = (380, 92)
#: Chowell et al. 2008: R_p of the seasonal flu, among people partly immune, and its 95 % interval.
CHOWELL = (1.3, (1.2, 1.4))
#: The World Health Organization's least coverage with two doses, percent.
WHO = 95


def words(code: str = "en") -> dict:
    text = (LOCALES / f"exhibits/herdimmunity/{code}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    return json.loads(text)["experiments"]["herdimmunity"]


def told(text: str, *figures: str) -> None:
    assert [figure for figure in figures if figure not in text] == []


def ill_percent(setup: e.Setup) -> float:
    unprotected = town(setup.vaccinated, setup.clustered)
    sizes = hundred(setup, unprotected)
    return 100 * sum(sizes) / len(sizes) / len(unprotected)


def test_the_threshold_is_the_one_the_page_gives_for_measles_and_flu():
    measles = [round(100 * threshold(r0)) for r0 in (*e.MEASLES_RANGE, e.MEASLES_R0)]
    flu = [round(100 * threshold(r0)) for r0 in (*e.FLU_RANGE, e.FLU_R0)]
    assert (measles, flu) == ([92, 94, 93], [17, 29, 23])
    assert (e.FLU_R0, e.FLU_RANGE) == CHOWELL
    text = words()["model"]["threshold_numbers"]
    told(text, "12 to 18", "92 to 94 %", "1.3", "1.2 to 1.4", "23 %", "17 and 29 %")
    card = json.loads((LOCALES / "en.json").read_text(encoding="utf-8"))["experiments"]["exhibits"]["herdimmunity"]
    told(card["summary"], "93 in 100")


def test_a_vaccine_that_protects_95_in_100_needs_a_good_98_percent():
    needed = 100 * threshold(e.MEASLES_R0) / 0.95
    assert 98 < needed < 98.5
    told(words()["model"]["effect_numbers"], "95 of 100", "98 %", "93 %")


def test_the_town_is_the_one_the_page_describes():
    assert (e.SIDE, e.PEOPLE, len(e.QUARTERS), e.NEAR_SHARE, (2 * e.REACH + 1) ** 2 - 1) == (40, 1600, 4, 0.8, 48)
    told(words()["computed"]["town"], "40 by 40", "8 in 10", "48 people", "four groups")
    told(words()["at"]["town"], "1600 people")


@pytest.mark.parametrize("vaccinated", [0.0, 0.5, 0.95, 0.99])
@pytest.mark.parametrize("clustered", [0.0, 0.35, 1.0])
def test_the_unprotected_are_as_many_wherever_they_live(vaccinated: float, clustered: float):
    unprotected = town(vaccinated, clustered)
    assert len(set(unprotected)) == round(1600 * (1 - vaccinated))
    assert unprotected == sorted(unprotected)


def test_the_groups_stand_round_the_four_middles():
    # Eighty in four groups: each within a circle of 20 to 25 places, radius under 3.
    for place in town(0.95, 1.0):
        assert min(math.hypot(place % 40 - x, place // 40 - y) for x, y in e.QUARTERS) < 3


def test_people_in_groups_meet_more_unprotected_ones_though_as_many_are_vaccinated():
    met = [reproduction(e.Setup(vaccinated=0.95, clustered=c), town(0.95, c)) for c in (0.0, 1.0)]
    assert [round(value, 2) for value in met] == [0.73, 4.53]
    told(words()["model"]["met_numbers"], "95 %", "0.73", "4.53", "extreme case")
    # Far more than Truelove's strong clustering.
    assert (round(met[1] / met[0]), round(TRUELOVE["R"][1] / TRUELOVE["R"][0], 1)) == (6, 1.7)
    told(words()["sweet"]["clusters"], "in this model", "extreme case", "about 6 times")
    told(words()["sweet"]["truelove"], "only 1.7 times")


def test_where_everyone_meets_alike_only_the_share_counts():
    met = {reproduction(e.Setup(vaccinated=0.95, clustered=c, meet="anyone"), town(0.95, c)) for c in (0.0, 0.5, 1.0)}
    assert met == {15 * (79 / 1599)}
    scattered, grouped = (ill_percent(e.Setup(vaccinated=0.95, clustered=c, meet="anyone")) for c in (0.0, 1.0))
    assert abs(scattered - grouped) < 0.5


def test_so_many_of_the_unprotected_fall_ill_in_the_mean_of_a_hundred_outbreaks():
    scattered = [round(ill_percent(e.Setup(vaccinated=v))) for v in (0.8, 0.9, 0.95)]
    assert scattered == [83, 13, 3]
    told(words()["sweet"]["town"], "80 %", "83 %", "90 %", "13 %", "95 %", "3 %")
    assert round(ill_percent(e.Setup(vaccinated=0.95, clustered=1.0))) == 85
    told(words()["sweet"]["clusters"], "95 %", "85 %", "3 %")


@pytest.mark.parametrize("setup", [e.Setup(), e.Setup(r0=1.3, vaccinated=0.24), e.Setup(vaccinated=0.9, meet="anyone")])
def test_an_outbreak_is_a_chain_from_the_first_ill_person(setup: e.Setup):
    unprotected = town(setup.vaccinated, setup.clustered)
    for run in range(20):
        wave = outbreak(setup, unprotected, run)
        assert len(set(wave.ill)) == len(wave.ill) == len(wave.by) == wave.rounds[-1]
        assert set(wave.ill) <= set(unprotected)
        assert (wave.by[0], wave.rounds[0]) == (-1, 1)
        assert all(a < b for a, b in zip(wave.rounds, wave.rounds[1:], strict=False))
        # Everyone was infected by someone who fell ill the round before.
        ends = [0, *wave.rounds]
        for now in range(2, len(ends)):
            assert set(wave.by[ends[now - 1] : ends[now]]) <= set(wave.ill[ends[now - 2] : ends[now - 1]])


def test_the_mean_number_of_contagious_contacts_is_r0():
    # Nobody immune, everyone alike: the first ill person's infections, over the hundred runs; the draw scatters by √(R₀/100).
    for r0 in (1.3, 15.0):
        setup = e.Setup(r0=r0, vaccinated=0.0, meet="anyone")
        everyone = town(0.0, 0.0)
        waves = [outbreak(setup, everyone, run) for run in range(e.RUNS)]
        mean = sum((wave.rounds[1] if len(wave.rounds) > 1 else 1) - 1 for wave in waves) / e.RUNS
        assert mean == pytest.approx(r0, abs=3 * math.sqrt(r0 / e.RUNS))


def test_the_flu_stays_small_once_a_quarter_is_vaccinated():
    unprotected = town(0.25, 0.0)
    assert tenths(hundred(e.Setup(r0=1.3, vaccinated=0.25), unprotected), len(unprotected))[0] == 100


def test_the_tenths_count_every_outbreak_once():
    assert tenths([1, 9, 10, 55, 99, 100], 100) == [2, 1, 0, 0, 0, 1, 0, 0, 0, 2]


def test_the_quoted_figures_are_the_sources():
    text = words()["sweet"]["truelove"]
    told(text, *map(str, TRUELOVE["R"]), f"{TRUELOVE['Vc'][0]} to {TRUELOVE['Vc'][1]} %", "2019", "R₀ = 15", "95 %")
    told(text, f"{OHIO[0]} people", f"more than {OHIO[1]} %", "2014")
    told(words()["sweet"]["who"], f"at least {WHO} %")
    # The WHO's round number lies above the threshold at every R₀ the page gives for measles.
    assert 100 * threshold(e.MEASLES_RANGE[1]) < WHO


def test_every_language_gives_the_same_figures():
    comma = {"es", "fr", "it", "hu"}
    for code in ("de-CH", "en", "es", "fr", "it", "hu", "zh"):
        mark = "," if code in comma else "."
        text = json.dumps(words(code), ensure_ascii=False).replace("%", " %").replace("  %", " %")
        told(text, *(value.replace(".", mark) for value in ("0.73", "4.53", "0.75", "1.29", "2.718")))
        told(text, "83 %", "13 %", "85 %", "98 %", "380", "1600")


@pytest.mark.parametrize(
    "bad",
    [
        {"r0": 1.0},
        {"r0": 18.1},
        {"r0": math.nan},
        {"vaccinated": 1.0},
        {"vaccinated": -0.1},
        {"clustered": 1.1},
        {"meet": "nobody"},
    ],
)
def test_a_town_out_of_bounds_is_refused(bad: dict):
    with pytest.raises(ValueError):
        e.Setup(**bad)


def test_an_outbreak_beyond_the_hundred_and_a_threshold_below_one_are_refused():
    with pytest.raises(ValueError):
        outbreak(e.Setup(), town(0.8, 0.0), 100)
    with pytest.raises(ValueError):
        threshold(0.9)


def test_the_checks_pass_and_say_what_they_measure():
    found = {result.key: result for result in results("herdimmunity")}
    assert list(found) == ["measles", "flu", "met", "clusters", "wave", "who"]
    assert all(result.deviation <= result.tolerance for result in found.values())
    said = {
        "measles": (0.9333, "0.9333"),
        "flu": (0.2308, "0.2308"),
        "met": (0.741, "0.741"),
        "clusters": (0.961, "0.961"),
        "who": (0.944, "0.944"),
    }
    checks = json.loads((LOCALES / "exhibits/herdimmunity/en.json").read_text(encoding="utf-8"))["experiments"][
        "checks"
    ]["cases"]
    for key, (value, text) in said.items():
        assert round(found[key].measured, len(text) - 2) == value
        told(checks["herdimmunity"][key]["why"], text)
    assert round(found["wave"].expected, 3) == 0.797
    assert round(1.29 / 0.75, 2) == 1.72
