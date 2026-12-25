"""The engine of the microphone against the physics its page states.

Every figure in the page's sentences is asserted here: half an atom's width at the level of a conversation, two thousand times
less than one at 0 dB, the volts at 140 dB; the maker's 10 kHz, 1 and 50 mV/Pa against the model's; the tighter skin; the tone
below which the charge flows off; the hiss; the electrons on the plates; the field in the gap; what the charge's pull, left
out, would do. The skin's motion against small steps of time, the refusals, and the checks with what their sources say.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import microphone as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import condenser_microphone as engine
from staunlabor.domain.experiments import microphone_figures as figures

pytestmark = pytest.mark.unit

PAGE = engine.Setup()
TIGHT = replace(PAGE, tension_n_m=3160.0)
VACUUM = 8.8541878128e-12
#: The maker's word for the type 4134, mV/Pa: Aalborg University's acoustics laboratory lists 12.5.
TYPE_4134_MV_PA = 12.5
#: The handbook's range of a skin's thickness, µm, and the thickness of the 4134's in COMSOL's model.
SKINS_UM = (1.5, 8.0)
SKIN_4134_UM = 5.0
#: A conversation a metre away, dB (Wikipedia, "Sound pressure": 40 to 60).
TALK_DB = (40.0, 60.0)
#: The field from which air breaks down is exceeded "by a factor of 3 to 4" (the handbook, § 2.3).
BREAKDOWN_KV_MM = (10 / 4, 10 / 3)


def test_the_page_starts_with_the_handbook_s_microphone_and_a_conversation():
    assert (PAGE.level_db, PAGE.tone_hz) == (60.0, 1000.0)
    assert (PAGE.gap_um, PAGE.volts, PAGE.resistor_gohm) == (20.0, 200.0, 10.0)
    # The loud end of a conversation, as the page says; at the quiet end the skin moves a tenth as far.
    assert PAGE.level_db == TALK_DB[1]
    quiet = figures(replace(PAGE, level_db=TALK_DB[0]))
    assert quiet.travel_nm == pytest.approx(figures(PAGE).travel_nm / 10)
    # Table 2.2: C_d = 0.314e-12, the compliance of a skin under 513 N/m.
    assert math.pi * engine.RADIUS_M**4 / (8 * PAGE.tension_n_m) == pytest.approx(0.314e-12, rel=5e-4)
    assert 2 * engine.RADIUS_M == 0.009
    assert SKINS_UM[0] < SKIN_4134_UM < SKINS_UM[1]


def test_at_the_level_of_a_conversation_the_skin_moves_by_half_an_atom_s_width():
    f = figures(PAGE)
    assert f"{f.travel_nm:.2f}" == "0.13" and f"{f.atoms:.1f}" == "0.5"
    assert f"{engine.ATOM_NM:.2f}" == "0.25"
    assert f"{f.output_mv:.1f}" == "0.9"
    assert f.pressure_pa == pytest.approx(0.02)


def test_at_naught_decibels_it_is_two_thousand_times_less_than_an_atom_and_at_140_a_micrometre():
    quiet, loud = figures(replace(PAGE, level_db=0.0)), figures(replace(PAGE, level_db=140.0))
    assert round(1 / quiet.atoms, -2) == 2000
    assert f"{loud.travel_nm / 1000:.1f}" == "1.3" and f"{loud.output_mv / 1000:.1f}" == "8.9"
    # From end to end ten million times, and still only a sixteenth of the gap.
    assert loud.travel_nm / quiet.travel_nm == pytest.approx(1e7)
    assert round(PAGE.gap_um * 1000 / loud.travel_nm) == 16


def test_the_middle_of_the_skin_goes_twice_as_far_as_the_mean():
    # Under an even push p the skin's bulge solves T·∇²w = −p: w = p·(a² − r²)/(4·T); its mean over the rings is p·a²/(8·T).
    rings = [(i + 0.5) / 1000 for i in range(1000)]
    mean = sum((1 - r**2) * 2 * r for r in rings) / 1000
    assert 1 / mean == pytest.approx(2, rel=1e-5)


def test_one_pascal_is_94_decibels():
    assert figures(replace(PAGE, level_db=94.0)).pressure_pa == pytest.approx(1, rel=0.003)


def test_the_voltage_follows_the_travel_10_volts_for_each_micrometre():
    for setup in (replace(PAGE, level_db=140.0), replace(PAGE, gap_um=15.0), replace(TIGHT, volts=80.0)):
        f = figures(setup)
        expected = setup.volts * f.travel_nm / (setup.gap_um * 1000) / math.sqrt(2) * f.kept * 1000
        assert f.output_mv == pytest.approx(expected)
    assert PAGE.volts / PAGE.gap_um == 10.0


def test_a_held_charge_makes_the_voltage_go_with_the_distance():
    # Q = C·E and C = ε·A/D: at the same charge E/D stays.
    charge = figures(PAGE).charge_nc * 1e-9
    area = engine.CAPACITANCE_F * 20e-6 / VACUUM
    for travel in (-3e-6, 0.0, 5e-6):
        gap = 20e-6 + travel
        assert charge * gap / (VACUUM * area) == pytest.approx(200 * gap / 20e-6)


def test_the_model_has_the_maker_s_resonance_and_quality_and_a_little_less_voltage():
    f = figures(PAGE)
    assert round(f.resonance_hz / 1000) == 10 and f"{f.quality:.1f}" == "1.0"
    assert f"{f.sensitivity_mv_pa:.0f}" == "44"
    # The handbook: the shut-up air makes 10 % of the total stiffness.
    skin = math.pi * engine.RADIUS_M**4 / (8 * PAGE.tension_n_m)
    assert skin / (skin + engine.CAVITY_M5_N) == pytest.approx(0.10, abs=0.002)


def test_a_skin_six_times_as_tight_hears_higher_and_gives_less():
    f, g = figures(PAGE), figures(TIGHT)
    assert round(TIGHT.tension_n_m / PAGE.tension_n_m) == 6
    assert f"{g.resonance_hz / 1000:.0f}" == "24" and f"{g.sensitivity_mv_pa:.1f}" == "7.9"
    assert g.sensitivity_mv_pa < TYPE_4134_MV_PA
    assert f"{f.sensitivity_mv_pa / g.sensitivity_mv_pa:.1f}" == "5.6"


def test_far_above_the_resonance_the_mass_holds_the_skin_back():
    assert f"{100 * figures(replace(PAGE, tone_hz=20_000.0)).gain:.0f}" == "28"
    far, further = (figures(replace(PAGE, tone_hz=hz)).gain for hz in (50_000.0, 100_000.0))
    assert far / further == pytest.approx(4, rel=0.02)
    assert figures(replace(PAGE, tone_hz=100_000.0)).lag_rad > 0.9 * math.pi


def test_the_charge_flows_off_below_a_tone_set_by_the_resistor():
    assert f"{figures(PAGE).cutoff_hz:.1f}" == "0.9"
    leaking = figures(replace(PAGE, resistor_gohm=0.01, tone_hz=100.0))
    assert round(leaking.cutoff_hz, -1) == 940
    assert f"{100 * leaking.kept:.0f}" == "11"
    # A thousandth of the resistor, a thousand times the tone.
    assert leaking.cutoff_hz == pytest.approx(1000 * figures(PAGE).cutoff_hz)


def test_up_to_the_resonance_the_curve_rises_by_about_15_per_cent_at_most():
    top = max(figures(replace(PAGE, tone_hz=float(hz))).gain for hz in range(10, 10_001, 10))
    # 2/√3 at a quality of exactly 1; the page's is a hair above.
    assert 1.154 < top < 1.16


def test_the_hiss_of_the_air_s_drag_is_about_17_decibels():
    assert f"{figures(PAGE).hiss_db:.0f}" == "17"


def _resistor_uv(gohm: float) -> float:
    """The resistor's own hiss across the capacitance, 20 Hz to 20 kHz, µV: ``4kTR`` behind the low-pass of both, summed."""
    cutoff = figures(replace(PAGE, resistor_gohm=gohm)).cutoff_hz
    band = cutoff * (math.atan(20_000 / cutoff) - math.atan(20 / cutoff))
    return 1e6 * math.sqrt(4 * engine.BOLTZMANN_J_K * engine.ROOM_K * gohm * 1e9 * band)


