"""Leonardo's bridge: the engine, every figure its page states, and its checks."""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import cases, results
from staunlabor.domain.experiments import leonardo_bridge as e
from staunlabor.domain.experiments.constants import G

pytestmark = pytest.mark.unit

BRIDGE = e.Bridge()
#: Aummonier et al.'s bridge is flat: sticks 4 m long and 5 mm thin, weightless, 100 kg in the middle.
FLAT = e.Bridge(crossbars=3, length_m=4.0, thickness_m=0.005, wood_kg_m3=0.0, walker_kg=100.0)
#: A few sticks of every kind the page offers, for the claims about all bridges.
GRID = [
    e.Bridge(crossbars=n, length_m=length, thickness_m=length * share, wood_kg_m3=wood, walker_kg=70.0, walker_at=at)
    for length in (0.3, 2.0, 4.0)
    for share in (0.0125, 0.04, 0.08)
    if e.THINNEST_M <= length * share <= e.THICKEST_M
    for n in range(2, e.most_crossbars(length, length * share) + 1, 2)
    for wood in (0.0, 500.0)
    for at in (-0.7, 0.0, 0.4)
]


def _middle_force(b: e.Bridge, crossbar: int) -> float:
    return next(
        e.forces(b).normal_n[i] for i, c in enumerate(e.contacts(b.crossbars)) if c.crossbar == crossbar and c.middle
    )


def _end_force(b: e.Bridge, crossbar: int, stick: int) -> float:
    return next(
        e.forces(b).normal_n[i]
        for i, c in enumerate(e.contacts(b.crossbars))
        if c.crossbar == crossbar and c.stick == stick and not c.middle
    )


def _grips(b: e.Bridge) -> list[float]:
    f = e.forces(b)
    return [abs(t) / n for t, n in zip(f.friction_n, f.normal_n, strict=True)]


def test_the_page_s_bridge_is_twelve_sticks_2_m_long_and_8_cm_thick_with_a_walker_of_70_kg_in_the_middle():
    b = BRIDGE
    assert (b.crossbars, b.length_m, b.thickness_m, b.wood_kg_m3, b.walker_kg, b.walker_at) == (
        4,
        2.0,
        0.08,
        500.0,
        70.0,
        0.0,
    )
    g = e.geometry(b)
    assert g.sticks == 12
    # A stick of pine, 500 kg/m³: 5.03 kg, the twelve 60.3 kg.
    assert g.stick_kg == pytest.approx(500 * math.pi * 0.04**2 * 2, rel=1e-15)
    assert g.sticks * g.stick_kg == pytest.approx(60.32, abs=0.005)


def test_the_page_states_wood_s_friction_from_the_table_dry_0_25_to_0_62_and_wet_0_2():
    assert e.GRIP_DRY == (0.25, 0.62)
    assert e.GRIP_WET == 0.2
    assert (e.WOOD_KG_M3, e.OVERHANG, e.SLENDER) == (500.0, 1.0, 10.0)
    assert e.VERDICTS == ("smooth", "rough", "slips", "apart")


def test_every_crossbar_bends_the_bridge_by_theta_with_tan_half_theta_four_thicknesses_over_the_reach():
    g = e.geometry(BRIDGE)
    # ℓ = 2 − 2·0.08 = 1.84 m; tan(θ/2) = 0.32/1.84: θ = 19.7°, R = 2.725 m.
    assert g.reach_m == pytest.approx(1.84, rel=1e-15)
    assert math.tan(g.kink_rad / 2) == pytest.approx(4 * 0.08 / 1.84, rel=1e-14)
    assert math.degrees(g.kink_rad) == pytest.approx(19.73, abs=0.005)
    assert g.radius_m == pytest.approx(2.725, rel=1e-13)
    # R·(1 − cos θ) = 2·d: the ends two thicknesses up; 2·R·sin θ = ℓ.
    assert g.radius_m * (1 - math.cos(g.kink_rad)) == pytest.approx(2 * 0.08, rel=1e-13)
    assert 2 * g.radius_m * math.sin(g.kink_rad) == pytest.approx(1.84, rel=1e-13)


