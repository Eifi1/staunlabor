"""Floating in sound's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the air at
20 °C, 343.2 m/s, a wavelength of 8.58 mm at 40 kHz and nodes 4.29 mm apart,
TinyLev's 8.65 mm at 25 °C, 8.28 and 8.87 mm at 0 and 40 °C; 150 dB as 894 Pa
amplitude and 632 Pa rms, the jet engine's 630 Pa at 150 dB; the page's foam
bead of 1 mm, 11.3 µg, 0.104 µN, 18 times as dense as the air, Φ = 0.79,
almost 5 % under 5/6, pushed with at most 1.29 µN, carried 12.3 times over,
55 µm under its node and trembling 65 times a second; the limit an eighth of
a wavelength down, 1.07 mm; the least levels of the five beads, 139.1 to
169.3 dB, the size dropping out, 135.1 and 142.1 dB at 100 and 20 kHz; a water
drop falling at 150 dB, carried 26 %, floating at 155.8 dB, almost seven times
the foam's pressure, at 160 dB 266 µm under its node and trembling 30 times a
second; Gor'kov's tenth, 1.7 mm across at 40 kHz, and half a wavelength; the
push against Gor'kov's potential differentiated by hand; the refusals; and the
checks' figures held to their words.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import acoustic_figures
from staunlabor.domain.experiments import acoustic_levitation as e

pytestmark = pytest.mark.unit

PAGE = e.Levitator()


def test_the_page_s_levitator_is_40_khz_at_150_db_with_a_foam_bead_of_1_mm():
    assert (PAGE.frequency_hz, PAGE.level_db, PAGE.diameter_m, PAGE.material, PAGE.temp_c) == (
        40_000.0,
        150.0,
        0.001,
        "eps",
        20.0,
    )
    assert e.MATERIALS == {"eps": 21.5, "water": 1000.0, "sugar": 1500.0, "silica": 2200.0, "iridium": 22_560.0}
    # The middle of Wikipedia's 11 to 32 kg/m³ for expanded polystyrene.
    assert e.MATERIALS["eps"] == (11 + 32) / 2
    assert e.GAP_M == 0.04 and e.GORKOV_SHARE == 0.1


def test_sound_runs_at_343_2_m_s_a_wavelength_is_8_58_mm_and_the_nodes_4_29_mm_apart():
    f = acoustic_figures(PAGE)
    assert f"{f.speed_m_s:.1f}" == "343.2"
    assert f"{1000 * f.wavelength_m:.2f}" == "8.58" and f"{1000 * f.spacing_m:.2f}" == "4.29"
    assert f"{1000 * f.spacing_m:.1f}" == "4.3"
    # Wikipedia's "331.32 m/s × √(1 + θ/273.15)".
    assert e.speed_m_s(0.0) == pytest.approx(331.32, abs=0.005)
    assert e.speed_m_s(20.0) == pytest.approx(331.32 * math.sqrt(1 + 20 / 273.15), rel=1e-5)
    # TinyLev's 8.65 mm at 25 °C; 8.28 and 8.87 mm at 0 and 40 °C.
    assert f"{1000 * e.wavelength_m(replace(PAGE, temp_c=25.0)):.2f}" == "8.65"
    assert f"{1000 * e.wavelength_m(replace(PAGE, temp_c=0.0)):.2f}" == "8.28"
    assert f"{1000 * e.wavelength_m(replace(PAGE, temp_c=40.0)):.2f}" == "8.87"
    # The nodes a quarter wavelength from the loud middle, then every half wavelength.
    nodes = e.nodes_m(PAGE)
    assert nodes[len(nodes) // 2] == pytest.approx(f.wavelength_m / 4, rel=1e-12)
    assert all(b - a == pytest.approx(f.spacing_m, rel=1e-9) for a, b in itertools.pairwise(nodes))
    assert all(abs(e.pressure_pa(PAGE, z)) < 1e-9 * f.amplitude_pa for z in nodes)
    assert e.pressure_pa(PAGE, 0.0) == f.amplitude_pa
    # 40,000 swings a second at the page's tone.
    assert PAGE.frequency_hz == 40_000.0


def test_the_air_s_stiffness_does_not_depend_on_the_temperature():
    for t in (-40.0, 0.0, 20.0, 60.0):
        assert e.air_kg_m3(t) * e.speed_m_s(t) ** 2 == pytest.approx(e.GAMMA * e.AIR_PA, rel=1e-12)


def test_150_db_are_894_pa_amplitude_632_pa_rms_as_loud_as_a_jet_engine_a_metre_away():
    p0 = e.amplitude_pa(150.0)
    assert f"{p0:.0f}" == "894" and f"{p0 / math.sqrt(2):.0f}" == "632"
    assert e.level_db(p0) == pytest.approx(150.0, abs=1e-12)
    # Wikipedia's jet engine at 1 m: 630 Pa rms, 150 dB.
    assert f"{e.level_db(630 * math.sqrt(2)):.0f}" == "150"


def test_the_foam_bead_is_18_times_as_dense_as_the_air_and_its_contrast_almost_5_percent_under_5_6():
    f = acoustic_figures(PAGE)
    assert f"{e.MATERIALS['eps'] / f.air_kg_m3:.0f}" == "18"
    assert f"{f.contrast:.2f}" == "0.79"
    assert f"{100 * (1 - f.contrast / (5 / 6)):.1f}" == "4.9"
    # A dense bead's contrast tends to the review's 5/6 (f₁ = f₂ = 1).
    assert e.contrast(replace(PAGE, material="iridium")) == pytest.approx(5 / 6, rel=1e-4)
    assert f"{f.dipole:.3f}" == "0.918"


def test_the_foam_bead_weighs_0_104_un_is_pushed_with_at_most_1_29_un_and_carried_12_3_times_over():
    f = acoustic_figures(PAGE)
    assert f"{1e9 * f.mass_kg:.1f}" == "11.3"
    assert f"{1e6 * f.weight_n:.3f}" == "0.104"
    assert f"{1e6 * f.most_push_n:.2f}" == "1.29" and f"{1e6 * f.most_push_n:.3f}" == "1.285"
    assert f"{f.carry:.1f}" == "12.3"
    assert f.floats and f.fits and f.gorkov
    assert len(f.beads_m) == 10


def test_the_push_is_minus_the_slope_of_gor_kov_s_potential_with_the_weight_s():
    for lev in (PAGE, replace(PAGE, material="water", level_db=165.0), replace(PAGE, frequency_hz=71_000.0)):
        h = e.wavelength_m(lev) * 1e-7
        for z in (-0.0131, -0.002, 0.0007, 0.0093):
            slope = (e.potential_j(lev, z + h) - e.potential_j(lev, z - h)) / (2 * h)
            assert -slope == pytest.approx(e.push_n(lev, z) - e.weight_n(lev), rel=1e-5, abs=1e-12)


def test_the_foam_bead_hangs_55_um_under_its_node_and_trembles_65_times_a_second():
    f = acoustic_figures(PAGE)
    assert f.sag_m is not None and f"{1e6 * f.sag_m:.0f}" == "55"
    assert f.trap_hz is not None and f"{f.trap_hz:.0f}" == "65"
    # Where it hangs, the push meets the weight.
    for z in f.beads_m:
        assert e.push_n(PAGE, z) == pytest.approx(f.weight_n, rel=1e-9)


def test_the_limit_is_an_eighth_of_a_wavelength_down_1_07_mm():
    lam = e.wavelength_m(PAGE)
    assert f"{1000 * lam / 8:.2f}" == "1.07"
    least = acoustic_figures(PAGE).threshold_db
    just = acoustic_figures(replace(PAGE, level_db=least + 1e-9))
    assert just.floats and just.sag_m == pytest.approx(lam / 8, rel=1e-3)
    assert not acoustic_figures(replace(PAGE, level_db=least - 1e-9)).floats
    # The strongest push an eighth of a wavelength under the node at λ/4.
    assert e.push_n(PAGE, lam / 8) == pytest.approx(e.most_push_n(PAGE), rel=1e-12)


def test_the_least_levels_are_139_1_to_169_3_db_whatever_the_bead_s_size():
    least = {m: acoustic_figures(replace(PAGE, material=m)) for m in e.MATERIALS}
    pa = {m: f"{f.threshold_pa:.0f}" for m, f in least.items()}
    db = {m: f"{f.threshold_db:.1f}" for m, f in least.items()}
    assert pa == {"eps": "255", "water": "1743", "sugar": "2135", "silica": "2586", "iridium": "8281"}
    assert db == {"eps": "139.1", "water": "155.8", "sugar": "157.6", "silica": "159.2", "iridium": "169.3"}
    for d in (0.0002, 0.0005, 0.002, 0.004):
        assert e.threshold_pa(replace(PAGE, diameter_m=d)) == pytest.approx(least["eps"].threshold_pa, rel=1e-12)
    # The review's eq. 37 for a dense bead, the air's lift and f₂ nearly cancelling.
    rho, c, k = e.air_kg_m3(20.0), e.speed_m_s(20.0), e.wavenumber(PAGE)
    review = math.sqrt(8 * rho * 22_560.0 * c**2 * e.G0 / (5 * k))
    assert least["iridium"].threshold_pa == pytest.approx(review, rel=1e-4)
    # The higher the tone, the less it takes: 135.1 dB at 100 kHz, 142.1 dB at 20 kHz.
    assert f"{acoustic_figures(replace(PAGE, frequency_hz=100_000.0)).threshold_db:.1f}" == "135.1"
    assert f"{acoustic_figures(replace(PAGE, frequency_hz=20_000.0)).threshold_db:.1f}" == "142.1"


def test_a_water_drop_falls_at_150_db_carried_26_percent_and_floats_at_155_8_db():
    f = acoustic_figures(replace(PAGE, material="water"))
    assert not f.floats and f.fits and f.sag_m is None and f.trap_hz is None and f.beads_m == []
    assert f"{100 * f.carry:.0f}" == "26"
    assert f"{f.threshold_db:.1f}" == "155.8"
    # Almost seven times the foam's pressure.
    ratio = f.threshold_pa / acoustic_figures(PAGE).threshold_pa
    assert 6.5 < ratio < 7 and f"{ratio:.1f}" == "6.8"
    enough = acoustic_figures(replace(PAGE, material="water", level_db=155.8))
    assert enough.floats and len(enough.beads_m) == 9
    assert enough.sag_m is not None and f"{1e6 * enough.sag_m:.0f}" == "1047"


def test_a_water_drop_at_160_db_hangs_266_um_down_and_trembles_30_times_a_second():
    f = acoustic_figures(replace(PAGE, material="water", level_db=160.0))
    assert f.sag_m is not None and f"{1e6 * f.sag_m:.0f}" == "266"
    assert f.trap_hz is not None and f"{f.trap_hz:.0f}" == "30"


def test_gor_kov_holds_to_1_7_mm_across_at_40_khz_and_no_bead_fits_past_half_a_wavelength():
    lam = e.wavelength_m(PAGE)
    assert f"{1000 * 2 * e.GORKOV_SHARE * lam:.1f}" == "1.7"
    assert acoustic_figures(replace(PAGE, diameter_m=0.0017)).gorkov
    assert not acoustic_figures(replace(PAGE, diameter_m=0.0018)).gorkov
    rough = acoustic_figures(replace(PAGE, diameter_m=0.002))
    assert rough.floats and not rough.gorkov and len(rough.beads_m) == 8
    big = acoustic_figures(replace(PAGE, diameter_m=0.005))
    assert not big.fits and not big.floats and big.beads_m == []
    assert e.fits(replace(PAGE, diameter_m=lam / 2)) and not e.fits(replace(PAGE, diameter_m=lam / 2 * 1.000001))


def test_every_bead_stays_between_the_arrays():
    for lev in (PAGE, replace(PAGE, frequency_hz=100_000.0), replace(PAGE, frequency_hz=20_000.0, diameter_m=0.004)):
        f = acoustic_figures(lev)
        assert f.beads_m and all(abs(z) + lev.diameter_m / 2 <= e.GAP_M / 2 for z in f.beads_m)
    assert len(acoustic_figures(replace(PAGE, frequency_hz=100_000.0)).beads_m) == 22
    assert len(acoustic_figures(replace(PAGE, frequency_hz=20_000.0)).beads_m) == 4


def test_the_engine_refuses_what_no_exhibit_can_be():
    with pytest.raises(ValueError, match="15 kHz to 200 kHz"):
        replace(PAGE, frequency_hz=10_000.0)
    with pytest.raises(ValueError, match="60 dB to 190 dB"):
        replace(PAGE, level_db=float("nan"))
    with pytest.raises(ValueError, match=r"0\.1 mm to 20 mm"):
        replace(PAGE, diameter_m=0.03)
    with pytest.raises(ValueError, match="silica or iridium"):
        replace(PAGE, material="lead")
    with pytest.raises(ValueError, match="−40 °C and 60 °C"):
        replace(PAGE, temp_c=80.0)
    with pytest.raises(ValueError, match="−40 °C and 60 °C"):
        e.air_kg_m3(-50.0)
    with pytest.raises(ValueError, match="more than naught"):
        e.level_db(0.0)
    with pytest.raises(ValueError, match="finite number"):
        e.amplitude_pa(math.inf)
    with pytest.raises(ValueError, match="finite number"):
        e.potential_j(PAGE, math.nan)


def test_the_six_checks_hold():
    found = results("acoustic")
    assert [r.key for r in found] == ["spacing", "review", "push", "sag", "tremble", "edge"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, False, False, False, True]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("acoustic")}
    assert f"{e.speed_m_s(25.0):.2f}" == "346.15"
    assert f"{e.GAS_J_MOL_K / e.MOLAR_KG_MOL:.3f}" == "287.055"
    assert f"{1000 * found['spacing'].expected:.3f}" == "4.327" and f"{8.65 / 2:.2f}" == "4.33"
    assert found["spacing"].setting["temp_c"] == 25.0
    assert f"{found['review'].expected:.1f}" == "2465.7" and f"{found['review'].measured:.0f}" == "2466"
    own = math.sqrt(8 * 1.2 * 1000 * 343**2 * 9.8 / (5 * 2 * math.pi * 20_000 / 343))
    assert f"{own:.0f}" == "2458" and round(own, -1) == 2460
    assert f"{e.dipole(replace(PAGE, material='water')):.3f}" == "0.998"
    assert f"{1e5 * found['review'].deviation:.0f}" == "6"
    assert f"{1e6 * found['push'].expected:.3f}" == "1.285"
    assert f"{e.air_kg_m3(20.0):.3f}" == "1.204" and f"{e.speed_m_s(20.0):.2f}" == "343.23"
    assert f"{e.wavenumber(PAGE):.1f}" == "732.2" and f"{e.amplitude_pa(170.0):.0f}" == "8944"
    assert f"{e.G0:.3f}" == "9.807"
    assert f"{1e6 * found['sag'].expected:.1f}" == "25.9" and f"{1e4 * found['sag'].deviation:.1f}" == "1.2"
    tremble = acoustic_figures(replace(PAGE, material="silica", level_db=170.0))
    assert f"{found['tremble'].expected:.1f}" == "66.0" and f"{found['tremble'].measured:.1f}" == "65.8"
    assert tremble.sag_m is not None and f"{1e6 * tremble.sag_m:.0f}" == "57"
    assert f"{100 * found['tremble'].deviation:.1f}" == "0.2"
    assert f"{1000 * found['edge'].expected:.3f}" == "1.073" and f"{100 * found['edge'].deviation:.2f}" == "0.04"
    assert f"{found['edge'].setting['level_db']:.2f}" == "139.09"
    for r in found.values():
        assert r.setting["diameter_m"] == 0.001 and r.setting["material"] in e.MATERIALS
