"""The thin shield's engine against the physics its page states.

Every figure of the page's sentences is asserted here: 2.5 mm of ozone in the balance, 6.6 mm
from oxygen alone, 5.5 g on a square metre; the rays that come through; 27 times the burn without
it; half the ozone, 2.3 times the burn, one percent 1.3; the hole's 120 Dobson units against 350;
an ozone molecule split after 3.6 minutes and whole again after 0.7 s; a shield grown from
nothing in some twenty days, a sixth of it new each day; ClO against ozone as a catcher; 3100
molecules a day for one ClO at 40 km, 4400 a year for an average chlorine atom; 29 % taken at
40 km and 0.6 % of the whole. And the model against what stands outside it: Chapman's closed
formula, the balance as the run's end, finer steps, energy bands, the refusals.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import ozone_cycle as o
from staunlabor.domain.experiments import ozone_figures, ozone_step

pytestmark = pytest.mark.unit

PAGE = o.Sky()
#: Ozone missing against 1964 to 1980, per cent, as measured: in the tropics, and between 60° south and 60° north
#: since 2010 ("Twenty Questions and Answers About the Ozone Layer: 2022 Update", Q12).
MISSING_TROPICS = 1.0
MISSING_GLOBE = (2.0, 3.0)
CHAPMAN = o.Sky(air="oxygen", chlorine_ppb=0.0)


@pytest.fixture(scope="module")
def page() -> o.ShieldFigures:
    return ozone_figures(PAGE)


@pytest.fixture(scope="module")
def chapman() -> o.ShieldFigures:
    return ozone_figures(CHAPMAN)


def test_the_shield_is_two_and_a_half_millimetres_thick(page: o.ShieldFigures):
    assert o.Sky(air="real", chlorine_ppb=3.24, sun_deg=60.0) == PAGE
    assert f"{page.du:.0f}" == "255" and f"{page.mm:.2f}" == "2.55"
    assert f"{page.grams_m2:.1f}" == "5.5"
    # 300 Dobson units, the world's average, are 3 mm and 6.42 g on a square metre (Wikipedia).
    assert f"{300 * o.DOBSON * 1e4 * o.OZONE_G:.2f}" == "6.42"
    # Densest at some 27 km.
    assert page.peak_km == 27.5 and 4.4e12 < page.peak_cm3 < 4.7e12


def test_oxygen_alone_piles_up_two_and_a_half_times_as_much(page: o.ShieldFigures, chapman: o.ShieldFigures):
    assert f"{chapman.du:.0f}" == "656" and f"{chapman.mm:.1f}" == "6.6"
    assert f"{chapman.du / page.du:.1f}" == "2.6"
    # Without any chlorine the real air has 256.
    assert f"{o.dobson(o.balance(replace(PAGE, chlorine_ppb=0.0))):.0f}" == "256"


def test_the_balance_is_chapman_s_formula():
    """Jacob's (10.8), ``[O₃] = √(J₁k₂/(J₃k₄))·[O₂]·[M]^½``, in every layer, and his (10.7)."""
    ozone = o.balance(CHAPMAN)
    above = 0.0
    for layer, x in zip(o.layers(), ozone, strict=True):
        j_oxygen, j_ozone = o.splitting(layer.above, above + x * o.LAYER_CM / 2)
        k_join = 1 / (layer.atom_s * layer.oxygen * layer.air)
        by_hand = math.sqrt(j_oxygen * k_join / (j_ozone * layer.k_ozone)) * layer.oxygen * math.sqrt(layer.air)
        assert x == pytest.approx(by_hand, rel=1e-9)
        above += x * o.LAYER_CM


