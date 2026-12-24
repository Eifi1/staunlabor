"""Lemon on the apple: its engine against the measurements and the chemistry its page states.

Every figure in the page's sentences is asserted here: how soon each kind is half brown bare; Jonagold with 20 ml of
juice (8 mg of vitamin C) at pH 2.90, 0.58 times as fast, held for 20 minutes and half brown after 64, the vitamin
alone good for 11; 50 mg of vitamin C holding Jonagold for 72 minutes and Fuji for 11; a few millilitres that change
nothing in Fuji; lemon juice alone at pH 2.3; the charges in the mixture; the pause's laws; the refusals; the checks.
"""

from __future__ import annotations

import math
from itertools import pairwise

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import browning_figures
from staunlabor.domain.experiments import redox_browning as engine

pytestmark = pytest.mark.unit

#: The active enzyme in the pulp of each kind, units a milligram, read off the bars of Uno et al.'s Fig. 7.
ENZYME = {"orin": 82.0, "tsugaru": 65.0, "jonagold": 65.0, "kogyoku": 84.0}


def _bowl(apple: str = "jonagold", juice_ml: float = 0.0, powder_mg: float = 0.0, minutes: float = 0.0):
    return browning_figures(engine.Setup(apple, juice_ml, powder_mg, minutes))


@pytest.mark.parametrize(("apple", "half"), [("fuji", "2.7"), ("jonagold", "25.7"), ("kogyoku", "30.1")])
def test_a_bare_apple_is_half_brown_after_minutes_that_differ_tenfold(apple, half):
    f = _bowl(apple)
    assert f"{f.half_bare_min:.1f}" == half
    assert f.half_min == pytest.approx(f.half_bare_min)
    assert _bowl(apple, minutes=f.half_min).shade == pytest.approx(engine.APPLES[apple].extent / 2)


def test_the_final_change_of_colour_lies_between_21_and_34():
    extents = [kind.extent for kind in engine.APPLES.values()]
    assert (round(min(extents)), round(max(extents))) == (21, 34)


@pytest.mark.parametrize("apple", engine.APPLES)
def test_with_nothing_added_both_bowls_are_the_measured_one(apple):
    f = _bowl(apple, minutes=30.0)
    assert f.ph == pytest.approx(f.ph_apple, abs=1e-9)
    assert f.speed == pytest.approx(1.0, abs=1e-9)
    assert (f.hold_min, f.vitamin_left) == (0.0, 0.0)
    assert f.shade == pytest.approx(f.shade_bare)


def test_jonagold_with_four_teaspoons_of_juice():
    f = _bowl(juice_ml=20.0)
    assert f"{f.vitamin_mmol * engine.ASCORBIC_G:.0f}" == "8"
    assert (f"{f.ph_apple:.2f}", f"{f.ph:.2f}", f"{f.speed:.2f}") == ("3.63", "2.90", "0.58")
    assert (f"{f.hold_min:.0f}", f"{f.half_min:.0f}", f"{f.half_bare_min:.0f}") == ("20", "64", "26")
    # The vitamin alone, the enzyme at its full pace.
    assert f"{f.hold_min * f.speed:.0f}" == "11"


def test_the_brown_waits_for_the_vitamin_and_then_goes_on_at_the_slowed_pace():
    f = _bowl(juice_ml=20.0)
    assert _bowl(juice_ml=20.0, minutes=f.hold_min * 0.999).shade == 0.0
    assert _bowl(juice_ml=20.0, minutes=f.hold_min / 2).vitamin_left == pytest.approx(0.5)
    later = _bowl(juice_ml=20.0, minutes=f.hold_min + 10)
    assert later.vitamin_left == 0.0
    assert later.shade == pytest.approx(21.5 * (1 - math.exp(-f.speed * 0.027 * 10)))


def test_fifty_milligrams_last_seven_times_as_long_in_jonagold_as_in_fuji():
    assert f"{_bowl(powder_mg=50.0).hold_min:.0f}" == "72"
    assert f"{_bowl('fuji', powder_mg=50.0).hold_min:.0f}" == "11"


def test_a_few_millilitres_change_almost_nothing_in_fuji():
    assert max(engine.ACTIVITY, key=lambda point: point[1])[0] == 3.9
    f = _bowl("fuji", juice_ml=5.0)
    assert f.ph < 3.9 < f.ph_apple
    assert f.speed == pytest.approx(1.0, abs=0.01)


@pytest.mark.parametrize("apple", engine.APPLES)
def test_more_juice_is_sourer_and_holds_the_brown_off_longer(apple):
    bowls = [_bowl(apple, juice_ml=ml) for ml in (0.0, 5.0, 20.0, 50.0, 100.0)]
    assert all(b.ph < a.ph and b.hold_min > a.hold_min for a, b in pairwise(bowls))
    # Never as sour as the juice, nor beyond the enzyme's last measured point.
    assert bowls[-1].ph > bowls[-1].ph_juice > engine.ACTIVITY[0][0]


