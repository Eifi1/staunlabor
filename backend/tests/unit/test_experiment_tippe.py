"""The tippe top's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: Cohen's top of
15 g and 2.5 cm, its centre of mass a fifth of the radius off the middle,
spun at 100 rad/s (15.9 turns a second) about an axis tilted 0.1 rad; upright
unstable above 25.1 rad/s (4.0 turns), the climb's energy there from 37.3 rad/s
(5.9 turns), the turned top stable from 56.4 rad/s (9.0 turns); level after
1.14 s, past 150° after 2.18 s, 175° after 12 s; its spin about its axis
−66.27 rad/s, Jellett's −66.25, 10.5 turns a second the same way seen from
above; its centre of mass from 20.0 to 30.0 mm, 1.47 mJ raised, 21.7 mJ at the
start, 12.6 mJ once over, 42 % gone to friction; a wander of 20 cm; the table's
push never below 0.83 of the weight; spun at 6 turns it stays nearly upright,
at 7 to 10 it stops part way, from 12 on it turns over, at 27 it would hop;
Ueda et al.'s tops, 36.4 and 54.4 rad/s, level after 2.33 s, upright at
30 rad/s; their part-way top's 126.9°, stopped near 107°; their Group I's
48.2°; Jellett's integral and the energy along the run; the refusals; and the
checks' figures held to their words.
"""

from __future__ import annotations

import math
from functools import cache

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import tippe_figures, tippe_top

pytestmark = pytest.mark.unit

PAGE = tippe_top.Top()
UEDA = tippe_top.Top(radius_m=0.015, offset=0.1, friction=0.1)
UEDA_III = tippe_top.Top(radius_m=0.015, offset=0.15, axial=0.32, ratio=1.25, friction=0.1)
UEDA_I = tippe_top.Top(radius_m=0.015, offset=0.1, ratio=0.85, friction=0.1)


def turns(rad_s: float) -> float:
    return rad_s / (2 * math.pi)


@cache
def page_run() -> tippe_top.Run:
    return tippe_top.run(PAGE)


@cache
def spun_at(turns_s: float) -> tippe_top.Run:
    return tippe_top.run(tippe_top.Top(spin_rad_s=2 * math.pi * turns_s), tippe_top.RUN_S, 0.5)


def first_past(r: tippe_top.Run, deg: float) -> float:
    return next(t for t, a in zip(r.times_s, r.tilts_rad, strict=True) if math.degrees(a) >= deg)


def test_the_page_s_top_is_cohen_s_spun_at_100_rad_s_a_tippe_top():
    assert (PAGE.mass_kg, PAGE.radius_m, PAGE.offset, PAGE.ratio, PAGE.friction) == (0.015, 0.025, 0.2, 1.0, 0.3)
    assert PAGE.axial == pytest.approx(2 / 5)
    assert PAGE.spin_rad_s == 100.0 and turns(PAGE.spin_rad_s) == pytest.approx(15.9, abs=0.05)
    assert PAGE.tilt_rad == 0.1
    assert tippe_figures(PAGE).kind == "turns"
    assert 1 - PAGE.offset < PAGE.ratio < 1 + PAGE.offset


def test_upright_gives_way_at_25_rad_s_the_climb_is_paid_from_37_and_holds_from_56():
    f = tippe_figures(PAGE)
    assert f.upright_rad_s == pytest.approx(25.1, abs=0.05) and turns(f.upright_rad_s) == pytest.approx(4.0, abs=0.05)
    assert f.energy_rad_s == pytest.approx(37.3, abs=0.05) and turns(f.energy_rad_s) == pytest.approx(5.9, abs=0.05)
    assert f.inverted_rad_s is not None
    assert f.inverted_rad_s == pytest.approx(56.4, abs=0.05) and turns(f.inverted_rad_s) == pytest.approx(9.0, abs=0.05)
    assert f.upright_rad_s < f.energy_rad_s < f.inverted_rad_s < PAGE.spin_rad_s


def test_it_lies_level_after_1_14_s_and_stands_on_its_head_by_12_s():
    r = page_run()
    assert r.half_s == pytest.approx(1.14, abs=0.005)
    assert first_past(r, 150) == pytest.approx(2.18, abs=0.005)
    assert math.degrees(r.tilts_rad[-1]) == pytest.approx(175, abs=0.5)
    assert r.times_s[-1] == pytest.approx(12.0) and r.lifted_s is None
    assert tippe_top.outcome(r) == "over"


