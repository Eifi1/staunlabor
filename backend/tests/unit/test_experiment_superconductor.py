"""The floating superconductor: the engine, every figure its page states, and its checks."""

from __future__ import annotations

import math

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import superconductor as e
from staunlabor.domain.experiments.constants import G

pytestmark = pytest.mark.unit

FLOATING = e.Setup()
HANGING = e.Setup(side="below")
MU = e.MOMENT_A_M2
#: The page's start: cooled 10 mm from the magnet's face, 15 mm from its middle.
Z0 = 0.015


def _shown(setup: e.Setup) -> e.SuperconductorFigures:
    return e.figures(setup)


def test_the_page_s_magnet_and_start():
    assert (e.REMANENCE_T, e.MAGNET_DIAMETER_M, e.MAGNET_HEIGHT_M) == (1.3, 0.015, 0.01)
    # A cylinder of neodymium magnet 15 mm across, 10 mm high, 1.3 T: 1.83 A·m².
    assert round(MU, 2) == 1.83
    assert e.moment_a_m2(1.3, 0.015, 0.01) == pytest.approx(1.3 * math.pi * 0.0075**2 * 0.01 / e.MU0, rel=1e-15)
    assert (FLOATING.cooling_gap_m, FLOATING.mass_kg, FLOATING.side, FLOATING.temperature_k) == (
        0.01,
        0.02,
        "above",
        77.0,
    )
    # YBCO's 93 K and nitrogen's 77 K (−196 °C): 16 K to warm.
    assert (e.CRITICAL_K, e.NITROGEN_K) == (93.0, 77.0)
    assert round(e.NITROGEN_K - 273.15) == -196
    assert _shown(FLOATING).margin_k == 16.0


def test_the_force_is_the_mirror_image_s_push_less_the_frozen_image_s_pull():
    strength = 3 * e.MU0 * MU**2 / (2 * math.pi)
    for z in (0.006, 0.01, 0.015, 0.02, 0.04):
        # Two coaxial dipoles d apart: 3μ₀μ²/(2πd⁴); the mirror image 2z away, the frozen one z + z₀.
        assert e.mirror_push_n(MU, z) == pytest.approx(strength / (2 * z) ** 4, rel=1e-14)
        assert e.frozen_pull_n(MU, z, Z0) == pytest.approx(strength / (z + Z0) ** 4, rel=1e-14)
        # Kordyuk's eq. 6 in his units: G·cm³, cm, dyn.
        kordyuk = 6 * (1000 * MU) ** 2 * ((200 * z) ** -4 - (100 * z + 100 * Z0) ** -4) * 1e-5
        assert e.force_n(MU, z, Z0) == pytest.approx(kordyuk, rel=1e-9)
    # Naught at the cooling distance; pushing nearer, pulling back farther.
    assert e.force_n(MU, Z0, Z0) == pytest.approx(0.0, abs=1e-15)
    assert e.force_n(MU, 0.012, Z0) > 0 > e.force_n(MU, 0.018, Z0)


def test_the_stiffness_is_the_force_s_slope_and_kordyuk_s_at_the_cooling_height():
    for z in (0.007, 0.012, 0.015, 0.019):
        h = 1e-7
        slope = (e.force_n(MU, z + h, Z0) - e.force_n(MU, z - h, Z0)) / (2 * h)
        assert e.stiffness_n_m(MU, z, Z0) == pytest.approx(-slope, rel=1e-6)
    # Kordyuk's Table I: k₀ = 3/4 for a moment along z bouncing along z, so k = μ₀/(4π)·(3/4)·μ²/z₀⁵.
    assert e.stiffness_n_m(MU, Z0, Z0) == pytest.approx(e.MU0 / (4 * math.pi) * 0.75 * MU**2 / Z0**5, rel=1e-14)


def test_the_pull_is_strongest_at_1_35_times_the_cooling_distance_and_falls_with_its_fourth_power():
    assert round(1 / e.STRONGEST, 2) == 1.35
    at = e.strongest_pull_m(Z0)
    assert e.stiffness_n_m(MU, at, Z0) == pytest.approx(0.0, abs=1e-9)
    assert e.strongest_pull_n(MU, Z0) > -e.force_n(MU, at * 0.99, Z0)
    assert e.strongest_pull_n(MU, Z0) > -e.force_n(MU, at * 1.01, Z0)
    # Twice as far from the magnet's middle, a sixteenth.
    assert e.strongest_pull_n(MU, 2 * Z0) == pytest.approx(e.strongest_pull_n(MU, Z0) / 16, rel=1e-14)


