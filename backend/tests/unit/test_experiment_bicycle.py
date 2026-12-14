"""The bicycle that steers itself: the engine against the benchmark paper's
printed matrices and eigenvalues, the two-mass-skate bicycle against its own
closed forms, the time loop against the roots, every figure the page states,
and its checks.

Every number in the page's prose (`experiments.bicycle.*`) and in its check
cases' words (`experiments.checks.cases.bicycle.*`) is asserted here.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import bicycle as e
from staunlabor.domain.experiments import bicycle_figures, bicycle_stable, run_bicycle

pytestmark = pytest.mark.unit

ROOT = Path(__file__).resolve().parents[3]
B = e.BENCHMARK

#: The paper's (6.1)–(6.4), fourteen decimals.
PRINTED = {
    "m": ((80.81722, 2.31941332208709), (2.31941332208709, 0.29784188199686)),
    "k0": ((-80.95, -2.59951685249872), (-2.59951685249872, -0.80329488458618)),
    "k2": ((0.0, 76.59734589573222), (0.0, 2.65431523794604)),
    "c1": ((0.0, 33.86641391492494), (-0.85035641456978, 1.68540397397560)),
}

#: The paper's Table 2(b) and (c): the weave's real and imaginary parts, the
#: capsize and the castering roots, at 1 to 10 m/s (the castering also at 0).
WEAVE = (
    (3.52696170990070, 0.80774027519930),
    (2.68234517512745, 1.68066296590675),
    (1.70675605663975, 2.31582447384325),
    (0.41325331521125, 3.07910818603206),
    (-0.77534188219585, 4.46486771378823),
    (-1.52644486584142, 5.87673060598709),
    (-2.13875644258362, 7.19525913329805),
    (-2.69348683581097, 8.46037971396931),
    (-3.21675402252485, 9.69377351531791),
    (-3.72016840437287, 10.90681139476287),
)
REAL = (
    (-3.13164324790656, -5.53094371765393),
    (-3.13423125066578, -7.11008014637442),
    (-3.07158645641514, -8.67387984831735),
    (-2.63366137253667, -10.35101467245920),
    (-1.42944427361326, -12.15861426576447),
    (-0.32286642900409, -14.07838969279822),
    (-0.00406690076970, -16.08537123098026),
    (0.10268170574766, -18.15788466125262),
    (0.14327879765713, -20.27940894394569),
    (0.15790184030917, -22.43788559040858),
    (0.16105338653172, -24.62459635017404),
)


def test_the_matrices_are_the_paper_s_to_its_fourteen_decimals():
    mats = e.matrices(B)
    for name, printed in PRINTED.items():
        ours = getattr(mats, name)
        for i in range(2):
            for j in range(2):
                assert ours[i][j] == pytest.approx(printed[i][j], abs=1e-13), (name, i, j)


def test_the_roots_are_the_paper_s_table_at_every_speed_from_0_to_10_m_s():
    # At standstill, ±3.13 and ±5.53: two inverted pendulums.
    assert [r[0] for r in e.eigenvalues(B, 0.0)] == pytest.approx(
        [5.53094371765393, 3.13164324790656, -3.13164324790656, -5.53094371765393], abs=1e-12
    )
    for v in range(1, 11):
        m = e.modes(B, float(v))
        weave_re, weave_im = WEAVE[v - 1]
        assert m.weave == pytest.approx((weave_re, weave_re), abs=1e-12)
        assert m.weave_im == pytest.approx(weave_im, abs=1e-12)
        assert (m.capsize, m.castering) == pytest.approx(REAL[v], abs=1e-12)


def test_the_roots_solve_the_quartic_and_add_and_multiply_to_its_coefficients():
    for v in (0.0, 0.3, 2.5, 4.3, 6.03, 9.0):
        a4, a3, a2, a1, a0 = e.characteristic(B, v)
        roots = [complex(*r) for r in e.eigenvalues(B, v)]
        assert -sum(roots).real == pytest.approx(a3 / a4, rel=1e-12, abs=1e-12)
        assert math.prod(roots).real == pytest.approx(a0 / a4, rel=1e-12)
        for z in roots:
            assert abs(a4 * z**4 + a3 * z**3 + a2 * z**2 + a1 * z + a0) < 1e-9 * a4 * max(1.0, abs(z)) ** 4


def test_the_weave_capsize_and_double_root_speeds_are_the_paper_s():
    (lo, hi), *rest = e.stable_band(B)
    assert not rest
    assert lo == pytest.approx(4.29238253634111, abs=1e-13)
    assert hi == pytest.approx(6.02426201538837, abs=1e-13)
    # At the capsize edge a root passes through naught: the quartic's last
    # coefficient changes its sign there, Routh and Hurwitz's last condition.
    assert e.characteristic(B, 6.0)[4] > 0 > e.characteristic(B, 6.05)[4]
    # The page's words: 4.29 and 6.02 m/s, 15.5 and 21.7 km/h.
    assert (round(lo, 2), round(hi, 2), round(lo * 3.6, 1), round(hi * 3.6, 1)) == (4.29, 6.02, 15.5, 21.7)
    # The weave oscillates from 0.68 m/s on, the double root vd = 0.68428 m/s.
    assert e.modes(B, 0.684).weave_im == 0.0 < e.modes(B, 0.685).weave_im
    assert round(0.68428307889246, 2) == 0.68
    # Below it, two real positive roots: no wobble, a fall like a stick's.
    weave = e.modes(B, 0.5).weave
    assert weave[0] > weave[1] > 0


def test_routh_and_hurwitz_say_what_the_roots_say():
    for i in range(0, 1001, 7):
        v = i / 100
        if min(abs(v - 4.2924), abs(v - 6.0243)) < 0.005:
            continue
        roots = e.eigenvalues(B, v)
        assert bicycle_stable(B, v) == (max(r[0] for r in roots) < 0), v


def test_the_verdicts_and_the_slowest_motion_the_page_states():
    assert [e.verdict(e.modes(B, v)) for v in (0.0, 2.0, 4.2, 4.3, 5.0, 6.0, 6.1, 7.0, 10.0)] == [
        "falls",
        "falls",
        "falls",
        "steers",
        "steers",
        "steers",
        "topples",
        "topples",
        "topples",
    ]
    at5 = bicycle_figures(B, 5.0)
    assert at5.verdict == "steers" and at5.band == pytest.approx((4.29238253634111, 6.02426201538837))
    # At 5 m/s the capsize is the slowest motion, gone to 1/e in 3.1 s; at 7 m/s
    # it grows e-fold in 9.7 s; the weave swings in 1.41 s.
    assert at5.rate_per_s == e.modes(B, 5.0).capsize and round(at5.time_s, 1) == 3.1
    at7 = bicycle_figures(B, 7.0)
    assert at7.rate_per_s > 0 and round(at7.time_s, 1) == 9.7
    assert round(2 * math.pi / e.modes(B, 5.0).weave_im, 2) == 1.41


def test_the_wheels_spin_enters_through_s_r_and_s_f_alone():
    assert e.spin_coefficients(B) == pytest.approx((0.4, 0.8), abs=1e-15)
    spinless = e.without_spin(B)
    assert e.spin_coefficients(spinless) == (0.0, 0.0)
    assert spinless.rear.diameter_kg_m2 == B.rear.diameter_kg_m2 and spinless.front.radius_m == B.front.radius_m
    # The mass matrix and gravity's stiffness do not see the spin.
    assert e.matrices(spinless).m == e.matrices(B).m and e.matrices(spinless).k0 == e.matrices(B).k0


def test_without_its_wheels_spin_or_with_a_trail_ahead_of_the_axis_the_benchmark_steers_itself_at_no_speed():
    assert e.stable_band(e.without_spin(B)) == ()
    assert e.stable_band(replace(B, trail_m=-0.009)) == ()
    for i in range(0, 301):
        assert not bicycle_stable(e.without_spin(B), i / 10)


def test_without_trail_the_benchmark_keeps_a_narrow_band():
    ((lo, hi),) = e.stable_band(replace(B, trail_m=0.0))
    assert (round(lo, 2), round(hi, 2)) == (2.93, 3.13)


def _skate_by_hand() -> e.Matrices:
    """The supplement's (7.1)–(7.4) for the two-mass skate, written out again."""
    lam, w, mb, xb, zb, mh, xh, zh = math.radians(5), 1.0, 10.0, 1.2, -0.4, 1.0, 1.02, -0.2
    uh = (xh - w) * math.cos(lam) - zh * math.sin(lam)
    wbar = w / math.cos(lam)
    return e.Matrices(
        m=((mb * zb**2 + mh * zh**2, -mh * uh * zh), (-mh * uh * zh, mh * uh**2)),
        c1=((0.0, -(mb * xb * zb + mh * xh * zh) / wbar), (0.0, mh * uh * xh / wbar)),
        k0=((mb * zb + mh * zh, -mh * uh), (-mh * uh, -mh * uh * math.sin(lam))),
        k2=((0.0, -(mb * zb + mh * zh) / wbar), (0.0, mh * uh / wbar)),
    )


