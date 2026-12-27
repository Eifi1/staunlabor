"""The magnet that turns against the physics its page states.

Every figure of the page's sentences is asserted here: the kick of 4.3 mrad/s, the 25 minutes of a free turn, one
reversal's 0.14° and 9.8 mm, the bands of 10.9 and 20.8 cm, the 5.6 cm at 90 % of the beat, iron's 96 % of spin and its
two electrons an atom, the bands of Berlin and what was read there. The swing is held to an integration of its own; the
direction of the turn to the balance of angular momentum; the refusals; and the checks to their words.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import einstein_de_haas as engine
from tests.unit.ode import rk4

pytestmark = pytest.mark.unit

ROD = engine.Rod()
#: What the paper of 1915 prints: λ found and expected, the uncertainty it states (§ 7 and § 8), the band read in
#: figure 2 (cm), the two moments of inertia, and the band without and with the Earth's field compensated (cm).
FOUND, EXPECTED, STATED = 1.1e-7, 1.13e-7, 0.10
READ_CM = 1.85
HELD, BARE = 0.0126, 0.0102
UNCOMPENSATED_CM, COMPENSATED_CM = 3.0, 0.45
#: Iron's atomic mass (kg), and Bohr's magneton (A·m²).
IRON_ATOM_KG = 55.845 * 1.66053906892e-27
BOHR = 9.2740100657e-24


def _cm(metres: float) -> str:
    return f"{100 * metres:.1f}"


def _again(rod: engine.Rod, reversals: int) -> engine.Swing:
    """The rod right after that many reversals in time."""
    return engine.advance(rod, engine.Swing(), (reversals - 1) * rod.swing_s / (2 * rod.beat) + 1e-9, True)


def test_one_reversal_gives_4_3_mrad_a_second_and_a_free_turn_would_take_25_minutes():
    f = engine.figures(ROD)
    assert (ROD.diameter_mm, ROD.magnet_ka_m, ROD.bearer) == (2.0, 1700.0, "iron")
    assert 0.98 < ROD.magnet_ka_m / engine.MAGNETS_KA_M[1] < 1  # "almost fully magnetised"
    assert f"{f.kick_rad_s * 1000:.1f}" == "4.3"
    assert f"{f.turn_s / 60:.0f}" == "25"


def test_one_reversal_moves_the_spot_by_9_8_mm_and_the_rod_by_0_14_degrees():
    assert f"{engine.figures(ROD).once_m * 1000:.1f}" == "9.8"
    assert f"{math.degrees(engine.once_rad(ROD)):.2f}" == "0.14"


def test_the_kick_is_the_balance_of_angular_momentum_and_the_length_drops_out():
    for length in (0.05, 0.2):
        volume = math.pi * 0.001**2 * length
        inertia = 0.5 * engine.DENSITY_KG_M3 * volume * 0.001**2 * 1.2
        electrons = 2 * engine.ratio_kg_c(ROD) * 1.7e6 * volume
        assert inertia * engine.kick_rad_s(ROD) == pytest.approx(electrons, rel=1e-12)
    # Thinner turns faster, with the square of the thickness.
    assert engine.kick_rad_s(replace(ROD, diameter_mm=1.0)) == pytest.approx(4 * engine.kick_rad_s(ROD))


def test_north_from_up_to_down_the_rod_turns_clockwise_seen_from_above():
    # Electrons are negative: with the north pole up their angular momentum points down. Turned round it points up,
    # so the rod must take up as much pointing down, which is clockwise from above.
    down = engine.reverse(ROD, engine.Swing())
    assert (down.up, down.count) == (False, 1) and down.rate == -engine.kick_rad_s(ROD)
    back = engine.reverse(ROD, down)
    assert back.up and back.rate == 0


def test_in_time_the_band_becomes_10_9_cm_and_with_circling_alone_20_8():
    f = engine.figures(ROD)
    assert (_cm(f.settled_m), _cm(f.orbit_m)) == ("10.9", "20.8")
    assert _cm(engine.figures(replace(ROD, bearer="spin")).settled_m) == "10.4"
    assert f.orbit_m / f.settled_m == pytest.approx(1.919)
    # "Only half as strongly", for the same magnetism; and the drawing's arrows.
    assert engine.ratio_kg_c(replace(ROD, bearer="orbit")) / engine.ratio_kg_c(
        replace(ROD, bearer="spin")
    ) == pytest.approx(2.002, abs=5e-4)
    # The page's approximation, ω/(πκ).
    assert engine.settled_rad(ROD) == pytest.approx(engine.kick_rad_s(ROD) * ROD.fade_s / math.pi, rel=1e-3)


def test_out_of_time_the_band_stays_small():
    assert _cm(engine.figures(replace(ROD, beat=0.9)).settled_m) == "5.6"
    bands = [engine.settled_rad(replace(ROD, beat=b / 100)) for b in range(50, 151)]
    assert max(range(101), key=bands.__getitem__) == 50


def test_a_push_at_the_right_moment_widens_the_swing_and_one_at_the_wrong_moment_narrows_it():
    once = engine.reverse(ROD, engine.Swing())
    right = engine.advance(ROD, once, ROD.swing_s / 2, False)
    wrong = engine.advance(ROD, once, ROD.swing_s, False)
    assert engine.reach_rad(ROD, engine.reverse(ROD, right)) > 1.5 * engine.reach_rad(ROD, right)
    assert engine.reach_rad(ROD, engine.reverse(ROD, wrong)) < 0.5 * engine.reach_rad(ROD, wrong)


def test_the_run_grows_to_the_settled_swing_and_stays_there():
    for rod in (ROD, replace(ROD, beat=0.9), replace(ROD, beat=1.37, fade_s=3.0)):
        run = _again(rod, 1)
        for _ in range(8):
            run = engine.advance(rod, run, 100.0, True)
        h = rod.swing_s / (2 * rod.beat)
        most = max(abs(engine.advance(rod, run, h * k / 2000, True).angle) for k in range(2001))
        assert most == pytest.approx(engine.settled_rad(rod), rel=1e-5)


def test_the_closed_solution_is_the_equation_integrated():
    rod = replace(ROD, beat=0.93, fade_s=4.0)
    fade, w = 1 / rod.fade_s, 2 * math.pi / rod.swing_s
    own, h = w * w + fade * fade, rod.swing_s / (2 * rod.beat)
    angle, rate, kick = 0.0, 0.0, -engine.kick_rad_s(rod)
    for _ in range(7):
        trace = rk4(lambda _t, y: (y[1], -2 * fade * y[1] - own * y[0]), (angle, rate + kick), 1e-3, h)
        (angle, rate), kick = (component[-1] for component in trace.states), -kick
    found = engine.advance(rod, engine.Swing(), 7 * h - 1e-9, True)
    assert found.count == 7
    assert found.angle == pytest.approx(angle, abs=1e-10)
    assert found.rate == pytest.approx(rate, abs=1e-10)


def test_many_short_steps_make_the_same_run_as_one_long_one():
    long = engine.advance(ROD, engine.Swing(), 9.7, True)
    short = engine.Swing()
    for _ in range(970):
        short = engine.advance(ROD, short, 0.01, True)
    assert short.count == long.count == 5
    assert short.angle == pytest.approx(long.angle, rel=1e-9)


def test_left_alone_a_swing_shrinks_to_37_percent_in_the_fading_time():
    rod = replace(ROD, fade_s=2 * ROD.swing_s)
    once = engine.reverse(rod, engine.Swing())
    later = engine.advance(rod, once, rod.fade_s, False)
    assert f"{100 * later.rate / once.rate:.0f}" == "37"
    assert engine.advance(rod, engine.Swing(), 50.0, False).angle == 0


def test_irons_magnetism_is_96_percent_spin_and_about_two_electrons_an_atom():
    assert f"{100 * engine.spin_share(ROD):.0f}" == "96"
    assert engine.spin_share(replace(ROD, bearer="orbit")) == 0
    assert engine.spin_share(replace(ROD, bearer="spin")) == pytest.approx(1)
    assert engine.G_OF["iron"] == 1.919 and f"{engine.SPIN_G:.3f}" == "2.002"
    # Fully magnetised: 2.2 Bohr magnetons an atom, 2.1 of them spin, one for each electron.
    moment = engine.MAGNETS_KA_M[1] * 1000 * IRON_ATOM_KG / engine.DENSITY_KG_M3 / BOHR
    assert f"{moment:.1f}" == "2.2"
    assert f"{2 * moment * engine.spin_share(ROD) / engine.SPIN_G:.1f}" == "2.1"


def test_berlin_1915_has_2_0_cm_with_circling_1_0_with_iron_and_read_1_85():
    rod = engine.BERLIN
    f = engine.figures(rod)
    assert (_cm(f.orbit_m), _cm(f.settled_m)) == ("2.0", "1.0")
    assert (rod.diameter_mm, rod.magnet_ka_m, rod.scale_m) == (1.7, 1300.0, 1.45)
    assert 1 / rod.swing_s == pytest.approx(49.6)
    assert rod.extra_pct == pytest.approx(100 * (HELD / BARE - 1), abs=0.1)
    assert 1 / rod.fade_s == pytest.approx(2 * math.pi * 0.124, rel=1e-3)
    # What they read lies near what circling would give, and far above iron as measured since.
    assert abs(READ_CM - 100 * f.orbit_m) < 0.15 < 0.8 < READ_CM - 100 * f.settled_m
    # The first apparatus: 3 cm wide with the Earth's field at work, 0.45 cm without.
    assert UNCOMPENSATED_CM / COMPENSATED_CM > 6


def test_the_paper_found_circling_within_3_percent_and_its_10_percent_were_too_little():
    circling, iron = (engine.ratio_kg_c(replace(ROD, bearer=b)) for b in ("orbit", "iron"))
    # Their λ is in grams and electromagnetic units, 10⁴ of ours.
    assert circling * 1e4 == pytest.approx(EXPECTED, rel=0.01)
    assert abs(FOUND / EXPECTED - 1) < 0.03
    assert iron * 1e4 < FOUND * (1 - STATED)
    assert iron / circling == pytest.approx(0.52, abs=0.005)  # "about half", as Barnett found


def test_refusals_say_what_is_allowed():
    for change, words in (
        ({"diameter_mm": 0.5}, "1 to 10 mm"),
        ({"magnet_ka_m": 1800.0}, "100 to 1717 kA/m"),
        ({"extra_pct": -1.0}, "0 to 60 %"),
        ({"swing_s": 0.01}, "0.02 to 8 s"),
        ({"fade_s": math.nan}, "0.5 to 40 s"),
        ({"scale_m": 21.0}, "0.3 to 20 m"),
        ({"beat": 2.0}, "0.5 to 1.5"),
        ({"bearer": "glue"}, "orbits"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(ROD, **change)
    for seconds in (-1.0, 121.0, math.inf):
        with pytest.raises(ValueError, match="120 s"):
            engine.advance(ROD, engine.Swing(), seconds, True)


def test_the_checks_say_what_their_words_say():
    found = {r.key: r for r in results("einsteindehaas")}
    assert list(found) == ["example", "all_spin", "iron_spin", "berlin", "beside", "ten"]
    assert all(abs(r.measured / r.expected - 1) <= r.tolerance for r in found.values())
    assert f"{found['example'].expected:.3f}" == "0.006"
    assert f"{found['all_spin'].expected:.5f}" == "0.00490"
    assert f"{found['iron_spin'].expected:.2f}" == "0.96"
    assert f"{found['berlin'].expected:.2f}" == "2.00" and f"{found['berlin'].measured:.1f}" == "2.0"
    assert f"{found['beside'].expected:.2f}" == "0.49" == f"{found['beside'].measured:.2f}"
    assert f"{found['ten'].expected:.2f}" == "9.39"


def test_ten_kicks_add_up_as_the_step_says():
    q = math.exp(-0.2)
    assert f"{q:.3f}" == "0.819"
    assert f"{(1 - q**10) / (1 - q):.2f}" == "4.77"
    speed = engine.kick_rad_s(ROD) * (1 - q**10) / (1 - q)
    assert f"{speed:.4f}" == "0.0203"
    assert abs(_again(ROD, 10).rate) == pytest.approx(speed, rel=1e-6)
    omega = 2 * math.pi / 4
    assert f"{math.atan(omega / 0.1) / omega:.3f}" == "0.960"
    assert f"{2 * math.pi * 0.124:.3f}" == "0.779"
