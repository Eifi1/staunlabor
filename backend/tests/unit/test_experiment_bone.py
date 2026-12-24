"""Music through the bone's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the page's
rod, 8 mm across, its end moving 100 nm at 500 Hz, the ear 30 cm off; in the
air −5.0 dB, 9.4 dB under the threshold of 4.4 dB, not heard, 0.34 pW sent
out; through the teeth 0.165 N, 104.4 dB re 1 µN against 58.0 dB, 46.4 dB
above it; plugged 19.6 dB more, 66.0 dB; 55.8 dB between air and teeth, the
air needing 616 times the motion; at 1 kHz 58.8 nm just heard in the air and
0.088 nm through the teeth, 666 times less; at 4 kHz the air heard too, 36.5
dB above; the occlusion from 27.1 dB at 250 Hz to 4.7 dB at 2 kHz, none from
3.09 kHz; air into water 0.112 %, 29.5 dB less, steel into air 0.0036 %,
44.5 dB less, steel into water 12 %; the simple source's power against its
intensity over a sphere; 20 dB for each tenfold motion; the refusals; and the
checks' figures held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import bone_conduction as bone
from staunlabor.domain.experiments import bone_figures

pytestmark = pytest.mark.unit

PAGE = bone.Rod()


def test_the_page_s_rod_is_8_mm_across_moving_100_nm_at_500_hz_30_cm_from_the_ear():
    assert (PAGE.frequency_hz, PAGE.amplitude_nm, PAGE.diameter_mm, PAGE.distance_m) == (500.0, 100.0, 8.0, 0.3)
    assert bone.START_PATH == "air" and bone.PATHS == ("air", "teeth", "plugged")
    # The air at 20 °C: ρ₀·c is the table's 413.3 Pa·s/m to its last digit.
    assert (bone.AIR_RHO, bone.AIR_C) == (1.2041, 343.21)
    assert f"{bone.AIR_RHO * bone.AIR_C:.1f}" == "413.3" == f"{bone.Z_AIR:.1f}"
    # Water 1.48 MPa·s/m; steel 7700 kg/m³ at 6000 m/s, 46.2 MPa·s/m.
    assert bone.Z_WATER == 1.48e6 and bone.Z_STEEL == 7700 * 6000 == 46.2e6


def test_in_the_air_it_is_9_4_db_under_the_threshold_and_not_heard():
    f = bone_figures(PAGE, "air")
    assert f"{f.spl_db:.1f}" == "-5.0" and f"{f.air_threshold_db:.1f}" == "4.4"
    assert f"{f.air_db:.1f}" == "-9.4" and not f.heard and f.level_db == f.air_db
    # 0.34 pW sent into the air.
    assert f"{f.power_w * 1e12:.2f}" == "0.34"
    # The end is small against the wavelength: the simple source holds.
    assert f.ka < 0.5


def test_through_the_teeth_0_165_n_46_4_db_above_the_threshold_plugged_66_0():
    f = bone_figures(PAGE, "teeth")
    assert f"{f.force_n:.3f}" == "0.165" and f"{f.force_db:.1f}" == "104.4"
    assert f"{f.retfl_db:.1f}" == "58.0" and f"{f.teeth_db:.1f}" == "46.4" and f.heard
    plugged = bone_figures(PAGE, "plugged")
    assert f"{plugged.occlusion_db:.1f}" == "19.6" and f"{plugged.plugged_db:.1f}" == "66.0" and plugged.heard
    assert plugged.level_db == plugged.plugged_db == plugged.teeth_db + plugged.occlusion_db


def test_the_teeth_lead_the_air_by_55_8_db_the_air_needs_616_times_the_motion():
    f = bone_figures(PAGE, "air")
    assert f"{f.gap_db:.1f}" == "55.8" and f"{f.ratio:.0f}" == "616"
    assert f.ratio == pytest.approx(10 ** (f.gap_db / 20), rel=1e-12)
    assert f.air_nm == pytest.approx(PAGE.amplitude_nm * 10 ** (-f.air_db / 20), rel=1e-12)


def test_at_1_khz_58_8_nm_are_heard_in_the_air_0_088_nm_through_the_teeth():
    f = bone_figures(bone.Rod(frequency_hz=1000.0), "teeth")
    assert f"{f.air_nm:.1f}" == "58.8" and f"{f.teeth_nm:.3f}" == "0.088" and f"{f.ratio:.0f}" == "666"
    # Set to just those motions, each path stands at its threshold.
    just_air = bone_figures(bone.Rod(frequency_hz=1000.0, amplitude_nm=f.air_nm), "air")
    just_teeth = bone_figures(bone.Rod(frequency_hz=1000.0, amplitude_nm=f.teeth_nm), "teeth")
    assert just_air.air_db == pytest.approx(0.0, abs=1e-9) and just_teeth.teeth_db == pytest.approx(0.0, abs=1e-9)


def test_at_4_khz_the_page_s_rod_is_heard_in_the_air_too():
    f = bone_figures(bone.Rod(frequency_hz=4000.0), "air")
    assert f.heard and f"{f.air_db:.1f}" == "36.5"
    # Still the teeth hear it louder, and the plug adds nothing that high.
    assert f.teeth_db > f.air_db and f.occlusion_db == 0.0


def test_the_occlusion_falls_from_27_1_db_at_250_hz_to_4_7_db_at_2_khz_none_from_3_09_khz():
    assert bone.occlusion_db(250.0) == pytest.approx(27.1, abs=1e-12)
    assert bone.occlusion_db(2000.0) == pytest.approx(4.7, abs=1e-12)
    # The straight line in log f runs out at 3.09 kHz; none above it.
    zero = 250.0 * 2 ** (3 * 27.1 / 22.4)
    assert f"{zero / 1000:.2f}" == "3.09"
    assert bone.occlusion_db(zero * 0.999) > 0 and bone.occlusion_db(zero * 1.001) == 0.0
    assert bone.occlusion_db(4000.0) == 0.0


def test_the_tables_are_read_at_their_entries_and_straight_between_them():
    for f, retfl, air in zip(bone.TONES, bone.RETFL_DB, bone.AIR_THRESHOLD_DB, strict=True):
        assert bone.retfl_db(f) == pytest.approx(retfl, abs=1e-12)
        assert bone.air_threshold_db(f) == pytest.approx(air, abs=1e-12)
    for f, z in zip(bone.SKULL_HZ[1:], bone.SKULL_NS_M[1:], strict=True):
        assert bone.skull_ns_m(f) == pytest.approx(z, rel=1e-12)
    # Halfway in the logarithm between 500 and 630 Hz: halfway between 58.0 and 52.5 dB.
    assert bone.retfl_db(math.sqrt(500 * 630)) == pytest.approx(55.25, abs=1e-12)
    # The impedance halfway between 500 and 750 Hz: the geometric mean of 743 and 456.
    assert bone.skull_ns_m(math.sqrt(500 * 750)) == pytest.approx(math.sqrt(743 * 456), rel=1e-12)


def test_air_into_water_passes_0_112_percent_steel_into_air_0_0036_percent():
    water = bone.transmission(bone.Z_AIR, bone.Z_WATER)
    assert f"{100 * water:.3f}" == "0.112" and f"{-10 * math.log10(water):.1f}" == "29.5"
    assert bone.transmission(bone.Z_WATER, bone.Z_AIR) == water
    steel = bone.transmission(bone.Z_STEEL, bone.Z_AIR)
    assert f"{100 * steel:.4f}" == "0.0036" and f"{-10 * math.log10(steel):.1f}" == "44.5"
    assert f"{100 * bone.transmission(bone.Z_STEEL, bone.Z_WATER):.0f}" == "12"
    assert bone.transmission(413.3, 413.3) == 1.0
    # What is not passed is reflected: T + R = 1 with R = ((Z₁ − Z₂)/(Z₁ + Z₂))².
    r = ((bone.Z_AIR - bone.Z_WATER) / (bone.Z_AIR + bone.Z_WATER)) ** 2
    assert water + r == pytest.approx(1.0, rel=1e-15)


def test_the_power_is_the_intensity_at_the_ear_over_a_whole_sphere():
    """``W = p²/(ρ₀·c)·4π·r²``: the simple source's power from its pressure."""
    for rod in (PAGE, bone.Rod(frequency_hz=3000.0, diameter_mm=12.0, distance_m=0.05)):
        p = bone.pressure_pa(rod)
        assert bone.power_w(rod) == pytest.approx(p * p / (bone.AIR_RHO * bone.AIR_C) * 4 * math.pi * rod.distance_m**2)
    # The power falls with the sphere's area, the pressure with the distance.
    far = bone.Rod(distance_m=0.6)
    assert bone.pressure_pa(far) == pytest.approx(bone.pressure_pa(PAGE) / 2, rel=1e-15)


