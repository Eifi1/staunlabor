"""The pole vault (the page ``polevault``): the figures its texts state, the account of the energy, the bent pole against the elastica's own integrals,
what a pole that does not fit does, the pole that does, the refusals and the check cases."""

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import polevault as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments.pole_vault import (
    BAR_M,
    BOX_M,
    FITTED_M_S,
    G0,
    HEAT,
    MEASURED,
    OVER_M,
    PARTS,
    RECORD_M,
    RECORD_RUN_M_S,
    RUN_S,
    STEP_S,
    TOUCHDOWN_M,
    UP_M_S,
    Moment,
    Vault,
    bare_height,
    bent,
    figures,
    matching_pole,
    measured_peak,
    pole_shape,
    running,
    takeoff_speed,
    trace,
)

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
PAGE = Vault()
FAST = Vault(run_m_s=10.3, grip_m=4.8, pole_pct=140.0, swing_m=1.3, swing_s=1.2, bar_m=6.2)
#: What the study states of its athlete: height, m, weight, kg, best, m, vaults; the chord, m; the speed at the top, m/s.
STUDY = ("1.80", "70", "4.90", "17")
STUDY_CHORD_M, STUDY_TOP_M_S = 3.0, 2.7


def energy(m: Moment) -> float:
    return m.y_m + (m.vx_m_s**2 + m.vy_m_s**2) / (2 * G0) + m.pole_m


def test_the_pages_vault() -> None:
    shown = figures(PAGE)
    said = f"{shown.run_m:.2f} {shown.bare_m:.2f} {shown.lost_m:.2f} {shown.work_m:.2f} {shown.heat_m:.2f} {shown.left_m:.2f}"
    assert said == "3.60 4.61 0.87 1.35 0.13 0.07"
    assert f"{shown.peak_m:.2f} {shown.stored_m:.2f} {shown.rigid_m:.2f}" == "4.88 1.65 0.94"
    assert shown.clears_m is not None
    assert math.floor(100 * shown.clears_m) == 467
    assert not shown.on_pole
    assert f"{shown.chord * PAGE.grip_m:.2f} {shown.work_m - shown.heat_m:.2f}" == "2.92 1.22"
    assert f"{math.sqrt(2 * G0 * shown.left_m):.1f}" == "1.2"
    assert (round(PAGE.run_m_s * 3.6), 100 * BAR_M, 100 * OVER_M, 100 * HEAT, 1 / STEP_S) == (30, 60, 20, 8, 200)
    assert (TOUCHDOWN_M, f"{G0:.2f}") == (1.01, "9.81")


@pytest.mark.parametrize("vault", [PAGE, FAST, replace(PAGE, pole_pct=95.0), replace(PAGE, swing_m=1.8, swing_s=0.8)])
def test_the_account_adds_up_all_the_way(vault: Vault) -> None:
    moments, shown = trace(vault), figures(vault)
    start = energy(moments[0])
    for m in moments:
        # A few millimetres: the step in which he lets go.
        assert energy(m) - m.work_m + m.heat_m == pytest.approx(start, abs=0.01)
    assert shown.bare_m - shown.lost_m + shown.work_m - shown.heat_m - shown.left_m == pytest.approx(
        shown.peak_m, abs=0.01
    )
    assert moments[-1].y_m <= 1 < moments[-2].y_m


def test_a_finer_step_changes_a_centimetre_at_most(monkeypatch: pytest.MonkeyPatch) -> None:
    before = figures(PAGE)
    monkeypatch.setattr("staunlabor.domain.experiments.pole_vault.STEP_S", 0.00125)
    after = figures(PAGE)
    assert before.peak_m == pytest.approx(after.peak_m, abs=0.01)
    assert before.clears_m == pytest.approx(after.clears_m, abs=0.01)


