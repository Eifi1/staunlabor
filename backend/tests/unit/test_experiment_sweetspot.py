"""Where the blow does not sting: the struck rod against its closed forms, and
every figure the page, its checks and `docs/experiments.md` state."""

from __future__ import annotations

import math
from dataclasses import asdict, replace
from itertools import pairwise

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import percussion_centre as e

ROD = e.Rod()
HELD = replace(ROD, weight_kg=e.HAND_KG)
#: "For a free bat, the fundamental node in the barrel and the COP are only about 1 cm apart" (Cross 2004).
FREE_BAT_CM = 1


def _percussion(r: e.Rod) -> float:
    at = e.percussion_m(r)
    assert at is not None
    return at


def _node(r: e.Rod) -> float:
    return e.nodes_m(r)[-1]


def test_the_page_starts_with_cross_s_beam_struck_near_the_tip():
    assert asdict(ROD) == {
        "length_m": 0.72,
        "mass_kg": 0.328,
        "weight_kg": 0.0,
        "weight_at_m": 0.07,
        "grip_m": 0.02,
        "hit_m": 0.66,
    }
    f = e.figures(ROD)
    assert round(f.jolt_m_s, 2) == -4.15 and round(f.buzz_m_s, 2) == 6.52
    assert f.buzz_hz == pytest.approx(193, rel=1e-12)


def test_the_two_spots_lie_seven_centimetres_apart():
    assert round(100 * _percussion(ROD), 1) == 48.7
    assert round(100 * _node(ROD), 1) == 55.9
    assert 7 < 100 * (_node(ROD) - _percussion(ROD)) < 7.5


def test_a_blow_on_the_one_spot_leaves_the_quiver_and_on_the_other_the_throw():
    on_percussion = e.figures(replace(ROD, hit_m=_percussion(ROD)))
    assert abs(on_percussion.jolt_m_s) < 1e-12 and abs(on_percussion.axle_ns) < 1e-12
    assert round(on_percussion.buzz_m_s, 2) == 3.64
    on_node = e.figures(replace(ROD, hit_m=_node(ROD)))
    assert on_node.buzz_m_s < 1e-12
    assert round(on_node.jolt_m_s, 2) == -1.72


def test_a_blow_in_the_middle_takes_every_place_along_alike():
    middle = replace(ROD, hit_m=0.36)
    assert e.jolt_m_s(middle, 0.02) == pytest.approx(1 / 0.328) == e.jolt_m_s(middle, 0.7)
    assert round(e.figures(middle).jolt_m_s, 2) == 3.05
    assert round(e.figures(middle).buzz_m_s, 2) == 6.46


def test_held_at_the_end_the_spot_lies_two_thirds_along_and_moves_with_the_grip():
    assert _percussion(replace(ROD, grip_m=0.0)) == pytest.approx(0.48)
    spots = [_percussion(replace(ROD, grip_m=g / 100)) for g in range(0, 21)]
    assert spots == sorted(spots) and spots[-1] > spots[0]


def test_grip_and_spot_change_places():
    """Cross's "conjugate pair": struck at the grip, the spot stays put."""
    swapped = replace(ROD, grip_m=_percussion(ROD), hit_m=ROD.grip_m)
    assert abs(e.jolt_m_s(swapped, swapped.grip_m)) < 1e-12


def test_the_throw_keeps_momentum_and_angular_momentum():
    r = e.Rod(weight_kg=0.3, weight_at_m=0.55, hit_m=0.61)
    c = e.middle_m(r)
    turn = (e.jolt_m_s(r, 0.72) - e.jolt_m_s(r, 0.0)) / 0.72
    assert e.jolt_m_s(r, c) * 0.628 == pytest.approx(e.BLOW_NS)
    assert e.inertia_kg_m2(r) * turn == pytest.approx(e.BLOW_NS * (0.61 - c))


