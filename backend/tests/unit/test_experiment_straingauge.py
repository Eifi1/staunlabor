"""The weighing wire's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: 75 kg on four bars, 184 N each, a strain of 376
millionths, a third of a millimetre on a wire a metre long, 0.26 Ω of 350, 3.76 mV between two middles near 2.5 V; one,
two and four gauges; 25 kg shown for nobody; ten degrees taken by one gauge for 24.6 kg and by two or four for nothing;
a gram of noise; the data sheets' figures; the bridge against Kirchhoff's laws; the refusals; the checks.
"""

from __future__ import annotations

import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import wheatstone_strain as engine
from staunlabor.domain.experiments.wheatstone_strain import Scale, balance, figures

pytestmark = pytest.mark.unit

#: The trim that balances the page's bridge at 20 °C, and its visitor.
EVEN = 0.001
KG = 75.0
#: The page's years. Wikipedia, "Wheatstone bridge": "invented by Samuel Hunter Christie … in 1833 and improved and
#: popularized by Sir Charles Wheatstone in 1843". The gauge: 1938 by Wikipedia's "Strain gauge", 1936 by Cimbala.
CHRISTIE, WHEATSTONE = 1833, 1843
GAUGE_INVENTED = (1936, 1938)


def test_75_kg_bend_each_bar_with_184_n_and_stretch_its_wire_by_376_millionths():
    f = figures(Scale(KG, trim=EVEN))
    assert f"{KG / engine.BARS:.2f}" == "18.75" and f"{f.force_n:.0f}" == "184"
    assert f"{1e6 * f.strain:.0f}" == "376"
    # A wire a metre long would grow by 0.38 mm: about four ten-thousandths.
    assert f"{1000 * f.strain:.2f}" == "0.38" and round(1e4 * f.strain) == 4
    # A whole thousandth takes 200 kg, 50 on each bar.
    assert f"{1000 * figures(Scale(200.0)).strain:.2f}" == "1.00"
    # Twice the load, twice the strain; a bar twice as thick bends its surface a quarter as much.
    assert figures(Scale(2 * KG)).strain == pytest.approx(2 * f.strain, rel=1e-12)
    assert engine.strain(KG, 16.0) == pytest.approx(engine.strain(KG, 8.0) / 4, rel=1e-12)


def test_the_strain_follows_from_the_bending_moment():
    moment = KG * engine.G0 / 4 * engine.ARM_M
    inertia = engine.WIDTH_M * 0.009**3 / 12
    assert engine.strain(KG, 9.0) == pytest.approx(moment * 0.0045 / inertia / engine.E_PA, rel=1e-12)
    # 25.5 MPa on the surface.
    assert f"{engine.E_PA * engine.strain(KG, 9.0) / 1e6:.1f}" == "25.5"


def test_the_wire_changes_by_a_quarter_of_an_ohm_in_350():
    f = figures(Scale(KG, trim=EVEN))
    assert engine.R0_OHM == 350.0 and engine.K == 2.0 and engine.SUPPLY_V == 5.0
    assert f"{f.change_ohm:.2f}" == "0.26" and f"{f.ohms[2]:.2f}" == "350.26"
    assert f"{100 * f.change_ohm / 350:.3f}" == "0.075"
    # 100 g more change a millionth of it.
    more = figures(Scale(KG + 0.1, trim=EVEN))
    assert f"{1e6 * (more.change_ohm - f.change_ohm) / 350:.1f}" == "1.0"


def test_the_bridge_leaves_only_the_difference():
    f = figures(Scale(KG, trim=EVEN))
    assert f"{f.left_v:.4f}" == "2.4981" and f"{f.right_v:.4f}" == "2.5019"
    assert f"{1000 * f.bridge_v:.2f}" == "3.76"
    assert f"{f.shown_kg:.1f}" == "75.0"
    assert f"{1e6 * f.per_kg_v:.0f}" == "50"
    # One middle alone moves by 0.075 % of its 2.5 V.
    assert f"{100 * (f.right_v / 2.5 - 1):.3f}" == "0.075"


def test_the_bridge_obeys_kirchhoff():
    """The currents of the two branches, each the battery over its two resistances, and the drops along them."""
    for scale in (Scale(KG), Scale(120.0, 1, 11.0, 33.0, -0.002), Scale(200.0, 2, 8.0, 0.0, 0.003)):
        f = figures(scale)
        r1, r2, r3, r4 = f.ohms
        left_a, right_a = engine.SUPPLY_V / (r1 + r2), engine.SUPPLY_V / (r3 + r4)
        assert engine.SUPPLY_V - left_a * r1 == pytest.approx(f.left_v, rel=1e-12)
        assert engine.SUPPLY_V - right_a * r4 == pytest.approx(f.right_v, rel=1e-12)
        assert f.bridge_v == pytest.approx((r3 * r1 - r2 * r4) / ((r1 + r2) * (r3 + r4)) * 5, rel=1e-9)


