"""The spinning ball's engine against the physics its page states.

Every figure in the page's sentences is asserted here: the Earth evenly filled, 1/232 and 27.5 km; all pull towards the
middle, 1/580 and 11.0 km; measured, 1/298 and 21.4 km, for which 19 % of the mass sits in the middle; Jupiter's 41 %
and Saturn's 53 %; the shortest days, 2.42 h and 1.72 h; the day from which an even ball would rather stretch, 2.65 h;
half the day, four times the bulge; the weight at the equator, half a per cent less. Beside them the model itself:
Maclaurin's formula, the two columns of fluid weighed layer by layer, the pull summed over the ball, the small-bulge
formula, the limits; the refusals; and the checks' figures.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import earth_bulge, earthbulge_core_for, earthbulge_figures

pytestmark = pytest.mark.unit

EARTH = earth_bulge.Ball()
JUPITER = earth_bulge.Ball(69_911.0, 1326.0, 0.0, 9.925)
SATURN = earth_bulge.Ball(58_232.0, 687.0, 0.0, 10.656)
#: Measured: WGS 84, and NASA's fact sheets.
EARTH_F, JUPITER_F, SATURN_F = 1 / 298.257223563, 0.06487, 0.09796


def test_the_page_s_planets_are_these():
    for name, ball, measured in (
        ("earth", EARTH, EARTH_F),
        ("jupiter", JUPITER, JUPITER_F),
        ("saturn", SATURN, SATURN_F),
    ):
        assert earth_bulge.PLANETS[name] == {
            "radius_km": ball.radius_km,
            "density": ball.density,
            "day_h": ball.day_h,
            "flattening": measured,
        }


def as_measured(ball: earth_bulge.Ball, flattening: float) -> earth_bulge.Ball:
    return replace(ball, core=earthbulge_core_for(ball, flattening))


def maclaurin(f: float) -> float:
    e2 = f * (2 - f)
    e = math.sqrt(e2)
    return 2 * math.sqrt(1 - e2) / e**3 * (3 - 2 * e2) * math.asin(e) - 6 / e2 * (1 - e2)


def test_an_evenly_filled_earth_is_flatter_than_the_real_one():
    f = earthbulge_figures(EARTH)
    assert f.holds and not f.stretches
    assert f"{1 / f.flattening:.0f}" == "232" and f"{f.bulge_km:.1f}" == "27.5"
    assert f"{f.speed_m_s:.0f}" == "465"


def test_with_all_pull_towards_the_middle_it_is_rounder_than_the_real_one():
    f = earthbulge_figures(replace(EARTH, core=1.0))
    assert f"{1 / f.flattening:.0f}" == "580" and f"{f.bulge_km:.1f}" == "11.0"


def test_a_fifth_of_the_mass_in_the_middle_gives_the_measured_bulge_radii_and_weight():
    ball = as_measured(EARTH, EARTH_F)
    f = earthbulge_figures(ball)
    assert f"{100 * ball.core:.0f}" == "19"
    assert f"{1 / f.flattening:.1f}" == "298.3" and f"{f.bulge_km:.1f}" == "21.4"
    assert f"{f.equator_km:.0f}" == "6378" and f"{f.pole_km:.0f}" == "6357"
    # Half a per cent less weight at the equator: 5 g on a kilogram.
    assert f"{1000 * f.lighter:.0f}" == "5"
    # A globe a metre across: 3 mm.
    assert f"{1000 * f.flattening:.0f}" == "3"
    # The mass's lever about the axis, C/MR²: 0.4 for an even ball, nothing for the point; 0.3308 measured (NASA).
    assert f"{0.4 * (1 - ball.core):.2f}" == "0.32" and f"{0.3308:.2f}" == "0.33"


def test_jupiter_and_saturn_have_more_in_the_middle_than_the_earth():
    assert f"{1 / earthbulge_figures(JUPITER).flattening:.1f}" == "9.3" and f"{1 / JUPITER_F:.1f}" == "15.4"
    assert f"{1 / earthbulge_figures(SATURN).flattening:.1f}" == "5.4" and f"{1 / SATURN_F:.1f}" == "10.2"
    assert f"{100 * as_measured(JUPITER, JUPITER_F).core:.0f}" == "41"
    assert f"{100 * as_measured(SATURN, SATURN_F).core:.0f}" == "53"
    for ball, measured, a, c in ((JUPITER, JUPITER_F, 71_492, 66_854), (SATURN, SATURN_F, 60_268, 54_364)):
        f = earthbulge_figures(as_measured(ball, measured))
        assert f.flattening == pytest.approx(measured, rel=1e-9)
        # NASA's radii.
        assert f.equator_km == pytest.approx(a, rel=1e-4) and f.pole_km == pytest.approx(c, rel=1e-4)


def test_the_old_answers_the_page_quotes_are_near_the_model_s_ends():
    """Newton's 1/230 (Wikipedia, "Clairaut's theorem (gravity)") and the Cartesians' 1/577 (Todhunter, art. 297)."""
    even, middle = (earthbulge_figures(replace(EARTH, core=core)).flattening for core in (0.0, 1.0))
    assert even == pytest.approx(1 / 230, rel=0.01) and middle == pytest.approx(1 / 577, rel=0.01)
    assert middle < EARTH_F < even


