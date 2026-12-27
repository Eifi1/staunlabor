"""The voice between the speakers (``stereo_panning.py``): every figure the page ``stereo`` states."""

from __future__ import annotations

import cmath
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks.stereo import CASES
from staunlabor.domain.experiments import stereo_panning as engine
from staunlabor.domain.experiments.stereo_panning import Stereo, ears, figures

PAGE = Stereo()
#: Sengpiel's 25 listeners, 1992: speech and a string quartet; percent, dB, ms.
SENGPIEL = ((25, 3.0, 0.23), (50, 6.5, 0.48), (75, 11.0, 0.81), (100, 18.0, 1.5))


def test_two_equal_loudspeakers_put_the_voice_in_the_middle():
    f = figures(PAGE)
    assert (f.shift, f.place_cm, f.level_db, f.lead_ms) == (0, 0, 0, 0)
    assert f.left_m == pytest.approx(2.5) and f.right_m == pytest.approx(2.5)
    assert not f.first
    # No negative naught reaches the page.
    assert math.copysign(1, f.balance_db or 0.0) == 1 and math.copysign(1, f.even_ms) == 1


def test_the_loudspeakers_stand_30_degrees_off_the_middle_seat():
    deep = math.sqrt(2.5**2 - 1.25**2)
    assert f"{deep:.2f}" == "2.17"
    assert math.degrees(math.atan(1.25 / deep)) == pytest.approx(engine.SPEAKER_DEG)


def test_six_decibels_move_it_45_percent_and_half_a_millisecond_65():
    louder = figures(replace(PAGE, level_db=6.0))
    assert louder.shift == pytest.approx(45) and f"{louder.place_cm:.0f}" == "56"
    assert figures(replace(PAGE, lead_ms=0.5)).shift == pytest.approx(65)
    assert figures(replace(PAGE, level_db=10.0)).shift == pytest.approx(engine.STRAIGHT_PERCENT)
    # A loudspeaker's own place on the straight lines: past the slider's 10 dB, and before 1 ms.
    assert f"{100 / engine.PER_DB:.1f}" == "13.3" and f"{100 / engine.PER_MS:.2f}" == "0.77"
    assert f"{75 / engine.PER_MS:.2f}" == "0.58"


def test_the_lines_beside_sengpiels_listeners():
    by_level = [engine.PER_DB * db for _, db, _ in SENGPIEL]
    by_time = [engine.PER_MS * ms for _, _, ms in SENGPIEL]
    assert [f"{v:.0f}" for v in by_level[:3]] == ["22", "49", "82"]
    assert [f"{v:.0f}" for v in by_time[:3]] == ["30", "62", "105"]
    # Who listened, when, and to what.
    said = next(c for c in CASES if c.key == "level").sources[0].quote
    assert all(words in said for words in ("1992", "25 Testpersonen", "Sprache", "Streichquartett", "18 dB"))


def test_by_sengpiels_listeners_the_voice_is_wholly_in_the_nearer_one_only_half_a_metre_out():
    # 1.5 ms for the whole way, where the page's line needs 0.77: by the time alone, 52 cm and not 25.
    whole_ms = SENGPIEL[-1][2]
    assert whole_ms == 1.5
    seats = [cm / 10 for cm in range(1001)]
    seat = next(cm for cm in seats if figures(replace(PAGE, seat_cm=cm)).lead_ms >= whole_ms)
    assert f"{seat:.0f}" == "52" and f"{figures(PAGE).edge_cm:.0f}" == "25"


def test_sound_goes_34_centimetres_in_a_millisecond_and_twice_the_wave_is_6_decibels():
    assert f"{100 * engine.SOUND_M_S / 1000:.0f}" == "34"
    assert f"{20 * math.log10(2):.0f}" == "6"


def test_ten_centimetres_beside_the_middle_take_the_voice_40_percent_along():
    f = figures(replace(PAGE, seat_cm=10.0))
    assert f"{f.shift:.0f}" == "40" and f"{f.place_cm:.0f}" == "51"
    assert f"{f.lead_ms:.2f}" == "0.29" and f"{f.level_db:.2f}" == "0.35"
    assert f"{f.by_time:.0f}" == "38" and f"{f.by_level:.0f}" == "3"
    assert f"{100 * (f.left_m - f.right_m):.0f}" == "10"


def test_a_quarter_of_a_metre_beside_the_middle_it_sits_in_the_nearer_loudspeaker():
    edge = figures(PAGE).edge_cm
    assert f"{edge:.0f}" == "25"
    assert figures(replace(PAGE, seat_cm=edge + 0.01)).shift == 100
    assert figures(replace(PAGE, seat_cm=edge - 0.01)).shift < 100
    # Hardly a matter of how far the loudspeakers stand apart, as long as the seat goes with them.
    assert [f"{figures(Stereo(base_m=b)).edge_cm:.0f}" for b in (1.0, 2.5, 4.0)] == ["23", "25", "25"]
    # And from 35 cm on the lead is longer than 1 ms.
    assert not figures(replace(PAGE, seat_cm=34.0)).first and figures(replace(PAGE, seat_cm=35.0)).first


