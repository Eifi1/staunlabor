"""The guitar pickup's engine against the physics its page states: every figure of the page's sentences is asserted here, and
the signal, worked out without partials, against the partials' formulas."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import guitar_pickup as engine
from staunlabor.domain.experiments import guitarpickup_figures as figures

pytestmark = pytest.mark.unit

NECK = engine.Setup()
MIDDLE = replace(NECK, pickup_m=0.098425)
BRIDGE = replace(NECK, pickup_m=0.041275)


def test_the_page_s_guitar_is_tillman_s():
    # 25.5 inches; the pickups 6.375, 3.875 and 1.625 inches from the bridge, an inch wide.
    assert pytest.approx(25.5 * 0.0254, rel=1e-12) == engine.SCALE_M == 0.6477
    assert [s.pickup_m for s in (NECK, MIDDLE, BRIDGE)] == pytest.approx([i * 0.0254 for i in (6.375, 3.875, 1.625)])
    # Tillman moved the neck pickup's measured place by 0.125 inch to be exactly a quarter.
    assert NECK.pickup_m == pytest.approx(engine.SCALE_M / 4, rel=1e-12) and f"{0.125 * 25.4:.0f}" == "3"
    assert (NECK.width_m, NECK.pluck_m, engine.HEIGHT_M, engine.SPACING_M) == (0.0254, 0.1, 0.002, 0.018)
    assert f"{engine.OPEN_HZ:.1f}" == "82.4" and engine.HUM_HZ == 50 and engine.PARTIALS == 12


def test_the_pickup_is_deaf_to_330_hz_by_the_neck_and_to_1293_by_the_bridge():
    assert [f"{figures(s).silent_hz:.0f}" for s in (NECK, MIDDLE, BRIDGE)] == ["330", "542", "1293"]
    for s in (NECK, MIDDLE, BRIDGE, replace(NECK, coils="turned")):
        for k in (1, 2, 3):
            assert engine.response(s, k * figures(s).silent_hz) == pytest.approx(0, abs=1e-12)
    # It is the tone of the string pressed down right above the pickup: its length is then x.
    assert figures(BRIDGE).silent_hz == pytest.approx(engine.OPEN_HZ * engine.SCALE_M / BRIDGE.pickup_m)


def test_a_fret_moves_the_partials_and_not_the_silent_tone():
    assert figures(NECK).silent_hz / figures(NECK).tone_hz == pytest.approx(4)
    fifth, twelfth = figures(replace(NECK, fret=5)), figures(replace(NECK, fret=12))
    assert fifth.silent_hz == twelfth.silent_hz == figures(NECK).silent_hz
    assert f"{fifth.tone_hz:.0f}" == "110" and fifth.silent_hz / fifth.tone_hz == pytest.approx(3, abs=0.01)
    assert twelfth.silent_hz / twelfth.tone_hz == pytest.approx(2)
    assert fifth.levels_m_s[2] < 0.01 * fifth.swings_m_s[2] and twelfth.levels_m_s[1] < 1e-12


def test_the_bridge_pickup_hears_the_fundamental_3_6_times_more_weakly():
    neck, bridge = figures(NECK), figures(BRIDGE)
    assert f"{neck.levels_m_s[0] / bridge.levels_m_s[0]:.1f}" == "3.6"
    # Brighter: of what it hears, more lies above the third partial.
    high = [sum(f.levels_m_s[3:]) / sum(f.levels_m_s) for f in (neck, bridge)]
    assert high[1] > 2 * high[0]


def test_one_coil_gives_0_69_to_0_20_two_alike_1_36_to_0_40_and_with_one_reversed_the_hum_is_gone():
    said = {coils: figures(replace(NECK, coils=coils)) for coils in engine.COILS}
    assert {k: (f"{f.string_m_s:.2f}", f"{f.hum_m_s:.2f}") for k, f in said.items()} == {
        "one": ("0.69", "0.20"),
        "alike": ("1.36", "0.40"),
        "turned": ("1.36", "0.00"),
    }
    assert said["turned"].hum_m_s == 0


def test_a_magnet_or_a_winding_turned_alone_would_take_the_string_away(monkeypatch: pytest.MonkeyPatch):
    monkeypatch.setitem(engine.COILS, "turned", ((1, 1), (-1, 1)))
    f = figures(replace(NECK, coils="turned"))
    assert f.hum_m_s == 0.4 and f.string_m_s < 0.35 * figures(NECK).string_m_s


def test_nylon_swings_and_is_not_heard():
    nylon = figures(replace(NECK, material="nylon"))
    assert nylon.string_m_s == 0 and set(nylon.levels_m_s) == {0.0} and nylon.swings_m_s == figures(NECK).swings_m_s
    assert nylon.hum_m_s == 0.2
    silent = replace(NECK, material="nylon", hum_m_s=0.0)
    assert {engine.signal_m_s(silent, i / 997) for i in range(50)} == {0.0}


def test_a_longer_piece_of_string_weakens_the_high_partials_more():
    point, wide = figures(replace(BRIDGE, width_m=0.0)), figures(replace(BRIDGE, width_m=0.04))
    left = [w / p for w, p in zip(wide.levels_m_s, point.levels_m_s, strict=True)]
    assert left == sorted(left, reverse=True) and left[0] > 0.99 and left[-1] < 0.8


@pytest.mark.parametrize(
    "s",
    [
        NECK,
        BRIDGE,
        replace(MIDDLE, fret=7, coils="turned", width_m=0.04, pluck_m=0.2),
        replace(BRIDGE, coils="alike", pluck_m=0.04, fret=12),
    ],
)
def test_the_signal_holds_the_partials_the_formulas_give(s: engine.Setup):
    s = replace(s, hum_m_s=0.0)
    f, many = figures(s), 4800
    signal = [engine.signal_m_s(s, i / many / f.tone_hz) for i in range(many)]
    for n in (1, 2, 3, 5, 12):
        sines = sum(v * math.sin(2 * math.pi * n * i / many) for i, v in enumerate(signal))
        cosines = sum(v * math.cos(2 * math.pi * n * i / many) for i, v in enumerate(signal))
        assert 2 * abs(sines) / many == pytest.approx(f.levels_m_s[n - 1], abs=2e-5)
        # Let go from rest, the string has no part in step with its shape.
        assert abs(cosines) / many < 1e-9
    assert f.string_m_s == pytest.approx(math.sqrt(sum(v * v for v in signal) / many), rel=1e-3)


def test_a_point_hears_the_speed_a_narrow_piece_does():
    narrow, point = replace(BRIDGE, width_m=1e-6), replace(BRIDGE, width_m=0.0)
    for i in range(40):
        t = (i + 0.37) / 3300
        assert engine.signal_m_s(narrow, t) == pytest.approx(engine.signal_m_s(point, t), rel=1e-6)


def test_the_greatest_moment_is_the_same_at_all_three_pickups_only_its_length_is_not():
    looks = [i / 480 / engine.OPEN_HZ for i in range(480)]
    most = [max(abs(engine.signal_m_s(replace(s, hum_m_s=0.0), t)) for t in looks) for s in (NECK, MIDDLE, BRIDGE)]
    assert most == pytest.approx([most[0]] * 3, rel=1e-9)
    assert figures(BRIDGE).string_m_s < 0.7 * figures(NECK).string_m_s


def test_the_hum_is_a_50_hz_sine_of_the_size_set():
    s = replace(NECK, material="nylon")
    assert engine.signal_m_s(s, 0.005) == pytest.approx(math.sqrt(2) * 0.2)
    assert engine.signal_m_s(s, 0.010) == pytest.approx(0, abs=1e-12)


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"pickup_m": 0.02}, "3 to 17 cm"),
        ({"pickup_m": math.nan}, "3 to 17 cm"),
        ({"pluck_m": 0.3}, "4 to 20 cm"),
        ({"fret": 13}, "frets 1 to 12"),
        ({"fret": 2.5}, "frets 1 to 12"),
        ({"material": "gut"}, "steel or nylon"),
        ({"coils": "three"}, "one, alike, turned"),
        ({"width_m": 0.05}, "naught to 4 cm"),
        ({"hum_m_s": -0.1}, "naught to 0.5 m/s"),
    ],
)
def test_the_engine_refuses_what_is_no_guitar(change: dict[str, float | str], words: str):
    with pytest.raises(ValueError, match=words):
        replace(NECK, **change)  # type: ignore[arg-type]


def test_the_six_checks_hold_and_read_as_their_words_say():
    found = {r.key: r for r in results("guitarpickup")}
    assert list(found) == ["silent", "fourth", "weaker", "width", "first", "doubled"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.key for r in found.values() if r.derived] == ["first"]
    assert f"{found['weaker'].measured:.1f}" == "11.0" and f"{found['width'].measured:.2f}" == "-2.87"
    assert f"{found['first'].expected:.3f}" == "0.530"
    # The coils' distance costs a thousandth.
    assert f"{found['doubled'].deviation:.4f}" == "0.0010"