def test_the_rays_that_come_through(page: o.ShieldFigures):
    uvc, uvb, uva = page.rays
    assert uvc < 1e-38
    assert f"{100 * uvb:.1f}" == "6.2" and f"{100 * uva:.0f}" == "99"
    assert f"{page.cover:.0f}" == "78"
    # A single hundredth of a millimetre already takes a quarter of the 255 nm light.
    assert f"{100 * (1 - o.passed(255.0, 1.0, 90.0)):.0f}" == "26"
    # With the sun at 30 degrees twice the way: the shares are squared against 90.
    assert o.passed(300.0, 255.0, 30.0) == pytest.approx(o.passed(300.0, 255.0, 90.0) ** 2, rel=1e-12)


def test_without_the_shield_the_sun_would_burn_27_times_as_strongly(page: o.ShieldFigures):
    assert f"{page.bare_times:.0f}" == "27"
    assert f"{page.per_percent:.1f}" == "1.3"
    assert f"{o.burn(page.du / 2, 60) / o.burn(page.du, 60):.1f}" == "2.3"
    # Under the hole's 120 Dobson units instead of 350, the sun low as in the polar spring.
    assert f"{o.burn(120, 20) / o.burn(350, 20):.1f}" == "3.5"
    assert [o.reddening(nm) for nm in (250, 298)] == [1.0, 1.0]
    assert o.reddening(305) == pytest.approx(0.22, abs=0.005) and o.reddening(325) == pytest.approx(0.003, abs=2e-4)


def test_ozone_split_by_light_is_whole_again_within_a_second(page: o.ShieldFigures):
    assert o.layers()[o.MARK_LAYER].km == 39.5
    assert f"{page.split_s:.0f}" == "219" and f"{page.split_s / 60:.1f}" == "3.6"
    assert f"{page.rejoin_s:.1f}" == "0.7"


def test_a_sixth_of_the_shield_is_new_each_day(page: o.ShieldFigures):
    assert f"{page.made_du:.0f}" == "41"
    assert f"{100 * page.made_du / page.du:.0f}" == "16"


def _days_to(sky: o.Sky, share: float, days: float) -> float:
    goal = share * o.dobson(o.balance(sky))
    ozone, steps = [0.0] * o.LAYERS, 0
    while o.dobson(ozone) < goal:
        ozone, steps = ozone_step(sky, ozone, days), steps + 1
    return steps * days


def test_from_nothing_the_shield_stands_in_some_twenty_days():
    assert 2 < _days_to(PAGE, 0.5, 0.05) < 3
    assert 18 < _days_to(PAGE, 0.9, 0.05) < 21
    # Oxygen alone takes some 25 years for the same.
    assert 24 < _days_to(CHAPMAN, 0.9, 3.0) / 365.25 < 26


def test_the_run_ends_in_the_balance():
    ozone = [0.0] * o.LAYERS
    for _ in range(300):
        ozone = ozone_step(PAGE, ozone, 5.0)
    assert ozone == pytest.approx(o.balance(PAGE), rel=1e-5)


def test_chlorine_monoxide_catches_an_oxygen_atom_far_better_than_ozone(page: o.ShieldFigures):
    mark = o.layers()[o.MARK_LAYER]
    assert f"{mark.k_clo / mark.k_ozone:.0f}" == "18860"
    # There are some 5800 ozone molecules for each ClO there, so chlorine takes more atoms than ozone.
    clo_ppt = mark.clo * PAGE.chlorine_ppb / mark.air * 1e12
    assert f"{clo_ppt:.0f}" == "586"
    each = o.balance(PAGE)[o.MARK_LAYER] / (mark.clo * PAGE.chlorine_ppb)
    assert f"{each:.0f}" == "5794"
    assert f"{mark.k_clo / mark.k_ozone / each:.1f}" == "3.3"
    assert f"{page.clo_day:.0f}" == "3138" and f"{page.atom_year:.0f}" == "4395"