def test_the_crossbars_lie_on_one_circle_and_every_contact_is_one_thickness_from_the_pair_s_axis():
    for b in (BRIDGE, replace(BRIDGE, crossbars=7), FLAT, e.Bridge(crossbars=5, length_m=0.24, thickness_m=0.0075)):
        g = e.geometry(b)
        n, d = b.crossbars, b.thickness_m
        middle_y = g.crossbars_y_m[0] - g.radius_m * math.cos(-(n + 1) / 2 * g.kink_rad)
        for j, (x, y) in enumerate(zip(g.crossbars_x_m, g.crossbars_y_m, strict=True)):
            assert math.hypot(x, y - middle_y) == pytest.approx(g.radius_m, rel=1e-12)
            assert math.atan2(x, y - middle_y) == pytest.approx((j - (n + 1) / 2) * g.kink_rad, abs=1e-12)
        for c in e.contacts(n):
            k = c.stick - 1
            slope = g.sticks_slope_rad[k]
            # Signed distance of the crossbar's middle from the pair's axis, upward positive.
            dx = g.crossbars_x_m[c.crossbar] - g.sticks_x_m[k]
            dy = g.crossbars_y_m[c.crossbar] - g.sticks_y_m[k]
            above = -dx * math.sin(slope) + dy * math.cos(slope)
            # The crossbar on the middle lies over the pair, the ones at its ends under it.
            assert above == pytest.approx(d if c.middle else -d, rel=1e-9)
        # The banks' sticks lie on the ground.
        assert g.crossbars_y_m[0] == pytest.approx(d / 2, rel=1e-12)
        assert g.crossbars_y_m[-1] == pytest.approx(d / 2, rel=1e-12)


def test_twelve_sticks_span_4_13_m_and_stand_1_09_m_high():
    g = e.geometry(BRIDGE)
    assert g.span_m == pytest.approx(2 * g.radius_m * math.sin(5 * g.kink_rad / 2), rel=1e-14)
    assert g.span_m == pytest.approx(4.134, abs=5e-4)
    assert g.height_m == pytest.approx(1.093, abs=5e-4)


def test_half_as_thick_sticks_bend_only_9_5_degrees_and_without_thickness_the_bridge_would_lie_flat():
    assert math.degrees(e.kink_rad(2.0, 0.04)) == pytest.approx(9.53, abs=0.005)
    # Thin sticks: the span nears (n + 1) half reaches, the arch nears flat.
    thin = e.Bridge(crossbars=4, length_m=4.0, thickness_m=0.005)
    g = e.geometry(thin)
    assert g.span_m == pytest.approx(5 * g.reach_m / 2, rel=2e-4)
    assert g.height_m < 0.01 * g.span_m


def test_more_sticks_lengthen_the_bridge_by_less_each_time_until_a_half_circle_and_no_further():
    most = e.most_crossbars(2.0, 0.08)
    assert most == 8
    theta = e.kink_rad(2.0, 0.08)
    assert (most + 1) * theta <= math.pi < (most + 2) * theta
    spans = [e.geometry(replace(BRIDGE, crossbars=n)).span_m for n in range(2, most + 1)]
    steps = [b - a for a, b in itertools.pairwise(spans)]
    assert all(s > 0 for s in steps)
    assert all(b < a for a, b in itertools.pairwise(steps))
    # 24 sticks reach the half circle: 5.45 m.
    assert spans[-1] == pytest.approx(5.449, abs=5e-4)
    with pytest.raises(ValueError, match="half circle"):
        replace(BRIDGE, crossbars=most + 1)
    # The page's thickest stick, 8 % of its length, still allows three crossbars.
    for length in (0.2, 1.0, 4.0):
        assert e.most_crossbars(length, min(e.THICKEST_M, 0.08 * length)) >= 3


@pytest.mark.parametrize("n", [3, 5, 7, 9])
def test_a_flat_bridge_with_an_odd_count_presses_f_n_plus_1_over_4_under_its_middle_crossbar(n: int):
    b = replace(FLAT, crossbars=n)
    load = b.walker_kg * G
    c = (n + 1) // 2
    assert _middle_force(b, c) == pytest.approx(load * (n + 1) / 4, rel=5e-4)
    assert _end_force(b, c, c - 1) == pytest.approx(load * (n - 1) / 8, rel=5e-4)
    assert _end_force(b, c, c + 1) == pytest.approx(load * (n - 1) / 8, rel=5e-4)


