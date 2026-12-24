"""The shaking moon's engine against what its page states.

Every figure in the page's sentences is asserted here: one look's 49.8 and 50.6 %;
6.3° sideways from the ellipse, 90° turned and 96.3° gone after a quarter of the
time, the empty focus 42 000 km beside the earth; 8.0° with the sun and 6.7° up and
down; 56 % after a month, 57 % after a year, 58.5 % after three, 58.6 % after six,
41 % never; 54.1 % by the ellipse and 54.3 % by the tilt alone, 57.8 % by both without
the sun and from the earth's middle; the six years of the two months' beat; Mare Crisium's 6 to 22 % from the
edge and Mare Orientale's third of the time; the moon on a circle and upright, whose face stands still; the
farthest edge against the spheres worked out exactly; the refusals; and the checks.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import libration_figures
from staunlabor.domain.experiments import moon_libration as engine

pytestmark = pytest.mark.unit

Setup = engine.Setup
SIX_YEARS = engine.LAST_D
MONTH = engine.ANOMALISTIC_D


def _percent(share: float) -> str:
    return f"{100 * share:.1f}"


@pytest.fixture(scope="module")
def six_years():
    return libration_figures(Setup(days=SIX_YEARS))


def _positions(setup: Setup):
    """The hemispheres' middles, half a day apart, worked out here from the figures' longitude and latitude."""
    for k in range(int(setup.days / 0.5) + 1):
        lon, lat = engine._earth_over(setup, k * 0.5)
        yield math.cos(lat) * math.cos(lon), math.cos(lat) * math.sin(lon), math.sin(lat)


def test_one_look_shows_a_little_less_than_half_and_from_all_over_the_earth_a_little_more():
    f = libration_figures(Setup())
    assert (_percent(f.share_middle), _percent(f.share_earth)) == ("49.8", "50.6")
    assert (f.lon_deg, f.lat_deg) == (0.0, 0.0)
    # From all over the earth the edge lies this far beyond a hemisphere's.
    assert {f"{edge - 90:.1f}" for edge in f.edge_deg} == {"0.7"}


def test_what_has_been_seen_grows_fast_in_the_first_month_and_slowly_for_years(six_years):
    shares = [libration_figures(Setup(days=d)).share_earth for d in (MONTH, 365.25, 3 * 365.25)]
    assert [_percent(s) for s in shares] == ["56.2", "56.9", "58.5"]
    assert _percent(six_years.share_earth) == "58.6" and _percent(1 - six_years.share_earth) == "41.4"
    assert _percent(six_years.share_middle) == "57.8"
    assert f"{100 * six_years.share_earth:.0f}" == "59"


def test_it_swings_8_degrees_sideways_and_nods_6_7_with_the_sun_and_6_3_by_the_ellipse_alone(six_years):
    assert (f"{six_years.most_lon_deg:.1f}", f"{six_years.most_lat_deg:.1f}") == ("8.0", "6.7")
    ellipse = libration_figures(Setup(tilt_deg=0.0, sun=False, days=SIX_YEARS))
    assert f"{ellipse.most_lon_deg:.1f}" == "6.3" and ellipse.most_lat_deg == 0
    # Twice the eccentricity, as an angle.
    assert math.degrees(2 * engine.ECCENTRICITY) == pytest.approx(6.29, abs=0.005)


def test_the_ellipse_and_the_tilt_each_add_some_four_percent_and_both_seven():
    ellipse = libration_figures(Setup(tilt_deg=0.0, sun=False, days=SIX_YEARS)).share_earth
    tilt = libration_figures(Setup(eccentricity=0.0, sun=False, days=SIX_YEARS)).share_earth
    both = libration_figures(Setup(sun=False, days=SIX_YEARS)).share_earth
    assert [_percent(s) for s in (ellipse, tilt, both)] == ["54.1", "54.3", "57.8"]


def test_on_a_circle_and_upright_the_moon_never_moves_its_face():
    f = libration_figures(Setup(0.0, 0.0, False, SIX_YEARS))
    assert f.most_lon_deg == pytest.approx(0, abs=1e-9) and f.most_lat_deg == 0
    assert f.share_earth == pytest.approx(libration_figures(Setup()).share_earth, rel=1e-12)
    # The sun alone would still swing it a little: the variation.
    sun = libration_figures(Setup(0.0, 0.0, True, SIX_YEARS))
    assert f"{sun.most_lon_deg:.2f}" == "0.66"


def test_a_quarter_of_the_time_from_the_nearest_point_it_has_turned_90_and_gone_96_degrees():
    quarters = [libration_figures(Setup(tilt_deg=0.0, sun=False, days=k * MONTH / 4)) for k in range(4)]
    assert [f"{q.turned_deg:.0f}" for q in quarters] == ["0", "90", "180", "270"]
    assert [f"{q.gone_deg:.1f}" for q in quarters] == ["0.0", "96.3", "180.0", "263.7"]


def test_the_evenly_turning_moon_looks_at_the_ellipse_s_empty_focus():
    e = engine.ECCENTRICITY
    assert 2 * e * engine.MOON_KM == pytest.approx(42_000, rel=0.01)
    for degree in range(0, 360, 3):
        mean = math.radians(degree)
        gone = engine.true_anomaly(mean, e)
        r = (1 - e * e) / (1 + e * math.cos(gone))
        # From the empty focus, 2e to the far side of the earth.
        seen = math.atan2(r * math.sin(gone), r * math.cos(gone) + 2 * e)
        off = math.degrees(math.atan2(math.sin(seen - mean), math.cos(seen - mean)))
        assert abs(off) < 0.05


def test_kepler_s_equation_is_solved_and_does_not_wrap():
    for e in (0.0, engine.ECCENTRICITY, 0.1):
        for degree in range(0, 1440, 7):
            mean = math.radians(degree)
            gone = engine.true_anomaly(mean, e)
            anomaly = 2 * math.atan2(math.sqrt(1 - e) * math.sin(gone / 2), math.sqrt(1 + e) * math.cos(gone / 2))
            assert math.sin(anomaly - e * math.sin(anomaly) - mean) == pytest.approx(0, abs=1e-12)
            assert abs(gone - mean) < 0.21


def test_all_pairings_of_sideways_and_up_and_down_take_six_years():
    beat = 1 / (1 / engine.DRACONIC_D - 1 / engine.ANOMALISTIC_D)
    assert f"{beat / 365.25:.1f}" == "6.0"
    assert (f"{engine.ANOMALISTIC_D:.2f}", f"{engine.DRACONIC_D:.2f}") == ("27.55", "27.21")


def test_mare_crisium_comes_and_goes_and_mare_orientale_shows_its_middle_a_third_of_the_time():
    days = [k * 0.5 for k in range(int(SIX_YEARS / 0.5) + 1)]
    looks = [engine._unit(*engine._earth_over(Setup(), day)) for day in days]
    gaps = [1 - math.sqrt(1 - engine._seen_from("crisium", look) ** 2) for look in looks]
    assert (f"{100 * min(gaps):.0f}", f"{100 * max(gaps):.0f}") == ("6", "22")
    seen = sum(engine._seen_from("orientale", look) > 0 for look in looks) / len(looks)
    assert 0.32 < seen < 0.34
    # The figures say the same of one moment.
    f = libration_figures(Setup(days=days[-1]))
    assert f.crisium_gap == pytest.approx(gaps[-1], rel=1e-12)
    assert math.sin(math.radians(f.orientale_deg)) == pytest.approx(engine._seen_from("orientale", looks[-1]))


@pytest.mark.parametrize(
    ("setup", "within"),
    [(Setup(days=SIX_YEARS), 0.01), (Setup(0.1, 15.0, True, SIX_YEARS), 0.05)],
)
def test_the_farthest_edge_agrees_with_the_caps_worked_out_exactly(setup, within):
    horizon = (engine.EARTH_RADIUS_KM - engine.MOON_RADIUS_KM) / engine.MOON_KM
    looks = list(_positions(setup))
    edge = libration_figures(setup).edge_deg
    assert len(edge) == engine.DIRECTIONS
    for k in range(0, engine.DIRECTIONS, 6):
        c, s = math.cos(2 * math.pi * k / engine.DIRECTIONS), math.sin(2 * math.pi * k / engine.DIRECTIONS)
        exact = max(
            math.atan2(y * c + z * s, x) + math.acos(-horizon / math.hypot(x, y * c + z * s)) for x, y, z in looks
        )
        assert edge[k] == pytest.approx(math.degrees(exact), abs=within)


def test_north_of_the_node_the_moon_shows_more_of_its_south_and_ahead_more_of_its_east():
    # A quarter of a round after the node and the nearest point: north of the node, ahead of its turning.
    f = libration_figures(Setup(sun=False, days=engine.DRACONIC_D / 4))
    assert f.lat_deg < -6 and f.lon_deg > 6
    assert f.gone_deg - f.turned_deg > 6


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"eccentricity": -0.01}, "0 to 0.1"),
        ({"eccentricity": 0.11}, "0 to 0.1"),
        ({"eccentricity": math.nan}, "0 to 0.1"),
        ({"tilt_deg": -1.0}, "0 to 15"),
        ({"tilt_deg": 15.1}, "0 to 15"),
        ({"days": -1.0}, "0 to six years"),
        ({"days": SIX_YEARS + 1}, "0 to six years"),
    ],
)
def test_a_setup_outside_the_page_s_is_refused(change, words):
    with pytest.raises(ValueError, match=words):
        Setup(**change)


def test_the_checks_hold_and_say_what_they_say():
    by_key = {r.key: r for r in results("libration")}
    assert list(by_key) == ["still", "ellipse", "lunes", "nod", "shake", "seen"]
    for r in by_key.values():
        assert r.deviation <= r.tolerance, r.key
    assert _percent(by_key["still"].measured) == "50.6"
    assert _percent(by_key["lunes"].expected) == "54.1" == _percent(by_key["lunes"].measured)
    assert f"{by_key['ellipse'].measured:.2f}" == "6.29"
    assert f"{by_key['shake'].expected:.1f}" == "7.9" and f"{by_key['shake'].measured:.2f}" == "7.96"
    assert _percent(by_key["seen"].measured) == "58.6"
