"""Paper, sheet metal or lead: the engine against the numbers its page states.

Every figure in the page's catalogue sentences is asserted here: what ends the alphas in six
materials, a little over half a sheet of paper among them; the betas' half and end in
aluminium, and the four in a thousand that get there; the gammas' halves in lead, concrete and
water, a thousandth after ten of them and a millionth after twenty; the mass that halves them,
6.2 g of lead and 8.1 to 9.3 g of the others; a hundredth from 10 cm to 1 m against 3.7 cm of
lead; 532 of a thousand behind 5 mm of lead, 554 in this page's first thousand. Beside them the
tables' joints: paper out of its three elements against ASTAR's mylar and water, Thümmel's
formula against twelve values calculated from it, the draws against the shares.
"""

from __future__ import annotations

import math
from dataclasses import asdict

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import radiation_shield as r
from staunlabor.domain.experiments import shielding_figures

pytestmark = pytest.mark.unit

Plate = r.Plate


def percent(ray: str, material: str, mm: float) -> str:
    return f"{100 * r.share(ray, Plate(material, mm)):.1f}"


def test_a_sheet_of_paper_ends_the_alphas_and_hardly_touches_the_others():
    page = Plate()
    assert (page.material, page.thickness_mm) == ("paper", 0.1)
    f = shielding_figures(page)
    assert (f.alpha_share, f"{100 * f.beta_share:.1f}", f"{100 * f.gamma_share:.2f}") == (0.0, "96.6", "99.93")
    assert f"{f.mass_g_cm2:.3f}" == "0.008"
    assert [r.passed(ray, page, 1000, r.EXHIBIT_SEED) for ray in r.RAYS] == [0, 970, 999]
    # A little over half a sheet is enough; half a sheet is not.
    assert f"{f.alpha_end_mm:.3f}" == "0.055"
    assert r.share("alpha", Plate("paper", 0.05)) == 1.0


def test_the_alphas_end_after_41_mm_of_air_or_a_few_hundredths_of_a_millimetre():
    ends = {m: r.figures(Plate(m, 1.0)).alpha_end_mm for m in r.MATERIALS}
    assert f"{ends['air']:.1f}" == "41.4" and round(ends["air"] / 10) == 4
    assert [f"{ends[m]:.3f}" for m in ("water", "aluminium", "lead")] == ["0.043", "0.024", "0.016"]
    for material, end in ends.items():
        if end > r.LEAST_MM:
            assert r.share("alpha", Plate(material, 0.99 * end)) == 1.0
        assert r.share("alpha", Plate(material, 1.01 * end)) == 0.0


def test_paper_out_of_hydrogen_carbon_and_oxygen_follows_additivity_which_holds_for_mylar_and_water():
    # NIST ASTAR's projected ranges at 5.0 and 5.5 MeV, g/cm²: the elements, mylar and water.
    elements = ((1.348e-3, 4.185e-3, 4.519e-3), (1.579e-3, 4.846e-3, 5.217e-3))
    mylar, water = (4.017e-3, 4.651e-3), (3.733e-3, 4.318e-3)

    def mix(weights: tuple[float, float, float], i: int) -> float:
        return 1 / sum(w / one for w, one in zip(weights, elements[i], strict=True))

    for i in (0, 1):
        assert r.MATERIALS["paper"].alpha_g[i] == pytest.approx(mix((0.062162, 0.444462, 0.493376), i), rel=1e-3)
        assert mix((0.041959, 0.625017, 0.333025), i) / mylar[i] == pytest.approx(0.98, abs=0.005)
        assert mix((0.111894, 0.0, 0.888106), i) / water[i] == pytest.approx(0.96, abs=0.005)
        assert r.MATERIALS["water"].alpha_g[i] == water[i]


