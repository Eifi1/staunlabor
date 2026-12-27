"""The ball on a fingertip's engine against the physics its page states: every figure of the page's sentences is asserted
here, and the equations it steps against energy, the kept spin and the small lean's closed form."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import ball_on_finger as engine
from staunlabor.domain.experiments import fingerball_figures

pytestmark = pytest.mark.unit

START = engine.Setup()


def test_the_page_s_ball_is_a_basketball_of_24_cm_at_8_turns_a_second():
    assert engine.Setup(8.0, 0.24, "shell", 0.008, 0.003, 2.0) == START
    # 75 to 77 cm round (Wikipedia, "Basketball (ball)", FIBA's size 7): 24 to 25 cm across, rounded.
    assert f"{75 / math.pi:.1f}" == "23.9" and f"{77 / math.pi:.1f}" == "24.5"
    assert pytest.approx(75.4, abs=0.01) == 24 * math.pi


def test_it_needs_5_8_turns_a_second_and_a_solid_ball_8_8_half_as_much_again():
    f = fingerball_figures(START)
    assert f"{f.least_hz:.2f}" == "5.76" and f"{f.least_hz:.1f}" == "5.8" and f"{f.other_hz:.1f}" == "8.8"
    assert f.other_hz / f.least_hz == pytest.approx(math.sqrt(35 / 15), rel=1e-12)
    assert f"{f.other_hz / f.least_hz:.2f}" == "1.53"
    solid = fingerball_figures(replace(START, build="solid"))
    assert solid.least_hz == f.other_hz and solid.other_hz == f.least_hz
    assert f"{f.least_hz * 60:.0f}" == "345"
    # 4(1 + k)/k² is 15 for a shell and 35 for a solid ball.
    for build, number in (("shell", 15), ("solid", 35)):
        k = engine.BUILDS[build]
        assert 4 * (1 + k) / k**2 == pytest.approx(number, rel=1e-12)


def test_a_point_for_a_finger_saves_little_a_wide_tip_costs_a_little():
    assert f"{fingerball_figures(replace(START, tip_m=0.0)).least_hz:.1f}" == "5.6"
    assert f"{fingerball_figures(replace(START, tip_m=0.02)).least_hz:.1f}" == "6.0"


def test_a_ball_twice_as_wide_needs_4_0_and_loses_a_quarter_a_tennis_ball_needs_11_7():
    big = fingerball_figures(replace(START, diameter_m=0.48))
    assert f"{big.least_hz:.1f}" == "4.0"
    assert big.loss_hz_s == pytest.approx(fingerball_figures(START).loss_hz_s / 4, rel=1e-12)
    # A tennis ball, 6.54 to 6.86 cm across (Wikipedia, "Tennis ball").
    small = fingerball_figures(replace(START, diameter_m=0.067))
    assert f"{small.least_hz:.1f}" == "11.7" and f"{small.loss_hz_s:.1f}" == "3.8"
    assert f"{small.loss_hz_s / fingerball_figures(START).loss_hz_s:.0f}" == "13"


def test_it_loses_0_29_turns_a_second_every_second_and_is_down_to_the_least_after_7_7_s():
    f = fingerball_figures(START)
    assert f"{f.loss_hz_s:.2f}" == "0.29" and f.above_s is not None and f"{f.above_s:.1f}" == "7.7"
    assert fingerball_figures(replace(START, patch_m=0.0)).above_s is None
    assert fingerball_figures(replace(START, spin_hz=5.0)).above_s == 0.0
    assert fingerball_figures(replace(START, spin_hz=5.0, patch_m=0.0)).above_s == 0.0
    # A patch as wide as the pad's in D'Angelo et al.: 132.8 mm² at 1.71 N is a radius of 6.5 mm.
    assert f"{math.sqrt(132.8 / math.pi):.1f}" == "6.5"
    wide = fingerball_figures(replace(START, patch_m=0.0065))
    assert wide.above_s is not None and f"{wide.above_s:.1f}" == "3.5"


def test_the_page_s_ball_slips_off_after_9_0_s_leaning_27_degrees_at_5_4_turns():
    r = engine.run(START)
    assert r.fell_s is not None and f"{r.fell_s:.1f}" == "9.0" and r.times_s[-1] == r.fell_s
    assert f"{r.leans_deg[-1]:.0f}" == "27" and f"{r.spins_hz[-1]:.1f}" == "5.4"
    least = engine.figures(START).least_hz
    # As long as the spin is above the least, the lean stays under 6 degrees.
    above = [lean for lean, hz in zip(r.leans_deg, r.spins_hz, strict=True) if hz > least]
    assert max(above) < 6
    # The turns drawn are the spin added up.
    assert r.turns[-1] == pytest.approx(8 * r.fell_s - engine.loss_hz_s(START) * r.fell_s**2 / 2, rel=1e-3)


def test_without_spin_it_is_off_after_0_57_s():
    r = engine.run(replace(START, spin_hz=0.0))
    assert r.fell_s is not None and f"{r.fell_s:.2f}" == "0.57"
    assert set(r.spins_hz) == {0.0} and set(r.y) == {0.0}


def test_rubbing_nowhere_it_is_still_there_after_a_minute_at_the_same_spin():
    r = engine.run(replace(START, patch_m=0.0))
    assert r.fell_s is None and r.times_s[-1] == engine.MOST_S == 60.0
    assert r.spins_hz[-1] == pytest.approx(8.0, rel=1e-9) and max(r.leans_deg) < 3


def test_the_least_spin_holds_for_small_leans_only():
    """Let go 10 degrees off, a ball two in a hundred over the least still slips; a tenth over, it does not."""
    least = engine.figures(START).least_hz
    leaning = replace(START, patch_m=0.0, lean_deg=10.0)
    assert engine.run(replace(leaning, spin_hz=1.02 * least)).fell_s is not None
    assert engine.run(replace(leaning, spin_hz=1.1 * least)).fell_s is None


def test_let_go_far_off_a_ball_can_slip_while_its_spin_is_still_above_the_least():
    """The page's tile then says that it slips before, instead of a time that never comes."""
    s = replace(START, spin_hz=6.0, lean_deg=10.0)
    r, f = engine.run(s), engine.figures(s)
    assert r.fell_s == pytest.approx(0.43, abs=0.01)
    assert f.above_s is not None and f.above_s > r.fell_s
    assert r.spins_hz[-1] > f.least_hz


