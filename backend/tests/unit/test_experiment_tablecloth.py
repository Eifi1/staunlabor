"""The tablecloth trick's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the page's
table (UCSB's 0.16 under the plate, the table's 0.4, 40 cm to the cloth's edge
and to the table's), the start's 1.5 m/s with 0.32 s under the cloth, 0.50 m/s,
8.1 cm on the cloth and 3.2 cm on the table, 11.3 cm in all, the friction's
0.94 N and its 0.30 N·s; riding along below 1.12 m/s, on the table from
1.14 m/s, less than 2 cm from 3.07 m/s (3.08 leaves 1.99 cm); twice as fast
about a quarter, 4.7 mm, then 1.8 mm at 10 m/s; the dishes alike in their slide,
their pushes 0.30, 0.23 and 0.63 N·s; the bottle's front edge lifting on the
table, the glass's only past 0.64, the plate's never; the olympiad's 1.1 m/s
and its vase stopping at the edge; the course against a step-by-step run; the
least speed against the slide; the refusals; and the checks' figures held to
their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import tablecloth, tablecloth_figures

pytestmark = pytest.mark.unit

PAGE = tablecloth.Tablecloth()
OLYMPIAD = {"cloth_mu": 0.2, "table_mu": 0.4, "behind_m": 0.3, "edge_m": 0.3}


def at_speed(v: float, **more: float | str) -> tablecloth.Tablecloth:
    return tablecloth.Tablecloth(speed_m_s=v, **more)  # type: ignore[arg-type]


def test_the_page_s_table_is_ucsb_s_cloth_on_an_assumed_table_40_cm_each_way():
    assert PAGE.speed_m_s == 1.5 and PAGE.cloth_mu == 0.16 and PAGE.table_mu == 0.4
    assert PAGE.behind_m == 0.4 and PAGE.edge_m == 0.4 and PAGE.dish == "plate"
    # UCSB's 11.85 N to keep the plate sliding under 73.2 N: 0.16.
    assert f"{11.85 / 73.2:.2f}" == "0.16" and f"{13.7 / 73.2:.2f}" == "0.19"
    assert tablecloth.TARGET_M == 0.02 and tablecloth.DROP_M == 0.75


def test_at_the_start_the_plate_slides_11_3_cm_8_1_on_the_cloth_3_2_on_the_table():
    f, c = tablecloth_figures(PAGE), tablecloth.course(PAGE)
    assert f"{f.slip_s:.2f}" == "0.32" and f"{f.off_m_s:.2f}" == "0.50"
    assert f"{100 * c.off_m:.1f}" == "8.1" and f"{100 * (c.rest_m - c.off_m):.1f}" == "3.2"
    assert f"{100 * f.moved_m:.1f}" == "11.3" and f.moved_m == pytest.approx(f.slide_m, rel=1e-14)
    assert f"{c.stop_s:.2f}" == "0.45" and not f.falls and not f.rides
    # The friction's 0.94 N for 0.32 s: 0.30 N·s, the plate's momentum as it leaves the cloth.
    force = PAGE.cloth_mu * tablecloth.DISHES["plate"].mass_kg * tablecloth.G
    assert f"{force:.2f}" == "0.94" and f"{f.impulse_n_s:.2f}" == "0.30"
    assert f.impulse_n_s == pytest.approx(force * f.slip_s, rel=1e-14)
    assert f.impulse_n_s == pytest.approx(0.6 * f.off_m_s, rel=1e-14)


def test_below_1_12_m_s_it_rides_along_from_1_14_it_stays_from_3_07_it_moves_less_than_2_cm():
    f = tablecloth_figures(PAGE)
    assert f"{f.leave_m_s:.2f}" == "1.12" and f"{f.stay_m_s:.2f}" == "1.14" and f"{f.target_m_s:.2f}" == "3.07"
    slow = tablecloth_figures(at_speed(1.12))
    assert slow.rides and slow.falls and slow.moved_m is None and slow.slide_m is None
    between = tablecloth_figures(at_speed(1.13))
    assert not between.rides and between.falls and between.slide_m > PAGE.edge_m
    assert not tablecloth_figures(at_speed(1.14)).falls
    assert tablecloth_figures(at_speed(f.stay_m_s)).moved_m == pytest.approx(PAGE.edge_m, rel=1e-12)
    assert tablecloth_figures(at_speed(f.target_m_s)).moved_m == pytest.approx(0.02, rel=1e-12)
    # The button's 3.08 m/s, the speed rounded up to the slider's hundredth: 1.99 cm.
    assert math.ceil(100 * f.target_m_s) / 100 == 3.08
    assert f"{100 * tablecloth_figures(at_speed(3.08)).moved_m:.2f}" == "1.99"
    assert tablecloth_figures(at_speed(3.06)).moved_m > 0.02


def test_twice_as_fast_it_slides_about_a_quarter_4_7_mm_then_1_8_mm_at_10_m_s():
    target = tablecloth_figures(PAGE).target_m_s
    twice = tablecloth_figures(at_speed(2 * target))
    assert f"{2 * target:.2f}" == "6.14" and f"{1000 * twice.moved_m:.1f}" == "4.7"
    assert 0.23 < twice.moved_m / 0.02 < 0.25
    assert f"{1000 * tablecloth_figures(at_speed(10.0)).moved_m:.1f}" == "1.8"
    # Fast, t₁ → L/v and the slide → μ_D·g·L²·(1 + μ_D/μ_T)/(2v²).
    limit = 0.16 * tablecloth.G * 0.4**2 * (1 + 0.16 / 0.4) / 2
    assert tablecloth.slide_m(at_speed(20.0)) * 20.0**2 == pytest.approx(limit, rel=0.02)
    assert tablecloth.slide_m(at_speed(20.0)) / tablecloth.slide_m(at_speed(10.0)) == pytest.approx(0.25, abs=0.003)
    slides = [tablecloth.slide_m(at_speed(v)) for v in (1.13, 1.5, 2, 3, 5, 8, 13, 20)]
    assert slides == sorted(slides, reverse=True)


def test_the_cloth_slips_under_the_plate_0_32_s_at_1_5_m_s_0_135_s_at_3_07_0_066_s_at_6_14():
    target = tablecloth_figures(PAGE).target_m_s
    slips = [tablecloth_figures(at_speed(v)).slip_s for v in (1.5, target, 2 * target)]
    assert [f"{s:.3f}" for s in slips] == ["0.320", "0.135", "0.066"]
    # The olympiad's vase at 2 m/s leaves the cloth after 0.163 s.
    assert f"{tablecloth.leave_s(at_speed(2.0, **OLYMPIAD)):.3f}" == "0.163"


def test_every_dish_slides_alike_only_its_push_grows_with_its_mass():
    found = {d: tablecloth_figures(tablecloth.Tablecloth(dish=d)) for d in tablecloth.DISHES}
    assert {f"{100 * f.moved_m:.1f}" for f in found.values()} == {"11.3"}
    assert [f"{f.impulse_n_s:.2f}" for f in found.values()] == ["0.30", "0.23", "0.63"]


def test_the_bottle_lifts_its_front_edge_braking_on_the_table_the_glass_only_past_0_64_the_plate_never():
    bottle = tablecloth_figures(tablecloth.Tablecloth(dish="bottle"))
    assert bottle.lifts_table and not bottle.lifts_cloth
    assert f"{0.4 * 11:.1f}" == "4.4" and f"{bottle.lift_mu:.2f}" == "0.34"
    glass = tablecloth.Tablecloth(dish="glass")
    assert f"{tablecloth_figures(glass).lift_mu:.2f}" == "0.64"
    assert not tablecloth_figures(glass).lifts_table
    assert tablecloth_figures(tablecloth.Tablecloth(dish="glass", table_mu=0.65)).lifts_table
    assert tablecloth_figures(PAGE).lift_mu == 7.5
    # The bottle riding along never slides on the table, so the table lifts nothing.
    assert not tablecloth_figures(tablecloth.Tablecloth(dish="bottle", speed_m_s=1.0)).lifts_table
    # On the cloth only a rough cloth lifts it: past 0.34.
    assert tablecloth_figures(tablecloth.Tablecloth(dish="bottle", cloth_mu=0.35)).lifts_cloth


def _run(tc: tablecloth.Tablecloth, steps: int = 200_000, until: float = 1.5) -> list[tuple[float, float]]:
    """The dish stepped by hand: kinetic friction ``μ_D·g`` towards the cloth's
    speed while it slips on the cloth, none while it moves as fast as the
    cloth, ``−μ_T·g`` on the bare table until it stops; off the table's edge it
    is no longer followed. Every 1000 steps its place."""
    dt = until / steps
    a1, a2, v = tc.cloth_mu * tablecloth.G, tc.table_mu * tablecloth.G, tc.speed_m_s
    x = u = 0.0
    out = []
    for k in range(steps):
        t = k * dt
        cloth_edge = -tc.behind_m + v * t
        if x > tc.edge_m:
            break
        u = min(v, u + a1 * dt) if cloth_edge < x else max(0.0, u - a2 * dt)
        x += u * dt
        if k % 1000 == 999:
            out.append(((k + 1) * dt, x))
    return out


@pytest.mark.parametrize("v", [1.0, 1.5, 3.0])
def test_the_course_is_the_dish_stepped_by_hand(v):
    tc = at_speed(v)
    for t, x in _run(tc):
        assert tablecloth.at(tc, t).dish_m == pytest.approx(x, abs=2e-5), (v, t)


def test_the_course_runs_on_without_a_jump_from_phase_to_phase():
    for tc in (PAGE, at_speed(1.0), at_speed(1.13), at_speed(0.5, edge_m=0.05), at_speed(20.0, dish="bottle")):
        c = tablecloth.course(tc)
        marks = [m for m in (c.slip_s, c.edge_s, c.stop_s, c.floor_s) if m is not None]
        for m in marks:
            before, after = tablecloth.at(tc, m - 1e-9), tablecloth.at(tc, m + 1e-9)
            assert after.dish_m == pytest.approx(before.dish_m, abs=1e-6)
        places = [tablecloth.at(tc, k / 200).dish_m for k in range(400)]
        assert places == sorted(places)


def test_slowly_it_comes_along_falls_off_the_edge_and_lands_on_the_floor():
    tc = at_speed(1.0)
    c = tablecloth.course(tc)
    assert c.catch_s == pytest.approx(1.0 / (0.16 * tablecloth.G)) and c.leave_s is None
    assert f"{c.catch_s:.2f}" == "0.64" and c.stop_s is None and c.edge_m_s == 1.0
    assert tablecloth.at(tc, 0.66).phase == "riding" and tablecloth.at(tc, 0.66).dish_m_s == 1.0
    fall = math.sqrt(2 * 0.75 / tablecloth.G)
    assert f"{fall:.2f}" == "0.39" and c.floor_s == pytest.approx(c.edge_s + fall)
    assert tablecloth.at(tc, c.edge_s + fall / 2).phase == "falling"
    end = tablecloth.at(tc, c.floor_s + 1)
    assert end.phase == "floor" and end.drop_m == pytest.approx(0.75) and end.dish_m == pytest.approx(0.4 + fall)
    # Close to the edge it is over it before the cloth's edge has passed.
    near = tablecloth.course(at_speed(1.5, edge_m=0.05))
    assert near.leave_s is None and near.catch_s is None and near.edge_s == pytest.approx(math.sqrt(0.1 / 1.569064))
    assert near.edge_s < tablecloth.leave_s(at_speed(1.5, edge_m=0.05))


def test_the_least_speed_for_a_slide_gives_that_slide_or_the_speed_it_leaves_the_cloth_at():
    for s in (0.001, 0.02, 0.1, 0.4, 0.559):
        v = tablecloth.speed_for_m_s(PAGE, s)
        assert tablecloth.slide_m(at_speed(v)) == pytest.approx(s, rel=1e-10)
        assert tablecloth.slide_m(at_speed(v * 1.001)) < s
    # 1.4 · 40 cm = 56 cm is as far as a dish that leaves the cloth slides.
    assert tablecloth.speed_for_m_s(PAGE, 0.6) == tablecloth.leave_speed_m_s(PAGE)
    edge = at_speed(tablecloth.leave_speed_m_s(PAGE))
    assert tablecloth.slide_m(edge) == pytest.approx(0.56, rel=1e-9) and not tablecloth.figures(edge).rides


def test_the_olympiad_s_vase_needs_1_1_m_s_and_then_stops_at_the_table_s_edge():
    least = tablecloth_figures(at_speed(2.0, **OLYMPIAD)).stay_m_s
    assert f"{least:.1f}" == "1.1" and f"{least:.4f}" == "1.1072"
    edge = tablecloth_figures(at_speed(least, **OLYMPIAD))
    assert edge.moved_m == pytest.approx(0.3, rel=1e-12) and not edge.falls
    # The olympiad's x ≤ μT/(μT + μD): it leaves the cloth at two thirds of the radius at most.
    assert tablecloth.course(at_speed(least, **OLYMPIAD)).off_m == pytest.approx(0.2, rel=1e-12)


def test_the_engine_refuses_what_no_table_can_be():
    for bad in (
        {"speed_m_s": 0.05},
        {"speed_m_s": math.inf},
        {"cloth_mu": 0.0},
        {"table_mu": 1.5},
        {"behind_m": 0.01},
        {"edge_m": 2.0},
        {"dish": "cup"},
    ):
        with pytest.raises(ValueError):
            tablecloth.Tablecloth(**bad)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="at or after"):
        tablecloth.at(PAGE, -1.0)
    with pytest.raises(ValueError, match="more than naught"):
        tablecloth.speed_for_m_s(PAGE, 0.0)


def test_the_six_checks_hold():
    found = results("tablecloth")
    assert [r.key for r in found] == ["least_speed", "at_edge", "off_speed", "slide", "leave_speed", "impulse"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, False, False, False, True]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("tablecloth")}
    assert f"{found['least_speed'].expected:.4f}" == "1.1072" and found["least_speed"].setting["speed_m_s"] == 1.1072
    k = math.sqrt(1.5)
    assert f"{k + 1 / k:.5f}" == "2.04124" and f"{math.sqrt(0.3 * 0.2 * tablecloth.G / 2):.5f}" == "0.54240"
    assert found["at_edge"].expected == 0.3
    assert f"{found['off_speed'].expected:.4f}" == "0.3198" and found["off_speed"].setting["speed_m_s"] == 2.0
    assert f"{100 * found['slide'].expected:.2f}" == "11.27"
    assert f"{found['leave_speed'].expected:.4f}" == "1.0848" and found["leave_speed"].setting["speed_m_s"] == 1.09
    assert tablecloth_figures(at_speed(1.09, **OLYMPIAD)).falls
    assert f"{found['impulse'].expected:.4f}" == "0.3016"
    for r in found.values():
        assert r.setting["dish"] == "plate" and r.setting["table_mu"] == 0.4
