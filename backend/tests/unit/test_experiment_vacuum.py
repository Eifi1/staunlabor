"""The bell under the glass's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: full air at
20 °C, 1.204 kg/m³, 343.2 m/s and an impedance of 413 Pa·s/m, at a tenth of the
air 41.3 Pa·s/m at the same speed; 20 dB for a tenth of the air, 10 at the bell
and 10 at the glass, 40 for a hundredth, heard 27.4 m off in full air (30
yards) and 2.7 m off at a tenth; the glass's 15.1 kg/m², ``ω·M`` 230 times
``2·z₀``, 47.2 dB held back in full air and 57.2 at a tenth; Hauksbee's 30, 60
and 90 yards read the other way, a third of the air heard 10 yards off; the
air's own loss over 10 cm, 0.00006 dB in full air, 0.06 at 100 Pa, 0.65 at
10 Pa; ``R = 10`` at 2.3 Pa, the free path there 2.9 mm against a wavelength of
17.2 cm, 59 times as long, 65 nm in full air, 0.65 mm at a ten-thousandth, 2.8 dB
of the air's own loss there against 93 dB of the two steps; the stick's 3.0 dB
and 19.4 m; the pad's 0.0025, 52.0 dB, 255 Pa and 6.9 cm. The glass against
the three-media law it is derived from, the bell's share against ``P = A·p²/z``,
the paths added as powers, the refusals, and the checks' figures held to their
words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import bell_vacuum as bv
from staunlabor.domain.experiments import vacuum_figures

pytestmark = pytest.mark.unit

FULL = bv.FULL_PA
PAGE = bv.BellJar()


def test_the_page_s_jar_starts_full_of_air_the_bell_on_foam_heard_30_yards_off():
    assert PAGE.pressure_pa == FULL and PAGE.mount == "foam"
    f = vacuum_figures(PAGE)
    assert f.share == 1.0 and f.level_db == 0.0 and f.air_db == 0.0
    assert f"{f.heard_m:.1f}" == "27.4" and f.heard_m == pytest.approx(30 * 0.9144, rel=1e-15)
    assert f.rarefaction >= bv.CONTINUUM_R


def test_full_air_is_1_204_kg_m3_at_343_2_m_s_and_the_speed_does_not_follow_the_pressure():
    f = vacuum_figures(PAGE)
    assert f"{f.density_kg_m3:.3f}" == "1.204" and f"{f.density_kg_m3:.4f}" == "1.2041"
    assert f"{f.speed_m_s:.1f}" == "343.2"
    assert f"{bv.impedance(FULL):.0f}" == "413"
    tenth = vacuum_figures(bv.BellJar(pressure_pa=FULL / 10))
    assert f"{bv.impedance(FULL / 10):.1f}" == "41.3"
    assert tenth.speed_m_s == f.speed_m_s
    # The impedance falls as the pressure: as √(p·ρ), the UCLA note's words.
    for p in (FULL / 7, 300.0, 2.0):
        z = bv.impedance(p)
        assert z == pytest.approx(math.sqrt(bv.GAMMA * p * bv.density_kg_m3(p)), rel=1e-12)
        assert z / bv.impedance(FULL) == pytest.approx(p / FULL, rel=1e-12)


def test_a_tenth_of_the_air_costs_20_db_ten_at_the_bell_and_ten_at_the_glass():
    tenth = vacuum_figures(bv.BellJar(pressure_pa=FULL / 10))
    assert tenth.radiated_db == pytest.approx(-10.0, abs=1e-12)
    assert f"{tenth.glass_db:.1f}" == "-10.0"
    assert f"{tenth.air_db:.1f}" == "-20.0" and abs(tenth.air_db + 20) < 1e-3
    assert f"{tenth.heard_m:.1f}" == "2.7"
    hundredth = vacuum_figures(bv.BellJar(pressure_pa=FULL / 100))
    assert f"{hundredth.air_db:.1f}" == "-40.0"


def test_the_bell_s_share_is_its_power_a_times_p_squared_over_z_at_the_same_motion():
    """``p = z·v`` in front of the metal, ``P = A·p²/z``: what it sends into the air."""
    area, v = 1e-3, 0.01

    def power(p_pa: float) -> float:
        z = bv.impedance(p_pa)
        return area * (z * v) ** 2 / z

    for p in (FULL / 3, 1000.0, 5.0):
        assert bv.radiated_db(p) == pytest.approx(10 * math.log10(power(p) / power(FULL)), rel=1e-12)


def test_the_glass_is_the_three_media_law_for_a_thin_wall_and_the_mass_law_in_full_air():
    """Tiwari's eq. 35.6 with the glass's own impedance and thickness (its
    speed of sound taken as 5500 m/s): a wall a thousandth of its wavelength
    thick passes what the page's thin wall does; with the same air on both
    sides it is the limp mass law, eq. 35.9."""
    rho_g, c_g, thick = bv.GLASS_KG_M3, 5500.0, bv.GLASS_M
    k2l = bv.omega() / c_g * thick
    for p in (FULL, FULL / 10, 50.0):
        z1, z3, z2 = bv.impedance(p), bv.impedance(FULL), rho_g * c_g
        r13, r23, r12 = z3 / z1, z3 / z2, z2 / z1
        full = 4 * r13 / ((r13 + 1) ** 2 * (1 - (r23**2 - 1) * (r12**2 - 1) / (r13 + 1) ** 2 * math.sin(k2l) ** 2))
        assert bv.glass_share(p) == pytest.approx(full, rel=1e-4)
    m_omega = bv.surface_kg_m2() * bv.omega() / (2 * bv.impedance(FULL))
    assert bv.glass_share(FULL) == pytest.approx(1 / (1 + m_omega**2), rel=1e-15)


def test_6_mm_of_glass_hold_back_47_2_db_in_full_air_and_57_2_at_a_tenth():
    assert f"{bv.surface_kg_m2():.1f}" == "15.1"
    assert f"{bv.omega() * bv.surface_kg_m2() / (2 * bv.impedance(FULL)):.0f}" == "230"
    assert f"{vacuum_figures(PAGE).glass_loss_db:.1f}" == "47.2"
    assert f"{vacuum_figures(bv.BellJar(pressure_pa=FULL / 10)).glass_loss_db:.1f}" == "57.2"


def test_hauksbee_s_30_60_and_90_yards_read_the_other_way_a_third_of_the_air_10_yards():
    third = vacuum_figures(bv.BellJar(pressure_pa=FULL / 3))
    assert f"{third.heard_m / 0.9144:.1f}" == "10.0" and f"{third.heard_m:.1f}" == "9.1"
    # The distance as the sound pressure, the sound pressure as the air: 30 : 60 : 90.
    for share in (1 / 2, 1 / 3):
        f = vacuum_figures(bv.BellJar(pressure_pa=FULL * share))
        assert f.heard_m / bv.HEARD_FULL_M == pytest.approx(share, rel=1e-4)


def test_the_air_s_own_loss_over_10_cm_grows_as_it_thins():
    assert f"{bv.loss_db(FULL):.5f}" == "0.00006"
    assert f"{bv.loss_db(100.0):.2f}" == "0.06"
    assert f"{bv.loss_db(10.0):.2f}" == "0.65"
    for p in (FULL, 300.0, 0.5):
        assert bv.loss_db(p) * p == pytest.approx(bv.loss_db(FULL) * FULL, rel=1e-12)
    # ISO's coefficient at the bell's 2 kHz in full air: 7.36·10⁻⁵ Np/m.
    assert f"{bv.absorption_np_m(FULL):.3g}" == "7.36e-05"


def test_below_2_3_pa_the_air_is_no_continuum_for_the_bell_s_2_khz():
    edge = bv.continuum_pa()
    assert f"{edge:.1f}" == "2.3" and f"{edge:.3f}" == "2.288"
    assert bv.rarefaction(edge) == pytest.approx(10.0, rel=1e-12)
    assert vacuum_figures(bv.BellJar(pressure_pa=edge * 1.001)).rarefaction > bv.CONTINUUM_R
    assert vacuum_figures(bv.BellJar(pressure_pa=edge * 0.999)).rarefaction < bv.CONTINUUM_R
    assert vacuum_figures(PAGE).continuum_pa == edge
    f = vacuum_figures(bv.BellJar(pressure_pa=edge))
    assert f"{1000 * f.free_path_m:.1f}" == "2.9"
    assert f"{100 * f.wavelength_m:.1f}" == "17.2"
    assert f"{f.wavelength_m / f.free_path_m:.0f}" == "59"
    # There a tenth of λ/2π, as R = 10 says: kℓ = 1.06/R.
    assert 2 * math.pi * f.free_path_m / f.wavelength_m == pytest.approx(0.106, abs=5e-4)
    assert f"{f.absorption_db:.1f}" == "2.8"
    assert f"{-(f.radiated_db + f.glass_db):.0f}" == "93"
    assert f"{1e9 * vacuum_figures(PAGE).free_path_m:.0f}" == "65"
    assert 64e-9 <= vacuum_figures(PAGE).free_path_m <= 68e-9
    assert f"{1000 * bv.free_path_m(FULL / 1e4):.2f}" == "0.65"


def test_on_the_stick_the_bell_grows_only_3_db_quieter_heard_19_4_m_off():
    assert bv.mount_share("stick") == 1.0
    assert f"{bv.mount_db('stick'):.1f}" == "-3.0"
    low = vacuum_figures(bv.BellJar(pressure_pa=1.0, mount="stick"))
    assert f"{low.level_db:.1f}" == "-3.0" and f"{low.heard_m:.1f}" == "19.4"
    assert bv.crossing_pa("stick") == FULL


def test_on_foam_it_passes_0_0025_a_floor_52_db_down_reached_below_255_pa():
    a4 = bv.pad_transmission()
    assert f"{a4:.4f}" == "0.0025"
    assert f"{bv.mount_db('foam'):.1f}" == "-52.0"
    cross = bv.crossing_pa("foam")
    assert f"{cross:.0f}" == "255"
    assert bv.air_db(cross) == pytest.approx(10 * math.log10(a4**2), abs=1e-9)
    low = vacuum_figures(bv.BellJar(pressure_pa=1.0))
    assert f"{100 * low.heard_m:.1f}" == "6.9"
    assert f"{low.mount_db - low.air_db:.0f}" == "55"


def test_the_two_paths_add_as_powers_against_the_full_air_with_the_mount():
    for mount in bv.MOUNTS:
        s = bv.mount_share(mount)
        for p in (FULL, 20_000.0, 500.0, 3.0):
            by_hand = 10 * math.log10((10 ** (bv.air_db(p) / 10) + s) / (1 + s))
            assert bv.level_db(p, mount) == pytest.approx(by_hand, abs=1e-12)
            f = vacuum_figures(bv.BellJar(pressure_pa=p, mount=mount))
            assert f.heard_m == pytest.approx(bv.HEARD_FULL_M * 10 ** (f.level_db / 20), rel=1e-12)


def test_at_the_engine_s_lowest_pressure_the_air_carries_nothing_and_the_mount_all():
    f = vacuum_figures(bv.BellJar(pressure_pa=bv.LOWEST_PA))
    assert math.isfinite(f.air_db) and f.air_db < -1000
    assert f.level_db == pytest.approx(f.mount_db, abs=1e-12)
    for mount in bv.MOUNTS:
        assert bv.air_db(bv.LOWEST_PA) < 10 * math.log10(bv.mount_share(mount)), "every mount crosses"


def test_the_page_s_assumptions_are_the_ones_its_words_name():
    """The bell's 2 kHz, 10 cm from 6 mm of glass at 20 °C, the pad's 25 Hz and
    0.1; the standard's 10 Hz/Pa, 200 Pa for the bell."""
    assert bv.BELL_HZ == 2000.0 and bv.GAP_M == 0.1 and bv.GLASS_M == 0.006
    assert bv.AIR_K == 293.15 and bv.GAMMA == 1.4 and bv.REFERENCE_K == 293.15
    assert bv.PAD_HZ == 25.0 and bv.PAD_DAMPING == 0.1 and bv.CONTINUUM_R == 10.0
    assert bv.BELL_HZ / 10 == 200.0
    assert f"{bv.HEARD_FULL_M:.1f}" == "27.4"