def test_the_resistor_left_out_hisses_less_than_the_skin_at_10_gohm_and_more_at_1():
    f = figures(PAGE)
    skin_uv = engine.REFERENCE_PA * 10 ** (f.hiss_db / 20) * f.sensitivity_mv_pa * 1000
    assert _resistor_uv(10.0) < skin_uv < _resistor_uv(1.0) < _resistor_uv(0.01)


def test_twenty_billion_electrons_and_a_field_air_would_not_bear_over_a_wide_gap():
    f = figures(PAGE)
    assert f"{f.charge_nc:.1f}" == "3.4"
    assert round(f.charge_nc * 1e-9 / 1.602176634e-19 / 1e9) == 21
    field_kv_mm = PAGE.volts / PAGE.gap_um
    assert field_kv_mm == 10 and field_kv_mm / BREAKDOWN_KV_MM[1] == pytest.approx(3)
    assert field_kv_mm / BREAKDOWN_KV_MM[0] == pytest.approx(4)


def _sag_um(setup: engine.Setup) -> float:
    """How far the charge's pull would bend the skin at rest, on average: the balance found by repetition."""
    give = figures(setup).sensitivity_mv_pa / 1000 / setup.volts * setup.gap_um * 1e-6
    share = engine.CAPACITANCE_F * 20e-6 / VACUUM / (math.pi * engine.RADIUS_M**2)
    sag = 0.0
    for _ in range(5000):
        sag = give * share * VACUUM / 2 * (setup.volts / (setup.gap_um * 1e-6 - sag)) ** 2
    return sag * 1e6


