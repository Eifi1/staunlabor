"""The ammonia's engine against the numbers its page states.

Every figure in the page's catalogue sentences is asserted here: the shares at
equilibrium against the twenty measured values, 0.2 percentage points off on average;
the pass of the page's start, 6 % of the 52 there could be, the best of 493 °C and
17 %, the 9 % at 600; five times the iron, 454 °C and 24 %; 0.2 % at one atmosphere;
Haber's 36.3 and 0.44 %; the rounds, 12 and 25; the heat of 52 kJ; the two other sets of
constants; the plant of 1928, 26 and 13 % for its 25 and 10; the way to equilibrium
against its equation stepped; the refusals; and the checks held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import ammonia_figures, haber_equilibrium

pytestmark = pytest.mark.unit

e = haber_equilibrium
Plant = e.Plant
PAGE = Plant()

#: Haber's Nobel lecture, p. 336: per °C the ammonia at equilibrium at 1, 30, 100 and 200 atm, per cent.
HABER = {
    200: (15.3, 67.6, 80.6, 85.8),
    300: (2.18, 31.8, 52.1, 62.8),
    400: (0.44, 10.7, 25.1, 36.3),
    500: (0.129, 3.62, 10.4, 17.6),
    600: (0.049, 1.43, 4.47, 8.25),
}
#: Månsson and Andresen's table II: K_b0, E_b, K_c0, E_c of Nielsen's three sets.
SETS = (
    (5.89e12, 72_189.0, 3.07e-2, -81_028.0),
    (2.19e10, 46_752.0, 2.94e-4, -100_660.0),
    (1.28e8, 20_315.0, 2.96e-6, -122_380.0),
)
#: NIST-JANAF, ammonia: Δ_f H at 298.15 K, kJ a mole.
JANAF_HEAT_KJ = 45.898
#: What the prose quotes from other pages, read 2026-12-23. Our World in Data, "How many people does
#: synthetic fertilizer feed?": "it's estimated that nitrogen fertilizer now supports approximately half of
#: the global population". Wikipedia, "Haber–Bosch process": "The process uses 1–2% of the world's energy".
#: Clark, "The Haber Process": "only about 15% of the nitrogen and hydrogen converts to ammonia … the overall
#: conversion is about 98%". Ernst, p. 58: "The great majority of the plants now operating are employing a space
#: velocity of 20,000 or less".
FED_SHARE = 0.5
ENERGY_SHARES = (0.01, 0.02)
CLARK_PASS, CLARK_OVERALL = 0.15, 0.98
ERNST_MOST_PLANTS = 20_000


def percent(share: float, digits: int = 0) -> str:
    return f"{100 * share:.{digits}f}"


def test_the_page_starts_too_cold():
    assert (PAGE.celsius, PAGE.atm, PAGE.contact_s) == (350.0, 200.0, 0.2)
    f = ammonia_figures(PAGE)
    assert percent(f.share, 1) == "6.3" and percent(f.most_share, 1) == "52.5"
    # 18,000 litres an hour over a litre of iron, as most plants of 1928 had it: 20,000 or less.
    assert 3600 / PAGE.contact_s == pytest.approx(18_000) and ERNST_MOST_PLANTS > 18_000


def test_the_best_temperature_lies_between_too_slow_and_too_little():
    f = ammonia_figures(Plant(493.0))
    assert f.best_c == 493.0 and percent(f.share, 1) == percent(f.best_share, 1) == "17.1"
    assert percent(f.most_share, 1) == "19.8"
    hot = ammonia_figures(Plant(600.0))
    assert percent(hot.share, 1) == percent(hot.most_share, 1) == "8.8"
    # Five times as much iron, or a catalyst five times as good.
    long = ammonia_figures(Plant(454.0, 200.0, 1.0))
    assert long.best_c == 454.0 and percent(long.share, 1) == "23.5"
    # Neighbours are lower: it is the top, for other plants too.
    for atm, contact in ((1.0, 0.2), (200.0, 0.2), (1000.0, 10.0), (100.0, 0.05)):
        best = e.best_celsius(atm, contact)
        top = e.share_after(best, atm, contact)
        assert all(e.share_after(best + d, atm, contact) <= top for d in (-40, -5, -1, 1, 5, 40))


def test_the_two_other_sets_of_constants_want_it_cooler():
    found = []
    with pytest.MonkeyPatch.context() as patch:
        for kb0, eb, kc0, ec in SETS:
            for name, value in (("KB0", kb0), ("EB", eb), ("KC0", kc0), ("EC", ec)):
                patch.setattr(e, name, value)
            best = e.best_celsius(200.0, 0.2)
            found.append((best, percent(e.share_after(best, 200.0, 0.2)), percent(e.share_after(475.0, 300.0, 0.36))))
    assert found == [(493.0, "17", "26"), (476.0, "20", "29"), (459.0, "23", "30")]


def test_pressure_helps_at_every_temperature():
    thin = ammonia_figures(Plant(427.0, 1.0))
    assert thin.best_c == 427.0 and percent(thin.best_share, 1) == "0.2"
    assert percent(ammonia_figures(Plant(471.0, 1000.0)).best_share) == "61"
    shares = [e.equilibrium_share(450.0, p) for p in (1.0, 10.0, 100.0, 300.0, 1000.0)]
    assert shares == sorted(shares)
    passed = [ammonia_figures(Plant(450.0, p)).share for p in (1.0, 10.0, 100.0, 300.0, 1000.0)]
    assert passed == sorted(passed)


def test_the_equation_gives_the_twenty_measured_shares():
    off = [100 * e.equilibrium_share(t, p) - y for t, row in e.MEASURED.items() for p, y in row]
    relative = [100 * e.equilibrium_share(t, p) / y - 1 for t, row in e.MEASURED.items() for p, y in row]
    assert len(off) == 20 and list(e.MEASURED) == [350, 400, 450, 500]
    assert f"{math.sqrt(sum(d * d for d in off) / 20):.1f}" == "0.2" and max(map(abs, off)) < 0.5
    assert max(map(abs, relative)) < 0.0194


def test_haber_reckoned_with_ideal_gases():
    """His four columns are one constant a temperature, used at every pressure."""
    for shares in HABER.values():
        at_one, at_most = shares[0] / 100, shares[3] / 100
        constant = at_one / (1 - at_one) ** 2
        assert at_most / (1 - at_most) ** 2 / 200 == pytest.approx(constant, rel=0.02)
    # The equation, with gases as they are, has more at 200 atm and less at 1.
    assert percent(e.equilibrium_share(400.0, 200.0), 1) == "38.8" and HABER[400][3] == 36.3
    assert percent(e.equilibrium_share(400.0, 1.0), 2) == "0.41" and HABER[400][0] == 0.44


def test_the_warmth_set_free_is_the_slope_of_the_equation():
    assert f"{e.heat_kj(450.0):.0f}" == "52"
    for t in (300.0, 450.0, 700.0):
        k = [math.log(e._constant(t + 273.15 + d, 0.0, 0.0)) for d in (-0.01, 0.01)]
        slope = (k[1] - k[0]) / (1 / (t + 273.16) - 1 / (t + 273.14))
        assert e.heat_kj(t) == pytest.approx(e.GAS * slope / 1000, rel=1e-6)
    # At room temperature the tables have 46: 92 for the two of the equation as it is written.
    assert f"{JANAF_HEAT_KJ:.0f}" == "46" and f"{2 * JANAF_HEAT_KJ:.0f}" == "92"


def test_the_tables_of_today_lie_above_the_equation_and_the_measurements_beside_it():
    """NIST-JANAF's log Kf at 600 and 700 K, read between them at 400 °C: 4.05 % at 10 atm for an ideal
    gas, where Larson and Dodge measured 3.85 and the equation has 3.81."""
    place = (1 / 673.15 - 1 / 700) / (1 / 600 - 1 / 700)
    k = 10 ** (-2.029 + place * (2.029 - 1.382))
    q = k * 10 * 1.01325 * math.sqrt(27) / 16
    ideal = (2 * q + 1 - math.sqrt(4 * q + 1)) / (2 * q)
    assert percent(ideal, 2) == "4.05"
    assert percent(e.equilibrium_share(400.0, 10.0), 2) == "3.81" and e.MEASURED[400][0] == (10, 3.85)


def test_round_and_round_nearly_all_of_the_gas_is_used():
    assert ammonia_figures(Plant(493.0)).rounds == 12
    assert percent(ammonia_figures(Plant(493.0)).conversion) == "29"
    assert ammonia_figures(PAGE).rounds == 31
    assert e.rounds(CLARK_PASS) == 25 and CLARK_OVERALL == e.WANTED
    assert percent(1 - (1 - CLARK_PASS) ** 24, 1) == "98.0" and 1 - (1 - CLARK_PASS) ** 24 < e.WANTED
    for x in (0.004, 0.15, 0.7, 0.99):
        n = e.rounds(x)
        assert (1 - x) ** n <= 1 - e.WANTED < (1 - x) ** (n - 1)


def test_the_plant_of_1928_is_met_at_the_slow_flow_and_missed_by_a_third_at_the_fast():
    slow, fast = e.share_after(475.0, 300.0, 0.36), e.share_after(475.0, 300.0, 0.036)
    assert percent(slow) == "26" and percent(fast) == "13"
    assert slow / 0.25 - 1 < 0.06 and 0.25 < fast / 0.10 - 1 < 0.34


def test_the_way_to_equilibrium_solves_its_equation():
    """``dX/dτ = made − apart`` by Runge–Kutta from a point on the way, against the sum read backwards."""
    for t, atm, start, end in ((450.0, 200.0, 0.05, 1.0), (350.0, 100.0, 0.2, 5.0), (520.0, 300.0, 0.01, 0.2)):
        way = e.passage(t, atm)

        def slope(x: float, t: float = t, atm: float = atm) -> float:
            made, apart = e._speeds(t + e.ICE_K, atm, x)
            return made - apart

        x, h = e.conversion_after(way, start), (end - start) / 4000
        for _ in range(4000):
            a = slope(x)
            b = slope(x + h / 2 * a)
            c = slope(x + h / 2 * b)
            x += h / 6 * (a + 2 * b + 2 * c + slope(x + h * c))
        assert e.conversion_after(way, end) == pytest.approx(x, rel=2e-5)


def test_hot_gas_settles_more_than_a_million_times_as_fast_and_the_sum_needs_no_finer_parts():
    assert e.passage(300.0, 200.0).times[-1] / e.passage(700.0, 200.0).times[-1] > 1e6
    coarse = [e.share_after(t, p, s) for t, p, s in ((300.0, 200.0, 1.0), (450.0, 1000.0, 0.01), (500.0, 200.0, 0.2))]
    with pytest.MonkeyPatch.context() as patch:
        patch.setattr(e, "_PARTS", 480)
        fine = [e.share_after(t, p, s) for t, p, s in ((300.0, 200.0, 1.0), (450.0, 1000.0, 0.01), (500.0, 200.0, 0.2))]
    assert coarse == pytest.approx(fine, rel=1e-5)


def test_at_equilibrium_as_much_falls_apart_as_is_made():
    way = e.passage(500.0, 200.0)
    assert e.fall_apart(way, 0.0) == 0.0
    assert e.fall_apart(way, e.conversion_after(way, 100.0)) == pytest.approx(1, abs=1e-5)
    steps = [e.fall_apart(way, e.conversion_after(way, t)) for t in (0.01, 0.05, 0.2, 1.0)]
    assert steps == sorted(steps) and steps[0] < 0.1
    # A colder gas is far from it after the same time.
    cold = e.passage(350.0, 200.0)
    assert e.fall_apart(cold, e.conversion_after(cold, 0.2)) < 0.01


def test_what_the_page_quotes_from_others():
    assert FED_SHARE == 0.5 and ENERGY_SHARES == (0.01, 0.02)
    assert f"{e.FED_MOL_M3:.1f}" == "44.6"


def test_the_engine_refuses_what_no_plant_can_be():
    for bad in (299.0, 701.0, math.nan):
        with pytest.raises(ValueError, match="the iron is"):
            Plant(celsius=bad)
        with pytest.raises(ValueError, match="the iron is"):
            e.heat_kj(bad)
    for bad in (0.5, 1001.0, math.inf):
        with pytest.raises(ValueError, match="the pressure is"):
            Plant(atm=bad)
    for bad in (0.0, 101.0, math.nan):
        with pytest.raises(ValueError, match="the contact time is"):
            Plant(contact_s=bad)
    way = e.passage(450.0, 200.0)
    with pytest.raises(ValueError, match="over the iron for"):
        e.conversion_after(way, -1.0)
    with pytest.raises(ValueError, match="to its equilibrium"):
        e.fall_apart(way, 0.99)
    for bad in (0.0, 1.0):
        with pytest.raises(ValueError, match="a pass turns"):
            e.rounds(bad)


def test_the_six_checks_hold_and_their_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("ammonia")}
    assert list(found) == ["haber", "hundred", "thousand", "tables", "heat", "flow"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert not any(r.derived for r in found.values())
    assert f"{found['haber'].measured:.1f}" == "18.8" and f"{100 * found['haber'].deviation:.0f}" == "7"
    assert f"{found['hundred'].measured:.2f}" == "16.40" and f"{found['thousand'].measured:.1f}" == "69.7"
    assert f"{found['tables'].expected:.3f} {found['tables'].measured:.3f}" == "0.306 0.285"
    assert f"{100 * found['tables'].deviation:.0f}" == "7"
    assert f"{found['heat'].measured:.1f}" == "52.1" and f"{found['heat'].expected:.1f}" == "52.6"
    assert f"{found['flow'].measured:.1f}" == "26.4"


def test_the_shares_the_model_text_names():
    at = [percent(e.equilibrium_share(450.0, p), 1) for p in (10.0, 100.0, 1000.0)]
    assert at == ["2.1", "16.4", "69.7"]
    at = [percent(e.equilibrium_share(t, 200.0), 1) for t in (300.0, 500.0, 700.0)]
    assert at == ["66.7", "18.8", "4.4"]


def test_the_status_line_is_true_wherever_the_sliders_stand():
    """Below the best temperature hotter leaves more, above it cooler does; and within the page's five
    degrees of it hardly anything is lost."""
    for atm in (1.0, 30.0, 200.0, 1000.0):
        for contact in (0.05, 0.2, 1.0, 10.0):
            best = e.best_celsius(atm, contact)
            assert e.LEAST_C + 5 < best < e.MOST_C - 5
            shares = [e.share_after(float(t), atm, contact) for t in range(300, 701, 10)]
            top = shares.index(max(shares))
            assert shares[: top + 1] == sorted(shares[: top + 1])
            assert shares[top:] == sorted(shares[top:], reverse=True)
            peak = e.share_after(best, atm, contact)
            assert all(e.share_after(best + d, atm, contact) > 0.98 * peak for d in (-5, 5))