def test_seen_from_above_it_turns_on_the_same_way_about_its_own_axis_backwards():
    r, f = page_run(), tippe_figures(PAGE)
    assert r.own_rad_s[0] == pytest.approx(100.0) and r.vertical_rad_s[0] > 0
    assert r.own_rad_s[-1] == pytest.approx(-66.27, abs=0.005)
    assert -f.end_spin_rad_s == pytest.approx(-66.25, abs=0.005)
    assert turns(f.end_spin_rad_s) == pytest.approx(10.5, abs=0.05)
    assert min(r.vertical_rad_s) > 0, "never the other way round seen from above"
    assert r.vertical_rad_s[-1] == pytest.approx(f.end_spin_rad_s, rel=1e-3)


def test_jellett_s_integral_holds_along_the_run_whatever_the_friction():
    for top in (PAGE, UEDA, tippe_top.Top(friction=0.05), UEDA_III):
        start = tippe_top.start(top)
        r = tippe_top.run(top, 4.0, 0.5)
        drift = abs(tippe_top.jellett(top, r.last) / tippe_top.jellett(top, start) - 1)
        assert drift < 1e-6


def test_its_centre_of_mass_climbs_10_mm_paid_for_by_42_percent_of_its_energy():
    r, f = page_run(), tippe_figures(PAGE)
    assert r.heights_m[0] * 1000 == pytest.approx(20.0, abs=0.05)
    assert r.heights_m[-1] * 1000 == pytest.approx(30.0, abs=0.05)
    assert f.rise_m * 1000 == pytest.approx(9.98, abs=0.005)
    assert PAGE.mass_kg * tippe_top.G * f.rise_m * 1000 == pytest.approx(1.47, abs=0.005)
    assert f.start_j * 1000 == pytest.approx(21.7, abs=0.05) and r.energies_j[0] == f.start_j
    assert f.end_j * 1000 == pytest.approx(12.6, abs=0.05)
    assert 100 * (1 - f.end_j / f.start_j) == pytest.approx(42, abs=0.5)
    assert 100 * (1 - r.energies_j[-1] / r.energies_j[0]) == pytest.approx(42, abs=0.5)


def test_friction_only_ever_takes_energy_away():
    r = page_run()
    rises = [b - a for a, b in zip(r.energies_j, r.energies_j[1:], strict=False)]
    assert max(rises) <= 1e-12 * r.energies_j[0]


def test_it_wanders_some_20_cm_and_the_table_always_pushes():
    r = page_run()
    assert max(math.hypot(*p) for p in r.places_m) * 100 == pytest.approx(20, abs=0.5)
    assert r.least_push == pytest.approx(0.83, abs=0.005)
    assert tippe_top.normal_n(PAGE, tippe_top.start(PAGE)) > 0


def test_too_slow_it_stays_up_a_little_faster_it_stops_part_way_and_too_fast_it_would_hop():
    assert {tippe_top.outcome(spun_at(n)) for n in (5.0, 6.0)} == {"up"}
    assert math.degrees(spun_at(5.0).tilts_rad[-1]) == pytest.approx(10, abs=0.5)
    assert {tippe_top.outcome(spun_at(n)) for n in (7.0, 8.0, 9.0, 10.0)} == {"part"}
    assert {tippe_top.outcome(spun_at(n)) for n in (12.0, 15.0, 20.0, 25.0, 26.0)} == {"over"}
    hop = spun_at(27.0)
    assert tippe_top.outcome(hop) == "lifted" and hop.lifted_s is not None and hop.least_push <= 0
    assert hop.times_s[-1] == hop.lifted_s, "the run ends where the push would fall below naught"


def test_ueda_s_top_gives_way_at_36_rad_s_lies_level_after_2_33_s_and_stays_up_at_30():
    f = tippe_figures(UEDA)
    assert f.upright_rad_s == pytest.approx(36.4, abs=0.05)
    assert f.inverted_rad_s == pytest.approx(54.4, abs=0.05)
    assert tippe_top.run(UEDA).half_s == pytest.approx(2.33, abs=0.005)
    slow = tippe_top.run(tippe_top.Top(radius_m=0.015, offset=0.1, friction=0.1, spin_rad_s=30.0), 6.0, 0.25)
    assert tippe_top.outcome(slow) == "up" and max(slow.tilts_rad) == pytest.approx(0.1)


