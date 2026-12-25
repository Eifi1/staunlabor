"""The record groove's engine against what its page states: the speeds and waves at the rim and at the label, the recording
curve against the NAB's table, two walls that carry two channels, the ball's way against a brute search, the needle that no
longer follows, a side's minutes and metres, the refusals, the checks."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import record_groove as engine
from staunlabor.domain.experiments.record_groove import Tone, figures

pytestmark = pytest.mark.unit

PAGE = Tone()
INNER, OUTER = engine.RADII_MM


def test_the_page_starts_with_a_thousand_hertz_at_the_rim():
    assert Tone(1000.0, 0.0, 146.05, True, "same") == PAGE
    f = figures(PAGE)
    assert f"{f.speed_m_s:.2f} {f.wave_um / 1000:.2f}" == "0.51 0.51"
    assert f"{f.swing_um:.0f} {f.sideways_um:.0f} {f.upright_um:.0f}" == "8 11 0"
    assert f.follows and f.clean and f.kept == pytest.approx(1.0, abs=1e-12)
    # The groove's own numbers: thousandths of an inch, 90 degrees, so half as deep as wide.
    assert pytest.approx(2.2 * 25.4, abs=0.2) == engine.WIDTH_UM and pytest.approx(25.4) == engine.NARROWEST_UM
    assert pytest.approx(0.7 * 25.4, abs=0.3) == engine.TIP_UM
    assert pytest.approx((4.75 * 25.4 / 2, 11.5 * 25.4 / 2)) == (INNER, OUTER)


def test_the_groove_runs_less_than_half_as_fast_at_the_label():
    rim, label = figures(PAGE), figures(replace(PAGE, radius_mm=INNER))
    assert f"{label.speed_m_s:.2f}" == "0.21" and f"{rim.speed_m_s / label.speed_m_s:.1f}" == "2.4"
    # Wikipedia: 510 mm of vinyl a second at the start, 200 to 210 at the end.
    assert rim.speed_m_s == pytest.approx(0.51, abs=0.001) and 0.200 < label.speed_m_s < 0.211
    assert f"{label.wave_um:.0f}" == "211"
    high = replace(PAGE, freq_hz=10000.0)
    assert f"{figures(high).wave_um:.0f} {figures(replace(high, radius_mm=INNER)).wave_um:.0f}" == "51 21"
    # 20 Hz to 20 kHz at the rim: from 25 mm to 25 µm.
    assert figures(replace(PAGE, freq_hz=20.0)).wave_um == pytest.approx(25490, abs=1)
    assert figures(replace(PAGE, freq_hz=20000.0)).wave_um == pytest.approx(25.49, abs=0.001)


@pytest.mark.parametrize(
    ("freq_hz", "table_db"),
    [
        (15000, -17.17), (10000, -13.75), (5000, -8.23), (2000, -2.61), (1000, 0.0), (400, 3.81), (200, 8.22),
        (100, 13.11), (50, 16.96), (30, 18.61),
    ],
)  # fmt: skip
def test_the_recording_curve_is_the_nab_s_table_turned_over(freq_hz: float, table_db: float):
    assert figures(Tone(freq_hz=float(freq_hz))).gain_db == pytest.approx(-table_db, abs=0.03)


def test_the_curve_makes_the_lows_slower_and_the_highs_faster():
    assert f"{engine.gain(50.0):.2f} {1 / engine.gain(50.0):.0f}" == "0.14 7"
    assert f"{engine.gain(10000.0):.1f}" == "4.9"
    # The corners named: 50, 500 and 2122 Hz.
    corners = [1 / (2 * math.pi * t) for t in (engine.SHELF_S, engine.BASS_S, engine.TREBLE_S)]
    assert [f"{c:.0f}" for c in corners] == ["50", "500", "2122"]


def test_a_bass_note_fills_the_side_in_five_minutes_without_the_curve_and_in_nineteen_with_it():
    low = replace(PAGE, freq_hz=50.0)
    on, off = figures(low), figures(replace(low, curve=False))
    assert f"{on.minutes:.0f} {off.minutes:.0f}" == "19 5"
    assert f"{on.swing_um:.0f} {off.swing_um:.0f}" == "23 159"
    assert f"{on.sideways_um:.0f} {off.sideways_um:.0f}" == "32 225"
    assert f"{on.spacing_um:.0f} {off.spacing_um:.0f}" == "134 520"
    # The trick's other rows: 200 Hz and 1000 Hz, where the curve changes nothing.
    middle = replace(PAGE, freq_hz=200.0)
    assert f"{figures(middle).minutes:.0f} {figures(replace(middle, curve=False)).minutes:.0f}" == "23 14"
    assert figures(PAGE).minutes == figures(replace(PAGE, curve=False)).minutes == pytest.approx(27.8, abs=0.01)


def test_a_side_is_some_hundred_metres_of_groove():
    assert f"{figures(PAGE).length_m:.0f}" == "601"
    assert f"{figures(replace(PAGE, freq_hz=50.0)).length_m:.0f}" == "415"
    band = math.pi * (OUTER**2 - INNER**2)
    # Silent turns, and 200 turns an inch, 125 µm apart (Pspatial Audio): 794 m, and 445 m in 21 minutes.
    assert f"{band / engine.SILENT_UM:.0f} {band / 125:.0f}" == "794 445"
    assert f"{(OUTER - INNER) * 1000 / 125 * 1.8 / 60:.0f}" == "21"
    assert pytest.approx(1.8, rel=1e-12) == 1 / engine.TURNS_S
    # Turn by turn: circles from the rim inwards.
    spacing = figures(PAGE).spacing_um / 1000
    turns = int((OUTER - INNER) / spacing)
    assert sum(2 * math.pi * (OUTER - (i + 0.5) * spacing) for i in range(turns)) / 1000 == pytest.approx(601, abs=1)


def test_each_wall_carries_its_own_channel():
    for sides, left in (("same", 1), ("right", 0), ("opposed", -1)):
        f = figures(replace(PAGE, sides=sides))
        # Lateral and upright, turned by 45 degrees, are the two walls again.
        assert f.sideways_um == pytest.approx(f.swing_um * abs(1 + left) / math.sqrt(2), abs=1e-12)
        assert f.upright_um == pytest.approx(f.swing_um * abs(1 - left) / math.sqrt(2), abs=1e-12)
    wide, one = figures(PAGE), figures(replace(PAGE, sides="right"))
    assert figures(replace(PAGE, sides="opposed")).spacing_um == pytest.approx(wide.spacing_um)
    assert one.spacing_um - engine.SILENT_UM == pytest.approx((wide.spacing_um - engine.SILENT_UM) / 2)
    left, right = engine.read_um(500.0, 8.0, "right", 0.3)
    assert left == 0.0 and right < 0


def test_opposed_basses_pinch_the_groove_shut():
    low = replace(PAGE, sides="opposed")
    assert f"{figures(low).narrowest_um:.0f}" == "33"
    assert f"{figures(replace(low, freq_hz=100.0)).narrowest_um:.0f}" == "6"
    assert figures(replace(low, freq_hz=50.0)).narrowest_um == 0.0
    assert figures(replace(low, freq_hz=50.0, sides="same")).narrowest_um == engine.WIDTH_UM


@pytest.mark.parametrize(("wave", "swing"), [(21.06, 3.87), (50.98, 3.87), (210.0, 8.0), (10.5, 12.0)])
def test_the_ball_s_way_is_the_highest_circle_on_the_wall(wave: float, swing: float):
    tip, n = engine.TIP_UM, 20000
    for at in (0.0, 0.1, 0.25, 0.4, 0.5, 0.8, 1.3, -0.3):
        reach = (-tip + 2 * tip * i / n for i in range(n + 1))
        brute = max(swing * math.cos(2 * math.pi * (at + s / wave)) + math.sqrt(tip**2 - s**2) - tip for s in reach)
        assert engine.traced(wave, swing, at) == pytest.approx(brute, abs=1e-5)


def test_ten_thousand_hertz_fit_the_needle_at_the_rim_and_not_at_the_label():
    rim = Tone(freq_hz=10000.0)
    outside, inside = figures(rim), figures(replace(rim, radius_mm=INNER))
    assert f"{outside.tightest_um:.0f} {inside.tightest_um:.1f}" == "17 2.9"
    assert outside.kept > 0.998 and f"{100 * inside.kept:.0f}" == "36"
    assert not inside.follows
    assert f"{(figures(PAGE).highest_hz or 0) / 1000:.1f}" == "9.7"
    assert f"{(figures(replace(PAGE, radius_mm=INNER)).highest_hz or 0) / 1000:.1f}" == "3.8"
    # Twenty decibels quieter, a tenth of the swing: it follows at both ends, at the label not cleanly.
    soft_rim, soft = (figures(replace(rim, level_db=-20.0, radius_mm=r)) for r in (OUTER, INNER))
    assert soft_rim.clean and soft.follows and not soft.clean and f"{soft.tightest_um:.0f}" == "29"
    assert soft.swing_um == pytest.approx(inside.swing_um / 10)
    assert soft_rim.highest_hz is None


def test_the_highest_tone_is_where_the_tightest_curve_is_the_ball_s():
    for tone in (PAGE, replace(PAGE, radius_mm=INNER), replace(PAGE, level_db=10.0, curve=False)):
        high = figures(tone).highest_hz
        assert high is not None
        assert figures(replace(tone, freq_hz=high)).tightest_um == pytest.approx(engine.TIP_UM, rel=1e-9)
        assert figures(replace(tone, freq_hz=high * 1.01)).follows is False


@pytest.mark.parametrize("radius_mm", engine.RADII_MM)
def test_the_whole_reach_of_the_sliders_answers(radius_mm: float):
    for freq in (20.0, 300.0, 20000.0):
        for level in engine.LEVELS_DB:
            for curve in (True, False):
                for sides in engine.SIDES:
                    f = figures(Tone(freq, level, radius_mm, curve, sides))
                    assert 0 < f.kept <= 1 + 1e-6 and f.minutes < 37 and f.length_m < 794
                    assert f.follows or f.kept < 1


@pytest.mark.parametrize(
    "bad",
    [{"freq_hz": 19.0}, {"freq_hz": math.nan}, {"level_db": 11.0}, {"radius_mm": 50.0}, {"sides": "left"}],
)
def test_a_tone_out_of_bounds_is_refused(bad: dict[str, float]):
    with pytest.raises(ValueError, match=r"is|are"):
        replace(PAGE, **bad)


def test_the_checks_hold():
    found = {r.key: r for r in results("vinyl")}
    assert set(found) == {"rim", "treble", "bass", "both", "side", "highest"}
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert f"{found['side'].expected:.0f} {found['highest'].expected:.0f}" == "601 7841"
    assert f"{found['both'].measured:.2f} {found['treble'].measured:.2f} {found['bass'].measured:.2f}" == (
        "7.07 13.73 -13.09"
    )