def test_four_gauges_give_four_times_one_s_voltage():
    one, two, four = (1000 * figures(Scale(KG, n, trim=EVEN)).bridge_v for n in (1, 2, 4))
    assert [f"{v:.2f}" for v in (one, two, four)] == ["0.94", "1.88", "3.76"]
    # The noise of the converter: 4, 2 and 1 g.
    assert engine.NOISE_V == 50e-9
    assert [f"{figures(Scale(KG, n)).noise_g:.0f}" for n in (1, 2, 4)] == ["4", "2", "1"]


def test_the_empty_scale_shows_25_kg_until_it_is_balanced():
    assert engine.UNEQUAL == 0.001
    f = figures(Scale())
    assert f"{f.shown_kg:.1f}" == "25.0" and f.shown_kg == f.empty_kg
    assert f"{f.ohms[0]:.2f}" == "350.35" and f"{1000 * f.bridge_v:.2f}" == "1.25"
    # With somebody on it, it shows 25 kg too much.
    assert f"{figures(Scale(KG)).shown_kg:.1f}" == "100.0"
    assert f"{figures(Scale(gauges=1)).shown_kg:.0f}" == "100"
    assert balance(Scale()) == pytest.approx(EVEN, rel=1e-9)
    assert abs(figures(Scale(trim=balance(Scale()))).shown_kg) < 1e-9
    assert figures(Scale(trim=EVEN)).shown_kg == 0.0


def test_ten_degrees_are_24_6_kg_to_one_gauge_and_nothing_to_a_pair():
    warm = [figures(Scale(0.0, n, temp_c=30.0, trim=EVEN)).empty_kg for n in (1, 2, 4)]
    assert f"{warm[0]:.1f}" == "24.6" and abs(warm[1]) < 1e-9 and abs(warm[2]) < 1e-9
    assert f"{figures(Scale(0.0, 1, temp_c=21.0, trim=EVEN)).empty_kg:.1f}" == "2.5"
    # With 75 kg on it: 99.5 kg shown by one gauge, 75.0 by four, 12 g less than right.
    assert f"{figures(Scale(KG, 1, temp_c=30.0, trim=EVEN)).shown_kg:.1f}" == "99.5"
    four = figures(Scale(KG, 4, temp_c=30.0, trim=EVEN)).shown_kg
    assert f"{four:.1f}" == "75.0" and f"{1000 * (KG - four):.0f}" == "12"
    # Balanced again while warm, one gauge is right too.
    again = Scale(0.0, 1, temp_c=30.0)
    assert f"{figures(Scale(KG, 1, temp_c=30.0, trim=balance(again))).shown_kg:.1f}" == "75.0"
    # 24.6 millionths a kelvin: 8 from the resistance, 16.6 from the bar growing under the wire.
    grown = engine.K * (engine.BETA_BAR - engine.BETA_WIRE)
    assert f"{1e6 * grown:.1f}" == "16.6" and f"{1e6 * (grown + engine.ALPHA):.1f}" == "24.6"


def test_the_display_is_off_only_by_the_bridge_s_curve():
    """Balanced at 20 °C, two and four gauges are exact, one falls short by 0.2 kg at the end."""
    for mass in (5.0, KG, 200.0):
        for n in (2, 4):
            assert figures(Scale(mass, n, trim=EVEN)).shown_kg == pytest.approx(mass, rel=1e-9)
    assert f"{200 - figures(Scale(200.0, 1, trim=EVEN)).shown_kg:.1f}" == "0.2"
    # Thick or thin, the display knows its bar.
    for thick in engine.THICK_MM:
        assert figures(Scale(KG, thick_mm=thick, trim=EVEN)).shown_kg == pytest.approx(KG, rel=1e-9)
    # Within the converter's ±20 mV wherever the sliders stand.
    for mass in engine.MASS_KG:
        for trim in engine.TRIM:
            for temp in engine.TEMP_C:
                assert abs(figures(Scale(mass, 4, 8.0, temp, trim)).bridge_v) < 0.02