def test_the_balance_brings_it_back_from_near_the_middle_only():
    f = figures(replace(PAGE, seat_cm=10.0))
    assert f.balance_db is not None and f"{f.balance_db:.1f}" == "-5.4"
    back = figures(replace(PAGE, seat_cm=10.0, level_db=f.balance_db))
    assert back.shift == pytest.approx(0, abs=1e-9)
    assert figures(replace(PAGE, seat_cm=18.0)).balance_db is not None
    assert figures(replace(PAGE, seat_cm=19.0)).balance_db is None
    # Past 1 ms no level helps, not even the slider's end.
    far = replace(PAGE, seat_cm=50.0)
    assert f"{figures(far).lead_ms:.2f}" == "1.44" and figures(far).balance_db is None
    assert figures(replace(far, level_db=-10.0)).shift == 100


def test_holding_the_nearer_one_back_brings_it_back_from_every_seat():
    for base in (1.0, 2.5, 4.0):
        for seat in (-100.0, -10.0, 50.0, 100.0):
            here = Stereo(base_m=base, seat_cm=seat)
            f = figures(here)
            even = figures(replace(here, level_db=f.even_db, lead_ms=f.even_ms))
            assert abs(even.shift) < 1e-9 and abs(even.lead_ms) < 1e-12
    f = figures(replace(PAGE, seat_cm=50.0))
    assert f"{f.even_ms:.2f}" == "-1.44" and f"{f.even_db:.1f}" == "-1.7"


def test_left_is_right_mirrored():
    for s in (Stereo(seat_cm=12.0, level_db=-3.0, lead_ms=0.1), Stereo(seat_cm=-80.0, level_db=9.0, lead_ms=-1.0)):
        f = figures(s)
        g = figures(replace(s, seat_cm=-s.seat_cm, level_db=-s.level_db, lead_ms=-s.lead_ms))
        assert g.shift == pytest.approx(-f.shift) and g.lead_ms == pytest.approx(-f.lead_ms)


def test_the_later_loudspeaker_is_never_15_decibels_louder():
    # From there on the first sound no longer wins, and the page's rule would be wrong.
    ends = [b / 10 for b in range(10, 41)]
    most = max(figures(Stereo(base_m=b, seat_cm=100.0, level_db=10.0)).level_db for b in ends)
    assert f"{most:.1f}" == "14.8"


def test_the_tangent_law_moves_it_less_than_the_listeners_said():
    assert f"{engine.tangent_percent(6.5):.0f}" == "36"
    assert f"{engine.tangent_percent(6.0):.0f}" == "33"
    assert f"{engine.tangent_percent(10.0):.0f}" == "52"
    assert f"{engine.tangent_percent(18.0):.0f}" == "78"


def test_two_waves_at_each_ear_add_to_one_that_leans_to_the_stronger():
    db = 10.0
    e = ears(db)
    assert f"{e.apart_us:.0f}" == "255" and f"{e.late_us:.0f}" == "134" and f"{e.angle_deg:.0f}" == "15"
    # The same by adding the arrows of both loudspeakers at both ears.
    weak, turn = 10 ** (-db / 20), 2 * math.pi * engine.TONE_HZ * e.apart_us / 2e6
    right = cmath.exp(1j * turn) + weak * cmath.exp(-1j * turn)
    left = cmath.exp(-1j * turn) + weak * cmath.exp(1j * turn)
    assert abs(right) == pytest.approx(abs(left))
    assert 1e6 * cmath.phase(right / left) / (2 * math.pi * engine.TONE_HZ) == pytest.approx(e.late_us)
    assert f"{weak:.2f}" == "0.32"
    assert ears(0.0).late_us == 0 and ears(-db).late_us == pytest.approx(-e.late_us)
    # The sine law of low tones: sin φ = sin 30° · (g_R − g_L)/(g_R + g_L), to a hundredth of the angle's sine.
    law = 0.5 * engine.tangent_percent(db) / 100
    assert math.sin(math.radians(e.angle_deg)) == pytest.approx(law, rel=0.02)


def test_the_engine_refuses_what_no_room_here_has():
    for name, values, words in (
        ("base_m", (0.9, 4.1, math.nan), "stand 1 to 4 m apart"),
        ("seat_cm", (-101.0, 101.0), "up to 100 cm off"),
        ("level_db", (-10.1, 11.0), "up to 10 dB louder"),
        ("lead_ms", (-3.1, 4.0), "up to 3 ms earlier"),
    ):
        for value in values:
            with pytest.raises(ValueError, match=words):
                replace(PAGE, **{name: value})
    # What brings the voice back always lies on the sliders.
    f = figures(Stereo(base_m=4.0, seat_cm=100.0))
    assert abs(f.even_ms) < engine.LEAD_MOST and f"{abs(f.even_ms):.1f}" == "2.8"


def test_the_six_checks_hold_and_have_the_figures_their_words_state():
    found = {r.key: r for r in results("stereo")}
    assert list(found) == ["both", "level", "time", "twice", "worth", "beside"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [key for key, r in found.items() if r.derived] == ["beside"]
    assert found["both"].measured == pytest.approx(70)
    assert found["level"].measured == 48.75
    assert f"{found['time'].measured:.1f}" == "62.4"
    assert f"{found['twice'].measured:.1f}" == "33.3" and f"{20 * math.log10(2):.2f}" == "6.02"
    assert f"{found['worth'].measured:.4f}" == "0.0577"
    assert f"{found['beside'].expected:.4f}" == "0.2914"
    assert f"{math.hypot(1.35, 2.165):.3f}" == "2.551" and f"{math.hypot(1.15, 2.165):.3f}" == "2.451"