def test_the_page_s_small_figures():
    # Four minutes less than from noon to noon; sixty halvings; Jupiter and Saturn in about ten hours.
    assert f"{(24 - EARTH.day_h) * 60:.0f}" == "4" and f"{EARTH.day_h:.2f}" == "23.93"
    assert earth_bulge.HALVINGS == 60
    assert all(9.5 < ball.day_h < 11 for ball in (JUPITER, SATURN))


def test_half_the_day_gives_four_times_the_bulge():
    day, half = (earthbulge_figures(replace(EARTH, day_h=h)) for h in (24.0, 12.0))
    assert half.flattening / day.flattening == pytest.approx(4, rel=0.01)
    assert f"{half.bulge_km:.0f}" == "110"


def test_only_density_day_and_core_set_the_shape_not_the_size():
    small = earthbulge_figures(replace(EARTH, radius_km=100.0))
    big = earthbulge_figures(EARTH)
    assert small.flattening == big.flattening
    assert small.bulge_km / big.bulge_km == pytest.approx(100 / 6371)


def test_the_even_ball_is_maclaurin_s_spheroid():
    for f in (0.001, 0.004, 0.03, 0.05, 0.1, 0.3, 0.6):
        assert earth_bulge.spin(0.0, f) == pytest.approx(maclaurin(f), rel=1e-7)


def test_the_series_joins_the_closed_form():
    edge = 1 - 1 / math.sqrt(1 + earth_bulge.SERIES_BELOW)
    below, above = (earth_bulge.spin(0.0, edge * (1 + s)) for s in (-1e-9, 1e-9))
    assert below == pytest.approx(above, rel=1e-8)


def test_a_small_bulge_follows_the_page_s_short_formula():
    """``f ≈ (m/2)/(0.4 + 0.6 κ)``: five quarters of m evenly filled, half of it with all in the middle."""
    for core in (0.0, 0.19, 0.5, 1.0):
        ball = replace(EARTH, core=core, day_h=100.0)
        omega = 2 * math.pi / 360_000
        m = omega**2 / (4 / 3 * math.pi * earth_bulge.GRAVITY * ball.density)
        assert earthbulge_figures(ball).flattening == pytest.approx(m / 2 / (0.4 + 0.6 * core), rel=1e-3)
    # The Earth's m, the push outwards over the weight: 1/290.
    omega = 2 * math.pi / (23.9345 * 3600)
    assert f"{4 / 3 * math.pi * earth_bulge.GRAVITY * 5513 / omega**2:.0f}" == "290"


def _pull_z(f: float, z: float, rings: int = 4000) -> float:
    """The even spheroid's pull on its axis at height ``z`` ≤ c, over Gρ, with a = 1: by thin discs."""
    c = 1 - f
    total = 0.0
    step = 2 * c / rings
    for k in range(rings):
        at = -c + (k + 0.5) * step
        r2 = 1 - (at / c) ** 2
        d = z - at
        total += 2 * math.pi * step * (math.copysign(1.0, d) - d / math.sqrt(d * d + r2))
    return total


def test_pole_s_weight_is_the_pull_summed_over_the_ball():
    for f in (0.1, 0.4):
        ball = replace(EARTH, day_h=earth_bulge.day_h(EARTH, f))
        shown = earthbulge_figures(ball)
        at_pole = _pull_z(f, 1 - f)
        # Newton: in the even ball the weights are as the radii turned round, so the columns weigh the same.
        assert 1 - shown.lighter == pytest.approx(1 - f, rel=1e-9)
        # And the pole's pull is the one that Maclaurin's spin is made of: ω²a = g_pull(equator) − g(equator).
        omega2 = maclaurin(f) * math.pi
        a3 = at_pole / (2 * math.pi * (1 - f))
        assert 2 * math.pi * (1 - a3 / 2) - omega2 == pytest.approx(at_pole * (1 - f), rel=2e-3)


