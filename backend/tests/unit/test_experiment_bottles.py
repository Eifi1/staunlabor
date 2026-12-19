"""The bottle organ's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the wine
bottle's 750 cm³ in a body 7 cm across and 19.5 cm tall, its neck 18.5 mm
across and 9 cm long, 10.4 cm with its end corrections of 1.39 cm; the speed
of sound 343.2 m/s at 20 °C; empty 100.8 Hz, G2 and 49 cents, the formula 0.6 %
above; the formula's octave at three quarters full, 562.5 mL, where the page's
tone is 198.0 Hz, 32 cents short of it, and the page's octave at 75.9 %, 570 mL;
the scale's eight levels both ways; the formula 5 % high from 87.7 % full, where
the neck is a twelfth of the wavelength (x = 0.52), 12 % high at 95 %; full to
the neck the closed pipe's 826 Hz; the bottle of tea's 217.2 Hz against the
formula's 222.2 Hz, its octave at 78.6 %, the formula failing from 53.8 %; the
2-litre bottle's 110.6 Hz against Irvine's blown 106 Hz, its octave at 75.2 %;
the neck's wave against its series and the closed pipe; the refusals; and the
checks' figures held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import bottles_figures, helmholtz

pytestmark = pytest.mark.unit

WINE = helmholtz.bottle("wine")
TEA = helmholtz.bottle("tea")
SODA = helmholtz.bottle("soda")
NOTES = ("C", "Cis", "D", "Dis", "E", "F", "Fis", "G", "Gis", "A", "Ais", "H")


def _x_tan_x(x: float) -> float:
    return x * math.tan(x)


def test_the_page_s_wine_bottle_holds_750_cm3_in_a_body_7_cm_across_its_neck_10_4_cm_with_its_ends():
    assert helmholtz.Bottle() == WINE and helmholtz.START_BOTTLE == "wine" and helmholtz.START_AIR_C == 20.0
    f = bottles_figures(WINE, 0.0)
    assert WINE.volume_m3 == 750e-6 and WINE.body_d_m == 0.07 and WINE.neck_d_m == 0.0185 and WINE.neck_l_m == 0.09
    assert f"{f.body_h_m * 100:.1f}" == "19.5"
    assert f"{f.end_m * 100:.2f}" == "1.39" and f"{f.effective_m * 100:.1f}" == "10.4"
    assert f.end_m == pytest.approx(1.5 * 0.0185 / 2, rel=1e-15)
    assert f"{f.sound_m_s:.1f}" == "343.2"
    assert f"{f.neck_area_m2 * 1e4:.2f}" == "2.69"
    assert helmholtz.bottle("tea") == helmholtz.Bottle(0.065, 435e-6, 0.029, 0.07)
    assert (
        SODA.volume_m3 == 2e-3 and SODA.neck_d_m == pytest.approx(0.022225) and SODA.neck_l_m == pytest.approx(0.03048)
    )


def test_empty_it_sounds_100_8_hz_g2_and_49_cents_the_formula_0_6_percent_above():
    f = bottles_figures(WINE, 0.0)
    assert f"{f.tone_hz:.1f}" == "100.8" and f"{f.formula_hz:.1f}" == "101.5"
    assert f"{100 * f.excess:.1f}" == "0.6"
    n = helmholtz.note(f.tone_hz)
    assert (NOTES[n.key], n.octave, f"{n.cents:.0f}") == ("G", 2, "49")
    assert f.empty_hz == f.tone_hz and f.cents_over_empty == 0.0
    assert f"{f.wavelength_m:.1f}" == "3.4"


def test_the_formula_is_helmholtz_s_mass_on_its_spring():
    """``ω² = K/m``, ``K = ρc²A²/V``, ``m = ρAL′``: ``ρ`` cancels."""
    for b, share in ((WINE, 0.0), (TEA, 0.5), (SODA, 0.9)):
        rho = 1.2
        air = helmholtz.air_m3(b, share)
        area, length = helmholtz.neck_area_m2(b), helmholtz.effective_m(b)
        c = helmholtz.sound_m_s(b.air_c)
        spring, mass = rho * c * c * area * area / air, rho * area * length
        assert helmholtz.formula_hz(b, share) == pytest.approx(math.sqrt(spring / mass) / (2 * math.pi), rel=1e-14)


def test_a_quarter_of_the_air_doubles_the_formula_s_tone_three_quarters_full_562_5_ml():
    f, g = bottles_figures(WINE, 0.0), bottles_figures(WINE, 0.75)
    assert g.formula_hz / f.formula_hz == pytest.approx(2.0, rel=1e-14)
    assert f"{g.water_m3 * 1e6:.1f}" == "562.5" and g.formula_octave_share == 0.75
    assert [f"{100 * helmholtz.formula_share(s):.1f}" for s in helmholtz.SCALE] == [
        "0.0",
        "20.6",
        "37.0",
        "43.9",
        "55.5",
        "64.6",
        "71.9",
        "75.0",
    ]
    # The same levels for every bottle, in any air.
    for b in (TEA, SODA, helmholtz.bottle("wine", air_c=-10.0)):
        for s in helmholtz.SCALE:
            share = helmholtz.formula_share(s)
            ratio = helmholtz.formula_hz(b, share) / helmholtz.formula_hz(b, 0.0)
            assert ratio == pytest.approx(2 ** (s / 12), rel=1e-13)


def test_three_quarters_full_the_page_s_tone_is_198_0_hz_32_cents_short_its_octave_at_75_9_percent():
    g = bottles_figures(WINE, 0.75)
    assert f"{g.tone_hz:.1f}" == "198.0" and f"{g.formula_hz:.1f}" == "202.9"
    assert f"{1200 - g.cents_over_empty:.0f}" == "32"
    assert f"{100 * g.octave_share:.1f}" == "75.9"
    assert f"{g.octave_share * WINE.volume_m3 * 1e6:.0f}" == "570"
    at = bottles_figures(WINE, g.octave_share)
    assert at.tone_hz == pytest.approx(2 * at.empty_hz, rel=1e-13)


def test_the_page_s_scale_and_the_formula_s_for_the_wine_bottle():
    shares = helmholtz.scale_shares(WINE)
    assert [f"{100 * s:.1f}" for s in shares] == ["0.0", "20.9", "37.5", "44.4", "56.1", "65.5", "72.8", "75.9"]
    empty = helmholtz.tone_hz(WINE, 0.0)
    for share, step in zip(shares, helmholtz.SCALE, strict=True):
        assert helmholtz.tone_hz(WINE, share) == pytest.approx(empty * 2 ** (step / 12), rel=1e-13)
        assert share >= helmholtz.formula_share(step)


def test_the_neck_s_wave_is_the_formula_while_short_its_series_and_a_closed_pipe_full():
    # x·tan x = q at every level, x = k·L′.
    for share in (0.0, 0.3, 0.75, 0.95, 0.999):
        f = bottles_figures(WINE, share)
        q = f.neck_area_m2 * f.effective_m / f.air_m3
        assert _x_tan_x(f.x) == pytest.approx(q, rel=1e-12)
        assert f.x == pytest.approx(2 * math.pi * f.tone_hz * f.effective_m / f.sound_m_s, rel=1e-14)
        # The series: the formula over √(1 + q/3), to q²/45 of x².
        assert f.tone_hz == pytest.approx(f.formula_hz / math.sqrt(1 + q / 3), rel=q * q / 40 + 1e-15)
        assert f.tone_hz < f.formula_hz
    # Full to the neck: the formula has no tone, the neck is a pipe closed by the water.
    full = bottles_figures(WINE, 1.0)
    assert full.formula_hz is None and full.excess is None and full.air_m3 == 0.0
    assert full.x == math.pi / 2 and f"{full.tone_hz:.0f}" == "826"
    assert full.tone_hz == pytest.approx(343.21462268256795 / (4 * 0.103875), rel=1e-14)
    assert helmholtz.neck_x(0.0) == 0.0 and helmholtz.neck_x(math.inf) == math.pi / 2


def test_the_formula_is_5_percent_high_from_87_7_percent_full_where_the_neck_is_a_twelfth_of_the_wave():
    x = helmholtz.fails_x()
    assert math.sqrt(math.tan(x) / x) == pytest.approx(1.05, rel=1e-14)
    assert f"{x:.2f}" == "0.52" and f"{2 * math.pi / x:.0f}" == "12"
    f = bottles_figures(WINE, 0.0)
    assert f"{100 * f.fails_share:.1f}" == "87.7"
    at = bottles_figures(WINE, f.fails_share)
    assert at.excess == pytest.approx(0.05, rel=1e-9)
    assert f"{100 * bottles_figures(WINE, 0.95).excess:.0f}" == "12"
    # Below it the formula holds to 5 %.
    assert bottles_figures(WINE, 0.87).excess < 0.05 < bottles_figures(WINE, 0.88).excess


def test_the_bottle_of_tea_sounds_217_2_hz_the_formula_2_3_percent_above_its_octave_at_78_6_percent():
    f = bottles_figures(TEA, 0.0)
    assert f"{f.tone_hz:.1f}" == "217.2" and f"{f.formula_hz:.1f}" == "222.2"
    assert f"{100 * f.excess:.1f}" == "2.3"
    assert f"{100 * f.octave_share:.1f}" == "78.6" and f"{100 * f.fails_share:.1f}" == "53.8"
    assert f"{f.body_h_m * 100:.1f}" == "13.1"
    # Its neck's air is 60.6 cm³, the wine bottle's 27.9 cm³.
    assert f"{f.neck_area_m2 * f.effective_m * 1e6:.1f}" == "60.6"
    w = bottles_figures(WINE, 0.0)
    assert f"{w.neck_area_m2 * w.effective_m * 1e6:.1f}" == "27.9"


def test_the_2_litre_bottle_sounds_110_6_hz_4_4_percent_over_irvine_s_106_its_octave_at_75_2_percent():
    f = bottles_figures(SODA, 0.0)
    assert f"{f.tone_hz:.1f}" == "110.6" and f"{f.formula_hz:.1f}" == "110.8"
    assert f"{100 * (f.tone_hz / 106 - 1):.1f}" == "4.4"
    assert f"{100 * f.octave_share:.1f}" == "75.2"
    # His own formula, 13,500 in/s, the opening's 0.60 in² and Le = 1.86 in: 110 Hz.
    his = 13_500 / (2 * math.pi) * math.sqrt(0.60 / (122.1 * 1.86))
    assert f"{his:.0f}" == "110"


def test_the_speed_of_sound_and_the_tone_rise_with_the_air_s_warmth():
    assert helmholtz.sound_m_s(0.0) == 331.3
    assert f"{helmholtz.sound_m_s(22.3):.1f}" == "344.6"
    cold, warm = helmholtz.bottle("wine", 0.0), helmholtz.bottle("wine", 40.0)
    assert helmholtz.tone_hz(cold, 0.0) < helmholtz.tone_hz(WINE, 0.0) < helmholtz.tone_hz(warm, 0.0)
    # The levels for the scale do not change with the air: x and q are the air's shape only.
    for a, b in zip(helmholtz.scale_shares(cold), helmholtz.scale_shares(warm), strict=True):
        assert a == pytest.approx(b, abs=1e-12)


def test_a_share_for_a_tone_and_the_notes():
    assert helmholtz.share_for_hz(WINE, helmholtz.tone_hz(WINE, 0.0)) == 0.0
    assert helmholtz.share_for_hz(WINE, 50.0) is None
    assert helmholtz.share_for_hz(WINE, 900.0) is None
    assert helmholtz.share_for_hz(WINE, helmholtz.neck_hz(WINE)) == pytest.approx(1.0)
    assert helmholtz.note(440.0) == helmholtz.Note(key=9, octave=4, cents=0.0)
    assert helmholtz.note(261.6255653005986).key == 0
    assert helmholtz.cents(100.0, 200.0) == pytest.approx(1200.0)
    # A bottle whose octave lies past its neck's pipe: none.
    stubby = helmholtz.Bottle(body_d_m=0.03, volume_m3=20e-6, neck_d_m=0.029, neck_l_m=0.3)
    assert bottles_figures(stubby, 0.0).octave_share is None
    assert helmholtz.scale_shares(stubby)[-1] is None


def test_the_melodies_keep_to_the_eight_bottles():
    assert set(helmholtz.MELODIES) == {"scale", "twinkle", "joy"} and helmholtz.START_MELODY == "scale"
    for tune in helmholtz.MELODIES.values():
        assert all(0 <= step < len(helmholtz.SCALE) and beats > 0 for step, beats in tune)
    assert [s for s, _ in helmholtz.MELODIES["scale"]] == list(range(8))
    assert sum(b for _, b in helmholtz.MELODIES["joy"]) == 16.0
    assert sum(b for _, b in helmholtz.MELODIES["twinkle"]) == 16.0
    assert helmholtz.BEAT_S == 0.4


def test_the_engine_refuses_what_no_bottle_can_be():
    with pytest.raises(ValueError, match="2 to 30 cm across"):
        helmholtz.Bottle(body_d_m=0.01)
    with pytest.raises(ValueError, match="20 mL to 10 L"):
        helmholtz.Bottle(volume_m3=math.nan)
    with pytest.raises(ValueError, match="narrower than the body"):
        helmholtz.Bottle(body_d_m=0.03, neck_d_m=0.03)
    with pytest.raises(ValueError, match="naught to 30 cm long"):
        helmholtz.Bottle(neck_l_m=-0.01)
    with pytest.raises(ValueError, match="−30 to 60 °C"):
        helmholtz.Bottle(air_c=70.0)
    with pytest.raises(ValueError, match="naught to all of the body"):
        helmholtz.tone_hz(WINE, 1.01)
    with pytest.raises(ValueError, match="no air left"):
        helmholtz.formula_hz(WINE, 1.0)
    with pytest.raises(ValueError, match="no bottle"):
        helmholtz.bottle("barrel")
    with pytest.raises(ValueError, match="q is naught or more"):
        helmholtz.neck_x(-1.0)
    with pytest.raises(ValueError, match="above nothing"):
        helmholtz.share_for_hz(WINE, 0.0)
    with pytest.raises(ValueError, match="above nothing"):
        helmholtz.note(-1.0)
    with pytest.raises(ValueError, match="between two tones"):
        helmholtz.cents(0.0, 1.0)
    with pytest.raises(ValueError, match="naught to two octaves"):
        helmholtz.formula_share(25)


def test_the_six_checks_hold():
    found = results("bottles")
    assert [r.key for r in found] == ["inta", "tea", "sprite", "octave", "end", "series"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, False, True, False, True]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("bottles")}
    assert f"{found['inta'].expected:.2f}" == "89.82" and f"{found['inta'].measured:.2f}" == "90.14"
    assert f"{found['inta'].deviation:.3f}" == "0.004" and found["inta"].tolerance == 0.01
    inta = helmholtz.Bottle(0.177, 0.00292, 2 * math.sqrt(0.00083 / math.pi), 0.08)
    assert f"{helmholtz.effective_m(inta) * 1000:.1f}" == "104.4"
    assert f"{2 * (0.00292 * 3 / (4 * math.pi)) ** (1 / 3) * 100:.1f}" == "17.7"
    assert f"{found['tea'].expected:.1f}" == "223.4" and f"{found['tea'].measured:.1f}" == "223.1"
    assert f"{100 * found['tea'].tolerance:.2f}" == "1.45" and f"{100 * found['tea'].deviation:.2f}" == "0.13"
    assert f"{math.pi * 0.0145**2 * 1e4:.2f}" == "6.61" and f"{(0.07 + 1.5 * 0.0145) * 1000:.2f}" == "91.75"
    assert found["sprite"].expected == 106.0 and f"{found['sprite'].measured:.1f}" == "110.6"
    assert f"{0.875 * 25.4:.1f}" == "22.2" and f"{1.2 * 25.4:.1f}" == "30.5"
    assert f"{inta.neck_d_m * 100:.2f}" == "3.25" and f"{inta.neck_d_m**2 * math.pi / 4 * 1e4:.1f}" == "8.3"
    assert f"{100 * found['sprite'].deviation:.1f}" == "4.4" and found["sprite"].tolerance == 0.129
    assert found["octave"].expected == 2.0 and found["octave"].deviation <= 1e-15
    assert f"{found['end'].expected:.4f}" == "1.4333" and found["end"].measured == pytest.approx(1.5)
    assert f"{100 * found['end'].tolerance:.1f}" == "11.6" and f"{100 * found['end'].deviation:.1f}" == "4.7"
    r = 0.0185 / 2
    q = math.pi * r * r * (0.09 + 1.5 * r) / (750e-6 / 4)
    assert f"{q:.3f}" == "0.149" and f"{math.sqrt(1 + q / 3):.4f}" == "1.0245"
    # By hand, with the source's 331.32 m/s at 0 °C: 202.94 Hz (the page's 331.3 gives 202.93 Hz).
    c = 331.32 * math.sqrt(1 + 20 / 273.15)
    by_hand = c / (2 * math.pi) * math.sqrt(math.pi * r * r / (750e-6 / 4 * (0.09 + 1.5 * r)))
    assert f"{by_hand:.2f}" == "202.94" and f"{helmholtz.formula_hz(WINE, 0.75):.2f}" == "202.93"
    assert f"{found['series'].expected:.2f}" == "198.09" and f"{found['series'].measured:.2f}" == "198.03"
    assert f"{found['series'].deviation:.1e}" == "2.9e-04" and f"{q * q / 90:.1e}" == "2.5e-04"
    assert {r.setting["slot"] for r in found.values()} == {1.0, 8.0}