def test_the_takeoff_after_the_study_and_beyond_it() -> None:
    assert f"{takeoff_speed(FITTED_M_S):.2f}" == "7.05"
    assert f"{100 * takeoff_speed(FITTED_M_S) / FITTED_M_S:.0f}" == "84"
    assert takeoff_speed(10) / 10 == pytest.approx(takeoff_speed(FITTED_M_S) / FITTED_M_S)
    assert trace(PAGE)[0].vy_m_s == UP_M_S == 2.5
    # Slower than the study's competition run-up almost nothing is lost, as it measured.
    assert abs(figures(replace(PAGE, run_m_s=6.0)).lost_m) < 0.02


def test_hanging_only_costs_a_metre_and_a_half() -> None:
    hanging = figures(replace(PAGE, swing_m=0.0))
    assert hanging.work_m == 0
    assert f"{hanging.peak_m:.2f} {figures(PAGE).peak_m - hanging.peak_m:.2f}" == "3.39 1.49"


def test_a_pole_that_does_not_fit() -> None:
    stiff, soft = figures(replace(PAGE, pole_pct=108.0)), figures(replace(PAGE, pole_pct=95.0))
    assert stiff.clears_m is None
    assert soft.on_pole
    assert soft.clears_m is not None
    assert soft.clears_m < PAGE.bar_m
    # The same with too high and too low a grip.
    assert figures(replace(PAGE, grip_m=4.8)).clears_m is None
    assert figures(replace(PAGE, grip_m=4.0)).on_pole


def test_the_pole_that_fits() -> None:
    assert matching_pole(PAGE) == 102 == matching_pole(replace(PAGE, pole_pct=150.0))
    best = figures(PAGE).clears_m
    assert best is not None
    for pct in range(80, 181, 5):
        assert (figures(replace(PAGE, pole_pct=float(pct))).clears_m or 0) <= best
    # None fits so high a grip: he keeps his.
    assert matching_pole(replace(PAGE, grip_m=5.2, pole_pct=133.0)) == 133


def test_the_records_runup() -> None:
    shown = figures(FAST)
    assert (RECORD_M, RECORD_RUN_M_S, FAST.run_m_s) == (6.31, 10.3, 10.3)
    assert f"{bare_height(RECORD_RUN_M_S):.2f}" == "6.42"
    assert shown.clears_m is not None
    assert math.floor(100 * shown.clears_m) == 622
    assert shown.clears_m >= FAST.bar_m
    assert matching_pole(FAST) == FAST.pole_pct


def test_height_over_speed() -> None:
    assert MEASURED == (0.54, 0.21)
    assert f"{measured_peak(8.4):.2f}" == "4.75"
    h = 1e-5
    assert f"{(bare_height(8.4 + h) - bare_height(8.4 - h)) / (2 * h):.2f}" == "0.86"


@pytest.mark.parametrize("chord", [0.999, 0.9, 0.71, 0.5, 0.2])
def test_the_bent_pole_against_its_integrals(chord: float) -> None:
    k, push, stored = bent(chord)
    n = 2000
    roots = [math.sqrt(1 - (k * math.sin((i + 0.5) * math.pi / 2 / n)) ** 2) for i in range(n)]
    big_k, big_e = (sum(values) * math.pi / 2 / n for values in ([1 / r for r in roots], roots))
    assert 2 * big_e / big_k - 1 == pytest.approx(chord, abs=1e-10)
    assert push == pytest.approx((2 * big_k / math.pi) ** 2, rel=1e-10)
    # The energy is the work of the push along the way the chord has shortened.
    way = [1 - (1 - chord) * (i + 0.5) / 400 for i in range(400)]
    assert stored == pytest.approx(sum(bent(c)[1] for c in way) * (1 - chord) / 400, rel=1e-5)


def test_a_straight_pole_and_the_drawn_one() -> None:
    assert bent(1.0) == (0.0, 1.0, 0.0)
    assert f"{bent(0.71)[1]:.2f}" == "1.17"
    for chord in (1.0, 0.9, 0.67, 0.4):
        shape = pole_shape(chord)
        assert len(shape) == PARTS + 1
        # It ends where the chord ends.
        assert shape[-1] == pytest.approx((chord, 0), abs=5e-4)
        assert all(y >= -5e-4 for _, y in shape)