def test_a_top_beyond_1_plus_alpha_stops_short_of_127_degrees_one_below_1_minus_alpha_never_tips():
    f = tippe_figures(UEDA_III)
    assert f.kind == "part" and f.inverted_rad_s is None
    assert f.limit_rad is not None and math.degrees(f.limit_rad) == pytest.approx(126.9, abs=0.05)
    assert f.upright_rad_s == pytest.approx(23.5, abs=0.05)
    r = tippe_top.run(UEDA_III, tippe_top.RUN_S, 0.25)
    assert math.degrees(r.tilts_rad[-1]) == pytest.approx(107, abs=0.5) and tippe_top.outcome(r) == "part"
    g = tippe_figures(UEDA_I)
    assert g.kind == "stays" and g.upright_rad_s is None
    assert g.limit_rad is not None and math.degrees(g.limit_rad) == pytest.approx(48.2, abs=0.05)
    assert tippe_top.outcome(tippe_top.run(UEDA_I, 3.0, 0.25)) == "up"


def test_more_friction_helps_only_up_to_a_point():
    level = {mu: tippe_top.run(tippe_top.Top(friction=mu), tippe_top.RUN_S, 0.5).half_s for mu in (0.05, 0.3, 0.6)}
    assert level[0.05] == pytest.approx(3.97, abs=0.005)
    assert level[0.3] == pytest.approx(1.14, abs=0.005)
    assert level[0.6] == pytest.approx(1.68, abs=0.005)


def test_the_state_is_13_numbers_stepped_24_000_times_in_the_page_s_12_s():
    assert len(tippe_top._packed(tippe_top.start(PAGE))) == 13
    assert round(tippe_top.RUN_S / tippe_top.step_s(PAGE)) == 24_000
    assert tippe_top.STEP_S * 1000 == 0.5 and tippe_top.STIFF == 2.0
    assert len(page_run().times_s) == round(tippe_top.RUN_S / tippe_top.SAMPLE_S) + 1


def test_a_kind_s_very_edge_belongs_to_the_kind_beyond():
    assert tippe_top.kind(tippe_top.Top(offset=0.2, ratio=0.8)) == "stays"
    assert tippe_top.kind(tippe_top.Top(offset=0.2, ratio=1.2)) == "part"
    assert tippe_figures(tippe_top.Top(offset=0.5, ratio=0.5)).limit_rad == 0.0


def test_friction_s_stiffness_shortens_the_step():
    assert tippe_top.step_s(PAGE) == tippe_top.STEP_S
    stiff = tippe_top.Top(offset=0.4, ratio=0.7, friction=0.6)
    assert tippe_top.step_s(stiff) == tippe_top.STEP_S / 2


def test_the_engine_refuses_what_no_top_can_be():
    for bad in (
        {"radius_m": 0.2},
        {"mass_kg": 0.0},
        {"offset": 0.6},
        {"axial": 1.5},
        {"ratio": 0.4},
        {"friction": 0.0},
        {"spin_rad_s": -1.0},
        {"tilt_rad": 0.0},
        {"tilt_rad": math.nan},
    ):
        with pytest.raises(ValueError):
            tippe_top.Top(**bad)
    with pytest.raises(ValueError, match="at most 60 s"):
        tippe_top.run(PAGE, 61.0)
    with pytest.raises(ValueError, match="at most every step"):
        tippe_top.run(PAGE, 1.0, 1e-5)


def test_the_six_checks_hold():
    found = results("tippe")
    assert [r.key for r in found] == ["upright", "part_way", "inverted", "jellett", "energy", "level"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, False, False, True, False]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("tippe")}
    assert f"{found['upright'].expected:.2f}" == "36.39"
    assert f"{found['part_way'].expected:.3f}" == "2.214"
    assert f"{math.degrees(found['part_way'].expected):.1f}" == "126.9"
    assert f"{found['inverted'].expected:.2f}" == "56.37"
    eps, mu = 0.2, 1 / 0.4
    assert f"{eps * mu * (1 + eps) ** 4 / ((1 - eps) ** 2 * eps):.1f}" == "8.1"
    assert f"{found['jellett'].expected:.2f}" == "-66.25" and f"{found['jellett'].measured:.2f}" == "-66.27"
    assert f"{found['jellett'].deviation:.0e}" == "3e-04" and found["jellett"].tolerance == 1e-3
    assert 180 - math.degrees(page_run().tilts_rad[-1]) < 5
    assert f"{found['energy'].expected:.2f}" == "37.35"
    assert found["level"].expected == 2.33 and f"{found['level'].measured:.3f}" == "2.329"
    assert found["level"].tolerance == 0.02
    for key in ("upright", "level"):
        s = found[key].setting
        assert (s["radius_m"], s["mass_kg"], s["offset"], s["friction"], s["spin_rad_s"], s["tilt_rad"]) == (
            0.015,
            0.015,
            0.1,
            0.1,
            100.0,
            0.1,
        )
    s = found["part_way"].setting
    assert (s["offset"], s["ratio"], s["axial"]) == (0.15, 1.25, pytest.approx(0.32))
