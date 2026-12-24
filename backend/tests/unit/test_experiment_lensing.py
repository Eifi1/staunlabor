"""The star that shifts: the engine against the physics its page states.

Every figure in the page's sentences is asserted here: 1.75″ at the sun's rim and
half of it by Newton, a hair at twelve metres, a twentieth of a millimetre on the
plate; the 13 stars' reckoned shifts of 1919 given back; the seven measured ones
and the line through them, 1.95″; the three results of 1919 and what they leave of
Newton; the ring from 548 AU on, its radii; the two pictures and their closed form
against the rays drawn; the refusals and the checks' words.
"""

from __future__ import annotations

import math
from typing import Any

import pytest

from staunlabor.domain.checks import lensing, results
from staunlabor.domain.experiments import lensing_figures
from staunlabor.domain.experiments import light_bending as e

pytestmark = pytest.mark.unit

#: Dyson, Eddington and Davidson 1920, Table I: the stars' coordinates (units of 50′) and the
#: gravitational displacements at Sobral in x and y, arcseconds.
TABLE_I = {
    1: (0.026, -0.200, -1.31, 0.20),
    2: (1.079, -0.328, 0.85, -0.09),
    3: (0.348, 0.360, -0.12, 0.87),
    4: (0.334, 0.472, -0.10, 0.73),
    5: (-0.160, -1.107, -0.31, -0.43),
    6: (0.587, 1.099, 0.04, 0.40),
    7: (-0.707, -0.864, -0.38, -0.20),
    8: (-0.727, -1.040, -0.33, -0.22),
    9: (-0.483, -1.303, -0.26, -0.30),
    10: (0.860, 1.321, 0.09, 0.32),
    11: (-1.261, -0.160, -0.32, 0.02),
    12: (-1.311, -0.918, -0.28, -0.10),
    13: (0.089, 1.007, -0.17, 0.40),
}
#: The paper's results at the sun's rim and their probable errors, arcseconds (pp. 330-331): the
#: 4-inch lens at Sobral, Príncipe, and the astrographic lens at Sobral, given no error and little weight.
SOBRAL, SOBRAL_ERROR = 1.98, 0.12
PRINCIPE, PRINCIPE_ERROR = 1.61, 0.30
ASTROGRAPHIC = 0.93
#: The same plates measured anew in 1979 (Will 2015, arXiv:1409.7812): 1.55 ± 0.34.
ANEW, ANEW_ERROR = 1.55, 0.34
#: Fomalont and others 2009 (arXiv:0904.3992): γ = 0.9998 ± 0.0003; the bending goes with (1 + γ)/2.
GAMMA, GAMMA_ERROR = 0.9998, 0.0003
#: The 4-inch lens's focal length, 19 feet (p. 293), mm; a hair of a tenth of a millimetre.
FOCAL_MM = 19 * 304.8
HAIR_M = 1e-4


def _far(**changed: Any) -> e.LensingFigures:
    return lensing_figures(e.Setup(**{"sky": "far", "x": 0.0, "y": 0.0, **changed}))


def _displacements(sun: tuple[float, float]) -> list[tuple[float, float]]:
    """How far the reckoned shifts miss the paper's, in x and y, with the sun's middle at ``sun``."""
    out = []
    for x, y, dx, dy in TABLE_I.values():
        a, b = x - sun[0], y - sun[1]
        k = 1.75 * e.SUN_RADIUS_1919 / (a * a + b * b)
        out.append((k * a - dx, k * b - dy))
    return out


def test_a_ray_at_the_rim_is_turned_by_1_75_arcseconds_and_by_newton_half_of_it():
    assert round(e.rim_arcsec(), 2) == 1.75
    assert round(e.rim_arcsec(law="newton"), 3) == 0.876
    assert e.rim_arcsec(2.0) == pytest.approx(2 * e.rim_arcsec())
    # A hair of a tenth of a millimetre looks as wide from some twelve metres.
    assert round(HAIR_M / (e.rim_arcsec() / e.ARCSEC)) == 12
    # On the plates of the 4-inch lens: a twentieth of a millimetre.
    assert round(e.rim_arcsec() / e.ARCSEC * FOCAL_MM, 2) == 0.05
    # The sun's own radius in the sky, 959″: the shift is 1/548 of it.
    assert round(e.radius_arcsec(1.0)) == 959
    assert round(e.radius_arcsec(1.0) / e.rim_arcsec()) == 548


