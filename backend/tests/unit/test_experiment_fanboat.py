"""The fan and sail's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the four sails of the buttons; how much of the air a cup
must catch; the angle at which friction gives way; the run against small steps; the swamp boat of the television
experiment; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import fan_and_sail as engine
from staunlabor.domain.experiments import fanboat_figures as figures
from staunlabor.domain.experiments import fanboat_push_share as push_share
from staunlabor.domain.experiments import fanboat_way_m as way_m

pytestmark = pytest.mark.unit

PAGE = engine.Cart()
CUP = replace(PAGE, turn_deg=120.0)
DOWN = replace(PAGE, caught=0.0)
SMALL = replace(PAGE, caught=0.5)
#: MythBusters' swamp boat, miles per hour: the fan turned round and no sail; its own sail before the fan.
PLAIN_MPH, SAIL_MPH = 20, 3
#: NACA RM E55E18 (1955): the most reverse thrust a hemisphere gave, 1.8 nozzles across, per cent.
MOST_REVERSED_PCT = 82


def test_the_flat_sail_takes_back_what_the_fan_gave():
    f = figures(PAGE)
    assert (PAGE.caught, PAGE.turn_deg, PAGE.jet_m_s, PAGE.friction_n) == (1, 90, 3, 0.02)
    assert f"{f.fan_n:.3f} {f.sail_n:.3f} {f.air_kg_s * 1000:.0f}" == "0.340 0.340 113"
    assert f.kind == "still" and f.metre_s is None and f.end_m_s == 0
    # On wheels without friction as well, and at every speed of the air and every loss.
    for jet in (1.0, 6.0):
        for kept in engine.KEPTS:
            assert figures(replace(PAGE, jet_m_s=jet, kept=kept, friction_n=0.0)).kind == "still"


def test_the_cup_rolls_forward_with_39_per_cent():
    f = figures(CUP)
    assert f.kind == "forward" and f"{f.share:.2f} {f.net_n:.3f} {f.sail_n:.3f}" == "0.39 0.133 0.473"
    assert f"{f.metre_s:.1f} {f.end_m_s:.2f} {f.settle_s:.1f}" == "4.1 0.99 7.1"


def test_no_sail_pushes_most_and_a_small_one_half():
    down, small = figures(DOWN), figures(SMALL)
    assert down.kind == small.kind == "back"
    assert (down.share, small.share, down.sail_n) == (-1, -0.5, 0)
    assert f"{down.metre_s:.1f} {small.metre_s:.1f}" == "2.4 3.5"
    # No sail pushes forward with more than the fan has, and only a full turn without loss would reach it.
    shares = [push_share(c, t, e) for c in (0.0, 0.5, 1.0) for t in (90, 120, 170) for e in (0.0, 0.78, 1.0)]
    assert max(shares) < 1 and push_share(1, 180, 1) == 1
    assert 100 * push_share(1, 120, engine.KEPT) < MOST_REVERSED_PCT < 100 * push_share(1, 170, 1)


def test_a_cup_must_catch_72_per_cent():
    enough = figures(CUP).enough
    assert f"{100 * enough:.0f}" == "72"
    assert push_share(enough, 120, engine.KEPT) == pytest.approx(0, abs=1e-12)
    assert push_share(0.71, 120, engine.KEPT) < 0 < push_share(0.73, 120, engine.KEPT)
    # A sail that throws nothing back needs all the air, and then only holds the cart: the tile's other note.
    for sail in (PAGE, replace(CUP, kept=0.0)):
        assert figures(sail).enough == pytest.approx(1, abs=1e-12) and figures(sail).kind == "still"


def test_friction_hides_a_small_turn():
    # What a flat sail throws back a little is lost in the wheels below some 94 degrees, and with a weak fan so is the cup's.
    needed = math.degrees(math.acos(-PAGE.friction_n / figures(PAGE).fan_n / engine.KEPT))
    assert f"{needed:.0f}" == "94"
    assert figures(replace(PAGE, turn_deg=94)).kind == "still"
    assert figures(replace(PAGE, turn_deg=95)).kind == "forward"
    slow = figures(replace(CUP, jet_m_s=1.0))
    assert slow.kind == "still" and slow.share == pytest.approx(0.39)


def test_the_push_is_what_the_leaving_air_carries_backward():
    cart = engine.Cart(caught=0.8, turn_deg=140.0, kept=0.6, jet_m_s=5.0, friction_n=0.0)
    f = figures(cart)
    forward = f.air_kg_s * 5.0 * (0.2 + 0.8 * 0.6 * math.cos(math.radians(140)))
    assert f.net_n == pytest.approx(-forward)
    assert f.net_n == pytest.approx(f.sail_n - f.fan_n)


@pytest.mark.parametrize("cart", [CUP, DOWN, SMALL, engine.Cart(1.0, 170.0, 1.0, 6.0, 0.0)])
def test_the_run_is_that_of_small_steps(cart: engine.Cart):
    f = figures(cart)
    assert f.metre_s is not None
    force = f.net_n - math.copysign(cart.friction_n, f.net_n)
    steps, speed, way = 4000, 0.0, 0.0
    step = f.metre_s / steps
    for _ in range(steps):
        middle = speed + step / 2 * (force - f.air_kg_s * speed) / engine.MASS_KG
        speed += step * (force - f.air_kg_s * middle) / engine.MASS_KG
        way += middle * step
    assert way == pytest.approx(math.copysign(1, f.net_n), rel=1e-6)
    assert way_m(f.end_m_s, f.settle_s, f.metre_s) == pytest.approx(way, rel=1e-6)


def test_without_friction_the_sailless_cart_ends_at_the_jet_s_speed():
    assert figures(replace(DOWN, friction_n=0.0)).end_m_s == pytest.approx(-3.0)


def test_the_swamp_boat_kept_about_two_per_cent_if_the_water_brakes_with_the_square():
    assert f"{100 * (SAIL_MPH / PLAIN_MPH) ** 2:.0f}" == "2"
    assert [f"{v * 1.609344:.0f}" for v in (PLAIN_MPH, SAIL_MPH)] == ["32", "5"]


def test_the_masses_and_the_kept_share_are_the_sources():
    assert f"{engine.MASS_KG:.3f} {engine.KEPT:.2f} {engine.JET_M:.1f}" == "0.805 0.78 0.2"


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"caught": 1.1}, "caught is 0 to 1"),
        ({"turn_deg": 80}, "degrees is 90 to 170"),
        ({"kept": -0.1}, "kept is 0 to 1"),
        ({"jet_m_s": math.nan}, "jet in m/s is 1 to 6"),
        ({"friction_n": 0.2}, r"newtons is 0 to 0\.1"),
    ],
)
def test_refuses_what_no_slider_sets(change: dict[str, float], says: str):
    with pytest.raises(ValueError, match=says):
        engine.Cart(**change)


def test_the_checks_hold_and_their_figures_are_those_of_their_words():
    found = {r.key: r for r in results("fanboat")}
    assert set(found) == {"flat", "half", "cup", "fan", "enough", "metre"}
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert f"{found['fan'].expected:.4f} {found['enough'].expected:.2f} {found['metre'].expected:.3f}" == (
        "0.3405 71.94 4.146"
    )
    # The steps written out: the area, the air a second, and the first metre's speed and time constant.
    assert f"{math.pi * 0.1**2:.6f} {figures(DOWN).air_kg_s:.5f}" == "0.031416 0.11348"
    f = figures(CUP)
    assert f"{f.fan_n:.5f} {f.net_n:.5f} {f.end_m_s:.4f} {f.settle_s:.4f}" == "0.34045 0.13278 0.9938 7.0935"
    assert f"{(0.13278 - 0.02) / 0.11348:.4f} {0.39 * 0.34045:.5f}" == "0.9938 0.13278"
    assert f"{f.metre_s + f.settle_s * math.expm1(-f.metre_s / f.settle_s):.3f}" == "1.006"
