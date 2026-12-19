"""Feeling a current's engine against the figures its page states.

Every figure in the page's catalogue sentences is asserted here: the knob's
25 V; the inside's 300 Ω and Lee's fingers, 40 kΩ to 1 MΩ dry and 4 to 15 kΩ
wet, so 80.3 kΩ to 2.0 MΩ and 8.3 to 30.3 kΩ between two fingertips, 0.012 to
0.31 mA and 0.83 to 3.0 mA at 25 V; Thompson's 70 (28 women from 0.20 to 0.40,
0.27 on average; 42 men from 0.20 to 0.80, 0.40; together 0.348 against his
0.35) and his larger contacts' 0.35, 0.76, 1.05 and 1.19 mA; women at 0.675 of
men; Carter and Coulter's 59 (the groups' 0.157 to 0.360 mA, 0.306 weighted,
the review's 0.291 the plain 0.2917, 29.39 V through their 101 kΩ); the voltages: 16.06 V for the first dry,
800 and 1600 V for all, 1.66, 12.1 and 24.2 V wet, 12.6 and 10.9 V for direct
current, wet a tenth of dry, under 2 V; Biegelmeier's 67.3, 44.9 and 3.8 kΩ,
0.37 mA at 25 V against Lee's 0.31; the standard's 0.5 and 5 mA, 0.5 mA wet from
4.15 V; the refusals;
and the checks' figures held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import feel_current, feel_figures

pytestmark = pytest.mark.unit

f = feel_current


def _touch(volts: float = 0.0, skin: str = "dry", kind: str = "ac") -> feel_current.FeelFigures:
    return feel_figures(f.Touch(volts=volts, skin=skin, kind=kind))


def test_the_page_starts_at_naught_dry_alternating_and_the_knob_ends_at_25_v():
    start = f.Touch()
    assert (start.volts, start.skin, start.kind) == (0.0, "dry", "ac")
    assert f.KNOB_V == 25.0
    shown = _touch()
    assert shown.low_ma == shown.high_ma == 0.0
    assert [g.state for g in shown.groups] == ["none", "none"]


def test_two_fingertips_are_the_inside_and_two_of_lee_s_contacts():
    assert f.INSIDE_OHM == 300.0
    assert f.TIP_OHM == {"dry": (40_000.0, 1_000_000.0), "wet": (4_000.0, 15_000.0)}
    least, most = f.resistance_ohm("dry")
    assert f"{least / 1000:.1f}" == "80.3" and f"{most / 1e6:.1f}" == "2.0"
    least, most = f.resistance_ohm("wet")
    assert f"{least / 1000:.1f}" == "8.3" and f"{most / 1000:.1f}" == "30.3"


def test_at_25_v_dry_fingertips_pass_a_hundredth_to_a_third_of_a_milliampere_wet_ones_up_to_3():
    dry, wet = _touch(25.0, "dry"), _touch(25.0, "wet")
    assert f"{dry.low_ma:.3f}" == "0.012" and f"{dry.high_ma:.2f}" == "0.31"
    assert f"{wet.low_ma:.2f}" == "0.83" and f"{wet.high_ma:.1f}" == "3.0"
    # Ohm's law: the current grows with the voltage, a straight line through naught.
    assert _touch(12.5, "wet").high_ma == pytest.approx(wet.high_ma / 2, rel=1e-15)


def test_thompson_s_fingertips_women_from_0_20_to_0_40_men_from_0_20_to_0_80():
    women, men = f.THRESHOLDS["ac"]
    assert (women.key, women.low_ma, women.mean_ma, women.high_ma, women.count) == ("women", 0.20, 0.27, 0.40, 28)
    assert (men.key, men.low_ma, men.mean_ma, men.high_ma, men.count) == ("men", 0.20, 0.40, 0.80, 42)
    assert women.count + men.count == 70
    # The lowest anyone felt: some 0.2 mA, the catalogue's figure.
    assert min(g.low_ma for g in f.THRESHOLDS["ac"]) == 0.2


def test_the_70_together_are_0_348_his_0_35_and_his_larger_contacts_need_more():
    assert f"{_touch().pooled_ma:.3f}" == "0.348"
    source = {"tap": 0.35, "pinch": 0.76, "grip": 1.05, "immersion": 1.19}
    for contact, stated in source.items():
        assert f"{f.pooled_ma(f.THOMPSON[contact]):.2f}" == f"{stated:.2f}", contact
    pooled = [f.pooled_ma(f.THOMPSON[c]) for c in source]
    assert pooled == sorted(pooled), "the larger the contact, the more current"


def test_women_feel_it_at_0_675_of_men():
    women, men = f.THRESHOLDS["ac"]
    assert f"{women.mean_ma / men.mean_ma:.3f}" == "0.675"


def test_carter_and_coulter_s_59_their_groups_from_0_157_to_0_360_weighted_0_306():
    (ages,) = f.THRESHOLDS["dc"]
    assert ages.count == 59 and (ages.low_ma, ages.high_ma) == (0.157, 0.360)
    assert f"{ages.mean_ma:.3f}" == "0.306"
    plain = sum(m for *_, m, _ in f.CARTER_DC) / len(f.CARTER_DC)
    assert f"{plain:.4f}" == "0.2917" and math.floor(plain * 1000) / 1000 == 0.291
    assert _touch(kind="dc").pooled_ma == ages.mean_ma
    # Their average subject: 0.291 mA through 101 kΩ, 29.39 V, a little beyond the knob, within Lee's dry pair.
    assert f"{f.volts_to_feel(0.291, 101_000.0):.2f}" == "29.39"
    least, most = f.resistance_ohm("dry")
    assert least < 101_000.0 < most


def test_alternating_current_dry_the_first_from_16_06_v_all_at_800_and_1600_v():
    women, men = _touch(25.0, "dry").groups
    assert f"{women.first_v:.2f}" == f"{men.first_v:.2f}" == "16.06"
    assert f"{women.all_v:.0f}" == "800" and f"{men.all_v:.0f}" == "1600"
    assert f"{men.first_v:.1f}" == "16.1" and f"{men.all_v / 1000:.1f}" == "1.6"
    assert women.state == men.state == "some"


def test_wet_the_first_from_1_66_v_all_by_12_1_and_24_2_v_a_tenth_of_dry():
    women, men = _touch(25.0, "wet").groups
    assert f"{women.first_v:.2f}" == "1.66" and f"{women.first_v:.1f}" == "1.7" and women.first_v < 2
    assert f"{women.all_v:.1f}" == "12.1" and f"{men.all_v:.1f}" == "24.2" and men.all_v < f.KNOB_V
    assert women.state == men.state == "all"
    dry = _touch(25.0, "dry").groups[0].first_v
    assert f"{dry / women.first_v:.1f}" == "9.7", "nearly ten times"


def test_direct_current_dry_the_first_from_12_6_v_wet_all_by_10_9_v():
    (dry,) = _touch(25.0, "dry", "dc").groups
    (wet,) = _touch(25.0, "wet", "dc").groups
    assert f"{dry.first_v:.1f}" == "12.6" and f"{wet.all_v:.1f}" == "10.9"


def test_who_feels_it_turns_from_none_to_some_to_all_at_the_group_s_voltages():
    women, _ = _touch(0.0, "wet").groups
    assert _touch(women.first_v - 1e-9, "wet").groups[0].state == "none"
    assert _touch(women.first_v, "wet").groups[0].state == "some"
    assert _touch(women.all_v, "wet").groups[0].state == "all"


def test_the_standard_s_lines_0_5_and_5_ma_for_alternating_current():
    assert f.IEC_LINES_MA == (0.5, 5.0)
    # Wet fingertips may pass the hardly perceived 0.5 mA from 4.15 V; even at the knob's end the
    # wettest pass 3.0 mA, under the let-go line.
    assert f"{f.volts_to_feel(0.5, f.resistance_ohm('wet')[0]):.2f}" == "4.15"
    assert _touch(25.0, "wet").high_ma < f.IEC_LINES_MA[1]


def test_biegelmeier_s_fingertips_67_3_44_9_and_3_8_kilohms_0_37_ma_at_25_v():
    assert f.fingertips_ohm(25.0) == 67_300.0 and f.fingertips_ohm(50.0) == 44_900.0
    assert f.fingertips_ohm(200.0) == 3_800.0
    at_25 = 25.0 / f.fingertips_ohm(25.0) * 1000
    assert f"{at_25:.2f}" == "0.37"
    assert at_25 > _touch(25.0).high_ma, "more than Lee's lightest dry touch, 0.31 mA"
    # Between the table's voltages ln Z runs straight: the middle is the geometric mean.
    assert f.fingertips_ohm(37.5) == pytest.approx(math.sqrt(67_300.0 * 44_900.0), rel=1e-12)
    falling = [f.fingertips_ohm(u) for u in range(25, 201, 5)]
    assert falling == sorted(falling, reverse=True)


def test_the_engine_refuses_what_the_page_cannot_set():
    with pytest.raises(ValueError, match="naught to 25 V"):
        f.Touch(volts=25.1)
    with pytest.raises(ValueError, match="naught to 25 V"):
        f.Touch(volts=math.nan)
    with pytest.raises(ValueError, match="dry or wet"):
        f.Touch(skin="oily")
    with pytest.raises(ValueError, match="alternating"):
        f.Touch(kind="pulsed")
    with pytest.raises(ValueError, match="dry or wet"):
        f.resistance_ohm("oily")
    with pytest.raises(ValueError, match="more than naught"):
        f.volts_to_feel(0.0, 1.0)
    with pytest.raises(ValueError, match="people in them"):
        f.pooled_ma(())
    with pytest.raises(ValueError, match="25 to 200 V"):
        f.fingertips_ohm(10.0)


def test_the_six_checks_hold():
    found = results("feel")
    keys = ["pooled_tap", "two_thirds", "dry_first", "wet_all", "fingertips_25", "iec_wet"]
    assert [r.key for r in found] == keys
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, True, True, False, True]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("feel")}
    assert f"{found['pooled_tap'].measured:.3f}" == "0.348" and found["pooled_tap"].expected == 0.35
    assert f"{found['two_thirds'].measured:.3f}" == "0.675"
    assert f"{100 * (found['two_thirds'].measured / (2 / 3) - 1):.2f}" == "1.25"
    assert f"{100 * (1 - (0.7 / 1.1) / (2 / 3)):.1f}" == "4.5" and f"{0.7 / 1.1:.3f}" == "0.636"
    assert f"{found['dry_first'].expected:.2f}" == "16.06" and found["dry_first"].setting["volts"] == 16.1
    assert f"{found['wet_all'].expected:.2f}" == "24.24" and found["wet_all"].setting["volts"] == 24.3
    assert f"{found['fingertips_25'].expected:.4f}" == "0.3715" and f"{found['fingertips_25'].expected:.3f}" == "0.371"
    assert f"{found['iec_wet'].expected:.2f}" == "4.15" and found["iec_wet"].setting["volts"] == 4.2
    assert _touch(4.2, "wet").high_ma > 0.5 > _touch(4.1, "wet").high_ma
    # Each case's setting shows what it says: someone may feel it, and everyone does.
    assert _touch(16.1).groups[0].state == "some" and _touch(24.3, "wet").groups[1].state == "all"