@pytest.mark.parametrize("n", [2, 4, 6, 8])
def test_a_flat_bridge_with_an_even_count_presses_f_n_over_4_under_each_middle_crossbar(n: int):
    b = replace(FLAT, crossbars=n)
    load = b.walker_kg * G
    c = n // 2
    assert _middle_force(b, c) == pytest.approx(load * n / 4, rel=5e-4)
    assert _end_force(b, c, c + 1) == pytest.approx(load * n / 8, rel=5e-4)


def test_the_flat_bridge_bends_0_57_degrees_a_crossbar_and_needs_almost_no_friction():
    assert math.degrees(e.geometry(FLAT).kink_rad) == pytest.approx(0.574, abs=5e-4)
    assert e.forces(FLAT).needed_grip < 0.01
    # Its middle crossbar carries the 100 kg whole: 981 N.
    assert _middle_force(FLAT, 2) == pytest.approx(980.7, abs=0.05)


def test_flat_a_pair_s_two_ends_each_take_half_of_the_push_on_its_middle():
    b = replace(FLAT, crossbars=3)
    f = e.forces(b)
    cs = e.contacts(3)
    for k in range(1, 4):
        mid = next(f.normal_n[i] for i, c in enumerate(cs) if c.stick == k and c.middle)
        ends = [f.normal_n[i] for i, c in enumerate(cs) if c.stick == k and not c.middle]
        for end in ends:
            assert end == pytest.approx(mid / 2, rel=2e-4)


@pytest.mark.parametrize("b", [BRIDGE, replace(BRIDGE, crossbars=7, walker_at=-0.6), FLAT, GRID[-1]])
def test_every_pair_and_every_crossbar_balances_along_across_and_turning(b: e.Bridge):
    g = e.geometry(b)
    f = e.forces(b)
    n = b.crossbars
    cs = e.contacts(n)
    stick_weight = e.stick_kg(b) * G
    scale = max(f.normal_n) * 2
    # The force on the pair at each contact: the push square to it (in on the
    # middle, out at the ends) and the friction along it, both pairs' sticks.
    on_pair = []
    for i, c in enumerate(cs):
        slope = g.sticks_slope_rad[c.stick - 1]
        out = (-math.sin(slope), math.cos(slope))
        along = (math.cos(slope), math.sin(slope))
        push = 2 * f.normal_n[i] * (-1 if c.middle else 1)
        fric = 2 * f.friction_n[i]
        on_pair.append((push * out[0] + fric * along[0], push * out[1] + fric * along[1]))
    for k in range(1, n + 1):
        fx = sum(on_pair[i][0] for i, c in enumerate(cs) if c.stick == k)
        fy = sum(on_pair[i][1] for i, c in enumerate(cs) if c.stick == k) - 2 * stick_weight
        assert abs(fx) < 1e-9 * scale
        assert abs(fy) < 1e-9 * scale
    for j in range(1, n + 1):
        fx = -sum(on_pair[i][0] for i, c in enumerate(cs) if c.crossbar == j)
        fy = -sum(on_pair[i][1] for i, c in enumerate(cs) if c.crossbar == j) - stick_weight - f.walker_n[j]
        assert abs(fx) < 1e-9 * scale
        assert abs(fy) < 1e-9 * scale
    # The whole bridge: the banks carry every weight, the thrusts cancel.
    total = 3 * n * stick_weight + b.walker_kg * G
    assert f.left_push_n + f.right_push_n == pytest.approx(total, rel=1e-12)
    assert f.left_thrust_n == pytest.approx(f.right_thrust_n, rel=1e-9, abs=1e-9 * scale)
    # About the left bank's contact: the right bank's push at the span between the contacts.
    left, right = g.contacts_x_m[0], g.contacts_x_m[-1]
    moment = sum(w * (x - left) for w, x in zip(f.walker_n[1:-1], g.crossbars_x_m[1:-1], strict=True))
    moment += sum(stick_weight * (x - left) for x in g.crossbars_x_m[1:-1])
    moment += sum(2 * stick_weight * (x - left) for x in g.sticks_x_m)
    assert f.right_push_n - f.walker_n[-1] == pytest.approx(moment / (right - left), rel=1e-9)


