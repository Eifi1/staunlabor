"""The board that roars (the page ``bullroarer``): the figures its texts state, the measured line and the level, the run of slat and cord
against its closed forms, the paper's own formulas that do not fit its figures, the refusals and the check cases."""

import json
import math
import re
from itertools import pairwise
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments.bull_roarer import (
    ARM_RPM,
    CORDS_MM,
    PATH_M,
    RUN_S,
    SLAT_M,
    STEP_S,
    TORQUE,
    WIDTH_MM,
    WOUND_TURNS,
    Roarer,
    figures,
    run,
    threshold_db,
)

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/bullroarer"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
PAGE = Roarer()
CORNERS = [Roarer(arm, width, cord) for arm in ARM_RPM for width in WIDTH_MM for cord in CORDS_MM]
#: The speed of sound, m/s, for the Doppler shift the page names and leaves out.
SOUND_M_S = 343.0
#: The twelve points of the paper's Fig. 6 as we read them: the arm's turns a second over the width in metres, the slat's turns a second.
FIGURE_6 = (
    *((25.0, 37.0), (32.5, 42.5), (40.0, 56.5), (16.7, 23.0), (21.7, 27.0), (25.0, 34.0)),
    *((12.5, 15.5), (17.5, 18.0), (20.0, 25.0), (10.0, 11.0), (14.0, 15.5), (16.0, 17.0)),
)