def test_the_engine_refuses_what_no_jar_holds():
    for p in (0.0, -1.0, 1e-4, FULL * 1.01, math.nan, math.inf):
        with pytest.raises(ValueError, match="the jar holds"):
            bv.BellJar(pressure_pa=p)
    with pytest.raises(ValueError, match="stick or on foam"):
        bv.BellJar(mount="rope")  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="stick or on foam"):
        bv.mount_share("rope")  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="finite number"):
        bv.heard_m(math.nan)


def test_the_six_checks_hold():
    found = results("vacuum")
    assert [r.key for r in found] == ["twenty_db", "hauksbee", "glass", "free_path", "transition", "pad"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [True, False, False, False, False, False]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("vacuum")}
    assert found["twenty_db"].expected == pytest.approx(-20.0, rel=1e-15)
    assert f"{found['twenty_db'].measured:.4f}" == "-20.0005"
    assert f"{found['twenty_db'].setting['pressure_pa'] / 1000:.2f}" == "10.13"
    assert f"{found['hauksbee'].expected:.3f}" == "9.144" and f"{found['hauksbee'].measured:.3f}" == "9.144"
    assert f"{100 * found['hauksbee'].deviation:.4f}" == "0.0016"
    assert f"{100 * found['hauksbee'].tolerance:.0f}" == "17"
    assert f"{found['hauksbee'].setting['pressure_pa'] / 1000:.1f}" == "33.8"
    assert f"{found['glass'].expected:.2f}" == "47.23"
    assert f"{2 * math.pi * 2000 * 15.12 / (2 * 1.2041 * 343.2):.1f}" == "229.9"
    assert f"{100 * found['glass'].deviation:.3f}" == "0.002"
    assert f"{1e9 * found['free_path'].measured:.1f}" == "65.3"
    assert f"{100 * found['free_path'].tolerance:.1f}" == "3.0"
    assert f"{found['transition'].setting['pressure_pa']:.3f}" == "2.288"
    assert f"{found['transition'].expected:.2f}" == "2.83"
    assert f"{100 * found['transition'].deviation:.4f}" == "0.0013"
    assert f"{1e6 * bv.viscosity_pa_s():.2f}" == "18.21"
    assert f"{100 * found['glass'].tolerance:.2f}" == "0.01"
    assert f"{100 * found['transition'].tolerance:.3f}" == "0.002"
    assert f"{1.84e-11 * (101_325 / found['transition'].setting['pressure_pa']) * 2000**2:.2f}" == "3.26"
    assert f"{100 * found['pad'].tolerance:.3f}" == "0.001"
    assert f"{bv.pad_transmission():.6f}" == "0.002505"
    assert f"{1 + 4 * 0.1**2 * 80**2:.0f}" == "257" and 1 - 80**2 == -6399
    assert f"{found['pad'].expected:.2f}" == "-52.02"
    assert f"{100 * found['pad'].deviation:.5f}" == "0.00002"
    for r in found.values():
        assert r.setting["mount"] == "foam"
