"""The banana's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: 31.5 decays a second in a gram of potassium, 0.42 g and
13 a second in a banana, 126 g, 15 mg of potassium-40 and 3972 a second in a person of 70 kg; one atom in 8600; the 170 µSv a
year of the body's own potassium; the surplus's 87 seconds and 0.47 nSv, and what 30 days would make of them; the
clock's minute against chance; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math
import statistics

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import banana_dose, banana_figures

pytestmark = pytest.mark.unit

PAGE = banana_dose.Meal()


def test_a_gram_of_potassium_decays_31_5_times_a_second():
    assert f"{banana_dose.BQ_PER_G:.1f}" == "31.5"
    # Atom by atom: those of potassium-40 in a gram, over the mean time one lasts.
    atoms = 6.02214076e23 / 39.0983 * 0.00011668
    lasts = 1.2522e9 * 365.25 * 86400 / math.log(2)
    assert pytest.approx(atoms / lasts, rel=1e-12) == banana_dose.BQ_PER_G
    # One potassium atom in about 8600; half gone after 1.25 billion years.
    assert round(1 / banana_dose.SHARE, -2) == 8600
    assert f"{banana_dose.HALF_LIFE_A / 1e9:.2f}" == "1.25"


def test_a_banana_has_13_decays_a_second_a_person_3972_some_300_times_as_many():
    f = banana_figures(PAGE)
    assert (PAGE.mass_g, PAGE.count, PAGE.person_kg, PAGE.half_h) == (118.0, 1, 70.0, 5.0)
    assert banana_dose.IN_BANANA == 0.00358 and banana_dose.IN_BODY == 0.0018
    assert f"{f.plate_g:.2f}" == "0.42" and f"{f.plate_bq:.0f}" == "13"
    assert f"{f.body_g:.0f}" == "126" and f"{f.body_k40_mg:.0f}" == "15"
    assert f"{f.body_bq:.0f}" == "3972"
    assert round(f.body_bq / f.plate_bq, -1) == 300
    # A sample at either end of the USDA's, 308 to 426 mg, would still tick 11 to 16 times.
    assert [round(118 * mg / 1e5 * banana_dose.BQ_PER_G) for mg in (308, 426)] == [11, 16]


def test_the_body_s_own_potassium_gives_170_usv_a_year_whatever_the_weight():
    for kg in (40.0, 70.0, 120.0):
        f = banana_figures(banana_dose.Meal(person_kg=kg))
        assert f"{f.own_year_usv:.0f}" == "170"
        assert f.own_day_usv * 365.25 == pytest.approx(f.own_year_usv, rel=1e-12)
    # As rounded by the Swiss office: 0.2 mSv.
    assert round(f.own_year_usv / 1000, 1) == 0.2


def test_the_surplus_halves_with_its_half_time():
    start = banana_dose.excess_bq(PAGE, 0.0)
    assert start == pytest.approx(banana_figures(PAGE).plate_bq, rel=1e-15)
    for k in range(9):
        assert banana_dose.excess_bq(PAGE, 5.0 * k) == pytest.approx(start / 2**k, rel=1e-12)
    # Ten hours after the meal the person ticks less than a thousandth faster than before.
    assert banana_dose.excess_bq(PAGE, 10.0) / banana_figures(PAGE).body_bq < 0.001


def test_a_banana_gives_as_much_dose_as_87_seconds_of_one_s_own_potassium():
    f = banana_figures(PAGE)
    assert f"{f.like_own_s:.0f}" == "87"
    assert f"{f.extra_usv * 1000:.2f}" == "0.47"
    assert f.extra_usv == pytest.approx(f.own_year_usv * f.like_own_s / (365.25 * 86400), rel=1e-12)
    # The usual 0.1 µSv is some 200 times as much.
    assert round(banana_dose.DOSES_USV["usual"] / f.extra_usv, -2) == 200


def test_the_decays_of_the_surplus_are_the_area_under_its_curve():
    f = banana_figures(PAGE)
    step = 0.01
    area = sum(banana_dose.excess_bq(PAGE, (k + 0.5) * step) * step * 3600 for k in range(40_000))
    assert area == pytest.approx(f.body_bq * f.like_own_s, rel=1e-6)
    # The mean stay behind a half-time of 5 hours.
    assert f"{5 / math.log(2):.1f}" == "7.2"


def test_staying_for_30_days_a_banana_would_equal_3_5_hours_of_one_s_own_potassium():
    f = banana_figures(banana_dose.Meal(half_h=720.0))
    assert f"{f.like_own_s / 3600:.1f}" == "3.5"
    # 144 times the page's 5 hours: the dose goes with the time alone.
    assert f.extra_usv / banana_figures(PAGE).extra_usv == pytest.approx(144, rel=1e-12)
    # The ICRP's 6.2 nSv a becquerel lies 18 % off.
    per_bq = f.extra_usv * 1000 / f.plate_bq
    assert f"{per_bq:.2f}" == "5.08" and f"{100 * (1 - per_bq / 6.2):.0f}" == "18"


def test_the_other_doses_are_the_sources():
    assert banana_dose.DOSES_USV == {
        "usual": 0.1,
        "dental": 5.0,
        "flight": 80.0,
        "head_ct": 1400.0,
        "swiss_year": 6000.0,
        "blood": 100_000.0,
    }


def test_the_ladder_s_doses_stay_on_its_scale_at_the_sliders_ends():
    least = banana_figures(banana_dose.Meal(80.0, 1, 120.0, 1.0)).extra_usv
    most = banana_figures(banana_dose.Meal(200.0, 6, 40.0, 720.0)).extra_usv
    assert 1e-5 < least < most < 1e6


def test_the_clock_draws_the_same_minute_again_and_scatters_as_chance_does():
    rate = banana_figures(PAGE).plate_bq
    first = banana_dose.decays(rate)
    assert first == banana_dose.decays(rate, banana_dose.SEED)
    assert first != banana_dose.decays(rate, banana_dose.SEED + 1)
    assert list(first) == sorted(first) and 0 < first[0] and first[-1] <= 60
    counts = [len(banana_dose.decays(rate, seed)) for seed in range(400)]
    mean = 60 * rate
    assert statistics.fmean(counts) == pytest.approx(mean, abs=4 * math.sqrt(mean / 400))
    # Poisson: the variance is the mean, to within four of its own scatters.
    assert statistics.variance(counts) / mean == pytest.approx(1, abs=4 * math.sqrt(2 / 400))


def test_the_engine_refuses_what_the_page_cannot_set():
    for change, words in (
        ({"mass_g": 79.0}, "a banana's flesh in g is 80 to 200"),
        ({"mass_g": math.nan}, "a banana's flesh"),
        ({"person_kg": 121.0}, "the person in kg is 40 to 120"),
        ({"half_h": 0.0}, "half-time in h is 1 to 720"),
        ({"count": 7}, "a whole number of bananas, 1 to 6"),
        ({"count": 1.5}, "a whole number of bananas"),
        ({"count": True}, "a whole number of bananas"),
    ):
        with pytest.raises(ValueError, match=words):
            banana_dose.Meal(**change)
    with pytest.raises(ValueError, match="naught or more"):
        banana_dose.excess_bq(PAGE, -1.0)
    for rate in (0.0, 1001.0, math.inf):
        with pytest.raises(ValueError, match="above 0 and at most 1000"):
            banana_dose.decays(rate)
    for seed in (-1, 2**32, True):
        with pytest.raises(ValueError, match="a seed is a whole number"):
            banana_dose.decays(1.0, seed)


def test_the_six_checks_hold():
    found = results("banana")
    assert [r.key for r in found] == ["potassium40", "half_gram", "person", "own_year", "thirty_days", "hours"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, False, False, False, True]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("banana")}
    assert f"{found['potassium40'].measured / 1e8:.2f}" == "2.64"
    assert f"{found['half_gram'].measured:.1f}" == "15.8" and found["half_gram"].setting["mass_g"] == 140.0
    assert f"{140 * banana_dose.IN_BANANA:.1f}" == "0.5"
    assert f"{found['person'].measured:.0f}" == "3972"
    assert f"{found['own_year'].measured:.1f}" == "170.2"
    f = banana_figures(PAGE)
    assert f"{f.body_bq / 70:.1f}" == "56.7"
    assert found["thirty_days"].setting["half_h"] == 720.0
    assert f"{found['hours'].expected:.2f}" == "87.06"
