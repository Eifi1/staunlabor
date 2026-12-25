"""The defibrillator (``defib``): every figure the page, its checks and its section in the docs state, from the engine: the
sheet that whirls on by itself, the jolt that silences it and the one that does not, the pacemaker that takes over, or
is not there; and the capacitor behind the jolt.

One figure stands elsewhere: that the sheet, left alone, falls silent after 817 time units takes this engine most of a
minute, so ``simulate.test.ts`` asserts it of the port, which is held to this engine."""

from __future__ import annotations

import copy
import math

import pytest

from staunlabor.domain.checks import defib as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import defibrillator as d

pytestmark = pytest.mark.unit

UNIT = 40
"""Steps in a time unit."""

CHEST_OHM = (25.0, 180.0)
"""Philips, "SMART Biphasic": what a chest's resistance typically ranges between."""


@pytest.fixture(scope="module")
def whirl() -> d.Sheet:
    return d.fibrillating()


def _jolted(sheet: d.Sheet, strength: float) -> d.Sheet:
    out = copy.deepcopy(sheet)
    d.shock(out, strength)
    return out


def _silent_after(sheet: d.Sheet, units: float) -> float | None:
    """When the sheet, going on by itself, falls silent, looked at every half time unit; ``None`` if not by ``units``."""
    for half in range(1, int(2 * units) + 1):
        d.advance(sheet, UNIT // 2, True)
        if d.silent(sheet):
            return half / 2
    return None


def test_the_sheet_is_a_picture_of_its_own_units():
    assert (d.WIDTH, d.HEIGHT, d.WIDTH * d.HEIGHT, d.SPACING) == (64, 48, 3072, 0.5)
    assert d.STEP == 1 / UNIT and d.PACE_STEPS == 20 * UNIT and d.WARM_STEPS == 40 * UNIT
    assert (d.A, d.B, d.EPSILON) == (0.84, 0.07, 0.08)


def test_the_broken_wave_whirls_on_without_a_common_beat(whirl):
    assert f"{100 * d.excited(whirl):.0f}" == "34"
    sheet = copy.deepcopy(whirl)
    shares = []
    for _ in range(40):
        d.advance(sheet, UNIT, True)
        assert not d.silent(sheet)
        shares.append(d.excited(sheet))
    # Never all at once, never none: between a quarter and three fifths of the cells.
    assert 0.25 < min(shares) < max(shares) < 0.6


def test_a_jolt_of_80_percent_silences_the_whirl_whenever_it_comes(whirl):
    sheet = copy.deepcopy(whirl)
    for _ in range(6):
        after = _silent_after(_jolted(sheet, 0.8), 19)
        assert after is not None and 4 <= after <= 6
        d.advance(sheet, 5 * UNIT, True)


def test_at_the_page_s_start_50_percent_is_not_enough_and_70_is(whirl):
    for strength in (0.1, 0.3, 0.5):
        assert _silent_after(_jolted(whirl, strength), 19) is None
    assert _silent_after(_jolted(whirl, 0.7), 19) == 4.5
    assert _silent_after(_jolted(whirl, 0.8), 19) == 4.5


def test_a_jolt_of_30_percent_leaves_the_whirl_running(whirl):
    sheet = _jolted(whirl, 0.3)
    assert _silent_after(sheet, 40) is None
    assert d.excited(sheet) > 0.1


def test_at_60_percent_a_hundredth_is_left_and_it_grows_to_a_fifth_of_the_sheet(whirl):
    """The trick's drawing: 18 time units after a jolt of 60 and of 80 %, before the pacemaker's next beat."""
    weak, strong = _jolted(whirl, 0.6), _jolted(whirl, 0.8)
    for sheet in (weak, strong):
        d.advance(sheet, 4 * UNIT, True)
    assert f"{100 * d.excited(weak):.1f}" == "1.2" and d.excited(strong) == 0.0
    d.advance(weak, 11 * UNIT, True)
    assert f"{100 * d.excited(weak):.0f}" == "21"


def test_at_another_moment_60_percent_can_be_enough(whirl):
    sheet = copy.deepcopy(whirl)
    d.advance(sheet, 5 * UNIT, True)
    assert _silent_after(_jolted(sheet, 0.6), 19) == 4.5


def test_after_the_silence_the_pacemaker_beats_and_without_it_nothing_does(whirl):
    paced = _jolted(whirl, 0.8)
    alone = copy.deepcopy(paced)
    d.advance(paced, 19 * UNIT, True)
    assert d.silent(paced)
    beats = []
    for _ in range(3):
        d.advance(paced, 6 * UNIT, True)
        beats.append(d.excited(paced))
        # One wave across the sheet, never more than a fifth of the cells at once, then silence again.
        assert 0.05 < beats[-1] < 0.2
        d.advance(paced, 14 * UNIT, True)
        assert d.silent(paced)
    assert max(beats) - min(beats) < 0.002
    d.advance(alone, 6 * UNIT, False)
    for _ in range(3):
        d.advance(alone, 20 * UNIT, False)
        assert d.silent(alone) and max(alone.u) < 1e-6


def test_a_jolt_on_a_silent_sheet_without_a_pacemaker_stirs_it_once(whirl):
    cells = d.WIDTH * d.HEIGHT
    sheet = d.Sheet(u=[0.0] * cells, v=[0.0] * cells, steps=0, next_beat=d.PACE_STEPS)
    d.shock(sheet, 0.8)
    assert d.excited(sheet) == 1.0
    d.advance(sheet, 8 * UNIT, False)
    assert d.silent(sheet)
    d.advance(sheet, 20 * UNIT, False)
    assert d.silent(sheet)


def _even(v: float) -> d.Sheet:
    """A sheet with every cell at rest and equally far from recovered."""
    cells = d.WIDTH * d.HEIGHT
    return d.Sheet(u=[0.0] * cells, v=[v] * cells, steps=0, next_beat=d.PACE_STEPS)


def test_a_recovered_cell_fires_when_the_lift_is_over_its_threshold():
    assert f"{100 * d.figures(d.Jolt()).rest_threshold:.1f}" == "8.3"
    for strength, fires in ((0.08, False), (0.09, True)):
        sheet = _even(0.0)
        d.shock(sheet, strength)
        highest = 0.0
        for _ in range(5):
            d.advance(sheet, UNIT, False)
            highest = max(highest, sheet.u[0])
        # Fired, it rises to nearly one; else it only sinks back from where the jolt left it.
        assert (highest > 0.9) is fires, strength


def test_right_after_the_jolt_the_excitation_rises_on_only_within_its_reach():
    for strength, reach in ((0.8, 0.60), (0.5, 0.35)):
        assert f"{d.figures(d.Jolt(strength=strength)).reach:.2f}" == f"{reach:.2f}"
        for v, rises in ((reach - 0.01, True), (reach + 0.01, False)):
            sheet = _even(v)
            d.shock(sheet, strength)
            d.advance(sheet, 1, False)
            assert (sheet.u[0] > strength) is rises, (strength, v)
    assert d.figures(d.Jolt(strength=0.05)).reach == 0.0


def test_the_jolt_s_electricity():
    f = d.figures(d.Jolt())
    assert f"{f.voltage_v:.0f}" == "1732" and f"{f.peak_a:.1f}" == "21.7" and f.tau_ms == 8.0
    assert f"{f.left_v:.0f}" == "386"
    assert f"{f.delivered_j:.1f}" == "142.5" and f"{100 * f.delivered:.0f}" == "95"
    assert CHEST_OHM[0] < d.Jolt().resistance_ohm < CHEST_OHM[1]
    # Twice the resistance: half the current, and a fifth of the energy stays behind.
    double = d.figures(d.Jolt(resistance_ohm=160.0))
    assert double.peak_a == pytest.approx(f.peak_a / 2, rel=1e-12)
    assert f"{100 * double.delivered:.0f}" == "78"


def test_the_current_turns_round_half_way_and_ends_after_12_ms():
    jolt = d.Jolt()
    assert d.PULSE_MS == 12.0
    assert d.current_a(jolt, 5.999) > 0 > d.current_a(jolt, 6.0)
    assert d.current_a(jolt, 5.999) == pytest.approx(-d.current_a(jolt, 6.0), rel=1e-3)
    assert d.current_a(jolt, 12.0) == 0.0
    # The energy the chest takes is I²·R over the pulse.
    n = 12_000
    taken = sum(d.current_a(jolt, 12.0 * (k + 0.5) / n) ** 2 for k in range(n)) * jolt.resistance_ohm * 0.012 / n
    assert taken == pytest.approx(d.figures(jolt).delivered_j, rel=1e-6)


def test_the_engine_refuses_what_makes_no_sense(whirl):
    for bad in ({"energy_j": 0.0}, {"capacitance_uf": 0.5}, {"resistance_ohm": math.nan}, {"strength": 1.0}):
        with pytest.raises(ValueError):
            d.Jolt(**bad)
    with pytest.raises(ValueError):
        d.shock(copy.deepcopy(whirl), -0.1)
    for steps in (-1, 0.5, True):
        with pytest.raises(ValueError):
            d.advance(copy.deepcopy(whirl), steps, True)  # type: ignore[arg-type]
    with pytest.raises(ValueError):
        d.voltage_v(d.Jolt(), -1.0)


def test_the_checks_hold_and_say_what_their_words_say():
    found = {c.key: (c.expected(), c.measured(), c.tolerance, c.derived) for c in checks.CASES}
    for expected, measured, tolerance, _ in found.values():
        assert abs(measured - expected) <= tolerance * abs(expected)
    assert [k for k, row in found.items() if row[3]] == ["delivered", "reach"]
    assert f"{found['stored'][1]:.0f}" == "10000"
    assert f"{found['falls'][1]:.0f}" == "3679"
    assert f"{found['current'][1]:.2f}" == "21.65"
    assert f"{100 * found['delivered'][1]:.1f}" == "95.0"
    assert f"{found['rest'][1]:.3f}" == "1.042"
    assert f"{found['reach'][1]:.3f}" == "0.602"


def test_the_checks_are_in_the_catalogue():
    assert [r.key for r in results("defib")] == ["stored", "falls", "current", "delivered", "rest", "reach"]