def words(code: str) -> str:
    """A language's own words, hard spaces as plain ones and decimal commas as points."""
    text = (LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    return text if code in ("de-CH", "en", "zh") else re.sub(r"(?<=\d),(?=\d)", ".", text)


def test_the_pages_slat_as_its_texts_have_it() -> None:
    shown = figures(PAGE)
    assert (PAGE.arm_rpm, PAGE.width_mm, SLAT_M, WOUND_TURNS, RUN_S, STEP_S, TORQUE) == (
        90,
        60,
        0.335,
        5,
        30,
        0.005,
        0.1,
    )
    assert (shown.turns_hz, shown.tone_hz) == (pytest.approx(35), pytest.approx(70))
    assert f"{shown.air_m_s:.1f} {100 * shown.edge_share:.0f}" == "7.5 88"
    assert f"{shown.hold_turns:.0f} {shown.wound_turns:.0f} {shown.every_s:.1f}" == "40 63 4.4"
    assert [figures(Roarer(width_mm=w)).tone_hz for w in (40, 100)] == pytest.approx([110, 38])


def test_the_tone_rises_by_twenty_percent_as_the_cord_flings_the_slat_back() -> None:
    moments, _ = run(PAGE)
    highest = 2 * max(abs(m.spin_hz) for m in moments)
    assert f"{highest:.0f}" == "84"
    assert highest / 70 == pytest.approx(1.2, abs=0.01)


def test_how_far_it_is_heard() -> None:
    reaches = [figures(Roarer(arm, width)).reach_m for arm, width in ((90, 60), (120, 60), (120, 40))]
    assert None not in reaches
    assert [round(r, -1) for r in reaches if r] == [130, 690, 1790]
    # The narrowest slat at the fastest lies beyond the measured points, the page's slat at the fastest does not.
    assert 2 / 0.060 < max(x for x, _ in FIGURE_6) < 2 / 0.040
    # A wide slat, slowly: under the threshold where the level was measured.
    assert figures(Roarer(60, 100)).reach_m is None


def test_the_threshold_is_the_standards_at_its_pitches_and_between_them_in_between() -> None:
    assert (threshold_db(63.0), threshold_db(80.0), threshold_db(100.0)) == (37.5, 31.5, 26.5)
    assert threshold_db(math.sqrt(63.0 * 80.0)) == pytest.approx(34.5)


def test_the_level_is_the_measured_one_at_both_ends_whatever_the_width() -> None:
    assert figures(Roarer(120)).level_db == 72
    assert figures(Roarer(72)).level_db == pytest.approx(60, abs=0.1)
    assert figures(Roarer(120, 40)).level_db == figures(Roarer(120, 100)).level_db


def test_the_line_runs_through_the_papers_points() -> None:
    offs = [1.6 * x - 5 - f for x, f in FIGURE_6]
    assert len(offs) == 12
    # The paper rounds its line: on the average it lies a turn and a half high.
    assert sum(offs) / 12 == pytest.approx(1.6, abs=0.1)
    assert max(map(abs, offs)) < 5.1


def test_the_papers_other_two_formulas_do_not_fit_its_figure() -> None:
    """Eq. (1) gives the page's slat 37 Hz; eq. (3) is eq. (2) multiplied by the string's 0.7 m where it had to be divided by it."""
    around = 2 * math.pi * 1.5
    assert f"{2 * 0.4 * around**0.9 * 0.06**-1.3 / (2 * math.pi):.0f}" == "37"
    assert round(1.6 * 0.7, 1) == 1.1
    # Out of eq. (3) the paper reads an edge at "about half the speed of the airstream".
    air = figures(PAGE).air_m_s
    assert (1.1 * air / 0.06 - 30) * 0.03 / air == pytest.approx(0.5, abs=0.1)
    assert round(1.6 / 0.7, 1) == 2.3


def test_the_doppler_shift_the_page_leaves_out() -> None:
    assert f"{100 * figures(PAGE).air_m_s / SOUND_M_S:.1f}" == "2.2"
    assert figures(PAGE).air_m_s == pytest.approx(2 * math.pi * 1.5 * PATH_M)


@pytest.mark.parametrize("roarer", [PAGE, *CORNERS])
def test_the_run_keeps_its_equation_of_motion(roarer: Roarer) -> None:
    """The spin is the twist's rate, and the spin's rate what the air and the cord give, by differences over the kept moments."""
    moments, _ = run(roarer)
    width, steady = roarer.width_mm / 1000, 2 * math.pi * figures(roarer).turns_hz
    inertia = 4.2 * 0.335 * width**3 / 12
    cord = 2.5e-5 * (roarer.cord_mm / 2.5) ** 4
    assert len(moments) == 3001
    assert moments[-1].t == pytest.approx(RUN_S)
    for before, now, after in zip(moments[500:1500:37], moments[501::37], moments[502::37], strict=False):
        gap = after.t - before.t
        assert (after.twist_turns - before.twist_turns) / gap == pytest.approx(now.spin_hz, abs=0.1)
        spin = 2 * math.pi * now.spin_hz
        air = 0.1 * 1.2 * 0.335 * width**4 * spin * (steady - abs(spin))
        push = (air - cord * 2 * math.pi * now.twist_turns) / inertia
        assert 2 * math.pi * (after.spin_hz - before.spin_hz) / gap == pytest.approx(push, rel=0.02, abs=1.0)


@pytest.mark.parametrize("roarer", [PAGE, *CORNERS])
def test_the_slat_coasts_past_what_the_air_can_hold_and_is_never_flung_faster_than_the_page_allows_for(
    roarer: Roarer,
) -> None:
    moments, reversals = run(roarer)
    shown = figures(roarer)
    assert reversals
    assert shown.wound_turns is not None
    assert shown.wound_turns > shown.hold_turns
    # Without inertia the cord at its furthest would drive the slat at (1 + √2)/2 of its steady turning; the page's scales allow 1.22.
    highest = max(abs(m.spin_hz) for m in moments) / shown.turns_hz
    assert 1.17 < highest < 1.22
    assert (1 + math.sqrt(2)) / 2 == pytest.approx(1.207, abs=1e-3)


def test_two_waves_leave_with_every_turn() -> None:
    moments, _ = run(PAGE)
    way = sum(abs(b.twist_turns - a.twist_turns) for a, b in pairwise(moments))
    assert moments[-1].waves == pytest.approx(2 * way, rel=1e-3)


def test_the_level_falls_with_the_fourth_power_of_the_turning_and_never_below_naught() -> None:
    moments, _ = run(PAGE)
    shown = figures(PAGE)
    assert min(m.level_db for m in moments) >= 0
    now = moments[600]
    assert now.level_db == pytest.approx(shown.level_db + 40 * math.log10(abs(now.spin_hz) / shown.turns_hz))


def test_a_thicker_cord_flings_it_back_sooner_and_a_soft_one_may_not_within_the_run() -> None:
    thin, thick = (figures(Roarer(cord_mm=c)) for c in CORDS_MM)
    assert thin.every_s is not None
    assert thick.every_s is not None
    assert thick.every_s < thin.every_s
    assert thin.hold_turns == pytest.approx(16 * thick.hold_turns)
    assert figures(Roarer(120, 100, 2)).every_s is None


@pytest.mark.parametrize("change", [{"arm_rpm": 59}, {"width_mm": 101}, {"cord_mm": 1.9}, {"cord_mm": math.nan}])
def test_what_is_out_of_bounds_is_refused(change: dict[str, float]) -> None:
    with pytest.raises(ValueError, match="must be"):
        Roarer(**change)


@pytest.mark.parametrize("code", CODES)
def test_every_language_states_the_same_figures(code: str) -> None:
    told = json.loads(words(code))["experiments"]
    page, cases = told["bullroarer"], told["checks"]["cases"]["bullroarer"]
    for part, stated in {
        ("model", "numbers"): ("90", "7.5 m/s", "60 mm", "35", "70 Hz", "88 %", "40 mm", "110 Hz", "100 mm", "38 Hz"),
        ("model", "cord_numbers"): ("40", "63", "4.4 s", "84 Hz", "70 Hz", *(("20 %",) if code == "en" else ())),
        ("model", "torque"): ("30",),
        ("computed", "motion"): ("30 s", "5 ms"),
        ("computed", "reach"): ("60 dB", "72", "120", "6 dB"),
        ("computed", "paper"): ("37", "70", "88 %"),
        ("computed", "left_out"): ("2.2 %",),
        ("sweet", "answer"): ("35", "70 Hz"),
        ("sweet", "far"): ("130 m", "120", "690 m", "1.8 km", "33.5 cm"),
    }.items():
        text = page[part[0]][part[1]]
        for figure in stated:
            assert figure in text, (code, part, figure)
    for key, figure in {
        "narrow": "59",
        "wide": "11",
        "drone": "70 Hz",
        "softer": "60 dB",
        "held": "40.1",
        "far": "448 m",
    }.items():
        assert figure in cases[key]["title"], (code, key)


def test_the_check_cases_hold() -> None:
    found = {r.key: r for r in results("bullroarer")}
    assert list(found) == ["narrow", "wide", "drone", "softer", "held", "far"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [key for key, r in found.items() if r.derived] == ["held", "far"]