def test_the_page_starts_with_a_star_shifted_by_a_good_arcsecond():
    f = lensing_figures(e.Setup())
    assert (round(f.r, 2), round(f.shift_arcsec, 2), f.seen) == (1.72, 1.02, "one")
    # Twice as far out half the shift; a star behind the sun stays hidden, from the earth.
    twice = lensing_figures(e.Setup(x=2.8, y=-2.0))
    assert twice.shift_arcsec == pytest.approx(f.shift_arcsec / 2, rel=1e-3)
    assert lensing_figures(e.Setup(x=0.9, y=0.0)).seen == "hidden"
    # Just behind the rim it is seen all the same.
    assert lensing_figures(e.Setup(x=0.999, y=0.0)).seen == "one"


def test_the_sun_s_place_of_1919_gives_the_paper_s_displacements_back():
    misses = [abs(m) for pair in _displacements(e.SUN_AT) for m in pair]
    # All but star 13's x to a hundredth and its rounding.
    assert sorted(misses)[-2] < 0.013
    assert max(misses) < 0.06
    # And no place a thousandth beside it does better: the least squares.
    square = lambda sun: sum(a * a + b * b for a, b in _displacements(sun))  # noqa: E731
    here = square(e.SUN_AT)
    for dx, dy in ((0.002, 0), (-0.002, 0), (0, 0.002), (0, -0.002)):
        assert square((e.SUN_AT[0] + dx, e.SUN_AT[1] + dy)) > here


def test_the_seven_stars_of_1919_stand_nearer_einstein_than_newton():
    seven = e.stars()
    assert [s.number for s in seven] == [11, 10, 6, 5, 4, 2, 3]
    for s in seven:
        assert TABLE_I[s.number][:2] == next(row[1:3] for row in e.STARS_1919 if row[0] == s.number)
        assert e.rim_arcsec() / s.r == pytest.approx(s.reckoned, abs=0.012), s.number
    # The nearest stood two sun's radii from its middle, the farthest 5.4.
    assert round(min(s.r for s in seven), 1) == 2.0
    assert round(max(s.r for s in seven), 1) == 5.4
    # Five of the seven beyond Einstein's figure, one nearer Newton's.
    assert sum(s.measured > s.reckoned for s in seven) == 5
    assert [s.number for s in seven if abs(s.measured - s.reckoned) > abs(s.measured - s.reckoned / 2)] == [11]
    # The line through them.
    assert round(e.measured_rim_arcsec(), 2) == 1.95
    assert abs(e.measured_rim_arcsec() - SOBRAL) < SOBRAL_ERROR


def test_what_the_three_results_of_1919_say():
    # Sobral lies two of its probable errors over Einstein, nine over Newton; Príncipe within one of Einstein.
    assert round((SOBRAL - e.rim_arcsec()) / SOBRAL_ERROR, 1) == 1.9
    assert round((SOBRAL - e.rim_arcsec(law="newton")) / SOBRAL_ERROR) == 9
    assert abs(PRINCIPE - e.rim_arcsec()) < PRINCIPE_ERROR
    # The third instrument's lay by Newton's figure; measured anew in 1979 it agrees with Einstein.
    assert abs(ASTROGRAPHIC - e.rim_arcsec(law="newton")) < 0.06
    assert abs(ANEW - e.rim_arcsec()) < ANEW_ERROR
    # Radio telescopes since: the bending as reckoned to two parts in ten thousand.
    assert abs((1 + GAMMA) / 2 - 1) + GAMMA_ERROR / 2 <= 2.5e-4


def test_from_548_au_on_the_star_behind_the_sun_is_a_ring():
    assert round(e.focus_au() or 0) == 548
    assert round(e.focus_au(law="newton") or 0) == 1096
    assert e.focus_au(0.0) is None
    # The disc drawn shows its edge before its middle, from 384 AU on; from nearer the sun covers all of it.
    assert [_far(away_au=away).seen for away in (383.0, 384.0, 547.0)] == ["hidden", "edge", "edge"]
    assert _far(away_au=549.0).seen == "ring"
    # Three times the mass, a third of the way.
    assert round(e.focus_au(3.0) or 0) == 183
    # The ring on the page's button: 1000 AU away, 1.35 sun's radii, 1.30″.
    far = _far()
    assert (round(far.ring, 2), round(far.ring_arcsec, 2), round(far.sun_arcsec, 2)) == (1.35, 1.30, 0.96)
    # At four times the distance the ring stands at two sun's radii.
    assert _far(away_au=4 * (e.focus_au() or 0) * 0.9).ring == pytest.approx(2 * math.sqrt(0.9))
    # From the earth the ring would be 41″ in radius, deep behind the sun's 959″.
    assert round(lensing_figures(e.Setup()).ring_arcsec) == 41
    # Light takes 3.2 days there.
    assert round((e.focus_au() or 0) * e.AU_M / e.LIGHT_M_S / 86400, 1) == 3.2