def test_two_and_four_gauges_have_no_curve_and_warmth_only_changes_what_a_kilogram_gives():
    for n in (2, 4):
        for temp, shown in ((0.0, "200.1"), (20.0, "200.0"), (40.0, "199.9")):
            trim = balance(Scale(gauges=n, temp_c=temp))
            each = [figures(Scale(mass, n, temp_c=temp, trim=trim)).shown_kg / mass for mass in (50.0, 100.0, 200.0)]
            assert each == pytest.approx([each[0]] * 3, rel=1e-9)
            assert f"{200 * each[0]:.1f}" == shown
    # One gauge's kilograms count for less, the more of them there are.
    one = [figures(Scale(mass, 1, trim=EVEN)).shown_kg / mass for mass in (50.0, 100.0, 200.0)]
    assert one[0] > one[1] > one[2]


def test_the_years_of_the_bridge_and_of_the_gauge():
    locale = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/en.json"
    words = json.loads(locale.read_text(encoding="utf-8"))["experiments"]["straingauge"]["sweet"]["history"]
    assert f"in {CHRISTIE}" in words and f"in {WHEATSTONE}" in words
    assert "in the 1930s" in words and all(1930 <= year < 1940 for year in GAUGE_INVENTED)


def test_the_balance_stays_within_the_trim_at_every_temperature():
    for n in engine.GAUGES:
        for temp in engine.TEMP_C:
            trim = balance(Scale(gauges=n, temp_c=temp))
            assert engine.TRIM[0] < trim < engine.TRIM[1]
            assert abs(figures(Scale(gauges=n, temp_c=temp, trim=trim)).empty_kg) < 1e-6


def test_the_wire_s_geometry_makes_two_where_its_volume_stays():
    """``R = ρL/A`` with ``L·A`` kept: ``(1 + ε)²``, so ``k = 2`` for a small strain."""
    e = 1e-6
    assert ((1 + e) ** 2 - 1) / e == pytest.approx(engine.K, rel=1e-5)


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"mass_kg": -1.0}, "0 to 200 kg"),
        ({"mass_kg": 201.0}, "0 to 200 kg"),
        ({"mass_kg": math.nan}, "0 to 200 kg"),
        ({"gauges": 3}, "one, two or four"),
        ({"thick_mm": 7.0}, "8 to 16 mm"),
        ({"temp_c": 41.0}, "0 to 40"),
        ({"trim": 0.004}, "three thousandths"),
    ],
)
def test_the_engine_refuses_what_is_no_such_scale(change: dict[str, float], words: str):
    with pytest.raises(ValueError, match=words):
        Scale(**change)  # type: ignore[arg-type]


def test_the_six_checks_hold():
    found = results("straingauge")
    assert [r.key for r in found] == ["quarter", "full", "balance", "cell", "bar", "warm"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, True, False, True, True]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("straingauge")}
    # The page's own words on the cell's drift, and the 0.05 % by which the bridge falls short of the straight line.
    assert found["cell"].sources[0].quote.endswith("Temp. Effect on Zero %FS/10℃ 1")
    assert f"{100 * found['quarter'].deviation:.2f}" == "0.05"
    assert f"{1e6 * (engine.BETA_BAR - engine.BETA_WIRE):.1f}" == "8.3" and engine.ALPHA == 8e-6
    assert found["quarter"].expected == 1.13 and f"{found['quarter'].setting['mass_kg']:.1f}" == "90.3"
    assert found["full"].expected == pytest.approx(10.0) and f"{found['full'].setting['mass_kg']:.1f}" == "199.7"
    assert f"{found['balance'].expected:.2f}" == "350.44"
    assert f"{350 * (1 + 1e-5 * 24.6):.2f}" == "350.09" and f"{350.35 * 350.09 / 350:.2f}" == "350.44"
    assert f"{found['balance'].expected / 350.35:.6f}" == "1.000246"
    assert f"{1000 * found['balance'].setting['trim']:.2f}" == "1.25"
    assert found["cell"].expected == 1.0
    assert f"{found['bar'].expected:.0f}" == "376"
    assert f"{found['warm'].expected:.1f}" == "24.6"
    # The bar's step: 183.9 N, 8.27 N·m, 0.324 cm³, 25.5 MPa.
    force = KG * engine.G0 / 4
    assert f"{force:.1f}" == "183.9" and f"{force * engine.ARM_M:.2f}" == "8.27"
    assert f"{1e6 * engine.WIDTH_M * 0.009**2 / 6:.3f}" == "0.324"
    assert engine.ARM_M == 0.045 and engine.WIDTH_M == 0.024 and engine.E_PA == 68e9
