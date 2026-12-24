"""Light past a black hole: the engine against the physics its page states.

Every figure in the page's sentences is asserted here: the edge at 2.598 radii and the circle at 1.5; the
turns of the page's rays; how thin the zone is in which light goes round; the two holes' sizes and discs
and the rings measured; the ray's path against what does not change along it; the refusals and the checks.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import blackhole, results
from staunlabor.domain.experiments import black_hole_orbits as e
from staunlabor.domain.experiments import blackhole_figures

pytestmark = pytest.mark.unit

AU_M = 149_597_870_700.0
#: Neptune's mean distance from the sun, au, and the moon's from the earth, m.
NEPTUNE_AU = 30.07
MOON_M = 3.844e8
#: Table 1 of the two papers: the shadow of Sgr A* and its error, µas; the errors of M87*'s mass after its
#: stars, 10⁹ suns.
SGRA_SHADOW, SGRA_SHADOW_ERROR = 48.7, 7.0
M87_MASS, M87_MORE, M87_LESS = 6.2, 1.1, 0.6
#: A turning hole's shadow lies up to 8 % under that of one at rest (ApJL 930, L12, §7).
KERR_LEAST = -0.08


def _turn(aim: float) -> float:
    turn = blackhole_figures(e.Setup(aim=aim)).turn_deg
    assert turn is not None
    return turn


def _aim_for(turn_deg: float) -> float:
    """The aim whose ray is turned by so much, by halving."""
    low, high = e.CRITICAL + 1e-8, e.MOST_AIM
    for _ in range(60):
        middle = (low + high) / 2
        low, high = (middle, high) if _turn(middle) > turn_deg else (low, middle)
    return low


def test_a_ray_falls_in_gets_away_or_stays_on_the_circle_by_its_aim_alone():
    assert round(e.CRITICAL, 3) == 2.598
    for aim in (0.0, 0.01, 1.0, 2.5, 2.598):
        f = blackhole_figures(e.Setup(aim=aim))
        assert (f.fate, f.turn_deg, f.nearest) == ("in", None, None), aim
        assert math.hypot(*e.ray(aim).path[-1]) == pytest.approx(1.0)
    for aim in (2.599, 3.0, 8.0):
        assert blackhole_figures(e.Setup(aim=aim)).fate == "away"
    edge = blackhole_figures(e.Setup(aim=e.CRITICAL))
    assert (edge.fate, edge.turn_deg, edge.nearest) == ("round", None, 1.5)
    # The dark disc is 2.6 times as wide as the hole, 5.2 of its radii.
    assert (round(e.CRITICAL, 1), round(2 * e.CRITICAL, 1)) == (2.6, 5.2)


def test_the_page_s_rays_are_turned_as_it_says():
    start = blackhole_figures(e.Setup())
    assert (round(start.turn_deg or 0), round(start.nearest or 0, 2)) == (65, 2.81)
    # The button's ray: once round and a little more, 1.53 radii from the middle at its closest.
    once = blackhole_figures(e.Setup(aim=2.6))
    assert (round(once.turn_deg or 0), round(once.nearest or 0, 2)) == (390, 1.53)
    # Back to where it came from; at the slider's end the rule for rays far out is short by a fifth.
    assert round(_aim_for(180), 2) == 2.68
    far = blackhole_figures(e.Setup(aim=8.0))
    rule = math.degrees(2 / 8.0)
    assert (round(far.turn_deg or 0), round(rule), round(rule, 1)) == (18, 14, 14.3)
    assert round(1 - rule / (far.turn_deg or 1), 1) == 0.2


def test_light_goes_round_only_in_a_very_thin_zone_and_each_round_is_five_hundred_times_thinner():
    once, twice = _aim_for(360) - e.CRITICAL, _aim_for(720) - e.CRITICAL
    assert round(once, 4) == 0.0033
    assert once / twice == pytest.approx(math.exp(2 * math.pi), rel=0.02)
    assert round(once / twice, -2) == 500


def test_the_path_keeps_what_does_not_change_along_it():
    # (u')² − u³ + u² is 1/aim² all along: with the exact turning point, the closest place on the path.
    for aim in (2.65, 3.5, 8.0):
        closest = min(math.hypot(x, y) for x, y in e.ray(aim).path)
        assert closest == pytest.approx(e.nearest(aim), rel=2e-4)
        r = e.nearest(aim)
        # Wikipedia, "Schwarzschild geodesics": b = r·√(r/(r − r_s)).
        assert r * math.sqrt(r / (r - 1)) == pytest.approx(aim)
    # The closed form of the ray on the edge solves the equation.
    phi0 = 2 * math.atanh(math.sqrt(1 / 3))
    u = lambda phi: math.tanh((phi + phi0) / 2) ** 2 - 1 / 3  # noqa: E731
    assert u(0) == pytest.approx(0, abs=1e-15)
    for phi in (0.0, 0.7, 3.0):
        slope = (u(phi + 1e-5) - u(phi - 1e-5)) / 2e-5
        assert slope**2 == pytest.approx(u(phi) ** 3 - u(phi) ** 2 + 1 / e.CRITICAL**2, abs=1e-9)
    # It ends on the circle, three rounds on.
    assert math.hypot(*e.ray(e.CRITICAL).path[-1]) == pytest.approx(1.5, abs=1e-6)
    # Every ray comes in level at its aim.
    for aim in (0.5, 2.6, 8.0):
        assert e.ray(aim).path[0][1] == pytest.approx(aim, rel=0.01)


def test_the_two_holes_with_a_picture():
    sgra, m87 = (blackhole_figures(e.Setup(hole=hole)) for hole in ("sgra", "m87"))
    assert round(sgra.horizon_gm, 1) == 12.7
    assert round(sgra.shadow_uas) == 53
    # Within the errors of the ring and of the shadow worked out from it.
    assert (sgra.ring_uas, sgra.ring_error_uas) == (51.8, 2.3)
    assert abs(sgra.shadow_uas - sgra.ring_uas) < sgra.ring_error_uas
    assert abs(sgra.shadow_uas - SGRA_SHADOW) < SGRA_SHADOW_ERROR
    # As wide as ten centimetres on the moon.
    assert round(sgra.shadow_uas / e.MICROARCSEC * MOON_M, 2) == 0.10
    # 18 thousand million km, four times Neptune's distance from the sun.
    assert round(m87.horizon_gm, -3) == 18_000
    assert round(m87.horizon_gm * 1e9 / AU_M / NEPTUNE_AU) == 4
    assert round(m87.shadow_uas) == 38
    assert (m87.ring_uas, m87.ring_error_uas) == (42.0, 3.0)
    # The mass's own errors: 34 to 45 µas, which reaches the ring.
    low, high = (m87.shadow_uas * (M87_MASS + d) / M87_MASS for d in (-M87_LESS, M87_MORE))
    assert (round(low), round(high)) == (34, 45)
    assert low < m87.ring_uas < high
    # The mass is some 1400 times the other's, the distance some 2000 times.
    assert e.HOLES["m87"][0] / e.HOLES["sgra"][0] == pytest.approx(1400, rel=0.05)
    assert e.HOLES["m87"][1] / e.HOLES["sgra"][1] == pytest.approx(2000, rel=0.05)
    # A turning hole's disc is at most 8 % smaller, which the ring of Sgr A* does not tell apart.
    assert sgra.shadow_uas * (1 + KERR_LEAST) > SGRA_SHADOW - SGRA_SHADOW_ERROR


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"aim": -0.1}, "aimed 0 to 8"),
        ({"aim": 8.1}, "aimed 0 to 8"),
        ({"aim": math.nan}, "aimed 0 to 8"),
        ({"hole": "cygnus"}, "the hole is one of"),
    ],
)
def test_refuses_what_it_cannot_reckon(change, words):
    with pytest.raises(ValueError, match=words):
        e.Setup(**change)


def test_the_checks_hold_and_their_words_figures():
    found = {r.key: r for r in results("blackhole")}
    assert list(found) == [c.key for c in blackhole.CASES] == ["edge", "circle", "near", "far", "sgra", "m87"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert round(found["near"].measured, 2) == 167.27
    assert (round(found["far"].expected, 2), round(found["far"].measured, 2)) == (17.75, 17.76)
    assert round(found["sgra"].measured, 1) == 53.3
    assert (round(found["m87"].expected, 1), round(found["m87"].measured, 1)) == (39.5, 37.9)