def test_the_walker_s_weight_is_shared_by_the_lever_rule_between_the_two_crossbars_either_side():
    for at in (-1.0, -0.55, 0.0, 0.3, 1.0):
        b = replace(BRIDGE, walker_at=at)
        g = e.geometry(b)
        shares = e.walker_shares_n(b, g)
        assert sum(shares) == pytest.approx(70 * G, rel=1e-15)
        assert sum(w * x for w, x in zip(shares, g.crossbars_x_m, strict=True)) == pytest.approx(
            70 * G * g.walker_x_m, abs=1e-9
        )
        assert sum(1 for w in shares if w > 0) <= 2
    # Over a bank, all of it goes to the bank's stick.
    end = replace(BRIDGE, walker_at=1.0)
    assert e.walker_shares_n(end, e.geometry(end))[-1] == pytest.approx(70 * G)


def test_the_page_s_bridge_holds_on_rough_dry_wood_needing_0_41_and_with_15_sticks_it_slips():
    f = e.forces(BRIDGE)
    assert f.needed_grip == pytest.approx(0.411, abs=5e-4)
    assert f.verdict == "rough"
    assert e.forces(replace(BRIDGE, crossbars=2)).verdict == "smooth"
    assert e.forces(replace(BRIDGE, crossbars=3)).verdict == "smooth"
    five = e.forces(replace(BRIDGE, crossbars=5))
    assert five.needed_grip == pytest.approx(0.679, abs=5e-4)
    assert five.verdict == "slips"
    # With these sticks the longest bridge that holds: 12 sticks, 4.13 m; the half circle 24 sticks.
    holds = [n for n in range(2, 9) if e.forces(replace(BRIDGE, crossbars=n)).needed_grip <= e.GRIP_DRY[1]]
    assert holds == [2, 3, 4]


def test_from_twelve_sticks_up_the_most_friction_is_needed_where_the_outer_pairs_rest_on_the_banks():
    for n in range(4, 9):
        b = replace(BRIDGE, crossbars=n)
        grips = _grips(b)
        cs = e.contacts(n)
        at_banks = max(grips[i] for i, c in enumerate(cs) if c.crossbar in (0, n + 1))
        assert at_banks == pytest.approx(max(grips), rel=1e-12)
        # And it grows: steeper feet ask more.
        if n > 4:
            assert max(grips) > max(_grips(replace(BRIDGE, crossbars=n - 1)))


def _least_squares_of_all_forces(b: e.Bridge) -> list[float]:
    """Another way to close the equations of balance: the state with the
    least squares of every push and every friction (the seats' moments left
    free), by the same Lagrange system, solved here by plain elimination."""
    rows, rhs = e.balance(b)
    unknowns, m = len(rows[0]), len(rows)
    pairs = 6 * b.crossbars
    size = unknowns + m
    a = [[0.0] * (size + 1) for _ in range(size)]
    for q in range(pairs):
        a[q][q] = 1.0
    for r, row in enumerate(rows):
        for q, v in enumerate(row):
            a[q][unknowns + r] = v
            a[unknowns + r][q] = v
        a[unknowns + r][size] = rhs[r]
    for col in range(size):
        best = max(range(col, size), key=lambda r: abs(a[r][col]))
        a[col], a[best] = a[best], a[col]
        for r in range(size):
            if r != col and a[r][col] != 0:
                factor = a[r][col] / a[col][col]
                a[r] = [x - factor * y for x, y in zip(a[r], a[col], strict=True)]
    return [a[q][size] / a[q][q] for q in range(unknowns)]


def test_statics_fixes_what_the_banks_carry_down_but_not_which_way_the_bridge_pushes_them():
    f = e.forces(BRIDGE)
    # Each bank 639 N down, the two together every weight on the bridge.
    assert f.left_push_n == pytest.approx(639.0, abs=0.05)
    assert f.left_push_n + f.right_push_n == pytest.approx((12 * e.geometry(BRIDGE).stick_kg + 70) * G, rel=1e-12)
    # The least-friction state presses the bank sticks 81 N towards the gap ...
    assert f.left_thrust_n == pytest.approx(-81.24, abs=0.005)
    # ... the least squares of all the forces balances the same bridge with
    # 768 N outward: same weights, same pushes down, the sideways share the other way.
    x = _least_squares_of_all_forces(BRIDGE)
    rows, rhs = e.balance(BRIDGE)
    assert (
        max(abs(sum(v * xq for v, xq in zip(row, x, strict=True)) - r) for row, r in zip(rows, rhs, strict=True)) < 1e-9
    )
    phi = (1 - 5 / 2) * e.geometry(BRIDGE).kink_rad
    # The first contact, the left bank's stick under the outer pair: push x[0], friction x[1].
    thrust = x[0] * math.sin(phi) + x[1] * math.cos(phi)
    down = x[0] * math.cos(phi) - x[1] * math.sin(phi)
    assert down == pytest.approx(f.left_push_n, rel=1e-9)
    assert thrust == pytest.approx(768.3, abs=0.05)
    assert thrust * f.left_thrust_n < 0