def test_the_skate_s_matrices_are_the_supplement_s_closed_forms():
    ours, hand = e.matrices(e.SKATE), _skate_by_hand()
    for name in ("m", "c1", "k0", "k2"):
        for i in range(2):
            for j in range(2):
                assert getattr(ours, name)[i][j] == pytest.approx(getattr(hand, name)[i][j], rel=1e-12, abs=1e-15)


def test_the_skate_steers_itself_from_2_84_m_s_on_and_at_every_speed_above():
    ((lo, hi),) = e.stable_band(e.SKATE)
    assert round(lo, 2) == 2.84 and hi == e.SPEED_MAX_M_S
    assert all(bicycle_stable(e.SKATE, v) for v in (10.0, 30.0, 100.0, 1000.0))
    assert e.spin_coefficients(e.SKATE) == (0.0, 0.0) and e.SKATE.trail_m == 0.0
    # Its front mass lies lower than the rear's and ahead of the steer axis.
    assert e.SKATE.fork.z_m > e.SKATE.frame.z_m and e._front_assembly(e.SKATE).u > 0
    # So does the benchmark's front assembly, a little ahead of its axis.
    assert e._front_assembly(B).u > 0


# ── the time loop ────────────────────────────────────────────────────────────


def test_pushed_at_5_m_s_it_steers_into_its_lean_and_rolls_on_upright_in_a_new_direction():
    r = run_bicycle(B, 5.0, 20.0)
    assert r.fallen_s is None
    lean_peak = max(range(len(r.t)), key=lambda i: r.lean_deg[i])
    steer_peak = max(range(len(r.t)), key=lambda i: r.steer_deg[i])
    # The lean to the right peaks at 6.0° after 0.36 s; the steer, to the
    # right too, at 6.6° after 0.40 s.
    assert (round(r.t[lean_peak], 2), round(r.lean_deg[lean_peak], 1)) == (0.36, 6.0)
    assert (round(r.t[steer_peak], 2), round(r.steer_deg[steer_peak], 1)) == (0.4, 6.6)
    assert all(s >= 0 for s in r.steer_deg[: steer_peak + 1])
    # Upright again, 17° off its first heading after 20 s.
    assert abs(r.lean_deg[-1]) < 0.05 and round(r.heading_deg[-1]) == 17