def test_an_axle_s_push_holds_the_grip_still():
    for r in (ROD, HELD, e.Rod(weight_kg=0.2, weight_at_m=0.6, grip_m=0.1, hit_m=0.3)):
        push, mass, c = e.axle_ns(r), r.mass_kg + r.weight_kg, e.middle_m(r)
        inertia = e.inertia_kg_m2(r)
        speed = (e.BLOW_NS + push) / mass
        turn = (e.BLOW_NS * (r.hit_m - c) + push * (r.grip_m - c)) / inertia
        assert abs(speed + turn * (r.grip_m - c)) < 1e-12
    assert e.axle_ns(replace(ROD, hit_m=0.36)) < 0 < e.axle_ns(ROD)


def test_the_string_pendulum_reaches_from_the_grip_to_the_spot():
    swing = e.swing_s(ROD)
    assert swing is not None and round(swing, 2) == 1.37
    length = _percussion(ROD) - ROD.grip_m
    assert round(100 * length, 1) == 46.7
    assert swing == pytest.approx(2 * math.pi * math.sqrt(length / e.G0))


def test_the_bare_rod_s_shape_is_the_free_beam_s():
    """Wikipedia's root 1.50562π, its shape, and the nodes 22.4 % from either end."""
    assert e.root(ROD) / math.pi == pytest.approx(1.50562, abs=5e-6)
    assert e.root(ROD) == pytest.approx(e.BARE_ROOT, rel=1e-13)
    assert math.cosh(e.BARE_ROOT) * math.cos(e.BARE_ROOT) == pytest.approx(1, abs=1e-12)
    assert round(e.BARE_ROOT, 3) == 4.730
    assert (e.shape(ROD, 0.0), e.shape(ROD, 0.72)) == (pytest.approx(2), pytest.approx(2))
    lam = e.BARE_ROOT
    k = (math.cos(lam) - math.cosh(lam)) / (math.sin(lam) - math.sinh(lam))
    for xi in (0.1, 0.35, 0.5, 0.8):
        z = lam * xi
        known = math.cos(z) + math.cosh(z) - k * (math.sin(z) + math.sinh(z))
        assert e.shape(ROD, 0.72 * xi) == pytest.approx(known, abs=1e-7)
    inner, outer = e.nodes_m(ROD)
    assert round(100 * inner / 0.72, 1) == 22.4 == round(100 * (1 - outer / 0.72), 1)
    # "A good fifth of the length from the tip."
    assert 0.2 < 1 - outer / 0.72 < 0.25


@pytest.mark.parametrize("weight_at_m", [0.0, 0.07, 0.36, 0.6, 0.72])
def test_the_quiver_carries_neither_momentum_nor_angular_momentum(weight_at_m: float):
    """What a free rod's bending must obey, weight and all, and the shape's scale."""
    r = e.Rod(weight_kg=0.5, weight_at_m=weight_at_m)
    n = 2000
    share, at = 0.5 / 0.328, weight_at_m / 0.72
    xs = [(k + 0.5) / n for k in range(n)]
    phi = [e.shape(r, 0.72 * x) for x in xs]
    heavy = e.shape(r, weight_at_m)
    assert abs(sum(phi) / n + share * heavy) < 1e-4
    assert abs(sum(x * f for x, f in zip(xs, phi, strict=True)) / n + share * at * heavy) < 1e-4
    assert sum(f * f for f in phi) / n + share * heavy**2 == pytest.approx(1, abs=1e-4)


def test_a_huge_weight_leaves_the_rod_hinged_or_two_halves_clamped():
    """In the middle two cantilevers of half the length (Wikipedia: 0.596864π); on an end a hinge."""
    clamped = e.Rod(weight_kg=1000.0, weight_at_m=0.36)
    assert e.root(clamped) == pytest.approx(2 * 0.596864 * math.pi, rel=2e-4)
    hinged = e.root(e.Rod(weight_kg=1000.0, weight_at_m=0.0))
    assert math.tan(hinged) == pytest.approx(math.tanh(hinged), abs=1e-3)


