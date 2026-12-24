"""The finger in the field (``touchscreen.py``, the page ``touch``): every figure its prose
states, the model against its sources' own numbers, its checks and what it refuses."""

from __future__ import annotations

import math
import statistics
from dataclasses import replace

import pytest

from staunlabor.domain.checks import touch as checks
from staunlabor.domain.experiments import touchscreen as t

PAGE = t.Setup()
QUIET = replace(PAGE, noise_ff=0.0)
ON = ((22.5, 22.5),)


def by_neighbours(pitch: float, before: float, peak: float, after: float) -> float:
    """TB3064's interpolation: half a pitch times the neighbours' difference over the peak."""
    return pitch / 2 * (after - before) / peak


def glove_limit_mm(at: t.Setup) -> float:
    """The thickest glove whose finger on a crossing still passes the threshold, by halving."""
    low, high = 0.0, 3.0
    for _ in range(40):
        middle = (low + high) / 2
        felt = t.glove_share(at.cover_mm, middle, at.pitch_mm, at.read) >= at.threshold_pct / 100
        low, high = (middle, high) if felt else (low, middle)
    return low


def place_errors_mm(pitch: float, off: float) -> tuple[float, float]:
    """How far the centre of gravity and TB3064's ratio miss a finger ``off`` beside a wire, along that direction."""
    at = replace(QUIET, pitch_mm=pitch, threshold_pct=10.0)
    x, y = t.wires(pitch, t.WIDTH_MM)[2], t.wires(pitch, t.HEIGHT_MM)[1]
    f = t.figures(at, ((x + off, y),))
    three = f.crossings_ff[1][1:4]
    return abs(f.touches[0].x_mm - x - off), abs(by_neighbours(pitch, *three) - off)


def phantoms(threshold: float) -> float:
    """Places found per hundred pictures of an empty glass at 20 fF of noise."""
    at = replace(PAGE, noise_ff=20.0, threshold_pct=threshold)
    return sum(len(t.figures(replace(at, seed=s), ()).touches) for s in range(1000)) / 10


def test_twelve_columns_and_nine_rows_cross_108_times() -> None:
    f = t.figures(QUIET, ON)
    assert (len(f.columns_mm), len(f.rows_mm), f.readings) == (12, 9, 108)
    assert f.columns_mm[1] - f.columns_mm[0] == 5.0


def test_a_finger_on_a_crossing_takes_230_of_its_1000_femtofarads() -> None:
    f = t.figures(QUIET, ON)
    assert 1000 * t.CROSSING_PF == 1000
    assert round(max(map(max, f.crossings_ff))) == 230
    assert round(f.contact_pf, 2) == 1.78
    # The drawing's thirteen lines: three end in the finger, one in the gloved one.
    gloved = t.figures(replace(QUIET, glove_mm=1.0), ON)
    most = max(map(max, gloved.crossings_ff))
    assert round(13 * 0.230) == 3 and round(13 * most / 1000) == 1
    assert round(most / 10) == 10 and round(230.0 / 10) == 23
    assert gloved.contact_pf == pytest.approx(f.contact_pf / 3)


def test_a_phone_with_little_capacitance_to_earth_feels_a_finger_less(monkeypatch: pytest.MonkeyPatch) -> None:
    # The 100 pF are assumed. The guide, §2.1, on Cg: "As little as ~1 pF in a small battery-powered device".
    assert t.BODY_PF == t.PHONE_PF == 100.0
    monkeypatch.setattr(t, "PHONE_PF", 5.0)
    assert round(max(map(max, t.figures(QUIET, ON).crossings_ff))) == 115
    assert round(100 * t.glove_share(1.0, 1.0, 5.0, "crossings")) == 57


def test_the_layers_count_by_thickness_over_permittivity() -> None:
    # 1 mm of glove is as good as 2 mm more glass.
    assert t.contact_pf(8, 1.0, 1.0) == pytest.approx(t.contact_pf(8, 3.0, 0.0))
    # The patent's layers of one permittivity: a glove as thick as the glass halves the contact.
    assert t.contact_pf(8, 1.0, 0.0) == pytest.approx(t.contact_pf(8, 0.5, 0.0) / 2)
    assert t.EPS0_PF_MM * math.pi * 16 * 2 / 1.0 == pytest.approx(0.89, abs=0.005)


def test_a_glove_of_one_millimetre_stays_under_the_threshold_and_a_thin_one_does_not() -> None:
    assert round(100 * t.glove_share(1.0, 1.0, 5.0, "crossings")) == 39
    assert round(100 * t.glove_share(1.0, 0.2, 5.0, "crossings")) == 76
    assert t.figures(replace(QUIET, glove_mm=1.0), ON).touches == ()
    assert len(t.figures(replace(QUIET, glove_mm=0.2), ON).touches) == 1
    assert round(glove_limit_mm(PAGE), 1) == 0.6
    assert round(glove_limit_mm(replace(PAGE, threshold_pct=25.0)), 1) == 1.9


def test_a_drop_raises_the_crossings_and_a_finger_lowers_them() -> None:
    f = t.figures(QUIET, (), (42.5, 32.5))
    assert round(min(map(min, f.crossings_ff))) == -82
    assert max(map(max, f.crossings_ff)) <= 0 and f.touches == ()
    # Read wire by wire, it loads them in the finger's direction.
    lines = t.figures(replace(QUIET, read="lines"), (), (42.5, 32.5))
    assert min(lines.column_ff) >= 0 and max(lines.column_ff) > 100