def test_the_lean_dies_away_at_the_slowest_root_s_rate():
    # Late, when the weave (−0.78/s) has long gone and the capsize (−0.32/s) is left.
    r = run_bicycle(B, 5.0, 30.0)
    at = {round(t, 2): lean for t, lean in zip(r.t, r.lean_deg, strict=True)}
    rate = math.log(abs(at[30.0]) / abs(at[25.0])) / 5
    assert rate == pytest.approx(e.modes(B, 5.0).capsize, rel=1e-3)


def test_too_slow_it_falls_and_too_fast_it_topples_slowly():
    assert round(run_bicycle(B, 2.0, 5.0).fallen_s, 2) == 0.68
    toppled = run_bicycle(B, 7.0, 60.0)
    assert toppled.fallen_s is not None and toppled.fallen_s > 20
    assert run_bicycle(B, 0.0, 2.0).fallen_s is not None
    # Falling, the run stops at 30° of lean or 45° of steer, its last sample.
    last = run_bicycle(B, 2.0, 5.0)
    assert abs(last.lean_deg[-1]) >= 30 or abs(last.steer_deg[-1]) >= 45


def test_the_step_is_fine_enough():
    coarse, fine = run_bicycle(B, 5.0, 5.0), run_bicycle(B, 5.0, 5.0, step_s=5e-4)
    assert coarse.lean_deg[-1] == pytest.approx(fine.lean_deg[-1], abs=1e-9)
    assert coarse.y_m[-1] == pytest.approx(fine.y_m[-1], abs=1e-9)


def test_the_page_s_push_start_and_stops():
    assert (e.PUSH_RAD_S, e.START_SPEED_M_S) == (0.5, 5.0)
    assert (round(math.degrees(e.FALL_LEAN_RAD)), round(math.degrees(e.FALL_STEER_RAD))) == (30, 45)
    assert e.BENCHMARK_G == 9.81 and e.SPEED_MAX_M_S == 10.0
    # The band's scan in steps of 0.01 m/s, each edge halved fifty times; the
    # time loop's step a millisecond.
    assert e.SPEED_MAX_M_S / e.SCAN_STEPS == 0.01 and e.HALVINGS == 50 and e.STEP_S == 1e-3