def test_lemon_juice_alone_comes_to_ph_2_3():
    assert f"{_bowl().ph_juice:.2f}" == "2.29"


def test_the_charges_in_jonagold_with_juice():
    # The figures of the check's step: 3.1 mmol malic, 5.1 citric, 0.24 and 0.38 charges, 2.5 potassium, 0.15 hydrogen.
    h = 10**-2.9039
    m1, m2, c1, c2, c3 = (10**-pka for pka in (3.40, 5.20, 3.13, 4.76, 6.39))

    def malic_charge(x: float) -> float:
        return (m1 * x + 2 * m1 * m2) / (x * x + m1 * x + m1 * m2)

    own = 10**-3.63
    malic = 1000 * 0.28 / 134.09 * 2 / (2 - malic_charge(own))
    citric = 1000 * 20 * 1.44 / 29.5735 / 192.12
    citric_charge = (c1 * h * h + 2 * c1 * c2 * h + 3 * c1 * c2 * c3) / (h**3 + c1 * h * h + c1 * c2 * h + c1 * c2 * c3)
    potassium = malic * malic_charge(own) - 100 * own + 20 * 244 / 236.588 * 1.03 / 39.098
    found = (malic, citric, malic_charge(h), citric_charge)
    assert [f"{x:.1f}" for x in found[:2]] == ["3.1", "5.1"]
    assert [f"{x:.2f}" for x in found[2:4]] == ["0.24", "0.38"]
    assert (f"{potassium:.1f}", f"{120 * h:.2f}") == ("2.5", "0.15")
    assert f"{malic * found[2] + citric * found[3]:.1f}" == "2.7"


def test_the_enzyme_is_fastest_near_ph_4_and_still_at_2_and_6():
    assert engine.activity(3.9) == 1.0
    assert engine.activity(3.0) == pytest.approx(0.6)
    assert [engine.activity(ph) for ph in (1.0, 2.0, 6.0, 7.0)] == [0.0, 0.0, 0.0, 0.0]


def test_which_apples_are_about_as_sour_as_the_enzyme_likes_it():
    # The enzyme is fastest at about pH 4: Fuji, Orin and Tsugaru are there, Jonagold is a little sourer.
    near = [name for name, kind in engine.APPLES.items() if abs(kind.ph - 4) < 0.15]
    assert near == ["fuji", "orin", "tsugaru"]
    assert engine.APPLES["jonagold"].ph == 3.63


def test_kogyoku_is_the_slowest_though_it_has_much_active_enzyme():
    rates = {name: kind.rate_min for name, kind in engine.APPLES.items()}
    assert min(rates, key=rates.__getitem__) == "kogyoku" == min(engine.APPLES, key=lambda name: engine.APPLES[name].ph)
    assert ENZYME["kogyoku"] >= ENZYME["orin"] > max(ENZYME["tsugaru"], ENZYME["jonagold"])
    assert rates["orin"] > 5 * rates["kogyoku"]


def test_the_vitamins_step_in_fuji():
    f = _bowl("fuji", powder_mg=50.0)
    assert (f"{f.vitamin_mmol:.3f}", f"{f.phenol_mmol:.4f}", f"{f.speed:.2f}") == ("0.284", "0.0951", "1.04")
    assert f"{0.258 * f.speed:.3f}" == "0.268"
    assert f"{0.258 * f.speed * f.phenol_mmol:.4f}" == "0.0255"


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"apple": "gala"}, "no such apple"),
        ({"juice_ml": -1.0}, "naught to 100 ml"),
        ({"juice_ml": math.nan}, "naught to 100 ml"),
        ({"powder_mg": 201.0}, "naught to 200 mg"),
        ({"minutes": 121.0}, "two hours"),
    ],
)
def test_refuses_what_it_was_not_made_for(change, message):
    with pytest.raises(ValueError, match=message):
        engine.Setup(**change)


def test_the_checks_hold_to_their_words():
    found = {r.key: r for r in results("browning")}
    assert list(found) == ["fuji", "hour", "juice", "mixture", "pause", "stepped"]
    for result in found.values():
        assert result.deviation <= result.tolerance, result.key
    assert f"{found['fuji'].expected:.1f}" == "30.9"
    assert (found["hour"].expected, f"{found['hour'].measured:.1f}") == (25.3, "25.4")
    assert (found["juice"].expected, f"{found['juice'].measured:.2f}") == (2.2, "2.29")
    assert f"{found['mixture'].expected:.2f}" == "2.90"
    assert f"{found['pause'].expected:.1f}" == "11.1"
    assert f"{found['stepped'].expected:.2f}" == "3.22"
    assert found["stepped"].deviation == pytest.approx(0.0027, abs=0.0005)
