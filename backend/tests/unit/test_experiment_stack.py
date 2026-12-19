"""The floating ring magnets' engine against the figures its page states.

Every figure in the page's catalogue sentences is asserted here: the page's
ferrite ring (32 mm across, a 17 mm hole, 6 mm thick, 0.385 T, 5 g/cm³) of
17.3 g and 1.06 A·m², pushed off another with 17.45 N at contact, 103 times its
weight; Vokoun et al.'s force for cylinders at every gap and at contact; the
dipole's far off, a sixth of it at the bottom gap and three eighths at the top;
five rings 13.4, 14.5, 18.8 and 27.4 mm apart, the top gap 2.04 times the
bottom one, 104.2 mm high, as dipoles 25.2 to 37.8 mm and 1.50 times; the force
falling as the 2.5th power between them; the balance reading the four floating
rings' 0.679 N; two to eight rings, 29.6 mm alone, the ratio from 1.35 to 2.88,
the top gap 27.1 to 29.6 mm, the second gap the smallest of eight; neodymium
37.6 to 60.8 mm, 1.62 against 1.46, 200 N at contact; a push of 1 N, 7.5 to
9.5 mm and 62.8 mm high, the second gap shut first, from 12.97 N; the solve's bounds;
the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks import stack as checked
from staunlabor.domain.experiments import ring_magnets, stack_figures

pytestmark = pytest.mark.unit

r = ring_magnets
PAGE = r.Ring()
NEODYMIUM = r.Ring(remanence_t=1.305, material="neodymium")


def _mm(metres: float, digits: int = 1) -> str:
    return f"{metres * 1000:.{digits}f}"


def test_the_page_s_ring_is_a_ferrite_ring_of_17_3_g_pushed_off_another_with_17_45_n():
    assert (PAGE.outer_m, PAGE.inner_m, PAGE.thickness_m, PAGE.remanence_t, PAGE.material) == (
        0.032,
        0.017,
        0.006,
        0.385,
        "ferrite",
    )
    assert r.DENSITY_KG_M3 == {"ferrite": 5000.0, "neodymium": 7500.0}
    assert r.REMANENCE_T == {"ferrite": 0.385, "neodymium": 1.305}
    shown = stack_figures(PAGE, r.Stack())
    assert f"{shown.mass_kg * 1000:.1f}" == "17.3" and f"{shown.moment_a_m2:.2f}" == "1.06"
    assert f"{shown.contact_n:.2f}" == "17.45" and round(shown.contact_n / shown.weight_n) == 103


@pytest.mark.parametrize("gap", [0.0, 1e-5, 1e-4, 1e-3, 0.005, 0.02])
def test_for_cylinders_the_force_is_vokoun_s_at_every_gap(gap: float):
    # Eqs. (6) and (7) with elliptic integrals, against the walls' sheets summed by quadrature.
    cylinder = checked._VOKOUN
    by_hand = checked._vokoun_n(0.0015, 0.003, checked._VOKOUN_M, gap)
    assert r.repulsion_n(cylinder, gap) == pytest.approx(by_hand, rel=1e-9)
    disc = r.Ring(outer_m=0.06, inner_m=0.0, thickness_m=0.002)
    assert r.repulsion_n(disc, gap) == pytest.approx(checked._vokoun_n(0.03, 0.002, 0.385 / r.MU0, gap), rel=1e-9)


def test_the_force_is_the_energy_s_slope_and_its_slope_the_stiffness():
    for ring in (PAGE, NEODYMIUM, checked._DISC):
        for gap in (0.002, 0.0134, 0.05):
            h = 1e-6
            w_up, f_up, _ = r._exact(ring, gap + h)
            w_down, f_down, _ = r._exact(ring, gap - h)
            _, f, df = r._exact(ring, gap)
            assert -(w_up - w_down) / (2 * h) == pytest.approx(f, rel=1e-6)
            assert (f_up - f_down) / (2 * h) == pytest.approx(df, rel=1e-6)


def test_far_off_the_force_is_the_dipole_s_close_up_a_sixth_of_it():
    # The next term falls as the distance squared: a quarter as large each time it doubles.
    off = [r.repulsion_n(PAGE, g) / r.repulsion_n(PAGE, g, "dipole") - 1 for g in (0.494, 0.994, 1.994)]
    assert -2e-3 < off[1] < 0 and off[1] / off[0] == pytest.approx(0.25, rel=0.01)
    assert off[2] / off[1] == pytest.approx(0.25, rel=0.01)
    shown = stack_figures(PAGE, r.Stack())
    bottom, top = shown.gaps_m[0], shown.gaps_m[-1]
    near, far = (r.repulsion_n(PAGE, g) / r.repulsion_n(PAGE, g, "dipole") for g in (bottom, top))
    assert f"{near:.3f}" == "0.165" and f"{far:.3f}" == "0.372"
    assert round(r.repulsion_n(PAGE, bottom, "dipole") / r.repulsion_n(PAGE, bottom)) == 6


def test_five_rings_float_13_4_to_27_4_mm_apart_the_top_gap_2_04_times_the_bottom():
    shown = stack_figures(PAGE, r.Stack())
    assert [_mm(g) for g in shown.gaps_m] == ["13.4", "14.5", "18.8", "27.4"]
    assert (shown.largest, shown.smallest, shown.closed) == (3, 0, (False,) * 4)
    assert f"{shown.ratio:.2f}" == "2.04" and _mm(shown.top_m) == "104.2"
    assert [_mm(g) for g in shown.dipole_gaps_m] == ["25.2", "27.0", "30.6", "37.8"]
    assert f"{shown.dipole_ratio:.2f}" == "1.50"
    assert shown.heights_m[0] == 0.0 and shown.heights_m[1] == pytest.approx(PAGE.thickness_m + shown.gaps_m[0])
    # Five Newton steps from the neighbours' gaps, each one evaluation of every pair.
    found = r.balance(PAGE, r.Stack())
    assert (found.steps, found.evaluations) == (5, 5)


def test_each_gap_carries_the_rings_above_it_and_the_balance_reads_their_weight():
    stack = r.Stack()
    shown = stack_figures(PAGE, stack)
    loads = [(stack.rings - 1 - c) * shown.weight_n for c in range(stack.rings - 1)]
    across = r._state(PAGE, list(shown.gaps_m), loads, "exact").across
    assert across == pytest.approx(loads, rel=1e-12)
    assert f"{shown.scale_n:.3f}" == "0.679" and shown.scale_n == pytest.approx(4 * shown.weight_n, rel=1e-12)


def test_between_the_bottom_and_the_top_gap_the_force_falls_as_the_2_5th_power():
    shown = stack_figures(PAGE, r.Stack())
    t = PAGE.thickness_m
    bottom, top = shown.gaps_m[0] + t, shown.gaps_m[-1] + t
    power = math.log(r.repulsion_n(PAGE, bottom - t) / r.repulsion_n(PAGE, top - t)) / math.log(top / bottom)
    assert f"{power:.1f}" == "2.5"
    # The dipole's own power, four, between the same two.
    assert math.log(r.repulsion_n(PAGE, bottom - t, "dipole") / r.repulsion_n(PAGE, top - t, "dipole")) / math.log(
        top / bottom
    ) == (pytest.approx(4.0, rel=1e-12))


def test_more_rings_squeeze_the_bottom_gap_and_leave_the_top_one():
    shown = {n: stack_figures(PAGE, r.Stack(rings=n)) for n in range(2, 9)}
    assert _mm(shown[2].gaps_m[0]) == "29.6" and shown[2].ratio == 1.0
    assert [f"{shown[n].ratio:.2f}" for n in (3, 8)] == ["1.35", "2.88"]
    ratios = [shown[n].ratio for n in range(2, 9)]
    assert ratios == sorted(ratios), "every ring more widens the spread"
    tops = [shown[n].gaps_m[-1] for n in range(3, 9)]
    assert [_mm(min(tops)), _mm(max([*tops, shown[2].gaps_m[0]]))] == ["27.1", "29.6"]
    # Eight rings: the second gap is the smallest, a hair under the first.
    eight = shown[8]
    assert eight.smallest == 1 and [_mm(g, 2) for g in eight.gaps_m[:2]] == ["9.58", "9.57"]


def test_neodymium_rings_float_further_apart_and_nearer_the_dipole_s_spread():
    shown = stack_figures(NEODYMIUM, r.Stack())
    assert [_mm(shown.gaps_m[0]), _mm(shown.gaps_m[-1])] == ["37.6", "60.8"]
    assert [f"{shown.ratio:.2f}", f"{shown.dipole_ratio:.2f}"] == ["1.62", "1.46"]
    assert round(shown.contact_n) == 200


def test_a_push_on_the_top_ring_squeezes_every_gap_and_from_12_97_n_shuts_the_second():
    pushed = stack_figures(PAGE, r.Stack(push_n=1.0))
    assert [_mm(g) for g in pushed.gaps_m] == ["7.6", "7.5", "8.1", "9.5"] and _mm(pushed.top_m) == "62.8"
    assert pushed.smallest == 1
    assert not any(r.balance(PAGE, r.Stack(push_n=12.96)).closed)
    assert r.balance(PAGE, r.Stack(push_n=12.98)).closed == (False, True, False, False)
    shut = stack_figures(PAGE, r.Stack(push_n=20.0))
    assert shut.closed == (True,) * 4 and shut.ratio is None and shut.top_m == pytest.approx(5 * 0.006)


@pytest.mark.parametrize(
    "ring",
    [
        PAGE,
        NEODYMIUM,
        r.Ring(outer_m=0.003, inner_m=0.0, thickness_m=0.001, remanence_t=1.5, material="neodymium"),
        r.Ring(outer_m=0.06, inner_m=0.0, thickness_m=0.001, remanence_t=0.385),
        r.Ring(outer_m=0.06, inner_m=0.048, thickness_m=0.001, remanence_t=1.5, material="neodymium"),
        r.Ring(outer_m=0.06, inner_m=0.0, thickness_m=0.02, remanence_t=0.1),
        r.Ring(outer_m=0.01, inner_m=0.004, thickness_m=0.002, remanence_t=0.385),
    ],
)
def test_the_solve_comes_to_rest_within_its_bounds_at_the_corners(ring: r.Ring):
    for rings in (3, 8):
        for push in (0.0, 1.0, 20.0):
            stack = r.Stack(rings=rings, push_n=push)
            found = r.balance(ring, stack)
            assert found.steps <= 16 and found.evaluations <= 20
            loads = [(rings - 1 - c) * r.weight_n(ring) + push for c in range(rings - 1)]
            across = r._state(ring, list(found.gaps_m), loads, "exact").across
            for g, load, f in zip(found.gaps_m, loads, across, strict=True):
                # Open: the forces carry the load; shut: the rings press on each other.
                assert abs(f - load) <= 1e-9 * load if g > 0 else f <= load


def test_the_engine_refuses_what_the_page_cannot_set():
    for bad in (
        {"outer_m": 0.0029},
        {"outer_m": 0.061},
        {"inner_m": -0.001},
        {"inner_m": 0.0257},
        {"outer_m": 0.006, "inner_m": 0.0041},
        {"thickness_m": 0.0009},
        {"thickness_m": 0.021},
        {"remanence_t": 0.09},
        {"remanence_t": 1.51},
        {"remanence_t": math.nan},
        {"material": "alnico"},
    ):
        with pytest.raises(ValueError):
            r.Ring(**bad)  # type: ignore[arg-type]
    assert r.widest_hole_m(0.032) == pytest.approx(0.0256) and r.widest_hole_m(0.006) == pytest.approx(0.004)
    for bad_stack in ({"rings": 1}, {"rings": 9}, {"rings": 5.0}, {"rings": True}, {"push_n": -0.1}, {"push_n": 20.1}):
        with pytest.raises(ValueError):
            r.Stack(**bad_stack)  # type: ignore[arg-type]
    with pytest.raises(ValueError):
        r.repulsion_n(PAGE, -1e-9)
    with pytest.raises(ValueError):
        r.repulsion_n(PAGE, math.inf, "dipole")


def test_the_five_checks_hold():
    found = results("stack")
    assert [x.key for x in found] == ["contact", "measured", "disc", "dipole", "balance"]
    for x in found:
        assert x.deviation <= x.tolerance, x.key
    assert [x.derived for x in found] == [False, False, True, True, False]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {x.key: x for x in results("stack")}
    assert f"{found['contact'].expected:.3f}" == "2.758" and f"{found['contact'].measured:.2f}" == "2.76"
    assert found["measured"].expected == 2.63 and f"{100 * found['measured'].deviation:.1f}" == "4.9"
    assert _mm(found["disc"].expected, 2) == "36.22" and f"{r.mass_kg(checked._DISC) * 1000:.1f}" == "24.1"
    assert [_mm(found["dipole"].expected, 2), _mm(found["dipole"].measured, 2)] == ["15.90", "15.95"]
    assert f"{100 * found['dipole'].deviation:.1f}" == "0.3"
    # The upper cylinder floats a good five of its diameters over the lower.
    assert 5 < found["dipole"].measured / 0.003 < 5.5
    assert f"{found['balance'].expected:.4f}" == "0.6793"
    assert f"{checked._VOKOUN.remanence_t:.3f}" == "1.079"