def test_the_pull_left_out_bends_the_skin_by_a_good_micrometre_and_never_onto_the_plate():
    assert f"{_sag_um(PAGE):.1f}" == "1.4"
    slackest = replace(PAGE, tension_n_m=engine.TENSION_N_M[0], gap_um=engine.GAP_UM[0])
    assert _sag_um(slackest) < slackest.gap_um / 3


def test_the_skin_s_motion_is_that_of_a_body_on_a_spring_stepped_in_time():
    """``L·V'' + R_a·V' + V/C = p`` for the volume V, pushed by a sine until it has settled, against gain and lag."""
    for tone in (3000.0, 10_000.0, 25_000.0):
        f = figures(replace(PAGE, tone_hz=tone))
        w0, w = 2 * math.pi * f.resonance_hz, 2 * math.pi * tone
        steps = 2000
        dt = 1 / tone / steps

        def push(t: float, x: float, v: float, w0: float = w0, w: float = w, q: float = f.quality) -> float:
            return w0**2 * (math.sin(w * t) - x) - w0 / q * v

        x = v = 0.0
        cos = sin = 0.0
        settled = 20 * steps
        for i in range(settled + steps):
            t = i * dt
            if i >= settled:
                cos += 2 * x * math.cos(w * t) / steps
                sin += 2 * x * math.sin(w * t) / steps
            half_x, half_v = x + v * dt / 2, v + push(t, x, v) * dt / 2
            x, v = x + half_v * dt, v + push(t + dt / 2, half_x, half_v) * dt
        assert math.hypot(cos, sin) == pytest.approx(f.gain, rel=1e-3)
        assert math.atan2(-cos, sin) == pytest.approx(f.lag_rad, abs=2e-3)


def test_without_voltage_the_skin_moves_and_nothing_comes_out():
    f = figures(replace(PAGE, volts=0.0))
    assert (f.output_mv, f.sensitivity_mv_pa, f.charge_nc) == (0.0, 0.0, 0.0)
    assert f.travel_nm == figures(PAGE).travel_nm


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"level_db": 141.0}, "0 to 140 dB"),
        ({"tone_hz": 5.0}, "between 10 and 100000 Hz"),
        ({"tension_n_m": 400.0}, "500 to 4000 N/m"),
        ({"gap_um": 10.0}, "15 to 30 µm"),
        ({"volts": 201.0}, "0 to 200 V"),
        ({"resistor_gohm": 0.0}, "0.001 to 10 GΩ"),
        ({"level_db": math.nan}, "0 to 140 dB"),
    ],
)
def test_it_refuses_what_is_no_microphone_of_this_kind(change: dict[str, float], says: str):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_every_check_holds_and_quotes_its_source():
    found = {r.key: r for r in results("microphone")}
    assert list(found) == ["resonance", "quality", "sensitivity", "gap", "travel", "hiss"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [key for key, r in found.items() if r.derived] == ["travel", "hiss"]
    # The case's words: 11 % under the maker's.
    assert f"{100 * found['sensitivity'].deviation:.0f}" == "11"
    assert f"{found['travel'].expected:.3f}" == "0.126" and f"{found['hiss'].expected:.1f}" == "16.6"
    assert all(source.quote and source.url.startswith("https://") for case in checks.CASES for source in case.sources)
