"""The hand through the board: the engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the two boards of the study and the one turned the wrong way,
2.45, 7.5 and 11.7 J; the knock that leaves 63 % of the energy; 3.65 m/s for the page's board, 6.38 and 7.98 for the others;
the push of 100 N that saves 0.39 m/s, the 500 N that do it alone; the time; the swing against a step-by-step run; the
refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import board_break as e
from staunlabor.domain.experiments import karate_figures, karate_motion

pytestmark = pytest.mark.unit

PAGE = e.Blow()
WORDS = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/karate/de-CH.json"
#: JSTOR Daily on Feld, McNair and Wilk: the hand's speed for wood and for concrete, m/s, and how much harder bone is to break.
FELD_WOOD_M_S, FELD_CONCRETE_M_S, BONE_TO_CONCRETE = 6.1, 10.6, 50


def test_the_page_opens_with_a_hand_of_580_grams_too_slow_at_3_m_s():
    f = karate_figures(PAGE)
    assert (PAGE.hand_kg, PAGE.speed_m_s, PAGE.push_n, PAGE.grain) == (0.58, 3.0, 0.0, "wide")
    assert (e.WIDTH_M, e.TEST_SPAN_M, e.TEST_THICK_M) == (0.29, 0.26, 0.019)
    assert not f.breaks and f.after_m_s == 0.0
    assert f"{f.peak_mm:.2f} of {f.break_mm:.2f}" == "4.03 of 4.90"
    assert f"{f.carried_j:.2f} {f.kept_j:.2f} {f.lost_j:.2f}" == "2.61 1.66 0.95"


def test_the_boards_break_as_the_study_s_figure_shows():
    wide, narrow, along = (karate_figures(replace(PAGE, grain=g)) for g in ("wide", "narrow", "along"))
    assert wide.force_n == pytest.approx(1000) and wide.break_mm == pytest.approx(4.9)
    assert narrow.force_n == pytest.approx(2000) and narrow.break_mm == pytest.approx(7.5)
    assert along.force_n == pytest.approx(10_403) and f"{along.break_mm:.1f}" == "2.3"
    assert [f"{f.stored_j:.2f}" for f in (wide, narrow, along)] == ["2.45", "7.50", "11.72"]
    # The study: "an incorrectly orientated board required five times the magnitude of force".
    assert 4.9 < 10.403 / 2.108 < 5.0 and 5.1 < along.force_n / narrow.force_n < 5.3


def test_the_boards_strengths_lie_where_the_wood_handbook_puts_wood_across_the_grain():
    """Table 5-5a: dry radiata pine along the grain, 80.7 MPa and 10.2 GPa; page 5-29: across it 4 to 10 % of the bending
    strength and 4 to 12 % of the stiffness."""
    for grain, strong, stiff in (("wide", "3.7", "0.45"), ("narrow", "7.5", "0.59")):
        wood = e.WOODS[grain]  # type: ignore[index]
        assert f"{wood.strength_pa / 1e6:.1f}" == strong and f"{wood.modulus_pa / 1e9:.2f}" == stiff
        assert 0.04 < wood.strength_pa / 80.7e6 < 0.10
        assert 0.04 < wood.modulus_pa / 10.2e9 < 0.12


def test_strength_and_bend_follow_the_formulas_of_the_bending_test():
    blow = replace(PAGE, grain="narrow", span_cm=33.0, thick_mm=12.0)
    f, wood = karate_figures(blow), e.WOODS["narrow"]
    assert 3 * f.force_n * 0.33 / (2 * 0.29 * 0.012**2) == pytest.approx(wood.strength_pa, rel=1e-12)
    inertia = 0.29 * 0.012**3 / 12
    assert f.force_n * 0.33**3 / (48 * wood.modulus_pa * inertia) == pytest.approx(f.break_mm / 1000, rel=1e-12)
    assert f.stiffness_n_mm * f.break_mm == pytest.approx(f.force_n)
    # Twice the span of a board: half the force, four times the bend, twice the work.
    short, long = karate_figures(replace(PAGE, span_cm=20.0)), karate_figures(replace(PAGE, span_cm=40.0))
    assert short.force_n / long.force_n == pytest.approx(2) and long.break_mm / short.break_mm == pytest.approx(4)
    assert long.stored_j / short.stored_j == pytest.approx(2)


def test_the_knock_leaves_63_percent_of_the_energy_and_all_of_the_momentum():
    f = karate_figures(replace(PAGE, speed_m_s=6.1))
    assert f"{f.board_kg:.3f}" == "0.334" and f"{e.DENSITY_KG_M3 * 0.29 * 0.26 * 0.019:.2f}" == "0.69"
    assert f"{100 * f.kept:.0f}" == "63"
    joint = 0.58 * 6.1 / (0.58 + f.board_kg)
    assert (0.58 + f.board_kg) * joint**2 / 2 == pytest.approx(f.kept_j, rel=1e-12)
    assert f.kept_j + f.lost_j == pytest.approx(f.carried_j, rel=1e-12)
    # 17/35 is the slowly bent beam's: its shape's square summed over the span.
    steps = 20_000
    shape = [3 * s - 4 * s**3 for s in ((k + 0.5) / steps / 2 for k in range(steps))]
    assert sum(x * x for x in shape) / steps == pytest.approx(e.MOVING, rel=1e-7)


def test_the_slowest_hand_that_breaks_the_board():
    assert [f"{karate_figures(replace(PAGE, grain=g)).least_m_s:.2f}" for g in ("wide", "narrow", "along")] == [
        "3.65",
        "6.38",
        "7.98",
    ]
    for grain in ("wide", "narrow", "along"):
        blow = replace(PAGE, grain=grain, push_n=60.0)
        least = karate_figures(blow).least_m_s
        assert karate_figures(replace(blow, speed_m_s=least)).breaks
        assert karate_figures(replace(blow, speed_m_s=least * (1 + 1e-9))).breaks
        assert not karate_figures(replace(blow, speed_m_s=least * (1 - 1e-9))).breaks


def test_twice_the_speed_is_four_times_the_energy_and_a_push_adds_little():
    slow, fast = karate_figures(PAGE), karate_figures(replace(PAGE, speed_m_s=6.0))
    assert fast.kept_j == pytest.approx(4 * slow.kept_j)
    pushed = karate_figures(replace(PAGE, push_n=100.0))
    assert f"{pushed.push_j:.2f}" == "0.49"
    assert f"{pushed.least_m_s:.2f} {pushed.alone_m_s:.2f}" == "3.26 3.65"
    assert f"{pushed.alone_m_s - pushed.least_m_s:.2f}" == "0.39"


def test_a_push_alone_has_to_be_half_the_breaking_force_set_on_at_once():
    f = karate_figures(replace(PAGE, speed_m_s=0.0))
    assert f.least_push_n == pytest.approx(500)
    assert karate_figures(replace(PAGE, speed_m_s=0.0, push_n=500.0)).breaks
    assert not karate_figures(replace(PAGE, speed_m_s=0.0, push_n=499.0)).breaks
    assert f"{500 / 9.80665:.0f} {1000 / 9.80665:.0f}" == "51 102"
    # At 3 m/s, 162 N are missing.
    assert f"{karate_figures(PAGE).least_push_n:.0f}" == "162"
    assert karate_figures(replace(PAGE, push_n=162.0)).breaks


def test_it_is_over_in_thousandths_of_a_second():
    f = karate_figures(replace(PAGE, speed_m_s=5.0))
    assert f.breaks and f"{f.bend_ms:.1f} {f.after_m_s:.1f}" == "1.7 2.2"
    assert f"{f.carried_j:.2f} {f.kept_j:.2f}" == "7.25 4.60"
    assert f"{karate_figures(PAGE).bend_ms:.1f} {karate_figures(PAGE).end_ms:.1f}" == "3.3 6.6"


def test_feld_and_his_colleagues_wood_takes_as_much_and_their_concrete_less():
    """JSTOR Daily: 500 N and a centimetre for wood, 2500 to 3000 N and a millimetre for concrete; 6.1 and 10.6 m/s;
    bone "fifty times harder to break" than concrete."""
    assert 500 * 0.01 / 2 == 2.5
    assert (2500 * 0.001 / 2, 3000 * 0.001 / 2) == (1.25, 1.5)
    assert karate_figures(PAGE).least_m_s < FELD_WOOD_M_S < FELD_CONCRETE_M_S
    words = json.loads(WORDS.read_text(encoding="utf-8"))["experiments"]["karate"]
    real = words["model"]["real"].replace("\u00a0", " ")
    assert f"auf {FELD_WOOD_M_S} m/s, für Beton auf {FELD_CONCRETE_M_S} m/s" in real
    assert BONE_TO_CONCRETE == 50 and "fünfzigmal schwerer zu brechen als Beton" in words["sweet"]["hand"]


@pytest.mark.parametrize(
    "blow",
    [
        PAGE,
        replace(PAGE, speed_m_s=5.0),
        replace(PAGE, push_n=700.0, speed_m_s=1.0),
        replace(PAGE, push_n=1000.0, thick_mm=10.0),
    ],
)
def test_the_swing_is_the_one_a_step_by_step_run_finds(blow: e.Blow):
    """``(m + M)·x″ = P − k·x`` from the knock on, by the velocity Verlet rule in steps of 50 ns."""
    f = karate_figures(blow)
    both, stiff = blow.hand_kg + f.board_kg, 1000 * f.stiffness_n_mm
    x, v, dt, t, most = 0.0, blow.hand_kg * blow.speed_m_s / both, 5e-8, 0.0, 0.0
    until = f.bend_ms / 1000
    a = blow.push_n / both
    while t < until:
        x += v * dt + a * dt * dt / 2
        new = (blow.push_n - stiff * x) / both
        v += (a + new) * dt / 2
        a, t, most = new, t + dt, max(most, x)
    assert 1000 * most == pytest.approx(min(f.peak_mm, f.break_mm), rel=1e-3)
    if f.breaks:
        assert v == pytest.approx(f.after_m_s, rel=1e-2)
        assert karate_motion(blow, f.bend_ms).bend_mm == pytest.approx(f.break_mm)


def test_the_hand_comes_touches_bends_and_goes_through_or_back():
    through, back = replace(PAGE, speed_m_s=5.0), PAGE
    f, g = karate_figures(through), karate_figures(back)
    assert f.start_ms == -2.0 and karate_motion(through, -2.0) == e.Moment(-10.0, 0.0, False)
    assert karate_motion(through, 0.0).hand_mm == 0.0
    assert not karate_motion(through, 0.99 * f.bend_ms).broken and karate_motion(through, f.bend_ms).broken
    assert karate_motion(through, f.end_ms).hand_mm == pytest.approx(f.break_mm + f.after_m_s * 4.0)
    assert karate_motion(back, g.bend_ms).bend_mm == pytest.approx(g.peak_mm)
    assert karate_motion(back, g.end_ms).bend_mm == pytest.approx(0, abs=1e-9)
    # A hand that only lies there does nothing.
    still = karate_figures(replace(PAGE, speed_m_s=0.0))
    assert (still.peak_mm, still.bend_ms, still.end_ms, still.start_ms) == (0.0, 0.0, 0.0, -4.0)


def test_the_engine_refuses_what_no_exhibit_can_be():
    for change, words in (
        ({"grain": "oak"}, "wide, narrow or along"),
        ({"span_cm": 14.0}, "15 to 40 cm"),
        ({"thick_mm": 31.0}, "10 to 30 mm"),
        ({"hand_kg": 0.2}, r"0\.3 to 1\.5 kg"),
        ({"speed_m_s": math.nan}, "0 to 14 m/s"),
        ({"push_n": -1.0}, "0 to 1000 N"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(PAGE, **change)  # type: ignore[arg-type]
    for at in (-3.4, 6.7, math.nan):
        with pytest.raises(ValueError, match="end of what is shown"):
            karate_motion(PAGE, at)


def test_the_six_checks_hold_and_are_the_ones_their_words_state():
    found = {r.key: r for r in results("karate")}
    assert list(found) == ["centre", "work", "thick", "knock", "least", "press"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [r.derived for r in found.values()] == [False, False, True, True, True, True]
    assert [f"{r.expected:.2f}" for r in found.values()] == ["977.00", "2.50", "3462.60", "3.94", "3.65", "500.00"]
    assert f"{100 * found['centre'].deviation:.1f} {100 * found['work'].deviation:.0f}" == "2.4 2"
    assert found["thick"].setting["thick_mm"] == 25.0 and found["knock"].setting["speed_m_s"] == 6.1
    assert found["press"].setting["push_n"] == 500.0 and found["press"].setting["speed_m_s"] == 0.0


def test_the_study_s_boards_spread_by_a_quarter_and_a_third():
    """Ackland and Paterson 2006, table 1: mean and range of three boards each, in kN; one board pressed in its middle."""
    wide, narrow = (1.319, 0.342), (2.018, 0.635)
    assert f"{wide[1] / wide[0]:.2f} {narrow[1] / narrow[0]:.2f}" == "0.26 0.31"
    assert karate_figures(PAGE).force_n / 1000 < wide[0]
    # Of three with that mean and range none lies below mean − 2/3 · range: the figure's 1.0 kN is no board of the edge's.
    assert f"{wide[0] - 2 / 3 * wide[1]:.2f}" == "1.09"