def test_the_two_pictures_solve_the_equation_and_are_what_the_rays_meet():
    for x, y, pull in ((1.4, -1.0, 0.0018), (0.6, 0.0, 1.83), (-3.0, 4.0, 3.6), (0.0, 0.3, 0.9)):
        ox, oy, ix, iy = e.images(x, y, pull)
        r, outer, inner = math.hypot(x, y), math.hypot(ox, oy), math.hypot(ix, iy)
        assert outer == pytest.approx(r + pull / outer)
        assert outer * inner == pytest.approx(pull)
        assert ox * y == pytest.approx(oy * x)
        assert ox * ix + oy * iy == pytest.approx(-outer * inner)
        # A ray at that height from a star shifted by r arrives on the axis: the bend makes up the difference.
        focus = 500.0
        away = pull * focus
        assert e.ray(outer, away, focus) == pytest.approx(r)
        assert e.ray(inner, away, focus) == pytest.approx(-r)
    # Without a mass the star stays where it is; exactly behind it stands to both sides alike.
    assert e.images(3.0, 4.0, 0.0)[:2] == pytest.approx((3.0, 4.0))
    assert e.images(0.0, 0.0, 4.0) == pytest.approx((2.0, 0.0, -2.0, 0.0))


def test_each_ray_meets_the_axis_the_later_the_farther_out_it_passed():
    f = e.focus_au()
    assert f is not None
    for b in (1.0, 1.25, 1.5):
        assert e.ray(b, f * b * b, f) == pytest.approx(0.0, abs=1e-12)
    # The page's two: 1.25 and 1.5 sun's radii, 856 and 1232 AU.
    assert (round(f * 1.25**2), round(f * 1.5**2)) == (856, 1232)
    assert e.ray(1.5, -10.0, f) == 1.5
    assert e.ray(1.5, 900.0, None) == 1.5


def test_what_is_seen_changes_in_order_as_the_star_passes_behind_the_sun():
    seen = [_far(x=x / 100).seen for x in range(0, 200, 5)]
    assert list(dict.fromkeys(seen)) == ["ring", "two", "one"]
    # The second picture sets behind the sun once the star stands 0.83 sun's radii off.
    assert _far(x=0.82).seen == "two"
    assert _far(x=0.83).seen == "one"
    # By Newton's reckoning there is no ring yet from 1000 AU.
    assert _far(law="newton").seen == "edge"
    # Without a mass a star beside the sun stands still, and one behind it is hidden.
    still = _far(mass=0.0, x=2.0)
    assert (still.seen, still.shift_arcsec, still.focus_au, still.ring) == ("one", 0.0, None, 0.0)
    assert _far(mass=0.0).seen == "hidden"
    # The edge shows beside the sun without any bending; the star of 1919 is a point and has none.
    assert _far(mass=0.0, x=0.8).seen == "edge"
    assert lensing_figures(e.Setup(x=0.8, y=0.0)).seen == "hidden"


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"sky": "moon"}, "the sky is one of"),
        ({"law": "hooke"}, "the law is one of"),
        ({"mass": -0.1}, "0 to 3 suns"),
        ({"mass": 3.1}, "0 to 3 suns"),
        ({"mass": math.nan}, "0 to 3 suns"),
        ({"away_au": 0.5}, "1 to 2000 AU"),
        ({"away_au": 2001.0}, "1 to 2000 AU"),
        ({"x": 6.1}, "to the side"),
        ({"y": -5.6}, "to the side"),
        ({"y": math.inf}, "to the side"),
    ],
)
def test_refuses_what_it_cannot_reckon(change, words):
    with pytest.raises(ValueError, match=words):
        e.Setup(**change)


def test_the_checks_hold_and_their_words_figures():
    assert len(lensing.CASES) == 6
    found = {r.key: r for r in results("lensing")}
    assert list(found) == ["rim", "half", "nearest", "line", "focus", "ring"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert round(found["rim"].measured, 3) == 1.751
    assert round(found["half"].measured, 3) == 0.876
    assert round(found["nearest"].measured, 3) == 0.878
    assert round(found["line"].measured, 2) == 1.95
    assert round(found["focus"].measured, 1) == 547.8
    assert round(found["ring"].expected, 3) == 1.295
    assert round(found["ring"].measured, 3) == 1.296
