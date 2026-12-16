"""The vibrating drumhead's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the membrane's
30 cm, 400 N a metre and 0.25 kg a square metre, its 40 m/s and 102.1 Hz; the
zeros 2.405, 3.832, 5.136, 5.520 and the ladder's 17 modes, the tones 162.6,
218.0 and 234.3 Hz and the ratios 1.593, 2.136, 2.295, 2.653, 2.917; four times
the tension doubling every tone; the nodal circles at 0.436 and 0.546 of the
radius; the page's start, 0.96 Hz under 217 flashes, still at 217.96, 108.98
and 72.65; the lamp at the lowest tone, the others at 41.5, 13.8 and 30.2 Hz;
the strike's shares in the middle, at 0.436 and halfway; Bessel's function
against its recurrence, its zeros, the modes' norms and orthogonality by
quadrature; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import (
    drum_driven,
    drum_figures,
    drum_last_flash_s,
    drum_membrane,
    drum_nodal_diameters,
    drum_shares,
    drum_struck_swing,
)

pytestmark = pytest.mark.unit

PAGE = drum_membrane.Membrane()
LADDER = drum_membrane.ladder()


def _quadrature(integrand, rings: int = 400, sectors: int = 256) -> float:
    """``∫∫ f(ρ, φ) ρ dρ dφ`` over the unit disc by the midpoint rule."""
    total = 0.0
    for i in range(rings):
        rho = (i + 0.5) / rings
        for k in range(sectors):
            phi = 2 * math.pi * (k + 0.5) / sectors
            total += integrand(rho, phi) * rho
    return total * (1 / rings) * (2 * math.pi / sectors)


def test_the_page_s_membrane_is_30_cm_across_400_n_a_metre_a_quarter_kilogram_a_square_metre():
    assert (PAGE.radius_m, PAGE.tension_n_m, PAGE.density_kg_m2) == (0.15, 400.0, 0.25)
    assert drum_membrane.wave_speed_m_s(PAGE) == 40.0
    assert f"{drum_membrane.frequency_hz(PAGE, 0, 1):.1f}" == "102.1"
    assert (drum_membrane.START_M, drum_membrane.START_N, drum_membrane.LAMP_HZ) == (2, 1, 217.0)


def test_the_zeros_are_bessel_s_and_the_ladder_has_seventeen_modes_below_five_times_the_lowest():
    zeros = [drum_membrane.bessel_zero(m, n) for m, n in ((0, 1), (1, 1), (2, 1), (0, 2))]
    assert [f"{j:.3f}" for j in zeros] == ["2.405", "3.832", "5.136", "5.520"]
    # The source's five decimals.
    assert [round(j, 5) for j in zeros] == [2.40483, 3.83171, 5.13562, 5.52008]
    assert drum_membrane.bessel_zero(0, 3) == pytest.approx(8.65373, abs=5e-6)
    assert len(LADDER) == 17
    assert LADDER[:6] == ((0, 1), (1, 1), (2, 1), (0, 2), (3, 1), (1, 2))
    assert LADDER[-1] == (0, 4) and f"{drum_membrane.ratio(0, 4):.3f}" == "4.903"
    tones = [drum_membrane.bessel_zero(m, n) for m, n in LADDER]
    assert tones == sorted(tones) and tones[-1] < 5 * tones[0]
    # The next ones are above five times the lowest.
    assert drum_membrane.bessel_zero(8, 1) > 5 * tones[0]
    assert drum_membrane.bessel_zero(5, 2) > 5 * tones[0]
    assert drum_membrane.bessel_zero(1, 4) > 5 * tones[0]


def test_each_zero_is_a_change_of_sign_and_the_zeros_interlace():
    for m, n in LADDER:
        j = drum_membrane.bessel_zero(m, n)
        assert abs(drum_membrane.bessel_j(m, j)) < 1e-12
        below, above = drum_membrane.bessel_j(m, j - 1e-9), drum_membrane.bessel_j(m, j + 1e-9)
        assert (below > 0) != (above > 0)
        if m > 0:
            # Bessel's zeros interlace: j_(m−1),n < j_m,n < j_(m−1),(n+1).
            assert drum_membrane.bessel_zero(m - 1, n) < j < drum_membrane.bessel_zero(m - 1, n + 1)


def test_the_series_keeps_bessel_s_recurrence_to_a_part_in_ten_to_the_twelve():
    for m in range(1, 9):
        for x in (0.3, 1.0, 2.5, 4.0, 7.3, 9.9, 11.8, 12.4):
            left = drum_membrane.bessel_j(m - 1, x) + drum_membrane.bessel_j(m + 1, x)
            right = 2 * m / x * drum_membrane.bessel_j(m, x)
            assert left == pytest.approx(right, abs=1e-12)
    assert drum_membrane.bessel_j(0, 0.0) == 1.0
    assert drum_membrane.bessel_j(3, 0.0) == 0.0


def test_the_tones_are_162_6_218_0_and_234_3_hz_and_no_whole_multiples():
    shown = drum_figures(PAGE, 0, 1, 100.0)
    assert [f"{f:.1f}" for f in shown.ladder_hz[:4]] == ["102.1", "162.6", "218.0", "234.3"]
    ratios = [drum_membrane.ratio(m, n) for m, n in LADDER[:6]]
    assert [f"{r:.3f}" for r in ratios] == ["1.000", "1.593", "2.136", "2.295", "2.653", "2.917"]
    for r in ratios[1:]:
        assert abs(r - round(r)) > 0.08
    assert shown.wave_speed_m_s == 40.0 and shown.fundamental_hz == shown.ladder_hz[0]


def test_four_times_the_tension_doubles_every_tone_and_the_slider_s_ends_are_51_and_204_hz():
    tight = drum_membrane.Membrane(tension_n_m=1600.0)
    for m, n in LADDER:
        assert drum_membrane.frequency_hz(tight, m, n) == pytest.approx(
            2 * drum_membrane.frequency_hz(PAGE, m, n), rel=1e-15
        )
    assert f"{drum_membrane.frequency_hz(drum_membrane.Membrane(tension_n_m=100.0), 0, 1):.0f}" == "51"
    assert f"{drum_membrane.frequency_hz(tight, 0, 1):.0f}" == "204"


def test_the_nodal_circles_stand_at_0_436_and_0_546_of_the_radius_and_the_diameters_between_lobes():
    assert f"{drum_membrane.nodal_circles(0, 2)[0]:.3f}" == "0.436"
    assert f"{drum_membrane.nodal_circles(1, 2)[0]:.3f}" == "0.546"
    assert drum_membrane.nodal_circles(2, 1) == ()
    inner = drum_membrane.nodal_circles(0, 3)
    assert len(inner) == 2 and inner[0] < inner[1] < 1
    for m, n in LADDER:
        for rho in drum_membrane.nodal_circles(m, n):
            assert abs(drum_membrane.shape(m, n, rho, 0.0)) < 1e-12
        for angle in drum_nodal_diameters(m):
            assert abs(drum_membrane.shape(m, n, 0.5, angle)) < 1e-12
        assert abs(drum_membrane.shape(m, n, 1.0, 0.3)) < 1e-12
    assert drum_nodal_diameters(2) == pytest.approx((math.pi / 4, 3 * math.pi / 4))
    assert drum_nodal_diameters(0) == ()


def test_the_page_starts_at_0_96_hz_under_217_flashes_and_stands_at_217_96_108_98_and_72_65():
    start = drum_figures(PAGE, 2, 1, 217.0)
    assert f"{start.frequency_hz:.2f}" == "217.96"
    assert f"{start.seen_hz:.2f}" == "0.96" and not start.still
    assert f"{start.ratio:.3f}" == "2.136"
    f = start.frequency_hz
    for share, shown in ((1, "217.96"), (2, "108.98"), (3, "72.65")):
        assert f"{f / share:.2f}" == shown
        assert drum_figures(PAGE, 2, 1, f / share).still
    # Never faster than half the flash rate.
    for lamp in (5.0, 50.0, 150.0, 300.0, 435.9251601018254, 1200.0):
        for seen in drum_figures(PAGE, 2, 1, lamp).ladder_seen_hz:
            assert 0 <= seen <= lamp / 2 + 1e-12


def test_under_the_lowest_tone_s_lamp_only_it_stands_the_others_at_41_5_13_8_and_30_2_hz():
    f01 = drum_membrane.frequency_hz(PAGE, 0, 1)
    shown = drum_figures(PAGE, 0, 1, f01)
    assert shown.still and shown.ladder_seen_hz[0] == 0.0
    assert [f"{s:.1f}" for s in shown.ladder_seen_hz[1:4]] == ["41.5", "13.8", "30.2"]
    assert all(s > 1 for s in shown.ladder_seen_hz[1:])
    # A string's harmonics are whole multiples: under its lowest tone's lamp every one stands.
    assert all(drum_membrane.seen_hz(k * 110.0, 110.0) == 0.0 for k in range(1, 13))


def test_the_seen_swing_is_the_slowest_alias_of_the_tone():
    for f in (0.0, 3.0, 102.06, 217.9625, 999.0):
        for lamp in (2.0, 7.5, 100.0, 217.0, 1200.0):
            slowest = min(abs(f + k * lamp) for k in range(-600, 601))
            assert drum_membrane.seen_hz(f, lamp) == pytest.approx(slowest, abs=1e-9)


def test_the_picture_is_the_last_flash_s_and_the_driven_mode_swings_in_its_shape():
    assert drum_last_flash_s(0.0, 217.0) == 0.0
    assert drum_last_flash_s(0.01, 217.0) == 2 / 217.0
    assert drum_last_flash_s(1.0, 4.0) == 1.0
    f = drum_membrane.frequency_hz(PAGE, 2, 1)
    for t in (0.0, 0.001, 0.37, 12.5):
        expected = drum_membrane.shape(2, 1, 0.4, 0.2) * math.cos(2 * math.pi * f * t)
        assert drum_driven(PAGE, 2, 1, 0.4, 0.2, t) == pytest.approx(expected, abs=1e-9)


def test_struck_in_the_middle_only_the_rings_swing_1_0_66_0_53_0_46():
    middle = drum_shares(0.0)
    rings = [i for i, (m, _) in enumerate(LADDER) if m == 0]
    assert [f"{middle[i]:.2f}" for i in rings] == ["1.00", "0.66", "0.53", "0.46"]
    assert all(middle[i] == 0.0 for i, (m, _) in enumerate(LADDER) if m > 0)


def test_struck_on_the_0_2_mode_s_nodal_circle_it_is_missing_struck_halfway_the_1_1_mode_takes_99_percent():
    on_ring = drum_shares(drum_membrane.nodal_circles(0, 2)[0])
    assert on_ring[LADDER.index((0, 2))] < 1e-12
    halfway = drum_shares(0.5)
    assert halfway[0] == 1.0 and f"{halfway[LADDER.index((1, 1))]:.2f}" == "0.99"
    assert max(halfway) == 1.0


def test_the_norms_and_the_modes_orthogonality_hold_by_quadrature():
    for m, n in ((0, 1), (1, 1), (2, 1), (0, 2), (3, 2)):
        numeric = _quadrature(lambda rho, phi, m=m, n=n: drum_membrane.shape(m, n, rho, phi) ** 2)
        assert numeric == pytest.approx(drum_membrane.norm_sq(m, n), rel=2e-5)
    across = _quadrature(lambda rho, phi: drum_membrane.shape(0, 1, rho, phi) * drum_membrane.shape(0, 2, rho, phi))
    assert abs(across) < 1e-5


def test_the_struck_membrane_is_the_sum_of_its_modes_and_starts_flat():
    b = drum_membrane.struck(0.3)
    f = [drum_membrane.frequency_hz(PAGE, m, n) for m, n in LADDER]
    for t in (0.0, 0.0021, 0.5):
        expected = sum(
            bk * drum_membrane.shape(m, n, 0.6, 1.1) * math.sin(2 * math.pi * fk * t)
            for bk, (m, n), fk in zip(b, LADDER, f, strict=True)
        )
        assert drum_struck_swing(PAGE, 0.3, 0.6, 1.1, t) == pytest.approx(expected, abs=1e-9)
    assert drum_struck_swing(PAGE, 0.3, 0.6, 1.1, 0.0) == 0.0
    # Each mode as much as its shape at the blow, over its norm and its tone.
    m, n = LADDER[3]
    j = drum_membrane.bessel_zero(m, n)
    assert b[3] == pytest.approx(drum_membrane.shape(m, n, 0.3, 0.0) / (drum_membrane.norm_sq(m, n) * j), rel=1e-15)


def test_the_engine_refuses_what_no_membrane_can_be():
    with pytest.raises(ValueError, match="5 cm to 1 m"):
        drum_membrane.Membrane(radius_m=2.0)
    with pytest.raises(ValueError, match="10 to 10,000 N"):
        drum_membrane.Membrane(tension_n_m=5.0)
    with pytest.raises(ValueError, match=r"0\.01 to 5 kg"):
        drum_membrane.Membrane(density_kg_m2=6.0)
    with pytest.raises(ValueError, match="whole number from 0"):
        drum_membrane.bessel_j(11, 1.0)
    with pytest.raises(ValueError, match="whole number from 0"):
        drum_membrane.bessel_zero(True, 1)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="counted from 1"):
        drum_membrane.bessel_zero(0, 0)
    with pytest.raises(ValueError, match="from 0 to 20"):
        drum_membrane.bessel_j(0, 21.0)
    with pytest.raises(ValueError, match="within the rim"):
        drum_membrane.shape(0, 1, 1.2, 0.0)
    with pytest.raises(ValueError, match=r"middle to 0\.95"):
        drum_shares(0.97)
    with pytest.raises(ValueError, match=r"0\.5 to 5000"):
        drum_membrane.seen_hz(100.0, 0.1)
    with pytest.raises(ValueError, match="naught or more"):
        drum_membrane.seen_hz(-1.0, 100.0)
    with pytest.raises(ValueError, match="from naught on"):
        drum_last_flash_s(-0.1, 100.0)


def test_the_six_checks_hold():
    found = results("drum")
    assert [r.key for r in found] == ["first_zero", "fundamental", "ratio_11", "ratio_02", "nodal_ring", "strobe"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, False, False, True, True]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("drum")}
    assert found["first_zero"].expected == 2.40483
    assert f"{found['fundamental'].expected:.3f}" == "102.064"
    assert f"{found['ratio_11'].expected:.5f}" == "1.59334"
    assert f"{found['ratio_02'].expected:.5f}" == "2.29541"
    assert f"{found['nodal_ring'].expected:.5f}" == "0.43565"
    assert f"{found['strobe'].expected:.4f}" == "0.9625"
    assert f"{found['strobe'].measured:.4f}" == "0.9626"
    assert found["strobe"].setting["lamp_hz"] == 217.0
    assert (found["strobe"].setting["m"], found["strobe"].setting["n"]) == (2.0, 1.0)
    for r in found.values():
        assert r.setting["excitation"] == "mode" and r.setting["tension_n_m"] == 400.0