def test_floating_it_rests_9_48_mm_up_0_52_mm_below_where_it_was_cooled_and_bounces_at_23_3_hz():
    f = _shown(FLOATING)
    assert f.superconducting and f.holds
    assert round(f.gap_m * 1000, 2) == 9.48 and round(f.sag_m * 1000, 2) == 0.52
    # Two forces of nearly 3 N; their difference is the disc's weight.
    assert round(f.push_n, 2) == 2.85 and round(f.pull_n, 2) == 2.66
    assert f.net_n == pytest.approx(f.weight_n, rel=1e-12) and round(f.weight_n, 3) == 0.196
    assert round(f.frequency_hz, 1) == 23.3
    assert f.frequency_hz == pytest.approx(math.sqrt(f.stiffness_n_m / 0.02) / (2 * math.pi), rel=1e-15)


def test_hanging_it_rests_10_71_mm_down_0_71_mm_lower_and_bounces_at_17_1_hz():
    f = _shown(HANGING)
    assert f.holds and round(f.gap_m * 1000, 2) == 10.71 and round(f.sag_m * 1000, 2) == 0.71
    assert f.net_n == pytest.approx(-f.weight_n, rel=1e-12)
    assert round(f.frequency_hz, 1) == 17.1


def test_upside_down_the_magnet_holds_56_g_cooled_10_mm_away_and_a_heavier_disc_falls_off():
    assert round(_shown(HANGING).heaviest_kg * 1000) == 56
    assert e.figures(e.Setup(mass_kg=0.056, side="below")).holds
    assert not e.figures(e.Setup(mass_kg=0.057, side="below")).holds
    # Floating, the heaviest disc the page offers still floats.
    assert e.figures(e.Setup(mass_kg=0.1)).holds


def test_the_trick_cooled_nearer_it_holds_far_more():
    grams = {gap: e.heaviest_kg(gap) * 1000 for gap in (0.002, 0.005, 0.015, 0.02)}
    assert round(grams[0.002] / 1000, 2) == 1.19
    assert round(grams[0.005]) == 286 and round(grams[0.015]) == 18 and round(grams[0.02], 1) == 7.3


def test_kordyuk_s_own_magnet_bounces_at_36_5_hz():
    z0 = 0.0025
    hz = e.bounce_hz(e.stiffness_n_m(1.2e-3, z0, z0), 2.1e-5)
    assert round(hz, 1) == 36.5


def test_warmed_to_93_k_it_is_no_superconductor_and_falls():
    for side in e.SIDES:
        assert e.figures(e.Setup(side=side, temperature_k=92.9)).holds
        warm = e.figures(e.Setup(side=side, temperature_k=93.0))
        assert not warm.superconducting and not warm.holds and warm.gap_m is None and warm.frequency_hz is None
        assert warm.margin_k == 0.0


def test_a_push_bounces_it_by_1_mm_and_the_bounce_solves_the_damped_oscillator():
    hz = 23.3
    omega = 2 * math.pi * hz
    assert (e.PUSH_M, e.DAMPING) == (0.001, 0.02)
    assert e.bounce_m(hz, 0.0) == 0.0
    # The first swing is nearly the push's 1 mm.
    quarter = math.pi / (2 * omega * math.sqrt(1 - e.DAMPING**2))
    assert 0.96e-3 < e.bounce_m(hz, quarter) < 1e-3
    # ẍ + 2ζωẋ + ω²x = 0, by differences.
    for t in (0.003, 0.02, 0.1):
        h = 1e-6
        x0, xm, xp = e.bounce_m(hz, t), e.bounce_m(hz, t - h), e.bounce_m(hz, t + h)
        acceleration, speed = (xp - 2 * x0 + xm) / h**2, (xp - xm) / (2 * h)
        assert acceleration + 2 * e.DAMPING * omega * speed + omega**2 * x0 == pytest.approx(0.0, abs=1e-3)


def test_warm_it_falls_freely_onto_the_magnet_or_away_from_it():
    # A fall of 9.5 mm takes 44 ms.
    assert round(math.sqrt(2 * 0.0095 / G) * 1000) == 44
    assert e.fallen_gap_m(0.0095, "above", 0.02) == pytest.approx(0.0095 - G * 0.02**2 / 2, rel=1e-15)
    assert e.fallen_gap_m(0.0095, "above", 0.05) == 0.0
    assert e.fallen_gap_m(0.0107, "below", 0.02) == pytest.approx(0.0107 + G * 0.02**2 / 2, rel=1e-15)
    assert e.fallen_gap_m(0.0107, "below", 1.0) == e.DROP_M


def test_balances_that_do_not_exist_are_none():
    assert e.balance_m(MU, Z0, 0.6, "below") is None
    assert e.balance_m(MU, 0.007, 500.0, "above") is None
    above = e.balance_m(MU, Z0, 0.196, "above")
    assert above is not None and e.HALF_HEIGHT_M < above < Z0