def test_the_runup_leads_to_the_takeoff() -> None:
    last, first = running(PAGE, 0), trace(PAGE)[0]
    assert last.x_m == first.x_m == pytest.approx(-math.sqrt(4.4**2 - (2.11 + BOX_M) ** 2))
    assert first.x_m - running(PAGE, -RUN_S).x_m == pytest.approx(8.4 * RUN_S)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"run_m_s": 4.9}, "run_m_s must be 5 to 10.5"),
        ({"grip_m": math.nan}, "grip_m must be 3.2 to 5.2"),
        ({"pole_pct": 181.0}, "pole_pct must be 80 to 180"),
        ({"swing_m": -0.1}, "swing_m must be 0 to 1.8"),
        ({"swing_s": 0.0}, "swing_s must be 0.6 to 2"),
        ({"bar_m": math.inf}, "bar_m must be 2 to 6.5"),
    ],
)
def test_it_refuses_what_the_page_does_not_give(change: dict[str, float], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


@pytest.mark.parametrize("t", [-0.31, 0.01, math.nan])
def test_it_refuses_a_moment_outside_the_runup(t: float) -> None:
    with pytest.raises(ValueError, match="t_s must be"):
        running(PAGE, t)


def test_the_checks_hold_and_have_the_values_the_docs_state() -> None:
    held = {r.key: r for r in results("polevault")}
    assert all(r.deviation <= r.tolerance for r in held.values())
    assert [r.key for r in held.values() if r.derived] == ["bent"]
    said = {
        "run": "5.10 5.10",
        "takeoff": "3.77 3.73",
        "chord": "3.00 2.92",
        "arms": "1.40 1.22",
        "peak": "4.75 4.88",
        "bent": "1.17 1.17",
    }
    assert {key: f"{r.expected:.2f} {r.measured:.2f}" for key, r in held.items()} == said
    quotes = " ".join(source.quote for case in checks.CASES for source in case.sources)
    for figure in (".379", ".59", ".200", "–.28", ".540", ".21", "29%", "3.0 m", "5.10 m"):
        assert figure in quotes


@pytest.mark.parametrize("code", CODES)
def test_the_figures_stand_in_every_language(code: str) -> None:
    own = json.loads((LOCALES / f"exhibits/polevault/{code}.json").read_text(encoding="utf8"))["experiments"][
        "polevault"
    ]
    card = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf8"))["experiments"]["exhibits"]["polevault"]
    comma = code in ("es", "fr", "it", "hu")

    def has(text: str, *figures_: str) -> None:
        for figure in figures_:
            assert (figure.replace(".", ",") if comma else figure) in text, f"{code}: {figure}"

    model, computed, sweet = own["model"], own["computed"], own["sweet"]
    has(card["summary"], "4.61")
    has(model["numbers"], "4.61", "0.87", "1.35", "0.13", "0.07", "4.88", "1.65")
    has(model["arms"], "3.39", "1.49")
    has(model["fit"], "102", "4.67", "108", "95")
    has(
        model["study"],
        *STUDY,
        "8.4",
        "4.75",
        str(STUDY_CHORD_M),
        "1.40",
        "4.88",
        "2.92",
        "1.22",
        str(STUDY_TOP_M_S),
        "1.2",
    )
    has(model["chosen"], "20")
    has(computed["pole"], "29", "1.17")
    has(computed["steps"], "8", "7", "10")
    has(computed["takeoff"], "8.4", "7.05", "2.5", "84")
    has(sweet["answer"], "8.4", "4.61", "4.75", "0.86", "0.54")
    has(sweet["record"], "6.31", "10.3", "6.42", "4.80", "140", "6.22")
    has(sweet["bend"], "0.94")
    has(own["symbols"]["h0"], "1.01")
    has(own["symbols"]["g"], "9.81")
    has(own["play"]["run_m_s_hint"], "8.4", "30")
    has(own["play"]["bar_m_hint"], "60")