@pytest.mark.parametrize(
    ("make", "words"),
    [
        (lambda: replace(B, trail_m=0.6), "trail"),
        (lambda: replace(B, wheelbase_m=0.1), "wheelbase"),
        (lambda: replace(B, steer_tilt_rad=math.pi / 2), "tilts"),
        (lambda: replace(B, gravity_m_s2=0.0), "gravity"),
        (lambda: e.Wheel(radius_m=0.3, mass_kg=2.0, diameter_kg_m2=0.06, axle_kg_m2=0.2), "twice"),
        (lambda: e.Wheel(radius_m=0.0, mass_kg=0.0, diameter_kg_m2=0.1, axle_kg_m2=0.1), "skate"),
        (lambda: e.Wheel(radius_m=3.0, mass_kg=2.0, diameter_kg_m2=0.06, axle_kg_m2=0.1), "radius"),
        (lambda: e.Body(x_m=0.3, z_m=0.1, mass_kg=1.0, xx_kg_m2=0, xz_kg_m2=0, zz_kg_m2=0), "ground"),
        (lambda: e.Body(x_m=0.3, z_m=-0.5, mass_kg=-1.0, xx_kg_m2=0, xz_kg_m2=0, zz_kg_m2=0), "mass"),
        (lambda: e.Body(x_m=0.3, z_m=-0.5, mass_kg=1.0, xx_kg_m2=1, xz_kg_m2=2, zz_kg_m2=1), "principal"),
        (lambda: replace(e.SKATE, fork=replace(e.SKATE.fork, mass_kg=0.0)), "front assembly"),
        (lambda: run_bicycle(B, 10.5, 1.0), "rolls"),
        (lambda: e.polynomial_roots((0.0, 1.0)), "leading"),
    ],
)
def test_the_engine_refuses_what_is_no_such_bicycle(make, words: str):
    with pytest.raises(ValueError, match=words):
        make()


# ── the checks and their words ───────────────────────────────────────────────


@pytest.fixture(scope="module")
def results() -> dict[str, checks.Result]:
    return {r.key: r for r in checks.results("bicycle")}


def test_every_case_holds_within_its_tolerance(results: dict[str, checks.Result]) -> None:
    assert set(results) == {"weave", "capsize", "slowest", "matrix", "no_spin", "skate"}
    for r in results.values():
        assert r.deviation <= r.tolerance, r.key


def test_the_figures_the_cases_words_state(results: dict[str, checks.Result]) -> None:
    assert f"{results['weave'].deviation:.0e}" == "2e-15"
    assert f"{results['capsize'].deviation:.0e}" == "3e-16"
    assert f"{results['slowest'].deviation:.0e}" == "1e-15"
    assert round(1 / abs(results["slowest"].expected), 1) == 3.1
    matrix = results["matrix"]
    assert matrix.deviation == 0.0 and f"{matrix.expected:.12f}" == "76.597345895732"
    assert matrix.measured == 76.59734589573222
    assert e.spin_coefficients(B)[0] + e.spin_coefficients(B)[1] == pytest.approx(1.2, abs=1e-15)
    whole = e._whole(B)
    assert (whole.mass, round(whole.mass * whole.z, 10)) == (94.0, -80.95)
    assert results["no_spin"].measured == 0.0
    assert round(results["skate"].measured, 3) == 2.841 and results["skate"].expected == 2.8
    assert round(0.05 / 2.8, 3) == 0.018


def test_a_case_s_setting_is_what_the_page_can_set(results: dict[str, checks.Result]) -> None:
    for r in results.values():
        assert r.setting["bike"] in ("benchmark", "skate")
        assert 0 <= float(r.setting["speed_m_s"]) <= e.SPEED_MAX_M_S, "the speed slider's range"
        assert r.setting["spin"] in (0.0, 1.0)
        assert -0.1 <= float(r.setting["trail_m"]) <= 0.2, "the trail slider's range"


def test_the_catalogue_has_every_case_in_every_language() -> None:
    for lang in ("de-CH", "en", "es", "fr", "hu", "it", "zh"):
        catalogue = json.loads((ROOT / f"frontend/src/shared/i18n/locales/{lang}.json").read_text(encoding="utf-8"))
        cases = catalogue["experiments"]["checks"]["cases"]["bicycle"]
        for case in checks.cases("bicycle"):
            words = cases[case.key]
            assert {"title", "setting", "reads", "why"} <= set(words), (lang, case.key)
            assert ("step" in words) == case.derived, (lang, case.key)
