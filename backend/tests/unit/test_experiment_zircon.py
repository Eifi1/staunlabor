"""A clock made of two clocks: the engine against what its page states.

Every figure in the prose is asserted here: the crystal that lost half its lead, the two
measured crystals and their sources' ages, Patterson's meteorites, the half-lives, and where
the clocks agree and are wrong.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import uranium_lead as e
from staunlabor.domain.experiments import zircon_figures

PAGE = e.Setup()

#: Valley and others 2015, the manuscript's Table 1 and the table of zircon 01JH36-69, 10⁶ years: the first clock's age
#: and its error, and the age of the two leads, for the core's three spots; their mean and its error.
JACK_HILLS = ((4411.922, 25.06, 4382.208), (4348.667, 24.37, 4364.826), (4391.415, 29.41, 4374.372))
JACK_HILLS_MEAN = (4374, 6)
#: Wilde and others 2001: another grain from the Jack Hills, and its error.
OTHER_GRAIN = (4404, 8)
#: Aleinikoff and others 2011, Table 4 and Figure 11: the ages printed for the four portions by uranium-238,
#: uranium-235 and the two leads; the line's upper end, and the mean of the leads, each with its error.
VERMONT = ((1183, 1203, 1240), (1019, 1095, 1252), (1184, 1206, 1245), (1203, 1216, 1241))
VERMONT_LINE = (1240, 9)
VERMONT_LEADS = (1244, 8)
#: Patterson 1956, and Wikipedia's "Age of Earth", with their errors.
PATTERSON = (4550, 70)
EARTH = (4540, 50)
#: The average size of zircons in granite, mm, and the heat an undamaged one keeps its lead to, °C (Wikipedia,
#: "Zircon" and "Uranium-lead dating"): said on the page, in no formula.
SIZE_MM = (0.1, 0.3)
KEEPS_LEAD_C = 900


def _ages(f: e.ZirconFigures) -> tuple[int, int, int]:
    return round(f.age_238_myr), round(f.age_235_myr), round(f.age_lead_myr)


def test_the_page_opens_with_a_crystal_whose_clocks_disagree():
    f = zircon_figures(PAGE)
    assert (PAGE.age_myr, PAGE.loss_myr, PAGE.lost, PAGE.now_myr) == (3000.0, 1000.0, 0.5, 0.0)
    assert _ages(f) == (2077, 2429, 2738)
    assert (f"{f.age_238_myr / 1000:.2f}", f"{f.age_235_myr / 1000:.2f}") == ("2.08", "2.43")
    # The line finds what the visitor set.
    assert (f.older_myr, f.younger_myr) == (pytest.approx(3000), pytest.approx(1000))
    assert f"{100 * f.left_235:.1f}" == "5.2"


@pytest.mark.parametrize("myr", [100.0, 704.0, 3000.0, 4550.0])
def test_without_a_loss_both_clocks_and_the_leads_tell_the_age(myr: float):
    f = zircon_figures(e.Setup(age_myr=myr, loss_myr=0.0, lost=0.0))
    assert (f.age_238_myr, f.age_235_myr, f.age_lead_myr) == pytest.approx((myr, myr, myr), rel=1e-9)


def test_the_clocks_agree_until_the_lead_is_lost():
    before = zircon_figures(replace(PAGE, now_myr=1000.1))
    at = zircon_figures(replace(PAGE, now_myr=1000.0))
    assert before.age_238_myr == pytest.approx(before.age_235_myr) == pytest.approx(1999.9)
    assert before.older_myr is None
    assert at.age_238_myr < at.age_235_myr < 1500
    # The two leads alone still tell the age just after the loss, and the line's lower end is that moment.
    assert at.age_lead_myr == pytest.approx(2000.0)
    assert at.younger_myr == 0.0
    # Newborn there is no lead at all.
    born = zircon_figures(replace(PAGE, now_myr=3000.0))
    assert (born.ratio_238, born.ratio_235, *_ages(born), born.left_238) == (0, 0, 0, 0, 0, 1)


def test_a_loss_long_ago_makes_the_two_leads_too_young_and_one_today_does_not():
    today = zircon_figures(replace(PAGE, loss_myr=0.0))
    assert today.age_lead_myr == pytest.approx(3000.0)
    assert today.age_238_myr < today.age_235_myr < 3000
    assert zircon_figures(PAGE).age_lead_myr < 2750


def test_both_clocks_can_agree_and_be_wrong():
    # All the lead gone: both start anew.
    anew = zircon_figures(replace(PAGE, lost=1.0))
    assert _ages(anew) == (1000, 1000, 1000)
    # A young crystal: the curve is still almost straight.
    young = zircon_figures(e.Setup(age_myr=100.0, loss_myr=50.0, lost=0.5))
    assert abs(young.age_238_myr - young.age_235_myr) < 1 and round(young.age_235_myr) == 75


def test_a_loss_at_birth_takes_nothing_and_leaves_no_line():
    f = zircon_figures(replace(PAGE, loss_myr=3000.0))
    assert _ages(f) == (3000, 3000, 3000) and f.older_myr is None and f.younger_myr is None


def test_the_lost_share_lies_on_the_straight_line_between_the_two_ages():
    whole, none = e.ratios(PAGE, 0.0), e.ratios(PAGE, 1.0)
    for lost in (0.2, 0.5, 0.8):
        x, y = e.ratios(PAGE, lost)
        assert x == pytest.approx(whole[0] + lost * (none[0] - whole[0]))
        assert y == pytest.approx(whole[1] + lost * (none[1] - whole[1]))


def test_the_jack_hills_crystal_tells_its_measurers_ages():
    for spot, (clock, error, leads) in enumerate(JACK_HILLS):
        f = e.sample("jackhills", spot)
        assert f.age_238_myr == pytest.approx(clock, abs=0.001)
        assert f.age_lead_myr == pytest.approx(leads, abs=0.01)
        # "At most 20 million years", less than the error of one measurement, "24 to 29".
        assert abs(f.age_238_myr - f.age_235_myr) < 20.5 < error
        assert f.older_myr is None
    assert [round(error) for _, error, _ in JACK_HILLS] == [25, 24, 29]
    mean = e.mean_lead_age_myr("jackhills")
    assert round(mean) == JACK_HILLS_MEAN[0] and f"{mean / 1000:.2f}" == "4.37"
    assert f"{OTHER_GRAIN[0] / 1000:.2f}" == "4.40"
    # The earth is older than either.
    assert EARTH[0] - EARTH[1] > OTHER_GRAIN[0] + OTHER_GRAIN[1] > mean


def test_the_vermont_crystals_line_ends_where_the_geologists_does():
    for spot, printed in enumerate(VERMONT):
        assert _ages(e.sample("vermont", spot)) == pytest.approx(printed, abs=1)
    f = e.sample("vermont", 1)
    assert f.older_myr is not None and f.younger_myr is not None
    assert round(f.older_myr) == VERMONT_LINE[0]
    # The lower end would lie in the future.
    assert round(f.younger_myr) == -77
    assert round(e.mean_lead_age_myr("vermont")) == VERMONT_LEADS[0]


def test_pattersons_meteorites_give_the_age_of_the_earth():
    ours = e.meteorite_age_myr()
    assert f"{ours / 1000:.2f}" == "4.58"
    slope, _ = e.fitted(e.METEORITES)
    today = e.lead_age_myr(slope)
    assert f"{today / 1000:.2f}" == "4.51"
    assert all(abs(age - PATTERSON[0]) < PATTERSON[1] for age in (ours, today))
    assert abs(PATTERSON[0] - EARTH[0]) < EARTH[1]
    assert PATTERSON[0] == e.OLDEST_MYR


def test_the_half_lives():
    assert f"{math.log(2) / e.RATE_238 / 1000:.2f}" == "4.47"
    assert round(math.log(2) / e.RATE_235) == 704
    assert pytest.approx((1.55125e-10, 9.8485e-10)) == (e.RATE_238 / 1e6, e.RATE_235 / 1e6)
    assert round(e.TODAY) == 138


def test_the_figures_in_no_formula_stand_as_their_sources_have_them():
    locale = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/en.json"
    words = json.loads(locale.read_text(encoding="utf-8"))["experiments"]["zircon"]
    assert f"{SIZE_MM[0]} to {SIZE_MM[1]} millimetres" in words["at"]["crystal"]
    assert f"about {KEEPS_LEAD_C} °C" in words["model"]["leaks"]
    earth = f"{EARTH[0] / 1000:.2f} ± {EARTH[1] / 1000:.2f} billion"
    assert earth in words["sweet"]["today"]


def test_the_two_leads_age_solves_its_equation():
    for myr in (1.0, 500.0, 2500.0, 4550.0):
        ratio = e.grown(e.RATE_235, myr) / e.grown(e.RATE_238, myr) / e.TODAY
        assert e.lead_age_myr(ratio) == pytest.approx(myr, rel=1e-8)


def test_a_line_that_misses_the_curve_has_no_ends():
    assert e.crossings([(3.0, 0.1), (1.0, 0.2)]) is None
    assert e.crossings([(1.0, 0.9), (2.0, 1.0)]) is None


def test_what_cannot_be_is_refused():
    for age in (99.0, 4551.0, math.nan):
        with pytest.raises(ValueError, match="100 to 4550 million"):
            replace(PAGE, age_myr=age)
    for change in ({"loss_myr": 3001.0}, {"loss_myr": -1.0}, {"now_myr": 3001.0}, {"now_myr": math.nan}):
        with pytest.raises(ValueError, match="between the crystal's birth"):
            replace(PAGE, **change)
    for lost in (-0.1, 1.1, math.nan):
        with pytest.raises(ValueError, match="a share of 0 to 1"):
            replace(PAGE, lost=lost)
    for name, spot in (("vermont", 4), ("vermont", -1), ("moon", 0)):
        with pytest.raises(ValueError, match="a measured spot"):
            e.sample(name, spot)


def test_every_check_case_holds():
    found = {r.key: r for r in results("zircon")}
    assert list(found) == ["jackhills", "spot", "vermont", "meteorites", "half", "damaged"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [r.key for r in found.values() if r.derived] == ["damaged"]
    # The tolerances are the sources' errors.
    for key, (age, error) in (("jackhills", JACK_HILLS_MEAN), ("vermont", VERMONT_LINE), ("meteorites", PATTERSON)):
        assert found[key].expected == age and found[key].tolerance == pytest.approx(error / age, abs=5e-5)
    # The derived case's step.
    high, low = math.exp(0.98485 * 3), math.exp(0.98485)
    assert (f"{high:.2f}", f"{low:.2f}", f"{(high + low) / 2:.2f}") == ("19.19", "2.68", "10.94")
    assert round(found["damaged"].expected) == 2429