def test_betas_thin_out_by_half_every_half_millimetre_of_aluminium_and_end_after_4_1_mm():
    f = shielding_figures(Plate("aluminium", 1.0))
    assert f"{f.beta_half_mm:.2f}" == "0.51" and f"{f.beta_end_mm:.1f}" == "4.1"
    assert percent("beta", "aluminium", 1.0) == "25.5"
    assert f"{r.beta_range_g():.2f}" == "1.10" and f"{r.beta_per_g('aluminium'):.2f}" == "5.06"
    # Four in a thousand get to the end, and nowhere as many as one in a hundred.
    left = {m: math.exp(-r.beta_per_g(m) * r.beta_range_g()) for m in r.MATERIALS}
    assert f"{1000 * left['aluminium']:.0f}" == "4" and max(left.values()) < 0.01
    # A beta is an electron: an alpha is over seven thousand times as heavy.
    assert 7000 < 6.6446573e-27 / 9.1093837e-31 < 7500
    assert f"{82 / 13:.0f}" == "6"
    # NASA's formula of 1972 for lead, 1 to 3 MeV: shorter than the model's.
    nasa = 2.2814 * (2.096 * 82 / 207.2 - 0.471) + 0.700 * 82 / 207.2 - 0.453
    assert f"{nasa:.2f}" == "0.64"


def test_thummels_formula_gives_the_twelve_values_calculated_from_it():
    # Ameen et al. (2014), Table 1, "calculated", at 0.318, 0.546, 0.77 and 2.28 MeV.
    scale, power = r.THUMMEL
    for z, a, values in (
        (6, 12.011, (75.6302, 33.8897, 20.3405, 4.0576)),
        (8, 15.999, (83.3233, 37.3370, 22.4095, 4.4703)),
        (13, 26.982, (94.3894, 42.2957, 25.3857, 5.0640)),
    ):
        for energy, value in zip((0.318, 0.546, 0.77, 2.28), values, strict=True):
            assert scale * z ** (4 / 3) / (a * energy**power) == pytest.approx(value, rel=1e-3)
    assert r.beta_per_g("aluminium", 2.28) == pytest.approx(5.0640, rel=1e-3)
    assert r.MATERIALS["lead"].beta_factor == pytest.approx(82 ** (4 / 3) / 207.2, rel=1e-3)
    water = 0.111894 / 1.008 + 0.888106 * 8 ** (4 / 3) / 15.999
    assert r.MATERIALS["water"].beta_factor == pytest.approx(water, rel=1e-3)


def test_the_betas_coefficient_lies_among_four_that_were_measured():
    measured = (5.4062, 5.0000, 5.5700, 3.5000)
    mean = sum(measured) / 4
    assert min(measured) < r.beta_per_g("aluminium") < max(measured)
    assert f"{mean:.2f}" == "4.87"
    assert f"{max(abs(m / mean - 1) for m in measured):.0%}" == "28%"


def test_gammas_are_halved_and_never_ended():
    halves = {m: r.half_mm("gamma", m) for m in r.MATERIALS}
    assert f"{halves['lead']:.1f}" == "5.5"
    assert f"{halves['concrete'] / 10:.1f}" == "3.8" and f"{halves['water'] / 10:.1f}" == "8.1"
    assert r.half_mm("alpha", "lead") is None
    lead = halves["lead"]
    assert 1 / r.share("gamma", Plate("lead", 10 * lead)) == pytest.approx(1024, rel=1e-9)
    assert 1 / r.share("gamma", Plate("lead", 20 * lead)) == pytest.approx(2**20, rel=1e-9)
    assert r.share("gamma", Plate("lead", 2 * lead)) == pytest.approx(0.25, rel=1e-9)
    assert min(r.share("gamma", Plate(m, r.MOST_MM)) for m in halves) > 0
    assert r.figures(Plate("lead", 55.0)).halvings == pytest.approx(10, abs=0.02)


def test_a_mass_of_6_2_g_of_lead_or_8_1_to_9_3_g_of_the_others_halves_the_gammas():
    masses = {m: math.log(2) / r.gamma_per_g(m) for m in r.MATERIALS}
    assert f"{masses.pop('lead'):.1f}" == "6.2"
    assert (f"{min(masses.values()):.1f}", f"{max(masses.values()):.1f}") == ("8.1", "9.3")
    assert f"{r.mass_g(Plate('lead', 5.0)):.1f}" == "5.7"


