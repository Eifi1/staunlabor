"""The spinner's engine (``hand_spinner.py``) against the physics its page states.

Every figure in the page's sentences is asserted here: the 51 g spinner, its 0.22 J that would lift it 44 cm, the 99 s
and 474 turns, who takes how much of the energy, the three runs of the trick, the thin air and none, the weights
moved in and out, the bearing's 1 g on a millimetre, the turning hand's 128 g and which finger goes which way; the
closed form against small steps; the readings of the measurement and how far off the fit is; the refusals; and the
checks held to their words.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import hand_spinner as engine
from staunlabor.domain.experiments import spinner_figures

pytestmark = pytest.mark.unit

PAGE = engine.Setup()


def run(**change: float) -> engine.SpinnerFigures:
    return spinner_figures(replace(PAGE, **change))


def test_the_page_s_spinner_runs_99_seconds_and_474_turns():
    f = run()
    assert f"{f.stop_s:.0f}" == "99" and f"{f.turns:.0f}" == "474"
    assert engine.rad_s(1050) == pytest.approx(engine.MEASURED_RAD_S, rel=1e-3)
    assert 1050 / 60 == 17.5
    assert f"{f.inertia_kg_m2 * 1e7:.0f}" == "363"


def test_its_flick_would_lift_its_51_grams_44_centimetres():
    grams = 3 * engine.START_WEIGHT_G + 1000 * engine.BODY_KG
    assert grams == 51
    f = run()
    assert f"{f.energy_j:.2f}" == "0.22"
    assert f"{100 * f.energy_j / (grams / 1000 * engine.G0):.0f}" == "44"


def test_the_bearing_takes_48_per_cent_and_the_air_52():
    f = run()
    assert f"{100 * f.bearing_share:.0f}" == "48" and f"{100 * f.air_share:.0f}" == "52"
    assert f"{f.air_to_bearing:.1f}" == "1.9"
    # At a quarter of the start's speed the bearing brakes more than the air.
    a, b, c = engine.rates(PAGE)
    w = engine.rad_s(1050) / 4
    assert c * w * w < (a + b * w) / 3


def test_twice_the_flick_brings_12_seconds_twice_the_weights_83():
    start, fast, heavy = run(), run(start_rpm=2100), run(weight_g=24)
    assert f"{fast.stop_s:.0f}" == "111" and f"{fast.stop_s - start.stop_s:.0f}" == "12"
    assert f"{heavy.stop_s:.0f}" == "182" and f"{heavy.stop_s - start.stop_s:.0f}" == "83"
    assert fast.energy_j / start.energy_j == pytest.approx(4)
    assert f"{100 * fast.air_share:.0f}" == "70" and f"{fast.air_to_bearing:.1f}" == "4.2"
    # The torques are kept, so the time goes with the moment of inertia alone.
    assert heavy.stop_s / start.stop_s == pytest.approx(heavy.inertia_kg_m2 / start.inertia_kg_m2)
    assert f"{heavy.inertia_kg_m2 / start.inertia_kg_m2:.2f}" == "1.84"


def test_the_weights_moved_in_and_out():
    assert f"{run(distance_mm=22).stop_s:.0f}" == "73"
    assert f"{run(distance_mm=45).stop_s:.0f}" == "162"


def test_thin_air_brings_30_seconds_and_no_air_41():
    start, thin, none = run(), run(air_kpa=17), run(air_kpa=0)
    assert f"{thin.stop_s:.0f}" == "129" and f"{thin.stop_s - start.stop_s:.0f}" == "30"
    assert f"{none.stop_s:.0f}" == "140" and none.air_share == 0.0 and none.air_to_bearing == 0.0


def test_the_bearing_s_steady_brake_is_a_gram_on_a_millimetre():
    torque = run().inertia_kg_m2 * engine.SLOW_CONST
    assert f"{torque * 1e5:.1f}" == "1.0"
    assert f"{torque / engine.G0 / 0.001 * 1000:.1f}" == "1.0"


def test_the_air_s_fitted_brake_is_what_blunt_weights_would_feel():
    """``½·ρ·c·A·v²`` on three weights 22 mm wide and 7 mm high, on the arm of 28 mm: ``c`` comes out as 1.6."""
    d = engine.START_DISTANCE_MM / 1000
    push = 0.5 * 1.2 * 0.022 * 0.007 * d**2 * engine.WEIGHTS * d
    assert f"{run().inertia_kg_m2 * engine.SLOW_SQUARE / push:.1f}" == "1.6"


def test_the_turning_hand_feels_128_grams_on_two_centimetres():
    f = run()
    assert f"{1000 * f.torque_n_m:.0f}" == "25" and f"{f.torque_g:.0f}" == "128"
    assert f.torque_g > 2 * 51
    assert run(turn_s=1.0).torque_n_m == pytest.approx(f.torque_n_m / 2)
    assert f.torque_n_m == pytest.approx(f.inertia_kg_m2 * engine.rad_s(1050) * math.pi / 0.5)


def test_the_push_goes_along_the_arm_one_finger_forward_the_other_back():
    """The hand turns about the arm, ``x``; the spinner's axle ``n`` starts upright and turns with it. The torque on the
    hand is ``−dL/dt``; as a pair of forces at right angles to the axle, at the upper finger ``+n`` and the lower ``−n``,
    it is a push along ``+x`` on the one and ``−x`` on the other the whole way."""

    def cross(p: tuple[float, float, float], q: tuple[float, float, float]) -> tuple[float, float, float]:
        return (p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0])

    for k in range(13):
        phi = k * math.pi / 12
        n = (0.0, -math.sin(phi), math.cos(phi))
        on_spinner = cross((1.0, 0.0, 0.0), n)
        on_hand = tuple(-v for v in on_spinner)
        # Two forces F at +n and −F at −n, half a grip each: the torque n × F.
        assert cross(n, (1.0, 0.0, 0.0)) == pytest.approx(on_hand)


def test_the_speed_falls_as_small_steps_have_it():
    slow = replace(PAGE, distance_mm=45.0, air_kpa=101.325)
    # Both signs of b²/4 − a·c, and no air at all.
    signs = set()
    for s in (PAGE, slow, replace(PAGE, air_kpa=17.0), replace(PAGE, air_kpa=0.0), replace(PAGE, start_rpm=3000.0)):
        a, b, c = engine.rates(s)
        signs.add(b * b / 4 > a * c)
        w, h, steps = engine.rad_s(s.start_rpm), 0.002, 0
        while w > 0:
            if steps % 5000 == 0:
                assert engine.speed(s, steps * h) == pytest.approx(w, abs=1e-5)
            mid = w - h / 2 * (a + b * w + c * w * w)
            w -= h * (a + b * mid + c * mid * mid)
            steps += 1
        assert engine.stop_s(s) == pytest.approx(steps * h, abs=0.004)
    assert signs == {True, False}
    assert engine.speed(PAGE, 0.0) == pytest.approx(engine.rad_s(1050))
    assert engine.speed(PAGE, 500.0) == 0.0


def test_where_the_two_roots_meet_the_formula_goes_through():
    s = replace(PAGE, air_kpa=17.0)
    a, b, _ = engine.rates(s)
    s = replace(s, air_kpa=engine.SEA_KPA * b * b / 4 / a / engine.SLOW_SQUARE)
    near = replace(s, air_kpa=s.air_kpa * 1.0001)
    assert engine.stop_s(s) == pytest.approx(engine.stop_s(near), rel=1e-4)
    assert engine.speed(s, 30.0) == pytest.approx(engine.speed(near, 30.0), rel=1e-4)


def test_the_shares_make_the_whole_energy():
    for s in (PAGE, engine.Setup(40, 45, 3000, 0, 0.25, 2), engine.Setup(2, 22, 100, 101.325, 3, 0.2)):
        f = spinner_figures(s)
        assert f.bearing_share + f.air_share == pytest.approx(1, abs=1e-6)
    f = spinner_figures(engine.Setup(40, 45, 3000, 101.325, 0.25, 2))
    assert f.bearing_share + f.air_share == pytest.approx(1, abs=1e-3)


def test_the_measured_curves_are_met_within_6_radians_a_second_but_for_the_stop():
    start = engine.MEASURED_RAD_S * 60 / (2 * math.pi)
    for readings, kpa in ((engine.READ_AIR, engine.SEA_KPA), (engine.READ_THIN, engine.THIN_KPA)):
        s = replace(PAGE, start_rpm=start, air_kpa=kpa)
        off = [abs(engine.speed(s, t) - w) for t, w in readings]
        assert max(off) < 6
        # 6 rad/s is some 57 turns a minute, "within 60".
        assert max(off) * 60 / (2 * math.pi) < 60
    # The real one stood after some 80 s in air, this one after 99.
    assert engine.READ_AIR[-1] == (79, 2)
    assert run().stop_s - 80 > 18
    # 17 kPa is a sixth of the air's pressure; the equation's three numbers as the page prints them.
    assert round(engine.SEA_KPA / engine.THIN_KPA) == 6
    assert engine.rates(PAGE) == pytest.approx((0.28, 0.0128, 0.00027))
    assert f"{engine.rad_s(1):.3f}" == "0.105"


def test_the_bearing_s_book_value_is_some_30_per_cent_of_the_steady_brake():
    """JTEKT's ``M = μ·P·d/2`` with 0.0015, the spinner's own weight and a bore of 8 mm."""
    book = 0.0015 * 0.051 * engine.G0 * 0.008 / 2
    assert 0.25 < book / (run().inertia_kg_m2 * engine.SLOW_CONST) < 0.35


def test_what_is_no_spinner_is_refused():
    for change in (
        {"weight_g": 1.9},
        {"weight_g": 41},
        {"distance_mm": 21},
        {"distance_mm": 46},
        {"start_rpm": 99},
        {"start_rpm": 3001},
        {"air_kpa": -1},
        {"air_kpa": 102},
        {"bearing": 0.2},
        {"bearing": 3.1},
        {"turn_s": 0.1},
        {"turn_s": math.nan},
    ):
        with pytest.raises(ValueError, match=" is "):
            replace(PAGE, **change)
    for t in (-1.0, math.inf):
        with pytest.raises(ValueError, match="naught or more"):
            engine.speed(PAGE, t)


def test_the_checks_hold_and_say_what_the_page_says():
    found = {r.key: r for r in results("spinner")}
    assert list(found) == ["longer", "turned", "inertia", "energy", "hand", "bare"]
    assert f"{found['longer'].measured:.0f}" == "30" and found["longer"].expected == 40
    assert f"{found['turned'].expected:.0f}" == "485" and f"{found['turned'].measured:.0f}" == "474"
    assert f"{found['inertia'].expected:.0f}" == "363"
    assert f"{found['energy'].expected:.2f}" == "0.22"
    assert f"{found['hand'].expected:.1f}" == "25.1"
    assert f"{found['bare'].expected:.0f}" == "140"