def test_the_two_columns_weigh_the_same_also_with_a_core():
    """The potential at pole and equator, turning included, from the even part's discs and the point."""
    f, core = 0.2, 0.4
    c = 1 - f
    mass = 4 / 3 * math.pi * c
    omega2 = earth_bulge.spin(core, f) * math.pi
    steep = _pull_z(f, c) / c  # inside, the even ball's pull along the axis grows with the height
    across = (4 * math.pi - steep) / 2
    pole = -(1 - core) * steep * c * c / 2 + core * mass / c
    equator = -(1 - core) * across / 2 + core * mass + omega2 / 2
    assert pole == pytest.approx(equator, rel=2e-3)


def test_the_shortest_days_and_how_the_ball_ends():
    even = earthbulge_figures(EARTH)
    assert f"{even.limit_day_h:.2f}" == "2.42"
    middle = earthbulge_figures(replace(EARTH, core=1.0))
    assert f"{middle.limit_day_h:.2f}" == "1.72" and middle.limit_flattening == pytest.approx(1 / 3)
    # With all in the middle nothing weighs anything at the equator at the end; the even ball still holds its fluid.
    last = earthbulge_figures(replace(EARTH, core=1.0, day_h=1.0))
    assert not last.holds and last.lighter == pytest.approx(1)
    gone = earthbulge_figures(replace(EARTH, day_h=2.4))
    assert not gone.holds and gone.flattening == gone.limit_flattening and gone.lighter < 0.7
    assert earthbulge_figures(replace(EARTH, day_h=2.43)).holds


def test_the_turning_grows_with_the_flattening_up_to_the_limit():
    for core in [k / 20 for k in range(21)]:
        limit = earth_bulge.limit_flattening(core)
        spins = [earth_bulge.spin(core, limit * i / 200) for i in range(201)]
        assert all(a < b for a, b in itertools.pairwise(spins))


def test_an_even_ball_would_rather_stretch_from_a_day_of_2_65_h_on():
    assert not earthbulge_figures(replace(EARTH, day_h=2.66)).stretches
    assert earthbulge_figures(replace(EARTH, day_h=2.65)).stretches
    # Said of the even ball only: for the others no source was found.
    assert not earthbulge_figures(replace(EARTH, core=0.01, day_h=2.5)).stretches


@pytest.mark.parametrize(
    "change",
    [
        {"radius_km": 1.0},
        {"density": 0.0},
        {"core": 1.1},
        {"core": -0.1},
        {"day_h": 0.5},
        {"day_h": math.nan},
    ],
)
def test_refuses_what_is_no_ball(change):
    with pytest.raises(ValueError, match=r"is .* to "):
        replace(EARTH, **change)


def test_a_small_bulge_s_weight_follows_from_flattening_and_spin_alone_as_clairaut_has_it():
    """Clairaut's theorem, whatever the inside: the weight's difference is 5m/2 − f, m the push outwards over the weight
    at the equator. So the check on the weight says nothing about the middle."""
    # What is left over is of second order: it goes down with the bulge as the day gets longer.
    for core, (day, left) in itertools.product((0.0, 0.19, 0.6, 1.0), ((23.9345, 1e-2), (100.0, 1e-3))):
        ball = replace(EARTH, core=core, day_h=day)
        f = earthbulge_figures(ball)
        a, c = 1000 * f.equator_km, 1000 * f.pole_km
        turning = (2 * math.pi / (3600 * ball.day_h)) ** 2
        m = turning * a**3 / (earth_bulge.GRAVITY * ball.density * 4 / 3 * math.pi * a * a * c)
        assert f.lighter == pytest.approx(5 * m / 2 - f.flattening, rel=left), (core, day)


def test_refuses_a_day_for_a_sphere():
    with pytest.raises(ValueError, match="flattening"):
        earth_bulge.day_h(EARTH, 0.0)


def test_the_checks_hold_and_print_the_figures_their_words_state():
    checks = {r.key: r for r in results("earthbulge")}
    assert list(checks) == ["even", "centre", "fastest", "stretch", "weight", "saturn"]
    for r in checks.values():
        assert r.deviation <= r.tolerance, r.key
    assert f"{checks['fastest'].expected:.2f}" == "2.42"
    assert f"{checks['stretch'].expected:.3f}" == "0.417"
    assert f"{checks['stretch'].setting['day_h']:.2f}" == "2.65"
    assert f"{checks['weight'].expected:.4f}" == "0.0053"
    assert f"{checks['saturn'].expected:.2f}" == "0.53"
