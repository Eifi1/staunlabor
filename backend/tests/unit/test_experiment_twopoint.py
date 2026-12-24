"""The two points' engine against what its page states.

Every figure in the page's sentences is asserted here: 2.5 mm needed at the fingertip and
37.5 on the calf, fifteen times as much and nearly 4 cm, at 7.5 in the palm, 11.5 on the
forehead, 24.5 on the lower back; the fibres 1.2 and 7.5 mm apart, 69 and 1.8 on a square
centimetre; the rule's 2.4, 7.1, 4.7 and 14.5 mm, near what was measured on the hand and
up to 2.6 times too little elsewhere; its half at one and a half spacings; the palms'
2.5 % of the skin and 14 % of the fibres, the face's 4.5 and 20, the trunk's 30 and 18;
Weinstein's 43 mm on the back, read off a figure; the refusals; and the checks.
"""

from __future__ import annotations

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import touch_two_point as tp
from staunlabor.domain.experiments import twopoint_body, twopoint_figures

pytestmark = pytest.mark.unit

#: Mancini and others, 2014: "Sixteen volunteers took part in Experiment 1 (9 females; mean age … = 23 ± 2.8 years)".
SUBJECTS, MEAN_AGE = 16, 23
#: Corniani and Saal's Figure 2B: the axis' 10 and 50 mm at the pixels 1096 and 513, Weinstein's dot for the back at 612.5.
WEINSTEIN_BACK_MM = 10 + (1096 - 612.5) * 40 / (1096 - 513)

#: Mancini's Figure 2, lower panel, the touches one after the other: the palm's bar from pixel 648 up to 627.6.
SUCCESSIVE_PALM_MM = (648 - 627.6) / 4.6
#: Corniani and Saal, §Glabrous Skin of the Hand: "10 units/cm2 in the palm".
PALM_PER_CM2 = 10


def at(place: str, gap_mm: float = 3.0, shift: float = 0.25) -> tp.TouchFigures:
    return twopoint_figures(tp.Touch(place, gap_mm, shift))


def test_the_page_starts_at_the_fingertip_where_three_millimetres_are_enough_and_nowhere_else():
    start = tp.Touch()
    assert (start.place, start.gap_mm) == ("fingertip", 3.0)
    f = twopoint_figures(start)
    assert f.felt and f.places == 1 and f.chance == 1.0 and f.calm >= 1
    assert len(tp.PLACES) == 11


def test_the_calf_needs_fifteen_times_the_fingertip_s_gap():
    needed = {key: place.measured_mm for key, place in tp.PLACES.items()}
    assert needed["fingertip"] == 2.5 and needed["calf"] == 37.5 and needed["calf"] / needed["fingertip"] == 15
    assert needed["palm"] == 7.5 and needed["forehead"] == 11.5 and needed["lower_back"] == 24.5
    assert list(needed.values()) == sorted(needed.values())
    assert (SUBJECTS, MEAN_AGE) == (16, 23)
    assert pytest.approx(43, abs=0.5) == WEINSTEIN_BACK_MM


def test_the_measured_gaps_are_the_bars_of_the_figure_at_46_pixels_a_centimetre():
    # The bars' upper edges, the baseline at pixel 227.
    tops = {"palm": 192, "hand_back": 156, "forearm": 119.3, "forehead": 174.5, "shoulder": 85, "lower_back": 114.4}
    tops |= {"fingertip": 216, "thigh": 102.8, "calf": 53.5, "foot_back": 124.8, "sole": 163.2}
    assert tops.keys() == tp.PLACES.keys()
    for key, top in tops.items():
        assert (227 - top) / 4.6 == pytest.approx(tp.PLACES[key].measured_mm, abs=0.3), key


def test_the_fibres_stand_1_2_mm_apart_at_the_fingertip_and_7_5_on_the_back():
    tip, back = at("fingertip"), at("lower_back")
    assert tip.spacing_mm == 1.2 and back.spacing_mm == 7.5
    assert f"{tip.per_cm2:.0f}" == "69" and f"{back.per_cm2:.1f}" == "1.8"
    assert tp.PLACES["hand_back"].spacing_mm == tp.PLACES["forearm"].spacing_mm
    assert tp.PLACES["foot_back"].spacing_mm == tp.PLACES["calf"].spacing_mm


def test_the_rule_is_near_on_the_hand_and_asks_too_little_everywhere_else():
    assert at("fingertip").sure_mm == 2.4 and at("palm").sure_mm == pytest.approx(7.1)
    assert at("forehead").sure_mm == pytest.approx(4.7) and at("calf").sure_mm == 14.5
    ratio = {key: place.measured_mm / (2 * place.spacing_mm) for key, place in tp.PLACES.items()}
    assert all(1 < ratio[key] < 1.07 for key in ("fingertip", "palm"))
    assert all(r > 1.2 for key, r in ratio.items() if key not in ("fingertip", "palm"))
    assert max(ratio, key=ratio.__getitem__) == "calf" and f"{ratio['calf']:.1f}" == "2.6"
    assert at("calf").needed == pytest.approx(2 * ratio["calf"])


