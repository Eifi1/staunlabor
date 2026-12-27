"""The engine of the gong that blooms against the physics its page states.

Every figure in the page's sentences is asserted here: the sheet's sixteen notes from 22 to 1061 Hz; the stroke of 80 N
that begins at 42 Hz and is past 160 Hz a second later while three quarters of the energy are lost; the stroke of 10 N that
stays at 22 Hz; where the change lies on this sheet; the long hard stroke that stays dull; 2.9 thicknesses at which
stretching pulls as hard as bending; 9.2 s to a thousandth of the swing. The coupling is held to its energy's slope, the
steps to a run without loss, and the checks run.
"""

from __future__ import annotations

import math
from functools import cache

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import gong_deflection_m, gong_figures
from staunlabor.domain.experiments import gong_shimmer as engine

pytestmark = pytest.mark.unit

PAGE = engine.Stroke()
SOFT = engine.Stroke(force_n=10.0)
#: A second after the beater's first touch, in tenths.
TENTHS = 10


@cache
def tenths(stroke: engine.Stroke) -> tuple[engine.GongFigures, ...]:
    """The page's figures at every tenth of the first second."""
    motion, seen = engine.begin(), []
    for _ in range(TENTHS):
        motion = engine.advance(stroke, motion, engine.STEPS_PER_S // 10)
        seen.append(gong_figures(stroke, motion))
    return tuple(seen)


def growth(stroke: engine.Stroke) -> float:
    """How many times the first reading the last three tenths' readings are on average."""
    seen = tenths(stroke)
    return sum(f.now_hz for f in seen[-3:]) / 3 / seen[-1].first_hz


def test_the_page_starts_with_80_newtons_for_24_milliseconds_on_a_sheet_a_millimetre_thick():
    assert (PAGE.force_n, PAGE.contact_s, PAGE.thickness_m) == (80.0, 0.024, 0.001)
    assert (engine.SIDE_X_M, engine.SIDE_Y_M, engine.RUN_S) == (0.6, 0.4, 2.0)


def test_the_sheet_has_sixteen_notes_from_22_to_1061_hertz_49_times_apart():
    f = gong_figures(PAGE, engine.begin())
    assert len(engine.MODES) == 16
    assert (f"{f.lowest_hz:.0f}", f"{f.highest_hz:.0f}") == ("22", "1061")
    assert f.highest_hz / f.lowest_hz == pytest.approx(49)
    assert f.first_hz is None and f.now_hz is None and f.high_share is None and f.energy_j == 0


def test_a_hard_stroke_begins_at_42_hertz_and_is_four_times_as_bright_within_a_second():
    seen = tenths(PAGE)
    assert f"{seen[0].first_hz:.0f}" == "42"
    assert 160 < seen[-1].now_hz < 200 and 3.5 < growth(PAGE) < 4.7
    assert seen[0].high_share < 0.05 and 0.2 < seen[-1].high_share < 0.4
    assert f"{seen[-1].swing_thicknesses:.1f}" == "5.3"


def test_meanwhile_the_sheet_loses_three_quarters_of_its_energy():
    seen = tenths(PAGE)
    assert [f"{1000 * f.energy_j:.0f}" for f in (seen[0], seen[-1])] == ["254", "60"]
    assert 0.7 < 1 - seen[-1].energy_j / seen[0].energy_j < 0.8
    energies = [f.energy_j for f in seen]
    assert energies == sorted(energies, reverse=True)


def test_a_soft_stroke_stays_at_the_lowest_note():
    seen = tenths(SOFT)
    assert {f"{f.now_hz:.0f}" for f in seen} == {"22"}
    assert f"{seen[-1].swing_thicknesses:.1f}" == "1.4"
    assert all(f.high_share < 1e-4 for f in seen)


def test_on_this_sheet_the_change_lies_between_35_and_60_newtons():
    assert growth(engine.Stroke(force_n=35.0)) < 1.5
    assert growth(engine.Stroke(force_n=60.0)) > 2.5


def test_a_push_a_thousandth_stronger_blooms_alike_and_reads_otherwise_after_a_second():
    other = engine.Stroke(force_n=80.09)
    assert 3.5 < growth(other) < 4.7
    assert abs(tenths(other)[-1].now_hz - tenths(PAGE)[-1].now_hz) > 1
    assert tenths(other)[0].now_hz == pytest.approx(tenths(PAGE)[0].now_hz, rel=2e-3)


def test_the_same_push_on_a_sheet_one_and_a_half_times_as_thick_stays_dull():
    assert growth(engine.Stroke(force_n=80.0, thickness_m=0.0015)) < 1.2


def test_a_long_push_of_120_newtons_swings_six_thicknesses_and_hardly_blooms():
    long = engine.Stroke(force_n=120.0, contact_s=0.04)
    assert growth(long) < 1.4
    assert f"{tenths(long)[-1].swing_thicknesses:.0f}" == "6"


def test_stretching_pulls_as_hard_as_bending_at_2_9_thicknesses():
    """From the paper's coupling 20.034: ``(w/h)² = 4·(ab)²·k⁴/(12·(1 − ν²)·20.034)`` with ``k² = π²/a² + π²/b²``."""
    k2 = math.pi**2 * (1 / 0.36 + 1 / 0.16)
    assert f"{math.sqrt(4 * 0.24**2 * k2**2 / (12 * 0.91 * 20.034)):.1f}" == "2.9"


def test_the_swing_takes_9_2_seconds_to_fall_to_a_thousandth():
    assert f"{math.log(1000) / engine.LOSS_PER_S:.1f}" == "9.2"


def test_after_a_hard_stroke_the_sheet_first_swings_faster_than_its_lowest_note():
    """The mean frequency is counted with the notes of a small swing; the stretched sheet is ahead of them."""

    def swings_hz(stroke: engine.Stroke) -> float:
        motion, ups = engine.advance(stroke, engine.begin(), 300), []
        for step in range(300, 2400):
            before, motion = motion.q[0], engine.advance(stroke, motion, 1)
            if before < 0 <= motion.q[0]:
                ups.append(step)
        return (len(ups) - 1) / (ups[-1] - ups[0]) * engine.STEPS_PER_S

    lowest = gong_figures(PAGE, engine.begin()).lowest_hz
    assert swings_hz(PAGE) > 1.4 * lowest
    assert swings_hz(engine.Stroke(force_n=1.0)) == pytest.approx(lowest, rel=0.01)


def test_the_coupling_is_the_slope_of_the_stretching_energy():
    at = engine.sheet(0.001)
    q = tuple(1e-3 * math.sin(1.7 * i * i + 1) for i in range(16))

    def energy(moved: int, by: float) -> float:
        there = tuple(a + (by if i == moved else 0.0) for i, a in enumerate(q))
        still = engine.Motion(0, there, (0.0,) * 16, (0.0,) * 16, 0.0, (0.0,) * 16, ())
        bending = sum((w * a) ** 2 for w, a in zip(at.omega, there, strict=True)) * at.mode_kg / 2
        return gong_figures(PAGE, still).energy_j - bending

    kicks = engine._kick(at, q)
    for i in range(16):
        slope = (energy(i, 1e-7) - energy(i, -1e-7)) / 2e-7
        assert -slope / at.mode_kg == pytest.approx(kicks[i], rel=1e-5)


def test_without_loss_the_energy_stays_once_the_beater_has_left(monkeypatch):
    monkeypatch.setattr(engine, "LOSS_PER_S", 0.0)
    motion = engine.advance(PAGE, engine.begin(), 288)
    before = gong_figures(PAGE, motion).energy_j
    for _ in range(8):
        motion = engine.advance(PAGE, motion, 300)
        assert gong_figures(PAGE, motion).energy_j == pytest.approx(before, rel=2e-3)


def test_the_steps_add_up_and_the_shares_make_a_whole():
    whole = engine.advance(PAGE, engine.begin(), 2000)
    parts = engine.advance(PAGE, engine.advance(PAGE, engine.begin(), 700), 1300)
    assert whole == parts
    assert len(whole.readings) == (2000 - 288) // 600
    assert all(sum(r) == pytest.approx(1) for r in whole.readings)


def test_the_centre_swings_as_far_as_the_figures_say_and_the_edges_hold_still():
    motion, most = engine.begin(), 0.0
    for _ in range(300):
        motion = engine.advance(PAGE, motion, 1)
        most = max(most, abs(gong_deflection_m(motion, 0.5, 0.5)))
    assert most == pytest.approx(motion.swing_m)
    assert gong_deflection_m(motion, 0.0, 0.3) == 0
    assert gong_deflection_m(motion, 0.2, 0.3) == pytest.approx(gong_deflection_m(motion, 0.8, 0.7))


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"force_n": 0.0}, "1 to 120 newtons"),
        ({"force_n": math.nan}, "1 to 120 newtons"),
        ({"contact_s": 0.05}, "16 to 40 milliseconds"),
        ({"thickness_m": 0.002}, r"0\.8 to 1\.5 mm"),
    ],
)
def test_a_stroke_out_of_bounds_is_refused(change, says):
    with pytest.raises(ValueError, match=says):
        engine.Stroke(**change)


def test_steps_back_in_time_are_refused():
    with pytest.raises(ValueError, match="naught or more"):
        engine.advance(PAGE, engine.begin(), -1)


def test_the_five_checks_hold():
    found = results("gong")
    assert [r.key for r in found] == ["note", "coupling", "soft_swing", "plain", "balance"]
    assert all(r.deviation <= r.tolerance for r in found)
    assert [r.derived for r in found] == [False, False, True, True, True]
    by = {r.key: r for r in found}
    assert f"{by['note'].expected:.2f}" == "21.65"
    assert f"{by['coupling'].measured:.2f}" == "19.99"
    assert f"{by['soft_swing'].expected:.3f}" == "0.154"
    assert f"{by['plain'].expected:.1f}" == "21.8"
    assert f"{1000 * by['balance'].expected:.0f}" == "198"