def test_there_are_two_nodes_and_one_root_wherever_the_page_puts_the_weight():
    for grams in (0, 10, 100, 250, 500):
        for cm in range(0, 73, 4):
            r = e.Rod(weight_kg=grams / 1000, weight_at_m=cm / 100)
            assert len(e.nodes_m(r)) == 2
            steps = [e.ROOT_FROM + k * (e.ROOT_TO - e.ROOT_FROM) / 60 for k in range(61)]
            signs = [e._loose(lam, r.weight_kg / 0.328, cm / 72) > 0 for lam in steps]
            assert sum(a != b for a, b in pairwise(signs)) == 1


def test_a_hand_s_mass_moves_the_first_spot_far_and_the_node_hardly():
    assert (e.HAND_KG, e.HAND_AT_M) == (0.5, 0.07)
    assert round(100 * _percussion(HELD), 1) == 41.1
    assert round(100 * _node(HELD), 1) == 54.9
    assert round(100 * (_node(HELD) - _percussion(HELD))) == 14
    assert round(e.buzz_hz(HELD)) == 167
    # Cross's own steps: centre of mass 0.185 m, 0.0309 kg·m², and the inner node under the hand.
    assert round(e.middle_m(HELD), 3) == 0.185
    assert e.inertia_kg_m2(HELD) == pytest.approx(0.0309, rel=5e-3)
    assert 0.02 < e.nodes_m(HELD)[0] < 0.12
    # A free baseball bat's two spots lie far closer together than this rod's.
    assert 100 * (_node(ROD) - _percussion(ROD)) > 7 * FREE_BAT_CM


def test_where_no_blow_spares_the_grip_the_engine_says_none():
    r = e.Rod(weight_kg=0.5, weight_at_m=0.0, grip_m=0.2)
    assert e.percussion_m(r) is None and e.swing_s(r) is None
    assert e.percussion_m(replace(ROD, grip_m=0.36)) is None


def test_the_bend_starts_at_rest_with_the_quiver_s_speed():
    assert e.bend_m(ROD, 0.02, 0.0) == 0
    assert e.bend_m(ROD, 0.02, 1e-7) / 1e-7 == pytest.approx(e.buzz_m_s(ROD, 0.02), rel=1e-6)
    assert abs(e.bend_m(ROD, 0.02, 1 / 193)) < 1e-12


def test_the_blow_is_a_tennis_ball_s_and_cross_s_ball_stayed_longer_than_a_swing():
    assert abs(e.BLOW_NS / 0.057 - 17.5) < 0.05
    assert 1000 / e.BARE_HZ < 8


def test_the_checks_come_out_as_the_page_says():
    got = {r.key: r for r in results("sweetspot")}
    said = {"two_thirds": 48.0, "two_cm": 48.7, "thrown": -5.59, "node": 16.1, "hand": 33.4, "held_pitch": 167}
    for key, value in said.items():
        digits = len(str(value).partition(".")[2]) if isinstance(value, float) else 0
        assert round(got[key].measured, digits) == value, key
        assert got[key].deviation <= got[key].tolerance
    assert round(100 * got["node"].deviation, 1) == 2.1
    assert round(100 * got["held_pitch"].deviation, 1) == 2.5
    # The bare beam held at its end: 24 cm from the tip.
    assert 72 - got["two_thirds"].measured == pytest.approx(24)
    assert round(0.328 * 0.72**2 / 12, 5) == 0.01417


def test_a_rod_out_of_bounds_is_refused():
    for change, words in (
        ({"length_m": 4.0}, "0.1 to 3 m"),
        ({"mass_kg": 0.0}, "0.01 to 10 kg"),
        ({"weight_kg": -1.0}, "naught to 1000 kg"),
        ({"hit_m": 0.73}, "between its ends"),
        ({"grip_m": math.nan}, "between its ends"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(ROD, **change)
    with pytest.raises(ValueError, match="between its ends"):
        e.jolt_m_s(ROD, -0.1)
    with pytest.raises(ValueError, match="from the blow on"):
        e.bend_m(ROD, 0.1, -1.0)
