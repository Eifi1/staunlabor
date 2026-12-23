"""The titration's engine against the chemistry its page states.

Every figure in the page's catalogue sentences is asserted here: hydrochloric acid
from pH 1.00 by 0.0017 a drop to 4.00, 7.00 and 10.00 at drops 499, 500 and 501;
acetic acid from 2.88, 1.3 % of it apart, over 4.76 half way (0.0035 a drop, the
least) to 8.73; phenolphthalein 1 % pink at pH 8.3 and 74 % at pH 10, methyl orange
at drop 497 in the one acid and 23 in the other; the leap a hundred times thinner,
7.00 to 8.00; 2.505 mmol counted for 2.500; household vinegar eight to ten times as
strong; OpenStax's 38 table values, 0.02 off at most; the status lines' cases; the
refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import acid_titration, titration_figures, titration_ph_after, titration_share

pytestmark = pytest.mark.unit

PAGE = acid_titration.Flask()
VINEGAR = acid_titration.Flask(acid="acetic")

#: OpenStax, Chemistry 2e, Table 14.2: 0.100 mol/L of lye added, mL, and the pH of
#: 25.00 mL of 0.100 mol/L hydrochloric and acetic acid.
TABLE = (
    (0.0, 1.00, 2.87),
    (5.0, 1.18, 4.14),
    (10.0, 1.37, 4.57),
    (15.0, 1.60, 4.92),
    (20.0, 1.95, 5.35),
    (22.0, 2.20, 5.61),
    (24.0, 2.69, 6.13),
    (24.5, 3.00, 6.44),
    (24.9, 3.70, 7.14),
    (25.0, 7.00, 8.72),
    (25.1, 10.30, 10.30),
    (25.5, 11.00, 11.00),
    (26.0, 11.29, 11.29),
    (28.0, 11.75, 11.75),
    (30.0, 11.96, 11.96),
    (35.0, 12.22, 12.22),
    (40.0, 12.36, 12.36),
    (45.0, 12.46, 12.46),
    (50.0, 12.52, 12.52),
)


def ph(flask: acid_titration.Flask, drops: int, digits: int = 2) -> str:
    return f"{titration_ph_after(flask, drops):.{digits}f}"


def step(flask: acid_titration.Flask, drops: int) -> float:
    """What drop ``drops`` raised the pH by."""
    return titration_ph_after(flask, drops) - titration_ph_after(flask, drops - 1)


def test_the_page_s_flask_takes_five_hundred_drops():
    f = titration_figures(PAGE)
    assert PAGE.strength_mol_l == 0.1 and PAGE.flask_ml == 25.0 and acid_titration.DROP_ML == 0.05
    assert f.equivalence_drops == pytest.approx(500, rel=1e-15) and acid_titration.most_drops(PAGE) == 1000
    assert f.base_ml == 0.0 and f"{f.acid_mmol:.3f}" == "2.500"
    assert titration_figures(replace(PAGE, drops=500)).base_ml == pytest.approx(25.0)
    # Twice as much acid takes twice as many drops.
    small, large = (titration_figures(replace(PAGE, flask_ml=ml)).equivalence_drops for ml in (20.0, 40.0))
    assert large == pytest.approx(2 * small)


def test_two_drops_carry_the_ph_from_4_to_10():
    assert [ph(PAGE, n) for n in (0, 499, 500, 501)] == ["1.00", "4.00", "7.00", "10.00"]
    assert f"{step(PAGE, 1):.4f}" == "0.0017"
    assert [f"{step(PAGE, n):.2f}" for n in (499, 500, 501)] == ["0.30", "3.00", "3.00"]
    # After that it is quiet again.
    assert step(PAGE, 502) < 0.31 and step(PAGE, 511) < 0.05
    # A five-hundredth of the acid is left after 499, in almost twice as much water.
    left, water = 25.0 - 499 * 0.05, 25.0 + 499 * 0.05
    assert left / 25.0 == pytest.approx(1 / 500)
    assert water / 25.0 == pytest.approx(2.0, abs=0.003)


def test_the_hydrogen_falls_to_a_millionth_and_the_drop_is_thinned_a_thousandfold():
    before, after = (acid_titration.hydrogen_mol_l(PAGE, n) for n in (499, 501))
    assert after / before == pytest.approx(1e-6, rel=0.01)
    volume = 25.0 + 501 * 0.05
    assert volume / 0.05 == pytest.approx(1000, rel=0.002)


def test_every_drop_raises_the_ph():
    for flask in (PAGE, VINEGAR, replace(PAGE, strength_mol_l=0.001), replace(VINEGAR, strength_mol_l=0.001)):
        course = [titration_ph_after(flask, n) for n in range(0, acid_titration.most_drops(flask) + 1, 7)]
        assert all(b > a for a, b in itertools.pairwise(course))


def test_no_charge_is_left_over():
    for flask in (PAGE, VINEGAR):
        for n in (0, 1, 250, 499, 500, 501, 900):
            h = acid_titration.hydrogen_mol_l(flask, n)
            volume = 25.0 + n * 0.05
            ka = 10**-4.756
            anion = 0.1 * 25.0 / volume * (1.0 if flask is PAGE else ka / (ka + h))
            sodium = 0.1 * n * 0.05 / volume
            assert sodium + h == pytest.approx(1e-14 / h + anion, rel=1e-9)


def test_acetic_acid_starts_higher_is_flattest_half_way_and_leaps_above_7():
    assert [ph(VINEGAR, n) for n in (0, 250, 500, 501)] == ["2.88", "4.76", "8.73", "10.00"]
    assert f"{100 * acid_titration.hydrogen_mol_l(VINEGAR, 0) / 0.1:.1f}" == "1.3"
    assert f"{step(VINEGAR, 251):.4f}" == "0.0035"
    steps = {n: step(VINEGAR, n) for n in range(1, 1001)}
    before_the_leap = {n: s for n, s in steps.items() if n <= 500}
    flattest = min(before_the_leap, key=before_the_leap.__getitem__)
    assert abs(flattest - 250) <= 10 and f"{steps[flattest]:.4f}" == "0.0035"


def test_openstax_s_38_values_are_met_within_two_hundredths():
    off = [
        abs(titration_ph_after(flask, round(ml / 0.05)) - value)
        for ml, *values in TABLE
        for flask, value in zip((PAGE, VINEGAR), values, strict=True)
    ]
    assert len(off) == 38 and max(off) <= 0.02
    assert f"{-math.log10(1.8e-5):.2f}" == "4.74"


def test_phenolphthalein_turns_both_acids_with_one_drop():
    for flask in (PAGE, VINEGAR):
        f = titration_figures(flask)
        assert f.begun_drop == f.turning_drop == 501
        assert f"{100 * f.share_turned:.0f}" == "74"
    assert titration_figures(PAGE).share_before < 1e-4
    assert f"{100 * titration_share('phenolphthalein', 8.3):.0f}" == "1"
    assert f"{100 * titration_share('phenolphthalein', 10.0):.0f}" == "74"


def test_methyl_orange_serves_the_strong_acid_only():
    assert titration_share("methyl_orange", 3.47) == pytest.approx(0.5)
    strong = titration_figures(replace(PAGE, indicator="methyl_orange"))
    weak = titration_figures(replace(VINEGAR, indicator="methyl_orange"))
    assert (strong.turning_drop, weak.turning_drop) == (497, 23)
    # A tenth of it has turned before the first drop: the status line without a drop's number.
    assert weak.begun_drop == 0
    # A hundred times thinner it has turned without any lye.
    thin = titration_figures(replace(VINEGAR, indicator="methyl_orange", strength_mol_l=0.001))
    assert thin.turning_drop == 0 and f"{100 * thin.share:.0f}" == "73"


def test_bromothymol_blue_turns_between_the_leap_s_two_drops():
    f = titration_figures(replace(PAGE, indicator="bromothymol"))
    assert f.turning_drop == f.begun_drop == 500 and f"{100 * f.share_turned:.0f}" == "50"
    assert titration_figures(replace(VINEGAR, indicator="bromothymol")).turning_drop == 498


def test_a_hundred_times_thinner_the_leap_is_smaller_and_the_pink_comes_little_by_little():
    thin = replace(PAGE, strength_mol_l=0.001)
    assert [ph(thin, n) for n in (500, 501)] == ["7.00", "8.00"]
    f = titration_figures(thin)
    assert (f.begun_drop, f.turning_drop) == (509, 543)


def test_the_count_tells_the_acid_to_a_fifth_of_a_percent():
    f = titration_figures(PAGE)
    assert f"{f.counted_mmol:.3f}" == "2.505"
    assert f.counted_mmol / f.acid_mmol - 1 == pytest.approx(0.002, rel=1e-6)


def test_vinegar_from_a_shop_is_eight_to_ten_times_as_strong():
    # German Wikipedia, "Essig": mostly 5 to 6 g of acetic acid in 100 mL; 60.05 g a mole.
    here_g_per_100_ml = 0.1 * 60.052 / 10
    assert [round(g / here_g_per_100_ml) for g in (5.0, 6.0)] == [8, 10]


def test_every_dye_has_turned_by_the_last_drop():
    for acid in acid_titration.ACIDS:
        for dye in acid_titration.INDICATORS:
            for strength in (0.001, 0.01, 0.1, 0.2):
                for ml in (5.0, 10.0, 25.0, 50.0):
                    flask = acid_titration.Flask(acid, dye, strength, ml)
                    f = titration_figures(flask)
                    assert f.share_turned >= acid_titration.TURNED
                    assert f.begun_drop <= f.turning_drop <= acid_titration.most_drops(flask)


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"acid": "citric"}, "the acid is"),
        ({"indicator": "litmus"}, "the indicator is"),
        ({"strength_mol_l": 0.0}, "the solutions are"),
        ({"strength_mol_l": math.nan}, "the solutions are"),
        ({"flask_ml": 51.0}, "the flask holds"),
        ({"drops": -1}, "the drops are whole"),
        ({"drops": 1001}, "the drops are whole"),
    ],
)
def test_what_no_flask_is_gets_refused(change: dict[str, float | str], words: str):
    with pytest.raises(ValueError, match=words):
        replace(PAGE, **change)


def test_a_dye_or_a_ph_that_is_none_gets_refused():
    with pytest.raises(ValueError, match="the indicator is"):
        titration_share("litmus", 7.0)
    with pytest.raises(ValueError, match="a pH is a number"):
        titration_share("phenolphthalein", math.inf)


def test_the_checks_hold_and_say_what_their_words_say():
    by_key = {r.key: r for r in results("titration")}
    assert list(by_key) == ["before", "after", "vinegar", "half", "thin", "pink"]
    assert all(r.deviation <= r.tolerance for r in by_key.values())
    shown = {key: f"{r.measured:.2f}" for key, r in by_key.items()}
    assert shown == {
        "before": "3.70",
        "after": "10.30",
        "vinegar": "8.73",
        "half": "4.76",
        "thin": "8.00",
        "pink": "0.74",
    }
    # What the page says of the differences.
    assert abs(by_key["before"].measured - by_key["before"].expected) < 1e-6
    assert f"{by_key['after'].measured - by_key['before'].measured:.1f}" == "6.6"
    assert f"{by_key['half'].measured - 4.756:.4f}" == "0.0005"
    vinegar = by_key["vinegar"]
    allowed = 2e-5 * vinegar.expected
    assert 2.5 < allowed / abs(vinegar.measured - vinegar.expected) < 4