@pytest.mark.parametrize("build", ["shell", "solid"])
def test_a_small_lean_grows_below_the_least_spin_and_stays_small_above_it(build: str):
    s = replace(START, build=build, patch_m=0.0, lean_deg=0.01, tip_m=0.02)
    least = engine.figures(s).least_hz
    assert max(engine.run(replace(s, spin_hz=1.01 * least)).leans_deg) < 0.1
    assert max(engine.run(replace(s, spin_hz=0.99 * least)).leans_deg) > 10


def test_the_run_keeps_the_energy_where_nothing_rubs():
    """Energy per kg: ``½·r²·(ω² + k·ω²) − ½·r²·σ² + g·(r + b)·n_z``, with the middle at ``r·|ω × n|``."""
    s = replace(START, patch_m=0.0, spin_hz=5.7, lean_deg=1.0)
    r, k = s.diameter_m / 2, engine.BUILDS[s.build]
    terms = engine._Terms(r=r, k=k, beta=r / (r + s.tip_m), alpha=0.0)
    lean, spin = math.radians(1.0), 2 * math.pi * 5.7
    y = (math.sin(lean), 0.0, math.cos(lean), spin * math.sin(lean), 0.0, spin * math.cos(lean))

    def energy(y: engine.State) -> float:
        w2 = y[3] ** 2 + y[4] ** 2 + y[5] ** 2
        along = y[0] * y[3] + y[1] * y[4] + y[2] * y[5]
        return 0.5 * r * r * ((1 + k) * w2 - along**2) + 9.80665 * (r + s.tip_m) * y[2]

    first = energy(y)
    for _ in range(2000):
        y = engine._step(terms, y, engine._rates(terms, y))
    assert energy(y) == pytest.approx(first, rel=1e-9)
    assert y[0] ** 2 + y[1] ** 2 + y[2] ** 2 == pytest.approx(1, rel=1e-9)
    # The ball has moved: the check is of a motion, not of a rest.
    assert math.degrees(math.acos(y[2])) != pytest.approx(1.0, abs=0.1)


def test_the_friction_is_a_finger_on_rubber_s():
    assert engine.FRICTION == 0.9 and engine.SOFT_RAD_S == 0.5


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"spin_hz": -1.0}, "naught to 30 turns"),
        ({"spin_hz": math.nan}, "naught to 30 turns"),
        ({"diameter_m": 0.01}, "5 cm to 1 m"),
        ({"build": "egg"}, "one of shell, solid"),
        ({"tip_m": 0.6}, "naught to 50 cm"),
        ({"patch_m": 0.03}, "naught to 2 cm"),
        ({"lean_deg": 0.0}, "0.01 to 20 degrees"),
    ],
)
def test_the_engine_refuses_what_no_ball_can_be(change: dict[str, float | str], words: str):
    with pytest.raises(ValueError, match=words):
        replace(START, **change)  # type: ignore[arg-type]


def test_the_five_checks_hold_and_read_as_their_words_say():
    found = {r.key: r for r in results("fingerball")}
    assert list(found) == ["solid", "point", "page", "back", "time"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found.values()] == [False, True, True, False, True]
    assert f"{found['solid'].expected:.2f}" == "8.79" and f"{found['point'].expected:.2f}" == "5.57"
    assert f"{found['page'].expected:.2f}" == "5.76" and f"{found['back'].expected:.2f}" == "22.96"
    assert f"{found['time'].expected:.2f}" == "7.67"
    assert f"{float(found['back'].setting['spin_hz']):.2f}" == "5.46"
