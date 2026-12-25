"""The softener's engine against what its page states.

Every figure in the catalogue's sentences is asserted here: half a litre of beads and water of 30 °fH, a front that lets the
first hardness through after 165 L of the 167 L that would fill every place; 138 mg of sodium a litre; 100 g of salt in a
litre of brine that free 91 % of the full beads, in 50 L only 35 %, as thin as tap water 21 %; the least salt, 58 g; the
liking for lime, 98 % in tap water and 69 % in brine; the patent's figures from practice; that no charge is lost; the
refusals; and the checks held to their words.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import ion_exchange as e

pytestmark = pytest.mark.unit

PAGE = e.Softener()
#: Wikipedia, "Sodium chloride (data page)": saturated at 20 °C, a share of the weight; g/cm³ at 20 and 22 % of salt.
SATURATED, AT_20, AT_22 = 0.2641, 1.1478, 1.164
#: SVGW leaflet W10 027, table 2: where the six classes of hardness meet, °fH.
CLASSES_FH = (7, 15, 25, 32, 42)
FRESH = (0.0,) * e.CELLS
FULL = (1.0,) * e.CELLS


def _held(beads: tuple[float, ...]) -> float:
    return sum(beads) / len(beads)


def test_the_page_s_softener_is_half_a_litre_of_beads_under_rather_hard_water():
    assert (PAGE.hardness_fh, PAGE.resin_l, PAGE.salt_g, PAGE.brine_g_l) == (30.0, 0.5, 100.0, 100.0)
    f = e.figures(PAGE)
    assert f.capacity_eq == 1.0 and f.brine_l == 1.0
    # 30 °fH are 3 mmol/L, 300 mg/L of lime, two charges to the ion.
    assert e.tap_eq_l(PAGE) == pytest.approx(0.006, rel=1e-12)
    assert e.CAPACITY_EQ_L == 2 and e.PREFERENCE == 3 and e.CELLS == 40


def test_the_beads_last_165_litres_and_the_front_is_sharp():
    f = e.figures(PAGE)
    assert f"{f.full_l:.0f}" == "167" and f"{f.soft_l:.0f}" == "165"
    run = e.water_run(PAGE, FRESH)
    assert run.litres == pytest.approx(250.0, rel=1e-12)
    # Up to 160 L less than a hundredth of a degree, from 170 L on all of the 30.
    at = {k: 30 * run.out[round(k / 250 * e.PARTS)] for k in (50, 150, 160, 170, 200)}
    assert max(at[50], at[150], at[160]) < 0.01
    assert at[170] > 29.9 and at[200] > 29.9
    # Twice the hardness, half the water; twice the beads, twice the water.
    assert e.full_l(replace(PAGE, hardness_fh=60.0)) == pytest.approx(f.full_l / 2, rel=1e-12)
    assert e.full_l(replace(PAGE, resin_l=1.0)) == pytest.approx(2 * f.full_l, rel=1e-12)


def test_a_litre_takes_138_mg_of_sodium_along():
    assert f"{e.figures(PAGE).sodium_mg_l:.0f}" == "138"
    assert f"{e.figures(replace(PAGE, hardness_fh=10.0)).sodium_mg_l:.0f}" == "46"


def test_100_g_of_salt_free_91_percent_strong_35_percent_thin():
    f = e.figures(PAGE)
    assert f"{100 * f.freed:.0f}" == "91" and f"{f.next_l:.0f}" == "150"
    thin = e.figures(replace(PAGE, brine_g_l=2.0))
    assert f"{100 * thin.freed:.0f}" == "35" and thin.brine_l == 50.0
    strongest = e.figures(replace(PAGE, brine_g_l=300.0))
    assert strongest.freed > 0.999
    # As thin as the tap water the same salt fills 285 L and frees a fifth.
    grams = e.tap_eq_l(PAGE) * e.SALT_G
    litres = PAGE.salt_g / grams
    weak = e.pour(FULL, 0.0, e.tap_eq_l(PAGE), PAGE.resin_l, litres)
    assert f"{litres:.0f}" == "285" and f"{grams:.2f}" == "0.35"
    assert f"{100 * (1 - _held(weak.beads[-1])):.0f}" == "21"
    # The stronger the brine, the more the same salt frees.
    shares = [e.figures(replace(PAGE, brine_g_l=float(b))).freed for b in (2, 5, 10, 30, 100, 200)]
    assert all(a < b for a, b in itertools.pairwise(shares))


def test_the_least_salt_is_58_g_and_does_not_do_in_one_go():
    f = e.figures(PAGE)
    assert f"{f.least_salt_g:.0f}" == "58"
    assert f"{100 * e.figures(replace(PAGE, salt_g=58.44)).freed:.0f}" == "77"
    assert pytest.approx(22.99 + 35.45, abs=1e-9) == e.SALT_G


def test_the_beads_like_lime_far_less_in_brine():
    f = e.figures(PAGE)
    assert f"{100 * f.tap_liking:.0f}" == "98" and f"{100 * f.brine_liking:.0f}" == "69"
    # Q/C: 333 in tap water, 1.2 in brine; the brine carries 285 times the tap water's charges.
    assert f"{e.CAPACITY_EQ_L / e.tap_eq_l(PAGE):.0f}" == "333"
    brine = PAGE.brine_g_l / e.SALT_G
    assert f"{e.CAPACITY_EQ_L / brine:.1f}" == "1.2" and f"{brine:.2f}" == "1.71"
    assert f"{brine / e.tap_eq_l(PAGE):.0f}" == "285"
    # It never turns round: that would be at 6 eq/L, 351 g/L, and a litre of saturated brine holds about 317 g.
    assert e.beads_share(0.5, 6.0) == pytest.approx(0.5, rel=1e-12)
    assert f"{6 * e.SALT_G:.0f}" == "351"
    # The density at saturation, along the straight line from 20 to 22 %.
    dense = AT_22 + (100 * SATURATED - 22) * (AT_22 - AT_20) / 2
    assert f"{1000 * dense * SATURATED:.0f}" == "317"
    assert e.figures(replace(PAGE, brine_g_l=300.0)).brine_liking > 0.5


def test_the_hardness_slider_reaches_all_six_swiss_classes():
    assert len(CLASSES_FH) + 1 == 6
    for hardness in (5.0, *CLASSES_FH, 60.0):
        assert replace(PAGE, hardness_fh=float(hardness)).hardness_fh == hardness


def test_the_first_salt_does_the_most_if_there_is_plenty_and_every_gram_the_same_if_there_is_little():
    def tenths(salt_g: float) -> list[float]:
        beads = e.brine_run(replace(PAGE, salt_g=salt_g), FULL).beads
        return [_held(beads[k]) - _held(beads[k + 12]) for k in range(0, e.PARTS, 12)]

    plenty = tenths(100.0)
    assert plenty[-1] < 0.15 * plenty[0]
    little = tenths(20.0)
    assert little == pytest.approx([little[0]] * 10, rel=1e-3)


def test_real_softeners_reach_less_than_the_model():
    """The patent, for steam plants in oil extraction, on average: 240 g of salt for a litre of beads, about 1.1 eq of hardness; the model 1.9."""
    model = 2 * e.figures(replace(PAGE, resin_l=1.0, salt_g=240.0)).freed
    assert f"{model:.1f}" == "1.9"


def test_round_after_round_the_same_salt_gives_the_same_water():
    beads = e.water_run(PAGE, FRESH).beads[-1]
    given = []
    for _ in range(3):
        run = e.water_run(PAGE, e.brine_run(PAGE, beads).beads[-1])
        given.append(e.soft_l(run))
        beads = run.beads[-1]
    assert given == pytest.approx([e.figures(PAGE).next_l] * 3, rel=1e-9)


def test_with_too_little_salt_even_the_first_water_comes_out_hard():
    """What the hint of the salt and the status say: the salt frees the beads at the top, the lowest keep their lime."""
    little = replace(PAGE, salt_g=20)
    after = e.brine_run(little, (1.0,) * e.CELLS).beads[-1]
    assert after[0] < 0.1 and after[-1] > 0.9
    course = e.water_run(little, after)
    assert course.out[0] > 0.9 and e.figures(little).next_l == 0


def test_the_water_leaves_with_nearly_all_its_hardness_once_the_beads_are_full():
    course = e.water_run(PAGE, (0.0,) * e.CELLS)
    assert course.out[-1] > 0.999 and course.out[60] < 1e-3


@pytest.mark.parametrize("s", [PAGE, e.Softener(5.0, 2.0, 10.0, 2.0), e.Softener(60.0, 0.2, 300.0, 300.0)])
def test_no_charge_is_lost_and_no_share_leaves_its_bounds(s: e.Softener):
    """What the water left behind is what the beads hold: stepped here once more, slice by slice."""
    for beads, inflow, conc, litres in (
        (FRESH, 1.0, e.tap_eq_l(s), 1.5 * e.full_l(s)),
        (FULL, 0.0, s.brine_g_l / e.SALT_G, s.salt_g / s.brine_g_l),
    ):
        run = e.pour(beads, inflow, conc, s.resin_l, litres)
        assert len(run.out) == len(run.beads) == e.PARTS + 1
        assert all(0 <= y <= 1 for row in run.beads for y in row)
        # The front runs one way: every slice only fills, or only empties.
        sign = 1 if inflow else -1
        assert all(
            sign * (b - a) >= -1e-12 for p, q in itertools.pairwise(run.beads) for a, b in zip(p, q, strict=True)
        )
        # The trapezium over the kept moments: a step in the outflow is blurred by at most a part of the run.
        poured = conc * litres / (e.CAPACITY_EQ_L * s.resin_l)
        left = sum(inflow - (a + b) / 2 for a, b in itertools.pairwise(run.out)) * poured / e.PARTS
        assert left == pytest.approx(_held(run.beads[-1]) - _held(run.beads[0]), abs=1.2 * poured / e.PARTS)


def test_the_balance_is_the_law_of_mass_action_both_ways():
    for conc in (0.001, 0.006, 1.7, 5.0):
        for x in (0.0, 1e-6, 0.3, 0.9, 1.0):
            y = e.beads_share(x, conc)
            assert e.water_share(y, conc) == pytest.approx(x, rel=1e-6, abs=1e-12)
            if 0 < x < 1:
                assert y / (1 - y) ** 2 == pytest.approx(3 * 2 / conc * x / (1 - x) ** 2, rel=1e-6)


def test_the_soft_litres_are_read_between_two_moments():
    beads = (FRESH,) * (e.PARTS + 1)
    ramp = tuple(min(1.0, k / 100) for k in range(e.PARTS + 1))
    assert e.soft_l(e.Course(120.0, ramp, beads)) == pytest.approx(10.0)
    assert e.soft_l(e.Course(120.0, (0.0,) * 121, beads)) == 120.0
    assert e.soft_l(e.water_run(PAGE, FULL)) == 0.0


def test_the_engine_refuses_what_no_softener_is():
    for change, words in (
        ({"hardness_fh": 4.0}, "5 to 60 French degrees"),
        ({"resin_l": math.nan}, r"0\.2 to 2 litres"),
        ({"salt_g": 301.0}, "10 to 300 g of salt"),
        ({"brine_g_l": 1.0}, "2 to 300 g of salt"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(PAGE, **change)
    with pytest.raises(ValueError, match="40 slices"):
        e.pour((0.0,) * 3, 1.0, 0.006, 0.5, 10.0)
    with pytest.raises(ValueError, match="share from 0 to 1"):
        e.pour((1.5,) * e.CELLS, 1.0, 0.006, 0.5, 10.0)


def test_the_five_checks_hold_as_their_words_state():
    found = {r.key: r for r in results("softener")}
    assert list(found) == ["sodium", "brine", "leak", "lasts", "freed"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found.values()] == [False, False, False, True, True]
    assert f"{found['sodium'].expected:.0f}" == "138" and f"{found['sodium'].measured:.1f}" == "137.9"
    assert f"{found['brine'].expected:.4f}" == f"{found['brine'].measured:.4f}" == "0.0685"
    assert f"{found['leak'].measured:.1f}" == "8.2"
    assert f"{found['lasts'].expected:.1f}" == "166.7"
    assert f"{found['freed'].expected:.1f}" == "92.4" and f"{found['freed'].measured:.1f}" == "90.6"