def test_the_push_under_a_crossbar_stays_within_half_a_thickness_of_its_middle_wherever_the_bridge_holds():
    for b in GRID:
        f = e.forces(b)
        if f.needed_grip <= e.GRIP_DRY[1]:
            assert max(abs(s) for s in f.seat_shift_m) <= b.thickness_m / 2


def test_weightless_sticks_with_the_walker_over_a_bank_carry_nothing_and_count_as_holding():
    f = e.forces(replace(BRIDGE, wood_kg_m3=0.0, walker_at=1.0))
    assert all(n == 0 for n in f.normal_n)
    assert f.needed_grip == 0.0
    assert f.verdict == "smooth"
    assert f.right_push_n == pytest.approx(70 * G)


def test_a_contact_that_would_have_to_pull_comes_apart_and_the_verdicts_follow_wood_s_friction():
    assert e.needed_grip((1.0, -0.5), (0.0, 0.0)) == math.inf
    assert e.verdict(math.inf) == "apart"
    assert e.needed_grip((2.0, 1.0), (0.5, -0.3)) == pytest.approx(0.3)
    assert [e.verdict(x) for x in (0.0, 0.25, 0.2500001, 0.62, 0.63)] == [
        "smooth",
        "smooth",
        "rough",
        "rough",
        "slips",
    ]


def test_the_kit_s_bridge_spans_61_cm_and_stands_14_5_cm_high():
    kit = e.Bridge(crossbars=5, length_m=0.24, thickness_m=0.0075, walker_kg=0.0)
    g = e.geometry(kit)
    assert g.sticks == 15
    assert g.span_m == pytest.approx(0.613, abs=5e-4)
    assert g.height_m == pytest.approx(0.1454, abs=5e-4)


def test_halfway_to_the_right_bank_the_page_s_walker_puts_513_n_on_it():
    f = e.forces(replace(BRIDGE, wood_kg_m3=0.0, walker_at=0.5))
    assert f.right_push_n == pytest.approx(513.2, abs=0.05)


def test_the_checks_hold_and_their_words_state_what_they_find():
    found = {r.key: r for r in results("leonardo")}
    assert set(found) == {"odd", "even", "lever", "kit_span", "kit_height"}
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert found["odd"].measured == pytest.approx(980.7, abs=0.05)
    assert found["even"].measured == pytest.approx(980.6, abs=0.05)
    assert found["odd"].deviation < 1e-4
    assert found["even"].deviation < 1e-4
    assert found["lever"].measured == pytest.approx(513.2, abs=0.05)
    assert round(found["kit_span"].measured * 100) == 61
    assert round(found["kit_height"].measured * 1000) / 10 == 14.5
    assert {c.key for c in cases("leonardo") if c.derived} == {"kit_span", "kit_height"}


@pytest.mark.parametrize(
    ("changes", "message"),
    [
        ({"crossbars": 1}, "crossbars"),
        ({"crossbars": 17}, "crossbars"),
        ({"crossbars": 4.0}, "whole number"),
        ({"crossbars": True}, "whole number"),
        ({"length_m": 0.19}, "long"),
        ({"length_m": 4.01}, "long"),
        ({"thickness_m": 0.004}, "thick"),
        ({"thickness_m": 0.16}, "thick"),
        ({"length_m": 0.5, "thickness_m": 0.06}, "ten times|10 times"),
        ({"wood_kg_m3": -1.0}, "wood"),
        ({"wood_kg_m3": 1300.0}, "wood"),
        ({"walker_kg": -1.0}, "walker"),
        ({"walker_kg": 151.0}, "walker"),
        ({"walker_at": 1.01}, "banks"),
        ({"walker_at": math.nan}, "banks"),
    ],
)
def test_it_refuses_what_is_no_bridge(changes: dict[str, object], message: str):
    with pytest.raises(ValueError, match=message):
        replace(BRIDGE, **changes)  # type: ignore[arg-type]