def test_every_tenfold_motion_is_20_db_and_the_paths_keep_their_distance():
    small, large = bone_figures(bone.Rod(amplitude_nm=1.0), "air"), bone_figures(bone.Rod(amplitude_nm=10.0), "air")
    for name in ("spl_db", "force_db", "air_db", "teeth_db", "plugged_db"):
        assert getattr(large, name) - getattr(small, name) == pytest.approx(20.0, abs=1e-9)
    assert large.gap_db == pytest.approx(small.gap_db, abs=1e-9)
    assert large.air_nm == pytest.approx(small.air_nm, rel=1e-12)
    # Four times the area of the end, four times the pressure: 12 dB more in the air, the teeth the same.
    thick = bone_figures(bone.Rod(diameter_mm=8.0), "air")
    thin = bone_figures(bone.Rod(diameter_mm=4.0), "air")
    assert thick.spl_db - thin.spl_db == pytest.approx(20 * math.log10(4), abs=1e-9)
    assert thick.teeth_db == thin.teeth_db


def test_the_bounds_and_refusals():
    with pytest.raises(ValueError, match="250 to 4000 Hz"):
        bone.Rod(frequency_hz=100.0)
    with pytest.raises(ValueError, match="moves"):
        bone.Rod(amplitude_nm=0.0)
    with pytest.raises(ValueError, match="across"):
        bone.Rod(diameter_mm=20.0)
    with pytest.raises(ValueError, match="from the rod"):
        bone.Rod(distance_m=math.nan)
    with pytest.raises(ValueError, match="a path is one of"):
        bone.figures(PAGE, "elbow")  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="tables are read"):
        bone.retfl_db(5000.0)
    with pytest.raises(ValueError, match="more than naught"):
        bone.transmission(0.0, 1.0)
    # The thickest rod at the highest tone is still a small source.
    assert bone.wavenumber_ka(bone.Rod(frequency_hz=4000.0, diameter_mm=12.0)) < 0.5


