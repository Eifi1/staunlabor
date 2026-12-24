"""The limescale's engine against the chemistry its page states.

Every figure in the page's catalogue sentences is asserted here: 273 mg of stone in
a litre at 10 °C under 2 % of carbon dioxide, 129 under 0.25 % (some twice for
eight times), 69 under the air outside; 94 kept in a cave of 0.1 %, 22 in the
kettle at 90 °C, some 70 by either cause alone; 27 °fH, the fourth Swiss class;
the stalagmite's 0.28 mm a year, a metre in some 3600 years; 92 g of crust from a
litre a day; the constants at 25 °C against Plummer and Busenberg's abstract; the
water against PHREEQC, run by hand on 2026-12-23, within 0.1 % to 50 °C and 0.7 %
to 90; the status lines' cases; the refusals; the checks' figures held to their
words. What was measured in the Jura and what Dreybrodt gives stand here as the
sources have them, and are only quoted.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import carbonate_water, limescale_figures, limescale_saturated

pytestmark = pytest.mark.unit

PAGE = carbonate_water.Way()

#: S. Rowan et al., Biogeosciences 22 (2025) 6173, conclusions: carbon dioxide in the rock above
#: the cave of Milandre ("∼ 3000 to ∼ 37 000 ppmV") and in it ("atmospheric to ∼ 30 000 ppmV").
MILANDRE_ROCK_PERCENT = (0.3, 3.7)
MILANDRE_CAVE_MOST_PERCENT = 3.0
#: W. Dreybrodt, Physik Journal 8 (2009) Nr. 2, S. 27: at 2 mol/m³ too much, "Wachstumsraten von
#: 0,2 bis 2 mm/Jahr. Solche Werte sind auch in Höhlen an aktiv wachsenden Stalagmiten beobachtet
#: worden".
DREYBRODT_MM_YEAR = (0.2, 2.0)
#: The Swiss water trade's leaflet TWI 13 (2008): "grösser 25 bis 32 … ziemlich hart".
FAIRLY_HARD_FH = (25.0, 32.0)

#: PHREEQC 3 with the USGS's ``wateq4f.dat``: °C, carbon dioxide in %, pH, calcium in mmol/kg.
PHREEQC = (
    (0.01, 0.042, 8.247, 0.8191),
    (0.01, 10.0, 6.696, 5.9001),
    (10.0, 0.042, 8.219, 0.6926),
    (10.0, 0.1, 7.972, 0.9348),
    (10.0, 1.0, 7.318, 2.1192),
    (10.0, 3.5, 6.963, 3.3524),
    (25.0, 0.042, 8.198, 0.5429),
    (25.0, 1.0, 7.297, 1.6459),
    (25.0, 10.0, 6.646, 3.8400),
    (50.0, 0.042, 8.199, 0.3687),
    (50.0, 10.0, 6.645, 2.5125),
    (75.0, 0.042, 8.217, 0.2596),
    (75.0, 10.0, 6.668, 1.6506),
    (90.0, 0.042, 8.224, 0.2180),
    (90.0, 10.0, 6.687, 1.2829),
)


def mg(percent: float, celsius: float) -> str:
    return f"{limescale_saturated(percent, celsius).stone_mg_l:.0f}"


def test_the_constants_are_plummer_and_busenberg_s_at_25_degrees():
    logs = {name: math.log10(k) for name, k in carbonate_water.constants_at(25.0).items()}
    # The abstract: calcite −8.480, CaHCO₃⁺ 1.11 ± 0.07, CaCO₃⁰ 3.22 ± 0.14.
    assert f"{logs['kc']:.2f}" == "-8.48"
    assert f"{logs['k_cahco3']:.2f}" == "1.11" and f"{logs['k_caco3']:.2f}" == "3.22"
    # wateq4f.dat's own round values: the gas −1.468, both steps 16.681, the second 10.329, water −14.
    assert logs["kh"] == pytest.approx(-1.468, abs=0.001)
    assert logs["k2"] == pytest.approx(-10.329, abs=0.001)
    assert logs["k1"] + logs["k2"] == pytest.approx(-16.681, abs=0.001)
    assert logs["kw"] == pytest.approx(-14.0, abs=0.001)


def test_water_s_two_numbers_for_the_ions():
    a, b = carbonate_water.screening(25.0)
    assert f"{a:.2f}" == "0.51" and f"{b:.2f}" == "0.33"
    # Malmberg and Maryott's fit, and what they measured at 25 °C, 78.30.
    p0, p1, p2, p3 = carbonate_water.PERMITTIVITY
    assert p0 + 25 * (p1 + 25 * (p2 + 25 * p3)) == pytest.approx(78.30, abs=0.01)
    assert [ion for ion, (_, _, linear) in carbonate_water.IONS.items() if linear] == ["ca"]


@pytest.mark.parametrize(("celsius", "percent", "ph", "calcium"), PHREEQC)
def test_the_water_is_phreeqc_s(celsius: float, percent: float, ph: float, calcium: float):
    water = limescale_saturated(percent, celsius)
    assert water.ph == pytest.approx(ph, abs=0.0015)
    assert water.calcium_mol_l * 1000 == pytest.approx(calcium, rel=0.0011 if celsius <= 50 else 0.007)


def test_the_charges_come_out_even_and_the_turns_have_settled(monkeypatch: pytest.MonkeyPatch):
    before = [limescale_saturated(p, t) for p, t in itertools.product((0.042, 1.0, 10.0), (0.0, 25.0, 90.0))]
    monkeypatch.setattr(carbonate_water, "_TURNS", 40)
    after = [limescale_saturated(p, t) for p, t in itertools.product((0.042, 1.0, 10.0), (0.0, 25.0, 90.0))]
    for few, many in zip(before, after, strict=True):
        assert few.calcium_mol_l == pytest.approx(many.calcium_mol_l, rel=1e-9)
        # Some twice as much hydrogen carbonate as calcium: the page's cube root rests on it.
        assert 5.9 < few.ph < 8.4


def test_ions_that_counted_whole_would_dissolve_too_little(monkeypatch: pytest.MonkeyPatch):
    real = limescale_saturated(2.0, 10.0).stone_mg_l
    monkeypatch.setattr(carbonate_water, "_activity", lambda *_: 1.0)
    assert limescale_saturated(2.0, 10.0).stone_mg_l < 0.9 * real


def test_eight_times_the_carbon_dioxide_carries_some_twice_the_stone():
    assert (mg(0.25, 10), mg(2.0, 10)) == ("129", "273")
    assert limescale_saturated(2.0, 10).stone_mg_l / limescale_saturated(0.25, 10).stone_mg_l == pytest.approx(
        2.0, rel=0.06
    )
    assert carbonate_water.OUTSIDE_PERCENT == 0.042


def test_the_page_s_drop():
    f = limescale_figures(PAGE)
    assert (PAGE.soil_percent, PAGE.ground_c, PAGE.cave_percent, PAGE.kettle_c) == (2.0, 10.0, 0.1, 90.0)
    assert [f"{x:.0f}" for x in (f.rock_mg_l, f.cave_keeps_mg_l, f.kettle_keeps_mg_l)] == ["273", "94", "22"]
    assert [f"{x:.0f}" for x in (f.cave_leaves_mg_l, f.kettle_leaves_mg_l)] == ["180", "251"]
    assert f"{f.hardness_fh:.0f}" == "27" and carbonate_water.MG_L_PER_FH == 10.0
    assert FAIRLY_HARD_FH[0] < f.hardness_fh <= FAIRLY_HARD_FH[1] and f.hardness_class == 3
    assert carbonate_water.CLASS_ENDS_FH[2:4] == FAIRLY_HARD_FH
    assert f"{f.kettle_g_year:.0f}" == "92"
    assert mg(0.042, 10) == "69"


def test_either_cause_alone_would_leave_some_seventy_in_the_kettle():
    # The carbon dioxide gone and the water cold; the water hot and the soil's carbon dioxide still there.
    for percent, celsius in ((0.042, 10.0), (2.0, 90.0)):
        assert limescale_saturated(percent, celsius).stone_mg_l == pytest.approx(70, abs=3)


def test_the_stalagmite_grows_a_metre_in_some_3600_years():
    f = limescale_figures(PAGE)
    assert f"{f.growth_mm_year:.2f}" == "0.28"
    assert 1000 / f.growth_mm_year == pytest.approx(3600, abs=50)
    # Dreybrodt's range is for 2 mol/m³ too much; the page's drop has 1.8.
    assert f.cave_leaves_mg_l / carbonate_water.MOLAR_G == pytest.approx(1.8, abs=0.01)
    assert DREYBRODT_MM_YEAR[0] < f.growth_mm_year < DREYBRODT_MM_YEAR[1]
    # Their α at 0, 10 and 30 °C: 5.2·10⁻⁶, 1.3·10⁻⁵ and 5.3·10⁻⁵ cm/s.
    a0, a1, a2 = carbonate_water.ALPHA
    alphas = [a0 + a1 * t + a2 * t * t for t in (0, 10, 30)]
    assert alphas == pytest.approx([5.2e-6, 1.32e-5, 5.32e-5])


def test_cold_water_holds_more_and_every_curve_rises():
    for percent in (0.042, 0.5, 5.0):
        amounts = [limescale_saturated(percent, t).stone_mg_l for t in range(0, 91, 10)]
        assert amounts == sorted(amounts, reverse=True)
    for celsius in (0.0, 10.0, 90.0):
        amounts = [limescale_saturated(p, celsius).stone_mg_l for p in (0.042, 0.1, 0.3, 1, 3, 10)]
        assert amounts == sorted(amounts)


def test_the_sliders_reach_what_was_measured_in_the_jura():
    f = limescale_figures(replace(PAGE, soil_percent=MILANDRE_ROCK_PERCENT[1]))
    assert f.hardness_class == 4
    assert limescale_figures(replace(PAGE, cave_percent=MILANDRE_CAVE_MOST_PERCENT)).cave_leaves_mg_l == 0.0
    assert MILANDRE_ROCK_PERCENT[0] > carbonate_water.OUTSIDE_PERCENT
    # The drawing's bar is as wide as 480 mg/L, the chart as high as 600.
    assert limescale_saturated(5.0, 0.0).stone_mg_l < 480 and limescale_saturated(10.0, 0.0).stone_mg_l < 600


def test_the_status_lines_cases():
    # Bare rock: nothing for the cave at any warmth, and something always for the kettle.
    for ground, cave in itertools.product((0.0, 10.0, 25.0), (0.042, 0.1, 3.0)):
        f = limescale_figures(carbonate_water.Way(0.042, ground, cave, 30.0))
        assert f.cave_leaves_mg_l == 0.0 and f.growth_mm_year == 0.0
        assert f.kettle_leaves_mg_l > 3
    classes = {carbonate_water.hardness_class(fh) for fh in (7.0, 7.1, 15.1, 25.1, 32.1, 42.1)}
    assert classes == {0, 1, 2, 3, 4, 5}


def test_what_the_page_refuses():
    for percent in (0.04, 10.1, math.nan):
        for change in ({"soil_percent": percent}, {"cave_percent": percent}):
            with pytest.raises(ValueError, match="the air holds"):
                replace(PAGE, **change)
        with pytest.raises(ValueError, match="the air holds"):
            limescale_saturated(percent, 10.0)
    for ground in (-1.0, 26.0):
        with pytest.raises(ValueError, match="the ground is"):
            replace(PAGE, ground_c=ground)
    for kettle in (24.0, 91.0, math.inf):
        with pytest.raises(ValueError, match="the kettle is"):
            replace(PAGE, kettle_c=kettle)
    with pytest.raises(ValueError, match="the water is"):
        limescale_saturated(1.0, 91.0)


def test_the_checks_say_what_their_words_say():
    found = {r.key: r for r in results("limescale")}
    assert list(found) == ["manual", "acidity", "cube", "growth", "year"]
    assert all(abs(r.measured / r.expected - 1) <= r.tolerance for r in found.values())
    assert [f"{found[key].expected:.{digits}f}" for key, digits in (("manual", 1), ("acidity", 3))] == [
        "165.8",
        "7.292",
    ]
    assert [f"{found[key].expected:.0f}" for key in ("manual", "cube", "year")] == ["166", "268", "91"]
    assert f"{found['growth'].expected:.3f}" == "0.271"
    # The deviations the words give.
    off = {key: 100 * abs(r.measured / r.expected - 1) for key, r in found.items()}
    assert f"{off['manual']:.1f}" == "0.6" and f"{off['cube']:.1f}" == "1.9" and f"{off['growth']:.0f}" == "2"
    assert f"{abs(found['acidity'].measured - 7.292):.3f}" == "0.005"
    assert found["acidity"].tolerance * 7.292 == pytest.approx(0.015, abs=0.0005)


def test_the_cube_root_by_hand_is_the_one_the_words_give():
    from staunlabor.domain.checks import limescale

    soil, cave = limescale._by_hand(0.02, 10), limescale._by_hand(0.001, 10)
    assert f"{soil * 1000:.2f}" == "2.68" and f"{cave * 1000:.2f}" == "0.92"
    assert f"{(soil - cave) * 1000:.2f}" == "1.76"
    assert f"{limescale._by_hand(0.00042, 90) * 100_087:.0f}" == "18"
    # The page's displayed cube root, without the ions' correction, is lower still.
    k = carbonate_water.constants_at(10.0)
    plain = (k["kh"] * k["k1"] * k["kc"] / (4 * k["k2"]) * 0.02) ** (1 / 3)
    assert 0.8 < plain / limescale_saturated(2.0, 10.0).calcium_mol_l < 0.95