def test_at_once_every_place_needs_the_rule_s_gap_and_one_after_the_other_the_palm_needs_less():
    assert all(place.measured_mm >= 2 * place.spacing_mm for place in tp.PLACES.values())
    assert pytest.approx(4.5, abs=0.1) == SUCCESSIVE_PALM_MM
    assert at("palm").sure_mm > SUCCESSIVE_PALM_MM


def test_the_forehead_has_the_second_densest_fibres_and_needs_more_than_the_palm():
    assert sorted(tp.PLACES, key=lambda key: tp.PLACES[key].spacing_mm)[:3] == ["fingertip", "forehead", "palm"]
    assert at("forehead").measured_mm > at("palm").measured_mm


def test_with_the_text_s_ten_fibres_on_the_palm_the_rule_would_ask_for_6_3_mm():
    assert f"{at('palm').per_cm2:.1f}" == "7.9"
    assert f"{2 * 10 / PALM_PER_CM2**0.5:.1f}" == "6.3"


@pytest.mark.parametrize("place", list(tp.PLACES))
def test_the_chance_is_the_share_of_the_grid_s_lies_with_a_calm_fibre_between(place):
    s = tp.PLACES[place].spacing_mm
    assert tp.chance(place, 1.5 * s) == pytest.approx(0.5)
    assert tp.chance(place, s) == pytest.approx(0) and tp.chance(place, 2 * s) == pytest.approx(1)
    lies = 2000
    for gap in (1.0, 0.9 * s, 1.31 * s, 1.77 * s, 2.4 * s):
        gap = min(50.0, max(1.0, gap))
        calm = sum(at(place, gap, (i + 0.5) / lies).calm > 0 for i in range(lies))
        assert calm / lies == pytest.approx(tp.chance(place, gap), abs=1.5 / lies)


@pytest.mark.parametrize("gap", [1.0, 7.3, 24.5, 50.0])
def test_the_fibres_stirred_are_the_nearest_to_the_points(gap):
    for place, there in tp.PLACES.items():
        for shift in (0.0, 0.3, 0.77):
            f = at(place, gap, shift)
            row = {k: (k + shift) * there.spacing_mm for k in range(-60, 61)}
            for k, point in ((f.first, -gap / 2), (f.second, gap / 2)):
                assert abs(row[k] - point) <= min(abs(x - point) for x in row.values()) + 1e-9
            assert f.calm == len([k for k in row if f.first < k < f.second])


def test_a_touch_elsewhere_shifts_the_grid_evenly():
    lies = [tp.landing(n) for n in range(4000)]
    assert all(0 <= u < 1 for u in lies)
    assert sum(lies) / len(lies) == pytest.approx(0.5, abs=0.02)


def test_at_40_mm_every_place_feels_two():
    assert at("calf", 40.0).places == 11 and at("calf", 40.0).felt
    assert at("forearm", 10.0).places == 2 and not at("forearm", 10.0).felt


def test_the_palms_are_a_fortieth_of_the_skin_and_a_seventh_of_the_fibres():
    parts = twopoint_body()
    said = {"hands": ("2.5", "14"), "face": ("4.5", "20")}
    for key, (skin, fibres) in said.items():
        assert f"{100 * parts[key].skin:.1f}" == skin and f"{100 * parts[key].fibres:.0f}" == fibres
    assert f"{100 * parts['trunk'].skin:.0f}" == "30" and f"{100 * parts['trunk'].fibres:.0f}" == "18"
    assert sum(p.skin for p in parts.values()) == pytest.approx(1)
    assert sum(p.fibres for p in parts.values()) == pytest.approx(1)
    # The source's own totals: 230,000 fibres on 15,000 cm².
    assert sum(n for _, n in tp.PARTS.values()) == pytest.approx(230_000, rel=0.01)
    assert sum(a for a, _ in tp.PARTS.values()) == pytest.approx(15_000, rel=0.001)
    assert sum(n for _, n in tp.PARTS.values()) == 228_723 and sum(a for a, _ in tp.PARTS.values()) == 14_994


def test_a_place_a_gap_and_a_shift_out_of_bounds_are_refused():
    with pytest.raises(ValueError, match="the place is one of"):
        tp.Touch(place="nose")
    for gap in (0.9, 50.1, float("nan")):
        with pytest.raises(ValueError, match="1 to 50 mm apart"):
            tp.Touch(gap_mm=gap)
    for shift in (-0.1, 1.0, float("nan")):
        with pytest.raises(ValueError, match="under one spacing"):
            tp.Touch(shift=shift)


def test_the_check_cases_say_what_their_words_say():
    found = {r.key: r for r in results("twopoint")}
    assert list(found) == ["tip_density", "palm_spacing", "tip_gap", "forearm_chance", "palms", "six_times"]
    for r in found.values():
        assert abs(r.measured - r.expected) <= r.tolerance * abs(r.expected), r.key
    assert found["tip_density"].expected == 70 and found["palm_spacing"].expected == 3.53
    assert found["tip_gap"].measured == 2.4 and found["tip_gap"].expected == 2.5
    assert f"{found['forearm_chance'].expected:.0f}" == "57"
    assert f"{found['palms'].measured:.1f}" == "14.4" and found["six_times"].expected == 6
    assert {key for key, r in found.items() if r.derived} == {"forearm_chance", "six_times"}