def test_the_guides_series_example_and_its_equation() -> None:
    assert t.series(1, 100, 100) == pytest.approx(0.98, abs=0.001)
    assert t.series(1, 100, 2) == pytest.approx(0.662, abs=0.001)
    # Two capacitors of 2 Cxy in series are the untouched Cxy.
    assert t.left_pf(0.0, 0.0) == t.CROSSING_PF


def test_the_spread_falls_to_a_tenth_and_adds_up_to_the_whole() -> None:
    assert t.spread(5, 5) / t.spread(5, 0) == pytest.approx(0.05 / 0.5)
    assert sum(t.spread(5, k * 5 + 1.3) for k in range(-6, 7)) == pytest.approx(1, abs=0.02)


def test_the_centre_of_gravity_finds_the_finger_between_the_wires() -> None:
    offs = [k * 0.05 for k in range(-49, 50)]
    centre, ratio = zip(*(place_errors_mm(5.0, off) for off in offs), strict=True)
    assert max(centre) < 0.12
    # Between the rows too: the drawing's own two directions together.
    places = [(20.1 + a / 4, 20.1 + b / 4) for a in range(20) for b in range(20)]
    found = [(t.figures(QUIET, (at,)).touches[0], at) for at in places]
    assert max(max(abs(f.x_mm - x), abs(f.y_mm - y)) for f, (x, y) in found) < 0.12
    assert round(max(ratio), 1) == 0.4
    # The nearest wire alone: half a mesh.
    assert 5.0 / 2 == 2.5
    wide = [place_errors_mm(10.0, k * 0.1)[0] for k in range(-49, 50)]
    assert round(max(wide), 1) == 2.7
    # Microchip's own example of its ratio: 25, 100, 75 about 384, 128 apart, give 416.
    assert 384 + by_neighbours(128, 25, 100, 75) == 416


def test_the_noise_shifts_the_place_by_a_fifth_of_a_millimetre() -> None:
    off = []
    for seed in range(400):
        f = t.figures(replace(PAGE, seed=seed), t.START_FINGERS[:1])
        off += [f.touches[0].x_mm - 21, f.touches[0].y_mm - 24]
        assert len(f.touches) == 1
    assert round(statistics.pstdev(off), 1) == 0.2
    assert round(f.touches[0].jitter_mm, 1) == 0.2


def test_noise_alone_is_taken_for_a_finger_more_often_under_a_low_threshold() -> None:
    assert 1 < phantoms(50.0) < 2
    assert round(phantoms(25.0), -1) == 50


def test_two_fingers_read_wire_by_wire_give_two_ghosts() -> None:
    f = t.figures(replace(QUIET, read="lines"), t.START_FINGERS)
    assert len(f.touches) == 4 and f.extra == 2 and None not in f.misses_mm
    assert f.readings == 21 and round(f.scan_ms, 1) == 8.4
    crossed = t.figures(QUIET, t.START_FINGERS)
    assert len(crossed.touches) == 2 and crossed.extra == 0 and crossed.scan_ms == 108
    # First the wires, then the four crossings of the touched ones.
    assert round(f.scan_ms + 4 * t.CROSSING_MS, 1) == 12.4
    alone = t.figures(replace(QUIET, read="lines"), ON)
    assert len(alone.touches) == 1 and round(max(alone.column_ff)) == 751


def test_two_fingers_too_close_are_one_place_and_a_far_one_is_not_theirs() -> None:
    f = t.figures(QUIET, ((22.0, 22.5), (28.0, 22.5)))
    assert len(f.touches) == 1 and f.misses_mm.count(None) == 1
    assert t.matched([], ON) == ((None,), 0)
    away = [t.Touch(40.0, 20.0, 1.0, 0.0)]
    assert t.matched(away, ON) == ((None,), 1)


def test_a_finger_reads_the_same_wherever_it_lies() -> None:
    shares = [t.figures(QUIET, ((20 + a / 2, 20 + b / 2),)).touches[0].share for a in range(11) for b in range(11)]
    assert min(shares) > 0.98 and max(shares) < 1.02


def test_it_refuses_what_the_page_cannot_set() -> None:
    for wrong in (
        {"cover_mm": 0.2},
        {"glove_mm": 3.1},
        {"pitch_mm": 3.0},
        {"noise_ff": -1.0},
        {"threshold_pct": 5.0},
        {"seed": -1},
        {"read": "both"},
    ):
        with pytest.raises(ValueError):
            t.figures(replace(PAGE, **wrong), ())
    with pytest.raises(ValueError, match="off the edge"):
        t.figures(PAGE, ((2.0, 20.0),))
    with pytest.raises(ValueError, match="two fingers"):
        t.figures(PAGE, (*ON, *ON, *ON))


def test_its_checks_hold_and_their_words_figures_are_right() -> None:
    values = {c.key: (c.expected(), c.measured()) for c in checks.CASES}
    assert list(values) == ["plate", "crossing", "glove", "wire", "between", "ghosts"]
    for case in checks.CASES:
        want, got = values[case.key]
        assert abs(got - want) <= case.tolerance * abs(want), case.key
    assert round(values["plate"][0], 2) == 0.89
    assert round(values["crossing"][0]) == 230
    assert round(values["wire"][1], 2) == 0.75
    assert round(values["between"][0], 2) == 23.42


def test_between_wires_too_far_apart_a_bare_finger_is_lost() -> None:
    at = replace(QUIET, pitch_mm=10.0)
    assert t.figures(at, ((29.9, 27.4),)).touches == ()
    assert t.glove_share(1.0, 0.0, 10.0, "crossings") == 1.0