def test_the_six_checks_hold():
    found = results("bone")
    assert [r.key for r in found] == ["air_heard", "teeth_heard", "occlusion", "power", "air_water", "steel_air"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, True, False, False, False]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("bone")}
    assert f"{found['air_heard'].expected:.1f}" == "58.8"
    assert f"{20e-6 * 10 ** (2.4 / 20) * 1e6:.1f}" == "26.4"
    u = 4 * math.pi * 0.3 * 20e-6 * 10 ** (2.4 / 20) / (2 * math.pi * 1000 * 1.2041)
    assert f"{u * 1e8:.2f}" == "1.31" and f"{u / (math.pi * 0.004**2) * 1000:.3f}" == "0.261"
    assert f"{found['teeth_heard'].expected:.4f}" == "0.0883"
    assert f"{1e-6 * 10 ** (42.5 / 20) * 1e6:.0f}" == "133"
    assert f"{1e-6 * 10 ** (42.5 / 20) / 340 * 1e6:.3f}" == "0.392"
    assert f"{found['occlusion'].expected:.2f}" == "19.63" and f"{22.4 / 3:.2f}" == "7.47"
    assert f"{found['power'].expected * 1e13:.2f}" == "3.43"
    assert f"{found['power'].measured * 1e13:.2f}" == "3.44"
    assert f"{100 * found['power'].deviation:.2f}" == "0.12"
    assert f"{(2 * math.pi * 500 / 343.21 * 0.004) ** 2 + 1:.4f}" == "1.0013"
    assert f"{bone.wavenumber_ka(PAGE):.4f}" == "0.0366"
    assert f"{1.2041 * 343.21:.2f}" == "413.26"
    q = math.pi * 0.004**2 * 2 * math.pi * 500 * 100e-9 / math.sqrt(2)
    assert f"{q * 1e8:.2f}" == "1.12"
    assert f"{found['air_water'].expected:.6f}" == "0.001116"
    assert f"{found['steel_air'].expected * 1e5:.2f}" == "3.58"
    for r in found.values():
        assert r.setting["diameter_mm"] == 8.0 and r.setting["distance_m"] == 0.3
    assert found["air_heard"].setting["frequency_hz"] == 1000.0 and found["air_heard"].setting["path"] == "air"
    assert found["teeth_heard"].setting["path"] == "teeth" and found["occlusion"].setting["path"] == "plugged"