def test_the_engine_refuses_what_the_exhibit_cannot_be():
    with pytest.raises(ValueError, match="2 to 20 mm"):
        e.Setup(cooling_gap_m=0.001)
    with pytest.raises(ValueError, match="5 to 100 g"):
        e.Setup(mass_kg=0.2)
    with pytest.raises(ValueError, match="above or hangs below"):
        e.Setup(side="beside")
    with pytest.raises(ValueError, match="77 to 100 K"):
        e.Setup(temperature_k=4.2)
    with pytest.raises(ValueError, match="remanence and size"):
        e.moment_a_m2(1.3, 0.0, 0.01)
    with pytest.raises(ValueError, match="some moment"):
        e.mirror_push_n(0.0, 0.01)
    with pytest.raises(ValueError, match="then and now"):
        e.frozen_pull_n(MU, 0.01, 0.0)
    with pytest.raises(ValueError, match="above or hangs below"):
        e.balance_m(MU, Z0, 0.1, "beside")
    with pytest.raises(ValueError, match="some weight"):
        e.balance_m(MU, Z0, 0.0, "above")
    with pytest.raises(ValueError, match="some stiffness"):
        e.bounce_hz(0.0, 0.02)
    with pytest.raises(ValueError, match="from naught on"):
        e.bounce_m(10.0, -1.0)
    with pytest.raises(ValueError, match="above or hangs below"):
        e.fallen_gap_m(0.01, "beside", 0.1)
    with pytest.raises(ValueError, match="from naught on"):
        e.fallen_gap_m(-0.01, "above", 0.1)


def test_every_check_case_holds_within_its_tolerance():
    results = checks.results("superconductor")
    assert [r.key for r in results] == ["dipoles", "hold", "frequency", "cold", "floating", "bounce"]
    for r in results:
        assert r.deviation <= r.tolerance, r.key
    by = {r.key: r for r in results}
    # The numbers the cases' words give.
    assert round(by["dipoles"].measured, 4) == 2.8513
    assert round(by["hold"].measured, 2) == 56.43
    assert round(by["frequency"].measured, 2) == 36.52
    assert by["cold"].measured == 16.0
    assert round(by["floating"].measured, 3) == 9.479
    assert round(by["bounce"].measured, 2) == 17.09
    assert [r.derived for r in results] == [False, True, False, False, True, True]
    assert by["frequency"].setting == {}
    # The steps' figures: the rests 14.479 and 15.706 mm from the magnet's middle, the
    # mirror image 28.959 mm off; the strongest pull 55 343 dyn = 0.5534 N at 2.024 cm;
    # Kordyuk's ω₀ 229.5 a second; the hanging stiffness 230.66 N/m; μ₀/4π 1.3 · 10⁻¹⁰ under 10⁻⁷.
    floating, hanging = _shown(FLOATING), _shown(HANGING)
    z_up, z_down = floating.gap_m + e.HALF_HEIGHT_M, hanging.gap_m + e.HALF_HEIGHT_M
    assert round(z_up * 1000, 3) == 14.479 and round(2 * z_up * 1000, 3) == 28.959
    assert round(z_down * 1000, 3) == 15.706 and round(hanging.stiffness_n_m, 2) == 230.66
    pull = e.strongest_pull_n(MU, Z0)
    assert round(pull * 1e5) == 55343 and round(pull, 4) == 0.5534
    assert round(e.strongest_pull_m(Z0) * 100, 3) == 2.024
    assert round(1.2 * math.sqrt(0.75 / (0.021 * 0.25**5)), 1) == 229.5
    assert round((1 - e.MU0 / (4e-7 * math.pi)) * 1e10, 1) == 1.3
    # The cases' settings: the page's start, floating or hanging.
    assert by["dipoles"].setting == {"cooling_gap_m": 0.01, "mass_kg": 0.02, "side": "above", "temperature_k": 77.0}
    assert by["hold"].setting["side"] == by["bounce"].setting["side"] == "below"


def test_the_page_runs_ten_times_slower_as_the_disc_bobs_23_times_a_second_and_halves_64_times():
    assert round(_shown(FLOATING).frequency_hz) == 23
    assert e.HALVINGS == 64
    assert e.DROP_M == 0.08


def test_the_sources_say_what_the_page_says_of_them():
    said = " ".join(s.quote for c in checks.cases("superconductor") for s in c.sources)
    for words in (
        "F_z(z1) = 6μ²[(2z1)^−4 − (z1 + z0)^−4]",
        "the frozen PM image",
        "ω0 = μ√(k0/(m z0⁵))",
        "m = 0.021 g, μ = 1.2 G cm³, z0 = 2.5 mm",
        "F(z, m1, m2) = −3μ0m1m2/(2πz⁴)",
        "at about 93 K",
        "77 K",
    ):
        assert words in said, words