def test_chlorine_takes_29_percent_at_40_km_and_little_of_the_whole(page: o.ShieldFigures):
    assert f"{page.taken_40:.0f}" == "29" and f"{page.taken:.1f}" == "0.6"
    # The model, without bromine and the poles' air, takes less than is measured, in the tropics as over the globe.
    assert page.taken < MISSING_TROPICS < MISSING_GLOBE[0] < MISSING_GLOBE[1]
    peak = ozone_figures(replace(PAGE, chlorine_ppb=o.CHLORINE_1993))
    assert f"{peak.taken_40:.0f}" == "32"
    most = ozone_figures(replace(PAGE, chlorine_ppb=20.0))
    assert f"{most.taken_40:.0f}" == "74" and f"{most.taken:.1f}" == "2.9"
    # Where the top grows thinner more light comes further down and makes more there.
    clean, full = o.balance(replace(PAGE, chlorine_ppb=0.0)), o.balance(replace(PAGE, chlorine_ppb=20.0))
    assert any(b > a for a, b in zip(clean, full, strict=True))


def test_the_air_is_the_standard_atmosphere_s():
    for km, kelvin, pascal in ((0, 288.15, 101_325), (11, 216.65, 22_632), (20, 216.65, 5474.9), (32, 228.65, 868.02)):
        there, pressure = o.standard_air(km)
        assert there == pytest.approx(kelvin, abs=1e-9) and pressure == pytest.approx(pascal, rel=1e-4)
    assert o.standard_air(47)[1] == pytest.approx(110.91, rel=1e-4)


def test_the_bands_cover_the_spectrum_without_a_gap():
    lows = [band[0] for band in o.BANDS]
    assert len(lows) == 60 and lows == sorted(lows) and lows[0] == 204.082 and lows[-1] < o.BANDS_END_NM
    # The sun between 204 and 342.5 nm, as the reference spectrum sums up: 45.8 W on a square metre.
    assert f"{sum(band[2] for band in o.BANDS) / 1000:.1f}" == "45.8"
    # Oxygen is split below 242 nm only, ozone most at 255 nm.
    assert all(oxygen == 0 for (low, _, _), (_, oxygen, _, _) in zip(o.BANDS, o.bands(), strict=True) if low > 245)
    assert max(o.BANDS, key=lambda band: band[1])[0] == 253.165


def test_a_step_refuses_what_is_no_column():
    for sky in (
        o.Sky(air="helium"),  # type: ignore[arg-type]
        o.Sky(chlorine_ppb=-1),
        o.Sky(chlorine_ppb=20.1),
        o.Sky(sun_deg=9),
        o.Sky(sun_deg=math.nan),
    ):
        with pytest.raises(ValueError):
            o.balance(sky)
    for ozone, days in (([1.0], 1), ([-1.0] * 60, 1), ([math.inf] * 60, 1), ([0.0] * 60, 0), ([0.0] * 60, 101)):
        with pytest.raises(ValueError):
            ozone_step(PAGE, ozone, days)
    for call in (
        lambda: o.burn(-1, 60),
        lambda: o.burn(2001, 60),
        lambda: o.standard_air(61),
        lambda: o.cross_section(200),
    ):
        with pytest.raises(ValueError):
            call()


def test_no_ozone_no_shade():
    bare = ozone_figures(PAGE, [0.0] * o.LAYERS)
    assert bare.du == 0 and bare.rays == (1.0, 1.0, 1.0) and bare.bare_times == 1.0
    assert bare.clo_day == bare.atom_year == 0.0


def test_the_checks_say_what_their_words_say():
    by = {r.key: r for r in results("ozone")}
    assert list(by) == ["through", "atom", "catch", "chapman", "renewed", "halved"]
    assert f"{by['through'].expected:.1f}" == "5.9"
    assert f"{by['atom'].expected:.3f}" == "0.055"
    assert f"{by['catch'].expected:.0f}" == "4625" and f"{by['catch'].measured:.0f}" == "4679"
    assert f"{by['chapman'].measured:.2f}" == "2.58"
    assert f"{by['renewed'].measured:.0f}" == "16"
    assert f"{by['halved'].measured:.2f}" == "2.32"
    assert all(r.deviation <= r.tolerance for r in by.values())