def test_ten_times_the_distance_does_what_3_7_cm_of_lead_do():
    # The same rays on a sphere of radius r: 1/(4πr²) of them on each unit of area.
    on_area = {cm: 1 / (4 * math.pi * cm**2) for cm in (10, 20, 100)}
    assert on_area[20] / on_area[10] == pytest.approx(1 / 4)
    assert on_area[100] / on_area[10] == pytest.approx(1 / 100)
    lead_mm = math.log(100) / math.log(2) * r.half_mm("gamma", "lead")
    assert f"{lead_mm / 10:.1f}" == "3.7"


def test_the_count_scatters_round_the_share():
    behind = Plate("lead", 5.0)
    share = r.share("gamma", behind)
    spread = math.sqrt(1000 * share * (1 - share))
    assert f"{1000 * share:.0f}" == "532"
    assert (f"{1000 * share - spread:.0f}", f"{1000 * share + spread:.0f}") == ("517", "548")
    assert r.passed("gamma", behind, 1000, r.EXHIBIT_SEED) == 554
    for material, mm in (("lead", 5.0), ("aluminium", 1.0), ("water", 5.0), ("concrete", 100.0)):
        for ray in r.RAYS:
            plate = Plate(material, mm)
            expected = r.share(ray, plate)
            count = r.passed(ray, plate, 20_000, r.EXHIBIT_SEED)
            assert abs(count - 20_000 * expected) <= 4 * math.sqrt(20_000 * expected * (1 - expected))


def test_a_thicker_plate_never_lets_more_through():
    for material in r.MATERIALS:
        rows = [shielding_figures(Plate(material, mm)) for mm in (0.01, 0.1, 1.0, 10.0, 100.0, 1000.0)]
        for ray in r.RAYS:
            shares = [asdict(f)[f"{ray}_share"] for f in rows]
            assert shares == sorted(shares, reverse=True)


def test_what_cannot_be_asked_is_refused():
    for bad, words in (
        (lambda: Plate("wood", 1.0), "air, paper"),
        (lambda: Plate("lead", 0.0), "mm thick"),
        (lambda: Plate("lead", math.nan), "mm thick"),
        (lambda: r.beta_range_g(3.0), "MeV"),
        (lambda: r.gamma_per_g("lead", 2.0), "MeV"),
        (lambda: r.share("neutron", Plate()), "a ray is"),
        (lambda: r.passed("beta", Plate(), 20_001, 1), "are sent"),
        (lambda: r.passed("beta", Plate(), 10, -1), "32 bits"),
    ):
        with pytest.raises(ValueError, match=words):
            bad()


def test_the_checks_hold_and_say_what_the_page_says():
    found = {c.key: c for c in results("shielding")}
    assert set(found) == {"lead", "air", "foil", "metal", "thin", "ten"}
    assert all(c.deviation <= c.tolerance for c in found.values())
    assert f"{found['lead'].measured:.2f}" == "5.50" and f"{found['lead'].deviation:.1%}" == "1.5%"
    assert (f"{found['air'].expected:.2f}", f"{found['air'].measured:.2f}") == ("41.18", "41.42")
    assert (f"{found['foil'].expected:.1f}", f"{found['foil'].measured:.1f}") == ("24.8", "24.4")
    assert found["foil"].derived and not any(c.derived for k, c in found.items() if k != "foil")
    assert (f"{found['metal'].expected:.2f}", f"{found['metal'].measured:.2f}") == ("4.12", "4.06")
    assert (f"{found['thin'].expected:.2f}", f"{found['thin'].measured:.2f}") == ("0.53", "0.51")
    assert f"{found['ten'].expected:.6f}" == "0.000977"
    # What each setting's sentence says of its plate.
    assert 0.45 < r.share("gamma", Plate("lead", 5.581)) < 0.5
    assert r.share("alpha", Plate("air", 41.0)) == 1.0
    assert r.share("alpha", Plate("aluminium", 0.025)) == r.share("beta", Plate("aluminium", 4.1)) == 0.0
    assert 0.45 < r.share("beta", Plate("aluminium", 0.53)) < 0.5
    assert f"{found['ten'].setting['thickness_mm']:.0f}" == "55"
